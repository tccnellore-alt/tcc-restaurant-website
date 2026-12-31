(function(){
 "use strict";
 const API="https://pcxsdypqlavtulidpydn.supabase.co/functions/v1/tcc-orders";
 const TOKEN_KEY="tccOrderDeskSessionV1";
 const $=id=>document.getElementById(id);
 const style=document.createElement("style");
 style.textContent=`
 .customer-engagement-view{padding:22px 26px 34px;color:var(--text,#183b2b)}
 .customer-engagement-heading{display:flex;align-items:center;justify-content:space-between;gap:18px;margin:8px 0 22px}
 .customer-engagement-heading h2{margin:3px 0 5px;font:700 clamp(25px,3vw,34px)/1.1 Georgia,serif;color:var(--heading,#153b29)}
 .customer-engagement-heading p:not(.assistance-kicker){margin:0;color:var(--muted,#667267)}
 .customer-engagement-tabs{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin-bottom:16px}
 .customer-engagement-tab{min-height:54px;padding:12px 16px;border:1px solid #cdbb8c;border-radius:13px;background:#fffaf0;color:#294a35;font:inherit;font-weight:800;font-size:14px;line-height:1.3;cursor:pointer}
 .customer-engagement-tab.active{background:#173c2b;color:#fffaf0;border-color:#c9a85f;box-shadow:0 5px 14px rgba(23,60,43,.12)}
 .customer-engagement-metrics{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;margin:0 0 16px}
 .customer-engagement-metrics article{padding:15px 17px;border:1px solid #e0d3b6;border-radius:13px;background:var(--panel,#fffdf8);display:grid;gap:6px}
 .customer-engagement-metrics span{font-size:12px;color:var(--muted,#687268);font-weight:700}
 .customer-engagement-metrics strong{font:800 27px/1.1 Georgia,serif;color:var(--heading,#153b29)}
 .customer-engagement-status{font-size:12px;color:var(--muted,#687268);margin:8px 0}
 .customer-engagement-table-wrap{border:1px solid #dfd2b7;border-radius:14px;background:var(--panel,#fffdf8);overflow:hidden}
 .customer-engagement-table-scroll{overflow-x:auto}
 .customer-engagement-table-scroll table{width:100%;min-width:680px;border-collapse:collapse;font-size:13px}
 .customer-engagement-table-scroll th{padding:12px 13px;text-align:left;background:#173c2b;color:#fffaf0;font-weight:800;white-space:nowrap}
 .customer-engagement-table-scroll td{padding:12px 13px;border-bottom:1px solid #eee6d6;color:var(--text,#243b2d);vertical-align:middle}
 .customer-engagement-table-scroll tr:last-child td{border-bottom:0}
 .engagement-source,.engagement-status{display:inline-flex;padding:5px 9px;border-radius:999px;font-size:11px;font-weight:800;white-space:nowrap}
 .engagement-source.menu{background:#e5f0df;color:#275a32}.engagement-source.after-order{background:#eee4fa;color:#593b7e}
 .engagement-status.pending{background:#fff0cf;color:#82570b}.engagement-status.attended{background:#e1f1e5;color:#235b37}
 .engagement-empty,.engagement-loading{padding:24px!important;text-align:center;color:var(--muted,#687268)!important}
 .customer-engagement-note{margin:10px 2px 0;color:var(--muted,#687268);font-size:12px;line-height:1.5}
 .customer-engagement-more{margin-top:14px}
 .customer-engagement-error{color:#a62d2d;font-size:13px}
 @media(max-width:700px){.customer-engagement-view{padding:16px 13px 28px}.customer-engagement-heading{align-items:flex-start;flex-direction:column}.customer-engagement-heading #customerEngagementRefresh{width:100%}.customer-engagement-tabs{grid-template-columns:1fr}.customer-engagement-metrics{gap:7px}.customer-engagement-metrics article{padding:11px 9px}.customer-engagement-metrics span{font-size:10px}.customer-engagement-metrics strong{font-size:22px}}
 `;
 document.head.append(style);
 const view=$("customerEngagementView"),nav=$("sidebarCustomerEngagementButton");
 if(!view||!nav)return;
 const tabs={clicks:$("googleReviewClicksTab"),bills:$("billRequestHistoryTab")};
 const table=$("customerEngagementTable"),metrics=$("customerEngagementMetrics"),status=$("customerEngagementStatus"),error=$("customerEngagementError"),more=$("customerEngagementMore");
 let active="clicks",offset=0,hasMore=false,busy=false,clickSummary={total:0,menu_clicks:0,after_order_clicks:0},rows=[];
 const esc=v=>String(v??"").replace(/[&<>"']/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));
 const date=v=>{const d=new Date(v);return Number.isFinite(d.getTime())?d.toLocaleString("en-IN",{dateStyle:"medium",timeStyle:"short"}):"—";};
 async function request(action,query={}){
  const token=localStorage.getItem(TOKEN_KEY)||"";
  if(!token)throw new Error("Please sign in to the Order Desk again.");
  const url=new URL(API);url.searchParams.set("action",action);Object.entries(query).forEach(([k,v])=>url.searchParams.set(k,String(v)));
  const response=await fetch(url,{headers:{"apikey":"eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBjeHNkeXBxbGF2dHVsaWRweWRuIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTQ2NzM3MjcsImV4cCI6MjExMDI0OTcyN30.RJ6Q8gcGbC-cfX93oG-6Y7-YGpNkUCDzkrDioTHgM_A","Authorization":"Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBjeHNkeXBxbGF2dHVsaWRweWRuIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTQ2NzM3MjcsImV4cCI6MjExMDI0OTcyN30.RJ6Q8gcGbC-cfX93oG-6Y7-YGpNkUCDzkrDioTHgM_A","x-tcc-admin-session":token},cache:"no-store"});
  const data=await response.json().catch(()=>({}));if(!response.ok)throw new Error(data.error||"Unable to fetch customer engagement data.");return data;
 }
 function renderMetrics(){
  if(active==="clicks"){
   metrics.innerHTML='<article><span>Total Google clicks</span><strong>'+Number(clickSummary.total||0).toLocaleString("en-IN")+'</strong></article><article><span>From menu</span><strong>'+Number(clickSummary.menu_clicks||0).toLocaleString("en-IN")+'</strong></article><article><span>After ordering</span><strong>'+Number(clickSummary.after_order_clicks||0).toLocaleString("en-IN")+'</strong></article>';
  }else{
   const pending=rows.filter(x=>x.status==="pending").length,attended=rows.filter(x=>x.status==="attended").length;
   metrics.innerHTML='<article><span>Requests loaded</span><strong>'+rows.length+'</strong></article><article><span>Pending</span><strong>'+pending+'</strong></article><article><span>Attended</span><strong>'+attended+'</strong></article>';
  }
 }
 function renderRows(){
  if(active==="clicks"){
   table.innerHTML='<div class="customer-engagement-table-scroll"><table><thead><tr><th>Date &amp; time</th><th>Source</th><th>Order / table</th><th>Customer</th><th>Mobile</th></tr></thead><tbody>'+
    (rows.length?rows.map(r=>'<tr><td>'+esc(date(r.created_at))+'</td><td><span class="engagement-source '+(r.source==="after_order"?"after-order":"menu")+'">'+(r.source==="after_order"?"After order":"Menu")+'</span></td><td>'+esc(r.order_number||r.table_number||"—")+'</td><td>'+esc(r.customer_name||"—")+'</td><td>'+esc(r.customer_phone||"—")+'</td></tr>').join(""):'<tr><td colspan="5" class="engagement-empty">No Google rating clicks recorded yet.</td></tr>')+
    '</tbody></table></div><p class="customer-engagement-note">Menu clicks are linked to a recent order on the scanned table when available; otherwise they remain anonymous. After-order clicks are linked directly to the order.</p>';
  }else{
   table.innerHTML='<div class="customer-engagement-table-scroll"><table><thead><tr><th>Requested</th><th>Table</th><th>Status</th><th>Attended</th><th>Customer</th><th>Mobile</th></tr></thead><tbody>'+
    (rows.length?rows.map(r=>'<tr><td>'+esc(date(r.created_at))+'</td><td><strong>'+esc(r.table_number||"—")+'</strong></td><td><span class="engagement-status '+(r.status==="attended"?"attended":"pending")+'">'+(r.status==="attended"?"Attended":"Pending")+'</span></td><td>'+esc(r.attended_at?date(r.attended_at):"—")+'</td><td>'+esc(r.customer_name||"—")+'</td><td>'+esc(r.customer_phone||"—")+'</td></tr>').join(""):'<tr><td colspan="6" class="engagement-empty">No bill requests recorded yet.</td></tr>')+
    '</tbody></table></div><p class="customer-engagement-note">Customer details are shown only when the customer number was prefilled in checkout and available when the bill request was sent. Otherwise, only the bill request is listed.</p>';
  }
  renderMetrics();more.hidden=!hasMore;
 }
 async function load(reset=true){
  if(busy)return;busy=true;error.textContent="";if(reset){offset=0;rows=[];table.innerHTML='<p class="engagement-loading">Loading…</p>';}
  status.textContent="Fetching latest data…";more.disabled=true;
  try{
   const action=active==="clicks"?"google-review-click-report":"bill-request-history";
   const data=await request(action,{offset,limit:50});
   rows=reset?(data.clicks||data.requests||[]):rows.concat(data.clicks||data.requests||[]);
   hasMore=!!data.has_more;offset+=50;
   if(active==="clicks")clickSummary={total:data.total||0,menu_clicks:data.menu_clicks||0,after_order_clicks:data.after_order_clicks||0};
   renderRows();status.textContent="Updated "+new Date().toLocaleString("en-IN");
  }catch(e){error.textContent=e.message||"Unable to load data.";table.innerHTML='<p class="engagement-empty">Data could not be loaded.</p>';status.textContent="Fetch failed.";}
  finally{busy=false;more.disabled=false;}
 }
 function setTab(next){active=next;offset=0;rows=[];Object.entries(tabs).forEach(([key,button])=>{const selected=key===next;button.classList.toggle("active",selected);button.setAttribute("aria-selected",String(selected));});load(true);}
 function open(){
  view.hidden=false;
  ["menuUpdatesView","billAssistancePanel","historyTabs","stats","historyTools","filters","resultsSummary","dashboardError","ordersList","loadMoreOrdersButton"].forEach(id=>{const el=$(id);if(el)el.hidden=true;});
  const toolbar=document.querySelector(".toolbar");if(toolbar)toolbar.hidden=true;
  document.querySelectorAll(".sidebar-nav .sidebar-link").forEach(el=>el.classList.remove("active"));
  nav.classList.add("active");nav.setAttribute("aria-pressed","true");
  load(true);
 }
 function close(target){
  view.hidden=true;nav.classList.remove("active");nav.setAttribute("aria-pressed","false");
  if(target?.id==="sidebarMenuUpdatesButton")return;
  ["billAssistancePanel","stats","resultsSummary","dashboardError","ordersList"].forEach(id=>{const el=$(id);if(el)el.hidden=false;});
  const historyActive=$("sidebarHistoryButton")?.classList.contains("active");
  const trashActive=$("trashViewButton")?.classList.contains("trash-active");
  const hist=$("historyTools");if(hist)hist.hidden=!historyActive;
  const tabsEl=$("historyTabs");if(tabsEl)tabsEl.hidden=!historyActive||trashActive;
  const filters=$("filters");if(filters)filters.hidden=!!trashActive;
  const toolbar=document.querySelector(".toolbar");if(toolbar)toolbar.hidden=!!trashActive;
 }
 nav.addEventListener("click",open);
 document.querySelector(".sidebar-nav")?.addEventListener("click",event=>{if(event.target.closest("#sidebarCustomerEngagementButton"))return;close(event.target.closest(".sidebar-link"));});
 tabs.clicks.addEventListener("click",()=>setTab("clicks"));
 tabs.bills.addEventListener("click",()=>setTab("bills"));
 $("customerEngagementRefresh").addEventListener("click",()=>load(true));
 more.addEventListener("click",()=>load(false));
})();