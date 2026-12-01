const { test } = require('node:test');
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const CLI = path.join(__dirname, '..', 'tools', 'cli.js');
const FIXTURE = path.join(__dirname, '..', 'sample-data', 'sample-server-logs.json');

function run(args) {
  return execFileSync(process.execPath, [CLI, ...args], { encoding: 'utf8', cwd: path.join(__dirname, '..') });
}
function tmp(name, content) {
  const p = path.join(os.tmpdir(), 'botledger-test-' + name);
  if (content != null) fs.writeFileSync(p, content);
  return p;
}

test('CLI help names the product and all enterprise flags', () => {
  const out = run(['--help']);
  assert.match(out, /BOTLEDGER CLI/);
  for (const flag of ['--exact', '--preset', '--rate-card', '--logs-csv', '--sept-defaults', '--bq-streaming']) {
    assert.ok(out.includes(flag), flag);
  }
});

test('CLI exact mode: canonical totals + pricing + bootstrap CI stamped', () => {
  const outFile = tmp('exact.json');
  run(['--in', FIXTURE, '--exact', '--out', outFile]);
  const j = JSON.parse(fs.readFileSync(outFile, 'utf8'));
  assert.equal(j.v, 2);
  assert.equal(j.tool, 'BOTLEDGER');
  assert.equal(j.mode, 'exact');
  assert.equal(j.stride, 1);
  assert.equal(j.totalLines, j.kept);
  assert.ok(j.pricing.list.ci95.resamples === 1000);
  assert.ok(j.pricing.contracted === null);
});

test('CLI non-exact mode is stratified, not first-N', () => {
  const outFile = tmp('stride.json');
  run(['--in', FIXTURE, '--sample-cap', '5', '--out', outFile]);
  const j = JSON.parse(fs.readFileSync(outFile, 'utf8'));
  assert.equal(j.mode, 'systematic-sample');
  assert.equal(j.totalLines, 22);
  assert.equal(j.stride, 5);
  assert.equal(j.kept, 4);
  assert.match(j.note, /Systematic 1-in-5/);
});

test('CLI rate-card shows list vs contracted with no hardcoded rates', () => {
  const rateFile = tmp('rates.json', JSON.stringify({ cdnEgress: 0.03, request10K: 0 }));
  const outFile = tmp('rates-out.json');
  run(['--in', FIXTURE, '--exact', '--preset', 'Cloudflare', '--rate-card', rateFile, '--out', outFile]);
  const j = JSON.parse(fs.readFileSync(outFile, 'utf8'));
  assert.equal(j.pricing.list.preset, 'Cloudflare');
  assert.ok(j.pricing.contracted);
  assert.equal(j.pricing.contracted.rates.cdnEgress, 0.03);
  assert.ok(typeof j.pricing.contracted.savingsVsList === 'number');
});

test('CLI --sept-defaults emits real tiers + Bot Preference Sync (no undefined||undefined)', () => {
  const out = run(['--in', FIXTURE, '--exact', '--sept-defaults']);
  assert.match(out, /Bot Preference Sync/);
  assert.match(out, /Verified . allowed/i);
  assert.doesNotMatch(out, /undefined\|\|undefined/);
});

test('CLI logs.csv is streamed without the old 100k-row cap', () => {
  const csv = tmp('logs.csv');
  run(['--in', FIXTURE, '--exact', '--logs-csv', csv]);
  const lines = fs.readFileSync(csv, 'utf8').trim().split('\n');
  assert.equal(lines.length, 23, 'header + 22 rows');
  assert.equal(lines[0], 'ip,tstamp,method,uri,status,ua,bytes,rt,referer,tls,cache,bot,tier');
});
