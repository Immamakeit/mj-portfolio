(() => {
  const root = document.documentElement;
  root.classList.remove('no-js');
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const won = n => Math.round(n).toLocaleString('ko-KR');

  /* ---------- toast + copy ---------- */
  const toast = $('#toast');
  let toastTimer;
  const say = msg => {
    toast.textContent = msg;
    toast.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('is-on'), 1800);
  };
  $$('[data-copy]').forEach(btn => {
    btn.addEventListener('click', async () => {
      const text = btn.dataset.copy;
      try {
        await navigator.clipboard.writeText(text);
        say('이메일 주소를 복사했어요');
      } catch {
        window.location.href = 'mailto:' + text;
      }
    });
  });

  /* ---------- top bar: progress, folio, active link ---------- */
  const bar = $('#progress-bar');
  const topbar = $('.topbar');
  const folio = $('#folio-num');
  const sections = $$('[data-folio]');
  const links = $$('.nav a');
  let ticking = false;
  const onScroll = () => {
    const max = root.scrollHeight - innerHeight;
    bar.style.transform = `scaleX(${max > 0 ? scrollY / max : 0})`;
    topbar.classList.toggle('is-scrolled', scrollY > 8);
    const mid = innerHeight * 0.4;
    let current = sections[0];
    for (const s of sections) if (s.getBoundingClientRect().top <= mid) current = s;
    folio.textContent = current.dataset.folio;
    links.forEach(a => a.classList.toggle('is-active', current.id && a.getAttribute('href') === '#' + current.id));
    ticking = false;
  };
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  onScroll();

  /* ---------- reveal on scroll (staggered per parent) ---------- */
  const groups = new Map();
  $$('.reveal').forEach(el => {
    const p = el.parentElement;
    const i = groups.get(p) || 0;
    el.style.setProperty('--d', `${Math.min(i, 6) * 0.07}s`);
    groups.set(p, i + 1);
  });
  const io = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (!e.isIntersecting) return;
      e.target.classList.add('is-in');
      io.unobserve(e.target);
    });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
  $$('.reveal, .entry').forEach(el => io.observe(el));

  /* ---------- hero T-account: count up, then stamp ---------- */
  const countUp = (el, to, dur) => new Promise(res => {
    if (reduce) { el.textContent = to; return res(); }
    const t0 = performance.now();
    const step = t => {
      const k = Math.max(0, Math.min(1, (t - t0) / dur));
      el.textContent = Math.round(to * (1 - Math.pow(1 - k, 3)));
      k < 1 ? requestAnimationFrame(step) : res();
    };
    requestAnimationFrame(step);
  });
  const taccount = $('.taccount');
  const runTAccount = async () => {
    const rows = $$('.taccount li b[data-count]');
    const sums = $$('.taccount__sum b[data-count]');
    await Promise.all(rows.map((b, i) => new Promise(r => setTimeout(() => countUp(b, +b.dataset.count, 900).then(r), i * 140))));
    await Promise.all(sums.map(b => countUp(b, +b.dataset.count, 700)));
    setTimeout(() => {
      $('#stamp').classList.add('is-on');
      if (!reduce) setTimeout(() => {
        taccount.classList.add('is-shake');
      }, 280);
    }, 220);
  };
  const tio = new IntersectionObserver(([e]) => {
    if (e.isIntersecting) { tio.disconnect(); setTimeout(runTAccount, 500); }
  }, { threshold: 0.4 });
  tio.observe(taccount);

  /* ---------- ledger accordion with height animation ---------- */
  $$('.entry').forEach(entry => {
    const btn = $('.entry__row', entry);
    const body = $('.entry__body', entry);
    const inner = document.createElement('div');
    inner.className = 'entry__inner';
    while (body.firstChild) inner.appendChild(body.firstChild);
    body.appendChild(inner);
    body.hidden = false;
    body.style.height = '0px';
    body.setAttribute('aria-hidden', 'true');
    body.inert = true;

    btn.addEventListener('click', () => {
      const open = !entry.classList.contains('is-open');
      entry.classList.toggle('is-open', open);
      btn.setAttribute('aria-expanded', open);
      body.setAttribute('aria-hidden', !open);
      body.inert = !open;
      const h = inner.offsetHeight;
      if (reduce) { body.style.height = open ? 'auto' : '0px'; return; }
      body.style.transition = 'none';
      body.style.height = open ? '0px' : h + 'px';
      body.offsetHeight; // reflow
      body.style.transition = 'height .55s cubic-bezier(.2,.7,.1,1)';
      body.style.height = open ? h + 'px' : '0px';
      if (open) body.addEventListener('transitionend', function done(ev) {
        if (ev.propertyName !== 'height') return;
        if (entry.classList.contains('is-open')) body.style.height = 'auto';
        body.removeEventListener('transitionend', done);
      });
    });
  });

  /* ---------- tabs ---------- */
  const tabs = $$('[role="tab"]');
  const ink = $('.tabs__ink');
  const moveInk = tab => {
    ink.style.width = tab.offsetWidth + 'px';
    ink.style.transform = `translateX(${tab.offsetLeft}px)`;
  };
  const select = (tab, focus) => {
    tabs.forEach(t => {
      const on = t === tab;
      t.setAttribute('aria-selected', on);
      t.tabIndex = on ? 0 : -1;
      $('#' + t.getAttribute('aria-controls')).hidden = !on;
    });
    moveInk(tab);
    if (focus) { tab.focus(); tab.scrollIntoView({ block: 'nearest', inline: 'nearest' }); }
  };
  tabs.forEach((tab, i) => {
    tab.addEventListener('click', () => select(tab));
    tab.addEventListener('keydown', e => {
      const dir = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
      if (dir) { e.preventDefault(); select(tabs[(i + dir + tabs.length) % tabs.length], true); }
      if (e.key === 'Home') { e.preventDefault(); select(tabs[0], true); }
      if (e.key === 'End') { e.preventDefault(); select(tabs[tabs.length - 1], true); }
    });
  });
  const initInk = () => moveInk($('[role="tab"][aria-selected="true"]'));
  addEventListener('resize', initInk);
  document.fonts ? document.fonts.ready.then(initInk) : initInk();
  initInk();

  /* ---------- payslip calculator ---------- */
  const inBase = $('#in-base');
  const inHours = $('#in-hours');
  const outs = {
    hourly: $('#o-hourly'), ot: $('#o-ot'), base: $('#o-base'), total: $('#o-total'),
  };
  const last = {};
  const now = new Date();
  $('#slip-month').textContent = `${now.getFullYear()}.${String(now.getMonth() + 1).padStart(2, '0')}`;

  const setNum = (key, v) => {
    const el = outs[key];
    if (last[key] === v) return;
    const from = last[key] ?? 0;
    last[key] = v;
    el.classList.remove('is-tick'); el.offsetWidth; el.classList.add('is-tick');
    if (reduce) { el.textContent = won(v); return; }
    const t0 = performance.now();
    const step = t => {
      const k = Math.max(0, Math.min(1, (t - t0) / 420));
      el.textContent = won(from + (v - from) * (1 - Math.pow(1 - k, 3)));
      if (k < 1 && last[key] === v) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };

  const parseWon = s => Number(String(s).replace(/[^\d]/g, '')) || 0;
  const calc = () => {
    const base = Math.min(parseWon(inBase.value), 99_999_999);
    const h = +inHours.value;
    const hourly = Math.round(base / 209);
    const ot = Math.round(hourly * 1.5 * h);
    $('#out-hours').textContent = h;
    $('#o-h').textContent = h;
    inHours.style.setProperty('--p', (h / +inHours.max) * 100 + '%');
    setNum('hourly', hourly);
    setNum('ot', ot);
    setNum('base', base);
    setNum('total', base + ot);
  };
  inBase.addEventListener('input', () => {
    const pos = inBase.value.length - inBase.selectionStart;
    const n = parseWon(inBase.value);
    inBase.value = n ? n.toLocaleString('ko-KR') : '';
    const p = Math.max(0, inBase.value.length - pos);
    inBase.setSelectionRange(p, p);
    calc();
  });
  inBase.addEventListener('blur', () => { if (!parseWon(inBase.value)) { inBase.value = '0'; calc(); } });
  inHours.addEventListener('input', calc);
  calc();

  // "근거 보기": highlight the inputs and rows a figure depends on
  const srcFields = $$('[data-src]');
  const rows = $$('.slip__table tbody tr');
  const showDeps = (row, on) => {
    const deps = (row.dataset.dep || '').split(' ');
    srcFields.forEach(f => f.classList.toggle('is-src', on && deps.includes(f.dataset.src)));
    if (deps.includes('hourly')) rows[0].classList.toggle('is-dep', on);
  };
  rows.filter(r => r.dataset.dep).forEach(row => {
    ['mouseenter', 'focus'].forEach(ev => row.addEventListener(ev, () => showDeps(row, true)));
    ['mouseleave', 'blur'].forEach(ev => row.addEventListener(ev, () => { if (!row.classList.contains('is-pinned')) showDeps(row, false); }));
    row.addEventListener('click', () => {
      const on = !row.classList.contains('is-pinned');
      row.classList.toggle('is-pinned', on);
      showDeps(row, on);
    });
  });
})();
