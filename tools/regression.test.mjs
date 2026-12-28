import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const calc = createRequire(import.meta.url)('../calc.js');

test('crossover knots and current costs agree on both sides', () => {
  for (const [tier, cross] of [['family',6217.8125],['self',3216.25]]) {
    const s = calc.defaultState(tier);
    const a = calc.analyzeCurves(s);
    assert.ok(Math.abs(a.breakEvens[0] - cross) < 1e-6);
    assert.ok(a.points.some(p => Math.abs(p.spend-cross)<1e-6 && p.diff === 0));
    assert.ok(Math.abs(calc.evaluateAtSpend(s,cross).delta)<1e-6);
    for (const spend of [cross-0.01,cross+0.01, Math.floor(cross), Math.ceil(cross),6217,6218,6219,6400]) {
      const ev=calc.evaluateAtSpend(s,spend);
      const segment=a.segments.find(x=>x.start<=spend && x.end>spend);
      assert.equal(segment.winner, ev.delta>0?'hdhp':'ppo');
    }
  }
  const family=calc.evaluateAtSpend(calc.defaultState('family'),6400);
  assert.equal(Math.round(family.hdhpNet),7906);
  assert.equal(Math.round(family.ppoNet),7760);
});

test('2026 review window', () => {
  assert.equal(calc.needsLawReview(new Date('2026-12-31')),false);
  assert.equal(calc.needsLawReview(new Date('2027-01-01')),true);
});

test('cap employer credit and compare rounded plan totals', () => {
  const s = calc.defaultState('self');
  s.hdhp.employerHsa = 25000;
  assert.equal(calc.evaluateAtSpend(s, 0).hdhpEmployerHsa, 4400);
  s.hdhp.employerHsa = 500;
  s.hdhp.yourHsa = 143;
  const ev = calc.evaluateAtSpend(s, 2528);
  assert.equal(calc.savingsAtCents(ev), 0);
  assert.equal(calc.savingsAtCents({hdhpNet: 3.004, ppoNet: 3.006}), 0.01);
});
