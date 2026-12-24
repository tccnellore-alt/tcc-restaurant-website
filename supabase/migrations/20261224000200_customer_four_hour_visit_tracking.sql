-- Customer visits are grouped by a rolling four-hour inactivity gap.
alter table public.tcc_orders add column if not exists customer_visit_number integer, add column if not exists customer_visit_type text;

create or replace function public.tcc_recompute_customer_visits(p_phone text)
returns void language plpgsql security definer set search_path to 'public','pg_temp' as $$
begin
 if p_phone is null or p_phone !~ '^[0-9]{10}$' then return; end if;
 perform pg_advisory_xact_lock(hashtextextended(p_phone,0));
 with ordered as (
  select o.id,o.created_at,lag(o.created_at) over(order by o.created_at,o.id) previous_at
  from public.tcc_orders o
  where public.tcc_normalize_phone(o.customer_phone)=p_phone and o.archived_at is null
   and (o.status is null or o.status not in ('cancelled','rejected'))
 ), numbered as (
  select id,sum(case when previous_at is null or created_at-previous_at>=interval '4 hours' then 1 else 0 end)
   over(order by created_at,id rows unbounded preceding)::integer visit_number from ordered
 )
 update public.tcc_orders o set customer_visit_number=n.visit_number,
  customer_visit_type=case when n.visit_number=1 then 'new' else 'returning' end
 from numbered n where o.id=n.id and (o.customer_visit_number is distinct from n.visit_number
  or o.customer_visit_type is distinct from case when n.visit_number=1 then 'new' else 'returning' end);
 update public.tcc_orders o set customer_visit_number=null,customer_visit_type=null
 where public.tcc_normalize_phone(o.customer_phone)=p_phone
  and (o.archived_at is not null or o.status in ('cancelled','rejected'))
  and (o.customer_visit_number is not null or o.customer_visit_type is not null);
end; $$;

create or replace function public.tcc_order_visit_recompute_trigger()
returns trigger language plpgsql security definer set search_path to 'public','pg_temp' as $$
declare old_phone text; new_phone text;
begin
 if tg_op<>'INSERT' then old_phone:=public.tcc_normalize_phone(old.customer_phone); end if;
 if tg_op<>'DELETE' then new_phone:=public.tcc_normalize_phone(new.customer_phone); end if;
 if old_phone ~ '^[0-9]{10}$' then perform public.tcc_recompute_customer_visits(old_phone); end if;
 if new_phone ~ '^[0-9]{10}$' and new_phone is distinct from old_phone then
  perform public.tcc_recompute_customer_visits(new_phone);
 elsif tg_op='INSERT' and new_phone ~ '^[0-9]{10}$' then
  perform public.tcc_recompute_customer_visits(new_phone);
 end if;
 return coalesce(new,old);
end; $$;

drop trigger if exists tcc_orders_recompute_customer_visits on public.tcc_orders;
create trigger tcc_orders_recompute_customer_visits after insert or update of customer_phone,created_at,status,archived_at
on public.tcc_orders for each row execute function public.tcc_order_visit_recompute_trigger();
create index if not exists tcc_orders_customer_visit_idx on public.tcc_orders(customer_visit_number,created_at) where archived_at is null;

do $$ declare r record; begin
 for r in select distinct public.tcc_normalize_phone(customer_phone) phone from public.tcc_orders
  where public.tcc_normalize_phone(customer_phone) ~ '^[0-9]{10}$'
 loop perform public.tcc_recompute_customer_visits(r.phone); end loop;
end; $$;

-- Analytics now groups order rows by the persisted four-hour visit number.
create or replace function public.tcc_reports_analytics(p_from_date date default null,p_to_date date default null)
returns jsonb language sql stable security definer set search_path to 'public','pg_temp' as $function$
with orders as (
 select o.id,o.order_number,o.customer_name,public.tcc_normalize_phone(o.customer_phone) phone,o.total,o.created_at,o.table_number,o.items,
  o.created_at at time zone 'Asia/Kolkata' local_ts,o.customer_visit_number visit_number
 from public.tcc_orders o where o.archived_at is null and (o.status is null or o.status not in ('cancelled','rejected'))
), identified as (select * from orders where phone ~ '^[0-9]{10}$' and visit_number is not null),
visit as (
 select phone,visit_number,min(local_ts) visit_start,to_char(min(local_ts),'YYYY-MM-DD') visit_date,count(*)::bigint order_count,sum(total)::numeric spend,
  jsonb_agg(jsonb_build_object('order_number',order_number,'time',local_ts,'table',table_number,'total',total,
   'products',(select coalesce(jsonb_agg(jsonb_build_object('name',coalesce(nullif(x.value->>'name',''),'Unnamed product'),'quantity',coalesce(nullif(x.value->>'quantity','')::text,'1'))),'[]'::jsonb)
   from jsonb_array_elements(coalesce(items,'[]'::jsonb)) x(value) where lower(coalesce(x.value->>'item_status',''))<>'cancelled')) order by local_ts) order_details,
  array_remove(array_agg(distinct table_number),null) tables
 from identified group by phone,visit_number
), customers as (
 select i.phone,coalesce((array_agg(nullif(btrim(i.customer_name),'') order by i.created_at desc)
  filter(where nullif(btrim(i.customer_name),'') is not null and btrim(i.customer_name)<>'Guest'))[1],'Guest') name,
  count(*)::bigint orders,sum(i.total)::numeric spend,min(i.created_at) first_order,max(i.created_at) last_order,count(distinct i.visit_number)::bigint visit_count,
  (select coalesce(jsonb_agg(jsonb_build_object('date',v.visit_date,'visit_number',v.visit_number,'visit_start',v.visit_start,'orders',v.order_count,'spend',v.spend,'tables',to_jsonb(v.tables),'order_details',v.order_details) order by v.visit_number desc),'[]'::jsonb) from visit v where v.phone=i.phone) visits,
  (select coalesce(jsonb_agg(jsonb_build_object('name',p.name,'quantity',p.qty) order by p.qty desc),'[]'::jsonb) from (
   select coalesce(nullif(btrim(x.value->>'name'),''),'Unnamed product') name,
    sum(case when coalesce(x.value->>'quantity','') ~ '^[0-9]+([.][0-9]+)?$' then (x.value->>'quantity')::numeric else 1 end) qty
   from identified oi cross join lateral jsonb_array_elements(coalesce(oi.items,'[]'::jsonb)) x(value)
   where oi.phone=i.phone and lower(coalesce(x.value->>'item_status',''))<>'cancelled'
   group by 1 order by 2 desc limit 5) p) favourites
 from identified i group by i.phone
), ranged as (
 select * from orders where (p_from_date is null or local_ts::date>=p_from_date) and (p_to_date is null or local_ts::date<=p_to_date)
), ranged_identified as (select * from ranged where phone ~ '^[0-9]{10}$' and visit_number is not null),
period_visits as (
 select v.phone,v.visit_number from visit v where (p_from_date is null or v.visit_start::date>=p_from_date) and (p_to_date is null or v.visit_start::date<=p_to_date)
), period_counts as (select phone,count(*)::bigint visits from period_visits group by phone),
prod as (
 select coalesce(nullif(btrim(x.value->>'name'),''),'Unnamed product') name,
  sum(case when coalesce(x.value->>'quantity','') ~ '^[0-9]+([.][0-9]+)?$' then (x.value->>'quantity')::numeric else 1 end) quantity,
  count(distinct r.id)::bigint orders,
  sum((case when coalesce(x.value->>'quantity','') ~ '^[0-9]+([.][0-9]+)?$' then (x.value->>'quantity')::numeric else 1 end)*
      (case when coalesce(x.value->>'unit_price','') ~ '^[0-9]+([.][0-9]+)?$' then (x.value->>'unit_price')::numeric else 0 end)) sales
 from ranged r cross join lateral jsonb_array_elements(coalesce(r.items,'[]'::jsonb)) x(value)
 where lower(coalesce(x.value->>'item_status',''))<>'cancelled' group by 1
), weekday as (select extract(isodow from local_ts)::int dow,to_char(local_ts,'FMDay') weekday_name,count(*)::bigint orders,sum(total)::numeric sales from ranged group by 1,2),
hourly as (select extract(isodow from local_ts)::int dow,to_char(local_ts,'FMDay') weekday_name,extract(hour from local_ts)::int hour_num,count(*)::bigint orders,sum(total)::numeric sales from ranged group by 1,2,3)
select jsonb_build_object(
 'sales',coalesce((select sum(total) from ranged),0),'orders',(select count(*) from ranged),
 'unique_customers',(select count(distinct phone) from ranged_identified),
 'customers',coalesce((select jsonb_agg(jsonb_build_object('phone',c.phone,'name',c.name,'orders',c.orders,'spend',c.spend,
  'average_visit_value',round(c.spend/nullif(c.visit_count,0),2),'first_order',c.first_order,'last_order',c.last_order,
  'visit_count',c.visit_count,'favourite_products',c.favourites,'visits',c.visits) order by c.spend desc) from customers c),'[]'::jsonb),
 'total_visits_in_period',(select count(*) from period_visits),
 'average_visit_value',round((select coalesce(sum(v.spend),0) from visit v where (p_from_date is null or v.visit_start::date>=p_from_date) and (p_to_date is null or v.visit_start::date<=p_to_date))/nullif((select count(*) from period_visits),0),2),
 'one_time_customers_in_period',(select count(*) from period_counts where visits=1),
 'repeat_customers_in_period',(select count(*) from period_counts where visits>1),
 'new_customers_in_period',(select count(distinct phone) from period_visits where visit_number=1),
 'returning_customers_in_period',(select count(distinct phone) from period_visits where visit_number>1),
 'products',coalesce((select jsonb_agg(jsonb_build_object('name',name,'quantity',quantity,'orders',orders,'sales',sales) order by sales desc) from prod),'[]'::jsonb),
 'weekday_sales',coalesce((select jsonb_agg(jsonb_build_object('dow',dow,'day',weekday_name,'orders',orders,'sales',sales) order by dow) from weekday),'[]'::jsonb),
 'weekday_hours',coalesce((select jsonb_agg(jsonb_build_object('dow',dow,'day',weekday_name,'hour',hour_num,'orders',orders,'sales',sales) order by dow,hour_num) from hourly),'[]'::jsonb),
 'peak_hour',(select jsonb_build_object('hour',hour_num,'orders',orders,'sales',sales) from (select hour_num,sum(orders)::bigint orders,sum(sales)::numeric sales from hourly group by hour_num order by sum(orders) desc,hour_num limit 1) p)
); $function$;

create or replace function public.tcc_customer_directory_summary()
returns table(phone text,name text,orders bigint,spend numeric,first_order timestamptz,last_order timestamptz,days text[],visit_days bigint)
language sql stable security definer set search_path to 'public','pg_temp' as $$
 select c.phone,c.name,c.orders,c.spend,c.first_order,c.last_order,
  array(select distinct v->>'date' from jsonb_array_elements(c.visits) v order by 1),c.visit_count
 from (select x->>'phone' phone,x->>'name' name,(x->>'orders')::bigint orders,(x->>'spend')::numeric spend,
  (x->>'first_order')::timestamptz first_order,(x->>'last_order')::timestamptz last_order,
  (x->>'visit_count')::bigint visit_count,x->'visits' visits
  from jsonb_array_elements(coalesce(public.tcc_reports_analytics(null,null)->'customers','[]'::jsonb)) x) c
 order by c.spend desc;
$$;
