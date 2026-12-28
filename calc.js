'use strict';

// 2026 IRS Revenue Procedure 2025-19 statutory HSA & HDHP limits.
const LAW_META = Object.freeze({
  region: 'US',
  taxYear: 2026,
  effectiveFrom: '2026-01-01',
  reviewDue: '2026-12-31',
  authority: 'IRS Rev. Proc. 2025-19',
  officialUrl: 'https://www.irs.gov/pub/irs-drop/rp-25-19.pdf'
});

function needsLawReview(now = new Date()) {
  return now.toISOString().slice(0, 10) > LAW_META.reviewDue;
}

const IRS_2026 = Object.freeze({
  self: Object.freeze({ hsaLimit: 4400, hdhpMinDeductible: 1700, hdhpMaxOop: 8500 }),
  family: Object.freeze({ hsaLimit: 8750, hdhpMinDeductible: 3400, hdhpMaxOop: 17000 }),
  catchUp55: 1000,
  maxSpend: 50000
});

const PRESETS = Object.freeze({
  self: Object.freeze({
    tier: 'self',
    age55Plus: false,
    spend: 4500,
    hdhp: Object.freeze({
      monthlyPremium: 120,
      deductible: 3300,
      coinsurance: 20,
      oopMax: 6500,
      employerHsa: 500,
      yourHsa: 2000,
      taxRate: 29.65
    }),
    ppo: Object.freeze({
      monthlyPremium: 210,
      deductible: 500,
      coinsurance: 20,
      oopMax: 3000
    })
  }),
  family: Object.freeze({
    tier: 'family',
    age55Plus: false,
    spend: 8500,
    hdhp: Object.freeze({
      monthlyPremium: 320,
      deductible: 6600,
      coinsurance: 20,
      oopMax: 13000,
      employerHsa: 1000,
      yourHsa: 4500,
      taxRate: 29.65
    }),
    ppo: Object.freeze({
      monthlyPremium: 460,
      deductible: 1200,
      coinsurance: 20,
      oopMax: 6000
    })
  })
});

function defaultState(tier = 'self') {
  const preset = PRESETS[tier === 'family' ? 'family' : 'self'];
  return {
    schemaVersion: 1,
    tier: preset.tier,
    age55Plus: preset.age55Plus,
    spend: preset.spend,
    hdhp: { ...preset.hdhp },
    ppo: { ...preset.ppo }
  };
}

function clampNum(value, min, max, fallback) {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

function sanitizeState(raw) {
  const tier = raw && raw.tier === 'family' ? 'family' : 'self';
  const base = defaultState(tier);
  if (!raw || typeof raw !== 'object') return base;
  const h = raw.hdhp && typeof raw.hdhp === 'object' ? raw.hdhp : {};
  const p = raw.ppo && typeof raw.ppo === 'object' ? raw.ppo : {};
  return {
    schemaVersion: 1,
    tier,
    age55Plus: Boolean(raw.age55Plus),
    spend: Math.round(clampNum(raw.spend, 0, IRS_2026.maxSpend, base.spend)),
    hdhp: {
      monthlyPremium: clampNum(h.monthlyPremium, 0, 15000, base.hdhp.monthlyPremium),
      deductible: clampNum(h.deductible, 0, 50000, base.hdhp.deductible),
      coinsurance: clampNum(h.coinsurance, 0, 100, base.hdhp.coinsurance),
      oopMax: clampNum(h.oopMax, 0, 50000, base.hdhp.oopMax),
      employerHsa: clampNum(h.employerHsa, 0, 25000, base.hdhp.employerHsa),
      yourHsa: clampNum(h.yourHsa, 0, 25000, base.hdhp.yourHsa),
      taxRate: clampNum(h.taxRate, 0, 60, base.hdhp.taxRate)
    },
    ppo: {
      monthlyPremium: clampNum(p.monthlyPremium, 0, 15000, base.ppo.monthlyPremium),
      deductible: clampNum(p.deductible, 0, 50000, base.ppo.deductible),
      coinsurance: clampNum(p.coinsurance, 0, 100, base.ppo.coinsurance),
      oopMax: clampNum(p.oopMax, 0, 50000, base.ppo.oopMax)
    }
  };
}

function savingsAtCents(ev) {
  return (Math.round(ev.ppoNet * 100) - Math.round(ev.hdhpNet * 100)) / 100;
}

function getHsaCap(state) {
  const limits = IRS_2026[state.tier === 'family' ? 'family' : 'self'];
  return limits.hsaLimit + (state.age55Plus ? IRS_2026.catchUp55 : 0);
}

function planMedicalOop(plan, spend) {
  const m = Math.max(0, Number(spend) || 0);
  const d = Math.max(0, plan.deductible);
  const o = Math.max(d, plan.oopMax);
  const c = Math.min(1, Math.max(0, plan.coinsurance / 100));
  if (m <= d) return m;
  return Math.min(o, d + c * (m - d));
}

function capSpendPoint(plan) {
  const d = Math.max(0, plan.deductible);
  const o = Math.max(d, plan.oopMax);
  const c = Math.min(1, Math.max(0, plan.coinsurance / 100));
  if (c <= 0 || o <= d) return null;
  const point = d + (o - d) / c;
  return point > 0 && point < IRS_2026.maxSpend ? point : null;
}

function evaluateAtSpend(state, spend) {
  const s = sanitizeState(state);
  const m = clampNum(spend, 0, IRS_2026.maxSpend, s.spend);
  const hsaCap = getHsaCap(s);
  const totalHsa = s.hdhp.employerHsa + s.hdhp.yourHsa;
  const excessHsa = Math.max(0, totalHsa - hsaCap);
  const eligibleYourHsa = Math.min(s.hdhp.yourHsa, Math.max(0, hsaCap - s.hdhp.employerHsa));
  const hsaTaxSavings = eligibleYourHsa * (s.hdhp.taxRate / 100);

  const hdhpPremium = s.hdhp.monthlyPremium * 12;
  const hdhpMedical = planMedicalOop(s.hdhp, m);
  const employerCredit = Math.min(hsaCap, s.hdhp.employerHsa);
  const hdhpNet = hdhpPremium + hdhpMedical - employerCredit - hsaTaxSavings;

  const ppoPremium = s.ppo.monthlyPremium * 12;
  const ppoMedical = planMedicalOop(s.ppo, m);
  const ppoNet = ppoPremium + ppoMedical;

  return {
    spend: m,
    hsaCap,
    totalHsa,
    excessHsa,
    eligibleYourHsa,
    hsaTaxSavings,
    hdhpPremium,
    hdhpMedical,
    hdhpEmployerHsa: employerCredit,
    hdhpNet,
    ppoPremium,
    ppoMedical,
    ppoNet,
    delta: ppoNet - hdhpNet // Positive means HDHP+HSA saves money over PPO.
  };
}

function analyzeCurves(state) {
  const s = sanitizeState(state);
  const rawPts = [0, IRS_2026.maxSpend, s.hdhp.deductible, s.ppo.deductible, capSpendPoint(s.hdhp), capSpendPoint(s.ppo)]
    .filter(v => v !== null && Number.isFinite(v) && v >= 0 && v <= IRS_2026.maxSpend);
  rawPts.sort((a, b) => a - b);

  const xs = [];
  for (const x of rawPts) {
    if (!xs.length || Math.abs(x - xs[xs.length - 1]) > 1e-4) xs.push(x);
  }

  const points = xs.map(x => {
    const r = evaluateAtSpend(s, x);
    return { spend: x, hdhp: r.hdhpNet, ppo: r.ppoNet, diff: r.hdhpNet - r.ppoNet };
  });

  // Insert all interior zeros before classifying a segment. Without this
  // split, the midpoint winner could be wrong on the far side of a crossover.
  const breakEvens = [];
  const knots = [];
  const epsilon = 1e-7;
  for (let i = 0; i < points.length; i++) {
    const a = points[i];
    const b = points[i + 1];
    knots.push(a);
    if (!b) break;
    if (Math.abs(a.diff) <= epsilon && i > 0 && points[i - 1].diff * b.diff < 0) {
      breakEvens.push(a.spend);
    }
    if (Math.abs(a.diff) <= epsilon || Math.abs(b.diff) <= epsilon || a.diff * b.diff >= 0) continue;
    const spend = a.spend + (b.spend - a.spend) * a.diff / (a.diff - b.diff);
    const ev = evaluateAtSpend(s, spend);
    knots.push({ spend, hdhp: ev.hdhpNet, ppo: ev.ppoNet, diff: 0 });
    breakEvens.push(spend);
  }
  const segments = [];
  for (let i = 1; i < knots.length; i++) {
    const start = knots[i - 1].spend;
    const end = knots[i].spend;
    const delta = evaluateAtSpend(s, (start + end) / 2).delta;
    const winner = Math.abs(delta) <= epsilon ? 'tie' : delta > 0 ? 'hdhp' : 'ppo';
    const prev = segments[segments.length - 1];
    if (prev?.winner === winner) prev.end = end;
    else segments.push({ start, end, winner });
  }

  const minCost = Math.min(...points.map(p => Math.min(p.hdhp, p.ppo)));
  const maxCost = Math.max(...points.map(p => Math.max(p.hdhp, p.ppo)));
  const activeSegments = segments.filter(seg => seg.winner !== 'tie');
  let overallWinner = 'tie';
  if (segments.length === 1) overallWinner = segments[0].winner;
  else if (activeSegments.length) overallWinner = 'mixed';

  return {
    points: knots,
    breakEvens,
    segments,
    overallWinner,
    minCost,
    maxCost
  };
}

function getWarnings(state) {
  const s = sanitizeState(state);
  const limits = IRS_2026[s.tier === 'family' ? 'family' : 'self'];
  const cap = getHsaCap(s);
  const hdhpWarnings = [];
  const ppoWarnings = [];

  if (s.hdhp.deductible < limits.hdhpMinDeductible) {
    hdhpWarnings.push(`Deductible is below 2026 IRS HSA-eligible HDHP minimum ($${limits.hdhpMinDeductible.toLocaleString('en-US')}).`);
  }
  if (s.hdhp.oopMax > limits.hdhpMaxOop) {
    hdhpWarnings.push(`OOP max exceeds 2026 IRS HDHP cap ($${limits.hdhpMaxOop.toLocaleString('en-US')}).`);
  }
  if (s.hdhp.oopMax < s.hdhp.deductible) {
    hdhpWarnings.push('OOP max is below deductible; calculation clamps effective OOP max to deductible.');
  }
  const totalHsa = s.hdhp.employerHsa + s.hdhp.yourHsa;
  if (totalHsa > cap) {
    hdhpWarnings.push(`Combined HSA ($${Math.round(totalHsa).toLocaleString('en-US')}) exceeds 2026 IRS cap ($${cap.toLocaleString('en-US')}); employer credit and tax savings limited to eligible amounts.`);
  }
  if (s.ppo.oopMax < s.ppo.deductible) {
    ppoWarnings.push('OOP max is below deductible; calculation clamps effective OOP max to deductible.');
  }
  return { hdhpWarnings, ppoWarnings };
}

function encodeStateHash(state) {
  const s = sanitizeState(state);
  const params = new URLSearchParams({
    tier: s.tier,
    m: String(s.spend),
    hp: String(s.hdhp.monthlyPremium),
    hd: String(s.hdhp.deductible),
    hc: String(s.hdhp.coinsurance),
    ho: String(s.hdhp.oopMax),
    he: String(s.hdhp.employerHsa),
    hy: String(s.hdhp.yourHsa),
    ht: String(s.hdhp.taxRate),
    pp: String(s.ppo.monthlyPremium),
    pd: String(s.ppo.deductible),
    pc: String(s.ppo.coinsurance),
    po: String(s.ppo.oopMax),
    c55: s.age55Plus ? '1' : '0'
  });
  return '#' + params.toString();
}

function decodeStateHash(hashStr) {
  if (!hashStr || typeof hashStr !== 'string') return null;
  const clean = hashStr.startsWith('#') ? hashStr.slice(1) : hashStr;
  if (!clean) return null;
  const params = new URLSearchParams(clean);
  if (!params.has('hp') && !params.has('pp') && !params.has('tier')) return null;
  const tier = params.get('tier') === 'family' ? 'family' : 'self';
  const base = defaultState(tier);
  return sanitizeState({
    tier,
    age55Plus: params.get('c55') === '1',
    spend: params.has('m') ? params.get('m') : base.spend,
    hdhp: {
      monthlyPremium: params.has('hp') ? params.get('hp') : base.hdhp.monthlyPremium,
      deductible: params.has('hd') ? params.get('hd') : base.hdhp.deductible,
      coinsurance: params.has('hc') ? params.get('hc') : base.hdhp.coinsurance,
      oopMax: params.has('ho') ? params.get('ho') : base.hdhp.oopMax,
      employerHsa: params.has('he') ? params.get('he') : base.hdhp.employerHsa,
      yourHsa: params.has('hy') ? params.get('hy') : base.hdhp.yourHsa,
      taxRate: params.has('ht') ? params.get('ht') : base.hdhp.taxRate
    },
    ppo: {
      monthlyPremium: params.has('pp') ? params.get('pp') : base.ppo.monthlyPremium,
      deductible: params.has('pd') ? params.get('pd') : base.ppo.deductible,
      coinsurance: params.has('pc') ? params.get('pc') : base.ppo.coinsurance,
      oopMax: params.has('po') ? params.get('po') : base.ppo.oopMax
    }
  });
}

if (typeof module !== 'undefined') {
  module.exports = {
    LAW_META,
    needsLawReview,
    IRS_2026,
    PRESETS,
    defaultState,
    sanitizeState,
    savingsAtCents,
    getHsaCap,
    planMedicalOop,
    evaluateAtSpend,
    analyzeCurves,
    getWarnings,
    encodeStateHash,
    decodeStateHash
  };
}
