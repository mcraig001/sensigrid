-- SensiGrid: validation leads + run persistence

create table if not exists val_sensigrid_leads (
  id          uuid primary key default gen_random_uuid(),
  email       text not null unique,
  source      text,
  user_agent  text,
  referrer    text,
  created_at  timestamptz not null default now()
);

create index if not exists idx_val_sensigrid_leads_email on val_sensigrid_leads(email);
create index if not exists idx_val_sensigrid_leads_created on val_sensigrid_leads(created_at desc);

-- Track analysis runs (7-day persistence)
create table if not exists sg_runs (
  id           uuid primary key default gen_random_uuid(),
  filename     text,
  inputs_json  jsonb not null default '[]',
  results_json jsonb not null default '{}',
  status       text not null default 'pending',
  created_at   timestamptz not null default now(),
  expires_at   timestamptz not null default now() + interval '7 days'
);

create index if not exists idx_sg_runs_created on sg_runs(created_at desc);
create index if not exists idx_sg_runs_expires on sg_runs(expires_at);

comment on table val_sensigrid_leads is 'SensiGrid early-access signup list';
comment on table sg_runs             is 'Analysis run results, 7-day TTL';
