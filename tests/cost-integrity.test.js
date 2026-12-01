const { test } = require('node:test');
const assert = require('node:assert/strict');
const A = require('../js/analyzer.js');

const GiB = 1024 * 1024 * 1024;

test('cache-aware egress: hit bytes cost cacheFactor, miss bytes cost full rate', () => {
  const bd = { B: { tier: 'human', count: 100, totalBytes: GiB, s2xx: 100, cacheHit: 90, cacheMiss: 10 } };
  const c = A.calcCosts(bd, { cdnEgress: 0.09, request10K: 0, cacheFactor: 0.15 });
  assert.ok(Math.abs(c.byBot.B.eg - 0.09) < 1e-9, 'gross unchanged');
  assert.ok(Math.abs(c.byBot.B.egAdj - 0.09 * 0.235) < 1e-9, '10% miss + 90% hit @ 0.15 = 0.235');
  assert.ok(Math.abs(c.total.cacheSaved - (0.09 - 0.09 * 0.235)) < 1e-9);
  assert.equal(c.byBot.B.cacheHitRate, 0.9);
  const off = A.calcCosts(bd, { cdnEgress: 0.09, request10K: 0 });
  assert.equal(off.total.adjusted, off.total.all, 'default factor 1.0 = conservative, backwards compatible');
});

test('bootstrap CI brackets the point estimate and is seeded/deterministic', () => {
  const bd = {
    Flat: { tier: 'human', count: 100, totalBytes: GiB, s2xx: 100, byteSamples: Array(64).fill(GiB / 100) },
    Tail: { tier: 'ai_training', count: 20, totalBytes: GiB, s2xx: 20, byteSamples: Array(63).fill(1000).concat(GiB) },
  };
  const c = A.calcCosts(bd, { cdnEgress: 0.09, request10K: 0.0075 });
  const b = c.ci.bootstrap;
  assert.ok(b.lo <= b.median && b.median <= b.hi, 'ordered quantiles');
  assert.ok(b.hi > b.lo, 'heavy-tailed bot widens the interval');
  assert.ok(c.total.all >= b.lo * 0.5 && c.total.all <= b.hi * 2, 'point estimate in the right neighbourhood');
  const again = A.bootstrapCostCI(bd, { cdnEgress: 0.09, request10K: 0.0075 }, c);
  assert.deepEqual(again, b, 'seeded bootstrap reproducible');
});

test('bytesUnique estimates deduplicated egress from unique-URL ratio', () => {
  const bd = { B: { tier: 'human', count: 100, totalBytes: 1000, uniqueUrlCount: 25, s2xx: 100 } };
  const c = A.calcCosts(bd, {});
  assert.equal(c.byBot.B.bytesUnique, 250);
  assert.equal(c.total.bytesUnique, 250);
});

test('analyze() keeps small byte reservoirs but drops the raw-record array', () => {
  const rs = [];
  for (let i = 0; i < 200; i++) rs.push({ ip: '10.0.0.1', user_agent: i % 2 ? 'GPTBot/1.0' : 'Mozilla/5.0 Chrome/126', uri: '/p' + (i % 40), status: 200, bytes: 1000 + i, timestamp: '2026-09-01T10:00:00Z', CacheStatus: 'HIT' });
  const out = A.analyze(rs, {}, () => {});
  assert.equal(Object.prototype.hasOwnProperty.call(out, '_records'), false, '_records no longer retained');
  const names = Object.keys(out.botData);
  assert.ok(names.every(n => out.botData[n].byteSamples.length <= 64));
  assert.ok(out.costs.ci.bootstrap.resamples === 1000);
});
