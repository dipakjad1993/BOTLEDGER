# SOURCES — dated, checkable claims (verified 2026-12-01)

Every external number and price in this repository should point here. If a fact
has no date and URL, it is marketing, not evidence. Refresh quarterly.

| Claim used in the repo | Value we quote | Source | Published / checked |
|---|---|---|---|
| Cloudflare three independent controls (search / AI training / AI agents) + Accountable designation + Bot Preference Sync; mixed-use crawlers = 36.6% of verified crawler traffic; <1% block search, 17% restrict training | as quoted | Cloudflare press release, https://www.cloudflare.com/press/press-releases/2026/cloudflare-helps-end-the-search-or-ai-training-tradeoff/ | 2026-09-15 / 2026-12-01 |
| Search / Agent / Training categories; Verified no longer means allowed | as quoted | Cloudflare AI Crawl Control docs, https://developers.cloudflare.com/ai-crawl-control/ | 2026-07-01 / 2026-12-01 |
| Pay Per Crawl: closed beta, one price per zone, 402 + `crawler-price`; `/robots.txt`, `/sitemap.xml`, `/security.txt`, `/.well-known/security.txt`, `/crawlers.json` always free | as quoted | https://developers.cloudflare.com/ai-crawl-control/features/pay-per-crawl/faq/ and /what-is-pay-per-crawl/ | checked 2026-12-01 |
| Web Bot Auth uses HTTP Message Signatures (RFC 9421), `Signature`, `Signature-Input`, `Signature-Agent` | as quoted | https://developers.cloudflare.com/ai-crawl-control/features/pay-per-crawl/use-pay-per-crawl-as-ai-owner/verify-ai-crawler/ | checked 2026-12-01 |
| Content Signals Policy: `search`, `ai-input`, `ai-train` in robots.txt; preferences, not blocks | 2025-09-24 | Cloudflare Content Signals Policy; summary with timeline https://scrapingagency.com/guides/cloudflare-ai-bot-rules-2026/ | 2025-09-24 / checked 2026-12-01 |
| Screaming Frog Log File Analyser price | £99 / €129 per year (free tier 1,000 lines) | https://www.screamingfrog.co.uk/log-file-analyser/pricing/ | checked 2026-12-01 |
| Screaming Frog LFA version + AI-bot verification, custom JSON/rDNS/ASN verification, unknown-UA discovery | v7.2 (9 Nov 2026); features from 7.0 (29 Apr 2026) | https://www.screamingfrog.co.uk/blog/log-file-analyser-7-0/ | 2026-04-29 / 2026-11-09 |
| JetOctopus price | €299 / €699 / €1359 per month (annual billing saves 25%) | https://jetoctopus.com/pricing/ | checked 2026-12-01 |
| JetOctopus Bot Dynamics, 40+ crawler types, rDNS verification, real-time log streaming | as quoted | https://jetoctopus.com/log-analyzer/ | checked 2026-12-01 |
| llms.txt adoption ~28% (upper bound, SEO-skewed panel); 97% of files never read by AI crawlers | 137,210 domains | Ahrefs, https://ahrefs.com/blog/llmstxt-study/ | 2026-06-15 / checked 2026-12-01 |
| llms.txt citation difference not significant (p = 0.85) | 37,894 domains | Trakkr, https://trakkr.ai/state-of-ai-search | checked 2026-12-01 |
| ChatGPT citations rose 1.6% (Jun 2025) → 6.8% (May 2026); travel ~23%, automotive ~20%, professional services <4% | as quoted | Similarweb, https://aisearch.similarweb.com/blog/gen-ai-stats/ | 2026-07-29 / checked 2026-12-01 |
| ChatGPT = 89.1% of detected AI referral pageviews in panel | as quoted | Trakkr GA4 panel, https://trakkr.ai/state-of-ai-search | checked 2026-12-01 |
| Median site 2.27 AI visits per 100 organic; AI visits +40% QoQ vs organic +4%; B2B SaaS 7.3% | as quoted | Search Engine Land / Ahrefs, https://searchengineland.com/ai-search-traffic-by-industry-502977 | 2026-11-30 / checked 2026-12-01 |
| Local-domain citation share 0.33% US vs 51% DE (market variance) | as quoted | AI Search Index via SitePoint, https://www.sitepoint.com/same-prompt-different-web-ai-search-citations-by-market/ | 2026-12-01 |

## Internal measurements (reproducible locally, not internet facts)

- 127 signatures / 14 sources / 16 traps / 14 threats — `node -e "const A=require('./js/analyzer.js'); console.log(A.BOTS.length, A.BOT_IP_SOURCES.length, A.TRAPS.length, A.THREATS.length)"`.
- 1.02GB / 3.2M-line run: 320,000 sampled lines in 6.6s read, 13.0s wall; $2.61 total, $0.25 blockable — `research/1gb-teardown.html` (headless Chromium, 2026-09-11).
- Bot snapshot date and freshness: `data/bot-ips.json` (refreshed 2026-12-01: 11 endpoints verified live; 3 sources retained last-good prefixes and are flagged `fallback:true`) + `node tools/check-freshness.js`. The generated `js/bot-ip-data.js` carries `snapshotDate` so the UI follows the data, not a hardcoded constant.

## Language rules

- Say "dated snapshot, audited method, freshness badge" — never "100% real-time verified internet data".
- Modeled third-party traffic estimates are directional benchmarks, not causality or guarantees.
- Logs prove fetch, never render and never citation.
