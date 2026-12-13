-- Run this once in Supabase: SQL Editor > New query > paste > Run.

create table shops (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name text not null,
  pin_hash text not null,
  haircut_minutes int not null default 30,
  created_at timestamptz not null default now()
);

create table chairs (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references shops(id) on delete cascade,
  name text not null,
  position int not null default 0,
  busy_until timestamptz            -- null = chair is free
);

create table queue (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references shops(id) on delete cascade,
  name text not null,
  phone text,                       -- only set if the customer agreed to a text
  status text not null default 'waiting' check (status in ('waiting', 'seated', 'removed')),
  notified_at timestamptz,
  created_at timestamptz not null default now()
);

create index queue_shop_status_created on queue (shop_id, status, created_at);
create index chairs_shop on chairs (shop_id, position);

-- Lock the tables. Only the server (service role key) can read or write them,
-- so phone numbers and PIN hashes are never exposed to the browser.
alter table shops enable row level security;
alter table chairs enable row level security;
alter table queue enable row level security;
