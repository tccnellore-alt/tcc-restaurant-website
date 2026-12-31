create table if not exists public.tcc_google_review_clicks (
 id uuid primary key default gen_random_uuid(),
 source text not null check (source in ('menu','after_order')),
 order_id uuid references public.tcc_orders(id) on delete set null,
 created_at timestamptz not null default now()
);
create index if not exists tcc_google_review_clicks_created_idx
 on public.tcc_google_review_clicks (created_at desc);
create index if not exists tcc_google_review_clicks_source_created_idx
 on public.tcc_google_review_clicks (source, created_at desc);
alter table public.tcc_google_review_clicks enable row level security;
revoke all on public.tcc_google_review_clicks from anon, authenticated;
grant all on public.tcc_google_review_clicks to service_role;

alter table public.tcc_table_assistance_requests
 add column if not exists customer_name text,
 add column if not exists customer_phone text,
 add column if not exists order_number text;
