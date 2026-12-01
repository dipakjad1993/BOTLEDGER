const { test } = require('node:test');
const assert = require('node:assert/strict');
const A = require('../js/analyzer.js');

test('Content Signals Policy (2025-09-24) is emitted in robots.txt and the bundle', () => {
  const sig = A.genContentSignals({ search: 'yes', aiInput: 'no', aiTrain: 'no' });
  assert.match(sig, /Content-Signal: search=yes, ai-input=no, ai-train=no/);
  assert.match(A.genRobotsTxt(), /Content-Signal: search=yes/);
  const b = A.genPolicyBundle({ botData: {}, tp: { topURLs: [] } }, {});
  assert.match(b.robots, /Content-Signal:/);
  assert.equal(A.CONTENT_SIGNALS_POLICY.version, '2025-09-24');
});

test('Accountable designation + Bot Preference Sync, and Verified ≠ allowed', () => {
  const bd = { GPTBot: { tier: 'ai_training', count: 12 }, 'OAI-SearchBot': { tier: 'ai_search_index', count: 7 } };
  const p = A.genBotPreferenceSync(bd);
  assert.deepEqual(p.accountable, ['Apple', 'Google', 'Microsoft']);
  assert.equal(p.verifiedNotAllowed, true);
  assert.match(p.text, /Bot Preference Sync/);
  assert.match(p.text, /Verified .* allowed/);
  assert.equal(p.counts.training, 12);
  const s = A.genSept2026Defaults(bd);
  assert.equal(s.verifiedNotAllowed, true);
  assert.match(s.waf, /Bot Preference Sync/);
  assert.equal(s.preferenceSync.version, '2026.09.15');
});

test('Pay Per Crawl output is honestly labeled: one price per zone, scenario paths hypothetical', () => {
  const v = A.genPayPerCrawlV2({});
  assert.match(v.nginx, /ONE price per zone/);
  assert.match(v.nginx, /always free/);
  assert.match(v.nginx, /HYPOTHETICAL/);
  assert.match(v.disclaimer, /NOT a Cloudflare product guarantee/);
  assert.equal(v.zonePrice.model, 'one-price-per-zone');
  assert.ok(v.zonePrice.freePaths.includes('/crawlers.json'));
  const r = A.calcPayPerCrawlRecovery({ GPTBot: { tier: 'ai_training', count: 100 } }, 0.02);
  assert.match(r.disclaimer, /one price per zone/i);
});

test('Web Bot Auth is labeled as header-observed, not verified; llms.txt evidence printed', () => {
  const w = A.detectWebBotAuth({ cf_web_bot_auth: 'signed-abc' });
  assert.equal(w.present, true);
  assert.match(w.note, /NOT cryptographically verified/i);
  assert.match(A.WBA_DISCLAIMER, /Verified no longer means allowed/);
  assert.match(A.genLlmsTxt(null), /97% of llms\.txt files never read/);
  assert.match(A.LLMS_EVIDENCE, /p=0\.85/);
});

test('consistency checker catches Content-Signal vs edge conflict', () => {
  const issues = A.checkPolicyConsistency({ contentSignals: { aiTrain: 'yes' }, cfBlocksTraining: true });
  assert.ok(issues.some(x => /CONFLICT: Content-Signal ai-train=yes/.test(x)));
});
