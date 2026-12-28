// Kaleidoscopic: CRM da agência, ligado à Lente (área do cliente).
// Mover um cartão de etapa, ou mudar a fase do projeto, aparece na área do cliente na hora.
{
const { sb, auth, $, $$, esc, today, plus, brl, dmy, when, month, safeUrl, STAGES: ST, STAGE, PHASES, JOURNEY, journeyIndex, demo } = K;
const TPL = window.K_TPL;
const SI = Object.fromEntries(ST.map((s, i) => [s.id, i]));
const OPEN = ['novo', 'conversa', 'raiok', 'proposta', 'negociacao'], WON = ['fechado', 'execucao', 'renovacao'];
const ORIG = ['Instagram', 'WhatsApp', 'Indicação', 'Site', 'Evento', 'Outro'];
const SERV = ['Marca e identidade', 'Marketing e conteúdo', 'Mídia e performance', 'Sites e experiências', 'CRM e relacionamento', 'Gestão e processos'];
const PAC = ['', 'Raio-K', 'Fragmento', 'Giro', 'Caleidoscópio', 'Projeto avulso'];
const MOT = ['Preço acima do orçamento', 'Não é o momento', 'Escolheu outra agência', 'Parou de responder', 'Fora do nosso perfil', 'Vai fazer internamente', 'Outro motivo'];
const SITE = 'https://agenciakaleidoscopic.com/cliente';
const pad = (n) => String(n).padStart(2, '0');
const due = (s) => (!s ? 'none' : s < today() ? 'late' : s === today() ? 'today' : '');
const nm = (id) => STAGE[id]?.n || id;
const diamond = () => '<svg viewBox="0 0 14 20" aria-hidden="true"><path d="M7 0L14 10 7 20 0 10Z" fill="currentColor"/></svg>';

let leads = new Map(), custom = {}, replies = [], view = 'quadro', q = '', fo = '', cur = null, curTpl = 0, lostId = null, toastT = 0, pollT = 0;
const seen = JSON.parse(localStorage.getItem('kaleido-crm-seen') || '{}');
const unseen = (id) => replies.filter((r) => r.empresa_id === id && r.criado > (seen[id] || '')).length;
const markSeen = (id) => { seen[id] = new Date().toISOString(); localStorage.setItem('kaleido-crm-seen', JSON.stringify(seen)); };

/* ---------- avisos ---------- */
function status(t) { $('#status').textContent = t || ''; $('#status').hidden = !t; }
function toast(msg, acts = []) {
  clearTimeout(toastT);
  const box = $('#toast');
  // Com uma janela aberta, o aviso entra nela: fora dela ficaria atrás e sem clique
  (document.querySelector('dialog[open]') || document.body).appendChild(box);
  box.innerHTML = `<span>${esc(msg)}</span>`;
  acts.forEach((a) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = a.t; b.onclick = () => { box.hidden = true; a.f(); }; box.appendChild(b); });
  box.hidden = false; toastT = setTimeout(() => { box.hidden = true; }, 7000);
}

/* ---------- dados ---------- */
async function loadAll() {
  const [e, c, r] = await Promise.all([
    sb.from('empresas').select('*').order('atualizado', { ascending: false }),
    sb.from('config').select('*').eq('id', 'mensagens'),
    sb.from('novidades').select('*').eq('autor', 'cliente').order('criado', { ascending: false }).limit(200),
  ]);
  if (e.error) { status('Não consegui carregar os contatos. Recarregue a página.'); return; }
  status('');
  leads = new Map(e.data.map((l) => [l.id, l]));
  custom = (c.data && c.data[0] && c.data[0].valor) || {};
  replies = r.data || [];
  render();
}
function schedule() { clearTimeout(pollT); pollT = setTimeout(loadAll, 400); }
async function write(id, data, isNew) {
  const l = leads.get(id) || {};
  leads.set(id, { ...l, ...data, id }); render();
  const r = isNew ? await sb.from('empresas').insert({ ...data, id }) : await sb.from('empresas').update(data).eq('id', id);
  if (r.error) { status('Não consegui salvar agora. Tente de novo em instantes.'); loadAll(); }
}
async function remove(id) {
  leads.delete(id); render();
  const r = await sb.from('empresas').delete().eq('id', id);
  if (r.error) { status('Não consegui excluir agora.'); loadAll(); }
}
const stamp = (l, t) => [...(l.historico || []), { d: Date.now(), t }].slice(-60);

/* ---------- quadro ---------- */
function filtered() { return [...leads.values()].filter((l) => (!fo || l.origem === fo) && (!q || [l.nome, l.empresa, l.nicho, l.dor, l.instagram].join(' ').toLowerCase().includes(q))); }
function card(l) {
  const i = SI[l.etapa] ?? 0, d = due(l.data), s = ST[i], n = unseen(l.id);
  const nx = l.etapa === 'perdido' ? '' : `<p class="nx ${d}">${l.proximo ? esc(l.proximo) : 'Defina o próximo passo'}${l.data ? `<time>${d === 'today' ? 'hoje' : d === 'late' ? 'atrasado · ' + dmy(l.data) : dmy(l.data)}</time>` : ''}</p>`;
  const fases = l.etapa === 'execucao' ? `<div class="fases" role="group" aria-label="Fase do projeto">${PHASES.map((p, k) => {
    const at = PHASES.findIndex((x) => x.id === l.fase);
    return `<button type="button" data-fase="${p.id}" class="${k < at ? 'past' : k === at ? 'on' : ''}" title="${p.n}" aria-label="Fase: ${p.n}" aria-pressed="${k === at}"></button>`;
  }).join('')}<span>${esc(PHASES.find((p) => p.id === l.fase)?.n || 'Escolha a fase')}</span></div>` : '';
  const mv = l.etapa === 'perdido' ? '' : `<div class="mv"><button type="button" data-mv="-1" aria-label="Voltar para ${esc(i > 0 ? ST[i - 1].n : '')}" ${i <= 0 ? 'disabled' : ''}>‹</button><button type="button" data-mv="1" aria-label="Avançar para ${esc(i < 7 ? ST[i + 1].n : '')}" ${i >= 7 ? 'disabled' : ''}>›</button></div>`;
  return `<article class="kcard" draggable="true" data-id="${esc(l.id)}" tabindex="0" style="--c:${s.c}">
<div class="hd"><b>${esc(l.nome || 'Sem nome')}</b>${l.origem ? `<span class="tag">${esc(l.origem)}</span>` : ''}</div>
${l.empresa || l.nicho ? `<p>${esc([l.empresa, l.nicho].filter(Boolean).join(' · '))}</p>` : ''}
${+l.valor ? `<p class="val">${brl(l.valor)}${l.tipo === 'projeto' ? '' : '/mês'}${l.pacote ? ' · ' + esc(l.pacote) : ''}</p>` : l.pacote ? `<p class="val">${esc(l.pacote)}</p>` : ''}
${l.etapa === 'perdido' && l.motivo ? `<p class="mot">${esc(l.motivo)}</p>` : ''}
${l.portal ? `<p class="lens">Área do cliente ligada${n ? ` <span class="badge">${n} nova${n > 1 ? 's' : ''}</span>` : ''}</p>` : ''}
${fases}${nx}${mv}</article>`;
}
function renderBoard() {
  const list = filtered();
  $('#board').innerHTML = ST.map((s) => {
    const it = list.filter((l) => (l.etapa || 'novo') === s.id).sort((a, b) => ((a.data || '9999') < (b.data || '9999') ? -1 : 1));
    const tot = it.reduce((a, l) => a + (+l.valor || 0), 0);
    return `<section class="col" data-st="${s.id}" style="--c:${s.c};--t:${s.t}" aria-label="${esc(s.n)}"><header>${diamond()}<h3>${s.n}</h3><span class="n">${it.length}</span><small>${tot && s.id !== 'perdido' ? brl(tot) + ' estimados' : ''}</small></header><div class="drop">${it.map(card).join('') || `<p class="empty">${s.hint}</p>`}</div></section>`;
  }).join('');
}
function renderKpis() {
  const all = [...leads.values()];
  const sum = (ids) => all.filter((l) => ids.includes(l.etapa)).reduce((a, l) => a + (+l.valor || 0), 0);
  const won = all.filter((l) => WON.includes(l.etapa)).length, lost = all.filter((l) => l.etapa === 'perdido').length;
  const late = all.filter((l) => l.etapa !== 'perdido' && l.data && l.data <= today()).length;
  const news = all.reduce((a, l) => a + unseen(l.id), 0);
  const k = [
    { c: 'var(--cobalt)', b: brl(sum(OPEN)), s: `em negociação · ${all.filter((l) => OPEN.includes(l.etapa)).length} contatos` },
    { c: 'var(--mag)', b: brl(sum(WON)), s: `carteira ativa · ${won} clientes` },
    { c: 'var(--tang)', b: String(late), s: late ? 'passos para hoje ou atrasados' : 'nada atrasado', a: late > 0 },
    { c: 'var(--aqua)', b: String(news), s: news ? 'respostas novas de clientes' : 'nenhuma resposta nova', a: news > 0 },
    { c: 'var(--lime)', b: won + lost ? Math.round((won / (won + lost)) * 100) + '%' : '—', s: 'taxa de fechamento' },
  ];
  $('#kpis').innerHTML = k.map((x) => `<div class="kpi${x.a ? ' alert' : ''}"><i style="background:${x.c}"></i><b>${x.b}</b><span>${x.s}</span></div>`).join('');
}
function renderAgenda() {
  const t = today(), wk = plus(7);
  const act = [...leads.values()].filter((l) => l.etapa !== 'perdido').sort((a, b) => ((a.data || '9999') < (b.data || '9999') ? -1 : 1));
  const g = [
    { h: 'Atrasados', cl: 'late', f: (l) => l.data && l.data < t },
    { h: 'Hoje', f: (l) => l.data === t },
    { h: 'Próximos 7 dias', f: (l) => l.data > t && l.data <= wk },
    { h: 'Mais adiante', f: (l) => l.data > wk },
    { h: 'Sem data definida', f: (l) => !l.data },
  ];
  $('#agenda').innerHTML = g.map((x) => {
    const it = act.filter(x.f);
    return `<section><h2 class="${x.cl || ''}">${x.h}<span>${it.length}</span></h2><ul>${it.map((l) => `<li><button type="button" data-open="${esc(l.id)}" style="--c:${ST[SI[l.etapa] || 0].c}"><strong>${esc(l.proximo || 'Definir próximo passo')}</strong><span>${esc(l.nome || '')}${l.empresa ? ' · ' + esc(l.empresa) : ''} · ${esc(nm(l.etapa))}${l.data ? ' · ' + dmy(l.data) : ''}</span></button></li>`).join('') || '<li class="empty">Nada por aqui.</li>'}</ul></section>`;
  }).join('');
}
const tplText = (t) => custom[t.k] ?? t.m;
function renderLib() {
  if (document.activeElement && document.activeElement.closest('#lib')) return;
  $('#lib').innerHTML = ST.map((s) => `<section class="stg" style="--c:${s.c};--t:${s.t}"><h2>${s.n}</h2><div>${TPL[s.id].map((t) => `<div class="tp"><h3>${esc(t.t)}${t.w ? `<em>${esc(t.w)}</em>` : ''}</h3><textarea data-k="${t.k}" aria-label="${esc(t.t)}">${esc(tplText(t))}</textarea><div class="send"><button type="button" class="btn ghost" data-copy="${t.k}">Copiar</button>${custom[t.k] != null ? `<button type="button" class="btn ghost" data-reset="${t.k}">Restaurar original</button>` : ''}</div></div>`).join('')}</div></section>`).join('');
}
function render() {
  renderKpis();
  if (view === 'quadro') renderBoard();
  if (view === 'agenda') renderAgenda();
  if (view === 'mensagens') renderLib();
  if (cur && $('#dlg').open) { renderHist(); syncPill(); }
}

/* ---------- telas ---------- */
function route() {
  const h = location.hash.slice(1);
  view = ['quadro', 'agenda', 'mensagens'].includes(h) ? h : 'quadro';
  $$('#views a').forEach((a) => (a.dataset.v === view ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')));
  ['quadro', 'agenda', 'mensagens'].forEach((v) => { $('#v-' + v).hidden = v !== view; });
  render();
}
addEventListener('hashchange', route);

/* ---------- mover cartões ---------- */
function move(id, st, motivo) {
  const l = leads.get(id); if (!l || l.etapa === st) return;
  if (st === 'perdido' && motivo == null) { askLost(id); return; }
  const prev = { etapa: l.etapa, fase: l.fase || null, motivo: l.motivo || '', historico: l.historico || [] };
  const data = { etapa: st, historico: stamp(l, 'Moveu de ' + nm(l.etapa) + ' para ' + nm(st) + (motivo ? ' (' + motivo + ')' : '')) };
  if (st === 'execucao' && !l.fase) data.fase = 'diagnostico';
  if (motivo) data.motivo = motivo;
  write(id, data);
  toast(`${l.nome || 'Contato'} foi para ${nm(st)}.${l.portal ? ' O cliente já vê a mudança.' : ''}`, [
    { t: 'Desfazer', f: () => write(id, prev) },
    { t: 'Mensagem pronta', f: () => openLead(id, true) },
  ]);
}
function setPhase(id, fase) {
  const l = leads.get(id); if (!l || l.fase === fase) return;
  const prev = { fase: l.fase || null, historico: l.historico || [] };
  const name = PHASES.find((p) => p.id === fase).n;
  write(id, { fase, historico: stamp(l, 'Fase do projeto: ' + name) });
  toast(`${l.empresa || l.nome}: fase ${name}.${l.portal ? ' O cliente já vê a mudança.' : ''}`, [{ t: 'Desfazer', f: () => write(id, prev) }]);
}
function askLost(id) {
  lostId = id;
  $('#l-chips').innerHTML = MOT.map((m, i) => `<label><input type="radio" name="mot" value="${esc(m)}" ${i === 0 ? 'checked' : ''}>${esc(m)}</label>`).join('');
  $('#lost').showModal();
}
$('#lform').addEventListener('submit', (e) => { e.preventDefault(); const v = $('#lform').querySelector('input[name=mot]:checked')?.value || 'Outro motivo'; $('#lost').close(); if (lostId) move(lostId, 'perdido', v); lostId = null; });
$('#l-cancel').onclick = () => { $('#lost').close(); lostId = null; };

const board = $('#board');
board.addEventListener('click', (e) => {
  const c = e.target.closest('.kcard'); if (!c) return;
  const f = e.target.closest('[data-fase]');
  if (f) { setPhase(c.dataset.id, f.dataset.fase); return; }
  const mv = e.target.closest('[data-mv]');
  if (mv) { const l = leads.get(c.dataset.id); const i = (SI[l.etapa] ?? 0) + +mv.dataset.mv; if (i >= 0 && i <= 7) move(l.id, ST[i].id); return; }
  openLead(c.dataset.id);
});
board.addEventListener('keydown', (e) => { const c = e.target.closest('.kcard'); if (c && e.target === c && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); openLead(c.dataset.id); } });
board.addEventListener('dragstart', (e) => { const c = e.target.closest('.kcard'); if (!c) return; e.dataTransfer.setData('text/plain', c.dataset.id); e.dataTransfer.effectAllowed = 'move'; c.classList.add('drag'); });
board.addEventListener('dragend', (e) => { e.target.closest?.('.kcard')?.classList.remove('drag'); $$('.col.over').forEach((x) => x.classList.remove('over')); });
board.addEventListener('dragover', (e) => { const col = e.target.closest('.col'); if (!col) return; e.preventDefault(); $$('.col.over').forEach((x) => x !== col && x.classList.remove('over')); col.classList.add('over'); });
board.addEventListener('drop', (e) => { const col = e.target.closest('.col'); if (!col) return; e.preventDefault(); col.classList.remove('over'); const id = e.dataTransfer.getData('text/plain'); if (id) move(id, col.dataset.st); });
$('#agenda').addEventListener('click', (e) => { const b = e.target.closest('[data-open]'); if (b) openLead(b.dataset.open); });

/* ---------- ficha do contato ---------- */
const sel = (el, opts, lab) => { el.innerHTML = opts.map((o, i) => `<option value="${esc(o)}">${esc(lab ? lab[i] : o || 'Ainda não definido')}</option>`).join(''); };
sel($('#f-origem'), ORIG); sel($('#f-etapa'), ST.map((s) => s.id), ST.map((s) => s.n)); sel($('#f-pacote'), PAC); sel($('#f-motivo'), ['', ...MOT]);
sel($('#f-fase'), PHASES.map((p) => p.id), PHASES.map((p) => p.n));
$('#fo').insertAdjacentHTML('beforeend', ORIG.map((o) => `<option>${esc(o)}</option>`).join(''));
$('#f-serv').innerHTML = SERV.map((s, i) => `<label><input type="checkbox" value="${esc(s)}" id="sv${i}">${esc(s)}</label>`).join('');
const F = ['nome', 'empresa', 'whats', 'insta', 'nicho', 'origem', 'etapa', 'fase', 'pacote', 'valor', 'tipo', 'dor', 'prox', 'data', 'motivo'];
const KEY = { whats: 'whatsapp', insta: 'instagram', prox: 'proximo' };
const firstName = (n) => String(n || '').trim().split(/\s+/)[0] || '';
function fill(m, l) {
  const v = { nome: firstName(l.nome), empresa: l.empresa || 'sua empresa', dor: (l.dor || '').trim().replace(/[.\s]+$/, '') || 'o que você me contou', origem: l.origem || 'Instagram' };
  return m.replace(/\{(nome|empresa|dor|origem)\}/g, (_, k) => v[k]);
}
function waNum(w) { let d = String(w || '').replace(/\D/g, ''); if (!d) return ''; if (!d.startsWith('55')) d = '55' + d; return d; }
function formLead() {
  const o = {};
  F.forEach((f) => { o[KEY[f] || f] = $('#f-' + f).value.trim(); });
  o.valor = o.valor ? Number(o.valor) : 0;
  o.fase = o.etapa === 'execucao' ? o.fase || 'diagnostico' : (cur && leads.get(cur)?.fase) || null;
  o.data = o.data || null;
  o.servicos = $$('#f-serv input:checked').map((x) => x.value);
  return o;
}
function renderMsg() {
  const l = { ...(cur ? leads.get(cur) : {}), ...formLead() };
  const list = TPL[l.etapa] || TPL.novo; if (curTpl >= list.length) curTpl = 0;
  $('#m-tabs').innerHTML = list.map((t, i) => `<button type="button" data-t="${i}" aria-pressed="${i === curTpl}">${esc(t.t)}${t.w ? ' · ' + esc(t.w) : ''}</button>`).join('');
  $('#m-text').value = fill(tplText(list[curTpl]), l); updWa();
}
function updWa() {
  const n = waNum($('#f-whats').value), a = $('#m-wa');
  a.href = (n ? 'https://wa.me/' + n : 'https://wa.me/') + '?text=' + encodeURIComponent($('#m-text').value);
  $('#m-num').textContent = n ? 'Envia para +' + n : 'Sem número: o WhatsApp vai pedir o contato.';
}
function renderHist() {
  const l = leads.get(cur); const h = ((l && l.historico) || []).slice().reverse();
  $('#hist').innerHTML = h.map((x) => `<li><time>${new Date(x.d).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}</time>${esc(x.t)}</li>`).join('') || '<li>Sem anotações ainda.</li>';
}
function syncDlgColor() {
  const s = ST[SI[$('#f-etapa').value] || 0];
  const d = $('#dlg .dh'); d.style.setProperty('--c', s.c); d.style.setProperty('--t', s.t);
  $('#l-motivo').hidden = $('#f-etapa').value !== 'perdido';
  $('#l-fase').hidden = $('#f-etapa').value !== 'execucao';
}
function syncPill() {
  const l = cur && leads.get(cur);
  $('#d-pill').hidden = !(l && l.portal);
  const n = cur ? unseen(cur) : 0;
  $('#t-badge').hidden = !n; $('#t-badge').textContent = n;
}
const PANELS = { contato: '#form', pront: '#p-pront', area: '#p-area' };
let pront = null; // prontuário aberto
function closePront() { if (pront) { pront.fechar(); pront = null; } }
function tab(which) {
  for (const [t, panel] of Object.entries(PANELS)) {
    $('#t-' + t).setAttribute('aria-selected', String(t === which));
    $(panel).hidden = t !== which;
  }
  closePront();
  if (which === 'area' && cur) { markSeen(cur); syncPill(); renderArea(); render(); }
  if (which === 'pront' && cur) { const id = cur; pront = K_PRONT_EDITOR.abrir({ box: $('#p-pront'), empresa: leads.get(id), areaLigada: () => Boolean(leads.get(id)?.portal), toast, copiar: copy }); }
}
$('#t-contato').onclick = () => tab('contato');
$('#t-pront').onclick = () => { if ($('#p-pront').hidden) tab('pront'); };
$('#t-area').onclick = () => tab('area');
function openLead(id, toMsg, toArea) {
  cur = id || null; curTpl = 0;
  const l = id ? leads.get(id) : { etapa: 'novo', origem: 'Instagram', tipo: 'mensal', data: today(), proximo: 'Responder e entender a dor' };
  if (id && !l) return;
  F.forEach((f) => { const v = l[KEY[f] || f]; $('#f-' + f).value = v == null ? '' : v; });
  if (!l.tipo) $('#f-tipo').value = 'mensal';
  if (!l.fase) $('#f-fase').value = 'diagnostico';
  $$('#f-serv input').forEach((x) => { x.checked = (l.servicos || []).includes(x.value); });
  $('#d-title').textContent = id ? l.empresa || l.nome || 'Contato' : 'Novo contato';
  $('#histsec').hidden = !id; $('#d-del').hidden = !id; $('#d-del').textContent = 'Excluir'; delete $('#d-del').dataset.arm;
  ['#t-pront', '#t-area'].forEach((t) => { $(t).disabled = !id; $(t).title = id ? '' : 'Salve o contato primeiro'; });
  syncDlgColor(); syncPill(); renderMsg(); if (id) renderHist();
  tab(toArea ? 'area' : 'contato');
  $('#dlg').showModal();
  if (toMsg) $('#msgsec').scrollIntoView({ block: 'start' }); else if (!id) $('#f-nome').focus();
}
$('#add').onclick = () => openLead(null);
$('#d-close').onclick = $('#d-cancel').onclick = () => $('#dlg').close();
$('#f-etapa').addEventListener('change', () => { curTpl = 0; syncDlgColor(); renderMsg(); });
['#f-nome', '#f-empresa', '#f-dor', '#f-origem'].forEach((s) => $(s).addEventListener('input', renderMsg));
$('#f-whats').addEventListener('input', updWa);
$('#m-text').addEventListener('input', updWa);
$('#m-tabs').addEventListener('click', (e) => { const b = e.target.closest('[data-t]'); if (b) { curTpl = +b.dataset.t; renderMsg(); } });
async function copy(t, ok) { try { await navigator.clipboard.writeText(t); toast(ok || 'Copiado.'); } catch (_) { toast('Não consegui copiar. Selecione o texto e copie manualmente.'); } }
$('#m-copy').onclick = () => copy($('#m-text').value, 'Mensagem copiada. É só colar no WhatsApp.');
$('#m-wa').addEventListener('click', () => { if (!cur) return; const l = leads.get(cur); const t = (TPL[l.etapa] || [])[curTpl]; write(cur, { historico: stamp(l, 'Abriu mensagem no WhatsApp: ' + (t ? t.t : '')) }); });
$('#h-add').onclick = () => { const t = $('#h-text').value.trim(); if (!t || !cur) return; const l = leads.get(cur); write(cur, { historico: stamp(l, t) }); $('#h-text').value = ''; };
$('#h-text').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); $('#h-add').click(); } });
$('#form').addEventListener('submit', (e) => {
  e.preventDefault(); const o = formLead();
  if (!o.nome) { $('#f-nome').focus(); return; }
  if (o.etapa !== 'perdido') o.motivo = ''; else if (!o.motivo) o.motivo = 'Outro motivo';
  if (cur) {
    const l = leads.get(cur);
    const notes = [];
    if (l.etapa !== o.etapa) notes.push('Moveu de ' + nm(l.etapa) + ' para ' + nm(o.etapa));
    if (o.etapa === 'execucao' && l.fase !== o.fase) notes.push('Fase do projeto: ' + PHASES.find((p) => p.id === o.fase).n);
    o.historico = notes.reduce((h, t) => [...h, { d: Date.now(), t }], l.historico || []).slice(-60);
    write(cur, o); toast('Alterações salvas.');
  } else {
    const id = K.uuid();
    o.historico = [{ d: Date.now(), t: 'Contato cadastrado (' + (o.origem || 'origem não informada') + ')' }];
    write(id, o, true); toast(o.nome + ' entrou no funil.');
  }
  $('#dlg').close();
});
$('#d-del').onclick = () => {
  const b = $('#d-del'); if (!b.dataset.arm) { b.dataset.arm = '1'; b.textContent = 'Confirmar exclusão (apaga também a área do cliente)'; return; }
  const id = cur, l = leads.get(id); $('#dlg').close(); remove(id);
  toast((l.nome || 'Contato') + ' excluído.');
};
$('#dlg').addEventListener('close', () => { closePront(); cur = null; document.body.appendChild($('#toast')); });

/* ---------- aba "Área do cliente" ---------- */
let area = null; // dados carregados da empresa aberta
async function loadArea(id) {
  const q = (t, col, asc) => sb.from(t).select('*').eq('empresa_id', id).order(col, { ascending: asc });
  const [mem, tar, apr, arq, rel, nov] = await Promise.all([q('membros', 'criado', true), q('tarefas', 'prazo', true), q('aprovacoes', 'criado', false), q('arquivos', 'criado', false), q('relatorios', 'mes', false), q('novidades', 'criado', false)]);
  return { membros: mem.data || [], tarefas: tar.data || [], aprovacoes: apr.data || [], arquivos: arq.data || [], relatorios: rel.data || [], novidades: nov.data || [] };
}
async function renderArea() {
  const id = cur; if (!id) return;
  const l = leads.get(id);
  const box = $('#p-area');
  if (!area || area.id !== id) box.innerHTML = '<p class="note">Carregando…</p>';
  const data = await loadArea(id);
  if (cur !== id) return;
  area = { id, ...data };
  const idx = journeyIndex(l.etapa, l.fase);
  const st = { a_fazer: 'A fazer', fazendo: 'Fazendo', feito: 'Feito' };
  const ap = { pendente: 'Esperando o cliente', aprovado: 'Aprovado', ajustes: 'Pediu ajustes' };
  const invite = `Oi, ${firstName(l.nome)}! A área da ${l.empresa || 'sua empresa'} na Kaleidoscopic já está no ar: ${SITE}\n\nÉ só entrar com o seu e-mail (${area.membros.map((m) => m.email).join(' ou ') || 'cadastrado com a gente'}) e digitar o código que chega nele. Lá você acompanha cada etapa, aprova as peças e encontra todos os arquivos, sem precisar me esperar responder.`;
  box.innerHTML = `
  <section class="asec on-off">
    <label class="switch"><input type="checkbox" id="a-portal" ${l.portal ? 'checked' : ''}><span></span>Área do cliente ligada</label>
    <p class="note">O cliente vê: <b>${idx < 0 ? 'Projeto pausado' : `etapa ${idx + 1} de 10, ${esc(JOURNEY[idx].n)}`}</b>. Para mudar, mova o cartão no quadro ou troque a fase.</p>
    <a class="btn ghost" href="${demo ? 'cliente.html?demo' : 'cliente.html'}" target="_blank" rel="noopener">Ver como o cliente vê ↗</a>
  </section>

  <section class="asec">
    <h3>Recado no topo da área</h3>
    <div class="inline"><textarea id="a-recado" rows="2" placeholder="Ex.: Oi, Marina! Esta semana fechamos o nome da marca.">${esc(l.recado || '')}</textarea><button type="button" class="btn ghost" id="a-recado-save">Salvar recado</button></div>
  </section>

  <section class="asec">
    <h3>Quem pode entrar</h3>
    <ul class="alist">${area.membros.map((m) => `<li><span>${esc(m.email)}${m.nome ? ' · ' + esc(m.nome) : ''}</span><button type="button" class="x2" data-del="membros:${esc(m.id)}" aria-label="Remover ${esc(m.email)}">×</button></li>`).join('') || '<li class="none">Nenhum e-mail ainda. Adicione o e-mail do cliente para ele entrar.</li>'}</ul>
    <form class="inline plain" data-add="membros"><input name="email" type="email" required placeholder="email@cliente.com" aria-label="E-mail do cliente"><input name="nome" placeholder="Nome (opcional)" aria-label="Nome"><button class="btn ghost">Adicionar</button></form>
    ${area.membros.length ? `<div class="send"><a class="btn wa" target="_blank" rel="noopener" href="${(waNum(l.whatsapp) ? 'https://wa.me/' + waNum(l.whatsapp) : 'https://wa.me/') + '?text=' + encodeURIComponent(invite)}">Mandar convite no WhatsApp</a></div>` : ''}
  </section>

  <section class="asec">
    <h3>Pendências do cliente e tarefas da agência</h3>
    <ul class="alist">${area.tarefas.map((t) => `<li class="${t.status}"><span class="who ${t.com}">${t.com === 'cliente' ? 'Cliente' : 'Agência'}</span><span><b>${esc(t.titulo)}</b>${t.prazo ? ' · até ' + dmy(t.prazo) : ''}</span>
      <select data-status="${esc(t.id)}" aria-label="Situação">${Object.entries(st).map(([k, v]) => `<option value="${k}" ${t.status === k ? 'selected' : ''}>${v}</option>`).join('')}</select>
      <button type="button" class="x2" data-del="tarefas:${esc(t.id)}" aria-label="Apagar tarefa">×</button></li>`).join('') || '<li class="none">Nada ainda.</li>'}</ul>
    <form class="inline plain" data-add="tarefas"><input name="titulo" required placeholder="O que precisa ser feito" aria-label="Tarefa"><select name="com" aria-label="Com quem"><option value="cliente">Com o cliente</option><option value="agencia">Com a agência</option></select><input name="prazo" type="date" aria-label="Prazo"><input name="detalhe" placeholder="Detalhe (opcional)" aria-label="Detalhe"><button class="btn ghost">Adicionar</button></form>
  </section>

  <section class="asec">
    <h3>Para o cliente aprovar</h3>
    <ul class="alist">${area.aprovacoes.map((a) => `<li class="ap-${a.status}"><span class="who">${ap[a.status]}</span><span><b>${esc(a.titulo)}</b>${a.comentario ? `<br><i>“${esc(a.comentario)}”</i>` : ''}</span><button type="button" class="x2" data-del="aprovacoes:${esc(a.id)}" aria-label="Apagar">×</button></li>`).join('') || '<li class="none">Nenhuma peça enviada.</li>'}</ul>
    <form class="inline plain" data-add="aprovacoes"><input name="titulo" required placeholder="Nome da peça" aria-label="Nome da peça"><input name="link" type="url" placeholder="Link (Canva, Drive, Figma)" aria-label="Link"><input name="imagem" type="url" placeholder="Link de uma imagem de prévia (opcional)" aria-label="Imagem de prévia"><input name="detalhe" placeholder="Explicação curta" aria-label="Explicação"><button class="btn ghost">Enviar para aprovação</button></form>
  </section>

  <section class="asec">
    <h3>Arquivos e entregas</h3>
    <ul class="alist">${area.arquivos.map((f) => `<li><span class="who">${esc(f.tipo || '')}</span><span><a href="${esc(safeUrl(f.link) || '#')}" target="_blank" rel="noopener">${esc(f.titulo)}</a></span><button type="button" class="x2" data-del="arquivos:${esc(f.id)}" aria-label="Apagar">×</button></li>`).join('') || '<li class="none">Nenhum arquivo.</li>'}</ul>
    <form class="inline plain" data-add="arquivos"><input name="titulo" required placeholder="Nome do arquivo" aria-label="Nome do arquivo"><input name="link" type="url" required placeholder="Link (Drive, Canva...)" aria-label="Link"><select name="tipo" aria-label="Tipo"><option>entrega</option><option>logo</option><option>manual</option><option>documento</option><option>relatório</option><option>contrato</option></select><button class="btn ghost">Adicionar</button></form>
  </section>

  <section class="asec">
    <h3>Relatório do mês</h3>
    <ul class="alist">${area.relatorios.map((r) => `<li><span class="who">${esc(month(r.mes))}</span><span>${r.alcance ?? '—'} alcance · ${r.contatos ?? '—'} contatos · ${r.vendas ?? '—'} vendas</span><button type="button" class="x2" data-del="relatorios:${esc(r.id)}" aria-label="Apagar">×</button></li>`).join('') || '<li class="none">Nenhum relatório.</li>'}</ul>
    <form class="inline plain" data-add="relatorios"><input name="mes" type="month" required aria-label="Mês"><input name="alcance" type="number" min="0" placeholder="Alcance" aria-label="Alcance"><input name="contatos" type="number" min="0" placeholder="Contatos" aria-label="Contatos"><input name="vendas" type="number" min="0" placeholder="Vendas" aria-label="Vendas"><input name="destaque" placeholder="Destaque do mês" aria-label="Destaque"><input name="link" type="url" placeholder="Link do relatório completo" aria-label="Link"><button class="btn ghost">Publicar</button></form>
  </section>

  <section class="asec">
    <h3>Novidades e recados</h3>
    <form class="inline plain" data-add="novidades"><input name="texto" required placeholder="Publicar uma novidade para o cliente" aria-label="Novidade"><button class="btn ghost">Publicar</button></form>
    <ol class="feed">${area.novidades.slice(0, 40).map((n) => `<li class="${n.autor}"><span>${{ agencia: 'Você', sistema: 'Automático', cliente: 'Cliente' }[n.autor]} · ${when(n.criado)}</span>${esc(n.texto)}</li>`).join('') || '<li class="none">Sem novidades.</li>'}</ol>
  </section>`;
}
$('#p-area').addEventListener('change', async (e) => {
  if (e.target.id === 'a-portal') {
    const on = e.target.checked;
    await write(cur, { portal: on, historico: stamp(leads.get(cur), on ? 'Ligou a área do cliente' : 'Desligou a área do cliente') });
    syncPill(); toast(on ? 'Área do cliente ligada.' : 'Área do cliente desligada: o cliente não vê mais nada.');
    return;
  }
  const s = e.target.closest('[data-status]');
  if (s) {
    const r = await sb.from('tarefas').update({ status: s.value, feito_em: s.value === 'feito' ? new Date().toISOString() : null }).eq('id', s.dataset.status);
    if (r.error) toast('Não consegui salvar.'); else renderArea();
  }
});
$('#p-area').addEventListener('click', async (e) => {
  if (e.target.id === 'a-recado-save') {
    await write(cur, { recado: $('#a-recado').value.trim() });
    toast('Recado salvo. Ele aparece no topo da área do cliente.');
    return;
  }
  const d = e.target.closest('[data-del]');
  if (d) {
    const [t, id] = d.dataset.del.split(':');
    const r = await sb.from(t).delete().eq('id', id);
    if (r.error) toast('Não consegui apagar.'); else renderArea();
  }
});
$('#p-area').addEventListener('submit', async (e) => {
  const f = e.target.closest('[data-add]'); if (!f) return;
  e.preventDefault();
  const t = f.dataset.add;
  const row = { empresa_id: cur };
  for (const [k, v] of new FormData(f)) { if (String(v).trim() !== '') row[k] = String(v).trim(); }
  if (t === 'membros') row.email = row.email.toLowerCase();
  if (t === 'relatorios') { row.mes += '-01'; ['alcance', 'contatos', 'vendas'].forEach((k) => { if (row[k] != null) row[k] = Number(row[k]); }); }
  if (t === 'novidades') row.autor = 'agencia';
  const r = await sb.from(t).insert(row);
  if (r.error) { toast(t === 'membros' && r.error.status === 409 ? 'Este e-mail já tem acesso.' : 'Não consegui salvar.'); return; }
  if (t === 'membros' && !leads.get(cur).portal) toast('E-mail adicionado. Lembre de ligar a área do cliente no topo desta aba.');
  renderArea();
});

/* ---------- mensagens-padrão ---------- */
const lib = $('#lib');
let libT = 0;
async function saveCustom() { const r = await sb.from('config').upsert({ id: 'mensagens', valor: { ...custom } }); if (r.error) status('Não consegui salvar a mensagem editada.'); }
lib.addEventListener('input', (e) => { const ta = e.target.closest('textarea'); if (!ta) return; custom[ta.dataset.k] = ta.value; clearTimeout(libT); libT = setTimeout(saveCustom, 800); });
lib.addEventListener('focusout', (e) => { if (e.target.closest('textarea')) setTimeout(() => { if (!lib.contains(document.activeElement)) renderLib(); }, 0); });
lib.addEventListener('click', (e) => {
  const c = e.target.closest('[data-copy]'); if (c) { copy(lib.querySelector(`textarea[data-k="${c.dataset.copy}"]`).value, 'Mensagem copiada.'); return; }
  const r = e.target.closest('[data-reset]'); if (r) { delete custom[r.dataset.reset]; saveCustom(); renderLib(); }
});

/* ---------- busca, planilha, importação ---------- */
$('#q').addEventListener('input', (e) => { q = e.target.value.trim().toLowerCase(); renderBoard(); });
$('#fo').addEventListener('change', (e) => { fo = e.target.value; renderBoard(); });
$('#csv').onclick = () => {
  const cols = [['nome', 'Nome'], ['empresa', 'Empresa'], ['whatsapp', 'WhatsApp'], ['instagram', 'Instagram'], ['nicho', 'Nicho'], ['origem', 'Origem'], ['etapa', 'Etapa'], ['fase', 'Fase'], ['pacote', 'Pacote'], ['valor', 'Valor'], ['tipo', 'Cobrança'], ['dor', 'Dor'], ['servicos', 'Frentes'], ['proximo', 'Próximo passo'], ['data', 'Data'], ['motivo', 'Motivo da perda'], ['portal', 'Área do cliente']];
  const cell = (v) => '"' + String(Array.isArray(v) ? v.join('; ') : v ?? '').replace(/"/g, '""') + '"';
  const rows = [cols.map((c) => cell(c[1])).join(',')].concat([...leads.values()].map((l) => cols.map((c) => cell(c[0] === 'etapa' ? nm(l.etapa) : c[0] === 'portal' ? (l.portal ? 'sim' : 'não') : l[c[0]])).join(',')));
  copy(rows.join('\n'), 'Planilha copiada. Cole no Google Sheets ou Excel.');
};
$('#imp').onclick = () => { $('#i-err').textContent = ''; $('#impd').showModal(); };
$('#i-cancel').onclick = () => $('#impd').close();
$('#iform').addEventListener('submit', async (e) => {
  e.preventDefault();
  let list;
  try { list = JSON.parse($('#i-text').value); if (!Array.isArray(list)) list = Object.entries(list).map(([id, v]) => ({ id, ...v })); }
  catch (_) { $('#i-err').textContent = 'Não entendi o texto colado. Confira se é a lista completa, começando com [ ou {.'; return; }
  const fields = ['nome', 'empresa', 'whatsapp', 'instagram', 'nicho', 'origem', 'etapa', 'fase', 'pacote', 'valor', 'tipo', 'dor', 'servicos', 'proximo', 'data', 'motivo', 'historico'];
  const isUuid = (s) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s || '');
  const rows = list.filter((x) => x && x.nome).map((x) => {
    const r = { id: isUuid(x.id) ? x.id : K.uuid() };
    fields.forEach((f) => { if (x[f] !== undefined) r[f] = x[f]; });
    if (!SI.hasOwnProperty(r.etapa)) r.etapa = 'novo';
    if (!PHASES.some((p) => p.id === r.fase)) r.fase = null;
    r.valor = Number(r.valor) || 0; r.servicos = Array.isArray(r.servicos) ? r.servicos : [];
    r.historico = Array.isArray(r.historico) ? r.historico : [];
    r.data = r.data || null;
    return r;
  });
  if (!rows.length) { $('#i-err').textContent = 'Nenhum contato com nome encontrado.'; return; }
  const r = await sb.from('empresas').upsert(rows);
  if (r.error) { $('#i-err').textContent = 'Não consegui importar agora.'; return; }
  $('#impd').close(); $('#i-text').value = ''; toast(rows.length + (rows.length > 1 ? ' contatos importados.' : ' contato importado.')); loadAll();
});

/* ---------- entrada ---------- */
const VIEWS = ['login', 'off', 'loading', 'denied', 'app'];
const show = (v) => { VIEWS.forEach((x) => { $('#v-' + x).hidden = x !== v; }); $('#views').hidden = $('#acts').hidden = v !== 'app'; };
if (demo) {
  const bar = $('#demo-bar'); bar.hidden = false;
  bar.innerHTML = `Demonstração com dados de exemplo, salvos só neste navegador. Mova o cartão da Pizzaria Exemplo ou troque a fase dela e abra a <a href="cliente.html?demo" target="_blank" rel="noopener">área do cliente de demonstração</a> para ver a mudança. <button type="button" id="demo-reset">Restaurar exemplo</button>`;
  bar.addEventListener('click', (e) => { if (e.target.id === 'demo-reset') { sb.resetDemo(); loadAll(); toast('Exemplo restaurado.'); } });
  $('#l-email').value = K.DEMO_ADMIN;
} else {
  $('#l-email-wrap').hidden = true;
}
$('#login').addEventListener('submit', (e) => { e.preventDefault(); auth.sendLink($('#l-email').value.trim().toLowerCase()); });
$('#sair').onclick = $('#d-sair').onclick = () => auth.signOut();
let who;
async function start(s) {
  const id = s ? (s.off ? 'off' : s.user.id) : null;
  if (id === who) return; who = id;
  sb.removeAllChannels();
  if (!s) { show('login'); return; }
  if (s.off) { $('#o-code').textContent = s.status || '—'; show('off'); return; }
  if (!s.admin) { $('#d-email').textContent = s.user.email; show('denied'); return; }
  show('loading');
  await loadAll();
  show('app'); route();
  const ch = sb.channel('crm');
  ['empresas', 'novidades'].forEach((t) => ch.on('postgres_changes', { event: '*', schema: 'public', table: t }, () => { if (!document.querySelector('dialog[open]')) schedule(); }));
  ch.subscribe();
}
auth.onChange(start);
auth.session().then(start);
}
