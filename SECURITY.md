# Security

- 100% client-side: log data never leaves the browser. No backend ingest, no cookies, no telemetry.
- Verified: no `XHR` / `WebSocket` / `sendBeacon` in the analysis path. **There are two explicit, user-initiated network requests**: (1) the demo sample you click, (2) optional DNS-over-HTTPS rDNS verification you click in Module 2. Neither sends log data; analysis itself has zero automatic egress.
- Private by design — no backend ingest, no cookies, no telemetry. Architecture: `browser → FileReader slices → Web Worker → DOM`. The vendor IP snapshot is a local static file (`js/bot-ip-data.js`), not a runtime fetch.
- DoH rDNS is opt-in (click-only, Cloudflare 1.1.1.1). Forward-DNS confirm in CLI via Node `dns` (server-side).
- Rate control uses 429/503 + Retry-After + allowlist. Delay-based defenses are a DoS liability — never shipped.
- Stealth scores (0-100) are heuristics. Challenge at ≥70, never auto-block on score alone.
- To report a vulnerability, open a GitHub issue with `[security]` prefix. Do not include real log data.
- `dev-server.js` is LOCAL DEV ONLY — NEVER deploy to Pages (Pages-only build). Sets `nosniff`, `DENY` framing, minimal CSP, gzip only for text. Pages serves repo root directly via `_headers`.
- `npm run dev` (local dev-server) vs `npm run preview:pages` (wrangler). Juniors: do NOT deploy `dev-server.js` to prod.
