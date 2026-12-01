#!/usr/bin/env node
/* Enterprise CLI — exact mode for 500MB-50GB logs + Parquet/BQ bridge.
 * Browser = <500MB Fast Triage (sampled, capped 300k). CLI = 500MB-50GB exact,
 * streaming aggregation (constant memory). BigQuery = 50GB+.
 *
 * Usage:
 *   node tools/cli.js --in access.log --exact --out summary.json
 *   node tools/cli.js --in access.log.gz --exact --out summary.json --logs-csv logs.csv --bq-sql bq-pack.sql
 *   node tools/cli.js --in a.log --in b.log.1 --preset Cloudflare --rate-card rates.json --out summary.json
 *   node tools/cli.js --verify-rdns 66.249.66.1   (forward-DNS confirm via Node dns)
 *   node tools/cli.js --help
 *
 * Sampling parity: without --exact the CLI counts lines first and keeps a
 * systematic 1-in-N stride (same rule as the browser) instead of the first N
 * lines — chronological logs used to be sampled only from their first hours.
 */
const fs = require('fs');
const path = require('path');
const readline = require('readline');
const zlib = require('zlib');
const dns = require('dns').promises;
const A = require('../js/analyzer.js');

function args() {
  const a = process.argv.slice(2);
  const o = { in: [], exact: false, out: null, logsCsv: null, bqSql: null, verifyRdns: null,
    sampleCap: 300000, verifyBatch: null, payPerCrawl: false, septDefaults: false, bundleDir: null,
    citationGap: null, bqStreaming: null, price: 0.02, preset: null, rateCard: null, cacheFactor: null };
  for (let i = 0; i < a.length; i++) {
    if (a[i] === '--help' || a[i] === '-h') o.help = true;
    else if (a[i] === '--in') o.in.push(a[++i]);
    else if (a[i] === '--exact') o.exact = true;
    else if (a[i] === '--out') o.out = a[++i];
    else if (a[i] === '--logs-csv') o.logsCsv = a[++i];
    else if (a[i] === '--bq-sql') o.bqSql = a[++i];
    else if (a[i] === '--verify-rdns') o.verifyRdns = a[++i];
    else if (a[i] === '--verify-batch') o.verifyBatch = a[++i];
    else if (a[i] === '--sample-cap') o.sampleCap = parseInt(a[++i], 10);
    else if (a[i] === '--preset') o.preset = a[++i];
    else if (a[i] === '--rate-card') o.rateCard = a[++i];
    else if (a[i] === '--cache-factor') o.cacheFactor = parseFloat(a[++i]);
    else if (a[i] === '--pay-per-crawl') o.payPerCrawl = true;
    else if (a[i] === '--sept-defaults') o.septDefaults = true;
    else if (a[i] === '--bundle-dir') o.bundleDir = a[++i];
    else if (a[i] === '--citation-gap') o.citationGap = a[++i];
    else if (a[i] === '--bq-streaming') o.bqStreaming = a[++i];
    else if (a[i] === '--price') o.price = parseFloat(a[++i]);
  }
  return o;
}

function help() {
  console.log([
    'BOTLEDGER CLI — local, exact log analysis (no upload, no telemetry).',
    '',
    '  --in FILE            repeatable; .gz supported; rotations merged',
    '  --exact              no sampling (streaming aggregation, constant memory)',
    '  --sample-cap N       systematic sample cap when not --exact (default 300000)',
    '  --out FILE           summary JSON',
    '  --logs-csv FILE      streaming labeled logs CSV for BigQuery/DuckDB (no row cap)',
    '  --bq-sql FILE        BigQuery DDL + waste queries',
    '  --preset NAME        ' + Object.keys(A.COST_PRESETS).join(' | '),
    '  --rate-card FILE     JSON override {cdnEgress,request10K,ssr1K}; list vs contracted',
    '  --cache-factor X     fraction of cache-HIT bytes billed (default 1 = conservative)',
    '  --verify-rdns IP     PTR + forward confirm (exit 0 = confirmed, 2 = not)',
    '  --verify-batch ips   comma-separated, max 20',
    '  --sept-defaults      Cloudflare 2026-09-15 WAF + diff + Bot Preference Sync',
    '  --pay-per-crawl      scenario pricing harness (labeled; closed beta)',
    '  --citation-gap URL   curl harness: what GPTBot sees vs a browser',
    '  --bq-streaming FILE  Logpush -> R2 -> Parquet + scheduled UNVERIFIED query',
    '  --bundle-dir DIR     robots.txt + llms.txt + crawlers.json + security.txt',
    ''
  ].join('\n'));
}

async function verifyRdns(ip) {
  const ptrs = await dns.reverse(ip).catch(() => []);
  const ptr = ptrs[0] || '(no PTR)';
  let fwd = [];
  if (ptrs[0]) {
    try { fwd = await dns.resolve4(ptrs[0]).catch(() => []); } catch (e) {}
    try { fwd = fwd.concat(await dns.resolve6(ptrs[0]).catch(() => [])); } catch (e) {}
  }
  const match = fwd.includes(ip);
  console.log(JSON.stringify({ ip, ptr, forward: fwd, match }, null, 2));
  process.exit(match ? 0 : 2);
}

function openLines(file) {
  const stream = fs.createReadStream(file);
  const input = /\.gz$/i.test(file) ? stream.pipe(zlib.createGunzip()) : stream;
  return readline.createInterface({ input, crlfDelay: Infinity });
}

async function countParsedLines(files) {
  let n = 0;
  for (const file of files) {
    const ctx = { w3c: null, format: 'unknown' };
    const rl = openLines(file);
    for await (const line of rl) {
      const p = A.parseLine(line, ctx);
      if (p && !p.skip) n++;
    }
  }
  return n;
}

function tierByName(name) {
  const hit = A.BOTS.find(b => b.n === name || b.n.toLowerCase() === String(name).toLowerCase());
  return hit ? hit.tier : 'unknown';
}

async function main() {
  const o = args();
  if (o.help) return help();
  if (o.verifyRdns) return verifyRdns(o.verifyRdns);
  if (o.verifyBatch) {
    const ips = String(o.verifyBatch).split(',').map(s => s.trim()).filter(Boolean).slice(0, 20);
    const out = [];
    for (const ip of ips) {
      try {
        const ptrs = await dns.reverse(ip).catch(() => []);
        let fwd = [];
        if (ptrs[0]) { try { fwd = await dns.resolve4(ptrs[0]).catch(() => []); } catch (e) {} try { fwd = fwd.concat(await dns.resolve6(ptrs[0]).catch(() => [])); } catch (e) {} }
        out.push({ ip, ptr: ptrs[0] || '(no PTR)', forward: fwd, match: fwd.includes(ip) });
      } catch (e) { out.push({ ip, error: String(e.message || e) }); }
    }
    console.log(JSON.stringify(out, null, 2));
    console.log(A.genBatchVerifyCommands(ips.map(ip => [ip, 1])));
    return;
  }
  if (o.payPerCrawl) {
    const v2 = A.genPayPerCrawlV2({});
    console.log(v2.nginx + '\n\n' + v2.worker + '\n\n' + v2.discovery + '\n\n' + v2.harness + '\n\n' + v2.disclaimer);
    return;
  }
  if (o.citationGap) { console.log(A.genCitationGapCommands(o.citationGap)); return; }
  if (o.bqStreaming) { const p = A.genBQStreamingPack(); fs.writeFileSync(o.bqStreaming, p.ddl + '\n\n' + p.streaming); console.log('wrote ' + o.bqStreaming); return; }
  if (!o.in.length) {
    help();
    console.error('Browser = <500MB triage (sampled). CLI --exact = 500MB-50GB streaming exact. 50GB+ = BigQuery.');
    process.exit(1);
  }

  const listCfg = o.preset && A.COST_PRESETS[o.preset] ? { ...A.COST_PRESETS[o.preset] } : { ...A.DEFAULT_COSTS };
  if (o.cacheFactor != null) listCfg.cacheFactor = o.cacheFactor;
  let contractCfg = null;
  if (o.rateCard) contractCfg = { ...listCfg, ...JSON.parse(fs.readFileSync(o.rateCard, 'utf8')) };

  const exact = o.exact;
  const totalLines = exact ? null : await countParsedLines(o.in);
  const stride = exact || !totalLines ? 1 : Math.max(1, Math.ceil(totalLines / o.sampleCap));

  const botCounts = {}, botBytes = {}, tierCounts = {};
  const jsShellRows = [];
  let parsedSeen = 0, kept = 0, totalBytes = 0;
  let csvStream = null;
  if (o.logsCsv) {
    csvStream = fs.createWriteStream(o.logsCsv);
    csvStream.write('ip,tstamp,method,uri,status,ua,bytes,rt,referer,tls,cache,bot,tier\n');
  }
  const q = v => '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"';

  for (const file of o.in) {
    const ctx = { w3c: null, format: 'unknown' };
    const rl = openLines(file);
    for await (const line of rl) {
      const p = A.parseLine(line, ctx);
      if (!p || p.skip) continue;
      parsedSeen++;
      if (!exact && parsedSeen % stride !== 0) continue;
      const n = A.norm(p.rec);
      const c = A.classifyBot(n.ua);
      kept++;
      totalBytes += n.bytes;
      botCounts[c.name] = (botCounts[c.name] || 0) + 1;
      botBytes[c.name] = (botBytes[c.name] || 0) + n.bytes;
      const t = A.normalizeTier(c.tier);
      tierCounts[t] = (tierCounts[t] || 0) + 1;
      if ((t === 'ai_training' || t === 'ai_search_index') && n.status >= 200 && n.status < 300 && n.bytes < 5120) {
        if (jsShellRows.length < 200) jsShellRows.push({ bot: c.name, uri: String(n.uri).slice(0, 120), bytes: n.bytes, ip: n.ip });
      }
      if (csvStream) csvStream.write([n.ip, n.tstamp ? n.tstamp.toISOString() : '', n.method, n.uri, n.status,
        q(n.ua), n.bytes, n.rt == null ? '' : n.rt, q(n.referer), n.tls, n.cache, q(c.name), c.tier].join(',') + '\n');
    }
  }
  if (csvStream) await new Promise(r => csvStream.end(r));

  const botData = {};
  for (const [name, count] of Object.entries(botCounts)) {
    botData[name] = { name, tier: tierByName(name), count, totalBytes: botBytes[name] || 0, s2xx: count };
  }
  const listCost = A.calcCosts(botData, listCfg);
  const contractCost = contractCfg ? A.calcCosts(botData, contractCfg) : null;
  const summary = {
    v: 2, tool: 'BOTLEDGER', mode: exact ? 'exact' : 'systematic-sample', db: A.BOT_DB_VERSION,
    dbSnapshot: A.getSnapshotDate(),
    when: new Date().toISOString(), files: o.in, totalLines: exact ? parsedSeen : totalLines, kept, stride,
    totalBytes, totalUSD: +listCost.total.all.toFixed(4),
    pricing: {
      list: { preset: o.preset || 'AWS CloudFront (default)', rates: listCfg, totalUSD: +listCost.total.all.toFixed(4),
        cacheAdjustedUSD: +listCost.total.adjusted.toFixed(4), ci95: listCost.ci.bootstrap },
      contracted: contractCost ? { rates: contractCfg, totalUSD: +contractCost.total.all.toFixed(4),
        savingsVsList: +(listCost.total.all - contractCost.total.all).toFixed(4), ci95: contractCost.ci.bootstrap } : null,
      note: 'List rates are public presets; contracted rates come from your --rate-card JSON.'
    },
    botCounts, tierCounts,
    jsShell: { total: jsShellRows.length, rows: jsShellRows.slice(0, 50) },
    note: exact ? 'Exact streaming totals (no sampling).' : `Systematic 1-in-${stride} sample of ${totalLines} parsed lines (cap ${o.sampleCap}). Re-run with --exact for full totals.`,
    scale: 'browser=<500MB sampled | cli=500MB-50GB exact | bigquery=50GB+'
  };
  if (o.out) { fs.writeFileSync(o.out, JSON.stringify(summary, null, 2)); console.log('wrote ' + o.out + ' (' + kept + '/' + summary.totalLines + ', stride ' + stride + ')'); }
  else console.log(JSON.stringify(summary, null, 2));
  if (o.logsCsv) console.log('wrote ' + o.logsCsv + ' (streamed, no row cap)');
  if (o.bqSql) { const p = A.genBQPack(); fs.writeFileSync(o.bqSql, p.ddl + '\n' + p.queries); console.log('wrote ' + o.bqSql); }
  if (o.septDefaults) {
    const s = A.genSept2026Defaults(botData);
    console.log(s.waf + '\n\n' + s.diff + '\n\n' + s.preferenceSync.text);
  }
  if (o.bundleDir) {
    try { fs.mkdirSync(o.bundleDir, { recursive: true }); } catch (e) {}
    const b = A.genPolicyBundle({ botData, tp: { topURLs: [] } }, {});
    fs.writeFileSync(path.join(o.bundleDir, 'robots.txt'), b.robots);
    fs.writeFileSync(path.join(o.bundleDir, 'llms.txt'), b.llms);
    fs.writeFileSync(path.join(o.bundleDir, 'crawlers.json'), b.crawlers);
    fs.writeFileSync(path.join(o.bundleDir, 'security.txt'), b.security);
    console.log('wrote bundle to ' + o.bundleDir);
  }
  console.log('Parquet: load logs.csv in DuckDB/BigQuery, then COPY TO parquet (see BIGQUERY.md).');
}

main().catch((e) => { console.error('CLI error:', e.message); process.exit(1); });
