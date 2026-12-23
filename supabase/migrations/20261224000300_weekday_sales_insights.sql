create or replace function public.tcc_reports_weekday_insights(p_from_date date default null,p_to_date date default null)
returns jsonb language sql stable security definer set search_path to 'public','pg_temp'
as $function$
with ranged as (
 select o.id,o.total,public.tcc_normalize_phone(o.customer_phone) phone,
 o.created_at at time zone 'Asia/Kolkata' local_ts,
 extract(isodow from o.created_at at time zone 'Asia/Kolkata')::int dow,
 to_char(o.created_at at time zone 'Asia/Kolkata','FMDay') weekday_name,
 o.items
 from public.tcc_orders o
 where o.archived_at is null and (o.status is null or o.status not in ('cancelled','rejected'))
 and (p_from_date is null or (o.created_at at time zone 'Asia/Kolkata')::date>=p_from_date)
 and (p_to_date is null or (o.created_at at time zone 'Asia/Kolkata')::date<=p_to_date)
), item_rows as (
 select r.id,r.dow,coalesce(nullif(btrim(x.value->>'name'),''),'Unnamed product') product,
 case when coalesce(x.value->>'quantity','') ~ '^[0-9]+([.][0-9]+)?$' then (x.value->>'quantity')::numeric else 1 end qty,
 case when coalesce(x.value->>'unit_price','') ~ '^[0-9]+([.][0-9]+)?$' then (x.value->>'unit_price')::numeric else 0 end price
 from ranged r cross join lateral jsonb_array_elements(coalesce(r.items,'[]'::jsonb)) x(value)
 where lower(coalesce(x.value->>'item_status',''))<>'cancelled'
), day_totals as (
 select dow,weekday_name,count(*)::bigint orders,sum(total)::numeric sales,
 count(distinct nullif(phone,''))::bigint customers,
 round(avg(total)::numeric,2) aov,
 min(local_ts) first_order,max(local_ts) last_order
 from ranged group by dow,weekday_name
), hours as (
 select dow,extract(hour from local_ts)::int hour_num,count(*)::bigint orders,sum(total)::numeric sales
 from ranged group by dow,2
), products as (
 select dow,product,sum(qty) units,sum(qty*price)::numeric sales,count(distinct id)::bigint orders
 from item_rows group by dow,product
), day_json as (
 select d.*,
 (select round(avg(v.visit_spend),2) from (select sum(r.total)::numeric visit_spend from ranged r where r.dow=d.dow and r.phone ~ '^[0-9]{10}
 (select jsonb_agg(jsonb_build_object('hour',h.hour_num,'orders',h.orders,'sales',h.sales) order by h.hour_num) from hours h where h.dow=d.dow) hourly,
 (select jsonb_build_object('hour',h.hour_num,'orders',h.orders,'sales',h.sales) from hours h where h.dow=d.dow order by h.orders desc,h.hour_num limit 1) peak_hour,
 (select jsonb_agg(jsonb_build_object('name',p.product,'units',p.units,'orders',p.orders,'sales',p.sales) order by p.units desc,p.sales desc) from (select * from products where dow=d.dow order by units desc,sales desc limit 5) p) top_products,
 (select jsonb_agg(jsonb_build_object('name',p.product,'units',p.units,'orders',p.orders,'sales',p.sales) order by p.units desc,p.sales desc) from products p where p.dow=d.dow) all_products
 from day_totals d
)
select jsonb_build_object('days',coalesce((select jsonb_agg(jsonb_build_object('dow',dow,'day',weekday_name,'orders',orders,'sales',sales,'customers',customers,'average_visit_value',avg_visit_value,'first_order',first_order,'last_order',last_order,'hourly',hourly,'peak_hour',peak_hour,'top_products',top_products,'products',all_products) order by dow) from day_json),'[]'::jsonb));
$function$;
revoke all on function public.tcc_reports_weekday_insights(date,date) from public, anon, authenticated;
grant execute on function public.tcc_reports_weekday_insights(date,date) to service_role;
 group by r.phone,(r.local_ts)::date) v) avg_visit_value,
 (select jsonb_agg(jsonb_build_object('hour',h.hour_num,'orders',h.orders,'sales',h.sales) order by h.hour_num) from hours h where h.dow=d.dow) hourly,
 (select jsonb_build_object('hour',h.hour_num,'orders',h.orders,'sales',h.sales) from hours h where h.dow=d.dow order by h.orders desc,h.hour_num limit 1) peak_hour,
 (select jsonb_agg(jsonb_build_object('name',p.product,'units',p.units,'orders',p.orders,'sales',p.sales) order by p.units desc,p.sales desc) from (select * from products where dow=d.dow order by units desc,sales desc limit 5) p) top_products,
 (select jsonb_agg(jsonb_build_object('name',p.product,'units',p.units,'orders',p.orders,'sales',p.sales) order by p.units desc,p.sales desc) from products p where p.dow=d.dow) all_products
 from day_totals d
)
select jsonb_build_object('days',coalesce((select jsonb_agg(jsonb_build_object('dow',dow,'day',weekday_name,'orders',orders,'sales',sales,'customers',customers,'aov',aov,'first_order',first_order,'last_order',last_order,'hourly',hourly,'peak_hour',peak_hour,'top_products',top_products,'products',all_products) order by dow) from day_json),'[]'::jsonb));
$function$;
revoke all on function public.tcc_reports_weekday_insights(date,date) from public, anon, authenticated;
grant execute on function public.tcc_reports_weekday_insights(date,date) to service_role;
