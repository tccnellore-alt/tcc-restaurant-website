-- Persistent table/customer visit sessions for the Order Desk.
create table if not exists public.tcc_order_visits (
  id uuid primary key default gen_random_uuid(),
  table_number text not null,
  customer_name text not null default 'Guest',
  customer_phone text not null,
  started_at timestamptz not null default now(),
  last_order_at timestamptz not null default now(),
  closed_at timestamptz,
  close_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint tcc_order_visits_close_reason_check
    check (close_reason is null or close_reason in ('manual', 'auto_inactive'))
);

alter table public.tcc_orders
  add column if not exists visit_id uuid references public.tcc_order_visits(id) on delete set null;

create index if not exists tcc_order_visits_today_idx
  on public.tcc_order_visits (started_at desc);
create index if not exists tcc_order_visits_active_idx
  on public.tcc_order_visits (table_number, customer_phone, last_order_at desc)
  where closed_at is null;
create index if not exists tcc_orders_visit_id_idx
  on public.tcc_orders (visit_id, created_at);

-- A table/customer pair can have only one active visit. The Edge Function
-- reuses that visit for orders arriving within the 2-hour inactivity window.
create unique index if not exists tcc_order_visits_one_active_customer_table
  on public.tcc_order_visits (table_number, customer_phone)
  where closed_at is null;

alter table public.tcc_order_visits enable row level security;
revoke all on public.tcc_order_visits from anon, authenticated;
grant all on public.tcc_order_visits to service_role;
