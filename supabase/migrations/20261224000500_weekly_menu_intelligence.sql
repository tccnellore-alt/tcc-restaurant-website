-- Weekly product intelligence: normalize confirmed historical product renames and define new products by first sale in the last 7 India-local days.
create or replace function public.tcc_reports_menu_intelligence(p_from_date date default null,p_to_date date default null)
returns jsonb language sql stable security definer set search_path to 'public','pg_temp'
as $function$
with params as (
 select p_from_date from_date,p_to_date to_date,
 case when p_from_date is not null and p_to_date is not null then p_from_date-(p_to_date-p_from_date+1) else null end previous_from,
 case when p_from_date is not null and p_to_date is not null then p_from_date-1 else null end previous_to,
 (now() at time zone 'Asia/Kolkata')::date today_local
), source_orders as (
 select o.id,(o.created_at at time zone 'Asia/Kolkata')::date local_date,o.items from public.tcc_orders o
 where o.archived_at is null and (o.status is null or o.status not in ('cancelled','rejected'))
), item_rows as (
 select r.id,r.local_date,coalesce(nullif(btrim(x.value->>'category'),''),nullif(btrim(x.value->>'section'),''),'Uncategorised') category,
 case btrim(coalesce(x.value->>'name',''))
  when 'Roasted Broccoli AOP' then 'Broccoli AOP'
  when 'Penne Alfredo ✦ TCC SPECIAL' then 'Penne Alfredo'
  when 'Moist Chocolate Slice ✦ TCC SPECIAL' then 'Moist Chocolate Slice'
  when 'Hot Chocolate ✦ TCC SPECIAL' then 'Hot Chocolate'
  when 'Mocha ✦ TCC SPECIAL' then 'Mocha'
  when 'Penne Arrabbiata ✦ TCC SPECIAL' then 'Penne Arrabbiata'
  when 'DAVIDOFF COFFEE' then 'DAVIDOFF Fine Aroma'
  else coalesce(nullif(btrim(x.value->>'name'),''),'Unnamed product')
 end name,
 case when coalesce(x.value->>'quantity','') ~ '^[0-9]+([.][0-9]+)?$' then (x.value->>'quantity')::numeric else 1 end units,
 case when coalesce(x.value->>'unit_price','') ~ '^[0-9]+([.][0-9]+)?$' then (x.value->>'unit_price')::numeric else 0 end unit_price
 from source_orders r cross join lateral jsonb_array_elements(coalesce(r.items,'[]'::jsonb)) x(value)
 where lower(coalesce(x.value->>'item_status',''))<>'cancelled'
), product_history as (
 select category,name,sum(units) lifetime_units,min(local_date) first_sale,max(local_date) last_sale from item_rows group by category,name
), current_products as (
 select i.category,i.name,sum(i.units) units,count(distinct i.id)::bigint orders,sum(i.units*i.unit_price)::numeric sales
 from item_rows i cross join params p where (p.from_date is null or i.local_date>=p.from_date) and (p.to_date is null or i.local_date<=p.to_date) group by i.category,i.name
), previous_products as (
 select i.category,i.name,sum(i.units) units,count(distinct i.id)::bigint orders,sum(i.units*i.unit_price)::numeric sales
 from item_rows i cross join params p where p.previous_from is not null and i.local_date between p.previous_from and p.previous_to group by i.category,i.name
), product_comparison as (
 select h.category,h.name,coalesce(c.units,0)::numeric current_units,coalesce(c.orders,0)::bigint current_orders,coalesce(c.sales,0)::numeric current_sales,
 coalesce(pr.units,0)::numeric previous_units,coalesce(pr.orders,0)::bigint previous_orders,coalesce(pr.sales,0)::numeric previous_sales,
 h.lifetime_units,h.first_sale,h.last_sale,
 case when p.previous_from is null then 'no_comparison'
 when coalesce(c.units,0)=0 and coalesce(pr.units,0)>0 then 'inactive'
 when h.first_sale between p.today_local-6 and p.today_local and coalesce(c.units,0)>0 then 'new'
 when coalesce(pr.units,0)=0 and coalesce(c.units,0)>0 then 'emerging'
 when coalesce(c.units,0)>coalesce(pr.units,0) then 'growing'
 when coalesce(c.units,0)<coalesce(pr.units,0) then 'declining' else 'steady' end movement,
 case when coalesce(pr.units,0)>0 then round((coalesce(c.units,0)-pr.units)/pr.units*100,1) else null end change_percent
 from product_history h left join current_products c using(category,name) left join previous_products pr using(category,name) cross join params p
), category_totals as (
 select category,sum(current_units)::numeric units,sum(current_orders)::bigint orders,sum(current_sales)::numeric sales,
 sum(previous_units)::numeric previous_units,sum(previous_sales)::numeric previous_sales
 from product_comparison where current_units>0 or previous_units>0 group by category
), totals as (select coalesce(sum(current_sales),0)::numeric total_sales from product_comparison)
select jsonb_build_object(
 'comparison',case when p.previous_from is null then null else jsonb_build_object('from',p.previous_from,'to',p.previous_to) end,
 'categories',coalesce((select jsonb_agg(jsonb_build_object('category',c.category,'units',c.units,'orders',c.orders,'sales',c.sales,'sales_share',case when t.total_sales>0 then round(c.sales/t.total_sales*100,1) else 0 end,'previous_units',c.previous_units,'previous_sales',c.previous_sales,'sales_change_percent',case when c.previous_sales>0 then round((c.sales-c.previous_sales)/c.previous_sales*100,1) else null end) order by c.sales desc,c.units desc) from category_totals c cross join totals t),'[]'::jsonb),
 'products',coalesce((select jsonb_agg(jsonb_build_object('category',category,'name',name,'units',current_units,'orders',current_orders,'sales',current_sales,'previous_units',previous_units,'previous_orders',previous_orders,'previous_sales',previous_sales,'change_percent',change_percent,'first_sale',first_sale,'last_sale',last_sale,'movement',movement,'lifetime_units',lifetime_units) order by current_sales desc,current_units desc,name) from product_comparison),'[]'::jsonb),
 'summary',jsonb_build_object('growing',(select count(*) from product_comparison where movement='growing'),'declining',(select count(*) from product_comparison where movement='declining'),'inactive',(select count(*) from product_comparison where movement='inactive'),'new',(select count(*) from product_comparison where movement='new'))
) from params p;
$function$;
revoke all on function public.tcc_reports_menu_intelligence(date,date) from public, anon, authenticated;
grant execute on function public.tcc_reports_menu_intelligence(date,date) to service_role;
