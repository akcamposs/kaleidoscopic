// Kaleidoscopic: o prontuário do cliente (reunião de alinhamento, diagnóstico e evolução).
// Usado pelo CRM (onde a agência preenche) e pela área do cliente (onde ele acompanha).
// Tudo o que está aqui pode aparecer para o cliente. O roteiro interno fica em crm-prontuario.js.
window.K_PRONT = (() => {
  const { esc, dmy } = K;

  // As mesmas perguntas dos slides da reunião de alinhamento
  const PERGUNTAS = [
    'O que o seu negócio mais precisa agora?',
    'Quem compra de você, e em que momento?',
    'Por que escolhem você, e não o concorrente?',
    'O que a pessoa faz quando se interessa?',
    'O que acontece depois que a pessoa entra em contato?',
    'Em que ponto as vendas se perdem?',
    'O que você já tentou, e o que aprendeu?',
  ];
  const CAMINHO = [
    { id: 'atrair', n: 'Atrair', d: 'As pessoas certas ficam sabendo', ponto: 'atrair quem ainda não conhece' },
    { id: 'converter', n: 'Converter', d: 'Quem vê se interessa e chama', ponto: 'converter quem já se interessou' },
    { id: 'atender', n: 'Atender', d: 'Quem chama recebe resposta e compra', ponto: 'atender quem chama' },
    { id: 'manter', n: 'Manter', d: 'Quem compra volta e indica', ponto: 'manter quem já comprou' },
  ];
  const SINAIS = { saber: 'Falta saber', travado: 'Travado', atencao: 'Atenção', fluindo: 'Fluindo' };
  const QUANDO = { agora: 'Agora', depois: 'Depois', ainda_nao: 'Ainda não' };
  const SITUACAO = { a_fazer: 'A fazer', andamento: 'Em andamento', esperando: 'Esperando você', feito: 'Feito' };

  const txt = (v) => (typeof v === 'string' ? v : '');
  const one = (v, map, first) => (Object.hasOwn(map, v) ? v : first);
  const list = (v) => (Array.isArray(v) ? v.filter((x) => x && typeof x === 'object') : []);

  // Completa o que faltar, para a tela nunca quebrar com um prontuário antigo ou pela metade
  function normalizar(d) {
    d = d && typeof d === 'object' ? d : {};
    const f = d.frase || {}, n = d.numero || {}, c = d.caminho || {}, r = Array.isArray(d.respostas) ? d.respostas : [];
    return {
      data: txt(d.data),
      respostas: PERGUNTAS.map((_, i) => ({ resposta: txt(r[i]?.resposta), leitura: txt(r[i]?.leitura) })),
      caminho: Object.fromEntries(CAMINHO.map((e) => [e.id, { sinal: one(c[e.id]?.sinal, SINAIS, 'saber'), vimos: txt(c[e.id]?.vimos) }])),
      frase: { objetivo: txt(f.objetivo), conserto: txt(f.conserto), ponto: CAMINHO.some((e) => e.id === f.ponto) ? f.ponto : '' },
      pediu: txt(d.pediu),
      encontramos: txt(d.encontramos),
      plano: list(d.plano).map((p) => ({ quando: one(p.quando, QUANDO, 'agora'), acao: txt(p.acao), quem: txt(p.quem), prazo: txt(p.prazo), situacao: one(p.situacao, SITUACAO, 'a_fazer') })),
      numero: { nome: txt(n.nome), inicio: txt(n.inicio), hoje: txt(n.hoje), meta: txt(n.meta) },
      evolucao: list(d.evolucao).map((e) => ({ data: txt(e.data), fizemos: txt(e.fizemos), aprendemos: txt(e.aprendemos), muda: txt(e.muda) })),
    };
  }

  const has = (...v) => v.some((x) => x.trim());
  const parte = (s) => s.trim().replace(/[.,;\s]+$/, '');
  const completa = (d) => has(d.frase.objetivo) && has(d.frase.conserto) && Boolean(d.frase.ponto);
  function frase(d, falta = '…') {
    const ponto = CAMINHO.find((e) => e.id === d.frase.ponto);
    return `Para ${parte(d.frase.objetivo) || falta}, a sua empresa precisa primeiro ${parte(d.frase.conserto) || falta}, porque hoje perde venda na hora de ${ponto ? ponto.ponto : falta}.`;
  }
  const planoDe = (d, q) => d.plano.filter((p) => p.quando === q && has(p.acao));
  const evolucao = (d) => d.evolucao.filter((e) => has(e.fizemos, e.aprendemos, e.muda)).sort((a, b) => (a.data < b.data ? 1 : a.data > b.data ? -1 : 0));
  const caminhoVisto = (d) => CAMINHO.some((e) => d.caminho[e.id].sinal !== 'saber' || has(d.caminho[e.id].vimos));
  const vazio = (d) => !(completa(d) || has(d.pediu, d.encontramos, d.numero.nome) || caminhoVisto(d) || d.plano.some((p) => has(p.acao)) || evolucao(d).length || d.respostas.some((r) => has(r.resposta)));

  // ---------- como o cliente vê ----------
  // Só entram as partes preenchidas.
  function html(d) {
    const t = (s) => esc(s.trim()).replace(/\n+/g, '<br>');
    const out = [];
    if (completa(d)) out.push(`<p class="pr-frase">${esc(frase(d))}</p>`);
    if (has(d.pediu, d.encontramos)) out.push(`<div class="pr-dupla">
      ${has(d.pediu) ? `<div><h3>O que você pediu</h3><p>${t(d.pediu)}</p></div>` : ''}
      ${has(d.encontramos) ? `<div><h3>O que encontramos</h3><p>${t(d.encontramos)}</p></div>` : ''}</div>`);
    if (caminhoVisto(d)) out.push(`<section><h3>O caminho do seu cliente</h3><ol class="pr-caminho">${CAMINHO.map((e) => {
      const c = d.caminho[e.id];
      return `<li class="s-${c.sinal}"><b>${e.n}</b><small>${e.d}</small><span class="pr-sinal">${SINAIS[c.sinal]}</span>${has(c.vimos) ? `<p>${t(c.vimos)}</p>` : ''}</li>`;
    }).join('')}</ol></section>`);
    const quando = Object.keys(QUANDO).filter((q) => planoDe(d, q).length);
    if (quando.length) out.push(`<section><h3>Uma prioridade de cada vez</h3><div class="pr-plano">${quando.map((q) => `<div class="q-${q}"><h4>${QUANDO[q]}</h4><ul>${planoDe(d, q).map((p) => {
      const info = [p.quem.trim() && 'Com ' + esc(p.quem.trim()), p.prazo && 'até ' + dmy(p.prazo)].filter(Boolean).join(', ');
      return `<li><b>${t(p.acao)}</b>${q === 'ainda_nao' ? '' : `<span class="pr-sit ${p.situacao}">${SITUACAO[p.situacao]}</span>`}${info ? `<small>${info}</small>` : ''}</li>`;
    }).join('')}</ul></div>`).join('')}</div></section>`);
    if (has(d.numero.nome)) {
      const n = d.numero;
      out.push(`<section><h3>O número que acompanhamos</h3><p>${t(n.nome)}</p><div class="tiles">${[['No início', n.inicio, '--cobalt'], ['Hoje', n.hoje, '--sun'], ['Onde queremos chegar', n.meta, '--lime']].filter((x) => has(x[1])).map((x) => `<div style="--c:var(${x[2]})"><b>${t(x[1])}</b><span>${x[0]}</span></div>`).join('')}</div></section>`);
    }
    const ev = evolucao(d);
    if (ev.length) out.push(`<section><h3>A evolução</h3><ol class="pr-evolucao">${ev.map((e) => `<li>${e.data ? `<time datetime="${esc(e.data)}">${dataLonga(e.data)}</time>` : ''}${[['O que fizemos', e.fizemos], ['O que aprendemos', e.aprendemos], ['O que muda agora', e.muda]].filter((x) => has(x[1])).map((x) => `<p><b>${x[0]}:</b> ${t(x[1])}</p>`).join('')}</li>`).join('')}</ol></section>`);
    const resp = d.respostas.map((r, i) => ({ ...r, i })).filter((r) => has(r.resposta));
    if (resp.length) out.push(`<details class="pr-ouvimos"><summary>O que você contou na reunião${d.data ? ' de ' + dataLonga(d.data) : ''}</summary><dl>${resp.map((r) => `<div><dt>${esc(PERGUNTAS[r.i])}</dt><dd>${t(r.resposta)}</dd>${has(r.leitura) ? `<dd class="lei">Nossa leitura: ${t(r.leitura)}</dd>` : ''}</div>`).join('')}</dl></details>`);
    return out.join('');
  }
  function dataLonga(s) { const p = String(s).slice(0, 10).split('-'); return p.length === 3 ? `${esc(p[2])}/${esc(p[1])}/${esc(p[0])}` : esc(s); }

  // ---------- em texto, para colar no WhatsApp, no e-mail ou num documento ----------
  function texto(d, empresa) {
    const out = [`Prontuário: ${empresa}`];
    const bloco = (titulo, linhas) => { const l = linhas.filter(Boolean); if (l.length) out.push('', titulo, ...l); };
    if (completa(d)) out.push('', frase(d));
    bloco('O que você pediu', [d.pediu.trim()]);
    bloco('O que encontramos', [d.encontramos.trim()]);
    if (caminhoVisto(d)) bloco('O caminho do seu cliente', CAMINHO.map((e) => `- ${e.n}: ${SINAIS[d.caminho[e.id].sinal]}${has(d.caminho[e.id].vimos) ? '. ' + d.caminho[e.id].vimos.trim() : ''}`));
    bloco('Uma prioridade de cada vez', Object.keys(QUANDO).flatMap((q) => planoDe(d, q).map((p) => `- ${QUANDO[q]}: ${p.acao.trim()}${p.quem.trim() ? `, com ${p.quem.trim()}` : ''}${p.prazo ? `, até ${dataLonga(p.prazo)}` : ''}${q === 'ainda_nao' ? '' : ` (${SITUACAO[p.situacao]})`}`)));
    if (has(d.numero.nome)) bloco('O número que acompanhamos', [d.numero.nome.trim(), has(d.numero.inicio) && `- No início: ${d.numero.inicio.trim()}`, has(d.numero.hoje) && `- Hoje: ${d.numero.hoje.trim()}`, has(d.numero.meta) && `- Onde queremos chegar: ${d.numero.meta.trim()}`]);
    bloco('A evolução', evolucao(d).map((e) => '- ' + [e.data && dataLonga(e.data), has(e.fizemos) && 'Fizemos: ' + parte(e.fizemos), has(e.aprendemos) && 'Aprendemos: ' + parte(e.aprendemos), has(e.muda) && 'Muda agora: ' + parte(e.muda)].filter(Boolean).join('. ')));
    bloco('O que você contou na reunião', d.respostas.flatMap((r, i) => (has(r.resposta) ? [`${i + 1}. ${PERGUNTAS[i]}`, r.resposta.trim(), has(r.leitura) && `Nossa leitura: ${r.leitura.trim()}`] : [])));
    return out.join('\n');
  }

  return { PERGUNTAS, CAMINHO, SINAIS, QUANDO, SITUACAO, normalizar, frase, vazio, html, texto };
})();
