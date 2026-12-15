(() => {
  const API = 'https://ingressos.recantohable.com.br/proxy.php';
  const CHECKOUT = 'https://ingressos.recantohable.com.br/';
  const WA = '5547999777544';
  const MONTHS_AHEAD = 6;
  const STORE_KEY = 'rh_ingressos_v1';

  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const brl = (cents) => (cents / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  const pad = (n) => String(n).padStart(2, '0');
  const toKey = (d) => `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
  const fromKey = (k) => { const [d, m, y] = k.split('/').map(Number); return new Date(y, m - 1, d); };
  const track = (event, data = {}) => { (window.dataLayer = window.dataLayer || []).push({ event, ...data }); };
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  const today = new Date(); today.setHours(0, 0, 0, 0);

  /* ---------- WhatsApp ---------- */
  $$('[data-wa]').forEach((a) => {
    a.href = `https://wa.me/${WA}?text=${encodeURIComponent('Olá! Estou na página de ingressos do site e tenho uma dúvida.')}`;
    a.target = '_blank'; a.rel = 'noopener';
    a.addEventListener('click', () => track('whatsapp_click', { wa_origem: 'ingressos' }));
  });

  /* ---------- Menu móvel ---------- */
  const burger = $('.nav__burger'), drawer = $('#drawer');
  const setDrawer = (open) => { drawer.hidden = !open; burger.setAttribute('aria-expanded', open); burger.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu'); };
  burger.addEventListener('click', () => setDrawer(drawer.hidden));
  document.addEventListener('click', (e) => { if (!drawer.hidden && !drawer.contains(e.target) && !burger.contains(e.target)) setDrawer(false); });

  /* ---------- Toast ---------- */
  const toastEl = $('#toast'); let toastT;
  const toast = (msg) => { toastEl.textContent = msg; toastEl.classList.add('is-on'); clearTimeout(toastT); toastT = setTimeout(() => toastEl.classList.remove('is-on'), 2800); };

  /* ---------- API ---------- */
  const cache = new Map(); // dateKey -> Promise<products[]>
  // Uma consulta por dia escolhido, guardada por 15 min na sessão.
  // Nada é pré-carregado: o sistema de ingressos bloqueia IPs com muitas consultas seguidas.
  const SS_KEY = (k) => 'rh_dia_' + k;
  function getProducts(key) {
    if (!cache.has(key)) {
      try {
        const hit = JSON.parse(sessionStorage.getItem(SS_KEY(key)) || 'null');
        if (hit && Date.now() - hit.t < 9e5) { cache.set(key, Promise.resolve(hit.list)); return cache.get(key); }
      } catch (e) { /* ignora */ }
      const body = new URLSearchParams({ method: 'getProductsByDate', date: key });
      const p = fetch(API, { method: 'POST', body, headers: { 'Content-Type': 'application/x-www-form-urlencoded' } })
        .then((r) => r.json())
        .then((d) => {
          if (!Array.isArray(d)) { if (d && (d.erro || d.aviso) && !/fechad|indispon|n[aã]o h[aá]/i.test(d.erro || d.aviso)) throw new Error(d.erro || d.aviso); return []; }
          const list = d.filter((x) => Number(x.value) > 0);
          try { sessionStorage.setItem(SS_KEY(key), JSON.stringify({ t: Date.now(), list })); } catch (e) { /* ignora */ }
          return list;
        })
        .catch((err) => { cache.delete(key); throw err; });
      cache.set(key, p);
    }
    return cache.get(key);
  }

  /* ---------- Estado ---------- */
  const state = { date: null, products: [], qty: {} };
  try {
    const saved = JSON.parse(localStorage.getItem(STORE_KEY) || 'null');
    if (saved && saved.date && fromKey(saved.date) >= today && Date.now() - saved.t < 864e5) { state.date = saved.date; state.qty = saved.qty || {}; }
  } catch (e) { /* ignora */ }
  const urlDate = new URLSearchParams(location.search).get('data'); // ?data=dd-mm-aaaa
  if (urlDate && /^\d{2}-\d{2}-\d{4}$/.test(urlDate)) { const k = urlDate.replace(/-/g, '/'); if (fromKey(k) >= today) { state.date = k; state.qty = {}; } }
  const save = () => { try { localStorage.setItem(STORE_KEY, JSON.stringify({ date: state.date, qty: state.qty, t: Date.now() })); } catch (e) { /* ignora */ } };

  /* ---------- Calendário ---------- */
  const calDays = $('#cal-days'), calMonth = $('#cal-month'), prevBtn = $('#cal-prev'), nextBtn = $('#cal-next');
  const first = new Date(today.getFullYear(), today.getMonth(), 1);
  const last = new Date(today.getFullYear(), today.getMonth() + MONTHS_AHEAD, 1);
  let view = state.date ? new Date(fromKey(state.date).getFullYear(), fromKey(state.date).getMonth(), 1) : new Date(first);
  if (view < first || view > last) view = new Date(first);
  const dayStatus = new Map(); // key -> 'open' | 'closed'

  function renderCal() {
    calMonth.textContent = cap(view.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' }));
    prevBtn.disabled = view <= first;
    nextBtn.disabled = view >= last;
    calDays.innerHTML = '';
    const y = view.getFullYear(), m = view.getMonth();
    const lead = new Date(y, m, 1).getDay();
    const total = new Date(y, m + 1, 0).getDate();
    for (let i = 0; i < lead; i++) { const b = document.createElement('span'); b.className = 'day day--blank'; calDays.appendChild(b); }
    for (let d = 1; d <= total; d++) {
      const date = new Date(y, m, d), key = toKey(date);
      const b = document.createElement('button');
      b.className = 'day'; b.textContent = d; b.dataset.key = key;
      const label = date.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });
      b.setAttribute('aria-label', label);
      if (+date === +today) b.classList.add('is-today');
      if (date < today) { b.disabled = true; b.setAttribute('aria-label', label + ', indisponível'); }
      else {
        paintDay(b);
        b.addEventListener('click', () => selectDate(key, true));
      }
      if (key === state.date) { b.classList.add('is-sel'); b.setAttribute('aria-pressed', 'true'); }
      calDays.appendChild(b);
    }
  }
  function paintDay(b) {
    const st = dayStatus.get(b.dataset.key);
    b.classList.remove('is-loading');
    b.classList.toggle('is-open', st === 'open');
    if (st === 'closed') { b.disabled = true; b.title = 'Fechado ou sem venda online'; b.setAttribute('aria-label', b.getAttribute('aria-label') + ', fechado'); }
  }
  function refreshDay(key) { const b = calDays.querySelector(`[data-key="${key}"]`); if (b) paintDay(b); }
  prevBtn.addEventListener('click', () => { view = new Date(view.getFullYear(), view.getMonth() - 1, 1); renderCal(); });
  nextBtn.addEventListener('click', () => { view = new Date(view.getFullYear(), view.getMonth() + 1, 1); renderCal(); });
  // swipe no calendário
  let tx = null;
  calDays.addEventListener('touchstart', (e) => { tx = e.touches[0].clientX; }, { passive: true });
  calDays.addEventListener('touchend', (e) => {
    if (tx === null) return; const dx = e.changedTouches[0].clientX - tx; tx = null;
    if (Math.abs(dx) > 60) (dx < 0 ? nextBtn : prevBtn).disabled || (dx < 0 ? nextBtn : prevBtn).click();
  });

  /* ---------- Ingressos ---------- */
  const ticketsBox = $('#tickets'), ticketsSub = $('#tickets-sub');
  const ICONS = {
    ADT: '<path d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm0 2c-3.3 0-8 1.7-8 5v1h16v-1c0-3.3-4.7-5-8-5Z"/>',
    CHD: '<path d="M12 7a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm-2 1a2 2 0 0 0-2 2v5h2v7h4v-7h2v-5a2 2 0 0 0-2-2h-4Z"/>',
    SNR: '<path d="M11 5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Zm7 6h-2.4l-2-3.4A2 2 0 0 0 11.9 6.5H10a2 2 0 0 0-2 2V14l-2 8h2.2l1.6-6H11v6h2v-7.5l-1-3 1.2 2c.3.6.9 1 1.7 1H17v10h1.5V11H18Z"/>',
    MEAL: '<path d="M8 2v8a2 2 0 0 1-1 1.7V22H5V11.7A2 2 0 0 1 4 10V2h1v6h1V2h1v6h1V2h0Zm9 0c-2 0-4 2.2-4 6v6h2v8h2V2Z"/>'
  };
  const typeOf = (p) => {
    const t = (p.travelerType || p.travelertype || p.faixaetaria || '').toUpperCase();
    if (/crian/i.test(p.name) || t === 'CHD') return 'CHD';
    if (/s[eê]nior/i.test(p.name) || t === 'SNR') return 'SNR';
    return 'ADT';
  };
  const AGE = { ADT: 'De 11 a 60 anos', CHD: 'Até 10 anos', SNR: 'Acima de 60 anos' };
  const memoLines = (p) => {
    const doc = new DOMParser().parseFromString(p.memo || '', 'text/html'); // documento inerte: nada é executado nem carregado
    const lines = [...doc.querySelectorAll('p')].map((x) => x.textContent.replace(/\s+/g, ' ').trim()).filter(Boolean);
    if (lines.length) return lines;
    const meal = /almo/i.test(p.name);
    return [
      'Validade: dia escolhido no momento da compra. Troca ou cancelamento com até 24 horas de antecedência.',
      `Faixa etária: ${AGE[typeOf(p)].toLowerCase()}.`,
      meal ? 'Inclui: acesso ao parque e almoço no buffet.' : 'Inclui: acesso ao parque, áreas instagramáveis, tirolesa e trilha ecológica.'
    ];
  };
  const ageOf = (p) => { const l = memoLines(p).find((x) => /faixa et/i.test(x)); return l ? l.replace(/^faixa et[aá]ria:\s*/i, '').replace(/\.$/, '').replace(/^./, (c) => c.toUpperCase()) : AGE[typeOf(p)]; };

  let loadToken = 0;
  async function selectDate(key, userAction) {
    const prev = state.date;
    state.date = key;
    $$('.day', calDays).forEach((b) => { const on = b.dataset.key === key; b.classList.toggle('is-sel', on); b.toggleAttribute('aria-pressed', on); });
    $('#step-date').classList.add('is-done');
    ticketsSub.textContent = 'Carregando os ingressos do dia…';
    ticketsBox.innerHTML = '<div class="skel"></div><div class="skel"></div><div class="skel"></div>';
    renderSummary();
    if (userAction) {
      track('ingressos_data', { data_visita: key });
      setTimeout(() => $('#step-tickets').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' }), 120);
    }
    const my = ++loadToken;
    let list;
    try { list = await getProducts(key); } catch (e) {
      if (my !== loadToken) return;
      ticketsSub.textContent = 'Não conseguimos carregar os ingressos agora.';
      ticketsBox.innerHTML = `<div class="empty"><p>Verifique sua conexão e tente de novo.</p><button class="btn btn--primary" id="retry">Tentar novamente</button><a class="btn btn--line" href="${CHECKOUT}" style="margin-left:8px">Abrir loja de ingressos</a></div>`;
      $('#retry').addEventListener('click', () => selectDate(key));
      return;
    }
    if (my !== loadToken) return;
    dayStatus.set(key, list.length ? 'open' : 'closed'); refreshDay(key);
    // mantém as quantidades de ingressos que existem na nova data
    const paths = new Set(list.map((p) => p.path));
    const dropped = Object.keys(state.qty).filter((k) => state.qty[k] > 0 && !paths.has(k));
    dropped.forEach((k) => delete state.qty[k]);
    if (dropped.length && prev && prev !== key) toast('Alguns ingressos não estão disponíveis nessa data e foram removidos.');
    state.products = list;
    renderTickets();
    renderSummary();
    save();
  }

  function renderTickets() {
    const list = state.products;
    const d = fromKey(state.date);
    if (!list.length) {
      ticketsSub.textContent = 'Sem venda online para essa data.';
      ticketsBox.innerHTML = '<div class="empty"><p>O parque está fechado ou sem ingressos à venda nesse dia. Escolha outra data no calendário.</p></div>';
      return;
    }
    ticketsSub.textContent = `Valores para ${d.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })}.`;
    const groups = new Map();
    list.forEach((p) => { const g = p.category || 'Ingressos'; if (!groups.has(g)) groups.set(g, []); groups.get(g).push(p); });
    ticketsBox.innerHTML = '';
    let idx = 0;
    groups.forEach((items, name) => {
      const meal = /almo/i.test(name);
      const g = document.createElement('div'); g.className = 'tgroup';
      const h = document.createElement('h3');
      h.textContent = meal ? 'Ingresso + almoço' : 'Só o ingresso';
      if (meal) { const t = document.createElement('span'); t.className = 'tag'; t.textContent = 'Almoço no buffet incluso'; h.appendChild(t); }
      g.appendChild(h);
      const ul = document.createElement('div'); ul.className = 'tlist';
      items.forEach((p) => {
        const type = typeOf(p), max = Math.max(1, Math.min(Number(p.maxAmount) || 50, 50));
        const row = document.createElement('div');
        row.className = `tk tk--${type.toLowerCase()}`; row.style.animationDelay = (idx++ * 50) + 'ms';
        const id = 'm' + p.id;
        row.innerHTML = `
          <span class="tk__ic" aria-hidden="true"><svg viewBox="0 0 24 24">${meal ? ICONS.MEAL : ICONS[type]}</svg></span>
          <div class="tk__info">
            <span class="tk__name"></span>
            <span class="tk__age"></span>
            <span class="tk__price"></span>
            <button class="tk__more" aria-expanded="false" aria-controls="${id}">O que inclui</button>
          </div>
          <div class="qty" role="group">
            <button class="minus" aria-label="Remover um"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 11h14v2H5z"/></svg></button>
            <output aria-live="polite">0</output>
            <button class="plus" aria-label="Adicionar um"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M11 5h2v6h6v2h-6v6h-2v-6H5v-2h6z"/></svg></button>
          </div>
          <div class="tk__memo" id="${id}" hidden></div>`;
        $('.tk__name', row).textContent = p.shortName || p.name;
        $('.tk__age', row).textContent = ageOf(p);
        $('.tk__price', row).textContent = brl(Number(p.value));
        $('.qty', row).setAttribute('aria-label', `Quantidade de ${p.name}`);
        const memo = $('.tk__memo', row);
        memoLines(p).forEach((l) => { const pe = document.createElement('p'); pe.textContent = l; memo.appendChild(pe); });
        const more = $('.tk__more', row);
        more.addEventListener('click', () => { memo.hidden = !memo.hidden; more.setAttribute('aria-expanded', !memo.hidden); more.textContent = memo.hidden ? 'O que inclui' : 'Fechar detalhes'; });
        const out = $('output', row), minus = $('.minus', row), plus = $('.plus', row), qtyBox = $('.qty', row);
        const sync = () => {
          const q = state.qty[p.path] || 0;
          out.textContent = q; minus.disabled = q <= 0; plus.disabled = q >= max;
          row.classList.toggle('has-qty', q > 0);
        };
        const change = (delta) => {
          const q = Math.max(0, Math.min(max, (state.qty[p.path] || 0) + delta));
          if (q === (state.qty[p.path] || 0)) { if (delta > 0) toast(`Máximo de ${max} por pedido.`); return; }
          if (q) state.qty[p.path] = q; else delete state.qty[p.path];
          sync(); qtyBox.classList.remove('bump'); void qtyBox.offsetWidth; qtyBox.classList.add('bump');
          if (delta > 0) track('add_to_cart', { ecommerce: { currency: 'BRL', value: Number(p.value) / 100, items: [{ item_id: p.id, item_name: p.name, price: Number(p.value) / 100, quantity: 1 }] } });
          renderSummary(); save();
        };
        minus.addEventListener('click', () => change(-1));
        plus.addEventListener('click', () => change(1));
        sync();
        ul.appendChild(row);
      });
      g.appendChild(ul);
      ticketsBox.appendChild(g);
    });
  }

  /* ---------- Resumo ---------- */
  const sumEl = $('#sum'), sumList = $('#sum-list'), sumTotal = $('#sum-total'), sumDate = $('#sum-date'), sumInst = $('#sum-inst');
  const goBtn = $('#go'), mbar = $('#mbar'), mbarGo = $('#mbar-go'), scrim = $('#scrim'), mbarOpen = $('#mbar-open');
  const lines = () => state.products.filter((p) => state.qty[p.path] > 0).map((p) => ({ p, q: state.qty[p.path], v: Number(p.value) * state.qty[p.path] }));

  function checkoutUrl() {
    const itens = lines().map(({ p, q }) => ({ path: p.path, amount: q }));
    const qs = new URLSearchParams({ cart: JSON.stringify([{ date: state.date, itens }]) });
    new URLSearchParams(location.search).forEach((v, k) => { if (/^utm_|^gclid$|^fbclid$/.test(k)) qs.set(k, v); });
    return `${CHECKOUT}?${qs.toString()}`;
  }

  function renderSummary() {
    const ls = lines();
    const total = ls.reduce((a, l) => a + l.v, 0);
    const count = ls.reduce((a, l) => a + l.q, 0);
    if (state.date) {
      sumDate.classList.remove('is-empty');
      $('span', sumDate).textContent = cap(fromKey(state.date).toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' }));
    } else { sumDate.classList.add('is-empty'); $('span', sumDate).textContent = 'Nenhuma data escolhida'; }
    sumList.innerHTML = '';
    if (!ls.length) { const li = document.createElement('li'); li.innerHTML = '<span class="none">Nenhum ingresso adicionado.</span>'; sumList.appendChild(li); }
    ls.forEach(({ p, q, v }) => {
      const li = document.createElement('li');
      li.innerHTML = `<span class="q"></span><span class="n"></span><span class="v"></span><button class="rm" aria-label="Remover"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 3v1H4v2h1v13a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V6h1V4h-5V3H9Zm0 5h2v9H9V8Zm4 0h2v9h-2V8Z"/></svg></button>`;
      $('.q', li).textContent = q + 'x'; $('.n', li).textContent = p.shortName || p.name; $('.v', li).textContent = brl(v);
      $('.rm', li).setAttribute('aria-label', `Remover ${p.name}`);
      $('.rm', li).addEventListener('click', () => { delete state.qty[p.path]; renderTickets(); renderSummary(); save(); });
      sumList.appendChild(li);
    });
    sumTotal.textContent = brl(total);
    sumInst.textContent = total > 0 ? 'PIX ou em até 6x sem juros no cartão' : '';
    const ready = !!(state.date && count);
    goBtn.setAttribute('aria-disabled', !ready);
    goBtn.href = ready ? checkoutUrl() : '#';
    mbarGo.href = goBtn.href;
    mbarGo.classList.toggle('is-off', !ready);
    $('#mbar-total').textContent = brl(total);
    $('#mbar-count').textContent = count ? `${count} ingresso${count > 1 ? 's' : ''} · ${fromKey(state.date).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' })}` : (state.date ? 'Adicione ingressos' : 'Escolha a data');
    const showBar = !!state.date;
    mbar.hidden = !showBar;
    document.body.classList.toggle('has-bar', showBar);
  }

  function goCheckout(e) {
    const ls = lines();
    if (!state.date || !ls.length) {
      e.preventDefault();
      if (!state.date) { toast('Escolha a data da visita primeiro.'); $('#step-date').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' }); }
      else { toast('Adicione pelo menos 1 ingresso.'); closeSheet(); $('#step-tickets').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' }); }
      return;
    }
    const value = ls.reduce((a, l) => a + l.v, 0) / 100;
    track('begin_checkout', { data_visita: state.date, ecommerce: { currency: 'BRL', value, items: ls.map(({ p, q }) => ({ item_id: p.id, item_name: p.name, price: Number(p.value) / 100, quantity: q })) } });
    e.currentTarget.href = checkoutUrl();
  }
  goBtn.addEventListener('click', goCheckout);
  mbarGo.addEventListener('click', goCheckout);

  // gaveta mobile
  function openSheet() { sumEl.classList.add('is-open'); scrim.hidden = false; mbarOpen.setAttribute('aria-expanded', 'true'); document.body.style.overflow = 'hidden'; $('.sum__close').focus(); }
  function closeSheet() { if (!sumEl.classList.contains('is-open')) return; sumEl.classList.remove('is-open'); scrim.hidden = true; mbarOpen.setAttribute('aria-expanded', 'false'); document.body.style.overflow = ''; }
  mbarOpen.addEventListener('click', openSheet);
  $('.sum__close').addEventListener('click', () => { closeSheet(); mbarOpen.focus(); });
  scrim.addEventListener('click', closeSheet);
  addEventListener('keydown', (e) => { if (e.key === 'Escape') { closeSheet(); setDrawer(false); } });
  let sy = null;
  sumEl.addEventListener('touchstart', (e) => { if (sumEl.scrollTop <= 0) sy = e.touches[0].clientY; }, { passive: true });
  sumEl.addEventListener('touchend', (e) => { if (sy !== null && e.changedTouches[0].clientY - sy > 80) closeSheet(); sy = null; });
  matchMedia('(min-width: 981px)').addEventListener('change', closeSheet);

  /* ---------- Início ---------- */
  renderCal();
  renderSummary();
  if (state.date) selectDate(state.date, false);
})();
