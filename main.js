// Kaleidoscopic: comportamento das páginas.
// Cada parte só roda se o elemento correspondente existir na página.
{
  const $ = (selector) => document.querySelector(selector);
  const $$ = (selector) => [...document.querySelectorAll(selector)];

  // Endereços antigos (site de uma página só, com #solucoes etc.)
  const oldSections = ['solucoes', 'metodo', 'agencia', 'contato'];
  const oldHash = location.hash.slice(1);
  if ($('#kaleido') && oldSections.includes(oldHash)) {
    location.replace(oldHash + '.html');
  }

  // Menu no celular
  const menuButton = $('#menu');
  const nav = $('#nav');
  menuButton.addEventListener('click', () => {
    const open = nav.classList.toggle('open');
    menuButton.setAttribute('aria-expanded', String(open));
  });

  // Abas: ativa a aba clicada e mostra o painel ligado a ela
  function setupTabs(tablist, onChange) {
    const tabs = [...tablist.querySelectorAll('[role=tab]')];
    const select = (tab) => {
      tabs.forEach((t) => {
        const active = t === tab;
        t.setAttribute('aria-selected', String(active));
        document.getElementById(t.getAttribute('aria-controls')).hidden = !active;
      });
      if (onChange) onChange(tab);
    };
    tablist.addEventListener('click', (event) => {
      const tab = event.target.closest('[role=tab]');
      if (tab) select(tab);
    });
    tablist.addEventListener('keydown', (event) => {
      if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
      const current = tabs.findIndex((t) => t.getAttribute('aria-selected') === 'true');
      const step = event.key === 'ArrowRight' ? 1 : -1;
      const next = tabs[(current + step + tabs.length) % tabs.length];
      next.focus();
      select(next);
    });
    return select;
  }

  // Início: etapas do projeto
  if ($('#steps')) setupTabs($('#steps'));

  // Soluções: a aba aberta acompanha o endereço (solucoes.html#crm)
  if ($('#soltabs')) {
    const selectSolution = setupTabs($('#soltabs'), (tab) => {
      history.replaceState(null, '', '#' + tab.getAttribute('aria-controls'));
    });
    const openFromHash = () => {
      const tab = document.getElementById('tab-' + location.hash.slice(1));
      if (tab) selectSolution(tab);
    };
    openFromHash();
    window.addEventListener('hashchange', openFromHash);
  }

  // Início: caleidoscópio
  const kaleido = $('#kaleido');
  if (kaleido) {
    const svg = $('#kaleido-svg');
    const pieces = $$('#pieces a');
    const colors = pieces.map((a) => a.dataset.color);
    const DISC = '#17142a';
    const SHAPES_PER_SLICE = 22;

    let seed = 20271;
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const polar = (radius, degrees) => {
      const rad = (degrees * Math.PI) / 180;
      return [radius * Math.cos(rad), radius * Math.sin(rad)];
    };

    // Formas de uma fatia de 30°; as outras 11 são cópias espelhadas
    let shapes = [];
    function shuffle() {
      shapes = [];
      for (let k = 0; k < SHAPES_PER_SLICE; k++) {
        shapes.push({
          color: k % colors.length,
          radius: 0.14 + random() * 0.84,
          angle: random() * 30,
          size: 0.04 + random() * 0.13,
          opacity: 0.7 + random() * 0.3,
          kind: random(),
          rotation: random() * 120,
        });
      }
      shapes.sort((a, b) => b.size - a.size);
    }

    let highlighted = -1;
    function shapeMarkup() {
      return shapes.map((s) => {
        const [x, y] = polar(s.radius, s.angle).map((n) => n.toFixed(3));
        const fill = colors[s.color];
        const dimmed = highlighted >= 0 && highlighted !== s.color;
        const opacity = (dimmed ? 0.12 : s.opacity).toFixed(2);
        const z = s.size;
        if (s.kind < 0.4) {
          return `<circle cx="${x}" cy="${y}" r="${z.toFixed(3)}" fill="${fill}" opacity="${opacity}"/>`;
        }
        if (s.kind < 0.75) {
          const points = `0,${(-z * 1.3).toFixed(3)} ${(z * 1.1).toFixed(3)},${(z * 0.7).toFixed(3)} ${(-z * 1.1).toFixed(3)},${(z * 0.7).toFixed(3)}`;
          return `<polygon points="${points}" transform="translate(${x} ${y}) rotate(${s.rotation.toFixed(0)})" fill="${fill}" opacity="${opacity}"/>`;
        }
        return `<ellipse cx="${x}" cy="${y}" rx="${(z * 1.7).toFixed(3)}" ry="${(z * 0.55).toFixed(3)}" transform="rotate(${s.rotation.toFixed(0)} ${x} ${y})" fill="${fill}" opacity="${opacity}"/>`;
      }).join('');
    }

    function draw() {
      const width = kaleido.clientWidth;
      const height = kaleido.clientHeight;
      if (!width || !height) return;
      const radius = Math.min(width, height) / 2 - 14;
      const [ex, ey] = polar(1.01, 30);
      const slice = `M0 0 L1.01 0 A1.01 1.01 0 0 1 ${ex.toFixed(4)} ${ey.toFixed(4)} Z`;
      let copies = '';
      for (let i = 0; i < 6; i++) {
        copies += `<use href="#slice" transform="rotate(${i * 60})"/><use href="#slice" transform="rotate(${i * 60}) scale(1,-1)"/>`;
      }
      const ground = highlighted < 0 ? '#2a2350' : `color-mix(in srgb,${colors[highlighted]} 22%,${DISC})`;
      svg.innerHTML = `<defs>
        <clipPath id="slice-clip"><path d="${slice}"/></clipPath>
        <radialGradient id="glow" cx=".38" cy=".32"><stop offset="0" stop-color="#fff" stop-opacity=".35"/><stop offset=".6" stop-color="#fff" stop-opacity="0"/></radialGradient>
        <g id="slice"><g clip-path="url(#slice-clip)">${shapeMarkup()}</g></g>
      </defs>
      <circle cx="${width / 2}" cy="${height / 2}" r="${radius + 10}" fill="${DISC}"/>
      <g transform="translate(${width / 2} ${height / 2}) scale(${radius})">
        <circle r="1" style="fill:${ground}"/>
        <g class="disc">${copies}</g>
        <circle r="1" fill="url(#glow)"/>
        <circle r=".09" fill="#fff"/>
        <circle r="1" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width=".008"/>
      </g>`;
    }

    const highlight = (index) => {
      if (highlighted !== index) {
        highlighted = index;
        draw();
      }
    };
    const piecesList = $('#pieces');
    const indexOf = (event) => pieces.indexOf(event.target.closest('a'));
    piecesList.addEventListener('pointerover', (event) => highlight(indexOf(event)));
    piecesList.addEventListener('pointerleave', () => highlight(-1));
    piecesList.addEventListener('focusin', (event) => highlight(indexOf(event)));
    piecesList.addEventListener('focusout', () => highlight(-1));
    $('#turn').addEventListener('click', () => {
      shuffle();
      draw();
    });

    shuffle();
    const resizeObserver = new ResizeObserver(draw);
    resizeObserver.observe(kaleido);
  }

  // Contato: formulário que abre a mensagem no WhatsApp ou no e-mail
  const form = $('#form');
  if (form) {
    const PHONE = '5522992084754';
    const EMAIL = 'contato@agenciakaleidoscopic.com';
    const subject = form.elements.assunto;

    // contato.html?assunto=crm já abre com o assunto escolhido
    const requested = new URLSearchParams(location.search).get('assunto');
    if (requested && [...subject.options].some((o) => o.value === requested)) {
      subject.value = requested;
    }

    form.addEventListener('submit', (event) => {
      event.preventDefault();
      const value = (name) => form.elements[name].value.trim();
      const channel = event.submitter ? event.submitter.value : 'wa';

      const missing = [['nome', 'seu nome'], ['assunto', 'um assunto'], ['msg', 'uma descrição do projeto']]
        .filter(([name]) => !value(name));
      let error = '';
      if (missing.length) {
        error = 'Falta preencher: ' + missing.map(([, label]) => label).join(', ') + '.';
      } else if (value('email') && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(value('email'))) {
        error = 'Confira o e-mail informado.';
      }
      $('#err').textContent = error;
      if (error) {
        form.elements[missing.length ? missing[0][0] : 'email'].focus();
        return;
      }

      const subjectName = subject.options[subject.selectedIndex].text;
      const message = [
        'Olá! Vim pelo site da Kaleidoscopic.',
        '',
        `Nome: ${value('nome')}`,
        `Empresa: ${value('empresa') || '-'}`,
        `E-mail: ${value('email') || '-'}`,
        `Assunto: ${subjectName}`,
        '',
        value('msg'),
      ].join('\n');

      const whatsappLink = `https://wa.me/${PHONE}?text=${encodeURIComponent(message)}`;
      const emailLink = `mailto:${EMAIL}?subject=${encodeURIComponent('Pedido pelo site: ' + subjectName)}&body=${encodeURIComponent(message)}`;
      $('#resumo').textContent = message;
      $('#link-wa').href = whatsappLink;
      $('#link-mail').href = emailLink;
      $('#ok').classList.add('on');
      (channel === 'mail' ? $('#link-mail') : $('#link-wa')).click();
    });

    $('#copy').addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText($('#resumo').textContent);
        $('#copy').textContent = 'Copiado';
      } catch (_) {
        $('#copy').textContent = 'Selecione o texto para copiar';
      }
    });
  }
}
