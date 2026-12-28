// Kaleidoscopic: API da Área do Cliente e do CRM (Cloudflare Worker + D1).
//
// Quem é quem: o Cloudflare Access protege /api/* e confirma o e-mail da pessoa com um
// código enviado por e-mail. Aqui conferimos a assinatura desse login e decidimos o acesso:
//   - e-mails em ADMIN_EMAILS (a agência) leem e escrevem tudo;
//   - os demais só leem o projeto da empresa em que estão cadastrados como membros
//     (e com a área do cliente ligada) e só fazem três ações: concluir pendência,
//     responder aprovação e mandar recado.
//
// Configuração (Workers & Pages > kaleidoscopic > Settings > Variables and Secrets):
//   DB                  banco D1, criado sozinho no primeiro deploy (wrangler.jsonc)
//   ADMIN_EMAILS        e-mails da agência, separados por vírgula
//   ACCESS_TEAM_DOMAIN  ex.: kaleidoscopic.cloudflareaccess.com
//   ACCESS_AUD          "Application Audience (AUD) Tag" da aplicação no Access

import SCHEMA from '../db/schema.sql';

const TABLES = {
  empresas: ['id', 'nome', 'empresa', 'whatsapp', 'instagram', 'nicho', 'origem', 'etapa', 'fase', 'pacote', 'valor', 'tipo', 'dor', 'servicos', 'proximo', 'data', 'motivo', 'historico', 'recado', 'portal', 'criado', 'atualizado'],
  membros: ['id', 'empresa_id', 'email', 'nome', 'criado'],
  tarefas: ['id', 'empresa_id', 'titulo', 'detalhe', 'com', 'status', 'prazo', 'feito_em', 'criado'],
  aprovacoes: ['id', 'empresa_id', 'titulo', 'detalhe', 'link', 'imagem', 'status', 'comentario', 'respondido_por', 'respondido_em', 'criado'],
  arquivos: ['id', 'empresa_id', 'titulo', 'link', 'tipo', 'criado'],
  relatorios: ['id', 'empresa_id', 'mes', 'alcance', 'contatos', 'vendas', 'destaque', 'link', 'criado'],
  novidades: ['id', 'empresa_id', 'texto', 'autor', 'criado'],
  prontuarios: ['id', 'empresa_id', 'dados', 'notas', 'criado', 'atualizado'],
  prontuarios_cliente: ['id', 'empresa_id', 'dados', 'criado', 'atualizado'],
  config: ['id', 'valor'],
};
const JSON_COLS = new Set(['servicos', 'historico', 'dados', 'valor@config']);
const JSON_OBJ = new Set(['valor', 'dados']); // guardam um objeto; as outras guardam uma lista
const BOOL_COLS = new Set(['portal']);
// "prontuarios" fica de fora de propósito: tem o rascunho e as anotações internas da agência
const CLIENT_READ = new Set(['tarefas', 'aprovacoes', 'arquivos', 'relatorios', 'novidades', 'prontuarios_cliente']);

const PHASE = { diagnostico: 'Diagnóstico', planejamento: 'Planejamento', producao: 'Produção', aprovacao: 'Aprovação', entrega: 'Entrega' };
const STAGE = { novo: 'Primeira conversa', conversa: 'Primeira conversa', raiok: 'Raio-K (diagnóstico de 7 dias)', proposta: 'Proposta', negociacao: 'Ajustes da proposta', fechado: 'Boas-vindas', execucao: 'Projeto em andamento', renovacao: 'Resultados e próximo ciclo', perdido: 'Projeto pausado' };

const now = () => new Date().toISOString();
const json = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
const fail = (status, message) => json({ error: message }, status);

// ---------- login (Cloudflare Access) ----------
const b64url = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4)), (c) => c.charCodeAt(0));
const certCache = new Map();
async function accessKeys(team) {
  const c = certCache.get(team);
  if (c && Date.now() - c.at < 3600e3 && c.keys.length) return c.keys;
  const res = await fetch(`https://${team}/cdn-cgi/access/certs`);
  const body = await res.json();
  certCache.set(team, { at: Date.now(), keys: body.keys || [] });
  return body.keys || [];
}
function cookie(request, name) {
  const m = (request.headers.get('cookie') || '').match(new RegExp('(?:^|;\\s*)' + name + '=([^;]+)'));
  return m ? m[1] : null;
}
const clean = (v) => String(v || '').trim();
// ACCESS_TEAM_DOMAIN aceita um ou mais endereços separados por vírgula (ex.: o nome da equipe e o nome antigo).
const teamsOf = (env) => clean(env.ACCESS_TEAM_DOMAIN).split(/[,\s]+/).map((t) => t.replace(/^https?:\/\//, '').replace(/\/.*$/, '').toLowerCase()).filter(Boolean);
// Devolve { email } ou { motivo } (o motivo ajuda a achar o problema de configuração, sem expor nada secreto).
async function whoIs(request, env) {
  const url = new URL(request.url);
  // Só para testar no computador (wrangler dev). Nunca vale no endereço publicado.
  if (env.DEV_EMAIL && (url.hostname === 'localhost' || url.hostname === '127.0.0.1')) return { email: String(request.headers.get('x-dev-email') || env.DEV_EMAIL).toLowerCase() };
  const token = request.headers.get('cf-access-jwt-assertion') || cookie(request, 'CF_Authorization');
  if (!token) return { motivo: 'sem login do Access nesta chamada' };
  const teams = teamsOf(env), audTag = clean(env.ACCESS_AUD);
  if (!teams.length || !audTag) return { motivo: 'faltam as variáveis ACCESS_TEAM_DOMAIN ou ACCESS_AUD' };
  const [h, p, s] = token.split('.');
  if (!h || !p || !s) return { motivo: 'login em formato inesperado' };
  try {
    const header = JSON.parse(new TextDecoder().decode(b64url(h)));
    const payload = JSON.parse(new TextDecoder().decode(b64url(p)));
    const iss = String(payload.iss || '').replace(/^https:\/\//, '').replace(/\/$/, '').toLowerCase();
    if (!teams.includes(iss)) return { motivo: `equipe do login (${iss}) diferente de ACCESS_TEAM_DOMAIN` };
    const aud = Array.isArray(payload.aud) ? payload.aud : [payload.aud];
    if (!aud.includes(audTag)) return { motivo: 'ACCESS_AUD diferente da etiqueta da aplicação' };
    if (payload.exp * 1000 < Date.now()) return { motivo: 'login expirado' };
    const jwk = (await accessKeys(iss)).find((k) => k.kid === header.kid);
    if (!jwk || header.alg !== 'RS256') return { motivo: 'chave do login não encontrada' };
    const key = await crypto.subtle.importKey('jwk', jwk, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
    const ok = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, b64url(s), new TextEncoder().encode(h + '.' + p));
    if (!ok) return { motivo: 'assinatura do login inválida' };
    const email = String(payload.email || '').toLowerCase();
    return email ? { email } : { motivo: 'login sem e-mail' };
  } catch (e) {
    return { motivo: 'erro ao conferir o login: ' + (e && e.message) };
  }
}
const isAdmin = (email, env) => clean(env.ADMIN_EMAILS).toLowerCase().split(/[,\s]+/).filter(Boolean).includes(email);

// ---------- banco ----------
function toRow(table, obj) {
  const cols = TABLES[table];
  const out = {};
  for (const [k, v] of Object.entries(obj || {})) {
    if (!cols.includes(k)) continue;
    if (JSON_COLS.has(k) || JSON_COLS.has(k + '@' + table)) out[k] = JSON.stringify(v ?? (JSON_OBJ.has(k) ? {} : []));
    else if (BOOL_COLS.has(k)) out[k] = v ? 1 : 0;
    else out[k] = v === undefined ? null : v;
  }
  return out;
}
function fromRow(table, row) {
  if (!row) return row;
  const out = { ...row };
  for (const k of Object.keys(out)) {
    if (JSON_COLS.has(k) || JSON_COLS.has(k + '@' + table)) { try { out[k] = JSON.parse(out[k]); } catch (_) { out[k] = JSON_OBJ.has(k) ? {} : []; } }
    else if (BOOL_COLS.has(k)) out[k] = Boolean(out[k]);
  }
  return out;
}
async function select(db, table, filters, order, limit) {
  const cols = TABLES[table];
  const where = [], args = [];
  for (const [k, v] of filters) {
    if (!cols.includes(k)) throw Object.assign(new Error('coluna inválida: ' + k), { status: 400 });
    where.push(`${k} = ?`); args.push(v);
  }
  let sql = `SELECT * FROM ${table}` + (where.length ? ' WHERE ' + where.join(' AND ') : '');
  const ord = (order || []).filter(([c]) => cols.includes(c)).map(([c, asc]) => `${c} IS NULL, ${c} ${asc ? 'ASC' : 'DESC'}`);
  if (ord.length) sql += ' ORDER BY ' + ord.join(', ');
  if (limit) { sql += ' LIMIT ?'; args.push(Number(limit)); }
  const { results } = await db.prepare(sql).bind(...args).all();
  return results.map((r) => fromRow(table, r));
}
async function upsert(db, table, obj) {
  const row = toRow(table, { id: crypto.randomUUID(), ...obj });
  const keys = Object.keys(row);
  const sets = keys.filter((k) => k !== 'id').map((k) => `${k} = excluded.${k}`);
  if (table === 'empresas') sets.push(`atualizado = '${now()}'`);
  const sql = `INSERT INTO ${table} (${keys.join(', ')}) VALUES (${keys.map(() => '?').join(', ')})` +
    (sets.length ? ` ON CONFLICT(id) DO UPDATE SET ${sets.join(', ')}` : ' ON CONFLICT(id) DO NOTHING') + ' RETURNING *';
  return fromRow(table, await db.prepare(sql).bind(...keys.map((k) => row[k])).first());
}
const note = (db, empresa_id, texto, autor) =>
  db.prepare('INSERT INTO novidades (id, empresa_id, texto, autor) VALUES (?, ?, ?, ?)').bind(crypto.randomUUID(), empresa_id, texto, autor).run();

async function update(db, table, id, obj) {
  const before = table === 'empresas' ? await db.prepare('SELECT etapa, fase FROM empresas WHERE id = ?').bind(id).first() : null;
  const row = toRow(table, obj);
  delete row.id;
  if (table === 'empresas') row.atualizado = now();
  const keys = Object.keys(row);
  if (!keys.length) return null;
  const after = fromRow(table, await db.prepare(`UPDATE ${table} SET ${keys.map((k) => `${k} = ?`).join(', ')} WHERE id = ? RETURNING *`).bind(...keys.map((k) => row[k]), id).first());
  // Etapa ou fase mudou no CRM: o cliente recebe uma novidade automática
  if (before && after && (before.etapa !== after.etapa || (before.fase || null) !== (after.fase || null))) {
    const label = after.etapa === 'execucao' && after.fase ? PHASE[after.fase] : STAGE[after.etapa];
    await note(db, id, 'Seu projeto avançou para: ' + label, 'sistema');
  }
  return after;
}
async function isMember(db, empresaId, email) {
  const r = await db.prepare('SELECT 1 AS ok FROM membros m JOIN empresas e ON e.id = m.empresa_id WHERE m.empresa_id = ? AND m.email = ? COLLATE NOCASE AND e.portal = 1').bind(empresaId, email).first();
  return Boolean(r);
}

// ---------- ações que o cliente pode fazer ----------
const RPC = {
  async meu_projeto(db, email) {
    const { results } = await db.prepare(`SELECT e.id, COALESCE(NULLIF(e.empresa, ''), e.nome) AS empresa, e.nome, e.etapa, e.fase, e.pacote, e.servicos, e.recado, e.atualizado
      FROM empresas e WHERE e.portal = 1 AND EXISTS (SELECT 1 FROM membros m WHERE m.empresa_id = e.id AND m.email = ? COLLATE NOCASE)
      ORDER BY e.atualizado DESC`).bind(email).all();
    return results.map((r) => fromRow('empresas', r));
  },
  async concluir_pendencia(db, email, { tid, feito = true }) {
    const t = await db.prepare('SELECT * FROM tarefas WHERE id = ?').bind(tid).first();
    if (!t || t.com !== 'cliente' || !(await isMember(db, t.empresa_id, email))) throw Object.assign(new Error('sem permissão'), { status: 403 });
    await db.prepare('UPDATE tarefas SET status = ?, feito_em = ? WHERE id = ?').bind(feito ? 'feito' : 'a_fazer', feito ? now() : null, tid).run();
    if (feito) await note(db, t.empresa_id, 'Pendência concluída: ' + t.titulo, 'cliente');
    return true;
  },
  async responder_aprovacao(db, email, { aid, decisao, obs }) {
    const a = await db.prepare('SELECT * FROM aprovacoes WHERE id = ?').bind(aid).first();
    if (!a || !(await isMember(db, a.empresa_id, email))) throw Object.assign(new Error('sem permissão'), { status: 403 });
    if (!['aprovado', 'ajustes'].includes(decisao)) throw Object.assign(new Error('decisão inválida'), { status: 400 });
    await db.prepare('UPDATE aprovacoes SET status = ?, comentario = ?, respondido_por = ?, respondido_em = ? WHERE id = ?')
      .bind(decisao, String(obs || '').trim().slice(0, 2000) || null, email, now(), aid).run();
    await note(db, a.empresa_id, (decisao === 'aprovado' ? 'Aprovado: ' : 'Ajustes pedidos em: ') + a.titulo, 'cliente');
    return true;
  },
  async enviar_recado(db, email, { eid, texto }) {
    if (!(await isMember(db, eid, email))) throw Object.assign(new Error('sem permissão'), { status: 403 });
    const t = String(texto || '').trim().slice(0, 1000);
    if (t) await note(db, eid, t, 'cliente');
    return true;
  },
};

// ---------- tabelas: criadas sozinhas na primeira chamada (db/schema.sql) ----------
let ready = null;
function ensureSchema(db) {
  if (!ready) {
    const statements = SCHEMA.replace(/--.*$/gm, '').split(';').map((s) => s.trim()).filter(Boolean);
    ready = db.batch(statements.map((s) => db.prepare(s))).catch((e) => { ready = null; throw e; });
  }
  return ready;
}

// ---------- rotas ----------
export async function handleApi(request, env) {
  const url = new URL(request.url);
  const path = url.pathname.replace(/^\/api\/?/, '').split('/').filter(Boolean);
  const method = request.method;

  // /api/entrar?volta=/cliente : passa pelo login do Access e volta para a página
  if (path[0] === 'entrar') {
    const back = url.searchParams.get('volta') || '/cliente';
    return Response.redirect(new URL(back.startsWith('/') && !back.startsWith('//') ? back : '/cliente', url.origin).href, 302);
  }

  const who = await whoIs(request, env);
  const email = who.email;
  if (!email) return json({ error: 'entre para continuar', motivo: who.motivo }, 401);
  if (!env.DB) return fail(503, 'banco não configurado');
  const admin = isAdmin(email, env);
  const db = env.DB;

  try {
    await ensureSchema(db);
    if (path[0] === 'eu') return json({ email, admin });

    if (path[0] === 'rpc' && method === 'POST') {
      const name = path[1];
      const args = await request.json().catch(() => ({}));
      if (name === 'is_admin') return json(admin);
      if (!RPC[name]) return fail(404, 'ação desconhecida');
      return json(await RPC[name](db, email, args));
    }

    if (path[0] === 't' && TABLES[path[1]]) {
      const table = path[1];
      const filters = [...url.searchParams].filter(([k]) => !k.startsWith('_'));

      if (method === 'GET') {
        if (!admin) {
          const eid = url.searchParams.get('empresa_id');
          if (!CLIENT_READ.has(table) || !eid || !(await isMember(db, eid, email))) return fail(403, 'sem permissão');
        }
        const order = (url.searchParams.get('_order') || '').split(',').filter(Boolean).map((o) => { const [c, d] = o.split('.'); return [c, d !== 'desc']; });
        return json(await select(db, table, filters, order, url.searchParams.get('_limit')));
      }

      if (!admin) return fail(403, 'sem permissão');
      if (method === 'POST') {
        const body = await request.json();
        const list = Array.isArray(body) ? body : [body];
        const out = [];
        for (const item of list) out.push(await upsert(db, table, item));
        return json(out);
      }
      const id = url.searchParams.get('id');
      if (!id) return fail(400, 'informe o id');
      if (method === 'PATCH') return json([await update(db, table, id, await request.json())]);
      if (method === 'DELETE') { await db.prepare(`DELETE FROM ${table} WHERE id = ?`).bind(id).run(); return json(null); }
    }
    return fail(404, 'endereço desconhecido');
  } catch (e) {
    if (/UNIQUE constraint/i.test(e.message || '')) return fail(409, 'já existe');
    return fail(e.status || 500, e.status ? e.message : 'erro ao acessar o banco');
  }
}
