# SensiGrid Session Checkpoint
Started: 2026-04-19T15:08:52Z
Last update: 2026-04-23T02:53Z

## Completed
- [x] L1: Scaffold Next.js 16 app
- [x] L2: Auriflow dark theme (globals.css)
- [x] L3: Root layout with Geist fonts + OG metadata
- [x] L4: Landing page with email capture form
- [x] L5: POST /api/leads → Supabase + Resend confirmation email
- [x] L6: Privacy policy page
- [x] L7: robots.ts + sitemap.ts
- [x] L8: opengraph-image.tsx (edge ImageResponse)
- [x] L9: Vercel deploy (env vars set, domain pending subdomain config)
- [x] L10: CHECKPOINT.md
- [x] A1: Install HyperFormula + SheetJS + busboy
- [x] A2: /app route drop zone with 20MB limit and xlsx validation
- [x] A3: POST /api/upload — SheetJS parse, /tmp storage with UUID, returns sheet+grid preview
- [x] A4: /app/[uuid] spreadsheet preview grid with cell click to mark inputs/output
- [x] A5: /app/[uuid]/config — input range panel (min/max/steps, ±20% default, scenario count guard)
- [x] A6: POST /api/analyze — HyperFormula cartesian product, 1000-scenario cap
- [x] A7: /app/[uuid]/results — tornado chart (Recharts), heatmap (2-input), data table, CSV download
- [x] A8: /app/[uuid]/download + POST /api/download — Excel export (Summary/Scenarios/Tornado sheets)
- [x] A10: Rate limiting middleware — 5 analyze calls/day per IP
- [x] A12: Observability — console.time in analyze, agent_log entries
- [x] A14: Landing page "Open the tool →" CTA pointing to /app

## Session 2026-04-23 — deploy run (D-series)
- [x] D3a: Removed Vercel SSO deployment protection (was: all_except_custom_domains → null)
- [x] D3b: Added sensigrid.auriflowstudio.com to Vercel project (verified: true, pending DNS)
- [x] Preview URL 200: https://sensigrid-jhu333162-mike-delongs-projects.vercel.app
- [x] /app route 200, landing page HTML renders correctly
- [x] Logged to agent_log (id: 696c4564-3013-4f62-b5eb-a9d39a073b65)

## Blocked — OPERATOR ACTION REQUIRED
### BLOCKER 1 — D1: Supabase migration
- Status: BLOCKED. No SUPABASE_DB_URL, no Supabase PAT, no DB password in env.
- Migration file ready: supabase/migrations/001_sensigrid_tables.sql
- Option A (fastest): Run SQL manually at https://supabase.com/dashboard/project/rmaokwylstpvmaaycuiu/sql
- Option B: Generate Supabase PAT at https://supabase.com/dashboard/account/tokens
  then add SUPABASE_ACCESS_TOKEN to .env.master and re-run agent
- Tables needed: val_sensigrid_leads, sg_runs

### BLOCKER 2 — D2: Cloudflare CNAME
- Status: BLOCKED. CLOUDFLARE_API_TOKEN=NEEDS_REFRESH in .env.master.
- Generate new token at https://dash.cloudflare.com/profile/api-tokens
  (Permissions: Zone > DNS > Edit, for zone auriflowstudio.com)
- CNAME to add: sensigrid → cname.vercel-dns.com (proxied: OFF)
- Vercel domain already registered and ready, just needs DNS
- After adding token: add to .env.master and re-run agent for D2+D4

## Remaining (not built)
- A9: Error handling (unsupported formulas, circular refs, password-protected, >50MB) — partial (password + circular detected in analyze)
- A11: sg_runs Supabase persistence + shareable URLs (BLOCKED until migration runs)
- A13: Unit tests (3 test xlsx files)
- A15: README.md
- S1-S7: Stretch (auth, compare runs, Monte Carlo, Claude explanations, Stripe, Slack signups, /examples)

## Decisions made
- Subdomain: sensigrid.auriflowstudio.com — no domain purchase needed
- HyperFormula (GPL v3): active maintenance, full Excel formula coverage
- Single repo (landing + app): /app route for product
- Client-side sessionStorage for upload/cells/results state (no auth required)
- SheetJS for workbook I/O (community edition)
- Recharts for tornado/heatmap
- In-memory rate limiting (resets on cold start — acceptable for MVP)

## Deployment
- Production: https://sensigrid.auriflowstudio.com (subdomain CNAME pending)
- Preview: https://sensigrid-jhu333162-mike-delongs-projects.vercel.app
- Latest deploy ID: dpl_8q35cwtLxLS2pDDkU5dxTZS1NPTb

## Resume instructions
All core MVP tasks complete. Next priority: run the Supabase migration manually,
then A11 (persistence), A9 (hardened error handling), A13 (tests).
