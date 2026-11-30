(() => {
  const root = document.documentElement;
  root.classList.remove('no-js');
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const won = n => Math.round(n).toLocaleString('ko-KR');
  const setNumEl = (el, v, money = true) => {
    const from = +el.dataset.v || 0; el.dataset.v = v;
    const fmt = n => money ? won(n) : Math.round(n);
    if (reduce || from === v) { el.textContent = fmt(v); return; }
    const t0 = performance.now();
    const step = t => {
      const k = Math.max(0, Math.min(1, (t - t0) / 420));
      el.textContent = fmt(from + (v - from) * (1 - Math.pow(1 - k, 3)));
      if (k < 1 && +el.dataset.v === v) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };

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
  const tabs = $$('.tabs__list [role="tab"]');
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
  const initInk = () => moveInk($('.tabs__list [role="tab"][aria-selected="true"]'));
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

  /* ---------- mobile menu ---------- */
  const menuBtn = $('.menu-btn');
  const sheet = $('#sheet');
  const setMenu = on => {
    sheet.hidden = !on;
    menuBtn.setAttribute('aria-expanded', on);
    menuBtn.setAttribute('aria-label', on ? '목차 닫기' : '목차 열기');
    if (on) {
      const now = folio.textContent;
      $$('a', sheet).forEach(a => a.classList.toggle('is-active', $('span', a).textContent === now));
    }
  };
  menuBtn.addEventListener('click', () => setMenu(sheet.hidden));
  sheet.addEventListener('click', e => { if (e.target.closest('a')) setMenu(false); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !sheet.hidden) { setMenu(false); menuBtn.focus(); } });
  addEventListener('scroll', () => { if (!sheet.hidden && !sheet.contains(document.activeElement)) setMenu(false); }, { passive: true });

  /* ---------- folds: collapsed on phones ---------- */
  if (matchMedia('(max-width: 640px)').matches) $$('.fold').forEach(f => f.removeAttribute('open'));

  /* ---------- lab tabs ---------- */
  const labTabs = $$('.lab__tabs [role="tab"]');
  const labPick = (i, focus) => {
    labTabs.forEach((t, k) => {
      const on = k === i;
      t.setAttribute('aria-selected', on);
      t.tabIndex = on ? 0 : -1;
      $('#' + t.getAttribute('aria-controls')).hidden = !on;
    });
    if (focus) labTabs[i].focus();
    labTabs[i].scrollIntoView({ block: 'nearest', inline: 'nearest' });
    if (i === 4) drawCash();
  };
  labTabs.forEach((t, i) => {
    t.addEventListener('click', () => labPick(i));
    t.addEventListener('keydown', e => {
      const dir = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
      if (dir) { e.preventDefault(); labPick((i + dir + labTabs.length) % labTabs.length, true); }
    });
  });
  $$('[data-lab]').forEach(a => a.addEventListener('click', () => labPick(+a.dataset.lab - 1)));

  const parseNum = s => Number(String(s).replace(/[^\d]/g, '')) || 0;
  const bindMoney = (el, fn) => el.addEventListener('input', () => {
    const pos = el.value.length - el.selectionStart;
    const n = parseNum(el.value);
    el.value = n ? n.toLocaleString('ko-KR') : '';
    const p = Math.max(0, el.value.length - pos);
    el.setSelectionRange(p, p);
    fn();
  });

  /* ---------- 인사: 연차 ---------- */
  const lvJoin = $('#lv-join'), lvBase = $('#lv-base');
  const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  lvBase.value = iso(new Date());
  const annual = n => Math.min(25, 15 + Math.floor((n - 1) / 2)); // n = 완료한 근속 연수 (n >= 1)
  const monthsBetween = (a, b) => {
    let m = (b.getFullYear() - a.getFullYear()) * 12 + (b.getMonth() - a.getMonth());
    if (b.getDate() < a.getDate()) m--;
    return m;
  };
  const leave = () => {
    const a = new Date(lvJoin.value), b = new Date(lvBase.value);
    if (isNaN(a) || isNaN(b) || b < a) {
      $('#lv-days').textContent = '–'; $('#lv-label').textContent = '기준일이 입사일보다 앞섭니다.'; return;
    }
    const m = monthsBetween(a, b), y = Math.floor(m / 12);
    $('#lv-tenure').textContent = `근속 ${y}년 ${m % 12}개월`;
    let days, label, rule;
    if (y < 1) {
      days = Math.min(11, m);
      label = `입사 후 ${m}개월 동안 발생한 연차`;
      rule = '1년 미만: 1개월 개근할 때마다 1일, 최대 11일';
    } else {
      days = annual(y);
      label = `근속 ${y}년 차에 새로 발생한 연차`;
      rule = y < 3 ? '1년 이상 근속, 80% 이상 출근: 15일'
        : `3년 이상: 최초 1년을 넘는 근속 2년마다 1일 가산 (15 + ${days - 15}일), 최대 25일`;
    }
    setNumEl($('#lv-days'), days, false);
    $('#lv-label').textContent = label;
    $('#lv-rule').textContent = rule;
    const span = Math.max(10, Math.min(y + 3, 22));
    const cols = [{ k: '1년 미만', v: 11, now: y < 1 }];
    for (let n = 1; n < span; n++) cols.push({ k: n, v: annual(n), now: n === y });
    const bars = $('#lv-bars');
    bars.innerHTML = cols.map(c => `<div class="${c.now ? 'is-now' : ''}" style="--h:${(c.v / 25) * 100}%"><b>${c.v}</b><i></i></div>`).join('');
    let axis = bars.nextElementSibling;
    if (!axis || !axis.classList.contains('bars-axis')) { axis = document.createElement('div'); axis.className = 'bars-axis'; bars.after(axis); }
    axis.innerHTML = cols.map((c, i) => `<span>${i === 0 ? '~1' : (c.k % 5 === 0 || c.now || c.k === 1) ? c.k : ''}</span>`).join('');
  };
  [lvJoin, lvBase].forEach(el => el.addEventListener('input', () => { $$('.presets button').forEach(b => b.classList.remove('is-on')); leave(); }));
  $$('.presets button').forEach(btn => btn.addEventListener('click', () => {
    const b = new Date(lvBase.value || Date.now());
    const yrs = +btn.dataset.years;
    const a = new Date(b); a.setMonth(a.getMonth() - Math.round(yrs * 12));
    lvJoin.value = iso(a);
    $$('.presets button').forEach(x => x.classList.toggle('is-on', x === btn));
    leave();
  }));

  leave();

  /* ---------- 회계: 분개 ---------- */
  const vatOf = total => total - Math.round(total / 1.1);
  const TX = [
    { t: '법인카드로 사무용품 구입', s: '부가세 포함 결제', amt: 55000, label: '결제 금액(부가세 포함)',
      dr: a => [['소모품비', a - vatOf(a)], ['부가세대급금', vatOf(a)]], cr: a => [['미지급금', a]],
      note: '카드 대금은 결제일에 나가므로 미지급금으로 잡고, 부가세는 매입세액으로 공제받기 위해 따로 뺍니다.' },
    { t: '제품 판매, 세금계산서 발행', s: '대금은 다음 달 회수', amt: 11000000, label: '공급대가(부가세 포함)',
      dr: a => [['외상매출금', a]], cr: a => [['제품매출', a - vatOf(a)], ['부가세예수금', vatOf(a)]],
      note: '부가세예수금은 고객에게 받아 두었다가 신고 때 내는 돈이라 매출과 나눠 적습니다.' },
    { t: '외상매출금 회수', s: '거래처가 보통예금으로 입금', amt: 11000000, label: '입금액',
      dr: a => [['보통예금', a]], cr: a => [['외상매출금', a]],
      note: '돈이 들어온 날 자금일보의 입금 항목과 함께 맞춰 봅니다.' },
    { t: '직원 급여 지급', s: '소득세·4대보험 근로자 부담분 원천징수', amt: 3000000, label: '급여 총액',
      dr: a => [['급여', a]], cr: a => { const w = Math.round(a * 0.1); return [['예수금', w], ['보통예금', a - w]]; },
      note: '공제액(예시로 총액의 10%)은 예수금으로 잡았다가 다음 달 원천세·4대보험 납부 때 정리합니다.' },
    { t: '특허 연차료 납부', s: '보통예금에서 이체', amt: 240000, label: '납부액',
      dr: a => [['지급수수료', a]], cr: a => [['보통예금', a]],
      note: '특허를 유지하려면 해마다 내야 하는 비용입니다. 납부 기한을 놓치지 않도록 따로 관리했습니다.' },
  ];
  let txi = 0;
  const txList = $('#tx-list'), txAmt = $('#tx-amt');
  txList.innerHTML = TX.map((x, i) => `<button type="button" class="tx" role="radio" aria-checked="${i === 0}" data-i="${i}"><span><b>${x.t}</b><small>${x.s}</small></span></button>`).join('');
  const renderTx = animate => {
    const x = TX[txi], a = parseNum(txAmt.value);
    const dr = x.dr(a), cr = x.cr(a);
    const sum = rows => rows.reduce((s, r) => s + r[1], 0);
    const li = rows => rows.map((r, i) => `<li style="--i:${animate ? i * 0.08 : 0}s"><span>${r[0]}</span><b>${won(r[1])}</b></li>`).join('');
    $('#tx-dr').innerHTML = li(dr); $('#tx-cr').innerHTML = li(cr);
    $('#tx-drs').textContent = won(sum(dr)); $('#tx-crs').textContent = won(sum(cr));
    $('#tx-memo').textContent = x.t;
    $('#tx-no').textContent = 'No. ' + String(txi + 1).padStart(3, '0');
    $('#tx-note').textContent = x.note;
    const st = $('#tx-stamp');
    st.classList.remove('is-on');
    if (a > 0 && sum(dr) === sum(cr)) { void st.offsetWidth; st.classList.add('is-on'); }
  };
  const pickTx = i => {
    txi = i;
    $$('.tx', txList).forEach((b, k) => b.setAttribute('aria-checked', k === i));
    txAmt.value = TX[i].amt.toLocaleString('ko-KR');
    $('#tx-amt-label').textContent = TX[i].label;
    renderTx(true);
  };
  txList.addEventListener('click', e => { const b = e.target.closest('.tx'); if (b) pickTx(+b.dataset.i); });
  txList.addEventListener('keydown', e => {
    const dir = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
    if (!dir) return;
    e.preventDefault();
    const n = (txi + dir + TX.length) % TX.length; pickTx(n); $$('.tx', txList)[n].focus();
  });
  bindMoney(txAmt, () => renderTx(false));
  pickTx(0);

  /* ---------- 세무: 부가세 ---------- */
  const vs = $('#vat-sale'), vb = $('#vat-buy'), vr = $('#vat-rev');
  const vat = () => {
    const out = Math.round(parseNum(vs.value) * 0.1), inn = Math.round(parseNum(vb.value) * 0.1);
    const pay = out - inn;
    setNumEl($('#vat-out'), out); setNumEl($('#vat-in'), inn); setNumEl($('#vat-pay'), Math.abs(pay));
    $('#vat-pay-label').textContent = pay >= 0 ? '납부세액' : '환급세액';
    const base = Math.max(out, inn) || 1;
    $('#vat-bar-in').style.width = (Math.min(inn, out) / base) * 100 + '%';
    $('#vat-bar-pay').style.width = (Math.max(pay, 0) / base) * 100 + '%';
    const t = parseNum(vr.value), v = vatOf(t);
    $('#vat-rev-out').textContent = t ? `공급가액 ${won(t - v)}원 + 부가세 ${won(v)}원` : '';
  };
  [vs, vb, vr].forEach(el => bindMoney(el, vat));
  vat();

  /* ---------- 재무: 월 자금 흐름 ---------- */
  const cf = { open: $('#cf-open'), in: $('#cf-in'), card: $('#cf-card'), pay: $('#cf-pay'), ap: $('#cf-ap') };
  const MIN = 10;
  const drawCash = () => {
    const v = k => +cf[k].value;
    ['open', 'in', 'card', 'pay', 'ap'].forEach((k, i) => { $('#cf-o' + i).textContent = v(k); });
    const ev = { 10: v('in'), 15: -v('card'), 25: -v('pay'), 30: -v('ap') };
    const pts = []; let bal = v('open'), low = { d: 1, b: bal };
    for (let d = 1; d <= 30; d++) { bal += ev[d] || 0; pts.push(bal); if (bal < low.b) low = { d, b: bal }; }
    const W = 520, H = 240, L = 34, R = 10, T = 14, B = 26;
    const rawHi = Math.max(...pts, MIN, 10), rawLo = Math.min(...pts, 0);
    const stepN = [10, 20, 25, 50].find(s => (Math.ceil(rawHi / s) - Math.floor(rawLo / s)) <= 5) || 50;
    const hi = Math.ceil(rawHi / stepN) * stepN, lo = Math.floor(rawLo / stepN) * stepN;
    const x = d => L + ((d - 1) / 29) * (W - L - R);
    const y = b => T + (1 - (b - lo) / (hi - lo || 1)) * (H - T - B);
    let path = `M${x(1)},${y(v('open'))}`;
    pts.forEach((b, i) => { const d = i + 1; path += ` H${x(d)} V${y(b)}`; });
    let g = '';
    for (let val = lo; val <= hi; val += stepN) { g += `<line x1="${L}" x2="${W - R}" y1="${y(val)}" y2="${y(val)}" stroke="var(--rule)" stroke-width="1"/><text x="${L - 6}" y="${y(val) + 3}" text-anchor="end">${val}</text>`; }
    [1, 10, 15, 25, 30].forEach(d => { g += `<text x="${x(d)}" y="${H - 8}" text-anchor="middle">${d}일</text>`; });
    const minY = y(MIN);
    g += `<rect x="${L}" y="${minY}" width="${W - L - R}" height="${Math.max(0, y(lo) - minY)}" fill="var(--red-soft)"/>`;
    g += `<line x1="${L}" x2="${W - R}" y1="${minY}" y2="${minY}" stroke="var(--red)" stroke-dasharray="4 4" stroke-width="1"/>`;
    if (lo < 0) g += `<line x1="${L}" x2="${W - R}" y1="${y(0)}" y2="${y(0)}" stroke="var(--ink)" stroke-width="1"/>`;
    g += `<path d="${path}" fill="none" stroke="var(--ink)" stroke-width="2" stroke-linejoin="round" class="cashline"/>`;
    Object.keys(ev).forEach(d => { if (ev[d]) g += `<circle cx="${x(+d)}" cy="${y(pts[d - 1])}" r="3.5" fill="${ev[d] > 0 ? 'var(--ink)' : 'var(--paper)'}" stroke="var(--ink)" stroke-width="1.5"/>`; });
    g += `<circle cx="${x(low.d)}" cy="${y(low.b)}" r="6" fill="none" stroke="var(--red)" stroke-width="2"/>`;
    $('#cf-chart').innerHTML = g;
    $('#cf-end').textContent = pts[29];
    $('#cf-min').textContent = `${low.b} (${low.d}일)`;
    const msg = $('#cf-msg');
    if (low.b < 0) { msg.textContent = `${low.d}일에 잔액이 ${-low.b}백만 원 모자랍니다. 회수 일정을 당기거나 지급 일정을 조정해야 합니다.`; msg.classList.add('is-warn'); }
    else if (low.b < MIN) { msg.textContent = `${low.d}일 잔액이 최소 보유 자금보다 ${MIN - low.b}백만 원 적습니다. 미리 보고하고 대비가 필요한 구간입니다.`; msg.classList.add('is-warn'); }
    else { msg.textContent = `가장 낮은 ${low.d}일에도 최소 보유 자금보다 ${low.b - MIN}백만 원 여유가 있습니다.`; msg.classList.remove('is-warn'); }
  };
  Object.values(cf).forEach(el => el.addEventListener('input', () => {
    el.style.setProperty('--p', (el.value / el.max) * 100 + '%'); drawCash();
  }));
  Object.values(cf).forEach(el => el.style.setProperty('--p', (el.value / el.max) * 100 + '%'));
  drawCash();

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
    { id: 'career-cleanbio', spine: '크린바이오텍', spineSub: '경력증명서', r: 0.708, kind: 'career', title: '경력증명서 — 크린바이오텍(주)', sub: '경영지원부문 · 2025.02.10 – 2026.06.12', pages: ['cert-career-cleanbio'] },
    { id: 'career-jisu', spine: '지수회계법인', spineSub: '경력증명서', r: 0.707, kind: 'career', title: '경력증명서 — 지수회계법인', sub: '세무기장팀 · 2023.10.01 – 2023.11.21 (합병 후)', pages: ['cert-career-jisu'] },
    { id: 'career-gaeun', spine: '가은회계법인', spineSub: '경력증명서', r: 0.707, kind: 'career', title: '경력증명서 — 가은회계법인 도곡분사무소', sub: '세무기장팀 · 2021.05.06 – 2023.09.30 (합병 전)', pages: ['cert-career-gaeun'] },
    { id: 'career-desc', spine: '경력기술서', spineSub: '직무 역량 · 3쪽', r: 0.707, kind: 'career', title: '경력기술서', sub: '직무 역량 · 사용 도구 · 주요 경력 (3쪽)', pages: ['career-description-1', 'career-description-2', 'career-description-3'] },
    { id: 'lic-cas1', spine: '전산회계 1급', spineSub: '한국세무사회', r: 1.581, kind: 'license', shape: 'card', title: '전산회계 1급', sub: '한국세무사회 · 국가공인 · 2018.12.20 합격', pages: ['lic-cas1'] },
    { id: 'lic-cat2', spine: '전산세무 2급', spineSub: '한국세무사회', r: 1.553, kind: 'license', shape: 'card', title: '전산세무 2급', sub: '한국세무사회 · 국가공인 · 2019.06.20 합격', pages: ['lic-cat2'] },
    { id: 'lic-fat1', spine: 'FAT 1급', spineSub: '한국공인회계사회', r: 1.559, kind: 'license', shape: 'card', title: '회계정보처리(FAT) 1급', sub: '한국공인회계사회 · 국가공인 · 2019.08.13 합격', pages: ['lic-fat1'] },
    { id: 'lic-excel', spine: 'MOS Excel', spineSub: 'Expert 2016', r: 1.294, kind: 'license', shape: 'wide', title: 'MOS Excel 2016 Expert', sub: 'Microsoft · 2021.03.07', pages: ['lic-mos-excel'] },
    { id: 'lic-word', spine: 'MOS Word', spineSub: 'Expert 2016', r: 1.294, kind: 'license', shape: 'wide', title: 'MOS Word 2016 Expert', sub: 'Microsoft · 2019.03.30', pages: ['lic-mos-word'] },
    { id: 'lic-access', spine: 'MOS Access', spineSub: '2016', r: 1.294, kind: 'license', shape: 'wide', title: 'MOS Access 2016', sub: 'Microsoft · 2019.04.20', pages: ['lic-mos-access'] },
    { id: 'graduation', spine: '동명대학교', spineSub: '졸업증명서', r: 0.707, kind: 'edu', title: '졸업증명서 — 동명대학교', sub: '경영학부 금융·회계학과 · 부전공 광고홍보학과 · 2021.02.17 졸업', pages: ['cert-graduation'] },
  ];
  const KIND = { career: '경력', license: '자격', edu: '학력' };
  const no = i => String(i + 1).padStart(2, '0');
  const binder = $('#binder');
  binder.innerHTML = DOCS.map((d, i) => `
    <li class="doc${d.shape ? ' doc--' + d.shape : ''}" data-kind="${d.kind}">
      <button type="button" data-doc="${d.id}">
        <span class="doc__sheet${d.pages.length > 1 ? ' has-pages' : ''}">
          <img src="${D}${d.pages[0]}-thumb.webp" alt="" loading="lazy" decoding="async">
          <span class="doc__tag">증빙 ${no(i)}</span>
          ${d.pages.length > 1 ? `<span class="doc__pages">${d.pages.length}쪽</span>` : ''}
        </span>
        <span class="doc__cap"><b>${d.title}</b><span>${KIND[d.kind]} · ${d.sub.split(' · ').slice(-1)[0]}</span></span>
      </button>
    </li>`).join('');

  // shelf: one binder spine per document
  const TONE = { career: '#26344f', license: '#7a2f26', mos: '#36493d', edu: '#6a5328' };
  const shelfRow = $('#shelf-row');
  shelfRow.innerHTML = DOCS.map((d, i) => {
    const tone = d.id.startsWith('lic-mos') || d.shape === 'wide' ? TONE.mos : TONE[d.kind];
    const h = d.shape === 'card' ? 86 : d.shape === 'wide' ? 92 : 100;
    const w = d.pages.length > 1 ? 96 : 78;
    return `
    <li class="spine" data-kind="${d.kind}" style="--tone:${tone};--h:${h}%;--w:${w}px;--i:${i}">
      <button type="button" data-doc="${d.id}" aria-label="${d.title} 꺼내 보기">
        <span class="spine__no mono">${no(i)}</span>
        <span class="spine__label"><b>${d.spine}</b><small>${d.spineSub}</small></span>
        <span class="spine__hole" aria-hidden="true"></span>
        <span class="spine__kind">${KIND[d.kind]}</span>
      </button>
    </li>`;
  }).join('');

  // filters (both views)
  const chips = $$('.chip');
  $$('[data-count-of]').forEach(s => {
    const k = s.dataset.countOf;
    s.textContent = k === 'all' ? DOCS.length : DOCS.filter(d => d.kind === k).length;
  });
  let filter = 'all';
  const applyFilter = animate => {
    let n = 0;
    $$('.doc', binder).forEach(el => {
      const show = filter === 'all' || el.dataset.kind === filter;
      el.classList.toggle('is-out', !show);
      el.classList.remove('is-enter');
      if (show && animate) { void el.offsetWidth; el.style.setProperty('--i', `${n++ * 0.05}s`); el.classList.add('is-enter'); }
    });
    $$('.spine', shelfRow).forEach(el => {
      const show = filter === 'all' || el.dataset.kind === filter;
      el.classList.toggle('is-out', !show);
      $('button', el).tabIndex = show ? 0 : -1;
    });
  };
  chips.forEach(chip => chip.addEventListener('click', () => {
    filter = chip.dataset.filter;
    chips.forEach(c => { const on = c === chip; c.classList.toggle('is-on', on); c.setAttribute('aria-pressed', on); });
    applyFilter(true);
  }));

  // view switch: shelf <-> spread
  const shelf = $('#shelf');
  const modeBtns = $$('.viewswitch [data-mode]');
  const thumb = $('.viewswitch__thumb');
  let mode = 'shelf';
  try { mode = localStorage.getItem('proof-mode') || 'shelf'; } catch {}
  const moveThumb = () => {
    const on = modeBtns.find(b => b.dataset.mode === mode);
    thumb.style.width = on.offsetWidth + 'px';
    thumb.style.transform = `translateX(${on.offsetLeft - 3}px)`;
  };
  const setMode = (m, animate) => {
    mode = m;
    try { localStorage.setItem('proof-mode', m); } catch {}
    modeBtns.forEach(b => { const on = b.dataset.mode === m; b.setAttribute('aria-checked', on); b.tabIndex = on ? 0 : -1; });
    moveThumb();
    shelf.hidden = m !== 'shelf';
    binder.hidden = m !== 'grid';
    if (animate && !reduce) {
      if (m === 'shelf') { shelf.classList.remove('is-enter'); void shelf.offsetWidth; shelf.classList.add('is-enter'); }
      else applyFilter(true);
    }
  };
  modeBtns.forEach((b, i) => {
    b.addEventListener('click', () => setMode(b.dataset.mode, true));
    b.addEventListener('keydown', e => {
      if (['ArrowLeft', 'ArrowRight'].includes(e.key)) { e.preventDefault(); const n = modeBtns[1 - i]; setMode(n.dataset.mode, true); n.focus(); }
    });
  });
  setMode(mode, false);
  addEventListener('resize', moveThumb);
  document.fonts && document.fonts.ready.then(moveThumb);
  // first time the section is seen, books slide onto the shelf
  const pio = new IntersectionObserver(([e]) => {
    if (!e.isIntersecting) return;
    pio.disconnect();
    if (mode === 'shelf' && !reduce) { shelf.classList.add('is-enter'); }
    else applyFilter(true);
  }, { threshold: 0.25 });
  pio.observe($('#proof'));

  // viewer
  const viewer = $('#viewer');
  const vImg = $('#viewer-img');
  const stage = $('#viewer-stage');
  const zoomBtn = $('#viewer-zoom');
  const slides = DOCS.flatMap((d, di) => d.pages.map((p, pi) => ({ d, di, p, pi })));
  let cur = 0;
  let lastFocus = null;

  const preload = i => { const s = slides[(i + slides.length) % slides.length]; const im = new Image(); im.src = D + s.p + '.webp'; };
  const PAD = () => (innerWidth <= 640 ? 12 : 24);
  const fit = () => {
    if (!viewer.open) return;
    const s = slides[cur], r = s.d.r || (vImg.naturalWidth / vImg.naturalHeight) || 0.707;
    const pad = PAD();
    const chrome = $('.viewer__bar', viewer).offsetHeight + $('.viewer__foot', viewer).offsetHeight;
    const small = innerWidth <= 640;
    const maxW = (small ? innerWidth : Math.min(innerWidth - 48, 1280)) - pad * 2;
    const maxH = (small ? innerHeight : innerHeight * 0.92) - chrome - pad * 2;
    let h = Math.min(maxH, maxW / r), w = h * r;
    const zoomed = stage.classList.contains('is-zoomed');
    viewer.style.width = small ? '' : Math.max(w + pad * 2, 560) + 'px';
    stage.style.height = (small ? maxH : h) + pad * 2 + 'px';
    const zw = zoomed ? Math.min(w * 2.2, 2400) : w;
    vImg.style.width = zw + 'px';
    vImg.style.height = zw / r + 'px';
  };
  addEventListener('resize', fit);
  const setZoom = on => {
    stage.classList.toggle('is-zoomed', on);
    zoomBtn.classList.toggle('is-on', on);
    zoomBtn.setAttribute('aria-label', on ? '축소' : '확대');
    fit();
    if (!on) stage.scrollTo(0, 0);
  };
  const show = (i, dir = 0) => {
    cur = (i + slides.length) % slides.length;
    const s = slides[cur];
    const apply = () => {
      vImg.src = D + s.p + '.webp';
      vImg.alt = s.d.title + (s.d.pages.length > 1 ? ` ${s.pi + 1}쪽` : '') + ' (민감정보 마스킹)';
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
  let source = null;      // element the document came out of
  let pulled = null;      // spine currently pulled off the shelf
  const sourceFor = id => {
    if (mode === 'shelf' && !shelf.hidden) { const b = $(`.spine [data-doc="${id}"]`); if (b && b.offsetParent) return b; }
    const t = $(`.doc [data-doc="${id}"] .doc__sheet`);
    return t && t.offsetParent ? t : source;
  };
  const flip = (from, reverse) => {
    if (reduce || !from || !from.getBoundingClientRect) return Promise.resolve();
    const s = from.getBoundingClientRect(), v = viewer.getBoundingClientRect();
    if (!s.width || s.bottom < 0 || s.top > innerHeight) return Promise.resolve();
    const dx = s.left + s.width / 2 - (v.left + v.width / 2);
    const dy = s.top + s.height / 2 - (v.top + v.height / 2);
    const k = `translate(${dx}px, ${dy}px) scale(${s.width / v.width}, ${s.height / v.height})`;
    const frames = [{ transform: k, opacity: .35, borderRadius: '3px' }, { transform: 'none', opacity: 1, borderRadius: '10px' }];
    return viewer.animate(reverse ? frames.reverse() : frames, { duration: reverse ? 380 : 520, easing: 'cubic-bezier(.2,.7,.1,1)', fill: reverse ? 'forwards' : 'none' }).finished;
  };
  const open = async (id, from) => {
    const i = slides.findIndex(s => s.d.id === id);
    if (i < 0 || viewer.open) return;
    lastFocus = document.activeElement;
    source = from || null;
    const li = from && from.closest('.spine');
    if (li && !reduce) {               // pull the binder off the shelf first
      pulled = li;
      li.classList.add('is-pulled');
      await new Promise(r => setTimeout(r, 340));
    }
    viewer.classList.toggle('is-flip', !!source && !reduce);
    viewer.showModal();
    show(i);
    document.body.classList.add('is-locked');
    flip(source, false);
  };
  let closing = false;
  const close = async () => {
    if (!viewer.open || closing) return;
    closing = true;
    const to = sourceFor(slides[cur].d.id);
    if (pulled && to && to.closest('.spine') !== pulled) { pulled.classList.remove('is-pulled'); pulled = to.closest('.spine'); pulled && pulled.classList.add('is-pulled'); }
    await flip(to, true);
    viewer.close();
    viewer.getAnimations().forEach(a => a.cancel());
    closing = false;
  };
  viewer.addEventListener('cancel', e => { e.preventDefault(); close(); });
  viewer.addEventListener('close', () => {
    document.body.classList.remove('is-locked');
    if (pulled) { const p = pulled; pulled = null; requestAnimationFrame(() => p.classList.remove('is-pulled')); }
    lastFocus && lastFocus.focus && lastFocus.focus({ preventScroll: true });
  });
  document.addEventListener('click', e => {
    const t = e.target.closest('[data-doc]');
    if (!t) return;
    e.preventDefault();
    open(t.dataset.doc, t.closest('.spine') ? t : ($('.doc__sheet', t) || t));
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
