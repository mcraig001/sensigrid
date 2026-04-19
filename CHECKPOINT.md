# SensiGrid Session Checkpoint
Started: 2026-04-19T15:08:52Z
Last update: 2026-04-19T15:08:52Z

## Completed

## In progress
- [ ] L1: Scaffold Next.js 16 app — starting

## Blocked

## Decisions made
- Subdomain: sensigrid.auriflowstudio.com — cleanest brand fit (no domain purchase)
- HyperFormula over Formula.js: MIT license, active maintenance, full Excel formula coverage
- Single repo (landing + app): Next.js app router, /app route for product
- Client-side file parsing for preview, server-side HF for analysis
- SheetJS community edition (xlsx@latest, free) for workbook I/O
- busboy for multipart upload handling in Next.js API routes
- Recharts for tornado/heatmap (already in React ecosystem, no D3 complexity needed)
- react-spreadsheet for grid preview (lightweight, no Ag-Grid license needed)
- Results persisted in sg_runs table, 7-day TTL

## Resume instructions for next session
Session in progress. Check "In progress" and "Completed" above. Next task after current
is always the next unchecked item in backlog order (L1→L10, then A1→A15).
