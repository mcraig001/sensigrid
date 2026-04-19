# SensiGrid Session Checkpoint
Started: 2026-04-19T15:08:52Z
Last update: 2026-04-15T(overnight)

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

## In progress
- Nothing — all tracks complete

## Blocked
- Supabase migration (001_sensigrid_tables.sql) requires manual execution in Supabase Dashboard SQL Editor:
  https://supabase.com/dashboard/project/rmaokwylstpvmaaycuiu/sql
  File: supabase/migrations/001_sensigrid_tables.sql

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
