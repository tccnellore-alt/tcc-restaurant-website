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

-- Backfill existing dine-in orders into 2-hour customer/table visit windows.
with ordered as (
  select id, table_number, customer_phone, customer_name, created_at,
         lag(created_at) over (partition by table_number, customer_phone order by created_at, id) as previous_order_at
  from public.tcc_orders
  where order_type = 'dine-in'
    and table_number is not null
    and customer_phone ~ '^[0-9]{10}-- reuses that visit for orders arriving within the 2-hour inactivity window.
create unique index if not exists tcc_order_visits_one_active_customer_table
  on public.tcc_order_visits (table_number, customer_phone)
  where closed_at is null;

alter table public.tcc_order_visits enable row level security;
revoke all on public.tcc_order_visits from anon, authenticated;
grant all on public.tcc_order_visits to service_role;

    and archived_at is null
), marked as (
  select *,
         sum(case when previous_order_at is null or created_at > previous_order_at + interval '2 hours' then 1 else 0 end)
           over (partition by table_number, customer_phone order by created_at, id) as visit_group
  from ordered
), grouped as (
  select table_number, customer_phone, visit_group,
         (array_agg(coalesce(nullif(customer_name, ''), 'Guest') order by created_at desc))[1] as customer_name,
         min(created_at) as started_at,
         max(created_at) as last_order_at
  from marked
  group by table_number, customer_phone, visit_group
), inserted as (
  insert into public.tcc_order_visits
    (table_number, customer_name, customer_phone, started_at, last_order_at, closed_at, close_reason)
  select table_number, customer_name, customer_phone, started_at, last_order_at,
         case when last_order_at < now() - interval '2 hours' then last_order_at + interval '2 hours' else null end,
         case when last_order_at < now() - interval '2 hours' then 'auto_inactive' else null end
  from grouped
  returning id, table_number, customer_phone, started_at, last_order_at
)
update public.tcc_orders as o
set visit_id = v.id
from inserted as v
where o.table_number = v.table_number
  and o.customer_phone = v.customer_phone
  and o.created_at >= v.started_at
  and o.created_at <= v.last_order_at
  and o.visit_id is null;

-- A table/customer pair can have only one active visit. The Edge Function
-- reuses that visit for orders arriving within the 2-hour inactivity window.
create unique index if not exists tcc_order_visits_one_active_customer_table
  on public.tcc_order_visits (table_number, customer_phone)
  where closed_at is null;

alter table public.tcc_order_visits enable row level security;
revoke all on public.tcc_order_visits from anon, authenticated;
grant all on public.tcc_order_visits to service_role;
