// Kaleidoscopic: a aba "Prontuário" do CRM.
// O rascunho e as anotações internas ficam na tabela "prontuarios", que só a agência lê.
// O cliente vê apenas a cópia guardada em "prontuarios_cliente", criada quando a agência aperta "Mostrar ao cliente".
window.K_PRONT_EDITOR = (() => {
  const { sb, esc, today } = K;
  const P = K_PRONT;

  // Roteiro interno: perguntas para puxar conversa e leituras possíveis
  // [se a pessoa disser algo como, pode ser, começamos por, frente]
  const ROTEIRO = [
    {
      puxar: ['Se só uma coisa melhorasse nos próximos três meses, qual faria mais diferença?', 'O que fez você nos procurar agora, e não há seis meses?', 'O que já tentou, e o que aconteceu?'],
      leituras: [
        ['Pouca gente sabe que eu existo.', 'Falta alcance', 'Chegar a quem está perto e já procura o que você vende', 'Mídia'],
        ['Quem já comprou não volta.', 'Falta recorrência', 'Retomar a conversa com quem já é cliente', 'CRM'],
        ['Só lembram de mim na promoção.', 'Falta marca', 'Dar um motivo de escolha além do preço', 'Marca'],
        ['Se eu paro, a empresa para.', 'Falta processo', 'Organizar a rotina antes de trazer mais movimento', 'Gestão'],
      ],
    },
    {
      puxar: ['Conte a última venda: quem era a pessoa e o que aconteceu antes de ela chegar?', 'Quem compra sempre, e quem comprou uma vez só?', 'Algum público que você não quer atender?'],
      leituras: [
        ['Todo mundo é meu cliente.', 'Público sem foco', 'Escolher duas situações de compra e falar primeiro com elas', 'Marca'],
        ['São mulheres de 30 a 50 anos.', 'Perfil sem situação', 'Ouvir cinco clientes sobre o dia em que compraram', 'Marketing'],
        ['Cada um compra por um motivo.', 'Vários momentos, uma vitrine só', 'Separar uma mensagem para cada situação', 'Marketing'],
        ['Quem usa não é quem decide.', 'Dois públicos na mesma venda', 'Um argumento para quem usa e outro para quem aprova', 'Sites'],
      ],
    },
    {
      puxar: ['O que seus clientes elogiam sem você perguntar?', 'Quando você perde uma venda, perde para quem, e por quê?', 'Se a empresa fechasse amanhã, do que sentiriam falta?'],
      leituras: [
        ['Nosso atendimento é diferenciado.', 'Elogio que todos usam', 'Trocar o adjetivo por prova: prazo, garantia, história real', 'Marca'],
        ['Temos o melhor preço.', 'Vantagem fácil de copiar', 'Encontrar um segundo motivo: perto, variado, rápido', 'Marca'],
        ['Somos bons, mas ninguém sabe.', 'Força escondida', 'Mostrar bastidores, provas e clientes no conteúdo', 'Marketing'],
        ['Não sei responder.', 'Oferta ainda em construção', 'Ajustar a oferta antes de investir em anúncio', 'Marca'],
      ],
    },
    {
      puxar: ['Hoje, o que os seus posts e anúncios pedem para a pessoa fazer?', 'Por onde chega a maioria dos pedidos?', 'Qual contato costuma virar venda mais rápido: mensagem, ligação ou visita?'],
      leituras: [
        ['Segue, comenta, chama e visita o site.', 'Pedidos demais', 'Escolher uma única ação para cada peça', 'Marketing'],
        ['Está tudo no link da bio.', 'Caminho comprido', 'Levar direto para a página ou a conversa certa', 'Sites'],
        ['Sempre perguntam a mesma coisa.', 'Falta informação para decidir', 'Responder às dúvidas antes do contato', 'Sites'],
        ['Só posto, sem pedir nada.', 'Convite ausente', 'Terminar cada peça com um convite claro', 'Marketing'],
      ],
    },
    {
      puxar: ['Quem responde às mensagens, e em quanto tempo?', 'Podemos mandar uma mensagem agora, como se fôssemos um cliente?', 'O que está anunciado hoje está disponível para entrega?'],
      leituras: [
        ['Respondo quando dá.', 'Espera que esfria a venda', 'Primeira resposta pronta e horário combinado', 'CRM'],
        ['Cada um atende de um jeito.', 'Atendimento sem roteiro', 'Um roteiro curto que toda a equipe use', 'Gestão'],
        ['Eu me perco nas conversas.', 'Contatos sem registro', 'Reunir os contatos num lugar, com o próximo passo de cada um', 'CRM'],
        ['Às vezes o produto acaba.', 'Promessa maior que o estoque', 'Combinar estoque e campanha antes de anunciar', 'Gestão'],
      ],
    },
    {
      puxar: ['De cada dez pessoas que chamam, quantas compram?', 'De cada dez que compram, quantas voltam?', 'Em que ponto você sente que perde mais gente?'],
      leituras: [
        ['Não conhecem a empresa', 'Trava em Atrair', 'Aparecer para quem está perto ou já procura', 'Mídia, Marketing'],
        ['Conhecem, mas não chamam', 'Trava em Converter', 'Rever a mensagem, a oferta e a página', 'Marca, Sites'],
        ['Chamam, mas não compram', 'Trava em Atender', 'Responder rápido e com contexto', 'CRM'],
        ['Compram, mas não voltam', 'Trava em Manter', 'Falar com o cliente depois da venda', 'CRM, Gestão'],
      ],
    },
    {
      puxar: ['Qual foi a última ação que deu certo, e como você soube?', 'O que você fez e não repetiria?', 'Quanto tempo dá para testar antes de decidir?'],
      leituras: [
        ['Fiz anúncio e não funcionou.', 'Teste sem lição', 'Refazer mudando uma coisa por vez', 'Mídia'],
        ['Funcionou, mas não sei por quê.', 'Acerto sem registro', 'Anotar de onde vem cada contato', 'CRM'],
        ['Nunca medi nada.', 'Decisão no escuro', 'Escolher um número e olhar para ele toda semana', 'Gestão'],
        ['Mudo a cada semana.', 'Pressa sem teste', 'Combinar um prazo mínimo antes de julgar', 'Mídia'],
      ],
    },
  ];

  const opcoes = (map, v) => Object.entries(map).map(([k, n]) => `<option value="${k}" ${k === v ? 'selected' : ''}>${n}</option>`).join('');
  const campo = (rotulo, caminho, valor, extra = '') => `<label>${rotulo}<input data-p="${caminho}" value="${esc(valor)}" autocomplete="off" ${extra}></label>`;
  const area = (rotulo, caminho, valor, extra = '') => `<label>${rotulo}<textarea data-p="${caminho}" rows="2" ${extra}>${esc(valor)}</textarea></label>`;
  const hora = (iso) => new Date(iso).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
  const NOVO = {
    plano: () => ({ quando: 'agora', acao: '', quem: '', prazo: '', situacao: 'a_fazer' }),
    evolucao: () => ({ data: today(), fizemos: '', aprendemos: '', muda: '' }),
  };

  // Abre o prontuário de uma empresa dentro de "box". Devolve { fechar }, que salva o que faltar.
  function abrir({ box, empresa, areaLigada, toast, copiar }) {
    const id = empresa.id, nome = empresa.empresa || empresa.nome;
    let dados, notas = '', publicado = null, quandoPublicado = '';
    let sujo = false, timer = 0, fila = Promise.resolve(), ativo = true;

    const igualAoPublicado = () => publicado !== null && JSON.stringify(P.normalizar(publicado)) === JSON.stringify(dados);
    const situacao = (t, erro) => { const el = ativo && box.querySelector('#pr-status'); if (el) { el.textContent = t; el.classList.toggle('erro', Boolean(erro)); } };

    async function carregar() {
      box.innerHTML = '<p class="note">Carregando…</p>';
      const [a, b] = await Promise.all([
        sb.from('prontuarios').select('*').eq('empresa_id', id),
        sb.from('prontuarios_cliente').select('*').eq('empresa_id', id),
      ]);
      if (!ativo) return;
      // Sem carregar, não deixa editar: um formulário vazio apagaria o que já existe
      if (a.error || b.error) {
        box.innerHTML = '<p class="note">Não consegui abrir o prontuário agora.</p><p><button type="button" class="btn ghost" data-tentar>Tentar de novo</button></p>';
        return;
      }
      dados = P.normalizar(a.data[0]?.dados);
      notas = a.data[0]?.notas || '';
      publicado = b.data[0]?.dados ?? null;
      quandoPublicado = b.data[0]?.atualizado || '';
      desenhar();
    }

    // ---------- salvar sozinho ----------
    function mudou() {
      sujo = true; situacao('Salvando…');
      clearTimeout(timer); timer = setTimeout(salvar, 800);
      compartilhar();
    }
    function salvar() {
      clearTimeout(timer);
      if (!sujo) return fila;
      sujo = false;
      const linha = { id, empresa_id: id, dados: structuredClone(dados), notas, atualizado: new Date().toISOString() };
      fila = fila.then(async () => {
        const r = await sb.from('prontuarios').upsert(linha);
        if (r.error) { sujo = true; situacao('Não consegui salvar. Confira a internet.', true); if (!ativo) toast('Não consegui salvar o prontuário de ' + nome + '.', [{ t: 'Tentar de novo', f: salvar }]); return false; }
        if (!sujo) situacao('Salvo às ' + new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }));
        return true;
      });
      return fila;
    }
    const aviso = (e) => { if (sujo) { e.preventDefault(); e.returnValue = ''; } };
    addEventListener('beforeunload', aviso);

    // ---------- mostrar ao cliente ----------
    function compartilhar() {
      const el = box.querySelector('#pr-share'); if (!el) return;
      const visto = publicado !== null, igual = igualAoPublicado();
      el.innerHTML = `<p class="note">${!visto ? 'Só você vê este prontuário.' : igual ? `O cliente vê esta versão, atualizada em ${hora(quandoPublicado)}.` : `O cliente vê a versão de ${hora(quandoPublicado)}. Você mudou coisas depois disso.`}${visto && !areaLigada() ? ' <b>A área do cliente está desligada: ligue na aba ao lado para ele conseguir ver.</b>' : ''}</p>
        <div class="send">${igual ? '' : `<button type="button" class="btn" data-mostrar>${visto ? 'Atualizar para o cliente' : 'Mostrar ao cliente'}</button>`}${visto ? '<button type="button" class="btn ghost" data-esconder>Parar de mostrar</button>' : ''}<button type="button" class="btn ghost" data-texto>Copiar como texto</button></div>`;
    }
    async function mostrar(b) {
      if (P.vazio(dados)) { toast('Preencha alguma parte antes de mostrar ao cliente.'); return; }
      b.disabled = true;
      if ((await salvar()) === false) { b.disabled = false; toast('Não consegui salvar agora. Tente de novo.'); return; }
      const copia = structuredClone(dados), agora = new Date().toISOString();
      const r = await sb.from('prontuarios_cliente').upsert({ id, empresa_id: id, dados: copia, atualizado: agora });
      if (r.error) { b.disabled = false; toast('Não consegui mostrar ao cliente agora. Tente de novo.'); return; }
      publicado = copia; quandoPublicado = agora; if (ativo) compartilhar();
      toast(areaLigada() ? 'Pronto. O cliente já vê esta versão na área dele.' : 'Versão guardada. Ligue a área do cliente para ele conseguir ver.');
    }
    async function esconder(b) {
      b.disabled = true;
      const r = await sb.from('prontuarios_cliente').delete().eq('id', id);
      if (r.error) { b.disabled = false; toast('Não consegui agora. Tente de novo.'); return; }
      publicado = null; if (ativo) compartilhar();
      toast('O cliente não vê mais o prontuário.');
    }

    // ---------- desenho ----------
    const linhas = {
      plano: () => dados.plano.map((p, i) => `<li class="pr-linha">
        <div class="pr-campos"><label class="cheio">O que vamos fazer<textarea data-p="plano.${i}.acao" rows="1">${esc(p.acao)}</textarea></label>
        <label>Quando<select data-p="plano.${i}.quando">${opcoes(P.QUANDO, p.quando)}</select></label>
        ${campo('Quem cuida', `plano.${i}.quem`, p.quem)}
        ${campo('Prazo', `plano.${i}.prazo`, p.prazo, 'type="date"')}
        <label>Situação<select data-p="plano.${i}.situacao">${opcoes({ ...P.SITUACAO, esperando: 'Esperando o cliente' }, p.situacao)}</select></label></div>
        <button type="button" class="x2" data-tirar="plano.${i}" aria-label="Tirar esta ação">×</button></li>`).join(''),
      evolucao: () => dados.evolucao.map((e, i) => `<li class="pr-linha">
        <div class="pr-campos evo">${campo('Data', `evolucao.${i}.data`, e.data, 'type="date"')}
        ${area('O que fizemos', `evolucao.${i}.fizemos`, e.fizemos)}
        ${area('O que aprendemos', `evolucao.${i}.aprendemos`, e.aprendemos)}
        ${area('O que muda agora', `evolucao.${i}.muda`, e.muda)}</div>
        <button type="button" class="x2" data-tirar="evolucao.${i}" aria-label="Tirar esta anotação">×</button></li>`).join(''),
    };
    function redesenhar(l) { box.querySelector('#pr-' + l).innerHTML = linhas[l](); }

    function desenhar() {
      box.innerHTML = `
      <section class="pr-topo"><p><b>Preencha durante a reunião ou logo depois.</b> Salva sozinho, e o cliente só vê quando você mostrar. <span id="pr-status" role="status"></span></p><div id="pr-share"></div></section>

      <section class="asec">
        <h3>1. O que ouvimos na reunião</h3>
        <div class="pr-data">${campo('Data da reunião', 'data', dados.data, 'type="date"')}</div>
        ${P.PERGUNTAS.map((q, i) => `<div class="pr-q">
          <h4><span>${i + 1}</span>${esc(q)}</h4>
          <div class="pr-campos">${area('Com as palavras do cliente', `respostas.${i}.resposta`, dados.respostas[i].resposta)}${campo('Nossa leitura', `respostas.${i}.leitura`, dados.respostas[i].leitura)}</div>
          <details class="pr-ajuda"><summary>Roteiro e leituras (só você vê)</summary>
            <p class="note"><b>Para puxar conversa:</b> ${ROTEIRO[i].puxar.map(esc).join(' ')}</p>
            <ul>${ROTEIRO[i].leituras.map((r, k) => `<li><p>“${esc(r[0])}”</p><p><b>${esc(r[1])}.</b> Começamos por: ${esc(r[2][0].toLowerCase() + r[2].slice(1))}. <small>${esc(r[3])}</small></p><button type="button" class="btn ghost" data-leitura="${i}.${k}" aria-label="Usar a leitura ${esc(r[1])}">Usar</button></li>`).join('')}</ul>
          </details></div>`).join('')}
      </section>

      <section class="asec">
        <h3>2. Como está o caminho do cliente</h3>
        ${P.CAMINHO.map((e) => `<div class="pr-etapa"><div><b>${e.n}</b><small>${e.d}</small></div><select data-p="caminho.${e.id}.sinal" aria-label="Sinal de ${e.n}">${opcoes(P.SINAIS, dados.caminho[e.id].sinal)}</select><textarea data-p="caminho.${e.id}.vimos" rows="1" placeholder="O que vimos" aria-label="O que vimos em ${e.n}">${esc(dados.caminho[e.id].vimos)}</textarea></div>`).join('')}
        <p class="note">Travado: a venda para aqui. Atenção: funciona, mas depende de sorte ou de uma pessoa só. Fluindo: há um número ou exemplo que mostra.</p>
      </section>

      <section class="asec">
        <h3>3. O diagnóstico em uma frase</h3>
        <div class="pr-campos">${campo('Para', 'frase.objetivo', dados.frase.objetivo, 'placeholder="Ex.: encher as terças e quartas"')}${campo('Precisa primeiro', 'frase.conserto', dados.frase.conserto, 'placeholder="Ex.: responder em minutos no WhatsApp"')}
        <label>Hoje perde venda na hora de<select data-p="frase.ponto"><option value="">Escolha uma etapa</option>${P.CAMINHO.map((e) => `<option value="${e.id}" ${dados.frase.ponto === e.id ? 'selected' : ''}>${e.ponto}</option>`).join('')}</select></label></div>
        <p class="pr-previa" id="pr-previa">${esc(P.frase(dados, '____'))}</p>
        <div class="pr-campos">${area('O que o cliente pediu', 'pediu', dados.pediu)}${area('O que encontramos', 'encontramos', dados.encontramos)}</div>
      </section>

      <section class="asec">
        <h3>4. Uma prioridade de cada vez</h3>
        <p class="note">Deixe uma só em “Agora”. O pedido que ainda não faz sentido vai para “Ainda não”, com o motivo.</p>
        <ul class="pr-lista" id="pr-plano">${linhas.plano()}</ul>
        <div><button type="button" class="btn ghost" data-mais="plano">Adicionar ação</button></div>
        <p class="note">O que você precisa do cliente (acessos, fotos, aprovações) continua em Pendências, na aba Área do cliente.</p>
      </section>

      <section class="asec">
        <h3>5. O número que acompanhamos</h3>
        <div class="pr-campos num">${campo('Número', 'numero.nome', dados.numero.nome, 'placeholder="Ex.: conversas novas por semana"')}${campo('No início', 'numero.inicio', dados.numero.inicio)}${campo('Hoje', 'numero.hoje', dados.numero.hoje)}${campo('Onde queremos chegar', 'numero.meta', dados.numero.meta)}</div>
      </section>

      <section class="asec">
        <h3>6. Evolução</h3>
        <p class="note">Uma anotação a cada entrega. O cliente vê a mais recente primeiro.</p>
        <ul class="pr-lista" id="pr-evolucao">${linhas.evolucao()}</ul>
        <div><button type="button" class="btn ghost" data-mais="evolucao">Adicionar anotação</button></div>
      </section>

      <section class="asec pr-interno">
        <h3>Só para você</h3>
        <label>Impressões, valores e cuidados. Nunca aparece para o cliente nem na cópia em texto.<textarea id="pr-notas" rows="4">${esc(notas)}</textarea></label>
      </section>`;
      compartilhar();
    }

    // ---------- ações ----------
    function guardar(caminho, valor) {
      const partes = caminho.split('.'), ultimo = partes.pop();
      const alvo = partes.reduce((o, k) => o[k], dados);
      alvo[ultimo] = valor;
    }
    function digitou(e) {
      if (e.target.id === 'pr-notas') { notas = e.target.value; mudou(); return; }
      const p = e.target.dataset.p; if (!p) return;
      guardar(p, e.target.value);
      if (p.startsWith('frase.')) box.querySelector('#pr-previa').textContent = P.frase(dados, '____');
      mudou();
    }
    function clicou(e) {
      const b = e.target.closest('button'); if (!b) return;
      const d = b.dataset;
      if ('tentar' in d) carregar();
      else if ('mostrar' in d) mostrar(b);
      else if ('esconder' in d) esconder(b);
      else if ('texto' in d) copiar(P.texto(dados, nome), 'Prontuário copiado. É só colar.');
      else if (d.leitura) {
        const [i, k] = d.leitura.split('.').map(Number);
        dados.respostas[i].leitura = ROTEIRO[i].leituras[k][1];
        box.querySelector(`[data-p="respostas.${i}.leitura"]`).value = dados.respostas[i].leitura;
        mudou();
      } else if (d.mais) {
        dados[d.mais].push(NOVO[d.mais]()); redesenhar(d.mais); mudou();
        box.querySelector(`#pr-${d.mais} > li:last-child [data-p]`).focus();
      } else if (d.tirar) {
        const [l, i] = d.tirar.split('.');
        const [tirado] = dados[l].splice(+i, 1); redesenhar(l); mudou();
        toast(l === 'plano' ? 'Ação tirada do plano.' : 'Anotação tirada.', [{ t: 'Desfazer', f: () => { dados[l].splice(+i, 0, tirado); if (ativo) redesenhar(l); mudou(); if (!ativo) salvar(); } }]);
      }
    }
    box.addEventListener('input', digitou);
    box.addEventListener('click', clicou);
    carregar();

    return {
      fechar() {
        if (!ativo) return;
        salvar();
        ativo = false;
        box.removeEventListener('input', digitou);
        box.removeEventListener('click', clicou);
        fila.finally(() => removeEventListener('beforeunload', aviso));
      },
    };
  }

  return { abrir };
})();
