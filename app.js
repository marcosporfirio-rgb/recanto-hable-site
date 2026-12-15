(() => {
  const WA = '5547999777544';
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- WhatsApp: mensagem pronta para cada botão ---------- */
  let evento = 'casamento';
  const waMsg = (btn) => {
    switch (btn.dataset.wa) {
      case 'ingresso': return 'Olá! Vim pelo site e quero comprar ingressos para o Recanto Hable. Pode me passar valores e horários?';
      case 'hosp': return `Olá! Vim pelo site e quero consultar disponibilidade de ${btn.dataset.tipo}. Qual seria a data e o valor?`;
      case 'evento': return `Olá! Vim pelo site e quero um orçamento de ${evento} no Recanto Hable.`;
      default: return 'Olá! Vim pelo site do Recanto Hable e gostaria de mais informações.';
    }
  };
  const waUrl = (text) => `https://wa.me/${WA}?text=${encodeURIComponent(text)}`;
  const track = (name, data = {}) => { (window.dataLayer = window.dataLayer || []).push({ event: name, ...data }); };

  $$('[data-wa]').forEach((a) => {
    a.target = '_blank';
    a.rel = 'noopener';
    const refresh = () => { a.href = waUrl(waMsg(a)); };
    refresh();
    a.addEventListener('pointerenter', refresh);
    a.addEventListener('focus', refresh);
    a.addEventListener('click', () => { refresh(); track('whatsapp_click', { wa_origem: a.dataset.wa, wa_tipo: a.dataset.tipo || evento }); });
  });

  /* ---------- Eventos: seletor de tipo ---------- */
  $$('[data-ev]').forEach((c) => c.addEventListener('click', () => {
    $$('[data-ev]').forEach((x) => { x.classList.toggle('is-on', x === c); x.setAttribute('aria-checked', x === c); });
    evento = c.dataset.ev;
    $('#ev-name').textContent = evento === 'evento social' ? 'evento' : evento;
  }));

  /* ---------- Nav: fundo ao rolar, link ativo, menu móvel ---------- */
  const nav = $('.nav');
  const topBtn = $('.fab--top');
  const onScroll = () => {
    const y = scrollY;
    nav.classList.toggle('is-solid', y > 40);
    topBtn.classList.toggle('is-on', y > 700);
    // barra fixa mobile: aparece depois do topo e some perto do rodapé
    const nearEnd = y + innerHeight > document.documentElement.scrollHeight - 160;
    const show = y > innerHeight * 0.6 && !nearEnd;
    if (show !== hbarOn) {
      hbarOn = show;
      hbar.classList.toggle('is-on', show);
      hbar.setAttribute('aria-hidden', !show);
      $$('a', hbar).forEach((a) => (show ? a.removeAttribute('tabindex') : a.setAttribute('tabindex', '-1')));
      document.body.classList.toggle('hbar-on', show);
    }
  };
  const hbar = $('#hbar'); let hbarOn = false;
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();
  topBtn.addEventListener('click', () => scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' }));

  const burger = $('.nav__burger');
  const drawer = $('#drawer');
  const setDrawer = (open) => {
    drawer.hidden = !open;
    burger.setAttribute('aria-expanded', open);
    burger.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu');
    if (open) nav.classList.add('is-solid'); else onScroll();
  };
  burger.addEventListener('click', () => setDrawer(drawer.hidden));
  $$('a', drawer).forEach((a) => a.addEventListener('click', () => setDrawer(false)));
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && !drawer.hidden) { setDrawer(false); burger.focus(); } });
  document.addEventListener('click', (e) => { if (!drawer.hidden && !drawer.contains(e.target) && !burger.contains(e.target)) setDrawer(false); });

  const sections = ['parque', 'fotos', 'hospedagem', 'eventos', 'contato'].map((id) => document.getElementById(id));
  const navLinks = $$('.nav__links a, .drawer nav a');
  const navIO = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (en.isIntersecting) navLinks.forEach((a) => a.classList.toggle('is-active', a.getAttribute('href') === '#' + en.target.id));
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  sections.forEach((s) => navIO.observe(s));

  /* ---------- Hero slideshow ---------- */
  const hero = $('.hero');
  const slides = $$('.hero__slides img');
  const dotsBox = $('.hero__dots');
  const DUR = 6000;
  let cur = 0, timer = null, paused = reduce;
  hero.style.setProperty('--dur', DUR + 'ms');
  const dots = slides.map((img, i) => {
    const b = document.createElement('button');
    b.setAttribute('role', 'tab');
    b.setAttribute('aria-label', `Foto ${i + 1}: ${img.alt}`);
    b.addEventListener('click', () => { go(i); });
    dotsBox.appendChild(b);
    return b;
  });
  function go(i) {
    cur = (i + slides.length) % slides.length;
    slides.forEach((s, k) => s.classList.toggle('is-active', k === cur));
    dots.forEach((d, k) => {
      d.setAttribute('aria-selected', k === cur);
      if (k === cur) { d.style.animation = 'none'; d.offsetWidth; d.style.animation = ''; }
    });
    schedule();
  }
  function schedule() {
    clearTimeout(timer);
    if (!paused) timer = setTimeout(() => go(cur + 1), DUR);
  }
  const pauseBtn = $('.hero__pause');
  const setPaused = (p) => {
    paused = p;
    hero.classList.toggle('is-paused', p);
    pauseBtn.setAttribute('aria-pressed', p);
    pauseBtn.setAttribute('aria-label', p ? 'Continuar apresentação' : 'Pausar apresentação');
    schedule();
  };
  pauseBtn.addEventListener('click', () => setPaused(!paused));
  document.addEventListener('visibilitychange', () => { if (document.hidden) clearTimeout(timer); else schedule(); });
  setPaused(paused);
  go(0);

  /* ---------- Contadores ---------- */
  const fmt = (n) => n.toLocaleString('pt-BR');
  const countIO = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (!en.isIntersecting) return;
      countIO.unobserve(en.target);
      const el = en.target, end = +el.dataset.count;
      if (reduce) return;
      const t0 = performance.now(), d = 1400;
      const step = (t) => {
        const p = Math.min(1, (t - t0) / d), e = 1 - Math.pow(1 - p, 3);
        el.textContent = fmt(Math.round(end * e));
        if (p < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
  }, { threshold: .6 });
  $$('[data-count]').forEach((el) => countIO.observe(el));

  /* ---------- Reveal ---------- */
  const revIO = new IntersectionObserver((entries) => {
    entries.forEach((en) => { if (en.isIntersecting) { en.target.classList.add('is-in'); revIO.unobserve(en.target); } });
  }, { threshold: .12, rootMargin: '0px 0px -40px 0px' });
  $$('.reveal').forEach((el) => revIO.observe(el));

  /* ---------- Galeria ---------- */
  const PHOTOS = [
    { id: 'hero2', cat: 'aerea', cap: 'Vista aérea do parque, piscinas e lagos', shape: 'wide' },
    { id: 'c1', cat: 'toboaguas', cap: 'Os toboáguas vistos do alto', shape: 'tall' },
    { id: 'hero1', cat: 'piscinas', cap: 'O balde gigante em ação' },
    { id: 'c4', cat: 'toboaguas', cap: 'Toboágua com vista para a semiolímpica' },
    { id: 'e3', cat: 'piscinas', cap: 'Piscina infantil e piscina semiolímpica', shape: 'wide' },
    { id: 'e5', cat: 'toboaguas', cap: 'Toboáguas, palmeiras e lagos' },
    { id: 'c3', cat: 'aerea', cap: 'A prainha de 2.000 m²', shape: 'wide' },
    { id: 'c2', cat: 'piscinas', cap: 'Diversão debaixo do balde' },
    { id: 'e4', cat: 'toboaguas', cap: 'Descida dos toboáguas' },
    { id: 'hero3', cat: 'aerea', cap: 'O complexo visto de cima' },
    { id: 'e2', cat: 'piscinas', cap: 'Fim de tarde na piscina' },
    { id: 'chales', cat: 'hospedagem', cap: 'Chalé no bosque de araucárias' },
    { id: 'chales-agua', cat: 'hospedagem', cap: 'Chalés da Água, sobre o lago' },
    { id: 'chales-madeira', cat: 'hospedagem', cap: 'Chalés de Madeira' },
    { id: 'hosp5', cat: 'hospedagem', cap: 'Chalés de Madeira entre as araucárias' },
    { id: 'camping', cat: 'hospedagem', cap: 'Área de camping' },
    { id: 'e8', cat: 'gastronomia', cap: 'Buffet de carnes e acompanhamentos', shape: 'tall' },
    { id: 'e1', cat: 'gastronomia', cap: 'Pratos quentes do buffet', shape: 'tall' },
    { id: 'e7', cat: 'gastronomia', cap: 'Saladas e frutas', shape: 'tall' },
    { id: 'e6', cat: 'eventos', cap: 'Salão de eventos', shape: 'tall' },
  ];
  const src = (id) => `assets/${id}.webp`;
  const srcM = (id) => `assets/${id}-m.webp`;
  const big = (id) => (/^hero|^c3$/.test(id) ? 1920 : 1200);
  const small = (id) => (/^hero|^c3$/.test(id) ? 1000 : 640);
  const gal = $('#gallery');
  let view = PHOTOS;

  const MOBILE_LIMIT = 8;
  const isPhone = () => matchMedia('(max-width: 560px)').matches;
  let expanded = false;
  function renderGallery(filter) {
    view = filter === 'todas' ? PHOTOS : PHOTOS.filter((p) => p.cat === filter);
    gal.innerHTML = '';
    moreBtn.hidden = true;
    view.forEach((p, i) => {
      const b = document.createElement('button');
      b.className = 'g-item' + (p.shape ? ' g-item--' + p.shape : '');
      b.dataset.cap = p.cap;
      b.style.animationDelay = Math.min(i * 40, 400) + 'ms';
      b.setAttribute('aria-label', `Ampliar: ${p.cap}`);
      b.innerHTML = `<img src="${srcM(p.id)}" srcset="${srcM(p.id)} ${small(p.id)}w, ${src(p.id)} ${big(p.id)}w" sizes="(max-width: 560px) 50vw, (max-width: 1200px) 34vw, 400px" alt="${p.cap}" loading="lazy" decoding="async"><span class="zoom" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M10 4a6 6 0 1 0 3.5 10.9l4.8 4.8 1.4-1.4-4.8-4.8A6 6 0 0 0 10 4Zm0 2a4 4 0 1 1 0 8 4 4 0 0 1 0-8Zm-1 1v2H7v2h2v2h2v-2h2V9h-2V7Z"/></svg></span>`;
      b.addEventListener('click', () => openLB(view, i, b));
      if (!expanded && isPhone() && i >= MOBILE_LIMIT) b.hidden = true;
      gal.appendChild(b);
    });
    const rest = gal.querySelectorAll('.g-item[hidden]').length;
    if (rest) { moreBtn.hidden = false; moreBtn.textContent = `Ver mais ${rest} fotos`; }
  }
  const moreBtn = document.createElement('button');
  moreBtn.className = 'btn btn--glass btn--block gallery__more'; moreBtn.hidden = true;
  gal.after(moreBtn);
  moreBtn.addEventListener('click', () => {
    expanded = true;
    const first = $('.g-item[hidden]', gal);
    gal.querySelectorAll('.g-item[hidden]').forEach((x) => { x.hidden = false; });
    moreBtn.hidden = true; first?.focus();
  });
  const chips = $$('.filters [data-filter]');
  function setFilter(f) {
    chips.forEach((c) => { const on = c.dataset.filter === f; c.classList.toggle('is-on', on); c.setAttribute('aria-selected', on); });
    renderGallery(f);
  }
  chips.forEach((c) => c.addEventListener('click', () => { expanded = false; setFilter(c.dataset.filter); }));
  renderGallery('todas');

  $$('[data-jump]').forEach((b) => b.addEventListener('click', () => {
    setFilter(b.dataset.jump);
    $('#fotos').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
  }));

  // Fotos fora da galeria (mosaico, cards, eventos) abrem o lightbox na lista completa
  $$('[data-open]').forEach((b) => {
    const p = PHOTOS.find((x) => x.id === b.dataset.open);
    if (!p) return;
    b.setAttribute('aria-label', `Ampliar: ${p.cap}`);
    b.addEventListener('click', () => {
      const list = PHOTOS.filter((x) => x.cat === p.cat);
      openLB(list, list.indexOf(p), b);
    });
  });

  /* ---------- Lightbox ---------- */
  const lb = $('#lb');
  const lbImg = $('.lb__fig img', lb);
  const lbCap = $('.lb__fig figcaption', lb);
  const lbCount = $('.lb__count', lb);
  const lbThumbs = $('.lb__thumbs', lb);
  let lbList = [], lbI = 0, lbReturn = null;

  function openLB(list, i, from) {
    lbList = list; lbReturn = from;
    lbThumbs.innerHTML = '';
    list.forEach((p, k) => {
      const t = document.createElement('button');
      t.setAttribute('aria-label', `Ver foto ${k + 1}`);
      t.innerHTML = `<img src="${srcM(p.id)}" alt="" loading="lazy">`;
      t.addEventListener('click', () => show(k));
      lbThumbs.appendChild(t);
    });
    lb.showModal();
    document.body.style.overflow = 'hidden';
    show(i);
    track('galeria_abrir', { foto: list[i].id });
  }
  function show(i) {
    lbI = (i + lbList.length) % lbList.length;
    const p = lbList[lbI];
    lbImg.style.animation = 'none'; lbImg.offsetWidth; lbImg.style.animation = '';
    lbImg.srcset = `${srcM(p.id)} ${small(p.id)}w, ${src(p.id)} ${big(p.id)}w`; lbImg.sizes = '100vw'; lbImg.src = src(p.id); lbImg.alt = p.cap;
    lbCap.textContent = p.cap;
    lbCount.textContent = `${lbI + 1} / ${lbList.length}`;
    const solo = lbList.length < 2;
    $$('.lb__nav', lb).forEach((b) => { b.hidden = solo; });
    lbThumbs.hidden = solo;
    $$('button', lbThumbs).forEach((t, k) => t.classList.toggle('is-on', k === lbI));
    lbThumbs.children[lbI]?.scrollIntoView({ block: 'nearest', inline: 'center', behavior: reduce ? 'auto' : 'smooth' });
    // pré-carrega vizinhas
    [lbI + 1, lbI - 1].forEach((k) => { const n = lbList[(k + lbList.length) % lbList.length]; if (n) { const im = new Image(); im.sizes = '100vw'; im.srcset = `${srcM(n.id)} ${small(n.id)}w, ${src(n.id)} ${big(n.id)}w`; } });
  }
  function closeLB() { lb.close(); }
  lb.addEventListener('close', () => { document.body.style.overflow = ''; lbReturn?.focus(); });
  $('.lb__close', lb).addEventListener('click', closeLB);
  $('.lb__prev', lb).addEventListener('click', () => show(lbI - 1));
  $('.lb__next', lb).addEventListener('click', () => show(lbI + 1));
  lb.addEventListener('click', (e) => { if (e.target === lb || e.target.classList.contains('lb__fig')) closeLB(); });
  lb.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') show(lbI + 1);
    else if (e.key === 'ArrowLeft') show(lbI - 1);
  });
  let sx = null, sy = null;
  const fig = $('.lb__fig', lb);
  fig.addEventListener('touchstart', (e) => { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
  fig.addEventListener('touchend', (e) => {
    if (sx === null) return;
    const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) show(lbI + (dx < 0 ? 1 : -1));
    else if (dy > 90 && Math.abs(dy) > Math.abs(dx)) closeLB();
    sx = sy = null;
  });

  /* ---------- Formulário -> WhatsApp ---------- */
  const form = $('#form');
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const f = form.elements;
    const err = $('.form__err', form);
    const bad = [f.nome, f.msg].filter((el) => !el.value.trim());
    [f.nome, f.msg].forEach((el) => el.classList.toggle('is-bad', bad.includes(el)));
    err.hidden = !bad.length;
    if (bad.length) { bad[0].focus(); return; }
    const txt = `Olá! Sou ${f.nome.value.trim()}${f.tel.value.trim() ? ` (${f.tel.value.trim()})` : ''}.\nAssunto: ${f.assunto.value}\n\n${f.msg.value.trim()}`;
    track('form_whatsapp', { assunto: f.assunto.value });
    window.open(waUrl(txt), '_blank', 'noopener');
  });
  [form.elements.nome, form.elements.msg].forEach((el) => el.addEventListener('input', () => el.classList.remove('is-bad')));
})();
