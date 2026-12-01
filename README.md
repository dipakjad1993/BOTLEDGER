# BOTLEDGER — Log File & Bot Traffic Cost Analyzer

**BOTLEDGER** (`bot-ledger`, "the cost book for bots") — server logs → edge policy → CFO PDF, 100% on your machine. Every external claim is dated and checkable in [SOURCES.md](SOURCES.md).

[![Live Demo](https://img.shields.io/badge/Live-Demo-brightgreen)](https://log-file-bot-traffic-cost-analyzer.pages.dev)
[![1.02GB Proven](https://img.shields.io/badge/Proven-1.02GB_3.2M_lines-blue)](research/1gb-teardown.html)
[![Bot DB](https://img.shields.io/badge/Bot_DB-127_sigs%20%C2%B7%20fresh_2026--12--01-orange)](data/bot-ips.json)
[![Tests](https://img.shields.io/badge/Tests-151_asserts-success)](tests/)
[![Audit](https://img.shields.io/badge/npm_audit-0_vulns-success)](SECURITY.md)
[![Price](https://img.shields.io/badge/Price-%240-purple)](guides/compare-screaming-frog-jetoctopus-free.html)
[![MIT](https://img.shields.io/badge/License-MIT-blue)](LICENSE)
[![CI](https://github.com/dipakjad1993/Log-File-Bot-Traffic-Cost-Analyzer/actions/workflows/ci.yml/badge.svg)](https://github.com/dipakjad1993/Log-File-Bot-Traffic-Cost-Analyzer/actions)

> **One line for a recruiter:** free, private browser tool that turns raw server logs into a GPTBot-vs-OAI-SearchBot cost split, Cloudflare 2026 policy bundle, and CFO PDF in ~30 seconds.

Drop 1M-line logs → see the **training vs search-index cost split** → copy the WAF rule → hand the CFO a PDF. No upload, no account, no telemetry.

**[Try Live](https://log-file-bot-traffic-cost-analyzer.pages.dev) · [1-click 10k demo](https://log-file-bot-traffic-cost-analyzer.pages.dev/?sample=10k) · [1GB proof teardown](research/1gb-teardown.html)**

![Drop → cost split → Cloudflare rule in 30s](assets/screenshots/01-hero-upload.png)
![KPI strip from the measured 1.02GB run](assets/screenshots/06-kpi-strip.png)

## What's new in v2.4.0 (2026-12-01)

- **Verification is real, not decorative.** `data/bot-ips.json` is compiled into `js/bot-ip-data.js` and loaded by the browser, Web Worker **and** Node. The authoritative IP-JSON layer and UNVERIFIED spoof KPI now work in all three runtimes; published GPTBot ranges verify instead of being flagged 100% spoofed.
- **Freshness or death.** Vendor snapshot refreshed 2026-12-01; 3 endpoints that failed kept last-good prefixes and are flagged. CI fails if the snapshot is older than 14 days (`node tools/check-freshness.js`).
- **2026 policy completeness.** Content Signals (`search` / `ai-input` / `ai-train`), Cloudflare Accountable designation + Bot Preference Sync, Web Bot Auth labeled *signature-observed, not verified*, Pay Per Crawl labeled a scenario (one price per zone, closed beta), and llms.txt evidence printed — 97% of files are never read by crawlers.
- **Cost integrity.** Cache-aware egress, seeded Bayesian 95% interval over heavy-tailed bytes, unique-URL byte estimate, `--rate-card` list-vs-contracted pricing.
- **Enterprise handoff.** OPA/Rego, Cloudflare Terraform, Splunk HEC, FinOps showback CSV, opt-in projects/audit log, GA4/Plausible referral funnel, and a before/after experiment runner.
- **Supply chain.** jsPDF 4.2.1 + AutoTable 5.0.9 (vendored, no CDN): `npm audit` 0 vulnerabilities; both Node and browser UMD paths tested.
- **One VERSION.** `js/version.js` + `npm run version:sync` keeps every cache-buster identical. 151 asserts, all green.

## 1. Proven on a real 1.02 GB / 3.2M-line log

Headless-Chromium run, 2026-09-11, `oneGB.jsonl` (seed 7). Systematic 1-in-10 sample, honestly bannered.

| Measurement | Result |
|-------------|--------|
| Read + parsed + analyzed | **320,000 of 3,200,000 lines in 6.6 s**, 13.0 s wall |
| Records / bandwidth (sample) | 320,000 records, **10.92 GB**, 223,878 unique IPs |
| Traffic split | **70.0% human**, 15 categories detected |
| Cost, CloudFront defaults | **$2.61 total**, **$0.25 blockable** (training + suspicious only) |
| Response profile | avg 799 ms, P95 1,474 ms, P99 1,535 ms |
| Threats / verification flags | **19,272** suspicious, 427 unusual checks surfaced |
| Crawl-budget waste | 18% trap bandwidth quantified |

Full numbers + screenshots: [research/1gb-teardown.html](research/1gb-teardown.html). Fixture: `npm run gen-logs -- --seed 42 --days 30` reproduces `sample-data/EXPECTED.md` byte-identically.

## 2. Why this exists (2026 position)

| Tool | Price (checked 2026-12-01) | Scale | Privacy | When to use what |
|------|---------------------------|-------|---------|------------------|
| **BOTLEDGER** | **$0** | Browser <500MB triage, CLI 500MB–50GB exact, BQ 50GB+ | 100% client-side | 30-sec answer, DPDP/RBI logs that can't leave the machine |
| Screaming Frog LFA | £99 / €129 per yr (v7.2, Nov 2026) | Desktop, slows past a few M lines | Local desktop | Mature docs, Spider × log joins, custom rDNS/ASN verification |
| JetOctopus | €299 / €699 / €1,359 per mo | Cloud millions, logs+crawl+GSC joined | Cloud upload | Continuous monitoring, history, client dashboards |
| OnCrawl / Botify | €49–2,500/mo | Up to 500M lines/day | Cloud + FTP | Enterprise SSO/procurement |
| Splunk | Custom ingest | Infinite | Cloud | Build-it-yourself DIY |

Honest take: paid tools win on continuity/history. This wins on privacy + speed + price — it is a **pre-flight audit and policy generator**, not a monitoring platform. Details: [Frog vs JetOctopus vs $0](https://log-file-bot-traffic-cost-analyzer.pages.dev/guides/compare-screaming-frog-jetoctopus-free.html).

## 3. The 2026 distinction: training vs search-index vs user-triggered

127 signatures · 14 vendor sources (full CIDRs + IPv6) · Cloudflare Sept-15-2026 defaults · Web Bot Auth. Interviewers ask exactly this.

| Class | Examples | Edge action |
|-------|----------|-------------|
| **Training** | GPTBot, ClaudeBot, CCBot, Bytespider, DeepSeekBot | Block/throttle freely, 60/min (20 aggressive) |
| **Search-index** | OAI-SearchBot, PerplexityBot, Claude-SearchBot | ALLOW 120/min, 429 + Retry-After only — never hard block |
| **User-triggered** | ChatGPT-User, Perplexity-User, OAI-AdsBot (allow-listed) | Do NOT throttle (300/min abuse ceiling only) |

"Verified no longer means allowed" (Cloudflare, July 2026): the tier and Content-Signal preference decide, not the badge. See [BOTS.md](BOTS.md).

## 4. The 10 modules

| # | Module | What you get |
|---|--------|--------------|
| 1 | Bot Classification | 127 sigs + 18 browser patterns, bot-first order, bandwidth/IPs/TTFB per category |
| 2 | Verification | Vendor IP JSON → TLS → cloud-ASN → behavior; UNVERIFIED spoof KPI, opt-in DoH rDNS |
| 3 | Crawl Budget + Render Gap | 16 traps (gclid, cart, `/_next/data/`) + JS-shell <5 KB hunt |
| 4 | Cost + FinOps | Measured bytes × CDN preset, bootstrap 95% interval, cache-aware egress, blockable = training + suspicious only |
| 5 | AI Matrix | Crawl-to-referral ranges labeled directional; llms.txt evidence; citation-gap curl harness |
| 6 | Edge + Policy Bundle | Cloudflare/Fastly/AWS rules, robots + llms + crawlers.json + security.txt, Content Signals, Bot Preference Sync, OAI-AdsBot guard; Rego/Terraform/SIEM/showback exports |
| 7 | Performance + Traffic | TTFB bots vs humans, bursts (z-score), 404-cluster tickets |
| 8 | Dynamics | Week-over-week diff, auto-tickets, GSC overlay, GA4 referral funnel, experiment runner |
| 9 | Security | Traversal, .git/HEAD, creds, SSRF, stealth-score spoof hunt |
| 10 | CFO | Run-rate, CSV, 2-page PDF + full-report PDF — both offline, vendored jsPDF |

Screenshots: `assets/screenshots/09-tab1-classification.png` → `29-cfo-viewport.png`. Full history: [CHANGELOG.md](CHANGELOG.md).

## 5. Quick start

```bash
git clone https://github.com/dipakjad1993/Log-File-Bot-Traffic-Cost-Analyzer.git
cd Log-File-Bot-Traffic-Cost-Analyzer
npm ci
node dev-server.js          # LOCAL DEV ONLY — http://localhost:8080. Never deploy to Pages.
# or: docker build -t log-analyzer . && docker run -p 8080:8080 log-analyzer
npm test                    # 151 asserts
npm run lint
node tools/check-freshness.js   # CI gate: fail if Bot DB >14d old
npm run fetch-ips           # refresh + regenerate js/bot-ip-data.js
npm run version:sync        # one VERSION -> all cache-busters
npx botledger --in access.log --exact --out summary.json
```

Inputs: JSON array, JSONL/NDJSON, Apache Combined, Nginx, W3C Extended (#Fields), AWS ALB, Cloudflare Logpush, .gz — mixed files + rotations OK. Streams in 8 MB slices. Test data: pick a URL range in the tool (0–100 … 1M–10M URLs, ≈450 B/row) or `npm run gen-logs -- --lines N --out file.jsonl`; `--engine` uses the shared enterprise generator.

CLI extras: `--preset Cloudflare`, `--rate-card rates.json` (list vs contracted), `--cache-factor 0.15`, `--logs-csv` (streamed, no row cap), `--sept-defaults`, `--bundle-dir`, `--verify-batch`. Run `npx botledger --help`.

Deploy: Cloudflare Pages (primary, `main`, no build command, headers from `_headers`) or GitHub Pages backup. Live: https://log-file-bot-traffic-cost-analyzer.pages.dev

## 6. Method + honest limits

- **Cost = measured bytes × pricing.** Blockable = training + suspicious only (asserted). Origin-compute OFF by default. Cached bytes optionally billed at `cacheFactor`.
- **Verification = vendor IP JSON first**, heuristics labeled low-confidence, never verdicts. Sampling disclosed with stride/counts/timing. Web Bot Auth = header observed, not cryptographically verified.
- **Citation honesty:** logs prove fetch, never render and never citation. llms.txt is a preference declaration — 97% of files are never read (Ahrefs, 137,210 domains).
- **Limits:** Browser <500MB triage (300k sampled) · CLI 500MB–50GB exact · BigQuery 50GB+. See [METHOD.md](METHOD.md).
- **Privacy:** analysis has zero automatic network requests. The only two user-clicked requests are loading the demo file and optional DNS-over-HTTPS verification. See [SECURITY.md](SECURITY.md).

```mermaid
flowchart LR
  Drop[Drop logs .gz/multi-file] --> Slice[8MB slices + auto-detect]
  Slice --> Worker[Web Worker analyze 14 steps]
  Worker --> Render[10 renderers: bots/verify/cost/edge/CFO]
  Render --> Export[CFO + full PDF, CSV, WAF rules, policy bundle]
  Worker --> Handoff[Rego + Terraform + HEC + showback]
  Worker --> CLI[CLI --exact 500MB-50GB]
  CLI --> BQ[BigQuery pack 50GB+]
```

## UI & Navigation (v2.4.1 pass)

- Version badge now matches `package.json` (v2.4.0) — no chrome drift.
- Removed legacy sidebar CSS and the duplicate “Load 10k demo” CTA; one primary sample CTA remains.
- About / How To Use moved into a **Help** dropdown; full help also lives in the new footer.
- Added an **Executive Summary** card above KPIs (records, human %, total vs blockable cost, top bots, recommended action).
- Added skip link + footer navigation for accessibility and orientation.

### UI tour

![Drop → cost split → Cloudflare rule](assets/screenshots/01-hero-upload.png)
![KPI strip](assets/screenshots/06-kpi-strip.png)
![Bot classification table](assets/screenshots/09-tab1-classification.png)
![Cost module](assets/screenshots/12-tab4-cost.png)
![CFO module](assets/screenshots/18-tab10-cfo.png)
![Dark mode](assets/screenshots/22-dark-mode.png)

## Docs

[SOURCES.md](SOURCES.md) (dated evidence) · [BOTS.md](BOTS.md) · [METHOD.md](METHOD.md) · [BIGQUERY.md](BIGQUERY.md) · [ROADMAP.md](ROADMAP.md) · [sitemap.xml](sitemap.xml)

## Contributing / Security / License

[CONTRIBUTING.md](CONTRIBUTING.md) · [SECURITY.md](SECURITY.md) · MIT ([LICENSE](LICENSE)) — PRs welcome (`good first issue` labeled). If this saved you €299+/mo, star the repo.
