-- ─────────────────────────────────────────────────────────────────────────────
-- Techmeland · 0001 · schema
--
-- Run once in the Supabase SQL editor (Dashboard → SQL Editor → New query → paste → Run).
-- Safe to re-run: every statement is "if not exists". Never edit after running; add 0002, 0003… instead.
--
-- Access model: the Next.js server talks to these tables with the service-role key (server-side only).
-- Row Level Security is ON with no policies, so the public anon key can read or write nothing.
--
-- Columns mirror src/server/types.ts (camelCase there ↔ snake_case here). Nested values (line items,
-- invoice, specs, search results…) are jsonb. `position` keeps the app's list order (newest-first lists
-- get lower numbers); the app manages it.
-- ─────────────────────────────────────────────────────────────────────────────

-- People & suppliers ───────────────────────────────────────────────────────────
create table if not exists public.team_members (
  id          text primary key,
  position    bigint not null default 0,
  name        text not null,
  role        text not null default '',
  email       text not null default ''
);

create table if not exists public.suppliers (
  id              text primary key,
  position        bigint not null default 0,
  name            text not null,
  country         text not null default '',
  contact_name    text not null default '',
  email           text not null default '',
  phone           text not null default '',
  lead_time_days  integer not null default 0
);

-- Catalogue & stock ────────────────────────────────────────────────────────────
create table if not exists public.products (
  id               text primary key,
  position         bigint not null default 0,
  slug             text not null,
  name             text not null,
  sku              text not null,
  category         text not null,
  brand            text not null default '',
  manufacturer     text not null default '',
  model            text not null default '',
  summary          text not null default '',
  description      text not null default '',
  specs            jsonb not null default '[]'::jsonb,
  uses             jsonb not null default '[]'::jsonb,
  price            numeric(14,2) not null default 0,
  cost             numeric(14,2) not null default 0,
  stock            integer not null default 0,
  min_stock        integer not null default 0,
  supplier_id      text references public.suppliers(id),
  warranty_months  integer not null default 0,
  status           text not null default 'active' check (status in ('active','discontinued')),
  image            text not null default '',
  created_at       timestamptz not null default now()
);
create index if not exists products_sku_idx on public.products (sku);
create index if not exists products_category_idx on public.products (category);

create table if not exists public.inventory_transactions (
  id          text primary key,
  position    bigint not null default 0,
  product_id  text not null references public.products(id) on delete cascade,
  type        text not null check (type in ('receipt','sale','adjustment','return')),
  qty         integer not null,
  reason      text not null default '',
  at          timestamptz not null default now(),
  by          text not null,
  ref         text
);
create index if not exists inventory_product_idx on public.inventory_transactions (product_id, at desc);

-- CRM ──────────────────────────────────────────────────────────────────────────
create table if not exists public.leads (
  id                     text primary key,
  position               bigint not null default 0,
  company                text not null,
  type                   text not null default '',
  contact_name           text not null default '',
  contact_role           text not null default '',
  email                  text not null default '',
  phone                  text not null default '',
  website                text not null default '',
  city                   text not null default '',
  state                  text not null default '',
  country                text not null default '',
  source                 text not null default '',
  status                 text not null default 'new' check (status in ('new','contacted','qualified','unqualified','converted')),
  score                  integer not null default 0,
  product_interest       text not null default '',
  owner_id               text references public.team_members(id),
  verified               boolean not null default false,
  created_at             timestamptz not null default now(),
  last_contact_at        timestamptz,
  converted_customer_id  text,
  provider               text,
  source_url             text
);
create index if not exists leads_status_idx on public.leads (status);

create table if not exists public.customers (
  id            text primary key,
  position      bigint not null default 0,
  name          text not null,
  type          text not null default '',
  contact_name  text not null default '',
  contact_role  text not null default '',
  email         text not null default '',
  phone         text not null default '',
  city          text not null default '',
  state         text not null default '',
  country       text not null default '',
  status        text not null default 'active' check (status in ('active','at_risk','inactive')),
  owner_id      text references public.team_members(id),
  tags          jsonb not null default '[]'::jsonb,
  created_at    timestamptz not null default now(),
  from_lead_id  text references public.leads(id) on delete set null
);
create index if not exists customers_status_idx on public.customers (status);

do $$ begin
  alter table public.leads add constraint leads_converted_customer_fk
    foreign key (converted_customer_id) references public.customers(id) on delete set null
    deferrable initially deferred;  -- leads and customers point at each other; checked at commit
exception when duplicate_object then null; end $$;

create table if not exists public.opportunities (
  id                text primary key,
  position          bigint not null default 0,
  title             text not null,
  customer_id       text references public.customers(id) on delete set null,
  lead_id           text references public.leads(id) on delete set null,
  company           text not null default '',
  contact_name      text not null default '',
  value             numeric(14,2) not null default 0,
  stage             text not null default 'new' check (stage in ('new','contacted','qualified','proposal','negotiation','won','lost')),
  owner_id          text references public.team_members(id),
  source            text not null default '',
  created_at        timestamptz not null default now(),
  expected_close    date,
  last_activity_at  timestamptz not null default now()
);
create index if not exists opportunities_stage_idx on public.opportunities (stage);

-- Sales ────────────────────────────────────────────────────────────────────────
create table if not exists public.quotations (
  id              text primary key,
  position        bigint not null default 0,
  number          text not null unique,
  customer_id     text not null references public.customers(id),
  opportunity_id  text references public.opportunities(id) on delete set null,
  owner_id        text references public.team_members(id),
  items           jsonb not null default '[]'::jsonb,
  discount_pct    numeric(5,2) not null default 0,
  subtotal        numeric(14,2) not null default 0,
  total           numeric(14,2) not null default 0,
  status          text not null default 'draft' check (status in ('draft','sent','accepted','declined','expired')),
  valid_until     date,
  created_at      timestamptz not null default now(),
  notes           text not null default ''
);
create index if not exists quotations_customer_idx on public.quotations (customer_id);

create table if not exists public.orders (
  id           text primary key,
  position     bigint not null default 0,
  number       text not null unique,
  customer_id  text not null references public.customers(id),
  owner_id     text references public.team_members(id),
  items        jsonb not null default '[]'::jsonb,
  subtotal     numeric(14,2) not null default 0,
  discount     numeric(14,2) not null default 0,
  total        numeric(14,2) not null default 0,
  status       text not null default 'processing' check (status in ('processing','shipped','delivered','cancelled')),
  created_at   timestamptz not null default now(),
  invoice      jsonb not null   -- { number, issuedAt, dueDate, status, amountPaid }
);
create index if not exists orders_customer_idx on public.orders (customer_id);
create index if not exists orders_created_idx on public.orders (created_at desc);

-- Work log ─────────────────────────────────────────────────────────────────────
create table if not exists public.activities (
  id           text primary key,
  position     bigint not null default 0,
  type         text not null,
  entity_type  text not null check (entity_type in ('customer','lead','opportunity','order','product')),
  entity_id    text not null,
  title        text not null,
  body         text,
  at           timestamptz not null default now(),
  by           text not null,
  ref          text
);
create index if not exists activities_entity_idx on public.activities (entity_type, entity_id);

create table if not exists public.tasks (
  id           text primary key,
  position     bigint not null default 0,
  title        text not null,
  entity_type  text not null check (entity_type in ('customer','lead','opportunity','order','product')),
  entity_id    text not null,
  due_at       date,
  owner_id     text references public.team_members(id),
  done         boolean not null default false,
  created_at   timestamptz not null default now()
);

-- Outbound: WhatsApp & email ───────────────────────────────────────────────────
create table if not exists public.campaigns (
  id            text primary key,
  position      bigint not null default 0,
  name          text not null,
  channel       text not null check (channel in ('whatsapp','email')),
  status        text not null default 'draft' check (status in ('draft','active','paused','completed','cancelled')),
  segment       text not null default '',
  recipients    integer not null default 0,
  sent          integer not null default 0,
  delivered     integer not null default 0,
  read          integer,
  opened        integer,
  clicked       integer,
  replies       integer not null default 0,
  positive      integer not null default 0,
  failed        integer not null default 0,
  bounced       integer,
  started_at    timestamptz,
  demo          boolean,          -- true only for the fictional sample campaigns
  body          text,
  subject       text,
  audience      jsonb,            -- { kind, statuses[], country }
  created_at    timestamptz,
  created_by    text,
  state         text check (state in ('draft','sending','paused','completed','cancelled')),
  pause_reason  text
);

create table if not exists public.messages (
  id            text primary key,
  position      bigint not null default 0,
  channel       text not null check (channel in ('whatsapp','email')),
  direction     text not null check (direction in ('out','in')),
  contact_type  text not null check (contact_type in ('customer','lead','unknown')),
  contact_id    text,
  address       text not null,
  subject       text,
  text          text not null default '',
  status        text not null check (status in ('queued','sent','delivered','read','failed')),
  provider_id   text,
  campaign_id   text references public.campaigns(id) on delete set null,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  error         text,
  by            text not null
);
create index if not exists messages_provider_idx on public.messages (provider_id);
create index if not exists messages_campaign_idx on public.messages (campaign_id);
create index if not exists messages_address_idx on public.messages (channel, address);

create table if not exists public.opt_outs (
  id       text primary key,
  position bigint not null default 0,
  channel  text not null check (channel in ('whatsapp','email')),
  address  text not null,
  reason   text not null default '',
  at       timestamptz not null default now()
);
create index if not exists opt_outs_address_idx on public.opt_outs (channel, address);

-- Delivery receipts already processed (idempotency for the WhatsApp status webhook).
create table if not exists public.status_events (
  id        text primary key,
  position  bigint not null default 0,
  at        timestamptz not null default now()
);

create table if not exists public.templates (
  id          text primary key,
  position    bigint not null default 0,
  name        text not null,
  channel     text not null check (channel in ('whatsapp','email')),
  subject     text,
  body        text not null,
  created_at  timestamptz not null default now()
);

-- Gmail OAuth tokens, AES-256-GCM encrypted by the app (TOKEN_ENCRYPTION_KEY). Never plaintext.
create table if not exists public.email_accounts (
  id            text primary key,
  position      bigint not null default 0,
  provider      text not null check (provider in ('google')),
  address       text not null,
  token_cipher  text not null,
  connected_at  timestamptz not null default now()
);

-- Lead Finder ──────────────────────────────────────────────────────────────────
create table if not exists public.lead_searches (
  id              text primary key,
  position        bigint not null default 0,
  provider_id     text not null,
  place           text not null,
  types           jsonb not null default '[]'::jsonb,
  status          text not null check (status in ('done','failed')),
  error           text,
  created_at      timestamptz not null default now(),
  duration_ms     integer not null default 0,
  resolved_place  text,
  results         jsonb not null default '[]'::jsonb
);

-- Lock everything down: RLS on, no policies → only the service role (server) can touch these tables.
do $$
declare t text;
begin
  foreach t in array array[
    'team_members','suppliers','products','inventory_transactions','leads','customers','opportunities',
    'quotations','orders','activities','tasks','campaigns','messages','opt_outs','status_events',
    'templates','email_accounts','lead_searches'
  ] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
  end loop;
end $$;
