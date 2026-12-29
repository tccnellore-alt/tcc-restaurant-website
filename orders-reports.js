"use strict";
const API="https://pcxsdypqlavtulidpydn.supabase.co/functions/v1/tcc-orders";
const PUBLIC_KEY="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBjeHNkeXBxbGF2dHVsaWRweWRuIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTQ2NzM3MjcsImV4cCI6MjExMDI0OTcyN30.RJ6Q8gcGbC-cfX93oG-6Y7-YGpNkUCDzkrDioTHgM_A";
const TOKEN_KEY="tccOrderDeskSessionV1",REPORT_CACHE_KEY="tccReportsCacheV1",token=localStorage.getItem(TOKEN_KEY)||"";
let analyticsData=null,salesSummary={sales:0,orders:0,customers:0,products:[]};
const $=id=>document.getElementById(id);
const money=v=>"₹"+Number(v||0).toLocaleString("en-IN",{maximumFractionDigits:0});
const key=d=>d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");
const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const phone=c=>String(c.phone||c.customer_phone||c.mobile||"").replace(/\D/g,"").replace(/^91(?=\d{10}$)/,"");
async function request(action,params={}){
 const url=new URL(API);url.searchParams.set("action",action);Object.entries(params).forEach(([k,v])=>{if(v!==null&&v!==undefined&&v!=="")url.searchParams.set(k,String(v));});
 const res=await fetch(url,{headers:{apikey:PUBLIC_KEY,Authorization:"Bearer "+PUBLIC_KEY,"x-tcc-admin-session":token}});
 const data=await res.json().catch(()=>({}));if(!res.ok)throw new Error(data.error||"Unable to load report data.");return data;
}
function periodParams(){
 const p=$("reportPeriod").value,today=key(new Date());let from=null,to=null;
 if(p==="today")from=today,to=today;
 else if(p==="yesterday"){const d=new Date();d.setDate(d.getDate()-1);from=key(d);to=from;}
 else if(["7","30","90"].includes(p)){const d=new Date();d.setDate(d.getDate()-Number(p)+1);from=key(d);to=today;}
 else if(p==="custom"){from=$("reportFrom").value||null;to=$("reportTo").value||today;}
 return {from,to};
}
function saveReportCache(){try{sessionStorage.setItem(REPORT_CACHE_KEY,JSON.stringify({savedAt:new Date().toISOString(),period:$("reportPeriod").value,from:$("reportFrom").value,to:$("reportTo").value,analyticsData,salesSummary}));}catch(error){console.warn("Could not save report cache",error);}}
function restoreReportCache(){try{const raw=sessionStorage.getItem(REPORT_CACHE_KEY);if(!raw)return false;const cached=JSON.parse(raw);if(!cached||!cached.analyticsData||!cached.salesSummary)return false;if(cached.period){$("reportPeriod").value=cached.period;const custom=cached.period==="custom";$("fromWrap").hidden=!custom;$("toWrap").hidden=!custom;$("reportFrom").value=cached.from||"";$("reportTo").value=cached.to||"";}analyticsData=cached.analyticsData;salesSummary=cached.salesSummary;$("reportError").textContent="";render();$("reportUpdated").textContent="Showing last fetched data · "+(cached.savedAt?new Date(cached.savedAt).toLocaleString("en-IN"):"previous session")+" · Click Fetch Latest Data to refresh.";$("exportProducts").disabled=false;return true;}catch(error){sessionStorage.removeItem(REPORT_CACHE_KEY);return false;}}
async function load(){
 const refresh=$("reportRefresh");refresh.disabled=true;refresh.textContent="Loading…";
 try{
  if(!token)throw new Error("Please sign in from the Order Desk first.");
  const data=await request("report-analytics",periodParams());
  analyticsData=data||{};salesSummary={sales:data.sales||0,orders:data.orders||0,customers:data.unique_customers||0,products:data.products||[]};saveReportCache();$("exportProducts").disabled=false;
  $("reportError").textContent="";render();$("reportUpdated").textContent="Updated "+new Date().toLocaleString("en-IN");loadDashboardCustomers();
 }catch(error){$("reportError").textContent=error.message||"Could not load reports.";if(/sign in|session|login/i.test(error.message||""))localStorage.removeItem(TOKEN_KEY);}
 finally{refresh.disabled=false;refresh.textContent="Fetch Latest Data";}
}
async function loadSalesSummary(){
 const controls=$("reportPeriod");controls.disabled=true;
 try{const data=await request("report-sales-summary",periodParams());salesSummary=data||{sales:0,orders:0,customers:0,products:[]};$("reportError").textContent="";renderSales();$("reportUpdated").textContent="Updated "+new Date().toLocaleString("en-IN");}
 catch(error){$("reportError").textContent=error.message||"Could not load sales summary.";}
 finally{controls.disabled=false;}
}
function renderProducts(){
 const products=[...(salesSummary.products||[])].sort((a,b)=>Number(b.quantity||0)-Number(a.quantity||0)||Number(b.sales||0)-Number(a.sales||0));
 const maxUnits=Math.max(0,...products.map(p=>Number(p.quantity||0)));
 const winners=products.filter(p=>Number(p.quantity||0)===maxUnits&&maxUnits>0);
 const fmtHour=h=>String(Number(h||0)).padStart(2,"0")+":00";
 const dayRows=p=>(p.weekday_sales||[]).slice().sort((a,b)=>Number(b.units||0)-Number(a.units||0));
 const hourlyRows=p=>(p.hourly_sales||[]).slice().sort((a,b)=>Number(b.units||0)-Number(a.units||0));
 const cards=products.map((p,i)=>{
  const best=dayRows(p),hours=hourlyRows(p),peak=p.peak_hour||hours[0],top=best[0];
  const intel=(analyticsData?.menu_intelligence?.products||[]).find(x=>String(x.name||"").trim().toLowerCase()===String(p.name||"").trim().toLowerCase())||{};
  const weekday=best.slice().sort((a,b)=>Number(a.dow)-Number(b.dow));
  const hourBars=hours.slice().sort((a,b)=>Number(a.hour)-Number(b.hour));
  const maxDay=Math.max(1,...weekday.map(d=>Number(d.units||0))),maxHour=Math.max(1,...hourBars.map(d=>Number(d.units||0)));
  const bestDays=(p.best_days||best.slice(0,3)).map(d=>esc(d.day)+" · "+Number(d.units||0)+" units").join("  |  ");
  const isTop=winners.includes(p);
  return '<details class="product-performance-card"'+(i===0?'':'')+'><summary><span class="product-rank">'+String(i+1).padStart(2,"0")+'</span><span class="product-main"><strong>'+esc(p.name||"Unnamed product")+'</strong><small>'+Number(p.orders||0).toLocaleString("en-IN")+' orders · '+Number(p.quantity||0).toLocaleString("en-IN")+' units</small></span><span class="product-revenue"><strong>'+money(p.sales)+'</strong><small>Sales</small></span><span class="product-expand" aria-hidden="true">⌄</span></summary><div class="product-insight-body"><div class="product-mini-kpis"><div><small>Units sold</small><strong>'+Number(p.quantity||0).toLocaleString("en-IN")+'</strong></div><div><small>Orders</small><strong>'+Number(p.orders||0).toLocaleString("en-IN")+'</strong></div><div><small>Avg. units / order</small><strong>'+Number(p.avg_units_per_order||0).toFixed(1)+'</strong></div><div><small>Avg. price / unit</small><strong>'+money(p.avg_unit_price)+'</strong></div></div><div class="product-mini-kpis"><div><small>Category</small><strong>'+esc(intel.category||"Not recorded")+'</strong></div><div><small>Menu movement</small><strong>'+esc(intel.movement||"Not available")+'</strong></div><div><small>Previous-period sales</small><strong>'+money(intel.previous_sales)+'</strong></div><div><small>Previous-period units</small><strong>'+Number(intel.previous_units||0).toLocaleString("en-IN")+'</strong></div><div><small>First sale</small><strong>'+(intel.first_sale?new Date(intel.first_sale+"T12:00:00+05:30").toLocaleDateString("en-IN"):"—")+'</strong></div><div><small>Last sale</small><strong>'+(intel.last_sale?new Date(intel.last_sale+"T12:00:00+05:30").toLocaleDateString("en-IN"):"—")+'</strong></div></div><div class="product-insight-highlights">'+(isTop?'<span class="product-insight-tag">Top seller · '+maxUnits+' units</span>':'')+(top?'<span class="product-insight-tag">Best day · '+esc(top.day)+' ('+Number(top.units||0)+' units)</span>':'')+(peak?'<span class="product-insight-tag">Peak hour · '+fmtHour(peak.hour)+' ('+Number(peak.units||0)+' units)</span>':'')+'</div><div class="product-insight-grid"><section><h3>Performance by day</h3><div class="product-bars">'+weekday.map(d=>'<div class="product-bar-row"><span>'+esc(d.day)+'</span><div class="product-bar-track"><i style="width:'+Math.max(0,Math.min(100,100*Number(d.units||0)/maxDay))+'%"></i></div><b>'+Number(d.units||0)+'</b></div>').join("")+'</div></section><section><h3>Performance by hour</h3><div class="product-bars">'+hourBars.map(d=>'<div class="product-bar-row"><span>'+fmtHour(d.hour)+'</span><div class="product-bar-track"><i style="width:'+Math.max(0,Math.min(100,100*Number(d.units||0)/maxHour))+'%"></i></div><b>'+Number(d.units||0)+'</b></div>').join("")+'</div></section></div><p class="product-best-days">Strongest days: '+(bestDays||"Not enough data")+'</p></div></details>';
 }).join("");
 $("productCards").innerHTML=cards||'<div class="empty-row">No product sales in this period.</div>';
 $("productTopSellers").innerHTML=winners.length?'<strong>Best-selling'+(winners.length>1?' products':' product')+' this period:</strong> '+winners.map(p=>esc(p.name)).join(" · ")+' <span>('+maxUnits+' units each)</span>':'No product sales in this period.';
}
function renderSales(){
 $("rSales").textContent=money(salesSummary.sales);$("rOrders").textContent=Number(salesSummary.orders||0).toLocaleString("en-IN");$("rCustomers").textContent=Number(salesSummary.customers||0).toLocaleString("en-IN");
 renderProducts();
}

function renderMenuIntelligence(){
 const m=analyticsData?.menu_intelligence;
 if(!m)return;
 const products=m.products||[],categories=m.categories||[],summary=m.summary||{};
 const fmtDate=v=>v?new Date(v+"T12:00:00+05:30").toLocaleDateString("en-IN"):"—";
 const pct=v=>v===null||v===undefined?"—":(Number(v)>0?"+":"")+Number(v).toFixed(1)+"%";
 const statusLabel={inactive:"Previously selling · now idle",declining:"Declining",growing:"Growing",new:"New product",emerging:"Emerging",steady:"Steady",no_comparison:"No comparison"};
 const statusTag=s=>'<span class="mi-status '+esc(s)+'">'+esc(statusLabel[s]||s)+'</span>';
 const comparison=m.comparison;
 $("menuComparisonLabel").textContent=comparison?"Comparing "+fmtDate(comparison.from)+"–"+fmtDate(comparison.to)+" with the immediately preceding equal-length period. New products have their first recorded sale in the last 7 days.":"Select a bounded period to compare it with the immediately preceding equal-length period. New products have their first recorded sale in the last 7 days.";
 $("miGrowing").textContent=comparison?Number(summary.growing||0):"—";
 $("miDeclining").textContent=comparison?Number(summary.declining||0):"—";
 $("miInactive").textContent=comparison?Number(summary.inactive||0):"—";
 $("miNew").textContent=Number(summary.new||0);
 $("miCategoryRows").innerHTML=categories.map(x=>{
  const items=x.products||[];
  const productRows=items.map(p=>'<tr><td><strong>'+esc(p.name)+'</strong></td><td class="numeric">'+Number(p.units||0).toLocaleString("en-IN")+'</td><td class="numeric">'+Number(p.orders||0).toLocaleString("en-IN")+'</td><td class="numeric">'+money(p.sales)+'</td><td class="numeric">'+(p.change_percent===null||p.change_percent===undefined?"—":pct(p.change_percent))+'</td><td>'+fmtDate(p.last_sale)+'</td></tr>').join("");
  return '<tr class="mi-category-row"><td colspan="7"><details class="mi-category-details"><summary><span class="mi-category-summary"><strong>'+esc(x.category)+'</strong><span>'+Number(x.product_count||0)+' products</span><span>'+Number(x.units||0).toLocaleString("en-IN")+' units</span><span>'+Number(x.orders||0).toLocaleString("en-IN")+' orders</span><b>'+money(x.sales)+'</b><span>'+Number(x.sales_share||0).toFixed(1)+'% share</span><span>'+pct(x.sales_change_percent)+'</span></span></summary><div class="mi-category-expanded"><div class="mi-category-metrics"><article><small>Average order value</small><strong>'+money(x.average_order_value)+'</strong></article><article><small>Average selling price / unit</small><strong>'+money(x.average_unit_price)+'</strong></article><article><small>Previous-period units</small><strong>'+Number(x.previous_units||0).toLocaleString("en-IN")+'</strong></article><article><small>Previous-period sales</small><strong>'+money(x.previous_sales)+'</strong></article></div><p class="mi-category-top">'+(x.top_product?'<strong>Top product:</strong> '+esc(x.top_product)+' · '+Number(x.top_product_units||0)+' units':'No top product in this period')+'</p><div class="simple-table-wrap"><table class="simple-table"><thead><tr><th>Product</th><th class="numeric">Units</th><th class="numeric">Orders</th><th class="numeric">Sales</th><th class="numeric">Change</th><th>Last sold</th></tr></thead><tbody>'+ (productRows||'<tr><td colspan="6" class="empty-row">No product sales recorded.</td></tr>')+'</tbody></table></div></div></details></td></tr>';
 }).join("")||'<tr><td class="empty-row" colspan="7">No category sales found.</td></tr>';
 const attention=products.filter(x=>["inactive","declining","new","emerging"].includes(x.movement)).sort((a,b)=>({inactive:0,declining:1,new:2,emerging:3}[a.movement]-({inactive:0,declining:1,new:2,emerging:3}[b.movement]))||Number(b.previous_units||0)-Number(a.previous_units||0));
 const actions={inactive:"Check availability, visibility and pricing; consider pausing",declining:"Review price, quality and placement; test an enhancement",new:"Monitor launch performance and collect feedback",emerging:"Promote carefully and monitor repeat demand"};
 $("miAttentionRows").innerHTML=attention.map(x=>'<tr><td><strong>'+esc(x.name)+'</strong></td><td>'+esc(x.category)+'</td><td>'+statusTag(x.movement)+'</td><td>'+esc(actions[x.movement]||"Review")+'</td><td class="numeric">'+Number(x.units||0)+'</td><td class="numeric">'+Number(x.previous_units||0)+'</td><td class="numeric">'+pct(x.change_percent)+'</td><td>'+fmtDate(x.last_sale)+'</td></tr>').join("")||'<tr><td class="empty-row" colspan="8">No products currently need attention in this comparison.</td></tr>';
 const best=products.filter(x=>Number(x.units||0)>0).sort((a,b)=>Number(b.units||0)-Number(a.units||0)||Number(b.sales||0)-Number(a.sales||0)).slice(0,30);
 $("miBestRows").innerHTML=best.map(x=>'<tr><td><strong>'+esc(x.name)+'</strong></td><td>'+esc(x.category)+'</td><td class="numeric">'+Number(x.units||0)+'</td><td class="numeric">'+Number(x.orders||0)+'</td><td class="numeric">'+money(x.sales)+'</td><td>'+fmtDate(x.first_sale)+'</td></tr>').join("")||'<tr><td class="empty-row" colspan="6">No product sales found.</td></tr>';
 $("exportMenuIntelligence").disabled=false;
}
function addReportSearch(){
 document.querySelectorAll('.report-accordion').forEach(section=>{
  const panel=section.querySelector('.simple-panel');
  if(!panel||panel.querySelector('.report-search-tools'))return;
  const tools=document.createElement('div');tools.className='report-search-tools';
  const input=document.createElement('input');input.type='search';input.placeholder='Search within this report…';input.setAttribute('aria-label','Search '+(section.querySelector('.accordion-title')?.textContent||'report'));
  const count=document.createElement('span');count.className='report-search-count';count.textContent='Search within this report';
  tools.append(input,count);panel.insertBefore(tools,panel.firstChild);
  input.addEventListener('input',()=>{
   const q=input.value.trim().toLocaleLowerCase();let shown=0;
   const items=[...panel.querySelectorAll('tbody tr, .product-performance-card, .weekday-insight-card, .bar-row')].filter(el=>!el.closest('.report-search-tools'));
   items.forEach(el=>{const match=!q||el.textContent.toLocaleLowerCase().includes(q);el.hidden=!match;if(match)shown++;});
   count.textContent=q?(shown+' matching result'+(shown===1?'':'s')):'Search within this report';
  });
 });
}
function bindProductSearch(){
 const input=document.getElementById('productSearch'),sort=document.getElementById('productSort');if(!input||!sort||input.dataset.bound==='1')return;input.dataset.bound='1';
 const apply=()=>{
  const q=input.value.trim().toLocaleLowerCase(),mode=sort.value;
  const products=[...(salesSummary.products||[])];
  products.sort((a,b)=>mode==='name'?String(a.name||'').localeCompare(String(b.name||'')):Number(b[mode==='units'?'quantity':mode]||0)-Number(a[mode==='units'?'quantity':mode]||0));
  const maxUnits=Math.max(0,...products.map(p=>Number(p.quantity||0)));
  const filtered=products.filter(p=>String(p.name||'').toLocaleLowerCase().includes(q));
  const original=salesSummary.products;salesSummary.products=filtered;renderProducts();salesSummary.products=original;
 };
 input.addEventListener('input',apply);sort.addEventListener('change',apply);
}
function renderActionableInsights(){
 const host=$("actionableInsights");if(!host||!analyticsData)return;
 const a=analyticsData,products=(salesSummary.products||[]).filter(p=>Number(p.sales||0)>0),menu=a.menu_intelligence||{},movements=menu.products||[];
 const sales=Number(salesSummary.sales||0),orders=Number(salesSummary.orders||0),customers=Number(a.unique_customers||salesSummary.customers||0),returning=Number(a.returning_customers_in_period||0),newCustomers=Number(a.new_customers_in_period||0);
 const aov=orders?sales/orders:0,repeatRate=customers?100*returning/customers:0;
 const ranked=[...products].sort((x,y)=>Number(y.sales||0)-Number(x.sales||0)),top=ranked[0],top3=ranked.slice(0,3),top3Share=sales?100*top3.reduce((n,p)=>n+Number(p.sales||0),0)/sales:0;
 const declining=movements.filter(p=>p.movement==="declining"),inactive=movements.filter(p=>p.movement==="inactive"),fresh=movements.filter(p=>p.movement==="new");
 const cards=[];
 cards.push({label:"Average online order value",value:orders?money(aov):"—",detail:orders?orders.toLocaleString("en-IN")+" valid orders generated "+money(sales)+".":"No valid orders in this period.",action:orders?"Track this against the previous period before changing pricing.":"Check the selected date range or refresh the report."});
 cards.push({label:"Returning customer rate",value:customers?repeatRate.toFixed(1)+"%":"—",detail:customers?returning+" returning customers out of "+customers+" identified customers; "+newCustomers+" first-time customers.":"No identified customers in this period.",action:customers?(repeatRate<25?"Test a simple return-visit offer and measure repeat visits.":"Protect repeat demand with consistent service and targeted favourites."):"Encourage mobile-number capture at checkout to improve customer tracking."});
 cards.push({label:"Revenue concentration",value:sales?top3Share.toFixed(1)+"%":"—",detail:top3.length?"Top revenue drivers: "+top3.map(p=>p.name).join(", ")+".":"Product-level sales are not available.",action:top3.length?(top3Share>=50?"Keep these products highly visible; monitor availability to protect revenue.":"Use these products in bundles or recommendations to lift basket size."):"Fetch product-level sales before making menu decisions."});
 cards.push({label:"Products needing review",value:String(declining.length+inactive.length),detail:declining.length+" declining · "+inactive.length+" previously selling but idle · "+fresh.length+" new in the last 7 days.",action:declining.length+inactive.length?"Review visibility, price, quality and availability before removing any item.":"No declining or idle products flagged by this comparison."});
 host.innerHTML=cards.map((c,i)=>'<article class="actionable-insight" data-insight="actionPlan" data-index="'+i+'" tabindex="0" role="button" aria-label="Open '+esc(c.label)+' details"><small>'+esc(c.label)+'</small><strong>'+esc(c.value)+'</strong><p>'+esc(c.detail)+'</p><div><b>Suggested action</b><span>'+esc(c.action)+'</span></div></article>').join("");
}
function render(){
 bindProductSearch();renderSales();renderAnalytics();renderMenuIntelligence();renderActionableInsights();renderTccDashboard();renderInteractivePies();}

const TCC_MENU_URL="https://tcc-restaurant-website.pages.dev/menu.html",TCC_REVIEW_URL="https://g.page/r/CTLF5lr7fxTIEBI/review";
let dashboardCustomers=[];
function indiaDate(v){if(!v)return"";return new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Kolkata",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date(v));}
function waCustomerMessage(c,visit){
 const name=String(c.name||"there").trim().split(/\s+/)[0],favs=(c.favourite_products||[]).map(x=>x.name).filter(Boolean),fav=favs[0],age=Math.max(0,Math.floor((Date.now()-new Date(c.last_order||visit?.visit_start||Date.now()).getTime())/86400000));
 let opener=age>=30?"It’s been a little while since your last visit, and we’d love to welcome you back.":age>=14?"We hope you’ve been doing well. We’d love to see you again soon.":"Thank you for visiting us recently.";
 let personal=fav?"We remember you enjoyed "+fav+".":"We’d love to help you find your next favourite.";
 return "Hi "+name+"! 👋\n\n"+opener+" "+personal+"\n\nExplore our latest menu: "+TCC_MENU_URL+"\n\nIf you enjoyed your experience at TCC, would you kindly share an honest Google review? It really helps our local café: "+TCC_REVIEW_URL+"\n\nHope to see you soon!\nTeam TCC – The Coffee Club, Nellore ☕";
}
function piePath(cx,cy,r,start,end){
 const point=a=>[cx+r*Math.cos(a),cy+r*Math.sin(a)],p1=point(start),p2=point(end),large=end-start>Math.PI?1:0;
 return "M "+cx+" "+cy+" L "+p1[0].toFixed(2)+" "+p1[1].toFixed(2)+" A "+r+" "+r+" 0 "+large+" 1 "+p2[0].toFixed(2)+" "+p2[1].toFixed(2)+" Z";
}
function renderPie(hostId,chartId,segments,centerLabel){
 const host=$(hostId);if(!host)return;const valid=segments.filter(x=>Number(x.value)>0),sum=valid.reduce((n,x)=>n+Number(x.value),0);
 if(!sum){host.innerHTML='<p class="dash-empty">No data available for this chart.</p>';return;}
 const colors=["#72b77d","#d7b66c","#67a6a0","#9b83c5","#d77f68","#8aa6d5","#b3c58a","#c18fba"];
 let angle=-Math.PI/2;const paths=valid.map((s,i)=>{const start=angle,end=angle+2*Math.PI*Number(s.value)/sum;angle=end;return '<path d="'+piePath(100,100,88,start,end)+'" fill="'+colors[i%colors.length]+'" tabindex="0" role="button" aria-label="'+esc(s.label)+': '+(s.display!==undefined?esc(s.display):money(s.value))+'" data-insight="pie" data-chart="'+chartId+'" data-index="'+i+'"><title>'+esc(s.label)+' · '+money(s.value)+'</title></path>';}).join("");
 const legend=valid.map((s,i)=>'<button type="button" data-insight="pie" data-chart="'+chartId+'" data-index="'+i+'"><i style="background:'+colors[i%colors.length]+'"></i><span>'+esc(s.label)+'</span><b>'+(s.display!==undefined?esc(s.display):s.percent!==undefined?Number(s.percent).toFixed(1)+"%":money(s.value)) +'</b></button>').join("");
 const svg='<svg class="dash-pie-svg" viewBox="0 0 200 200" role="group" aria-label="'+esc(centerLabel)+' chart">'+paths+'<circle cx="100" cy="100" r="53" fill="#11291c" pointer-events="none"/><text x="100" y="94" text-anchor="middle" fill="#f2e4be" font-size="12" font-weight="700" pointer-events="none">'+esc(centerLabel)+'</text><text x="100" y="111" text-anchor="middle" fill="#b8cbb8" font-size="9" pointer-events="none">'+valid.length+' segments</text></svg>';
 host.innerHTML='<div class="dash-pie-visual">'+svg+'</div><div class="dash-pie-legend">'+legend+'</div>';
 window.tccPieData=window.tccPieData||{};window.tccPieData[chartId]=valid;
}
function openDashModal(title,html){
 const modal=$("dashInsightModal");$("dashModalTitle").textContent=title;$("dashModalBody").innerHTML=html;modal.hidden=false;document.body.style.overflow="hidden";$("dashModalClose").focus();
}
function closeDashModal(){const modal=$("dashInsightModal");if(modal){modal.hidden=true;document.body.style.overflow="";}}
function detailTable(rows,headers){
 if(!rows.length)return'<p>No matching records for this period.</p>';
 return'<div style="overflow:auto"><table><thead><tr>'+headers.map(x=>'<th>'+esc(x)+'</th>').join("")+'</tr></thead><tbody>'+rows.map(row=>'<tr>'+row.map(x=>'<td>'+esc(x)+'</td>').join("")+'</tr>').join("")+'</tbody></table></div>';
}
function renderDailyCustomerList(){
 const date=$("dashCustomerDate")?.value||indiaDate(new Date()),host=$("dashDailyList");if(!host)return;
 const visits=[];dashboardCustomers.forEach(c=>(c.visits||[]).forEach(v=>{const day=indiaDate(v.visit_start||v.date);if(day===date)visits.push({c,v});}));
 visits.sort((a,b)=>new Date(a.v.visit_start||a.v.date)-new Date(b.v.visit_start||b.v.date));
 $("dashDailyCount").textContent=visits.length.toLocaleString("en-IN");
 $("dashDailyMeta").textContent=visits.length+" visits · "+new Set(visits.map(x=>phone(x.c))).size+" unique customers · "+new Date(date+"T12:00:00").toLocaleDateString("en-IN",{day:"2-digit",month:"long",year:"numeric"});
 host.innerHTML=visits.length?visits.map(({c,v})=>{const mobile=phone(c),when=v.visit_start?new Date(v.visit_start).toLocaleTimeString("en-IN",{hour:"2-digit",minute:"2-digit"}):"Time not recorded",url=/^\d{10}$/.test(mobile)?"https://wa.me/91"+mobile+"?text="+encodeURIComponent(waCustomerMessage(c,v)):"#";return'<article class="dash-daily-row"><div><strong>'+esc(c.name||"Guest")+' · '+esc(when)+'</strong><small>'+esc(mobile)+' · '+Number(v.orders||0)+' order(s) · '+money(v.spend)+'</small></div><a href="'+url+'" target="_blank" rel="noopener">WhatsApp ↗</a></article>';}).join(""):'<p>No customer visits were recorded on this date.</p>';
}
async function loadDashboardCustomers(){
 const host=$("dashDailyList");try{const d=await request("customer-directory");dashboardCustomers=d.customers||[];renderDailyCustomerList();}catch(e){if(host)host.innerHTML='<p>Daily customer list could not load: '+esc(e.message||"Try refreshing.")+'</p>';}
}
function getFoodBeverageDessertMix(){
 const categoryRows=analyticsData?.menu_intelligence?.categories||[],map=new Map();
 const normalizeName=value=>String(value||"").toLowerCase().replace(/&#x27;|&#39;|&apos;/g,"'").replace(/[’‘]/g,"'").replace(/[🍈🌶️]/gu,"").replace(/\s*\([^)]*\)/g,"").replace(/\s+/g," ").trim();
 const classify=(category,name)=>{
  const c=String(category||"").toLowerCase().trim(),n=normalizeName(name),v=c+" "+n;
  if(/tcc\s*specials?/.test(c))return "Beverages";
  if(/^(chilli guava blast|forget blue|emerald kiss|sunset bliss|forest blue|strawberry ocean|strawberry santa|blueberry mojito|orange fizzy)$/.test(n))return "Beverages";
  if(/^(malai mishti|malai masti|bun maska|maska bun)$/.test(n))return "Desserts";
  if(/dessert|ice[ -]?cream|gelato|sundae|cake|brownie|cookie|churro|waffle|pancake|cheesecake|pudding|mousse|pastr(y|ies)|sweet treat/.test(v))return "Desserts";
  if(/beverage|drink|coffee|tea|shake|latte|espresso|cappuccino|americano|mocha|cold brew|juice|smoothie|soda|fizz|fizzy|mojito|cooler|matcha|water|frappe|frappé|hot chocolate|milk/.test(v))return "Beverages";
  return "Food";
 };
 const comboOrders=analyticsData?.combo_orders||[],comboParentNames=new Set();
 comboOrders.forEach(o=>(o.items||[]).forEach(i=>{if(i.combo_id&&i.combo_included)comboParentNames.add(normalizeName(i.name));}));
 categoryRows.forEach(cat=>(cat.products||[]).forEach(p=>{
  const name=String(p.name||"").trim();if(!name||comboParentNames.has(normalizeName(name)))return;
  const key=normalizeName(name)+"|"+String(cat.category||"").toLowerCase();if(map.has(key))return;
  map.set(key,{name,category:cat.category||"Uncategorised",group:classify(cat.category,name),units:Number(p.units||0),orders:Number(p.orders||0),sales:Number(p.sales||0)});
 }));
 if(!map.size)(salesSummary.products||[]).forEach(p=>{
  const name=String(p.name||"").trim();if(!name||comboParentNames.has(normalizeName(name)))return;
  map.set(normalizeName(name),{name,category:p.category||"Uncategorised",group:classify(p.category,name),units:Number(p.quantity||p.units||0),orders:Number(p.orders||0),sales:Number(p.sales||0)});
 });
 const priceLookup={"espresso":99,"hot americano":149,"latte":239,"cappuccino":249,"mocha":259,"hot chocolate":315,"spanish latte":299,"affogato":249,"apple pie latte":280,"biscoff latte":280,"nutella latte":280,"vietnamese coffee":269,"tcc's signature cold coffee":275,"tiramisu latte":299,"iced americano":190,"iced latte":249,"iced mocha":279,"spanish iced latte":299,"cranberry cold brew":299,"maska bun":105,"bun maska":105,"sunset bliss":249,"strawberry ocean":269,"emerald kiss":329,"forest blue":289,"strawberry santa":289,"chilli guava blast":249,"virgin mojito":219,"blueberry mojito":219,"orange fizzy":249,"classic matcha hot":249,"classic matcha cold":269,"avo banana smoothie":299,"biscoff shake":279,"nutella shake":249,"peach iced tea":200,"lemon iced tea":200,"berry iced tea":200,"avocado toast":199,"avocado egg toast":249,"chilli cheese toast":149,"pineapple salad":179,"broccoli aop":179,"french fries classic":169,"peri peri french fries":189,"potato cheese balls":158,"corn ribs":159,"tuscan honey chicken":299,"butter garlic chicken":279,"penne alfredo":289,"italian margherita":249,"the farmer's pizza":299,"bbq chicken pizza":399,"grilled paneer burger":248,"crispy chicken burger":248,"cheese grilled sandwich":169,"bombay street sandwich":169,"crispy chicken sandwich":209,"penne alfredo with grilled chicken":329,"moist chocolate slice":249,"malai mishti":199,"malai masti":199,"choco brownie":159,"butter croissant":152,"chocolate croissant":199};
 comboOrders.forEach(order=>(order.items||[]).forEach(item=>{
  if(!item.combo_id||!item.combo_included)return;
  const quantity=Math.max(1,Number(item.quantity)||1),components=String(item.combo_included).split(/\s*\+\s*/).map(name=>name.trim()).filter(Boolean);
  const addons=(item.addons||[]).filter(a=>a.name).map(a=>({name:String(a.name),price:Math.max(0,Number(a.price)||0),addon:true}));
  const priced=components.map(name=>({name,weight:Number(priceLookup[normalizeName(name)]||0)}));
  addons.forEach(a=>priced.push({name:a.name,weight:a.price,addon:true}));
  const known=priced.filter(x=>x.weight>0),fallback=known.length?known.reduce((sum,x)=>sum+x.weight,0)/known.length:1;
  priced.forEach(x=>{if(!x.weight)x.weight=fallback;});
  const weightTotal=priced.reduce((sum,x)=>sum+x.weight,0)||1;
  const comboRevenue=((Number(item.unit_price)||0)+addons.reduce((sum,a)=>sum+a.price,0))*quantity;
  priced.forEach(x=>{
   const name=x.name,group=classify(x.addon?"Food":"",name),key=normalizeName(name)+"|combo component",allocated=comboRevenue*x.weight/weightTotal;
   const existing=map.get(key)||{name,category:"Combo component",group,units:0,orders:0,sales:0,_orderIds:new Set()};
   existing.units+=quantity;existing.sales+=allocated;existing._orderIds.add(order.id);existing.orders=existing._orderIds.size;map.set(key,existing);
  });
 }));
 const groups=["Food","Beverages","Desserts"].map(label=>{
  const items=[...map.values()].filter(p=>p.group===label).sort((a,b)=>b.sales-a.sales);
  return {label,items,products:items.length,units:items.reduce((s,p)=>s+p.units,0),orders:items.reduce((s,p)=>s+p.orders,0),sales:items.reduce((s,p)=>s+p.sales,0)};
 });
 const total=groups.reduce((s,g)=>s+g.sales,0);groups.forEach(g=>g.percent=total?100*g.sales/total:0);
 return {groups,total};
}
function renderInteractivePies(){
 const a=analyticsData||{},cats=(a.menu_intelligence?.categories||[]).slice().sort((x,y)=>Number(y.sales||0)-Number(x.sales||0));
 const catSegments=cats.map(x=>({label:x.category,value:Number(x.sales||0),headers:["Product","Units","Orders","Revenue"],rows:(x.products||[]).map(p=>[p.name,p.units,p.orders,money(p.sales)])}));
 const n=Number(a.new_customers_in_period||0),r=Number(a.returning_customers_in_period||0),customerTotal=n+r;
 const products=[...(salesSummary.products||[])].sort((x,y)=>Number(y.sales||0)-Number(x.sales||0)),top=products.slice(0,5),rest=products.slice(5);
 const productSegments=top.map(x=>({label:x.name,value:Number(x.sales||0),display:money(x.sales),headers:["Product","Units","Orders","Revenue"],rows:[[x.name,x.quantity,x.orders,money(x.sales)]]}));
 if(rest.length)productSegments.push({label:"All other products",value:rest.reduce((s,x)=>s+Number(x.sales||0),0),display:money(rest.reduce((s,x)=>s+Number(x.sales||0),0)),headers:["Product","Units","Orders","Revenue"],rows:rest.map(x=>[x.name,x.quantity,x.orders,money(x.sales)])});
 const mix=getFoodBeverageDessertMix();
 const mixSegments=mix.groups.map(g=>({label:g.label,value:g.sales,percent:g.percent,display:money(g.sales),headers:["Product","Menu category","Units","Orders","Revenue"],rows:g.items.map(p=>[p.name,p.category,p.units,p.orders,money(p.sales)])}));
 renderPie("dashFoodMixPie","foodBeverageDessert",mixSegments,"Menu mix");
 const movements=a.menu_intelligence?.products||[],counts={};movements.forEach(x=>{const key=x.movement||"unclassified";counts[key]=(counts[key]||0)+1;});
 const movementSegments=Object.entries(counts).map(([label,value])=>({label:({inactive:"Previously selling · idle",declining:"Declining",growing:"Growing",new:"New",emerging:"Emerging",steady:"Steady",no_comparison:"No comparison"}[label]||label),value,display:value+" products",headers:["Product","Category","Current units","Movement"],rows:movements.filter(x=>(x.movement||"unclassified")===label).map(x=>[x.name,x.category,x.units+" units",x.movement])}));
 const categoryShare=cats.map(x=>({...x,percent:Number(salesSummary.sales||0)?100*Number(x.sales||0)/Number(salesSummary.sales||0):0}));
 renderPie("dashCategoryPie","category",categoryShare.map(x=>({label:x.category,value:x.sales,percent:x.percent,rows:catSegments.find(s=>s.label===x.category)?.rows||[]})),"Categories");
 renderPie("dashCustomerPie","customerMix",[{label:"First-time customers",value:n,percent:customerTotal?100*n/customerTotal:0,display:n+" customers",headers:["Segment","Customers","Visits","Notes"],rows:[["First-time customers",n,"—","—"]]},{label:"Returning customers",value:r,percent:customerTotal?100*r/customerTotal:0,display:r+" customers",headers:["Segment","Customers","Visits","Notes"],rows:[["Returning customers",r,"—","—"]]}],"Customers");
 renderPie("dashProductPie","products",productSegments,"Products");
 renderPie("dashMovementPie","movement",movementSegments,"Signals");
 window.tccPieData=window.tccPieData||{};
 window.tccPieData.foodBeverageDessert=mixSegments;
 window.tccPieData.category=categoryShare.map(x=>({label:x.category,value:x.sales,headers:["Product","Units","Orders","Revenue"],rows:(x.products||[]).map(p=>[p.name,p.units,p.orders,money(p.sales)])}));
 window.tccPieData.customerMix=[{label:"First-time customers",value:n,display:n+" customers",headers:["Segment","Customers","Visits","Notes"],rows:[["First-time customers",n,"—","—"]]},{label:"Returning customers",value:r,display:r+" customers",headers:["Segment","Customers","Visits","Notes"],rows:[["Returning customers",r,"—","—"]]}];
 window.tccPieData.products=productSegments;window.tccPieData.movement=movementSegments;
}
function dashboardClickHandler(event){
 const el=event.target.closest("[data-insight]");if(!el)return;
 const kind=el.dataset.insight,key=el.dataset.key||"",index=Number(el.dataset.index||0);
 if(kind==="pie"){const s=(window.tccPieData?.[el.dataset.chart]||[])[index];if(s)openDashModal(s.label,detailTable(s.rows||[[s.label,money(s.value)]],s.headers||["Item","Value","Orders","Revenue"]));return;}
 if(kind==="actionPlan"){const i=index,products=(salesSummary.products||[]).slice().sort((a,b)=>Number(b.sales||0)-Number(a.sales||0)),movements=analyticsData?.menu_intelligence?.products||[];if(i===0)openDashModal("Average online order value",detailTable([["Revenue",money(salesSummary.sales)],["Valid orders",salesSummary.orders],["Average order value",money(salesSummary.orders?salesSummary.sales/salesSummary.orders:0)]],["Metric","Value"]));else if(i===1)openDashModal("Returning customer rate",detailTable([["Returning customers",analyticsData?.returning_customers_in_period||0],["First-time customers",analyticsData?.new_customers_in_period||0],["Unique customers",analyticsData?.unique_customers||0]],["Segment","Customers"]));else if(i===2)openDashModal("Revenue concentration",detailTable(products.slice(0,10).map(p=>[p.name,p.quantity,p.orders,money(p.sales)]),["Product","Units","Orders","Revenue"]));else openDashModal("Products needing review",detailTable(movements.filter(p=>["declining","inactive"].includes(p.movement)).map(p=>[p.name,p.category,p.units,p.previous_units,p.movement]),["Product","Category","Current units","Previous units","Signal"]));return;}
 if(kind==="hour"){const day=(analyticsData?.weekday_details||[]).find(d=>d.day===key);const hour=(day?.hourly||[]).find(x=>Number(x.hour)===index);if(day&&hour)openDashModal(day.day+" · "+String(hour.hour).padStart(2,"0")+":00",detailTable([[hour.orders,money(hour.sales)]],["Orders","Revenue"]));return;}
 if(kind==="foodMix"){const mix=getFoodBeverageDessertMix(),g=mix.groups.find(x=>x.label===key);if(g)openDashModal(g.label+" sales",detailTable(g.items.map(p=>[p.name,p.category,p.units,p.orders,money(p.sales)]),["Product","Menu category","Units","Orders","Revenue"]));return;}
 if(kind==="weekdayList"){const rows=(analyticsData?.weekday_details||[]).map(d=>[d.day,money(d.sales),d.orders]);openDashModal("Revenue by weekday",detailTable(rows,["Day","Revenue","Orders"]));return;}
 if(kind==="categoryList"){const rows=(analyticsData?.menu_intelligence?.categories||[]).map(d=>[d.category,money(d.sales),d.orders||"—"]);openDashModal("Sales by category",detailTable(rows,["Category","Revenue","Orders"]));return;}
 if(kind==="productList"){const rows=[...(salesSummary.products||[])].sort((a,b)=>Number(b.quantity||0)-Number(a.quantity||0)).map(p=>[p.name,p.quantity,p.orders,money(p.sales)]);openDashModal("Top selling products",detailTable(rows,["Product","Units","Orders","Revenue"]));return;}
 if(kind==="movementList"){const rows=(analyticsData?.menu_intelligence?.products||[]).filter(p=>["inactive","declining"].includes(p.movement)).map(p=>[p.name,p.category,p.movement,p.units]);openDashModal("Products needing attention",detailTable(rows,["Product","Category","Signal","Current units"]));return;}
 if(kind==="customerMix"){const n=Number(analyticsData?.new_customers_in_period||0),r=Number(analyticsData?.returning_customers_in_period||0);openDashModal("Customer mix",detailTable([["First-time customers",n,"—","—"],["Returning customers",r,"—","—"]],["Segment","Customers","Visits","Notes"]));return;}
 if(kind==="weekday"){const d=(analyticsData?.weekday_details||[]).find(x=>x.day===key);if(d){const rows=(d.hourly||[]).map(x=>[String(x.hour).padStart(2,"0")+":00",x.orders,money(x.sales)]);openDashModal(d.day+" sales detail",'<div class="modal-stat-grid"><div class="modal-stat"><small>Revenue</small><strong>'+money(d.sales)+'</strong></div><div class="modal-stat"><small>Orders</small><strong>'+Number(d.orders||0)+'</strong></div><div class="modal-stat"><small>Customers</small><strong>'+Number(d.customers||0)+'</strong></div><div class="modal-stat"><small>Avg. visit</small><strong>'+money(d.average_visit_value)+'</strong></div></div><h4>Hourly activity</h4>'+detailTable(rows,["Hour","Orders","Sales"]));}return;}
 if(kind==="category"){const x=(analyticsData?.menu_intelligence?.categories||[]).find(v=>v.category===key);if(x)openDashModal(x.category,detailTable((x.products||[]).map(p=>[p.name,p.units,p.orders,money(p.sales)]),["Product","Units","Orders","Sales"]));return;}
 if(kind==="product"){const p=(salesSummary.products||[]).find(x=>x.name===key);if(p)openDashModal(p.name,'<div class="modal-stat-grid"><div class="modal-stat"><small>Units sold</small><strong>'+Number(p.quantity||0)+'</strong></div><div class="modal-stat"><small>Orders</small><strong>'+Number(p.orders||0)+'</strong></div><div class="modal-stat"><small>Revenue</small><strong>'+money(p.sales)+'</strong></div><div class="modal-stat"><small>Average price / unit</small><strong>'+money(Number(p.quantity||0)?Number(p.sales||0)/Number(p.quantity||0):0)+'</strong></div></div><p>Open the Product-wise sales section for weekday and hourly details.</p>');return;}
 if(kind==="movement"){const p=(analyticsData?.menu_intelligence?.products||[]).find(x=>x.name===key);if(p)openDashModal(p.name,detailTable([[p.category,p.units,p.previous_units,p.movement,p.last_sale||"—"]],["Category","Current units","Previous units","Movement","Last sale"]));return;}
 if(kind==="quick"){const x=(analyticsData?.menu_intelligence?.categories||[]).slice().sort((a,b)=>Number(b.sales||0)-Number(a.sales||0))[0];openDashModal("Quick insight",'<p>'+esc(el.dataset.title||"Insight")+'</p><p>'+esc(el.dataset.body||"")+'</p>'+(x?detailTable([[x.category,money(x.sales)]],["Leading category","Revenue"]):""));return;}
 if(kind==="kpi"){const map={revenue:["Revenue",money(salesSummary.sales),salesSummary.orders+" valid online orders"],orders:["Orders",Number(salesSummary.orders||0).toLocaleString("en-IN"),"Cancelled and rejected orders excluded"],customers:["Customers",Number(analyticsData?.unique_customers||0).toLocaleString("en-IN"),"Identified customers in selected period"],visits:["Total visits",Number(analyticsData?.total_visits_in_period||0).toLocaleString("en-IN"),"Visit sessions in the selected period; repeat orders within 4 hours count as one visit"],aov:["Average order value",money(salesSummary.orders?salesSummary.sales/salesSummary.orders:0),"Revenue divided by valid orders"]},x=map[key];if(x)openDashModal(x[0],'<div class="modal-stat-grid"><div class="modal-stat"><small>'+esc(x[0])+'</small><strong>'+esc(x[1])+'</strong></div><div class="modal-stat"><small>Context</small><strong>'+esc(x[2])+'</strong></div></div>');}
}

function renderTccDashboard(){
 if(!analyticsData)return;
 const a=analyticsData,m=a.menu_intelligence||{},categories=m.categories||[],days=a.weekday_details||[],products=[...(salesSummary.products||[])];
 const total=Number(salesSummary.sales||0),orders=Number(salesSummary.orders||0),customers=Number(a.unique_customers||salesSummary.customers||0),aov=orders?total/orders:0;
 const visits=Number(a.total_visits_in_period||0);$("dashRevenue").textContent=money(total);$("dashOrders").textContent=orders.toLocaleString("en-IN");$("dashVisits").textContent=visits.toLocaleString("en-IN");$("dashCustomers").textContent=customers.toLocaleString("en-IN");$("dashAov").textContent=money(aov);
 const period=$("reportPeriod"),label=period.options[period.selectedIndex]?.textContent||"Selected period";$("dashboardPeriodLabel").textContent=label;["revenue","orders","visits","customers","aov"].forEach(k=>{const el=document.querySelector(".dash-kpi."+k);if(el){el.dataset.insight="kpi";el.dataset.key=k;el.tabIndex=0;el.setAttribute("role","button");}});
 const mix=getFoodBeverageDessertMix(),mixMax=Math.max(1,...mix.groups.map(g=>g.sales));
 $("dashFoodMixBars").innerHTML=mix.total?mix.groups.map(g=>'<button type="button" class="dash-bar-row" data-insight="foodMix" data-key="'+g.label+'"><span>'+g.label+'</span><div class="dash-bar-track"><i style="width:'+Math.max(0,Math.min(100,100*g.sales/mixMax))+'%"></i></div><b class="dash-bar-value">'+money(g.sales)+' · '+g.percent.toFixed(1)+'%</b></button>').join(""):'<p>No food, beverage or dessert sales found for this period.</p>';
 const dayMax=Math.max(1,...days.map(x=>Number(x.sales||0)));
 $("dashWeekdayBars").innerHTML=days.length?days.map(d=>'<button type="button" class="dash-bar-row" data-insight="weekday" data-key="'+esc(d.day)+'"><span>'+esc(d.day)+'</span><div class="dash-bar-track"><i style="width:'+Math.max(0,Math.min(100,100*Number(d.sales||0)/dayMax))+'%"></i></div><b class="dash-bar-value">'+money(d.sales)+'</b></button>').join(""):'<p>No weekday sales data available.</p>';
 const catMax=Math.max(1,...categories.map(x=>Number(x.sales||0)));
 $("dashCategoryBars").innerHTML=categories.length?categories.slice().sort((x,y)=>Number(y.sales||0)-Number(x.sales||0)).slice(0,7).map(x=>'<button type="button" class="dash-bar-row" data-insight="category" data-key="'+esc(x.category)+'"><span>'+esc(x.category)+'</span><div class="dash-bar-track"><i style="width:'+Math.max(0,Math.min(100,100*Number(x.sales||0)/catMax))+'%"></i></div><b class="dash-bar-value">'+money(x.sales)+'</b></button>').join(""):'<p>Category data is not available for this period.</p>';
 const newC=Number(a.new_customers_in_period||0),returnC=Number(a.returning_customers_in_period||0),identified=newC+returnC,retPct=identified?100*returnC/identified:0;
 $("dashNew").textContent=newC.toLocaleString("en-IN");$("dashReturning").textContent=returnC.toLocaleString("en-IN");$("dashRetentionBar").style.width=retPct+"%";$("dashRetentionNote").textContent=identified?retPct.toFixed(1)+"% returning · "+(100-retPct).toFixed(1)+"% first-time":"Customer split unavailable for this period.";
 const best=products.slice().sort((x,y)=>Number(y.quantity||0)-Number(x.quantity||0)).slice(0,5);
 $("dashTopProducts").innerHTML=best.length?best.map((p,i)=>'<button type="button" class="dash-rank-row" data-insight="product" data-key="'+esc(p.name)+'"><i>'+(i+1)+'</i><div><strong>'+esc(p.name)+'</strong><small>'+Number(p.orders||0)+' orders · '+Number(p.quantity||0)+' units</small></div><b>'+money(p.sales)+'</b></button>').join(""):'<p>No product sales found.</p>';
 const attention=(m.products||[]).filter(x=>["inactive","declining"].includes(x.movement)).sort((x,y)=>({inactive:0,declining:1}[x.movement]-({inactive:0,declining:1}[y.movement]))||Number(y.previous_units||0)-Number(x.previous_units||0)).slice(0,5);
 $("dashLowProducts").innerHTML=attention.length?attention.map(p=>'<button type="button" class="dash-rank-row" data-insight="movement" data-key="'+esc(p.name)+'"><i>!</i><div><strong>'+esc(p.name)+'</strong><small>'+esc(p.category||"")+' · '+(p.movement==="inactive"?"Previously selling, now idle":"Declining")+'</small></div><b>'+Number(p.units||0)+' units</b></div>').join(""):'<p>No declining or idle products flagged.</p>';
 const topCategory=categories.slice().sort((x,y)=>Number(y.sales||0)-Number(x.sales||0))[0],peak=a.peak_hour;
 const insights=[{title:"Strongest category",body:topCategory?topCategory.category+" leads with "+money(topCategory.sales)+" in sales.":"Category sales are not available."},{title:"Peak ordering hour",body:peak?String(peak.hour).padStart(2,"0")+":00 · "+Number(peak.orders||0)+" orders · "+money(peak.sales):"No peak-hour data available."},{title:"Customer mix",body:identified?newC+" first-time and "+returnC+" returning customers.":"Customer mix is unavailable."}];
 $("dashQuickInsights").innerHTML=insights.map(x=>'<button type="button" class="dash-quick-item" data-insight="quick" data-title="'+esc(x.title)+'" data-body="'+esc(x.body)+'"><strong>'+esc(x.title)+'</strong><span>'+esc(x.body)+'</span></button>').join("");
}
function renderAnalytics(){
 if(!analyticsData)return;
 const a=analyticsData;
 $("aUnique").textContent=Number(a.unique_customers||0).toLocaleString("en-IN");
 $("aAvgVisit").textContent=money(a.average_visit_value||0);
 $("aRepeat").textContent=Number(a.returning_customers_in_period||0).toLocaleString("en-IN");
 $("aOneTime").textContent=Number(a.one_time_customers_in_period||0).toLocaleString("en-IN");
 $("aVisits").textContent=Number(a.total_visits_in_period||0).toLocaleString("en-IN");
 $("aNew").textContent=Number(a.new_customers_in_period||0).toLocaleString("en-IN");
 const peak=a.peak_hour;$("aPeak").textContent=peak?String(peak.hour).padStart(2,"0")+":00":"—";$("aPeakMeta").textContent=peak?Number(peak.orders||0)+" orders · "+money(peak.sales):"No orders in this period";
 const days=a.weekday_details||[],max=Math.max(1,...days.map(d=>Number(d.orders||0)));
 const dayCards=days.map(d=>{
  const hours=d.hourly||[],maxHour=Math.max(1,...hours.map(x=>Number(x.orders||0))),products=d.top_products||[],peak=d.peak_hour;
  const first=d.first_order?new Date(d.first_order).toLocaleTimeString("en-IN",{hour:"2-digit",minute:"2-digit"}):"—",last=d.last_order?new Date(d.last_order).toLocaleTimeString("en-IN",{hour:"2-digit",minute:"2-digit"}):"—";
  return '<details class="weekday-insight-card"><summary><span class="weekday-card-name">'+esc(d.day)+'</span><span class="weekday-summary-bar"><i style="width:'+Math.max(0,Math.min(100,100*Number(d.orders||0)/max))+'%"></i></span><span class="weekday-summary-sales">'+money(d.sales)+'</span><span class="weekday-summary-value">'+Number(d.orders||0)+' orders</span><span class="weekday-chevron">⌄</span></summary><div class="weekday-insight-body"><div class="weekday-kpis"><div><small>Sales</small><strong>'+money(d.sales)+'</strong></div><div><small>Orders</small><strong>'+Number(d.orders||0)+'</strong></div><div><small>Avg. spend / visit</small><strong>'+money(d.average_visit_value)+'</strong></div><div><small>Unique customers</small><strong>'+Number(d.customers||0)+'</strong></div></div><div class="weekday-extra"><span>First order · '+first+'</span><span>Last order · '+last+'</span>'+(peak?'<span>Peak hour · '+String(peak.hour).padStart(2,"0")+':00 ('+peak.orders+' orders)</span>':'')+'</div><div class="weekday-detail-grid"><section><h3>Hourly order activity</h3><div class="weekday-hour-bars">'+hours.map(x=>'<button type="button" class="weekday-hour-row" data-insight="hour" data-key="'+esc(d.day)+'" data-index="'+Number(x.hour)+'" aria-label="Open '+esc(d.day)+' at '+String(x.hour).padStart(2,"0")+':00 details"><span>'+String(x.hour).padStart(2,"0")+':00</span><div><i style="width:'+Math.max(0,Math.min(100,100*Number(x.orders||0)/maxHour))+'%"></i></div><b>'+Number(x.orders||0)+'</b></button>').join("")+'</div></section><section><h3>Top products</h3><div class="weekday-top-products">'+products.map((p,i)=>'<div><span>'+(i+1)+'. '+esc(p.name)+'</span><b>'+Number(p.units||0)+' units</b><small>'+Number(p.orders||0)+' orders · '+money(p.sales)+'</small></div>').join("")+'</div></section></div></div></details>';
 }).join("");
 $("weekdayChart").innerHTML=dayCards||'<p class="empty-row">No weekday data.</p>';
 $("analyticsCustomerRows").innerHTML=(a.customers||[]).slice(0,250).map(c=>'<tr class="analytics-customer-row" data-phone="'+esc(phone(c))+'" tabindex="0" role="button" aria-expanded="false"><td data-sort-value="'+esc(c.name||"Customer")+'"><strong>'+esc(c.name||"Customer")+'</strong><small class="customer-row-hint"> · View full profile</small></td><td data-sort-value="'+esc(c.phone)+'">'+esc(c.phone)+'</td><td class="numeric" data-sort-value="'+Number(c.visit_count||0)+'">'+Number(c.visit_count||0)+'</td><td class="numeric" data-sort-value="'+Number(c.orders||0)+'">'+Number(c.orders||0)+'</td><td class="numeric" data-sort-value="'+Number(c.spend||0)+'">'+money(c.spend)+'</td><td class="numeric" data-sort-value="'+Number(c.average_visit_value||0)+'">'+money(c.average_visit_value)+'</td><td data-sort-value="'+(c.last_order?Date.parse(c.last_order):0)+'">'+esc(c.last_order?new Date(c.last_order).toLocaleDateString("en-IN"):"—")+'</td></tr>').join("")||'<tr><td class="empty-row" colspan="7">No customer data.</td></tr>';
 bindCustomerInsightRows(a.customers||[]);
}

let expandedInsightPhone="";
function bindCustomerInsightRows(customers){
 const tbody=$("analyticsCustomerRows");
 tbody.querySelectorAll(".analytics-customer-row").forEach(row=>{
  const activate=()=>toggleCustomerInsight(row.dataset.phone,customers);
  row.addEventListener("click",activate);
  row.addEventListener("keydown",event=>{if(event.key==="Enter"||event.key===" "){event.preventDefault();activate();}});
 });
}
function toggleCustomerInsight(rawPhone,customers){
 const normalized=String(rawPhone||"").replace(/\\D/g,"").replace(/^91(?=\\d{10}$)/,"");
 expandedInsightPhone=expandedInsightPhone===normalized?"":normalized;
 const tbody=$("analyticsCustomerRows");
 tbody.querySelectorAll(".customer-insight-detail-row").forEach(row=>row.remove());
 tbody.querySelectorAll(".analytics-customer-row").forEach(row=>row.setAttribute("aria-expanded",String(row.dataset.phone===expandedInsightPhone)));
 if(!expandedInsightPhone)return;
 const customer=customers.find(c=>String(c.phone||"").replace(/\\D/g,"").replace(/^91(?=\\d{10}$)/,"")===normalized);
 const source=[...tbody.querySelectorAll(".analytics-customer-row")].find(row=>row.dataset.phone===normalized);
 if(!customer||!source)return;
 const visits=customer.visits||[];
 const dates=visits.map(v=>new Date(v.visit_start||v.date+"T12:00:00")).filter(d=>Number.isFinite(d.getTime())).sort((a,b)=>a-b);
 const gaps=dates.slice(1).map((d,i)=>(d-dates[i])/3600000);
 const avgGap=gaps.length?(gaps.reduce((a,b)=>a+b,0)/gaps.length).toFixed(1)+" hours":"—";
 const detail=document.createElement("tr");detail.className="customer-insight-detail-row";
 const cell=document.createElement("td");cell.colSpan=7;
 const panel=document.createElement("section");panel.className="customer-insight-panel";
 const heading=document.createElement("div");heading.className="customer-insight-heading";
 const identity=document.createElement("div");const name=document.createElement("strong");name.textContent=customer.name||"Guest";const mobile=document.createElement("small");mobile.textContent=customer.phone||"";identity.append(name,mobile);
 const close=document.createElement("button");close.type="button";close.textContent="Close ×";close.className="customer-insight-close";close.addEventListener("click",()=>{expandedInsightPhone="";detail.remove();source.setAttribute("aria-expanded","false");});
 heading.append(identity,close);panel.append(heading);
 const kpis=document.createElement("div");kpis.className="customer-insight-kpis";
 const fav=(customer.favourite_products||[]).slice(0,3).map(p=>p.name+" ("+p.quantity+")").join(", ")||"Not available";
 [["Visits",customer.visit_count||0],["Orders",customer.orders||0],["Lifetime spend",money(customer.spend)],["Average spend / visit",money(customer.average_visit_value)],["Average gap",avgGap],["First visit",dates[0]?dates[0].toLocaleDateString("en-IN"):"—"],["Last visit",dates.length?dates[dates.length-1].toLocaleString("en-IN"):"—"],["Favourite products",fav]].forEach(([label,value])=>{const box=document.createElement("div");box.className="customer-insight-stat";const l=document.createElement("small");l.textContent=label;const v=document.createElement("strong");v.textContent=String(value);box.append(l,v);kpis.append(box);});
 panel.append(kpis);
 const visitsTitle=document.createElement("h3");visitsTitle.textContent="Complete visit history";panel.append(visitsTitle);
 visits.slice().sort((a,b)=>Number(b.visit_number||0)-Number(a.visit_number||0)).forEach(v=>{
  const card=document.createElement("details");card.className="customer-insight-visit";
  const summary=document.createElement("summary");const label=document.createElement("strong");const date=new Date(v.visit_start||v.date+"T12:00:00");label.textContent="Visit "+Number(v.visit_number||0)+" · "+date.toLocaleString("en-IN",{day:"2-digit",month:"short",year:"numeric",hour:"2-digit",minute:"2-digit"});
  const total=document.createElement("span");total.textContent=money(v.spend)+" · "+Number(v.orders||0)+" order(s)";summary.append(label,total);card.append(summary);
  const tables=document.createElement("p");tables.textContent="Table(s): "+((v.tables||[]).join(", ")||"Not recorded");card.append(tables);
  (v.order_details||[]).forEach(o=>{const line=document.createElement("div");line.className="customer-insight-order";const title=document.createElement("strong");title.textContent=(o.order_number||"Order")+" · "+(o.time?new Date(o.time).toLocaleTimeString("en-IN",{hour:"2-digit",minute:"2-digit"}):"")+" · "+money(o.total);const products=document.createElement("p");products.textContent=(o.products||[]).map(p=>(p.quantity||1)+" × "+p.name).join(", ");line.append(title,products);card.append(line);});
  panel.append(card);
 });
 const link=document.createElement("a");link.className="customer-insight-directory-link";link.href="customers.html";link.textContent="Open Customer Directory ↗";panel.append(link);
 cell.append(panel);detail.append(cell);source.after(detail);
}
const tableSortState=new Map();
function sortReportTable(table,th){
 const tbody=table.tBodies[0],index=[...th.parentElement.children].indexOf(th),type=th.dataset.sort||"text",key=table.id+":"+index,dir=tableSortState.get(key)==="asc"?"desc":"asc";
 tableSortState.set(key,dir);
 const rows=[...tbody.querySelectorAll(".analytics-customer-row")];
 rows.sort((a,b)=>{const av=a.cells[index]?.dataset.sortValue??a.cells[index]?.textContent??"",bv=b.cells[index]?.dataset.sortValue??b.cells[index]?.textContent??"";const cmp=type==="number"||type==="date"?Number(av||0)-Number(bv||0):String(av).localeCompare(String(bv),undefined,{numeric:true,sensitivity:"base"});return dir==="asc"?cmp:-cmp;});
 const detail=tbody.querySelector(".customer-insight-detail-row");rows.forEach(row=>{tbody.append(row);if(detail&&row.dataset.phone===expandedInsightPhone)row.after(detail);});
 table.querySelectorAll("th[data-sort] .sort-indicator").forEach(el=>el.textContent="↕");
 const indicator=th.querySelector(".sort-indicator");if(indicator)indicator.textContent=dir==="asc"?"↑":"↓";
}
document.querySelectorAll(".sortable-table th[data-sort]").forEach(th=>{const button=th.querySelector("button");if(button)button.addEventListener("click",()=>sortReportTable(th.closest("table"),th));else th.addEventListener("click",()=>sortReportTable(th.closest("table"),th));});

function csvDownload(filename,rows){
 const csv=rows.map(row=>row.map(value=>'"'+String(value??"").replace(/"/g,'""')+'"').join(",")).join("\r\n");
 const blob=new Blob(["\ufeff"+csv],{type:"text/csv;charset=utf-8"}),url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download=filename;document.body.append(a);a.click();a.remove();URL.revokeObjectURL(url);
}
document.querySelectorAll(".report-jump-nav a").forEach(link=>link.addEventListener("click",event=>{const target=document.querySelector(link.getAttribute("href"));if(target&&target.tagName==="DETAILS"){target.open=true;setTimeout(()=>target.scrollIntoView({behavior:"smooth",block:"start"}),0);}}));
$("reportPeriod").addEventListener("change",()=>{const custom=$("reportPeriod").value==="custom";$("fromWrap").hidden=!custom;$("toWrap").hidden=!custom;});

$("reportRefresh").addEventListener("click",load);
$("reportLogout").addEventListener("click",()=>{localStorage.removeItem(TOKEN_KEY);sessionStorage.removeItem(REPORT_CACHE_KEY);location.href="orders.html";});
$("exportProducts").addEventListener("click",()=>csvDownload("TCC-product-wise-sales.csv",[["Product","Units sold","Orders","Sales","Average per unit"],...(salesSummary.products||[]).map(p=>[p.name,p.quantity,p.orders,p.sales,Number(p.quantity||0)?Number(p.sales||0)/Number(p.quantity||0):0])]));

$("exportMenuIntelligence").addEventListener("click",()=>{
 const m=analyticsData?.menu_intelligence;if(!m)return;
 const rows=[["Category","Product","Units current","Orders current","Sales current","Units previous","Orders previous","Sales previous","Change %","Movement","First sale","Last sale"],
 ...(m.products||[]).map(x=>[x.category,x.name,x.units,x.orders,x.sales,x.previous_units,x.previous_orders,x.previous_sales,x.change_percent,x.movement,x.first_sale,x.last_sale])];
 csvDownload("TCC-product-menu-intelligence.csv",rows);
});

addReportSearch();bindProductSearch();
$("tccDashboard").addEventListener("click",dashboardClickHandler);
$("tccDashboard").addEventListener("keydown",e=>{if((e.key==="Enter"||e.key===" ")&&e.target.matches("path[data-insight],.dash-panel[role=button],.dash-kpi[role=button]")){e.preventDefault();e.target.dispatchEvent(new MouseEvent("click",{bubbles:true}));}});
$("dashModalClose").addEventListener("click",closeDashModal);
$("dashInsightModal").addEventListener("click",e=>{if(e.target.matches("[data-modal-close]"))closeDashModal();});
document.addEventListener("keydown",e=>{if(e.key==="Escape")closeDashModal();});
$("dashCustomerDate").value=indiaDate(new Date());$("dashCustomerDate").addEventListener("change",renderDailyCustomerList);
document.querySelectorAll("[data-day-offset]").forEach(b=>b.addEventListener("click",()=>{const d=new Date();d.setDate(d.getDate()-Number(b.dataset.dayOffset));$("dashCustomerDate").value=key(d);document.querySelectorAll("[data-day-offset]").forEach(x=>x.classList.toggle("active",x===b));renderDailyCustomerList();}));
$("reportUpdated").textContent="Reports not loaded yet. Select a period and click Fetch Latest Data.";restoreReportCache();$("productRows").innerHTML="<tr><td class=\"empty-row\" colspan=\"5\">Click Fetch Latest Data to load product sales.</td></tr>";$("exportProducts").disabled=true;