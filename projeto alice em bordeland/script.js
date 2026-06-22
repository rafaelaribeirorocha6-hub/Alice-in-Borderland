/* ════════════════════════════════════════════════════════════
   ALICE IN BORDERLAND — script.js
   ----------------------------------------------------------------
   Efeitos interativos inspirados no live-action da Netflix:
   o ritual de sorteio de cartas, o sistema de Vistos de
   Permanência, os Cidadãos/Realeza, os naipes e a estética
   glitch/HUD da série. 100% vanilla JS — sem dependências além
   do Bootstrap já carregado pela página.
   ════════════════════════════════════════════════════════════ */

(() => {
  'use strict';

  /* ---------------------------------------------------------
     Preferências do usuário / capacidades do dispositivo
  --------------------------------------------------------- */
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isFinePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  const SUITS_RED = ['♥', '♦'];
  const isRedSuit = (s) => SUITS_RED.includes(s);

  /* ---------------------------------------------------------
     1. BARALHO — dados temáticos do Borderland
  --------------------------------------------------------- */
  const SUIT_INFO = {
    '♠': { nome: 'Espadas', tipo: 'Físico' },
    '♥': { nome: 'Copas', tipo: 'Psicológico' },
    '♦': { nome: 'Ouros', tipo: 'Lógico' },
    '♣': { nome: 'Paus', tipo: 'Coletivo' }
  };

  // Jogos já documentados na seção #jogos — mantém coerência com o resto da página
  const KNOWN_GAMES = {
    '3♣': { titulo: 'Hide and Seek', desc: 'Caçadores contra fugitivos numa área fechada. O jogo que mudou tudo para Arisu.' },
    '4♠': { titulo: 'Witch Hunt', desc: 'Encontre a "bruxa" antes que ela envenene o grupo. Física e desconfiança lado a lado.' },
    '7♦': { titulo: 'Dead or Alive', desc: 'Cem portas. Uma escolha certa, noventa e nove erradas. Só a lógica te salva aqui.' },
    '10♥': { titulo: 'Beauty and the Witch', desc: 'Loops de votação e manipulação psicológica. A crueldade do grupo, exposta.' },
    'J♠': { titulo: 'Osmosis', desc: 'Guerrilha urbana contra um Cidadão. O primeiro confronto direto com a Realeza.' },
    'Q♥': { titulo: 'Croquet', desc: 'O jogo mais brutal da série. Num hospital, matar inocentes aumenta a pontuação da Rainha.' },
    'K♠': { titulo: 'Duel', desc: 'O duelo final pelo controle de uma zona inteira. Físico, filosófico e definitivo.' }
  };

  const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
  const SUITS = ['♠', '♥', '♦', '♣'];

  function cardDifficulty(rank) {
    if (['J', 'Q', 'K'].includes(rank)) return { label: 'JOGO DE FIGURA — CIDADÃO', tier: 'figura' };
    const v = rank === 'A' ? 1 : parseInt(rank, 10);
    if (v <= 3) return { label: 'DIFICULDADE BAIXA', tier: 'baixa' };
    if (v <= 6) return { label: 'DIFICULDADE MÉDIA', tier: 'media' };
    if (v <= 8) return { label: 'DIFICULDADE ALTA', tier: 'alta' };
    return { label: 'DIFICULDADE CRÍTICA', tier: 'critica' };
  }

  function drawRandomCard() {
    const rank = RANKS[Math.floor(Math.random() * RANKS.length)];
    const suit = SUITS[Math.floor(Math.random() * SUITS.length)];
    const key = rank + suit;
    const known = KNOWN_GAMES[key];
    const diff = cardDifficulty(rank);
    const info = SUIT_INFO[suit];
    const generic = [
      `Um jogo de naipe ${info.nome} aguarda. Prepare-se para um desafio ${info.tipo.toLowerCase()}.`,
      `${info.nome} convoca os jogadores. A regra real só será revelada no início.`,
      `Naipe ${info.nome} — o Borderland testa sua capacidade ${info.tipo.toLowerCase()}.`
    ];
    return {
      rank, suit, key,
      titulo: known ? known.titulo : (diff.tier === 'figura' ? 'Jogo dos Cidadãos' : 'Jogo Desconhecido'),
      desc: known ? known.desc : (diff.tier === 'figura'
        ? 'Um Cidadão do Borderland comanda este desafio. Identidade e regras desconhecidas — risco extremo.'
        : generic[Math.floor(Math.random() * generic.length)]),
      tipo: info.tipo,
      naipe: info.nome,
      dificuldade: diff.label,
      red: isRedSuit(suit),
      limite: Math.floor(Math.random() * 22) + 2 // horas
    };
  }

  /* ---------------------------------------------------------
     2. SCROLL REVEAL — as cartas são reveladas
  --------------------------------------------------------- */
  function initReveal() {
    const revealEls = document.querySelectorAll('.reveal');
    if (!revealEls.length) return;

    const dealSelector = '.char-card, .royal-card, .naipe-card, .game-item, .rel-item, .gallery-item';

    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const el = entry.target;
        el.classList.add('visible');

        const dealTarget = el.matches(dealSelector) ? el : el.querySelector(dealSelector);
        if (dealTarget && !prefersReducedMotion) {
          dealTarget.style.transformOrigin = 'center';
          dealTarget.animate([
            { transform: 'perspective(900px) rotateY(-90deg) scale(.85)', opacity: 0, filter: 'brightness(2)' },
            { transform: 'perspective(900px) rotateY(8deg) scale(1.02)', opacity: 1, filter: 'brightness(1.1)', offset: 0.7 },
            { transform: 'perspective(900px) rotateY(0deg) scale(1)', opacity: 1, filter: 'brightness(1)' }
          ], { duration: 650, easing: 'cubic-bezier(.2,.7,.3,1)' });
        }

        observer.unobserve(el);
      });
    }, { threshold: 0.12 });

    revealEls.forEach((el) => observer.observe(el));

    // stagger por linha
    document.querySelectorAll('.row').forEach((row) => {
      row.querySelectorAll('.reveal').forEach((el, i) => {
        el.style.transitionDelay = `${i * 0.08}s`;
      });
    });
  }

  /* ---------------------------------------------------------
     3. TILT 3D — cartas "holográficas" ao mouse
  --------------------------------------------------------- */
  function initTilt() {
    const cards = document.querySelectorAll('.char-card, .royal-card, .naipe-card');
    cards.forEach((card) => {
      card.style.transformStyle = 'preserve-3d';
      card.style.willChange = 'transform';
      if (getComputedStyle(card).position === 'static') card.style.position = 'relative';

      const glow = document.createElement('div');
      glow.style.cssText = 'position:absolute;inset:0;pointer-events:none;opacity:1;z-index:1;';
      card.appendChild(glow);

      let frame = null;
      card.addEventListener('mousemove', (e) => {
        const rect = card.getBoundingClientRect();
        const x = (e.clientX - rect.left) / rect.width - 0.5;
        const y = (e.clientY - rect.top) / rect.height - 0.5;
        if (frame) cancelAnimationFrame(frame);
        frame = requestAnimationFrame(() => {
          card.style.transform = `perspective(900px) rotateY(${x * 10}deg) rotateX(${-y * 10}deg) translateY(-4px)`;
          glow.style.background = `radial-gradient(circle at ${(x + 0.5) * 100}% ${(y + 0.5) * 100}%, rgba(201,168,76,.18), transparent 60%)`;
        });
      });
      card.addEventListener('mouseleave', () => {
        if (frame) cancelAnimationFrame(frame);
        card.style.transform = '';
        glow.style.background = 'transparent';
      });
    });
  }

  /* ---------------------------------------------------------
     4. CURSOR DE CARTA — naipes seguem o mouse
  --------------------------------------------------------- */
  function initCursor() {
    document.body.style.cursor = 'none';

    const dot = document.createElement('div');
    dot.style.cssText = `
      position:fixed; top:0; left:0; width:18px; height:18px;
      border:1px solid var(--red); border-radius:50%;
      pointer-events:none; z-index:99999; mix-blend-mode:difference;
      transform:translate(-50%,-50%); transition:width .2s,height .2s,border-color .2s;
    `;
    document.body.appendChild(dot);

    let mouseX = window.innerWidth / 2;
    let mouseY = window.innerHeight / 2;
    let dotX = mouseX;
    let dotY = mouseY;
    let lastSpawn = 0;
    let lastStamp = 0;

    function spawnTrail(x, y) {
      const suit = SUITS[Math.floor(Math.random() * SUITS.length)];
      const s = document.createElement('span');
      s.textContent = suit;
      s.style.cssText = `
        position:fixed; left:${x}px; top:${y}px; font-size:14px;
        color:${isRedSuit(suit) ? 'var(--red)' : 'var(--suit-black)'};
        pointer-events:none; z-index:99998; transform:translate(-50%,-50%); opacity:.8;
      `;
      document.body.appendChild(s);
      const anim = s.animate([
        { opacity: 0.8, transform: 'translate(-50%,-50%) scale(1)' },
        { opacity: 0, transform: 'translate(-50%,calc(-50% + 18px)) scale(.6)' }
      ], { duration: 700, easing: 'ease-out' });
      anim.onfinish = () => s.remove();
    }

    window.addEventListener('mousemove', (e) => {
      mouseX = e.clientX;
      mouseY = e.clientY;
      const now = performance.now();
      if (now - lastSpawn > 90) {
        lastSpawn = now;
        spawnTrail(mouseX, mouseY);
      }
    });

    window.addEventListener('mousedown', (e) => {
      const now = performance.now();
      if (now - lastStamp < 400) return;
      lastStamp = now;
      const stamp = document.createElement('div');
      stamp.textContent = 'VISTO';
      stamp.style.cssText = `
        position:fixed; left:${e.clientX}px; top:${e.clientY}px;
        transform:translate(-50%,-50%) rotate(-12deg) scale(1.6);
        font-family:'Share Tech Mono', monospace; font-size:11px; letter-spacing:.2em;
        color:var(--gold); border:1px solid var(--gold); padding:2px 8px;
        pointer-events:none; z-index:99998; opacity:0;
      `;
      document.body.appendChild(stamp);
      const a = stamp.animate([
        { opacity: 0, transform: 'translate(-50%,-50%) rotate(-12deg) scale(1.8)' },
        { opacity: 0.9, transform: 'translate(-50%,-50%) rotate(-12deg) scale(1)', offset: 0.25 },
        { opacity: 0, transform: 'translate(-50%,-50%) rotate(-12deg) scale(1)' }
      ], { duration: 600, easing: 'ease-out' });
      a.onfinish = () => stamp.remove();
    });

    document.querySelectorAll('a, button, .char-card, .royal-card, .naipe-card, .gallery-item').forEach((el) => {
      el.addEventListener('mouseenter', () => {
        dot.style.width = '34px';
        dot.style.height = '34px';
        dot.style.borderColor = 'var(--gold)';
      });
      el.addEventListener('mouseleave', () => {
        dot.style.width = '18px';
        dot.style.height = '18px';
        dot.style.borderColor = 'var(--red)';
      });
    });

    (function loop() {
      dotX += (mouseX - dotX) * 0.18;
      dotY += (mouseY - dotY) * 0.18;
      dot.style.left = `${dotX}px`;
      dot.style.top = `${dotY}px`;
      requestAnimationFrame(loop);
    })();
  }

  /* ---------------------------------------------------------
     5. CHUVA DE CARTAS — sorteio contínuo no Hero
  --------------------------------------------------------- */
  function initCardRain() {
    const hero = document.getElementById('hero');
    if (!hero) return;
    if (getComputedStyle(hero).position === 'static') hero.style.position = 'relative';

    const layer = document.createElement('div');
    layer.style.cssText = 'position:absolute;inset:0;overflow:hidden;pointer-events:none;z-index:1;';
    hero.insertBefore(layer, hero.firstChild);

    let running = true;
    let activeCount = 0;
    const MAX = 14;

    function spawnCard() {
      if (!running || activeCount >= MAX) return;
      activeCount++;
      const g = SUITS[Math.floor(Math.random() * SUITS.length)];
      const el = document.createElement('span');
      el.textContent = g;
      const size = 14 + Math.random() * 22;
      const left = Math.random() * 100;
      const duration = 7000 + Math.random() * 7000;
      const rotateStart = Math.random() * 360;
      el.style.cssText = `
        position:absolute; top:-10%; left:${left}%; font-size:${size}px;
        color:${isRedSuit(g) ? 'var(--red)' : 'var(--suit-black)'};
        opacity:${(0.06 + Math.random() * 0.1).toFixed(2)};
      `;
      layer.appendChild(el);
      const anim = el.animate([
        { transform: `translateY(0) rotate(${rotateStart}deg)` },
        { transform: `translateY(${Math.round(window.innerHeight * 1.3)}px) rotate(${rotateStart + 180}deg)` }
      ], { duration, easing: 'linear' });
      anim.onfinish = () => { el.remove(); activeCount--; };
    }

    const spawnInterval = setInterval(spawnCard, 900);

    const io = new IntersectionObserver(([entry]) => { running = entry.isIntersecting; }, { threshold: 0 });
    io.observe(hero);

    window.addEventListener('beforeunload', () => clearInterval(spawnInterval));
  }

  /* ---------------------------------------------------------
     6. GLITCH NO TÍTULO — transição estilo broadcast
  --------------------------------------------------------- */
  function initGlitchTitle() {
    const title = document.querySelector('.hero-title');
    if (!title) return;

    function glitchOnce() {
      title.animate([
        { textShadow: '0 0 60px rgba(192,57,43,.6), 0 0 120px rgba(192,57,43,.2)', transform: 'translate(0,0)' },
        { textShadow: '-3px 0 var(--red), 3px 0 var(--gold), 0 0 40px rgba(192,57,43,.8)', transform: 'translate(-2px,1px)', offset: 0.2 },
        { textShadow: '3px 0 var(--red), -3px 0 var(--gold)', transform: 'translate(2px,-1px)', offset: 0.4 },
        { textShadow: '0 0 60px rgba(192,57,43,.6), 0 0 120px rgba(192,57,43,.2)', transform: 'translate(0,0)' }
      ], { duration: 260, easing: 'steps(4)' });
    }

    function scheduleGlitch() {
      const delay = 4000 + Math.random() * 6000;
      setTimeout(() => { glitchOnce(); scheduleGlitch(); }, delay);
    }
    scheduleGlitch();
  }

  /* ---------------------------------------------------------
     7. BARRA DE VISTO — progresso de leitura = tempo restante
  --------------------------------------------------------- */
  function initVisaProgress() {
    const bar = document.createElement('div');
    bar.style.cssText = `
      position:fixed; top:0; left:0; height:3px; width:0%;
      background:var(--gold); z-index:100000; transition:width .1s linear, background-color .3s;
    `;
    document.body.appendChild(bar);

    let ticking = false;
    function update() {
      const scrollTop = window.scrollY;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const pct = max > 0 ? Math.min(100, (scrollTop / max) * 100) : 0;
      bar.style.width = pct + '%';
      bar.style.backgroundColor = pct < 50 ? 'var(--gold)' : pct < 85 ? 'var(--red)' : 'var(--red-glow)';
      ticking = false;
    }
    window.addEventListener('scroll', () => {
      if (!ticking) { requestAnimationFrame(update); ticking = true; }
    });
    update();
  }

  /* ---------------------------------------------------------
     8. HUD DE ÁREA — anúncio ao entrar em cada seção
  --------------------------------------------------------- */
  function initAreaCallouts() {
    const sections = document.querySelectorAll('section[id]');
    if (!sections.length) return;

    const labelMap = {
      hero: 'BORDERLAND', sinopse: 'DOSSIÊ', naipes: 'REGRAS', personagens: 'JOGADORES',
      jogos: 'JOGO ATIVO', realeza: 'CIDADÃOS', relacoes: 'VÍNCULOS', galeria: 'ARQUIVO'
    };

    const hud = document.createElement('div');
    hud.style.cssText = `
      position:fixed; top:90px; right:18px; z-index:9000;
      font-family:'Share Tech Mono',monospace; font-size:.68rem; letter-spacing:.2em;
      color:var(--gold); background:rgba(8,8,8,.7); border:1px solid rgba(201,168,76,.4);
      padding:.4rem .8rem; opacity:0; transform:translateX(10px);
      transition:opacity .4s ease, transform .4s ease; pointer-events:none;
    `;
    document.body.appendChild(hud);

    let hideTimer = null;
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const label = labelMap[entry.target.id] || entry.target.id.toUpperCase();
        hud.textContent = `// ÁREA: ${label}`;
        hud.style.opacity = '1';
        hud.style.transform = 'translateX(0)';
        clearTimeout(hideTimer);
        hideTimer = setTimeout(() => {
          hud.style.opacity = '0';
          hud.style.transform = 'translateX(10px)';
        }, 2200);
      });
    }, { threshold: 0.5 });

    sections.forEach((s) => io.observe(s));
  }

  /* ---------------------------------------------------------
     9. NAV ATIVA — destaca a área atual no menu
  --------------------------------------------------------- */
  function initNavHighlight() {
    const links = Array.from(document.querySelectorAll('.nav-link[href^="#"]'));
    if (!links.length) return;
    const map = new Map();
    links.forEach((l) => {
      const id = l.getAttribute('href').slice(1);
      const section = document.getElementById(id);
      if (section) map.set(section, l);
    });
    if (!map.size) return;

    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        const link = map.get(entry.target);
        if (!link || !entry.isIntersecting) return;
        links.forEach((l) => { l.style.color = ''; l.style.textShadow = ''; });
        link.style.color = 'var(--red)';
        link.style.textShadow = '0 0 12px rgba(192,57,43,.6)';
      });
    }, { threshold: 0.4 });

    map.forEach((_, section) => io.observe(section));

    links.forEach((l) => l.addEventListener('click', () => {
      const collapse = document.getElementById('mainNav');
      if (collapse && collapse.classList.contains('show') && window.bootstrap) {
        window.bootstrap.Collapse.getOrCreateInstance(collapse).hide();
      }
    }));
  }

  /* ---------------------------------------------------------
     10. CITAÇÃO DECODIFICADA — efeito de máquina de escrever
  --------------------------------------------------------- */
  function initQuoteTypewriter() {
    const banner = document.querySelector('.quote-banner');
    const quote = document.querySelector('.quote-text');
    if (!banner || !quote) return;

    const fullText = quote.textContent.trim();
    let typed = false;

    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting || typed) return;
        typed = true;
        io.disconnect();

        if (prefersReducedMotion) { quote.textContent = fullText; return; }

        quote.textContent = '';
        let i = 0;
        (function type() {
          quote.textContent = fullText.slice(0, i) + (i < fullText.length ? '▌' : '');
          i++;
          if (i <= fullText.length) setTimeout(type, 18);
        })();
      });
    }, { threshold: 0.4 });

    io.observe(banner);
  }

  /* ---------------------------------------------------------
     11. SORTEIO DE CARTA — o ritual diário do Borderland
  --------------------------------------------------------- */
  function initCardDraw() {
    const trigger = document.createElement('button');
    trigger.type = 'button';
    trigger.innerHTML = '🂠';
    trigger.setAttribute('aria-label', 'Sortear carta do dia');
    trigger.style.cssText = `
      position:fixed; right:20px; bottom:20px; z-index:9500;
      width:56px; height:56px; border-radius:50%;
      background:var(--red); color:var(--white); border:2px solid var(--gold);
      font-size:1.4rem; cursor:pointer; box-shadow:0 4px 20px rgba(0,0,0,.5);
      transition:transform .25s, box-shadow .25s;
    `;
    const hint = document.createElement('div');
    hint.textContent = 'Sortear carta do dia';
    hint.style.cssText = `
      position:fixed; right:84px; bottom:36px; z-index:9500;
      font-family:'Share Tech Mono',monospace; font-size:.7rem; letter-spacing:.1em;
      color:var(--white); background:rgba(8,8,8,.85); border:1px solid rgba(201,168,76,.4);
      padding:.4rem .7rem; opacity:0; transform:translateX(8px);
      transition:opacity .25s,transform .25s; pointer-events:none; white-space:nowrap;
    `;
    trigger.addEventListener('mouseenter', () => {
      trigger.style.transform = 'scale(1.08) rotate(-4deg)';
      trigger.style.boxShadow = '0 6px 28px rgba(192,57,43,.6)';
      hint.style.opacity = '1';
      hint.style.transform = 'translateX(0)';
    });
    trigger.addEventListener('mouseleave', () => {
      trigger.style.transform = '';
      trigger.style.boxShadow = '0 4px 20px rgba(0,0,0,.5)';
      hint.style.opacity = '0';
      hint.style.transform = 'translateX(8px)';
    });

    document.body.appendChild(hint);
    document.body.appendChild(trigger);
    trigger.addEventListener('click', openDrawModal);

    function openDrawModal() {
      const backdrop = document.createElement('div');
      backdrop.style.cssText = `
        position:fixed; inset:0; background:rgba(5,5,5,.88); backdrop-filter:blur(4px);
        z-index:99990; display:flex; align-items:center; justify-content:center;
        opacity:0; transition:opacity .3s;
      `;
      document.body.appendChild(backdrop);
      requestAnimationFrame(() => { backdrop.style.opacity = '1'; });

      const modal = document.createElement('div');
      modal.style.cssText = `
        position:relative; width:min(380px,88vw); background:var(--card-bg); border:1px solid var(--gold);
        padding:2rem 1.6rem; text-align:center;
        transform:scale(.85) translateY(20px); opacity:0; transition:transform .35s, opacity .35s;
      `;
      backdrop.appendChild(modal);
      requestAnimationFrame(() => { modal.style.transform = 'scale(1) translateY(0)'; modal.style.opacity = '1'; });

      const closeBtn = document.createElement('button');
      closeBtn.innerHTML = '&times;';
      closeBtn.setAttribute('aria-label', 'Fechar');
      closeBtn.style.cssText = `
        position:absolute; top:.6rem; right:.8rem; background:none; border:none;
        color:var(--gray); font-size:1.4rem; cursor:pointer; line-height:1;
      `;
      modal.appendChild(closeBtn);

      const label = document.createElement('div');
      label.textContent = '// SORTEIO EM ANDAMENTO';
      label.style.cssText = "font-family:'Share Tech Mono',monospace;font-size:.7rem;letter-spacing:.25em;color:var(--red);margin-bottom:1.2rem;";
      modal.appendChild(label);

      const cardFace = document.createElement('div');
      cardFace.style.cssText = `
        width:140px; height:196px; margin:0 auto 1.4rem; background:var(--black);
        border:2px solid var(--gold); border-radius:8px; display:flex;
        align-items:center; justify-content:center; font-size:3.2rem;
        font-family:'Cinzel Decorative',serif; color:var(--white);
      `;
      cardFace.textContent = '🂠';
      modal.appendChild(cardFace);

      const result = document.createElement('div');
      result.style.cssText = 'min-height:140px;';
      modal.appendChild(result);

      const again = document.createElement('button');
      again.textContent = 'SORTEAR NOVAMENTE';
      again.style.cssText = `
        margin-top:1.2rem; font-family:'Cinzel Decorative',serif; font-size:.72rem;
        letter-spacing:.15em; padding:.6rem 1.2rem; background:var(--red); color:var(--white);
        border:none; cursor:pointer; clip-path:polygon(8px 0,100% 0,calc(100% - 8px) 100%,0 100%);
        opacity:0; transition:opacity .3s;
      `;
      modal.appendChild(again);
      again.addEventListener('click', () => draw());

      function closeModal() {
        backdrop.style.opacity = '0';
        modal.style.transform = 'scale(.85) translateY(20px)';
        setTimeout(() => backdrop.remove(), 300);
        document.removeEventListener('keydown', escHandler);
      }
      closeBtn.addEventListener('click', closeModal);
      backdrop.addEventListener('click', (e) => { if (e.target === backdrop) closeModal(); });
      function escHandler(e) { if (e.key === 'Escape') closeModal(); }
      document.addEventListener('keydown', escHandler);

      function draw() {
        result.innerHTML = '';
        again.style.opacity = '0';
        const card = drawRandomCard();

        const spin = cardFace.animate([
          { transform: 'rotateY(0deg) scale(1)' },
          { transform: 'rotateY(900deg) scale(1.08)', offset: 0.85 },
          { transform: 'rotateY(1080deg) scale(1)' }
        ], { duration: prefersReducedMotion ? 1 : 900, easing: 'cubic-bezier(.2,.6,.2,1)' });

        setTimeout(() => {
          cardFace.style.color = card.red ? 'var(--red)' : 'var(--suit-black)';
          cardFace.textContent = `${card.rank}${card.suit}`;
          cardFace.style.fontSize = '2.6rem';
        }, prefersReducedMotion ? 0 : 460);

        spin.onfinish = () => {
          const title = document.createElement('div');
          title.textContent = card.titulo;
          title.style.cssText = "font-family:'Cinzel Decorative',serif;font-size:1.05rem;color:var(--gold-light);margin-bottom:.3rem;";

          const meta = document.createElement('div');
          meta.textContent = `${card.naipe} · ${card.tipo} · ${card.dificuldade}`;
          meta.style.cssText = "font-family:'Share Tech Mono',monospace;font-size:.65rem;letter-spacing:.15em;color:var(--red);text-transform:uppercase;margin-bottom:.8rem;";

          const desc = document.createElement('p');
          desc.textContent = card.desc;
          desc.style.cssText = "font-size:.92rem;color:rgba(242,236,228,.8);font-weight:300;line-height:1.7;margin-bottom:.8rem;";

          const timer = document.createElement('div');
          timer.textContent = `⏱ TEMPO LIMITE: ${card.limite}h`;
          timer.style.cssText = "font-family:'Share Tech Mono',monospace;font-size:.7rem;letter-spacing:.15em;color:var(--gold);";

          [title, meta, desc, timer].forEach((n) => {
            n.style.opacity = '0';
            n.style.transition = 'opacity .4s';
            result.appendChild(n);
            requestAnimationFrame(() => { n.style.opacity = '1'; });
          });

          again.style.opacity = '1';
        };
      }

      draw();
    }
  }

  /* ---------------------------------------------------------
     12. GALERIA — lightbox com efeito de carta virada
  --------------------------------------------------------- */
  function initGalleryLightbox() {
    const items = document.querySelectorAll('.gallery-item');
    if (!items.length) return;

    items.forEach((item) => {
      item.addEventListener('click', () => {
        const img = item.querySelector('img');
        if (!img) return;
        const label = item.getAttribute('data-label') || '';

        const backdrop = document.createElement('div');
        backdrop.style.cssText = `
          position:fixed; inset:0; background:rgba(5,5,5,.92); z-index:99990;
          display:flex; flex-direction:column; align-items:center; justify-content:center;
          opacity:0; transition:opacity .3s; cursor:zoom-out; padding:2rem;
        `;
        const big = document.createElement('img');
        big.src = img.src;
        big.alt = img.alt;
        big.style.cssText = `
          max-width:90vw; max-height:78vh; border:1px solid var(--gold);
          transform:scale(.9) rotateY(-12deg); transition:transform .35s;
        `;
        backdrop.appendChild(big);

        if (label) {
          const cap = document.createElement('div');
          cap.textContent = label;
          cap.style.cssText = "margin-top:1rem;font-family:'Share Tech Mono',monospace;letter-spacing:.2em;font-size:.75rem;color:var(--gold);";
          backdrop.appendChild(cap);
        }

        document.body.appendChild(backdrop);
        requestAnimationFrame(() => { backdrop.style.opacity = '1'; big.style.transform = 'scale(1) rotateY(0)'; });

        function close() {
          backdrop.style.opacity = '0';
          big.style.transform = 'scale(.9) rotateY(12deg)';
          setTimeout(() => backdrop.remove(), 300);
          document.removeEventListener('keydown', escHandler);
        }
        function escHandler(e) { if (e.key === 'Escape') close(); }
        document.addEventListener('keydown', escHandler);
        backdrop.addEventListener('click', close);
      });
    });
  }

  /* ---------------------------------------------------------
     13. VISTO DE PERMANÊNCIA — HUD persistente
  --------------------------------------------------------- */
  function initVisaHUD() {
    if (sessionStorage.getItem('aib_hud_closed')) return;

    const hud = document.createElement('div');
    hud.style.cssText = `
      position:fixed; left:16px; bottom:16px; z-index:9400;
      background:rgba(8,8,8,.85); border:1px solid var(--gold);
      padding:.7rem 1.6rem .7rem .9rem; font-family:'Share Tech Mono',monospace;
      min-width:180px; backdrop-filter:blur(4px);
      opacity:0; transform:translateY(10px); transition:opacity .5s,transform .5s;
    `;

    const closeBtn = document.createElement('button');
    closeBtn.innerHTML = '&times;';
    closeBtn.setAttribute('aria-label', 'Fechar visto');
    closeBtn.style.cssText = 'position:absolute;top:2px;right:6px;background:none;border:none;color:var(--gray);cursor:pointer;font-size:1rem;';

    const titleRow = document.createElement('div');
    titleRow.textContent = 'VISTO DE PERMANÊNCIA';
    titleRow.style.cssText = 'font-size:.6rem;letter-spacing:.2em;color:var(--gold);margin-bottom:.3rem;';

    const timeRow = document.createElement('div');
    timeRow.style.cssText = 'font-size:1.05rem;letter-spacing:.05em;color:var(--white);font-weight:bold;';

    const subRow = document.createElement('div');
    subRow.style.cssText = 'font-size:.62rem;letter-spacing:.1em;color:var(--gray);margin-top:.25rem;';

    hud.appendChild(closeBtn);
    hud.appendChild(titleRow);
    hud.appendChild(timeRow);
    hud.appendChild(subRow);
    document.body.appendChild(hud);

    requestAnimationFrame(() => { hud.style.opacity = '1'; hud.style.transform = 'translateY(0)'; });

    let totalSeconds = (3 + Math.floor(Math.random() * 5)) * 86400; // 3–7 dias simulados
    let survivors = 38 + Math.floor(Math.random() * 25);
    let interval = null;

    closeBtn.addEventListener('click', () => {
      hud.style.opacity = '0';
      hud.style.transform = 'translateY(10px)';
      sessionStorage.setItem('aib_hud_closed', '1');
      clearInterval(interval);
      setTimeout(() => hud.remove(), 400);
    });

    function format(s) {
      const d = Math.floor(s / 86400);
      const h = Math.floor((s % 86400) / 3600);
      const m = Math.floor((s % 3600) / 60);
      return `${String(d).padStart(2, '0')}d ${String(h).padStart(2, '0')}h ${String(m).padStart(2, '0')}m`;
    }

    function tick() {
      totalSeconds -= 1800; // tempo comprimido: 1s real ≈ 30min do jogo
      if (totalSeconds <= 0) {
        timeRow.textContent = 'VISTO EXPIRADO';
        timeRow.style.color = 'var(--red-glow)';
        hud.animate([
          { boxShadow: '0 0 0 rgba(255,42,42,0)' },
          { boxShadow: '0 0 24px rgba(255,42,42,.7)' },
          { boxShadow: '0 0 0 rgba(255,42,42,0)' }
        ], { duration: 700 });
        setTimeout(() => {
          totalSeconds = (3 + Math.floor(Math.random() * 7)) * 86400;
          survivors = Math.max(4, survivors - (1 + Math.floor(Math.random() * 4)));
          timeRow.style.color = 'var(--gold-light)';
          subRow.textContent = `NOVO VISTO CONCEDIDO · SOBREVIVENTES: ${survivors}`;
        }, 900);
        return;
      }
      const ratio = totalSeconds / (7 * 86400);
      timeRow.textContent = format(totalSeconds);
      timeRow.style.color = ratio < 0.15 ? 'var(--red-glow)' : 'var(--white)';
      subRow.textContent = `SOBREVIVENTES NO BEACH: ${survivors}`;
    }
    tick();
    interval = setInterval(tick, 1000);
    window.addEventListener('beforeunload', () => clearInterval(interval));
  }

  /* ---------------------------------------------------------
     14. EASTER EGGS — referências ocultas
  --------------------------------------------------------- */
  function initEasterEggs() {
    let buffer = '';
    let konamiBuffer = '';
    const KONAMI = 'arrowuparrowuparrowdownarrowdownarrowleftarrowrightarrowleftarrowrightba';

    function fullscreenFlash({ text, sub, bg, color }) {
      const el = document.createElement('div');
      el.style.cssText = `
        position:fixed; inset:0; background:${bg}; z-index:999999;
        display:flex; flex-direction:column; align-items:center; justify-content:center;
        opacity:0; transition:opacity .15s;
      `;
      const h = document.createElement('div');
      h.textContent = text;
      h.style.cssText = `font-family:'Cinzel Decorative',serif;font-size:clamp(2rem,8vw,5rem);font-weight:900;color:${color};letter-spacing:.1em;text-shadow:0 0 40px ${color};`;
      const s = document.createElement('div');
      s.textContent = sub;
      s.style.cssText = "margin-top:1rem;font-family:'Share Tech Mono',monospace;letter-spacing:.3em;color:var(--white);font-size:.85rem;";
      el.appendChild(h);
      el.appendChild(s);
      document.body.appendChild(el);
      requestAnimationFrame(() => { el.style.opacity = '1'; });
      setTimeout(() => {
        el.style.opacity = '0';
        setTimeout(() => el.remove(), 400);
      }, 1600);
    }

    function gameStartFlash() {
      fullscreenFlash({ text: 'GAME START', sub: 'VOCÊ ENTROU NO BORDERLAND', bg: 'rgba(192,57,43,.92)', color: '#fff' });
    }
    function gameClearFlash() {
      fullscreenFlash({ text: 'GAME CLEAR', sub: 'O VISTO FOI RENOVADO', bg: 'rgba(8,8,8,.95)', color: 'var(--gold-light)' });
    }
    function visaVitalicio() {
      fullscreenFlash({ text: 'VISTO VITALÍCIO', sub: 'VOCÊ ENCONTROU O SEGREDO DO BORDERLAND', bg: 'rgba(17,17,17,.95)', color: 'var(--gold)' });
    }

    window.addEventListener('keydown', (e) => {
      const key = (e.key || '').toLowerCase();
      buffer = (buffer + key).slice(-12);
      konamiBuffer = (konamiBuffer + key).slice(-KONAMI.length);

      if (buffer.includes('alice')) { buffer = ''; gameStartFlash(); }
      else if (buffer.includes('borderland')) { buffer = ''; gameClearFlash(); }
      if (konamiBuffer === KONAMI) { konamiBuffer = ''; visaVitalicio(); }
    });
  }

  /* ---------------------------------------------------------
     15. ANÚNCIO AMBIENTE — sussurros do Borderland
  --------------------------------------------------------- */
  function initAnnouncer() {
    const lines = [
      'O jogo de hoje começará em breve. Aguarde nas proximidades do tabuleiro.',
      'Visto expira à meia-noite. Participantes sem visto serão eliminados.',
      'Cooperação é uma escolha. Sobrevivência é uma consequência.',
      'Cidadãos do Borderland observam todos os movimentos.',
      'Cada carta é uma pergunta. Sua resposta é a sua vida.'
    ];

    function showLine() {
      const idx = Math.floor(Math.random() * lines.length);
      const bar = document.createElement('div');
      bar.style.cssText = `
        position:fixed; left:50%; bottom:18px; transform:translate(-50%,140%);
        background:rgba(8,8,8,.9); border:1px solid rgba(192,57,43,.5);
        color:var(--white); font-family:'Share Tech Mono',monospace; font-size:.72rem;
        letter-spacing:.05em; padding:.6rem 1.1rem; max-width:90vw; text-align:center;
        z-index:9300; transition:transform .5s ease; pointer-events:none;
      `;
      bar.textContent = `// ${lines[idx]}`;
      document.body.appendChild(bar);
      requestAnimationFrame(() => { bar.style.transform = 'translate(-50%,0)'; });
      setTimeout(() => {
        bar.style.transform = 'translate(-50%,140%)';
        setTimeout(() => bar.remove(), 600);
      }, 5200);
    }

    setTimeout(function loop() {
      showLine();
      setTimeout(loop, 28000 + Math.random() * 22000);
    }, 9000);
  }

  /* ---------------------------------------------------------
     16. SEQUÊNCIA DE BOOT — "conectando ao Borderland"
  --------------------------------------------------------- */
  function runBootSequence() {
    const overlay = document.createElement('div');
    overlay.style.cssText = `
      position:fixed; inset:0; background:var(--black); z-index:9999999;
      display:flex; align-items:center; justify-content:center; flex-direction:column;
      font-family:'Share Tech Mono',monospace; color:var(--gold); cursor:pointer;
    `;
    const box = document.createElement('div');
    box.style.cssText = 'text-align:left; min-height:140px; font-size:.95rem; line-height:1.9;';
    const skip = document.createElement('div');
    skip.textContent = '[ clique para pular ]';
    skip.style.cssText = 'position:absolute;bottom:24px;font-size:.65rem;letter-spacing:.2em;color:var(--gray);';
    overlay.appendChild(box);
    overlay.appendChild(skip);
    document.body.appendChild(overlay);
    document.body.style.overflow = 'hidden';

    const lines = [
      '> conectando ao servidor do Borderland...',
      '> visto temporário emitido.',
      '> sincronizando naipes — ♠ ♥ ♦ ♣',
      '> jogador detectado: VOCÊ',
      '> bem-vindo. que sua estadia seja... interessante.'
    ];

    let cancelled = false;
    function finish() {
      if (cancelled) return;
      cancelled = true;
      overlay.style.transition = 'opacity .5s';
      overlay.style.opacity = '0';
      setTimeout(() => {
        overlay.remove();
        document.body.style.overflow = '';
      }, 500);
    }
    overlay.addEventListener('click', finish);

    let li = 0;
    function typeLine() {
      if (cancelled) return;
      if (li >= lines.length) { setTimeout(finish, 500); return; }
      const p = document.createElement('div');
      box.appendChild(p);
      const text = lines[li];
      let ci = 0;
      (function typeChar() {
        if (cancelled) return;
        p.textContent = text.slice(0, ci) + (ci < text.length ? '▌' : '');
        ci++;
        if (ci <= text.length) setTimeout(typeChar, 16);
        else { li++; setTimeout(typeLine, 220); }
      })();
    }
    typeLine();

    // failsafe: nunca prender o usuário por mais de alguns segundos
    setTimeout(finish, 6000);
  }

  /* ---------------------------------------------------------
     INICIALIZAÇÃO
  --------------------------------------------------------- */
  document.addEventListener('DOMContentLoaded', () => {
    initReveal();
    initNavHighlight();
    initQuoteTypewriter();
    initVisaProgress();
    initAreaCallouts();
    initCardDraw();
    initGalleryLightbox();
    initEasterEggs();
    initVisaHUD();
    initAnnouncer();

    if (!prefersReducedMotion) {
      initGlitchTitle();
      initCardRain();
      if (isFinePointer) {
        initCursor();
        initTilt();
      }
      if (!sessionStorage.getItem('aib_boot_done')) {
        sessionStorage.setItem('aib_boot_done', '1');
        runBootSequence();
      }
    }
  });
})();
