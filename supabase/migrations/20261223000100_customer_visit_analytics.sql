create or replace function public.tcc_reports_analytics(p_from_date date default null, p_to_date date default null)
returns jsonb language sql stable security definer
set search_path to 'public','pg_temp'
as $$
with orders as (
 select o.id,o.order_number,o.customer_name,public.tcc_normalize_phone(o.customer_phone) phone,o.total,o.created_at,o.table_number,o.items,
        o.created_at at time zone 'Asia/Kolkata' local_ts,
        to_char(o.created_at at time zone 'Asia/Kolkata','YYYY-MM-DD') visit_date
 from public.tcc_orders o
 where o.archived_at is null and (o.status is null or o.status not in ('cancelled','rejected'))
), identified as (select * from orders where phone ~ '^[0-9]{10}$'),
visit as (
 select phone,visit_date,count(*)::bigint order_count,sum(total)::numeric spend,
        jsonb_agg(jsonb_build_object('order_number',order_number,'time',local_ts,'table',table_number,'total',total,
          'products',(select coalesce(jsonb_agg(jsonb_build_object('name',coalesce(nullif(x.value->>'name',''),'Unnamed product'),'quantity',coalesce(nullif(x.value->>'quantity','')::text,'1'))),'[]'::jsonb)
                      from jsonb_array_elements(coalesce(items,'[]'::jsonb)) x(value)
                      where lower(coalesce(x.value->>'item_status',''))<>'cancelled')
        ) order by local_ts) order_details,
        array_remove(array_agg(distinct table_number),null) tables
 from identified group by phone,visit_date
), customers as (
 select i.phone,
  coalesce((array_agg(nullif(btrim(i.customer_name),'') order by i.created_at desc) filter(where nullif(btrim(i.customer_name),'') is not null and btrim(i.customer_name)<>'Guest'))[1],'Guest') name,
  count(*)::bigint orders,sum(total)::numeric spend,min(created_at) first_order,max(created_at) last_order,
  count(distinct visit_date)::bigint visit_count,
  (select coalesce(jsonb_agg(jsonb_build_object('date',v.visit_date,'orders',v.order_count,'spend',v.spend,'tables',to_jsonb(v.tables),'order_details',v.order_details) order by v.visit_date desc),'[]'::jsonb) from visit v where v.phone=i.phone) visits,
  (select coalesce(jsonb_agg(jsonb_build_object('name',p.name,'quantity',p.qty) order by p.qty desc),'[]'::jsonb)
   from (select coalesce(nullif(btrim(x.value->>'name'),''),'Unnamed product') name,
         sum(case when coalesce(x.value->>'quantity','') ~ '^[0-9]+([.][0-9]+)?$' then (x.value->>'quantity')::numeric else 1 end) qty
         from identified oi cross join lateral jsonb_array_elements(coalesce(oi.items,'[]'::jsonb)) x(value)
         where oi.phone=i.phone and lower(coalesce(x.value->>'item_status',''))<>'cancelled'
         group by 1 order by 2 desc limit 5) p) favourites
 from identified i group by i.phone
), ranged as (
 select * from orders
 where (p_from_date is null or local_ts::date>=p_from_date)
   and (p_to_date is null or local_ts::date<=p_to_date)
), prod as (
 select coalesce(nullif(btrim(x.value->>'name'),''),'Unnamed product') name,
        sum(case when coalesce(x.value->>'quantity','') ~ '^[0-9]+([.][0-9]+)?$' then (x.value->>'quantity')::numeric else 1 end) quantity,
        count(distinct r.id)::bigint orders,
        sum((case when coalesce(x.value->>'quantity','') ~ '^[0-9]+([.][0-9]+)?$' then (x.value->>'quantity')::numeric else 1 end) *
            (case when coalesce(x.value->>'unit_price','') ~ '^[0-9]+([.][0-9]+)?$' then (x.value->>'unit_price')::numeric else 0 end)) sales
 from ranged r cross join lateral jsonb_array_elements(coalesce(r.items,'[]'::jsonb)) x(value)
 where lower(coalesce(x.value->>'item_status',''))<>'cancelled' group by 1
), weekday as (
 select extract(isodow from local_ts)::int dow,to_char(local_ts,'FMDay') as weekday_name,count(*)::bigint orders,sum(total)::numeric sales
 from ranged group by 1,2
), hourly as (
 select extract(isodow from local_ts)::int dow,to_char(local_ts,'FMDay') as weekday_name,extract(hour from local_ts)::int as hour_num,
 count(*)::bigint orders,sum(total)::numeric sales from ranged group by 1,2,3
), counts as (select phone,count(*)::bigint visits from visit group by phone)
select jsonb_build_object(
 'sales',coalesce((select sum(total) from ranged),0),
 'orders',(select count(*) from ranged),
 'unique_customers',(select count(distinct phone) from ranged where phone ~ '^[0-9]{10}$'),
 'customers',coalesce((select jsonb_agg(jsonb_build_object('phone',c.phone,'name',c.name,'orders',c.orders,'spend',c.spend,'average_visit_value',round(c.spend/nullif(c.visit_count,0),2),'first_order',c.first_order,'last_order',c.last_order,'visit_count',c.visit_count,'favourite_products',c.favourites,'visits',c.visits) order by c.spend desc) from customers c),'[]'::jsonb),
 'total_visits',(select count(*) from visit),
 'average_visit_value',round((select coalesce(sum(spend),0) from visit)/nullif((select count(*) from visit),0),2),
 'one_time_customers',(select count(*) from counts where visits=1),
 'repeat_customers',(select count(*) from counts where visits>1),
 'new_customers_in_period',(select count(*) from customers c where (p_from_date is null or c.first_order at time zone 'Asia/Kolkata' >= p_from_date) and (p_to_date is null or c.first_order at time zone 'Asia/Kolkata' < p_to_date+1)),
 'returning_customers_in_period',case when p_from_date is null then 0 else (select count(distinct r.phone) from ranged r where r.phone ~ '^[0-9]{10}
 'products',coalesce((select jsonb_agg(jsonb_build_object('name',name,'quantity',quantity,'orders',orders,'sales',sales) order by sales desc) from prod),'[]'::jsonb),
 'weekday_sales',coalesce((select jsonb_agg(jsonb_build_object('dow',dow,'day',weekday_name,'orders',orders,'sales',sales) order by dow) from weekday),'[]'::jsonb),
 'weekday_hours',coalesce((select jsonb_agg(jsonb_build_object('dow',dow,'day',weekday_name,'hour',hour_num,'orders',orders,'sales',sales) order by dow,hour_num) from hourly),'[]'::jsonb),
 'peak_hour',(select jsonb_build_object('hour',hour_num,'orders',orders,'sales',sales) from (select hour_num,sum(orders)::bigint orders,sum(sales)::numeric sales from hourly group by hour_num order by sum(orders) desc,hour_num limit 1) p)
);
$;
revoke all on function public.tcc_reports_analytics(date,date) from public, anon, authenticated;
grant execute on function public.tcc_reports_analytics(date,date) to service_role;
 and exists(select 1 from identified old where old.phone=r.phone and old.local_ts::date<p_from_date)) end,
 'products',coalesce((select jsonb_agg(jsonb_build_object('name',name,'quantity',quantity,'orders',orders,'sales',sales) order by sales desc) from prod),'[]'::jsonb),
 'weekday_sales',coalesce((select jsonb_agg(jsonb_build_object('dow',dow,'day',weekday_name,'orders',orders,'sales',sales) order by dow) from weekday),'[]'::jsonb),
 'weekday_hours',coalesce((select jsonb_agg(jsonb_build_object('dow',dow,'day',weekday_name,'hour',hour_num,'orders',orders,'sales',sales) order by dow,hour_num) from hourly),'[]'::jsonb),
 'peak_hour',(select jsonb_build_object('hour',hour_num,'orders',orders,'sales',sales) from (select hour_num,sum(orders)::bigint orders,sum(sales)::numeric sales from hourly group by hour_num order by sum(orders) desc,hour_num limit 1) p)
);
$$;
