'use strict';

(() => {
  const el = id => document.getElementById(id);
  const STORAGE_KEY = 'us-plan-showdown.state';
  const SVG_NS = 'http://www.w3.org/2000/svg';

  const dialog = document.querySelector('dialog');
  const urlLang = matchLanguage(new URLSearchParams(location.search).get('lang'));

  el('version').textContent = RELEASE + ' · Beta by TaiOne';
  const activeVerEl = el('activeVersion');
  if (activeVerEl) activeVerEl.textContent = RELEASE + ' · Beta';

  function translate() {
    const code = urlLang || detectLanguage(navigator.languages, navigator.language);
    const t = messages[code] || messages.en;
    document.documentElement.lang = code;
    document.documentElement.dir = code === 'ar' ? 'rtl' : 'ltr';
    for (const id of ['help', 'close']) {
      const node = el(id);
      if (node && t[id]) node.setAttribute('aria-label', t[id]);
    }
    for (const node of document.querySelectorAll('[data-text]')) {
      if (t[node.dataset.text]) node.textContent = t[node.dataset.text];
    }
    const fb = el('feedback');
    if (fb) {
      const ver = typeof RELEASE === 'string' ? RELEASE : '';
      const params = new URLSearchParams({ app: 'us-plan-showdown', v: ver, lang: code });
      fb.setAttribute('href', 'https://peterkuo.github.io/webApps/feedback/?' + params.toString());
    }
  }

  el('help').onclick = () => dialog.showModal();
  translate();

  // Global error recovery escape hatch.
  const errorBanner = el('errorBanner');
  function showRecoverableError() {
    if (errorBanner) errorBanner.hidden = false;
  }
  window.addEventListener('error', showRecoverableError);
  window.addEventListener('unhandledrejection', showRecoverableError);
  el('recoverBtn').onclick = () => {
    try { localStorage.removeItem(STORAGE_KEY); } catch {}
    state = defaultState('self');
    if (errorBanner) errorBanner.hidden = true;
    syncInputsFromState();
    render();
    showToast('Reset to default 2026 sample');
  };

  function loadInitialState() {
    const fromHash = decodeStateHash(location.hash);
    if (fromHash) return fromHash;
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) return sanitizeState(JSON.parse(raw));
    } catch {}
    return defaultState('self');
  }

  function saveState(s) {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(s)); } catch {}
    if (location.hash && location.protocol !== 'file:') {
      try { history.replaceState(null, '', location.pathname + location.search); } catch {}
    }
  }

  let state = loadInitialState();
  let undoState = null;
  let toastTimer = null;

  function hideToast() {
    const toast = el('toast');
    if (!toast) return;
    try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
    toast.hidden = true;
  }

  function showToast(msg, canUndo = false) {
    const toast = el('toast');
    const msgEl = el('toastMsg');
    const undoBtn = el('undoBtn');
    if (!toast || !msgEl || !undoBtn) return;
    msgEl.textContent = msg;
    undoBtn.hidden = !canUndo;
    toast.hidden = false;
    try { if (!toast.matches(':popover-open')) toast.showPopover(); } catch {}
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      hideToast();
      undoState = null;
    }, canUndo ? 4200 : 1800);
  }

  el('undoBtn').onclick = () => {
    if (!undoState) return;
    state = sanitizeState(undoState);
    undoState = null;
    hideToast();
    saveState(state);
    syncInputsFromState();
    render();
  };

  const fmtMoney = n => {
    const rounded = Math.round(n * 100) / 100;
    const abs = Math.abs(rounded).toLocaleString('en-US', { minimumFractionDigits: Number.isInteger(rounded) ? 0 : 2, maximumFractionDigits: 2 });
    return rounded < 0 ? '-$' + abs : '$' + abs;
  };
  const fmtShortMoney = n => {
    const rounded = Math.round(n);
    const abs = Math.abs(rounded);
    const prefix = rounded < 0 ? '-$' : '$';
    if (abs >= 1000) {
      const k = abs / 1000;
      return prefix + (Number.isInteger(k) ? k : k.toFixed(1)) + 'k';
    }
    return prefix + abs;
  };

  const inputBindings = [
    ['hdhpMonthly', ['hdhp', 'monthlyPremium']],
    ['hdhpDeductible', ['hdhp', 'deductible']],
    ['hdhpCoinsurance', ['hdhp', 'coinsurance']],
    ['hdhpOopMax', ['hdhp', 'oopMax']],
    ['hdhpEmployerHsa', ['hdhp', 'employerHsa']],
    ['hdhpYourHsa', ['hdhp', 'yourHsa']],
    ['hdhpTaxRate', ['hdhp', 'taxRate']],
    ['ppoMonthly', ['ppo', 'monthlyPremium']],
    ['ppoDeductible', ['ppo', 'deductible']],
    ['ppoCoinsurance', ['ppo', 'coinsurance']],
    ['ppoOopMax', ['ppo', 'oopMax']]
  ];

  function syncInputsFromState() {
    el('tierSelf').setAttribute('aria-pressed', String(state.tier === 'self'));
    el('tierFamily').setAttribute('aria-pressed', String(state.tier === 'family'));
    el('age55Toggle').setAttribute('aria-pressed', String(Boolean(state.age55Plus)));
    el('spendRange').value = String(state.spend);
    el('spendInput').value = String(state.spend);
    for (const [id, [group, key]] of inputBindings) {
      el(id).value = String(state[group][key]);
    }
  }

  function svgEl(tag, attrs = {}, text = '') {
    const node = document.createElementNS(SVG_NS, tag);
    for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
    if (text) node.textContent = text;
    return node;
  }

  function niceStep(span) {
    if (span <= 0) return 1000;
    const raw = span / 4;
    const mag = 10 ** Math.floor(Math.log10(raw));
    const norm = raw / mag;
    const step = norm <= 1.5 ? 1 : norm <= 3 ? 2 : norm <= 7 ? 5 : 10;
    return step * mag;
  }

  let chartGeom = { padL: 64, padR: 22, width: 680 };

  function renderChart(analysis, currentEval) {
    const svg = el('costChart');
    const W = svg.clientWidth < 500 ? 410 : 680, H = 300;
    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    const padL = 64, padR = 22, padT = 22, padB = 40;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;
    chartGeom = { padL, padR, width: W };

    const rawMin = Math.min(0, analysis.minCost);
    const rawMax = Math.max(2000, analysis.maxCost);
    const step = niceStep(rawMax - rawMin);
    const yMin = Math.floor(rawMin / step) * step;
    const yMax = Math.ceil(rawMax / step) * step || step * 4;

    const xOf = spend => padL + (spend / IRS_2026.maxSpend) * plotW;
    const yOf = cost => padT + ((yMax - cost) / (yMax - yMin)) * plotH;

    const nodes = [];

    // Gridlines Y
    for (let yVal = yMin; yVal <= yMax + 0.5; yVal += step) {
      const py = yOf(yVal);
      const isZero = Math.abs(yVal) < 0.5;
      nodes.push(svgEl('line', {
        x1: padL, y1: py, x2: W - padR, y2: py,
        stroke: isZero ? '#b7b9ad' : '#e8e6dc',
        'stroke-width': isZero ? 1.25 : 1
      }));
      nodes.push(svgEl('text', {
        x: padL - 8, y: py + 4,
        'text-anchor': 'end', fill: '#5a665d', 'font-size': 13
      }, fmtShortMoney(yVal)));
    }

    // Gridlines X ($0 to $50k)
    for (let xVal = 0; xVal <= IRS_2026.maxSpend; xVal += 10000) {
      const px = xOf(xVal);
      nodes.push(svgEl('line', {
        x1: px, y1: padT, x2: px, y2: H - padB,
        stroke: '#eceae0', 'stroke-width': 1
      }));
      nodes.push(svgEl('text', {
        x: px, y: H - padB + 18,
        'text-anchor': xVal === 0 ? 'start' : xVal === 50000 ? 'end' : 'middle',
        fill: '#5a665d', 'font-size': 13
      }, xVal === 0 ? '$0' : '$' + (xVal / 1000) + 'k'));
    }

    // Axis title X
    nodes.push(svgEl('text', {
      x: padL + plotW / 2, y: H - 4,
      'text-anchor': 'middle', fill: '#5a665d', 'font-size': 13
    }, 'Annual Gross Medical Bills'));

    // Curves
    const ppoPts = analysis.points.map(p => `${xOf(p.spend).toFixed(1)},${yOf(p.ppo).toFixed(1)}`).join(' ');
    const hdhpPts = analysis.points.map(p => `${xOf(p.spend).toFixed(1)},${yOf(p.hdhp).toFixed(1)}`).join(' ');

    nodes.push(svgEl('polyline', {
      points: ppoPts, fill: 'none', stroke: '#9a4f28',
      'stroke-width': 2.75, 'stroke-dasharray': '7 5', 'stroke-linecap': 'round', 'stroke-linejoin': 'round'
    }));
    nodes.push(svgEl('polyline', {
      points: hdhpPts, fill: 'none', stroke: '#345747',
      'stroke-width': 3, 'stroke-linecap': 'round', 'stroke-linejoin': 'round'
    }));

    // Break-even markers with collision avoidance for close dual crossovers
    let lastLabelX = -Infinity;
    let lastStaggered = false;
    for (const bx of analysis.breakEvens) {
      const bEval = evaluateAtSpend(state, bx);
      const px = xOf(bx);
      const py = yOf(bEval.hdhpNet);
      nodes.push(svgEl('line', {
        x1: px, y1: padT, x2: px, y2: H - padB,
        stroke: '#6b756d', 'stroke-width': 1.25, 'stroke-dasharray': '3 3'
      }));
      nodes.push(svgEl('circle', {
        cx: px, cy: py, r: 4.5, fill: '#fffef9', stroke: '#2c382f', 'stroke-width': 2
      }));
      const labelX = Math.min(W - padR - 63, Math.max(padL + 63, px));
      const tooClose = Math.abs(labelX - lastLabelX) < 123;
      const staggerDown = tooClose && !lastStaggered;
      const labelY = staggerDown ? padT + 14 : padT - 6;
      if (staggerDown) {
        nodes.push(svgEl('rect', {
          x: labelX - 62, y: labelY - 11, width: 124, height: 15, rx: 4,
          fill: '#fffef9', opacity: 0.92
        }));
      }
      nodes.push(svgEl('text', {
        x: labelX, y: labelY, 'text-anchor': 'middle',
        fill: '#2c382f', 'font-size': 13, 'font-weight': '600'
      }, 'Even ' + fmtMoney(bx)));
      lastLabelX = labelX;
      lastStaggered = staggerDown;
    }

    // Current spend scrubber hairline + dual points
    const sx = xOf(currentEval.spend);
    const syHdhp = yOf(currentEval.hdhpNet);
    const syPpo = yOf(currentEval.ppoNet);
    nodes.push(svgEl('line', {
      x1: sx, y1: padT, x2: sx, y2: H - padB,
      stroke: '#2c382f', 'stroke-width': 1.5, opacity: 0.45
    }));
    nodes.push(svgEl('circle', {
      cx: sx, cy: syPpo, r: 5.5, fill: '#9a4f28', stroke: '#fffef9', 'stroke-width': 2
    }));
    nodes.push(svgEl('circle', {
      cx: sx, cy: syHdhp, r: 6, fill: '#345747', stroke: '#fffef9', 'stroke-width': 2
    }));

    svg.replaceChildren(...nodes);
  }

  function renderWarnings(listId, items) {
    const ul = el(listId);
    ul.replaceChildren();
    for (const msg of items) {
      const li = document.createElement('li');
      li.textContent = msg;
      ul.append(li);
    }
    ul.hidden = items.length === 0;
  }

  function render() {
    el('lawReviewBanner').hidden = !needsLawReview();
    const cap = getHsaCap(state);
    el('irsCapBadge').textContent = '2026 IRS HSA limit: ' + fmtMoney(cap);
    el('hdhpEmployerHsa').max = String(cap);
    const invalid = document.querySelector('input[type="number"]:invalid');
    document.body.classList.toggle('incomplete', Boolean(invalid));
    el('shareBtn').disabled = Boolean(invalid);
    el('amountError').hidden = !invalid;
    if (invalid) {
      el('amountError').textContent = (invalid.id === 'hdhpEmployerHsa' ? 'Employer HSA contribution · ' : 'Check the highlighted field · ') + invalid.min + '–' + invalid.max;
      return;
    }
    const ev = evaluateAtSpend(state, state.spend);
    const analysis = analyzeCurves(state);
    const warns = getWarnings(state);

    el('irsCapBadge').textContent = `2026 IRS HSA limit: ${fmtMoney(ev.hsaCap)}`;
    el('hdhpAnnualOut').textContent = `${fmtMoney(ev.hdhpPremium)}/yr premium`;
    el('ppoAnnualOut').textContent = `${fmtMoney(ev.ppoPremium)}/yr premium`;
    el('hdhpTaxSaveOut').textContent = `Saves ${fmtMoney(ev.hsaTaxSavings)}/yr`;

    // Verdict text & break-even pill (cent precision)
    if (analysis.overallWinner === 'hdhp') {
      el('verdictText').textContent = 'HDHP + HSA wins across the entire $0–$50k range';
    } else if (analysis.overallWinner === 'ppo') {
      el('verdictText').textContent = 'PPO wins across the entire $0–$50k range';
    } else if (analysis.overallWinner === 'tie') {
      el('verdictText').textContent = 'Both plans cost the exact same across $0–$50k';
    } else {
      const parts = analysis.segments
        .map(seg => `${seg.winner === 'tie' ? 'Tie' : seg.winner === 'hdhp' ? 'HDHP+HSA' : 'PPO'} (${fmtMoney(seg.start)}–${fmtMoney(seg.end)})`);
      el('verdictText').textContent = 'Winner shifts: ' + parts.join(' → ');
    }

    if (analysis.breakEvens.length) {
      el('breakEvenPill').textContent = 'Break-even: ' + analysis.breakEvens.map(fmtMoney).join(' · ');
    } else {
      el('breakEvenPill').textContent = 'No crossover ($0–$50k)';
    }

    const spendLabel = `at ${fmtMoney(ev.spend)} medical`;
    el('kpiHdhp').textContent = fmtMoney(ev.hdhpNet);
    el('kpiHdhpSub').textContent = ev.hdhpNet < 0
      ? `net HSA credit (${spendLabel})`
      : spendLabel;
    el('kpiPpo').textContent = fmtMoney(ev.ppoNet);
    el('kpiPpoSub').textContent = spendLabel;

    let stickySummary;
    const savings = savingsAtCents(ev);
    if (savings === 0) {
      el('kpiDeltaLabel').textContent = 'Annual difference';
      el('kpiDelta').textContent = '$0';
      el('kpiDeltaSub').textContent = 'Tie to the cent at this spend';
      stickySummary = `At ${fmtMoney(ev.spend)} · Tie to the cent · Top ↑`;
    } else if (savings > 0) {
      el('kpiDeltaLabel').textContent = 'HDHP + HSA saves';
      el('kpiDelta').textContent = fmtMoney(savings);
      el('kpiDeltaSub').textContent = 'lower net cost vs PPO';
      stickySummary = `At ${fmtMoney(ev.spend)} · HDHP+HSA saves ${fmtMoney(savings)} · Top ↑`;
    } else {
      el('kpiDeltaLabel').textContent = 'PPO saves';
      el('kpiDelta').textContent = fmtMoney(-savings);
      el('kpiDeltaSub').textContent = 'lower net cost vs HDHP+HSA';
      stickySummary = `At ${fmtMoney(ev.spend)} · PPO saves ${fmtMoney(-savings)} · Top ↑`;
    }
    const stickyEl = el('stickyVerdict');
    if (stickyEl) stickyEl.textContent = stickySummary;

    // Breakdown table
    el('breakdownSpendLabel').textContent = fmtMoney(ev.spend);
    el('rowHdhpPrem').textContent = fmtMoney(ev.hdhpPremium);
    el('rowPpoPrem').textContent = fmtMoney(ev.ppoPremium);
    el('rowHdhpMed').textContent = fmtMoney(ev.hdhpMedical);
    el('rowPpoMed').textContent = fmtMoney(ev.ppoMedical);
    el('rowHdhpEmp').textContent = ev.hdhpEmployerHsa > 0 ? '-' + fmtMoney(ev.hdhpEmployerHsa) : '$0';
    el('rowHdhpTax').textContent = ev.hsaTaxSavings > 0 ? '-' + fmtMoney(ev.hsaTaxSavings) : '$0';
    el('rowHdhpNet').textContent = fmtMoney(ev.hdhpNet);
    el('rowPpoNet').textContent = fmtMoney(ev.ppoNet);

    // Chip pressed states
    for (const chip of document.querySelectorAll('.chips button')) {
      chip.setAttribute('aria-pressed', String(Number(chip.dataset.spend) === Math.round(state.spend)));
    }

    renderWarnings('hdhpWarnings', warns.hdhpWarnings);
    renderWarnings('ppoWarnings', warns.ppoWarnings);
    renderChart(analysis, ev);
  }

  function commitState(next) {
    state = sanitizeState(next);
    saveState(state);
    render();
  }

  // Bind numeric inputs (treat cleared field as 0 immediately to avoid stale KPI)
  for (const [id, [group, key]] of inputBindings) {
    el(id).addEventListener('input', e => {
      if (!e.target.validity.valid) return render();
      const val = e.target.value;
      if (val === '-') return;
      const num = val === '' ? 0 : Number(val);
      if (!Number.isFinite(num)) return;
      state[group][key] = num;
      state = sanitizeState(state);
      saveState(state);
      render();
    });
    el(id).addEventListener('blur', () => { if (el(id).validity.valid) { syncInputsFromState(); render(); } });
  }

  function setSpend(val, syncInput = true) {
    const num = Math.round(Math.min(IRS_2026.maxSpend, Math.max(0, Number(val) || 0)));
    state.spend = num;
    el('spendRange').value = String(num);
    if (syncInput) el('spendInput').value = String(num);
    saveState(state);
    render();
  }

  el('spendRange').addEventListener('input', e => setSpend(e.target.value));
  el('spendInput').addEventListener('input', e => {
    if (!e.target.validity.valid) return render();
    if (e.target.value === '') {
      setSpend(0, false);
      return;
    }
    setSpend(e.target.value, false);
  });
  el('spendInput').addEventListener('blur', () => {
    if (!el('spendInput').validity.valid) return;
    el('spendInput').value = String(state.spend);
  });

  for (const chip of document.querySelectorAll('.chips button')) {
    chip.onclick = () => setSpend(Number(chip.dataset.spend));
  }

  // Direct pointer scrubbing on the SVG chart
  const chart = el('costChart');
  let scrubbing = false;
  function scrubFromClientX(clientX) {
    const rect = chart.getBoundingClientRect();
    if (!rect.width) return;
    const svgX = ((clientX - rect.left) / rect.width) * chartGeom.width;
    const plotW = chartGeom.width - chartGeom.padL - chartGeom.padR;
    const ratio = Math.min(1, Math.max(0, (svgX - chartGeom.padL) / plotW));
    const snapped = Math.round((ratio * IRS_2026.maxSpend) / 250) * 250;
    setSpend(snapped);
  }
  chart.addEventListener('pointerdown', e => {
    scrubbing = true;
    try { chart.setPointerCapture(e.pointerId); } catch {}
    scrubFromClientX(e.clientX);
  });
  chart.addEventListener('pointermove', e => {
    if (scrubbing) scrubFromClientX(e.clientX);
  });
  chart.addEventListener('pointerup', () => { scrubbing = false; });
  chart.addEventListener('pointercancel', () => { scrubbing = false; });

  // Tier switcher updates tier & IRS cap (only loads new preset if every field still matches sample)
  function isUnmodifiedPreset(s, preset) {
    // Moving the spend cursor alone does not edit the plan parameters.
    for (const k of Object.keys(preset.hdhp)) {
      if (s.hdhp[k] !== preset.hdhp[k]) return false;
    }
    for (const k of Object.keys(preset.ppo)) {
      if (s.ppo[k] !== preset.ppo[k]) return false;
    }
    return true;
  }

  function switchTier(nextTier) {
    if (state.tier === nextTier) return;
    undoState = sanitizeState(state);
    const prevBase = PRESETS[state.tier];
    if (isUnmodifiedPreset(state, prevBase)) {
      const age55 = state.age55Plus;
      state = defaultState(nextTier);
      state.age55Plus = age55;
    } else {
      state.tier = nextTier;
    }
    showToast('Coverage updated', true);
    saveState(state);
    syncInputsFromState();
    render();
  }
  el('tierSelf').onclick = () => switchTier('self');
  el('tierFamily').onclick = () => switchTier('family');

  el('age55Toggle').onclick = () => {
    state.age55Plus = !state.age55Plus;
    syncInputsFromState();
    commitState(state);
  };

  el('fillMaxHsa').onclick = () => {
    const cap = getHsaCap(state);
    const remaining = Math.max(0, cap - state.hdhp.employerHsa);
    state.hdhp.yourHsa = remaining;
    syncInputsFromState();
    commitState(state);
    showToast(`Filled ${fmtMoney(remaining)} remaining 2026 HSA room`);
  };

  el('presetBtn').onclick = () => {
    undoState = sanitizeState(state);
    const age55 = state.age55Plus;
    state = defaultState(state.tier);
    state.age55Plus = age55;
    saveState(state);
    syncInputsFromState();
    render();
    showToast('Loaded 2026 sample plans', true);
  };

  const stickyBtn = el('stickyVerdict');
  const kpiGrid = document.querySelector('.kpi-grid');
  if (stickyBtn) {
    stickyBtn.onclick = () => window.scrollTo({ top: 0, behavior: 'smooth' });
    if (kpiGrid && 'IntersectionObserver' in window) {
      new IntersectionObserver(entries => {
        stickyBtn.hidden = entries[0].isIntersecting;
      }, { threshold: 0.1 }).observe(kpiGrid);
    }
  }

  el('shareBtn').onclick = async () => {
    const hash = encodeStateHash(state);
    const shareUrl = location.origin === 'null' || location.protocol === 'file:'
      ? 'https://peterkuo.github.io/us-plan-showdown/' + hash
      : location.origin + location.pathname + hash;
    if (location.protocol !== 'file:') {
      try { history.replaceState(null, '', hash); } catch {}
    }
    try {
      await navigator.clipboard.writeText(shareUrl);
      showToast('Shareable link copied');
    } catch {
      try {
        const tmp = document.createElement('textarea');
        tmp.value = shareUrl;
        tmp.setAttribute('readonly', '');
        tmp.style.position = 'fixed';
        tmp.style.opacity = '0';
        document.body.append(tmp);
        tmp.select();
        document.execCommand('copy');
        tmp.remove();
        showToast('Shareable link copied');
      } catch {
        showToast('Updated URL hash for sharing');
      }
    }
  };

  document.addEventListener('keydown', event => {
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === '?' && !dialog.open && !['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) {
      event.preventDefault();
      dialog.showModal();
    }
  });

  syncInputsFromState();
  render();
})();

;(() => {
  const b = typeof document !== 'undefined' && document.getElementById('helpShareApp');
  if (!b || b.dataset.boundShareApp) return;
  b.dataset.boundShareApp = '1';
  b.addEventListener('click', async () => {
    const u = (location.protocol === 'http:' || location.protocol === 'https:') ? (location.origin + location.pathname) : location.href;
    const title = document.title || '';
    try {
      if (navigator.share) { await navigator.share({ title, url: u }); return; }
    } catch (e) { if (e && e.name === 'AbortError') return; }
    try { await navigator.clipboard.writeText(u); } catch { window.prompt('URL', u); }
  });
})();
