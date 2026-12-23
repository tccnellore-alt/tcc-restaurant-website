create or replace function public.tcc_reports_analytics(p_from_date date default null, p_to_date date default null)
returns jsonb
language sql
stable
security definer
set search_path to 'public','pg_temp'
as $function$
with all_orders as (
  select o.id,o.customer_name,public.tcc_normalize_phone(o.customer_phone) phone,o.total,o.status,o.created_at,
         o.table_number,o.items,
         (o.created_at at time zone 'Asia/Kolkata') local_ts,
         to_char(o.created_at at time zone 'Asia/Kolkata','YYYY-MM-DD') order_day
  from public.tcc_orders o
  where o.archived_at is null and (o.status is null or o.status not in ('cancelled','rejected'))
), identified as (
  select * from all_orders where phone ~ '^[0-9]{10}$'
), visit_rows as (
  select phone,order_day,min(local_ts) first_time,count(*)::bigint orders,
         sum(total)::numeric spend,
         array_agg(distinct table_number) filter(where table_number is not null) tables,
         jsonb_agg(jsonb_build_object('order_number',id,'time',local_ts,'table',table_number,'total',total,
           'products',(select coalesce(jsonb_agg(jsonb_build_object('name',coalesce(nullif(btrim(i->>'name'),''),'Unnamed product'),'quantity',case when coalesce(i->>'quantity','') ~ '^[0-9]+$' then (i->>'quantity')::int else 1 end)), '[]'::jsonb)
                       from jsonb_array_elements(coalesce(items,'[]'::jsonb)) i
                       where lower(coalesce(i->>'item_status',''))<>'cancelled')
         ) order by local_ts) orders_detail
  from identified group by phone,order_day
), customer_rollup as (
  select i.phone,
    coalesce((array_agg(nullif(btrim(i.customer_name),'') order by i.created_at desc) filter(where nullif(btrim(i.customer_name),'') is not null and btrim(i.customer_name)<>'Guest'))[1],'Guest') name,
    count(*)::bigint orders,sum(i.total)::numeric spend,min(i.created_at) first_order,max(i.created_at) last_order,
    count(distinct i.order_day)::bigint visits,
    (select coalesce(jsonb_agg(jsonb_build_object('date',v.order_day,'orders',v.orders,'spend',v.spend,'tables',coalesce(to_jsonb(v.tables),'[]'::jsonb),'orders_detail',v.orders_detail) order by v.order_day desc),'[]'::jsonb) from visit_rows v where v.phone=i.phone) visit_history
  from identified i group by i.phone
), range_orders as (
  select * from all_orders
  where (p_from_date is null or local_ts::date>=p_from_date)
    and (p_to_date is null or local_ts::date<=p_to_date)
), valid_range as (
  select * from range_orders
), products as (
  select coalesce(nullif(btrim(it->>'name'),''),'Unnamed product') name,
    sum(case when coalesce(it->>'quantity','') ~ '^[0-9]+([.][0-9]+)?$' then (it->>'quantity')::numeric else 1 end) quantity,
    count(distinct r.id)::bigint orders,
    sum((case when coalesce(it->>'quantity','') ~ '^[0-9]+([.][0-9]+)?$' then (it->>'quantity')::numeric else 1 end) *
        (case when coalesce(it->>'unit_price','') ~ '^[0-9]+([.][0-9]+)?$' then (it->>'unit_price')::numeric else 0 end +
         coalesce((select sum(case when coalesce(a->>'price','') ~ '^[0-9]+([.][0-9]+)?$' then (a->>'price')::numeric else 0 end) from jsonb_array_elements(coalesce(it->'addons','[]'::jsonb)) a),0))) sales
  from valid_range r cross join lateral jsonb_array_elements(coalesce(r.items,'[]'::jsonb)) it
  where lower(coalesce(it->>'item_status',''))<>'cancelled'
  group by 1
), weekdays as (
  select extract(isodow from local_ts)::int dow,to_char(local_ts,'FMDay') day,
         count(*)::bigint orders,sum(total)::numeric sales
  from valid_range group by 1,2
), hourly as (
  select extract(isodow from local_ts)::int dow,to_char(local_ts,'FMDay') day,extract(hour from local_ts)::int hour,
         count(*)::bigint orders,sum(total)::numeric sales
  from valid_range group by 1,2,3
), visit_counts as (
  select phone,count(*)::bigint visits from visit_rows group by phone
)
select jsonb_build_object(
 'sales',coalesce((select sum(total) from valid_range),0),
 'orders',(select count(*) from valid_range),
 'unique_customers',(select count(distinct phone) from valid_range where phone ~ '^[0-9]{10}$'),
 'customers',coalesce((select jsonb_agg(jsonb_build_object('phone',c.phone,'name',c.name,'orders',c.orders,'spend',c.spend,'first_order',c.first_order,'last_order',c.last_order,'visit_count',c.visits,'aov',case when c.visits>0 then round(c.spend/c.visits,2) else 0 end,'favourite_products',(select coalesce(jsonb_agg(jsonb_build_object('name',p.name,'quantity',p.qty) order by p.qty desc),'[]'::jsonb) from (select coalesce(nullif(btrim(it->>'name'),''),'Unnamed product') name,sum(case when coalesce(it->>'quantity','') ~ '^[0-9]+([.][0-9]+)?$' then (it->>'quantity')::numeric else 1 end) qty from identified oi cross join lateral jsonb_array_elements(coalesce(oi.items,'[]'::jsonb)) it where oi.phone=c.phone and lower(coalesce(it->>'item_status',''))<>'cancelled' group by 1 order by 2 desc limit 5) p),'visits',c.visit_history) order by c.spend desc) from customer_rollup c),'[]'::jsonb),
 'total_visits',(select count(*) from visit_rows),
 'one_time_customers',(select count(*) from visit_counts where visits=1),
 'repeat_customers',(select count(*) from visit_counts where visits>1),
 'new_customers_in_period',(select count(*) from customer_rollup c where c.first_order::date >= coalesce(p_from_date,'0001-01-01') and c.first_order::date <= coalesce(p_to_date,'9999-12-31')),
 'returning_customers_in_period',(select count(distinct r.phone) from identified r where (p_from_date is null or r.local_ts::date between p_from_date and coalesce(p_to_date,'9999-12-31')) and r.phone in (select phone from identified where p_from_date is not null and local_ts::date<p_from_date)),
 'products',coalesce((select jsonb_agg(jsonb_build_object('name',name,'quantity',quantity,'orders',orders,'sales',sales) order by sales desc) from products),'[]'::jsonb),
 'weekday_sales',coalesce((select jsonb_agg(jsonb_build_object('dow',dow,'day',day,'orders',orders,'sales',sales) order by dow) from weekdays),'[]'::jsonb),
 'weekday_hours',coalesce((select jsonb_agg(jsonb_build_object('dow',dow,'day',day,'hour',hour,'orders',orders,'sales',sales) order by dow,hour) from hourly),'[]'::jsonb),
 'peak_hour',(select jsonb_build_object('hour',hour,'orders',orders,'sales',sales) from (select hour,sum(orders)::bigint orders,sum(sales)::numeric sales from hourly group by hour order by sum(orders) desc,hour limit 1) peak)
);
$function$;
