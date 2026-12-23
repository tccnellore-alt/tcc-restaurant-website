"use strict";
const API="https://pcxsdypqlavtulidpydn.supabase.co/functions/v1/tcc-orders";
const PUBLIC_KEY="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBjeHNkeXBxbGF2dHVsaWRweWRuIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTQ2NzM3MjcsImV4cCI6MjExMDI0OTcyN30.RJ6Q8gcGbC-cfX93oG-6Y7-YGpNkUCDzkrDioTHgM_A";
const TOKEN_KEY="tccOrderDeskSessionV1",REPORT_CACHE_KEY="tccReportsCacheV1",token=localStorage.getItem(TOKEN_KEY)||"";
let analyticsData=null,customerDirectory=[],customerDirectoryLoaded=false,customerDirectoryBusy=false,salesSummary={sales:0,orders:0,customers:0,products:[]};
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
  $("reportError").textContent="";render();$("reportUpdated").textContent="Updated "+new Date().toLocaleString("en-IN");
 }catch(error){$("reportError").textContent=error.message||"Could not load reports.";if(/sign in|session|login/i.test(error.message||""))localStorage.removeItem(TOKEN_KEY);}
 finally{refresh.disabled=false;refresh.textContent="Fetch Latest Data";}
}
async function loadSalesSummary(){
 const controls=$("reportPeriod");controls.disabled=true;
 try{const data=await request("report-sales-summary",periodParams());salesSummary=data||{sales:0,orders:0,customers:0,products:[]};$("reportError").textContent="";renderSales();$("reportUpdated").textContent="Updated "+new Date().toLocaleString("en-IN");}
 catch(error){$("reportError").textContent=error.message||"Could not load sales summary.";}
 finally{controls.disabled=false;}
}
async function loadCustomerDirectory(){
 if(customerDirectoryBusy)return;customerDirectoryBusy=true;const button=$("loadCustomerData");if(button){button.disabled=true;button.textContent="Loading…";}
 try{const data=await request("customer-directory");customerDirectory=data.customers||[];customerDirectoryLoaded=true;$("customerRows").dataset.loaded="true";$("customerSearch").disabled=false;$("exportCustomers").disabled=false;$("customerSummary").textContent=customerDirectory.length+" recorded customers";renderCustomers();if(button)button.hidden=true;}
 catch(error){$("customerRows").innerHTML='<tr><td class="empty-row" colspan="6">'+esc(error.message||"Unable to load customer data.")+'</td></tr>';if(button){button.disabled=false;button.textContent="Retry customer data";}}
 finally{customerDirectoryBusy=false;}
}
function renderCustomers(){
 if(!customerDirectoryLoaded)return;
 const q=$("customerSearch").value.trim().toLowerCase(),qPhone=q.replace(/\D/g,"");
 const customers=[...customerDirectory].sort((a,b)=>Number(b.spend||0)-Number(a.spend||0));
 const filtered=customers.filter(c=>String(c.name||"").toLowerCase().includes(q)||(qPhone&&phone(c).includes(qPhone)));
 $("customerRows").innerHTML=filtered.map(c=>'<tr><td data-sort-value="'+esc(c.name||"Customer")+'"><strong>'+esc(c.name||"Customer")+'</strong></td><td data-sort-value="'+esc(phone(c))+'">'+esc(phone(c)||"—")+'</td><td class="numeric" data-sort-value="'+Number(c.visit_count||0)+'">'+Number(c.visit_count||0)+'</td><td class="numeric" data-sort-value="'+Number(c.orders||0)+'">'+Number(c.orders||0)+'</td><td class="numeric" data-sort-value="'+Number(c.spend||0)+'">'+money(c.spend)+'</td><td data-sort-value="'+(c.first_order?Date.parse(c.first_order):0)+'">'+esc(c.first_order?new Date(c.first_order).toLocaleDateString("en-IN"):"—")+'</td><td data-sort-value="'+(c.last_order?Date.parse(c.last_order):0)+'">'+esc(c.last_order?new Date(c.last_order).toLocaleDateString("en-IN"):"—")+'</td></tr>').join("")||'<tr><td class="empty-row" colspan="6">No matching customers.</td></tr>';
 $("customerSummary").textContent=customers.length+" recorded customers · "+Number(salesSummary.customers||0)+" customers ordered in this period";
}
function renderProducts(){
 const products=[...(salesSummary.products||[])].sort((a,b)=>Number(b.sales||0)-Number(a.sales||0)||Number(b.quantity||0)-Number(a.quantity||0));
 $("productRows").innerHTML=products.map(p=>'<tr><td data-sort-value="'+esc(p.name||"Unnamed product")+'"><strong>'+esc(p.name||"Unnamed product")+'</strong></td><td class="numeric" data-sort-value="'+Number(p.quantity||0)+'">'+Number(p.quantity||0).toLocaleString("en-IN")+'</td><td class="numeric" data-sort-value="'+Number(p.orders||0)+'">'+Number(p.orders||0).toLocaleString("en-IN")+'</td><td class="numeric" data-sort-value="'+Number(p.sales||0)+'">'+money(p.sales)+'</td><td class="numeric" data-sort-value="'+(Number(p.quantity||0)?Number(p.sales||0)/Number(p.quantity||0):0)+'">'+money(Number(p.quantity||0)?Number(p.sales||0)/Number(p.quantity||0):0)+'</td></tr>').join("")||'<tr><td class="empty-row" colspan="5">No product sales in this period.</td></tr>';
}
function renderSales(){
 $("rSales").textContent=money(salesSummary.sales);$("rOrders").textContent=Number(salesSummary.orders||0).toLocaleString("en-IN");$("rCustomers").textContent=Number(salesSummary.customers||0).toLocaleString("en-IN");
 renderProducts();renderCustomers();
}
function render(){renderSales();renderAnalytics();renderCustomers();}
function renderAnalytics(){
 if(!analyticsData)return;
 const a=analyticsData;
 $("aUnique").textContent=Number(a.unique_customers||0).toLocaleString("en-IN");
 $("aRepeat").textContent=Number(a.repeat_customers_in_period||0).toLocaleString("en-IN");
 $("aOneTime").textContent=Number(a.one_time_customers_in_period||0).toLocaleString("en-IN");
 $("aVisits").textContent=Number(a.total_visits_in_period||0).toLocaleString("en-IN");
 $("aNew").textContent=Number(a.new_customers_in_period||0).toLocaleString("en-IN");
 const peak=a.peak_hour;$("aPeak").textContent=peak?String(peak.hour).padStart(2,"0")+":00":"—";$("aPeakMeta").textContent=peak?Number(peak.orders||0)+" orders · "+money(peak.sales):"No orders in this period";
 const days=a.weekday_sales||[],max=Math.max(1,...days.map(d=>Number(d.orders||0)));
 $("weekdayChart").innerHTML=days.map(d=>'<div class="bar-row"><strong>'+esc(d.day)+'</strong><div class="bar-track"><div class="bar-fill" style="width:'+Math.max(0,Math.min(100,100*Number(d.orders||0)/max))+'%"></div></div><span class="bar-value">'+Number(d.orders||0)+' orders</span></div>').join("")||'<p class="empty-row">No weekday data.</p>';
 $("weekdayHourRows").innerHTML=(a.weekday_hours||[]).map(d=>'<tr><td data-sort-value="'+esc(d.day)+'">'+esc(d.day)+'</td><td data-sort-value="'+Number(d.hour)+'">'+String(d.hour).padStart(2,"0")+':00–'+String((Number(d.hour)+1)%24).padStart(2,"0")+':00</td><td class="numeric" data-sort-value="'+Number(d.orders||0)+'">'+Number(d.orders||0)+'</td><td class="numeric" data-sort-value="'+Number(d.sales||0)+'">'+money(d.sales)+'</td></tr>').join("")||'<tr><td class="empty-row" colspan="4">No hourly data.</td></tr>';
 $("analyticsCustomerRows").innerHTML=(a.customers||[]).slice(0,250).map(c=>'<tr><td data-sort-value="'+esc(c.name||"Customer")+'"><strong>'+esc(c.name||"Customer")+'</strong></td><td data-sort-value="'+esc(c.phone)+'">'+esc(c.phone)+'</td><td class="numeric" data-sort-value="'+Number(c.visit_count||0)+'">'+Number(c.visit_count||0)+'</td><td class="numeric" data-sort-value="'+Number(c.orders||0)+'">'+Number(c.orders||0)+'</td><td class="numeric" data-sort-value="'+Number(c.spend||0)+'">'+money(c.spend)+'</td><td class="numeric" data-sort-value="'+Number(c.aov||0)+'">'+money(c.aov)+'</td><td data-sort-value="'+(c.last_order?Date.parse(c.last_order):0)+'">'+esc(c.last_order?new Date(c.last_order).toLocaleDateString("en-IN"):"—")+'</td></tr>').join("")||'<tr><td class="empty-row" colspan="7">No customer data.</td></tr>';
}

const tableSortState=new Map();
function sortReportTable(table,th){
 const tbody=table.tBodies[0],index=[...th.parentElement.children].indexOf(th),type=th.dataset.sort||"text",key=table.id+":"+index,dir=tableSortState.get(key)==="asc"?"desc":"asc";
 tableSortState.set(key,dir);
 const rows=[...tbody.rows].filter(row=>!row.querySelector(".empty-row"));
 rows.sort((a,b)=>{const av=a.cells[index]?.dataset.sortValue??a.cells[index]?.textContent??"",bv=b.cells[index]?.dataset.sortValue??b.cells[index]?.textContent??"";const cmp=type==="number"||type==="date"?Number(av||0)-Number(bv||0):String(av).localeCompare(String(bv),undefined,{numeric:true,sensitivity:"base"});return dir==="asc"?cmp:-cmp;});
 rows.forEach(row=>tbody.append(row));
 table.querySelectorAll("th[data-sort] .sort-indicator").forEach(el=>el.textContent="↕");
 const indicator=th.querySelector(".sort-indicator");if(indicator)indicator.textContent=dir==="asc"?"↑":"↓";
}
document.querySelectorAll(".sortable-table th[data-sort]").forEach(th=>{const button=th.querySelector("button");if(button)button.addEventListener("click",()=>sortReportTable(th.closest("table"),th));else th.addEventListener("click",()=>sortReportTable(th.closest("table"),th));});

function csvDownload(filename,rows){
 const csv=rows.map(row=>row.map(value=>'"'+String(value??"").replace(/"/g,'""')+'"').join(",")).join("\r\n");
 const blob=new Blob(["\ufeff"+csv],{type:"text/csv;charset=utf-8"}),url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download=filename;document.body.append(a);a.click();a.remove();URL.revokeObjectURL(url);
}
$("reportPeriod").addEventListener("change",()=>{const custom=$("reportPeriod").value==="custom";$("fromWrap").hidden=!custom;$("toWrap").hidden=!custom;});

$("loadCustomerData").addEventListener("click",loadCustomerDirectory);
$("customerSearch").disabled=true;$("exportCustomers").disabled=true;
$("customerSearch").addEventListener("input",renderCustomers);
$("reportRefresh").addEventListener("click",load);
$("reportLogout").addEventListener("click",()=>{localStorage.removeItem(TOKEN_KEY);sessionStorage.removeItem(REPORT_CACHE_KEY);location.href="orders.html";});
$("exportCustomers").addEventListener("click",()=>csvDownload("TCC-customer-data.csv",[["Name","Mobile","Visits","Orders","Total spend","First order","Last order"],...customerDirectory.map(c=>[c.name,phone(c),c.visit_count,c.orders,c.spend,c.first_order,c.last_order])]));
$("exportProducts").addEventListener("click",()=>csvDownload("TCC-product-wise-sales.csv",[["Product","Units sold","Orders","Sales","Average per unit"],...(salesSummary.products||[]).map(p=>[p.name,p.quantity,p.orders,p.sales,Number(p.quantity||0)?Number(p.sales||0)/Number(p.quantity||0):0])]));
$("reportUpdated").textContent="Reports not loaded yet. Select a period and click Fetch Latest Data.";restoreReportCache();$("productRows").innerHTML="<tr><td class=\"empty-row\" colspan=\"5\">Click Fetch Latest Data to load product sales.</td></tr>";$("exportProducts").disabled=true;