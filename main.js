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

  /* ---------- hr flow: steps + auto tour ---------- */
  const steps = $$('.flow__step');
  const fill = $('#flow-fill');
  let flowTimer = null;
  const pick = (i, focus) => {
    steps.forEach((s, k) => {
      const on = k === i;
      s.setAttribute('aria-selected', on);
      s.tabIndex = on ? 0 : -1;
      s.classList.toggle('is-done', k < i);
      $('#' + s.getAttribute('aria-controls')).hidden = !on;
    });
    fill.style.transform = `scaleX(${i / (steps.length - 1)})`;
    if (focus) steps[i].focus();
  };
  const stopTour = () => { clearInterval(flowTimer); flowTimer = null; };
  steps.forEach((s, i) => {
    s.addEventListener('click', () => { stopTour(); pick(i); });
    s.addEventListener('keydown', e => {
      const dir = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
      if (dir) { e.preventDefault(); stopTour(); pick((i + dir + steps.length) % steps.length, true); }
    });
  });
  const flowEl = $('#flow');
  ['pointerenter', 'focusin'].forEach(ev => flowEl.addEventListener(ev, stopTour));
  if (!reduce) {
    const fio = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      fio.disconnect();
      let i = 0;
      flowTimer = setInterval(() => { i++; if (i >= steps.length) return stopTour(); pick(i); }, 2600);
    }, { threshold: 0.5 });
    fio.observe(flowEl);
  }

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
  /* ---------- proof binder + viewer ---------- */
  const D = 'assets/docs/';
  const DOCS = [
    { id: 'career-cleanbio', kind: 'career', title: '경력증명서 — 크린바이오텍(주)', sub: '경영지원부문 · 2025.02.10 – 2026.06.12', pages: ['cert-career-cleanbio'] },
    { id: 'career-jisu', kind: 'career', title: '경력증명서 — 지수회계법인', sub: '세무기장팀 · 2023.10.01 – 2023.11.21 (합병 후)', pages: ['cert-career-jisu'] },
    { id: 'career-gaeun', kind: 'career', title: '경력증명서 — 가은회계법인 도곡분사무소', sub: '세무기장팀 · 2021.05.06 – 2023.09.30 (합병 전)', pages: ['cert-career-gaeun'] },
    { id: 'career-desc', kind: 'career', title: '경력기술서', sub: '직무 역량 · 사용 도구 · 주요 경력 (3쪽)', pages: ['career-description-1', 'career-description-2', 'career-description-3'] },
    { id: 'lic-cas1', kind: 'license', shape: 'card', title: '전산회계 1급', sub: '한국세무사회 · 국가공인 · 2018.12.20 합격', pages: ['lic-cas1'] },
    { id: 'lic-cat2', kind: 'license', shape: 'card', title: '전산세무 2급', sub: '한국세무사회 · 국가공인 · 2019.06.20 합격', pages: ['lic-cat2'] },
    { id: 'lic-fat1', kind: 'license', shape: 'card', title: '회계정보처리(FAT) 1급', sub: '한국공인회계사회 · 국가공인 · 2019.08.13 합격', pages: ['lic-fat1'] },
    { id: 'lic-excel', kind: 'license', shape: 'wide', title: 'MOS Excel 2016 Expert', sub: 'Microsoft · 2021.03.07', pages: ['lic-mos-excel'] },
    { id: 'lic-word', kind: 'license', shape: 'wide', title: 'MOS Word 2016 Expert', sub: 'Microsoft · 2019.03.30', pages: ['lic-mos-word'] },
    { id: 'lic-access', kind: 'license', shape: 'wide', title: 'MOS Access 2016', sub: 'Microsoft · 2019.04.20', pages: ['lic-mos-access'] },
    { id: 'graduation', kind: 'edu', title: '졸업증명서 — 동명대학교', sub: '경영학부 금융·회계학과 · 부전공 광고홍보학과 · 2021.02.17 졸업', pages: ['cert-graduation'] },
  ];
  const KIND = { career: '경력', license: '자격', edu: '학력' };
  const binder = $('#binder');
  binder.innerHTML = DOCS.map((d, i) => `
    <li class="doc reveal${d.shape ? ' doc--' + d.shape : ''}" data-kind="${d.kind}">
      <button type="button" data-doc="${d.id}">
        <span class="doc__sheet${d.pages.length > 1 ? ' has-pages' : ''}">
          <img src="${D}${d.pages[0]}-thumb.webp" alt="" loading="lazy" decoding="async">
          <span class="doc__tag">증빙 ${String(i + 1).padStart(2, '0')}</span>
          ${d.pages.length > 1 ? `<span class="doc__pages">${d.pages.length}쪽</span>` : ''}
        </span>
        <span class="doc__cap"><b>${d.title}</b><span>${KIND[d.kind]} · ${d.sub.split(' · ').slice(-1)[0]}</span></span>
      </button>
    </li>`).join('');
  $$('.doc', binder).forEach((el, i) => { el.style.setProperty('--d', `${(i % 4) * 0.06}s`); io.observe(el); });

  // filters
  const chips = $$('.chip');
  $$('[data-count-of]').forEach(s => {
    const k = s.dataset.countOf;
    s.textContent = k === 'all' ? DOCS.length : DOCS.filter(d => d.kind === k).length;
  });
  let filter = 'all';
  chips.forEach(chip => chip.addEventListener('click', () => {
    filter = chip.dataset.filter;
    chips.forEach(c => { const on = c === chip; c.classList.toggle('is-on', on); c.setAttribute('aria-pressed', on); });
    let n = 0;
    $$('.doc', binder).forEach(el => {
      const show = filter === 'all' || el.dataset.kind === filter;
      el.classList.toggle('is-out', !show);
      el.classList.remove('is-enter');
      if (show) { el.classList.add('is-in'); void el.offsetWidth; el.style.setProperty('--i', `${n++ * 0.05}s`); el.classList.add('is-enter'); }
    });
  }));

  // viewer
  const viewer = $('#viewer');
  const vImg = $('#viewer-img');
  const stage = $('#viewer-stage');
  const zoomBtn = $('#viewer-zoom');
  const slides = DOCS.flatMap((d, di) => d.pages.map((p, pi) => ({ d, di, p, pi })));
  let cur = 0;
  let lastFocus = null;

  const preload = i => { const s = slides[(i + slides.length) % slides.length]; const im = new Image(); im.src = D + s.p + '.webp'; };
  const setZoom = on => {
    stage.classList.toggle('is-zoomed', on);
    zoomBtn.classList.toggle('is-on', on);
    zoomBtn.setAttribute('aria-label', on ? '축소' : '확대');
    if (!on) stage.scrollTo(0, 0);
  };
  const show = (i, dir = 0) => {
    cur = (i + slides.length) % slides.length;
    const s = slides[cur];
    const apply = () => {
      vImg.src = D + s.p + '.webp';
      vImg.alt = s.d.title + (s.d.pages.length > 1 ? ` ${s.pi + 1}쪽` : '') + ' (개인정보 가림)';
      $('#viewer-no').textContent = '증빙 ' + String(s.di + 1).padStart(2, '0');
      $('#viewer-title').textContent = s.d.title;
      $('#viewer-sub').textContent = s.d.sub;
      $('#viewer-count').textContent = `${s.di + 1} / ${DOCS.length}` + (s.d.pages.length > 1 ? ` · ${s.pi + 1}쪽 / ${s.d.pages.length}쪽` : '');
      setZoom(false);
    };
    if (!dir || reduce) { apply(); }
    else {
      vImg.style.setProperty('--dx', `${dir * -16}px`);
      vImg.classList.add('is-swap');
      setTimeout(() => {
        apply();
        vImg.style.setProperty('--dx', `${dir * 16}px`);
        const done = () => requestAnimationFrame(() => vImg.classList.remove('is-swap'));
        vImg.complete ? done() : vImg.addEventListener('load', done, { once: true });
      }, 180);
    }
    preload(cur + 1); preload(cur - 1);
  };
  const open = id => {
    const i = slides.findIndex(s => s.d.id === id);
    if (i < 0) return;
    lastFocus = document.activeElement;
    show(i);
    viewer.showModal();
    document.body.classList.add('is-locked');
  };
  const close = () => viewer.close();
  viewer.addEventListener('close', () => {
    document.body.classList.remove('is-locked');
    lastFocus && lastFocus.focus && lastFocus.focus();
  });
  document.addEventListener('click', e => {
    const t = e.target.closest('[data-doc]');
    if (t) { e.preventDefault(); open(t.dataset.doc); }
  });
  $('#viewer-close').addEventListener('click', close);
  $('#viewer-prev').addEventListener('click', () => show(cur - 1, -1));
  $('#viewer-next').addEventListener('click', () => show(cur + 1, 1));
  zoomBtn.addEventListener('click', () => setZoom(!stage.classList.contains('is-zoomed')));
  vImg.addEventListener('click', () => setZoom(!stage.classList.contains('is-zoomed')));
  viewer.addEventListener('click', e => { if (e.target === viewer) close(); }); // backdrop
  viewer.addEventListener('keydown', e => {
    if (e.key === 'ArrowRight') { e.preventDefault(); show(cur + 1, 1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); show(cur - 1, -1); }
  });
  // swipe on touch
  let tx = null;
  stage.addEventListener('touchstart', e => { if (!stage.classList.contains('is-zoomed')) tx = e.touches[0].clientX; }, { passive: true });
  stage.addEventListener('touchend', e => {
    if (tx === null) return;
    const dx = e.changedTouches[0].clientX - tx; tx = null;
    if (Math.abs(dx) > 50) dx < 0 ? show(cur + 1, 1) : show(cur - 1, -1);
  });
})();
