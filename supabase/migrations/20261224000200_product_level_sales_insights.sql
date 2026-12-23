create or replace function public.tcc_reports_product_insights(p_from_date date default null,p_to_date date default null)
returns jsonb language sql stable security definer set search_path to 'public','pg_temp'
as $function$
with ranged as (
 select o.id,o.created_at at time zone 'Asia/Kolkata' local_ts,o.items
 from public.tcc_orders o
 where o.archived_at is null and (o.status is null or o.status not in ('cancelled','rejected'))
 and (p_from_date is null or (o.created_at at time zone 'Asia/Kolkata')::date>=p_from_date)
 and (p_to_date is null or (o.created_at at time zone 'Asia/Kolkata')::date<=p_to_date)
), item_rows as (
 select r.id,r.local_ts,coalesce(nullif(btrim(x.value->>'name'),''),'Unnamed product') name,
 case when coalesce(x.value->>'quantity','') ~ '^[0-9]+([.][0-9]+)?$' then (x.value->>'quantity')::numeric else 1 end qty,
 case when coalesce(x.value->>'unit_price','') ~ '^[0-9]+([.][0-9]+)?$' then (x.value->>'unit_price')::numeric else 0 end unit_price
 from ranged r cross join lateral jsonb_array_elements(coalesce(r.items,'[]'::jsonb)) x(value)
 where lower(coalesce(x.value->>'item_status',''))<>'cancelled'
), totals as (
 select name,sum(qty) units,count(distinct id)::bigint orders,sum(qty*unit_price)::numeric sales,
 sum(qty*unit_price)/nullif(sum(qty),0) avg_unit_price,
 sum(qty)/nullif(count(distinct id),0) avg_units_per_order
 from item_rows group by name
), by_day as (
 select name,extract(isodow from local_ts)::int dow,to_char(local_ts,'FMDay') weekday_name,sum(qty) units,
 count(distinct id)::bigint orders,sum(qty*unit_price)::numeric sales
 from item_rows group by name,1,2,3
), by_hour as (
 select name,extract(hour from local_ts)::int hour_num,sum(qty) units,count(distinct id)::bigint orders,
 sum(qty*unit_price)::numeric sales from item_rows group by name,1
), products as (
 select t.*,
 (select jsonb_agg(jsonb_build_object('dow',d.dow,'day',d.weekday_name,'units',d.units,'orders',d.orders,'sales',d.sales) order by d.dow) from by_day d where d.name=t.name) weekday_sales,
 (select jsonb_agg(jsonb_build_object('hour',h.hour_num,'units',h.units,'orders',h.orders,'sales',h.sales) order by h.hour_num) from by_hour h where h.name=t.name) hourly_sales,
 (select jsonb_agg(jsonb_build_object('dow',d.dow,'day',d.weekday_name,'units',d.units,'orders',d.orders,'sales',d.sales) order by d.units desc,d.sales desc) from (select * from by_day where name=t.name order by units desc,sales desc limit 3) d) best_days,
 (select jsonb_build_object('hour',h.hour_num,'units',h.units,'orders',h.orders,'sales',h.sales) from by_hour h where h.name=t.name order by h.units desc,h.sales desc limit 1) peak_hour
 from totals t
)
select jsonb_build_object('products',coalesce((select jsonb_agg(jsonb_build_object('name',name,'quantity',units,'orders',orders,'sales',sales,'avg_unit_price',avg_unit_price,'avg_units_per_order',avg_units_per_order,'weekday_sales',weekday_sales,'hourly_sales',hourly_sales,'best_days',best_days,'peak_hour',peak_hour) order by units desc,sales desc) from products),'[]'::jsonb));
$function$;
revoke all on function public.tcc_reports_product_insights(date,date) from public, anon, authenticated;
grant execute on function public.tcc_reports_product_insights(date,date) to service_role;
