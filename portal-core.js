// Kaleidoscopic: base comum da Área do Cliente e do CRM.
// Expõe window.K com: dados (a API do site, em /api, ou a demonstração local),
// login, etapas do CRM, jornada que o cliente vê e pequenos utilitários.
window.K = (() => {
  const params = new URLSearchParams(location.search);
  const demo = params.has('demo');

  // ---------- etapas do CRM (as mesmas do CRM original) ----------
  const STAGES = [
    { id: 'novo', n: 'Novo contato', c: '#3d63f5', t: '#fff', hint: 'Todo contato que chegar pelo Instagram, WhatsApp ou site entra aqui no mesmo dia.' },
    { id: 'conversa', n: 'Conversa iniciada', c: '#85ced1', t: '#0d2b2c', hint: 'Você já respondeu e está entendendo a dor do cliente.' },
    { id: 'raiok', n: 'Raio-K', c: '#8acb45', t: '#13280a', hint: 'Diagnóstico de 7 dias em andamento.' },
    { id: 'proposta', n: 'Proposta enviada', c: '#ffc53d', t: '#2b2000', hint: 'Proposta nas mãos do cliente. Retome em até 3 dias.' },
    { id: 'negociacao', n: 'Negociação', c: '#ff7a45', t: '#2e1300', hint: 'Ajustes de escopo, prazo ou valor.' },
    { id: 'fechado', n: 'Fechado', c: '#e5407e', t: '#fff', hint: 'Contrato assinado. Hora do onboarding e de ligar a área do cliente.' },
    { id: 'execucao', n: 'Em execução', c: '#2a3fb8', t: '#fff', hint: 'Clientes ativos. Mude a fase do projeto e o cliente vê na hora.' },
    { id: 'renovacao', n: 'Renovação e indicação', c: '#0f8f86', t: '#fff', hint: 'Fim de ciclo: renovar, ampliar e pedir indicações.' },
    { id: 'perdido', n: 'Perdido', c: '#6b6880', t: '#fff', hint: 'Sempre com o motivo. Daqui a 90 dias, vale um novo oi.' },
  ];
  const STAGE = Object.fromEntries(STAGES.map((s, i) => [s.id, { ...s, i }]));

  // Fases do projeto, dentro de "Em execução"
  const PHASES = [
    { id: 'diagnostico', n: 'Diagnóstico' },
    { id: 'planejamento', n: 'Planejamento' },
    { id: 'producao', n: 'Produção' },
    { id: 'aprovacao', n: 'Aprovação' },
    { id: 'entrega', n: 'Entrega' },
  ];

  // ---------- jornada que o cliente enxerga ----------
  const JOURNEY = [
    { id: 'conversa', n: 'Primeira conversa', c: '#3d63f5', d: 'A gente se conhece e entende o momento da sua empresa.' },
    { id: 'raiok', n: 'Raio-K', c: '#85ced1', d: 'Diagnóstico de 7 dias: o que funciona, o que trava e as 3 prioridades.' },
    { id: 'proposta', n: 'Proposta', c: '#8acb45', d: 'Escopo, prazo e valor desenhados a partir do que encontramos.' },
    { id: 'inicio', n: 'Boas-vindas', c: '#ffc53d', d: 'Encontro de início, acessos, materiais e metas dos primeiros 30 dias.' },
    { id: 'diagnostico', n: 'Diagnóstico', c: '#ff7a45', d: 'Mergulho na empresa, no público e na concorrência.' },
    { id: 'planejamento', n: 'Planejamento', c: '#e5407e', d: 'Estratégia, cronograma e o que será produzido.' },
    { id: 'producao', n: 'Produção', c: '#3d63f5', d: 'Mãos à obra: marca, peças, site, campanhas ou processos.' },
    { id: 'aprovacao', n: 'Aprovação', c: '#85ced1', d: 'Você revisa, comenta e aprova aqui mesmo.' },
    { id: 'entrega', n: 'Entrega', c: '#8acb45', d: 'Tudo no ar e os arquivos finais guardados nesta área.' },
    { id: 'acompanhamento', n: 'Resultados', c: '#ffc53d', d: 'Relatório, ajustes e os próximos degraus de crescimento.' },
  ];
  function journeyIndex(etapa, fase) {
    switch (etapa) {
      case 'novo': case 'conversa': return 0;
      case 'raiok': return 1;
      case 'proposta': case 'negociacao': return 2;
      case 'fechado': return 3;
      case 'execucao': {
        const i = PHASES.findIndex((p) => p.id === fase);
        return 4 + Math.max(i, 0);
      }
      case 'renovacao': return 9;
      default: return -1; // perdido: projeto pausado
    }
  }

  // ---------- utilitários ----------
  const $ = (s, root = document) => root.querySelector(s);
  const $$ = (s, root = document) => [...root.querySelectorAll(s)];
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const pad = (n) => String(n).padStart(2, '0');
  const ymd = (d) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  const today = () => ymd(new Date());
  const plus = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return ymd(d); };
  const brl = (v) => 'R$ ' + Number(v || 0).toLocaleString('pt-BR', { maximumFractionDigits: 0 });
  const dmy = (s) => { if (!s) return ''; const p = String(s).slice(0, 10).split('-'); return p[2] + '/' + p[1]; };
  const when = (iso) => new Date(iso).toLocaleString('pt-BR', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
  const month = (s) => { const [y, m] = String(s).slice(0, 7).split('-'); return new Date(+y, +m - 1, 1).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' }); };
  const safeUrl = (u) => { if (!u) return ''; try { const x = new URL(u, location.href); return ['http:', 'https:', 'mailto:'].includes(x.protocol) ? x.href : ''; } catch (_) { return ''; } };
  const uuid = () => (crypto.randomUUID ? crypto.randomUUID() : 'x' + Date.now().toString(36) + Math.random().toString(36).slice(2));

  // ---------- demonstração: um banco de mentira guardado no navegador ----------
  const DEMO_KEY = 'kaleido-demo-v2';
  const DEMO_CLIENT = 'cliente@exemplo.com';
  const DEMO_ADMIN = 'ana@exemplo.com';
  function seed() {
    const now = Date.now();
    const iso = (days) => new Date(now + days * 864e5).toISOString();
    const emp = '00000000-0000-4000-8000-000000000001';
    const cli = '00000000-0000-4000-8000-000000000002';
    const moodboard = 'data:image/svg+xml,' + encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 240"><rect width="400" height="240" fill="#f2f6fb"/><rect x="16" y="16" width="176" height="208" rx="14" fill="#0e4c92"/><circle cx="104" cy="104" r="46" fill="#85ced1"/><path d="M80 104q24-40 48 0t-48 0" fill="#fff"/><rect x="208" y="16" width="176" height="96" rx="14" fill="#85ced1"/><rect x="208" y="128" width="84" height="96" rx="14" fill="#8acb45"/><rect x="300" y="128" width="84" height="96" rx="14" fill="#ffffff" stroke="#0e4c92" stroke-width="3"/><text x="104" y="196" font-family="sans-serif" font-size="22" font-weight="700" fill="#fff" text-anchor="middle">exemplo</text></svg>`);
    const prontuario = {
      data: plus(-2),
      respostas: [
        { resposta: 'Encher o salão de terça a quinta. No fim de semana já não cabe mais ninguém.', leitura: 'Falta alcance nos dias fracos' },
        { resposta: 'Famílias do bairro no sábado. Durante a semana, quem sai tarde do trabalho e não quer cozinhar.', leitura: 'Vários momentos, uma vitrine só' },
        { resposta: 'A massa descansa por dois dias, e o pedido chega quente.', leitura: 'Força escondida' },
        { resposta: 'Manda mensagem no WhatsApp perguntando o preço.', leitura: 'Falta informação para decidir' },
        { resposta: 'Quem está no caixa responde quando dá. No teste, a resposta levou 47 minutos.', leitura: 'Espera que esfria a venda' },
        { resposta: 'As pessoas chamam, mas muitas somem antes de pedir.', leitura: 'Trava em Atender' },
        { resposta: 'Uma promoção de terça. Vendeu bem, mas ninguém anotou quanto.', leitura: 'Acerto sem registro' },
      ],
      caminho: {
        atrair: { sinal: 'fluindo', vimos: 'O bairro conhece a casa e indica.' },
        converter: { sinal: 'atencao', vimos: 'O cardápio com preço não está no Instagram.' },
        atender: { sinal: 'travado', vimos: 'A resposta no WhatsApp levou 47 minutos no teste.' },
        manter: { sinal: 'saber', vimos: '' },
      },
      frase: { objetivo: 'encher as terças e quartas', conserto: 'responder em minutos no WhatsApp', ponto: 'atender' },
      pediu: 'Posts para o Instagram.',
      encontramos: 'As pessoas já chamam. Falta responder a tempo e com o preço na mão.',
      plano: [
        { quando: 'agora', acao: 'Resposta pronta com cardápio, preço e tempo de entrega', quem: 'Kaleidoscopic', prazo: plus(3), situacao: 'andamento' },
        { quando: 'depois', acao: 'Cardápio com preço fixado no Instagram', quem: 'Marina', prazo: plus(10), situacao: 'a_fazer' },
        { quando: 'ainda_nao', acao: 'Anúncio para terça e quarta. Entra quando a resposta estiver rápida.', quem: '', prazo: '', situacao: 'a_fazer' },
      ],
      numero: { nome: 'Tempo até a primeira resposta no WhatsApp', inicio: '47 min', hoje: '47 min', meta: '5 min' },
      evolucao: [{ data: plus(-2), fizemos: 'Reunião de alinhamento.', aprendemos: 'O problema está depois da mensagem, e não na falta de gente.', muda: 'Primeiro a resposta, depois os posts.' }],
    };
    return {
      empresas: [
        { id: emp, nome: 'Marina', empresa: 'Pizzaria Exemplo', whatsapp: '', instagram: '', nicho: 'Alimentação', origem: 'Indicação', etapa: 'execucao', fase: 'diagnostico', pacote: 'Projeto avulso', valor: 0, tipo: 'projeto', dor: 'Casa cheia no fim de semana e salão vazio de terça a quinta.', servicos: ['Marca e identidade', 'CRM e relacionamento'], proximo: 'Testar a resposta pronta no WhatsApp', data: today(), motivo: '', historico: [{ d: now - 864e5, t: 'Contato cadastrado (exemplo)' }], recado: 'Oi, Marina! O seu prontuário está logo abaixo, com o que conversamos. Assim que você mandar as fotos e o cardápio, entramos no planejamento.', portal: true, criado: iso(-3), atualizado: iso(-1) },
        { id: cli, nome: 'Rafael', empresa: 'Clínica Exemplo', whatsapp: '', instagram: '', nicho: 'Clínica e saúde', origem: 'Outro', etapa: 'proposta', fase: null, pacote: 'Caleidoscópio', valor: 0, tipo: 'mensal', dor: '', servicos: ['CRM e relacionamento', 'Marketing e conteúdo'], proximo: 'Apresentar a proposta completa', data: plus(3), motivo: '', historico: [], recado: '', portal: false, criado: iso(-5), atualizado: iso(-2) },
      ],
      membros: [{ id: uuid(), empresa_id: emp, email: DEMO_CLIENT, nome: 'Marina', criado: iso(-1) }],
      tarefas: [
        { id: uuid(), empresa_id: emp, titulo: 'Mandar fotos do salão, da equipe e do forno', detalhe: 'Pode ser pelo celular mesmo. Vão para o site e as redes.', com: 'cliente', status: 'a_fazer', prazo: plus(2), criado: iso(-1) },
        { id: uuid(), empresa_id: emp, titulo: 'Mandar o cardápio com os preços de hoje', detalhe: 'Pode ser uma foto do cardápio da mesa.', com: 'cliente', status: 'a_fazer', prazo: plus(4), criado: iso(-1) },
        { id: uuid(), empresa_id: emp, titulo: 'Resposta pronta para o primeiro contato no WhatsApp', detalhe: '', com: 'agencia', status: 'fazendo', prazo: plus(3), criado: iso(-1) },
        { id: uuid(), empresa_id: emp, titulo: 'Ideias para o movimento de terça a quinta', detalhe: '', com: 'agencia', status: 'a_fazer', prazo: plus(8), criado: iso(-1) },
        { id: uuid(), empresa_id: emp, titulo: 'Encontro de início', detalhe: '', com: 'agencia', status: 'feito', prazo: plus(-2), criado: iso(-3) },
      ],
      aprovacoes: [
        { id: uuid(), empresa_id: emp, titulo: 'Moodboard da marca', detalhe: 'Azul, água e verde, para fugir do vermelho que todas usam. É a direção, não a logo final.', link: '', imagem: moodboard, status: 'pendente', comentario: null, criado: iso(-0.2) },
      ],
      arquivos: [
        { id: uuid(), empresa_id: emp, titulo: 'Resumo do encontro de início', link: 'https://agenciakaleidoscopic.com', tipo: 'documento', criado: iso(-2) },
      ],
      relatorios: [],
      prontuarios: [{ id: emp, empresa_id: emp, dados: prontuario, notas: 'Exemplo de anotação interna: a Marina decide sozinha, mas ouve muito o gerente.', atualizado: iso(-1) }],
      prontuarios_cliente: [{ id: emp, empresa_id: emp, dados: prontuario, atualizado: iso(-1) }],
      novidades: [
        { id: uuid(), empresa_id: emp, texto: 'Seu projeto avançou para: Boas-vindas', autor: 'sistema', criado: iso(-3) },
        { id: uuid(), empresa_id: emp, texto: 'Seu projeto avançou para: Diagnóstico', autor: 'sistema', criado: iso(-1) },
      ],
      config: [],
    };
  }
  const PHASE_LABEL = Object.fromEntries(PHASES.map((p) => [p.id, p.n]));
  const STAGE_LABEL = { novo: 'Primeira conversa', conversa: 'Primeira conversa', raiok: 'Raio-K (diagnóstico de 7 dias)', proposta: 'Proposta', negociacao: 'Ajustes da proposta', fechado: 'Boas-vindas', execucao: 'Projeto em andamento', renovacao: 'Resultados e próximo ciclo', perdido: 'Projeto pausado' };

  function fakeClient() {
    let data = load();
    const listeners = new Set();
    function load() { try { return JSON.parse(localStorage.getItem(DEMO_KEY)) || seed(); } catch (_) { return seed(); } }
    function save() { localStorage.setItem(DEMO_KEY, JSON.stringify(data)); listeners.forEach((f) => f()); }
    addEventListener('storage', (e) => { if (e.key === DEMO_KEY) { data = load(); listeners.forEach((f) => f()); } });
    const table = (t) => (data[t] ||= []);
    const session = () => { const e = sessionStorage.getItem('kaleido-demo-user'); return e ? { user: { id: 'demo-' + e, email: e } } : null; };
    const email = () => session()?.user.email || '';
    const isAdmin = () => email() === DEMO_ADMIN;
    const isMember = (eid) => isAdmin() || table('membros').some((m) => m.empresa_id === eid && m.email.toLowerCase() === email()) && table('empresas').find((e) => e.id === eid)?.portal;
    const note = (eid, texto, autor) => table('novidades').push({ id: uuid(), empresa_id: eid, texto, autor, criado: new Date().toISOString() });

    class Query {
      constructor(t) { this.t = t; this.op = 'select'; this.filters = []; this.sort = []; }
      select() { return this; }
      eq(c, v) { this.filters.push((r) => r[c] === v); return this; }
      in(c, vs) { this.filters.push((r) => vs.includes(r[c])); return this; }
      order(c, o = {}) { this.sort.push([c, o.ascending !== false]); return this; }
      limit(n) { this.max = n; return this; }
      insert(v) { this.op = 'insert'; this.val = v; return this; }
      update(v) { this.op = 'update'; this.val = v; return this; }
      upsert(v) { this.op = 'upsert'; this.val = v; return this; }
      delete() { this.op = 'delete'; return this; }
      single() { this.one = true; return this; }
      maybeSingle() { this.one = true; return this; }
      then(ok, fail) { return Promise.resolve().then(() => this.run()).then(ok, fail); }
      allowed(r) { return isAdmin() || (this.t !== 'empresas' && this.t !== 'config' && this.t !== 'membros' && this.t !== 'prontuarios' && isMember(r.empresa_id)); }
      run() {
        const rows = table(this.t);
        const match = (r) => this.filters.every((f) => f(r)) && this.allowed(r);
        const stamp = () => new Date().toISOString();
        if (this.op === 'select') {
          let out = rows.filter(match).map((r) => structuredClone(r));
          for (const [c, asc] of [...this.sort].reverse()) out.sort((a, b) => ((a[c] ?? '') < (b[c] ?? '') ? -1 : (a[c] ?? '') > (b[c] ?? '') ? 1 : 0) * (asc ? 1 : -1));
          if (this.max) out = out.slice(0, this.max);
          return { data: this.one ? out[0] || null : out, error: null };
        }
        if (!isAdmin()) return { data: null, error: { message: 'sem permissão' } };
        if (this.op === 'insert' || this.op === 'upsert') {
          const list = (Array.isArray(this.val) ? this.val : [this.val]).map((v) => ({ id: uuid(), criado: stamp(), ...v }));
          for (const v of list) {
            const i = rows.findIndex((r) => r.id === v.id);
            if (i >= 0) rows[i] = { ...rows[i], ...v }; else rows.push(v);
          }
          save();
          return { data: this.one ? list[0] : list, error: null };
        }
        if (this.op === 'update') {
          const hit = rows.filter(match);
          for (const r of hit) {
            const before = { etapa: r.etapa, fase: r.fase };
            Object.assign(r, this.val);
            if (this.t === 'empresas') {
              r.atualizado = stamp();
              if (r.etapa !== before.etapa || (r.fase || null) !== (before.fase || null)) {
                const label = r.etapa === 'execucao' && r.fase ? PHASE_LABEL[r.fase] : STAGE_LABEL[r.etapa];
                note(r.id, 'Seu projeto avançou para: ' + label, 'sistema');
              }
            }
          }
          save();
          return { data: hit, error: null };
        }
        if (this.op === 'delete') {
          data[this.t] = rows.filter((r) => !match(r));
          if (this.t === 'empresas') for (const t of ['membros', 'tarefas', 'aprovacoes', 'arquivos', 'relatorios', 'novidades', 'prontuarios', 'prontuarios_cliente']) data[t] = table(t).filter((r) => data.empresas.some((e) => e.id === r.empresa_id));
          save();
          return { data: null, error: null };
        }
      }
    }
    const rpcs = {
      is_admin: () => isAdmin(),
      meu_projeto: () => table('empresas').filter((e) => e.portal && table('membros').some((m) => m.empresa_id === e.id && m.email.toLowerCase() === email()))
        .map(({ id, empresa, nome, etapa, fase, pacote, servicos, recado, atualizado }) => ({ id, empresa: empresa || nome, nome, etapa, fase, pacote, servicos, recado, atualizado })),
      concluir_pendencia: ({ tid, feito = true }) => {
        const t = table('tarefas').find((x) => x.id === tid);
        if (!t || !isMember(t.empresa_id) || t.com !== 'cliente') throw new Error('sem permissão');
        t.status = feito ? 'feito' : 'a_fazer'; t.feito_em = feito ? new Date().toISOString() : null;
        if (feito) note(t.empresa_id, 'Pendência concluída: ' + t.titulo, 'cliente');
        save();
      },
      responder_aprovacao: ({ aid, decisao, obs }) => {
        const a = table('aprovacoes').find((x) => x.id === aid);
        if (!a || !isMember(a.empresa_id)) throw new Error('sem permissão');
        Object.assign(a, { status: decisao, comentario: (obs || '').trim() || null, respondido_por: email(), respondido_em: new Date().toISOString() });
        note(a.empresa_id, (decisao === 'aprovado' ? 'Aprovado: ' : 'Ajustes pedidos em: ') + a.titulo, 'cliente');
        save();
      },
      enviar_recado: ({ eid, texto }) => {
        if (!isMember(eid)) throw new Error('sem permissão');
        if (String(texto).trim()) note(eid, String(texto).trim().slice(0, 1000), 'cliente');
        save();
      },
    };
    const authListeners = new Set();
    return {
      from: (t) => new Query(t),
      rpc: async (name, args = {}) => { try { return { data: rpcs[name](args), error: null }; } catch (e) { return { data: null, error: { message: e.message } }; } },
      channel: () => { const ch = { on: (_a, _b, cb) => { listeners.add(cb); return ch; }, subscribe: () => ch }; return ch; },
      removeAllChannels: () => listeners.clear(),
      auth: {
        getSession: async () => ({ data: { session: session() } }),
        onAuthStateChange: (cb) => { authListeners.add(cb); return { data: { subscription: { unsubscribe: () => authListeners.delete(cb) } } }; },
        signInWithOtp: async ({ email: e }) => { sessionStorage.setItem('kaleido-demo-user', e.toLowerCase()); authListeners.forEach((f) => f('SIGNED_IN', session())); return { error: null }; },
        signOut: async () => { sessionStorage.removeItem('kaleido-demo-user'); authListeners.forEach((f) => f('SIGNED_OUT', null)); return { error: null }; },
      },
      resetDemo: () => { data = seed(); save(); },
    };
  }

  // Quando a pessoa já passou pelo código do e-mail e mesmo assim volta para "Entrar",
  // mostra o motivo embaixo do botão (ajuda a achar erro de configuração).
  function loginHint(motivo) {
    const form = document.getElementById('login');
    if (!form || !motivo || /sem login do Access/.test(motivo)) return;
    let el = document.getElementById('login-motivo');
    if (!el) { el = document.createElement('p'); el.id = 'login-motivo'; el.className = 'login-motivo'; form.appendChild(el); }
    el.textContent = 'Não consegui confirmar seu login: ' + motivo + '.';
  }

  // ---------- a API de verdade (worker/api.js) ----------
  function apiClient() {
    async function call(method, path, body) {
      let res;
      try {
        res = await fetch('/api/' + path, { method, credentials: 'same-origin', redirect: 'manual', headers: body ? { 'content-type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined });
      } catch (_) { return { data: null, error: { message: 'sem conexão', status: 0 } }; }
      if (res.type === 'opaqueredirect' || res.status === 401) {
        const why = res.status === 401 ? await res.json().catch(() => null) : null;
        loginHint(why && why.motivo);
        return { data: null, error: { message: 'entre para continuar', status: 401 } };
      }
      const out = await res.json().catch(() => null);
      if (!res.ok) return { data: null, error: { message: (out && out.error) || 'erro', status: res.status } };
      return { data: out, error: null };
    }
    class Query {
      constructor(t) { this.t = t; this.op = 'select'; this.q = new URLSearchParams(); this.ord = []; }
      select() { return this; }
      eq(c, v) { this.q.append(c, v); return this; }
      order(c, o = {}) { this.ord.push(c + '.' + (o.ascending === false ? 'desc' : 'asc')); return this; }
      limit(n) { this.q.set('_limit', n); return this; }
      insert(v) { this.op = 'POST'; this.val = v; return this; }
      upsert(v) { this.op = 'POST'; this.val = v; return this; }
      update(v) { this.op = 'PATCH'; this.val = v; return this; }
      delete() { this.op = 'DELETE'; return this; }
      single() { this.one = true; return this; }
      maybeSingle() { this.one = true; return this; }
      then(ok, fail) { return this.run().then(ok, fail); }
      async run() {
        if (this.ord.length) this.q.set('_order', this.ord.join(','));
        const qs = this.q.toString();
        const r = await call(this.op === 'select' ? 'GET' : this.op, 't/' + this.t + (qs ? '?' + qs : ''), this.val);
        if (!r.error && this.one && Array.isArray(r.data)) r.data = r.data[0] || null;
        return r;
      }
    }
    let timers = [];
    return {
      from: (t) => new Query(t),
      rpc: (name, args = {}) => call('POST', 'rpc/' + name, args),
      // Sem conexão ao vivo no D1: a tela confere novidades a cada 20 segundos e ao voltar para a aba
      channel: () => {
        const cbs = [];
        const ch = {
          on: (_a, _b, cb) => { cbs.push(cb); return ch; },
          subscribe: () => {
            const tick = () => { if (!document.hidden) cbs.forEach((f) => f()); };
            const vis = () => { if (!document.hidden) cbs.forEach((f) => f()); };
            timers.push(setInterval(tick, 20000));
            document.addEventListener('visibilitychange', vis);
            timers.push(() => document.removeEventListener('visibilitychange', vis));
            return ch;
          },
        };
        return ch;
      },
      removeAllChannels: () => { timers.forEach((t) => (typeof t === 'function' ? t() : clearInterval(t))); timers = []; },
      call,
    };
  }

  const sb = demo ? fakeClient() : apiClient();

  // ---------- login ----------
  // Na versão publicada, quem confere o e-mail é o Cloudflare Access (código enviado por e-mail).
  // session() devolve { user, admin }, null (não entrou) ou { off: true } (API ainda não ligada).
  const auth = {
    async session() {
      if (demo) {
        const s = (await sb.auth.getSession()).data.session;
        return s ? { ...s, admin: s.user.email === DEMO_ADMIN } : null;
      }
      const r = await sb.call('GET', 'eu');
      if (r.error) return r.error.status === 401 ? null : { off: true, status: r.error.status };
      return { user: { id: r.data.email, email: r.data.email }, admin: r.data.admin };
    },
    onChange(cb) { if (demo) sb.auth.onAuthStateChange(() => auth.session().then(cb)); },
    async sendLink(email) {
      if (demo) { await sb.auth.signInWithOtp({ email }); return; }
      location.href = '/api/entrar?volta=' + encodeURIComponent(location.pathname);
    },
    signOut() {
      if (demo) return sb.auth.signOut();
      location.href = '/cdn-cgi/access/logout';
    },
  };

  // Link "Ver demonstração" preserva ?demo entre as páginas
  const link = (page) => page + (demo && params.has('demo') ? '?demo' : '');

  return { demo, sb, auth, STAGES, STAGE, PHASES, JOURNEY, journeyIndex, $, $$, esc, ymd, today, plus, brl, dmy, when, month, safeUrl, uuid, link, DEMO_CLIENT, DEMO_ADMIN };
})();
