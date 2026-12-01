#!/usr/bin/env node
/* Generate js/bot-ip-data.js from data/bot-ips.json.
 * One generated snapshot is consumed by the browser, the Web Worker and Node.
 * Run: npm run gen-ip-data (also called automatically by npm run fetch-ips). */
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const snapshotPath = path.join(root, 'data', 'bot-ips.json');
const outPath = path.join(root, 'js', 'bot-ip-data.js');

const snapshot = JSON.parse(fs.readFileSync(snapshotPath, 'utf8'));
const sources = Array.isArray(snapshot.sources) ? snapshot.sources : [];

const banner = [
  '/* GENERATED FILE — do not edit by hand. Source: data/bot-ips.json ('
    + (snapshot.date || 'unknown date') + ').',
  ' * Regenerate: npm run gen-ip-data  (npm run fetch-ips does this automatically).',
  ' * Exposes BOT_IP_DATA to browser <script>, Web Worker importScripts and Node require(). */',
].join('\n') + '\n';

const body = [
  '(function (root, factory) {',
  '  var data = factory();',
  '  if (typeof module !== "undefined" && module.exports) module.exports = data;',
  '  if (typeof globalThis !== "undefined") globalThis.BOT_IP_DATA = data;',
  '  if (root && typeof root === "object") root.BOT_IP_DATA = data;',
  '})(typeof globalThis !== "undefined" ? globalThis : this, function () {',
  '  var data = ' + JSON.stringify(sources, null, 2) + ';',
  '  data.snapshotDate = ' + JSON.stringify(snapshot.date || null) + ';',
  '  return data;',
  '});',
].join('\n') + '\n';

fs.writeFileSync(outPath, banner + body);
console.log('wrote js/bot-ip-data.js (' + sources.length + ' sources, snapshot ' + (snapshot.date || '?') + ')');
