const { test } = require('node:test');
const assert = require('node:assert/strict');
const A = require('../js/analyzer.js');

/* Derive a legitimate IP from the live snapshot rather than hardcoding one —
 * vendor ranges rotate, and a pinned IP would make this test lie after a fetch. */
function legitGptIp(db) {
  const entry = db.find(x => x.bot === 'GPTBot');
  const cidr = entry.prefixes.find(p => /^\d+\.\d+\.\d+\.\d+\/\d+$/.test(p));
  return cidr.split('/')[0].replace(/\.0$/, '.1');
}
function gptRecords(ip) {
  const rs = [];
  for (let i = 0; i < 50; i++) {
    rs.push({ ip, user_agent: 'GPTBot/1.0 (+https://openai.com/gptbot)', uri: '/p' + i,
      status: 200, bytes: 8000, timestamp: '2026-09-01T10:00:00Z' });
  }
  return rs;
}

test('BOT_IP_DATA bridge: all three runtimes see the same 14-source snapshot', () => {
  const db = A.getBotIpDb();
  assert.ok(Array.isArray(db) && db.length === 14, 'db length ' + (db || []).length);
  const gpt = db.find(x => x.bot === 'GPTBot');
  assert.ok(gpt && gpt.prefixes.some(p => /^\d+\.\d+\.\d+\.\d+\/\d+$/.test(p)), 'GPTBot IPv4 CIDR present');
  assert.ok(globalThis.BOT_IP_DATA === db, 'browser/worker global bridge');
});

test('authoritative verification: published OpenAI range verifies GPTBot (0% UNVERIFIED)', () => {
  const out = A.analyze(gptRecords(legitGptIp(A.getBotIpDb())), {}, () => {});
  assert.equal(out.spoof.claimed, 50);
  assert.equal(out.spoof.verified, 50, 'verified=' + out.spoof.verified);
  assert.equal(out.spoof.unverified, 0);
  assert.equal(out.spoof.unverifiedPct, 0);
  assert.ok(out.summary.dbIpSources === 14, 'analysis stamped with IP DB source count');
});

test('spoof KPI still fires: residential UA claimed GPTBot is 100% UNVERIFIED', () => {
  const out = A.analyze(gptRecords('203.0.113.9'), {}, () => {});
  assert.equal(out.spoof.claimed, 50);
  assert.equal(out.spoof.unverified, 50);
  assert.equal(out.spoof.unverifiedPct, 100);
  assert.deepEqual(out.spoof.topIPs[0], ['203.0.113.9', 50]);
});

test('verifyBot() uses vendor IP JSON when supplied, labeled authoritative', () => {
  const db = A.getBotIpDb();
  const rec = A.norm(gptRecords(legitGptIp(db))[0]);
  const cls = A.classifyBot(rec.ua);
  const v = A.verifyBot(rec, cls, db);
  assert.equal(v.dns.s, 'verified');
  assert.match(v.dns.d, /VERIFIED via IP JSON/);
  const spoof = A.verifyBot(A.norm(gptRecords('203.0.113.9')[0]), cls, db);
  assert.notEqual(spoof.dns.s, 'verified');
});

test('Node require fallback works when the browser global is absent', () => {
  const saved = globalThis.BOT_IP_DATA;
  try {
    delete globalThis.BOT_IP_DATA;
    assert.equal(A.getBotIpDb().length, 14);
    const out = A.analyze(gptRecords(legitGptIp(A.getBotIpDb())), {}, () => {});
    assert.equal(out.spoof.unverifiedPct, 0, 'fallback still verifies');
  } finally { globalThis.BOT_IP_DATA = saved; }
});

test('freshness gate: 14d amber, >14d red with last-good pin', () => {
  const base = Date.parse(A.getSnapshotDate() + 'T00:00:00Z');
  assert.equal(A.getFreshnessStatus(base + 10 * 86400000).level, 'amber');
  const stale = A.getFreshnessStatus(base + 44 * 86400000);
  assert.equal(stale.level, 'red');
  assert.equal(stale.stale, true);
  assert.equal(stale.fallback.date, A.BOT_IP_JSON_DATE);
});
