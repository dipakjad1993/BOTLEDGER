#!/usr/bin/env node
/* CI freshness gate: fail the build when the pinned vendor snapshot is >14d old.
 * The shipped fallback keeps the UI honest, but CI must not ship a stale DB green. */
const path = require('path');
const A = require(path.join(__dirname, '..', 'js', 'analyzer.js'));

const status = A.getFreshnessStatus();
const snapshot = require(path.join(__dirname, '..', 'data', 'bot-ips.json'));
const synced = require(path.join(__dirname, '..', 'js', 'bot-ip-data.js'));

if (!Array.isArray(synced) || synced.length !== (snapshot.sources || []).length) {
  console.error('FAIL: js/bot-ip-data.js is out of sync with data/bot-ips.json. Run npm run gen-ip-data.');
  process.exit(1);
}
console.log('Bot DB snapshot ' + snapshot.date + ' — ' + status.label);
if (status.stale) {
  console.error('FAIL: vendor IP snapshot is ' + status.age + ' days old (>14d). Run npm run fetch-ips.');
  process.exit(1);
}
console.log('freshness gate OK');
