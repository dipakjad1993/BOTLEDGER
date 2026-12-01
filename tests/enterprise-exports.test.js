const { test } = require('node:test');
const assert = require('node:assert/strict');
const A = require('../js/analyzer.js');

function store() {
  const m = new Map();
  globalThis.localStorage = {
    getItem: k => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => m.set(k, String(v)),
    removeItem: k => m.delete(k),
  };
  return m;
}

const csv = [
  'source,landingPage,sessions,conversions,market',
  'chatgpt,/pricing,120,6,US',
  'google,/blog/seo-guide-2026,900,9,DE',
  'Perplexity,"/products/widget-pro?color=blue",40,2,DE',
].join('\n');
const analysis = {
  _urlSet: ['/pricing', '/blog/seo-guide-2026'],
  botData: {
    GPTBot: { tier: 'ai_training', count: 100, totalBytes: 1000, topUAList: [['GPTBot/1.0', 100]] },
    'OAI-SearchBot': { tier: 'ai_search_index', count: 30, totalBytes: 500, topUAList: [['OAI-SearchBot/1.0', 30]] },
  },
  costs: { total: { all: 12.5 }, savings: { botBlocking: 3.25 }, byBot: { GPTBot: { total: 3.25 } } },
  summary: { totalRecords: 130, totalBytes: 1500 },
  preset: 'AWS CloudFront',
};

test('referral CSV parses quoted fields and aliases', () => {
  const p = A.parseReferralCsv(csv);
  assert.equal(p.rows.length, 3);
  assert.equal(p.rows[0].market, 'US');
  assert.equal(p.rows[1].page, '/blog/seo-guide-2026');
  assert.equal(p.rows[2].page, '/products/widget-pro?color=blue');
});

test('referral funnel joins crawled → referred → converted with market split', () => {
  const f = A.joinReferralFunnel(analysis, csv);
  assert.equal(f.crawledUrls, 2);
  assert.equal(f.aiReferredPaths, 2, 'chatgpt + perplexity paths (google excluded)');
  assert.equal(f.crawledNotReferred, 1);
  assert.equal(f.referredNotCrawled, 1);
  assert.equal(f.conversionTotal, 8);
  assert.equal(f.markets.US, 120);
  assert.equal(f.markets.DE, 40);
  assert.match(f.disclaimer, /Citation is not inferred/);
  assert.equal(f.benchmarks.aiToOrganic.median, 2.27);
  assert.equal(f.benchmarks.localDomainCitationPct.DE, 51.11);
});

test('projects and audit are opt-in and store metadata only', () => {
  store();
  const denied = A.saveProject('secret-client', analysis, { robots: 'x' });
  assert.equal(denied.saved, false);
  assert.match(denied.reason, /opt-in/);
  assert.equal(A.setPersistenceOptIn(true), true);
  const ok = A.saveProject('client-a', analysis, { robots: 'x' });
  assert.equal(ok.saved, true);
  assert.equal(A.listProjects().length, 1);
  assert.equal(A.getProject(ok.project.id).name, 'client-a');
  assert.ok(A.loadAudit().some(x => x.action === 'project-save'));
  A.deleteProject(ok.project.id);
  assert.equal(A.listProjects().length, 0);
  A.setPersistenceOptIn(false);
});

test('policy-as-code and FinOps exports are generated from analysis', () => {
  const rego = A.genRegoPolicy(analysis);
  assert.match(rego, /package botledger\.policy/);
  assert.match(rego, /"block"/);
  assert.match(rego, /Verified is not blanket permission/);
  const tf = A.genTerraformPolicy(analysis);
  assert.match(tf, /cloudflare_waf_rule/);
  assert.match(tf, /Preview first/i);
  const hec = A.genSplunkHec(analysis);
  assert.ok(hec.split('\n').length === 2);
  assert.match(hec, /botledger:summary/);
  const show = A.genShowbackCsv(analysis);
  assert.match(show, /"host","requests"/);
});

test('experiment runner produces before/after with bot and dynamics deltas', () => {
  const previous = JSON.parse(JSON.stringify(analysis));
  previous.botData.GPTBot.count = 10;
  previous.summary.totalRecords = 40;
  previous.costs.total.all = 5;
  const md = A.genExperimentRunner(analysis, previous);
  assert.match(md, /\| Total cost \| \$5\.00 \| \$12\.50 \| \$7\.50 \|/);
  assert.match(md, /GPTBot: 10 → 100/);
  assert.match(md, /Decision:/);
});

test('norm() and analyze() carry host for showback allocation', () => {
  const rs = [{ ip: '10.0.0.1', host: 'shop.example.com', user_agent: 'GPTBot/1.0', uri: '/p', status: 200, bytes: 500, timestamp: '2026-09-01T10:00:00Z' }];
  const out = A.analyze(rs, {}, () => {});
  assert.equal(A.norm(rs[0]).host, 'shop.example.com');
  assert.ok(out.hostData['shop.example.com']);
  assert.equal(out.hostData['shop.example.com'].byTier.ai_training, 1);
  assert.match(A.genShowbackCsv(out), /shop\.example\.com/);
});
