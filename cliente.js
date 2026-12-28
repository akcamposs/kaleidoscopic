// Kaleidoscopic: Lente, a área do cliente.
// O cliente entra com um link no e-mail e vê só o próprio projeto.
{
  const { sb, auth, $, esc, dmy, when, month, safeUrl, today, JOURNEY, journeyIndex, demo } = K;
  const views = ['login', 'off', 'loading', 'empty', 'app'];
  const show = (v) => views.forEach((x) => { $('#v-' + x).hidden = x !== v; });
  let projects = [], current = null, email = '', channel = null, loadTimer = 0;

  function toast(text) {
    const t = $('#toast');
    t.textContent = text; t.hidden = false;
    clearTimeout(toast.t); toast.t = setTimeout(() => { t.hidden = true; }, 4000);
  }

  // ---------- modo demonstração ----------
  if (demo) {
    const bar = $('#demo-bar');
    bar.hidden = false;
    bar.innerHTML = `Demonstração com dados de exemplo, salvos só neste navegador. Entre com <b>${esc(K.DEMO_CLIENT)}</b> para ver como o cliente enxerga, e mude a etapa no <a href="crm.html?demo">CRM de demonstração</a> para ver a atualização automática. <button type="button" id="demo-reset">Restaurar exemplo</button>`;
    $('#l-email').value = K.DEMO_CLIENT;
    bar.addEventListener('click', (e) => { if (e.target.id === 'demo-reset') { sb.resetDemo(); load(); toast('Exemplo restaurado.'); } });
  }

  // ---------- entrada ----------
  if (!demo) $('#l-email-wrap').hidden = true;
  $('#login').addEventListener('submit', async (event) => {
    event.preventDefault();
    if (!demo) { auth.sendLink(); return; }
    const value = $('#l-email').value.trim().toLowerCase();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(value)) { $('#l-err').textContent = 'Confira o e-mail digitado.'; $('#l-email').focus(); return; }
    $('#l-err').textContent = '';
    $('#l-btn').disabled = true; $('#l-btn').textContent = 'Entrando…';
    try {
      await auth.sendLink(value);
    } catch (e) {
      $('#l-err').textContent = 'Não consegui entrar agora. Tente de novo em instantes.';
    }
    $('#l-btn').disabled = false; $('#l-btn').textContent = 'Entrar com meu e-mail';
  });
  const signOut = async () => { await auth.signOut(); };
  $('#sair').addEventListener('click', signOut);
  $('#e-sair').addEventListener('click', signOut);

  // ---------- dados ----------
  async function load() {
    const { data, error } = await sb.rpc('meu_projeto');
    if (error) { toast('Não consegui carregar seu projeto. Recarregue a página.'); return; }
    projects = data || [];
    if (!projects.length) { $('#e-email').textContent = email; show('empty'); return; }
    if (!current || !projects.some((p) => p.id === current)) current = projects[0].id;
    $('#a-pick-wrap').hidden = projects.length < 2;
    $('#a-pick').innerHTML = projects.map((p) => `<option value="${esc(p.id)}">${esc(p.empresa)}</option>`).join('');
    $('#a-pick').value = current;
    await loadDetails();
    show('app');
    listen();
  }
  $('#a-pick').addEventListener('change', (e) => { current = e.target.value; loadDetails(); listen(); });

  async function loadDetails() {
    const p = projects.find((x) => x.id === current);
    const q = (t, col, asc) => sb.from(t).select('*').eq('empresa_id', current).order(col, { ascending: asc });
    const [tar, apr, arq, rel, nov, pro] = await Promise.all([
      q('tarefas', 'prazo', true), q('aprovacoes', 'criado', false), q('arquivos', 'criado', false),
      q('relatorios', 'mes', false), q('novidades', 'criado', false), q('prontuarios_cliente', 'atualizado', false),
    ]);
    render(p, tar.data || [], apr.data || [], arq.data || [], rel.data || [], nov.data || []);
    renderPront((pro.data || [])[0]);
  }

  // Atualização ao vivo: quando a Ana muda algo no CRM, a tela muda sozinha
  function listen() {
    if (channel) sb.removeAllChannels();
    const refresh = () => { clearTimeout(loadTimer); loadTimer = setTimeout(load, 300); };
    channel = sb.channel('lente-' + current);
    for (const t of ['novidades', 'tarefas', 'aprovacoes', 'arquivos', 'relatorios', 'prontuarios_cliente']) {
      channel.on('postgres_changes', { event: '*', schema: 'public', table: t, filter: 'empresa_id=eq.' + current }, refresh);
    }
    channel.subscribe();
  }

  // ---------- desenho ----------
  function firstName(n) { return String(n || '').trim().split(/\s+/)[0]; }
  function greeting() { const h = new Date().getHours(); return h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite'; }

  function rosette(idx) {
    const N = JOURNEY.length, svg = $('#rosette');
    const petal = (i, cls, fill) => {
      const a = (i * 360) / N - 90;
      return `<g transform="rotate(${a})" class="${cls}"><path d="M24 0 L58 -13 L96 0 L58 13 Z" fill="${fill}"/><circle cx="102" cy="0" r="3.2" fill="${fill}"/></g>`;
    };
    let art = '';
    // fragmentos espelhados entre as pétalas já vividas (o "caleidoscópio" vai se completando)
    for (let i = 0; i < N; i++) {
      if (i > idx) continue;
      const c = JOURNEY[i].c, a = (i * 360) / N - 90 + 180 / N;
      art += `<g transform="rotate(${a})" opacity=".55"><circle cx="70" cy="0" r="7" fill="${c}"/><path d="M36 0 L46 -6 L56 0 L46 6Z" fill="${c}"/></g>`;
    }
    for (let i = 0; i < N; i++) {
      art += i < idx ? petal(i, 'done', JOURNEY[i].c) : i === idx ? petal(i, 'now', JOURNEY[i].c) : petal(i, 'next', 'none');
    }
    const pct = idx < 0 ? 0 : Math.round(((idx + 1) / N) * 100);
    svg.innerHTML = `<title id="ros-t">Andamento do projeto: ${idx < 0 ? 'pausado' : `etapa ${idx + 1} de ${N}, ${esc(JOURNEY[idx].n)}`}</title>
      <circle r="108" class="disc-bg"/>${art}
      <circle r="21" class="hub"/><text y="5" class="pct">${idx < 0 ? '—' : pct + '%'}</text>`;
    $('#ros-cap').innerHTML = idx < 0 ? 'Projeto pausado. Quando quiser retomar, é só chamar.' : `Etapa ${idx + 1} de ${N}: <b>${esc(JOURNEY[idx].n)}</b>`;
  }

  function render(p, tarefas, aprov, arquivos, relatorios, novidades) {
    const idx = journeyIndex(p.etapa, p.fase);
    const step = JOURNEY[idx];
    $('#a-kicker').textContent = p.empresa;
    $('#a-title').textContent = `${greeting()}, ${firstName(p.nome) || 'tudo bem'}!`;
    $('#a-sub').innerHTML = idx < 0 ? 'Seu projeto está pausado no momento.'
      : `Agora estamos em <b style="--c:${step.c}" class="hl">${esc(step.n)}</b>. ${esc(step.d)}`;
    $('#a-recado').hidden = !p.recado;
    $('#a-recado').innerHTML = p.recado ? `<span>Recado da Ana</span>${esc(p.recado)}` : '';
    rosette(idx);

    $('#journey').innerHTML = JOURNEY.map((j, i) => `<li class="${i < idx ? 'done' : i === idx ? 'now' : ''}" style="--c:${j.c}" ${i === idx ? 'aria-current="step"' : ''}><i></i><b>${esc(j.n)}</b><small>${i < idx ? 'Concluída' : i === idx ? 'Agora' : 'A seguir'}</small></li>`).join('');

    // pendências do cliente
    const mine = tarefas.filter((t) => t.com === 'cliente');
    const open = mine.filter((t) => t.status !== 'feito');
    const pendAprov = aprov.filter((a) => a.status === 'pendente');
    $('#c-pend').textContent = open.length || '';
    $('#pend').innerHTML = mine.length ? mine.sort((a, b) => (a.status === 'feito') - (b.status === 'feito')).map((t) => {
      const late = t.status !== 'feito' && t.prazo && t.prazo < today();
      return `<li class="${t.status === 'feito' ? 'ok' : ''}">
        <button type="button" class="check" data-done="${esc(t.id)}" data-v="${t.status !== 'feito'}" aria-pressed="${t.status === 'feito'}" aria-label="${t.status === 'feito' ? 'Desmarcar' : 'Marcar como feito'}: ${esc(t.titulo)}"></button>
        <div><b>${esc(t.titulo)}</b>${t.detalhe ? `<p>${esc(t.detalhe)}</p>` : ''}</div>
        ${t.prazo ? `<time class="${late ? 'late' : ''}">${late ? 'atrasado · ' : 'até '}${dmy(t.prazo)}</time>` : ''}</li>`;
    }).join('') : '<li class="none">Nada com você agora. Pode relaxar.</li>';

    // bola com quem?
    const ballMine = open.length + pendAprov.length;
    $('#a-ball').innerHTML = ballMine
      ? `<span class="chip you">A bola está com você</span> ${ballMine === 1 ? '1 item espera' : ballMine + ' itens esperam'} a sua resposta.`
      : `<span class="chip us">A bola está com a gente</span> Você não tem nada pendente. Nós avisamos aqui quando precisarmos.`;

    // aprovações
    $('#c-aprov').textContent = pendAprov.length || '';
    $('#aprov').innerHTML = aprov.length ? aprov.map((a) => {
      const img = safeUrl(a.imagem) || (String(a.imagem || '').startsWith('data:image/svg+xml') ? a.imagem : '');
      const link = safeUrl(a.link);
      const st = { pendente: ['Esperando você', 'wait'], aprovado: ['Aprovado', 'yes'], ajustes: ['Ajustes pedidos', 'fix'] }[a.status];
      return `<div class="aprov ${st[1]}" data-id="${esc(a.id)}">
        ${img ? `<img src="${esc(img)}" alt="Prévia de ${esc(a.titulo)}" loading="lazy">` : ''}
        <div class="aprov-body">
          <div class="aprov-hd"><b>${esc(a.titulo)}</b><span class="st">${st[0]}</span></div>
          ${a.detalhe ? `<p>${esc(a.detalhe)}</p>` : ''}
          ${link ? `<a href="${esc(link)}" target="_blank" rel="noopener">Ver a peça completa ↗</a>` : ''}
          ${a.status === 'pendente' ? `<div class="aprov-act">
              <button class="btn" type="button" data-ok>Aprovar</button>
              <button class="btn ghost" type="button" data-fix>Pedir ajustes</button>
            </div>
            <div class="aprov-fix" hidden><label>O que você quer mudar?<textarea rows="3" placeholder="Ex.: testar um azul mais escuro e aumentar o nome"></textarea></label><button class="btn" type="button" data-send>Enviar pedido de ajuste</button></div>`
            : a.comentario ? `<p class="said">“${esc(a.comentario)}”</p>` : ''}
        </div></div>`;
    }).join('') : '<p class="none">Nenhuma peça para aprovar por enquanto.</p>';

    // tarefas da agência
    const ours = tarefas.filter((t) => t.com === 'agencia');
    const label = { a_fazer: 'A seguir', fazendo: 'Fazendo agora', feito: 'Feito' };
    const order = { fazendo: 0, a_fazer: 1, feito: 2 };
    $('#c-ag').textContent = ours.filter((t) => t.status !== 'feito').length || '';
    $('#ag').innerHTML = ours.length ? ours.sort((a, b) => order[a.status] - order[b.status]).map((t) => `<li class="${t.status}">
        <span class="dot" aria-hidden="true"></span><div><b>${esc(t.titulo)}</b>${t.detalhe ? `<p>${esc(t.detalhe)}</p>` : ''}</div>
        <span class="st">${label[t.status]}${t.prazo && t.status !== 'feito' ? ' · ' + dmy(t.prazo) : ''}</span></li>`).join('')
      : '<li class="none">O plano de trabalho aparece aqui assim que começarmos.</li>';

    // relatório
    const r = relatorios[0];
    $('#rel').innerHTML = r ? `<p class="rel-mes">${esc(month(r.mes))}</p>
      <div class="tiles">
        <div style="--c:var(--cobalt)"><b>${r.alcance != null ? Number(r.alcance).toLocaleString('pt-BR') : '—'}</b><span>pessoas alcançadas</span></div>
        <div style="--c:var(--sun)"><b>${r.contatos != null ? Number(r.contatos).toLocaleString('pt-BR') : '—'}</b><span>contatos recebidos</span></div>
        <div style="--c:var(--mag)"><b>${r.vendas != null ? Number(r.vendas).toLocaleString('pt-BR') : '—'}</b><span>vendas</span></div>
      </div>
      ${r.destaque ? `<p class="rel-dest">${esc(r.destaque)}</p>` : ''}
      ${safeUrl(r.link) ? `<a class="btn ghost" href="${esc(safeUrl(r.link))}" target="_blank" rel="noopener">Abrir o relatório completo</a>` : ''}
      ${relatorios.length > 1 ? `<p class="hint">Meses anteriores: ${relatorios.slice(1, 6).map((x) => safeUrl(x.link) ? `<a href="${esc(safeUrl(x.link))}" target="_blank" rel="noopener">${esc(month(x.mes))}</a>` : esc(month(x.mes))).join(' · ')}</p>` : ''}`
      : '<p class="none">O primeiro relatório chega depois do primeiro mês de trabalho, com alcance, contatos e vendas.</p>';

    // arquivos
    $('#c-arq').textContent = arquivos.length || '';
    $('#arq').innerHTML = arquivos.length ? arquivos.map((f) => {
      const u = safeUrl(f.link);
      return `<li><a href="${esc(u || '#')}" target="_blank" rel="noopener"><span class="ft">${esc((f.tipo || 'arquivo').slice(0, 12))}</span><b>${esc(f.titulo)}</b><small>${dmy(f.criado)}</small></a></li>`;
    }).join('') : '<li class="none">Logo, manual da marca, relatórios e demais entregas ficam guardados aqui.</li>';

    // novidades
    const who = { agencia: 'Kaleidoscopic', sistema: 'Atualização', cliente: 'Você' };
    $('#feed').innerHTML = novidades.length ? novidades.slice(0, 30).map((n) => `<li class="${n.autor}"><span>${who[n.autor] || ''} · ${when(n.criado)}</span>${esc(n.texto)}</li>`).join('')
      : '<li class="none">As novidades do projeto aparecem aqui.</li>';
  }

  // prontuário: só aparece depois que a agência mostra
  let prontVisto = '';
  function renderPront(row) {
    const d = row && K_PRONT.normalizar(row.dados);
    const some = Boolean(d) && !K_PRONT.vazio(d);
    $('#b-pront').hidden = !some;
    const chave = some ? current + JSON.stringify(row) : '';
    if (chave === prontVisto) return; // sem mudança: não fecha o que o cliente abriu
    prontVisto = chave;
    $('#pr-quando').textContent = some ? `O que entendemos juntos e o plano para a sua empresa. Atualizado em ${when(row.atualizado)}.` : '';
    $('#pront').innerHTML = some ? K_PRONT.html(d) : '';
  }

  // ---------- ações do cliente ----------
  $('#pend').addEventListener('click', async (e) => {
    const b = e.target.closest('[data-done]'); if (!b) return;
    b.disabled = true;
    const { error } = await sb.rpc('concluir_pendencia', { tid: b.dataset.done, feito: b.dataset.v === 'true' });
    if (error) { toast('Não consegui salvar. Tente de novo.'); b.disabled = false; return; }
    toast(b.dataset.v === 'true' ? 'Feito! A Ana já ficou sabendo.' : 'Pendência reaberta.');
    loadDetails();
  });
  $('#aprov').addEventListener('click', async (e) => {
    const card = e.target.closest('.aprov'); if (!card) return;
    if (e.target.closest('[data-fix]')) { card.querySelector('.aprov-fix').hidden = false; card.querySelector('textarea').focus(); return; }
    const ok = e.target.closest('[data-ok]'), send = e.target.closest('[data-send]');
    if (!ok && !send) return;
    const obs = send ? card.querySelector('textarea').value.trim() : '';
    if (send && !obs) { card.querySelector('textarea').focus(); return; }
    (ok || send).disabled = true;
    const { error } = await sb.rpc('responder_aprovacao', { aid: card.dataset.id, decisao: ok ? 'aprovado' : 'ajustes', obs });
    if (error) { toast('Não consegui enviar. Tente de novo.'); (ok || send).disabled = false; return; }
    toast(ok ? 'Aprovado! Obrigado.' : 'Pedido de ajuste enviado.');
    loadDetails();
  });
  $('#recado-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const texto = $('#r-text').value.trim(); if (!texto) return;
    const { error } = await sb.rpc('enviar_recado', { eid: current, texto });
    if (error) { toast('Não consegui enviar. Tente de novo.'); return; }
    $('#r-text').value = ''; toast('Recado enviado para a Ana.'); loadDetails();
  });

  // ---------- início ----------
  async function start(session) {
    if (session && session.off) { show('off'); return; }
    $('#sair').hidden = !session;
    if (!session) { sb.removeAllChannels(); channel = null; current = null; show('login'); return; }
    email = session.user.email || '';
    show('loading');
    await load();
  }
  // Só recomeça quando muda quem está logado (renovação de sessão não pisca a tela)
  let who = undefined;
  const maybeStart = (session) => {
    const id = session ? (session.off ? 'off' : session.user.id) : null;
    if (id === who) return;
    who = id; start(session);
  };
  auth.onChange(maybeStart);
  auth.session().then(maybeStart);
}
