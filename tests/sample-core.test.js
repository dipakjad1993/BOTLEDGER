const { test } = require('node:test');
const assert = require('node:assert/strict');
const core = require('../tools/sample-core.js');

test('sample-core exposes the same seeded RNG as the browser engine', () => {
  const a = core.mulberry32(42), b = core.mulberry32(42);
  for (let i = 0; i < 5; i++) assert.equal(a(), b());
});

test('sample-core --engine path streams valid NDJSON with enterprise categories', async () => {
  const chunks = [];
  await new Promise((resolve, reject) => core.engineLines(200, 7, c => chunks.push(c), resolve, reject));
  const lines = chunks.join('').split('\n').filter(Boolean);
  assert.ok(lines.length > 100, 'lines=' + lines.length);
  for (const ln of lines.slice(0, 20)) assert.ok(JSON.parse(ln).UserAgent);
  const uas = lines.map(l => JSON.parse(l).UserAgent).join('\n');
  assert.match(uas, /GPTBot|CCBot|Bytespider|Googlebot/);
});
