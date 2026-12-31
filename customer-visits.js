(()=> {
"use strict";
const API="https://pcxsdypqlavtulidpydn.supabase.co/functions/v1/tcc-orders";
const KEY="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBjeHNkeXBxbGF2dHVsaWRweWRuIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTQ2NzM3MjcsImV4cCI6MjExMDI0OTcyN30.RJ6Q8gcGbC-cfX93oG-6Y7-YGpNkUCDzkrDioTHgM_A";
const TOKEN_KEY="tccOrderDeskSessionV1", $=s=>document.querySelector(s);
let visits=[],orders=[],selectedId="",loading=false,refreshTimer=null;
const money=value=>"₹"+Number(value||0).toLocaleString("en-IN",{maximumFractionDigits:2});
const esc=value=>String(value??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const dateTime=value=>value?new Date(value).toLocaleString("en-IN",{dateStyle:"medium",timeStyle:"short"}):"—";
const shortTime=value=>value?new Date(value).toLocaleTimeString("en-IN",{hour:"numeric",minute:"2-digit"}):"—";
const orderAmount=o=>["cancelled","rejected"].includes(String(o.status||"").toLowerCase())?0:Number(o.total||0);
async function api(action,{method="GET",body}={}){
 const token=localStorage.getItem(TOKEN_KEY)||"";
 if(!token)throw new Error("Please log in again.");
 const response=await fetch(API+"?action="+encodeURIComponent(action),{method,headers:{"Content-Type":"application/json","apikey":KEY,"Authorization":"Bearer "+KEY,"x-tcc-admin-session":token},body:body?JSON.stringify(body):undefined,cache:"no-store"});
 const data=await response.json().catch(()=>({}));
 if(!response.ok)throw new Error(data.error||"Unable to load customer visits.");
 return data;
}
function orderStatus(o){return String(o.status||"new").toLowerCase();}
function visitOrders(visit){return orders.filter(o=>o.visit_id===visit.id).sort((a,b)=>(Date.parse(a.created_at)||0)-(Date.parse(b.created_at)||0));}
function totalFor(visit){return visitOrders(visit).reduce((sum,o)=>sum+orderAmount(o),0);}
function isActive(visit){return !visit.closed_at;}
function getFilteredVisits(){
 const mode=$("#customerVisitsStatus")?.value||"active",search=($("#customerVisitsSearch")?.value||"").trim().toLowerCase();
 return visits.filter(v=>(mode==="all"||(mode==="active"&&isActive(v))||(mode==="completed"&&!isActive(v)))&&(!search||[v.table_number,v.customer_name,v.customer_phone].some(x=>String(x||"").toLowerCase().includes(search))));
}
function renderMetrics(){
 const active=visits.filter(isActive),completed=visits.filter(v=>!isActive(v)),validOrders=orders.filter(o=>!["cancelled","rejected"].includes(orderStatus(o))),sales=validOrders.reduce((s,o)=>s+Number(o.total||0),0);
 $("#customerVisitsMetrics").innerHTML=[
  ["Active visits",active.length],["Completed today",completed.length],["Total orders",validOrders.length],["Today's order value",money(sales)]
 ].map(([label,value])=>'<article class="customer-visits-metric"><small>'+esc(label)+'</small><strong>'+esc(value)+'</strong></article>').join("");
}
function renderList(){
 const list=$("#customerVisitsList"),filtered=getFilteredVisits();
 $("#customerVisitsSummary").textContent=filtered.length+" visit"+(filtered.length===1?"":"s")+" · "+visits.filter(isActive).length+" active · "+visits.filter(v=>!isActive(v)).length+" completed today";
 list.replaceChildren();
 if(!filtered.length){const p=document.createElement("p");p.className="customer-visits-empty";p.textContent="No visits found for this filter.";list.append(p);$("#customerVisitDetails").innerHTML='<p class="customer-visits-empty">Choose another status or search.</p>';return;}
 if(!filtered.some(v=>v.id===selectedId))selectedId=filtered[0].id;
 filtered.forEach(v=>{
  const count=visitOrders(v).length,total=totalFor(v),card=document.createElement("button");
  card.type="button";card.className="customer-visit-card"+(v.id===selectedId?" selected":"");
  card.innerHTML='<span class="customer-visit-table">'+esc(v.table_number||"—")+'</span><span class="customer-visit-main"><strong>'+esc(v.customer_name||"Guest")+'</strong><small>'+esc(v.customer_phone||"No mobile")+' · Started '+esc(shortTime(v.started_at))+'</small><span class="customer-visit-meta"><b>'+count+' order'+(count===1?"":"s")+'</b><b>'+esc(money(total))+'</b></span></span><span class="customer-visit-state '+(isActive(v)?"":"completed")+'">'+(isActive(v)?"Active":"Completed")+'</span>';
  card.addEventListener("click",()=>{selectedId=v.id;renderList();});
  list.append(card);
 });
 renderDetail(filtered.find(v=>v.id===selectedId));
}
async function visitChangeTable(v){const t=prompt("New table number:",v.table_number||"");if(!t)return;try{await api("manage-visit-table",{method:"PATCH",body:{id:v.id,table_number:t}});await loadVisits();}catch(e){alert(e.message||"Unable to change table.");}}
async function visitMerge(v){const a=visits.filter(x=>x.id!==v.id);if(!a.length)return alert("No other visits available.");const menu=a.map((x,i)=>(i+1)+". "+(x.customer_name||"Guest")+" · Table "+x.table_number+" · "+shortTime(x.started_at)).join("\n");const answer=prompt("Enter visit numbers to merge, comma-separated:\n"+menu);if(!answer)return;const ids=[...new Set(answer.split(",").map(x=>a[Number(x.trim())-1]?.id).filter(Boolean))];if(!ids.length)return alert("No valid visits selected.");if(!confirm("Merge selected visits into this visit?"))return;try{await api("merge-order-visits",{method:"PATCH",body:{target_id:v.id,source_ids:ids}});await loadVisits();}catch(e){alert(e.message||"Unable to merge visits.");}}
async function visitAddProduct(o){const name=prompt("Product name:");if(!name?.trim())return;const p=prompt("Unit price (₹):","0");if(p===null)return;const price=Number(p);if(!Number.isFinite(price)||price<0)return alert("Invalid price.");const q=prompt("Quantity:","1");if(q===null)return;const items=(o.items||[]).slice();items.push({name:name.trim(),quantity:Math.max(1,Math.min(99,Math.floor(Number(q)||1))),unit_price:price,category:"Manual addition",addons:[],fulfillment_type:"dine-in",item_status:"pending"});try{await api("edit-order",{method:"PATCH",body:{id:o.id,items}});await loadVisits();}catch(e){alert(e.message||"Unable to add product.");}}
async function visitRemoveProduct(o){const items=(o.items||[]).slice();if(items.length<2)return alert("This is the last product. Cancel or archive the whole order instead.");const menu=items.map((x,i)=>(i+1)+". "+x.name+" × "+x.quantity).join("\n");const n=Number(prompt("Remove which product? Enter its number:\n"+menu));if(!Number.isInteger(n)||n<1||n>items.length)return;if(!confirm("Remove "+items[n-1].name+" from this order?"))return;items.splice(n-1,1);try{await api("edit-order",{method:"PATCH",body:{id:o.id,items}});await loadVisits();}catch(e){alert(e.message||"Unable to remove product.");}}
async function visitMoveOrder(o){const a=visits.filter(x=>x.id!==selectedId);if(!a.length)return alert("No other visits available.");const menu=a.map((x,i)=>(i+1)+". "+(x.customer_name||"Guest")+" · Table "+x.table_number).join("\n");const n=Number(prompt("Move "+o.order_number+" to visit number:\n"+menu));const d=a[n-1];if(!d)return;if(!confirm("Move order to table "+d.table_number+"?"))return;try{await api("move-order-to-visit",{method:"PATCH",body:{order_id:o.id,visit_id:d.id}});await loadVisits();}catch(e){alert(e.message||"Unable to move order.");}}
function renderDetail(v){
 const panel=$("#customerVisitDetails");if(!v){panel.innerHTML='<p class="customer-visits-empty">Select a visit to view its orders.</p>';return;}
 const rows=visitOrders(v),valid=rows.filter(o=>!["cancelled","rejected"].includes(orderStatus(o))),total=valid.reduce((s,o)=>s+Number(o.total||0),0),delivered=rows.filter(o=>orderStatus(o)==="completed").length,inProgress=rows.filter(o=>["accepted","preparing","ready"].includes(orderStatus(o))).length;
 const statusLabel=v.closed_at?(v.close_reason==="auto_inactive"?"Automatically closed":"Manually closed"):"Active visit";
 const action='<button class="customer-visit-action" id="changeVisitTable" type="button">Change Table</button><button class="customer-visit-action" id="mergeCustomerVisits" type="button">Merge Visits</button>'+(v.closed_at?"":'<button class="customer-visit-action danger" id="closeCustomerVisit" type="button">Close Visit</button>');
 panel.innerHTML='<div class="customer-visit-detail-head"><div class="customer-visit-detail-title"><span class="customer-visit-detail-table">'+esc(v.table_number||"—")+'</span><div><h3>'+esc(v.customer_name||"Guest")+'</h3><p>'+esc(v.customer_phone||"No mobile number")+' · Started '+esc(dateTime(v.started_at))+'</p></div></div><div class="customer-visit-detail-actions"><button class="customer-visit-action primary" id="printCustomerVisit" type="button">▤ Print Bill</button>'+action+'</div></div>'+
 '<div class="customer-visit-stats"><div class="customer-visit-stat"><small>Total orders</small><strong>'+rows.length+'</strong></div><div class="customer-visit-stat"><small>Order value</small><strong>'+esc(money(total))+'</strong></div><div class="customer-visit-stat"><small>Completed</small><strong>'+delivered+'</strong></div><div class="customer-visit-stat"><small>In progress</small><strong>'+inProgress+'</strong></div></div>'+
 '<div class="customer-visit-orders-title"><h4>Orders in this visit</h4><small>'+esc(statusLabel)+'</small></div><div class="customer-visit-orders">'+(rows.length?rows.map(o=>{
  const status=orderStatus(o),items=Array.isArray(o.items)?o.items:[];
  const itemHtml=items.map(item=>{const addons=Array.isArray(item.addons)?item.addons:[],addonTotal=addons.reduce((s,a)=>s+Number(a.price||0),0),line=Number(item.quantity||1)*(Number(item.unit_price||0)+addonTotal);return '<div class="customer-visit-order-item"><span>'+esc(item.quantity||1)+' × '+esc(item.name||"Item")+(addons.length?' <small>('+esc(addons.map(a=>a.name).join(", "))+')</small>':'')+'</span><b>'+esc(money(line))+'</b></div>';}).join("");
  return '<article class="customer-visit-order"><div class="customer-visit-order-head"><strong>'+esc(o.order_number||"Order")+' · '+esc(shortTime(o.created_at))+'</strong><span class="customer-visit-order-status '+esc(status)+'">'+esc(status.replace(/_/g," "))+'</span></div><div class="customer-visit-order-items">'+(itemHtml||'<small>No item details</small>')+'</div><div class="customer-visit-order-total"><span>Order total</span><span>'+esc(money(o.total))+'</span></div><div class="customer-visit-order-actions"><button class="customer-visit-action" data-vadd="'+esc(o.id)+'" type="button">+ Add Product</button><button class="customer-visit-action" data-vremove="'+esc(o.id)+'" type="button">Remove Product</button><button class="customer-visit-action" data-vmove="'+esc(o.id)+'" type="button">Move Order</button></div></article>';
 }).join(""):'<p class="customer-visits-empty">No orders are linked to this visit yet.</p>')+'</div>'+
 '<div class="customer-visit-total"><span>Visit Total ('+rows.length+' orders)</span><strong>'+esc(money(total))+'</strong></div>'+
 (v.closed_at?'<p class="customer-visit-closed-note">'+esc(statusLabel)+' at '+esc(dateTime(v.closed_at))+(v.close_reason==="auto_inactive"?" after 2 hours without a new order.":".")+'</p>':'<p class="customer-visit-closed-note">This visit will automatically close after 2 hours without a new order.</p>');
 $("#printCustomerVisit")?.addEventListener("click",()=>printVisit(v,rows));
 $("#changeVisitTable")?.addEventListener("click",()=>visitChangeTable(v));
 $("#mergeCustomerVisits")?.addEventListener("click",()=>visitMerge(v));
 panel.querySelectorAll("[data-vadd]").forEach(b=>b.addEventListener("click",()=>{const o=rows.find(x=>x.id===b.dataset.vadd);if(o)visitAddProduct(o);}));
 panel.querySelectorAll("[data-vremove]").forEach(b=>b.addEventListener("click",()=>{const o=rows.find(x=>x.id===b.dataset.vremove);if(o)visitRemoveProduct(o);}));
 panel.querySelectorAll("[data-vmove]").forEach(b=>b.addEventListener("click",()=>{const o=rows.find(x=>x.id===b.dataset.vmove);if(o)visitMoveOrder(o);}));

 $("#closeCustomerVisit")?.addEventListener("click",()=>closeVisit(v));
}
function printVisit(v,rows){
 const popup=window.open("","_blank","width=420,height=800");if(!popup){alert("Please allow pop-ups to print the POS bill.");return;}
 const valid=rows.filter(o=>!["cancelled","rejected"].includes(orderStatus(o))),total=valid.reduce((s,o)=>s+Number(o.total||0),0);
 const orderMarkup=rows.map(o=>{
  const items=Array.isArray(o.items)?o.items:[],cancelled=["cancelled","rejected"].includes(orderStatus(o));
  const lines=items.map(item=>{const addons=Array.isArray(item.addons)?item.addons:[],addonTotal=addons.reduce((s,a)=>s+Number(a.price||0),0),qty=Math.max(1,Number(item.quantity)||1),unit=Number(item.unit_price||0)+addonTotal;return '<tr><td>'+esc(item.name||"Item")+(addons.length?'<small class="addon">'+esc(addons.map(a=>a.name).join(", "))+'</small>':'')+'</td><td class="num">'+qty+'</td><td class="num">'+money(unit)+'</td><td class="num">'+money(qty*unit)+'</td></tr>';}).join("");
  return '<section class="order"><div class="orderhead"><b>'+esc(o.order_number||"Order")+'</b><span>'+esc(shortTime(o.created_at))+'</span></div>'+(cancelled?'<p class="void">CANCELLED / REJECTED — EXCLUDED FROM TOTAL</p>':'')+'<table><thead><tr><th>Item</th><th>Qty</th><th>Rate</th><th>Amt</th></tr></thead><tbody>'+lines+'</tbody></table><div class="subtotal"><span>Order total</span><b>'+money(o.total)+'</b></div></section>';
 }).join("");
 const html='<!doctype html><html><head><meta charset="utf-8"><title>TCC Visit Bill</title><style>*{box-sizing:border-box}body{width:72mm;margin:0 auto;padding:2mm;color:#111;font:11px/1.35 Arial,sans-serif}h1{margin:0;text-align:center;font:700 20px Georgia,serif}p{margin:3px 0;text-align:center}.rule{border-top:1px dashed #333;margin:8px 0}.meta{display:flex;justify-content:space-between;gap:8px;margin:3px 0}.order{margin:8px 0;page-break-inside:avoid}.orderhead,.subtotal{display:flex;justify-content:space-between;gap:8px;margin:5px 0}table{width:100%;border-collapse:collapse;font-size:10px}th{text-align:left;border-bottom:1px solid #222;padding:4px 1px}td{padding:4px 1px;vertical-align:top;border-bottom:1px dotted #bbb}.num{text-align:right;white-space:nowrap}.addon{display:block;color:#555;font-size:9px}.void{font-weight:bold;text-align:center}.grand{display:flex;justify-content:space-between;gap:8px;font-size:16px;font-weight:bold;margin:10px 0}.foot{text-align:center;margin-top:12px}@page{size:80mm auto;margin:3mm}@media print{body{width:72mm;padding:0}}</style></head><body><h1>TCC</h1><p><b>THE COFFEE CLUB · NELLORE</b></p><p>Good Food, Brighter Days.</p><div class="rule"></div><div class="meta"><b>Visit Bill</b><span>'+esc(dateTime(new Date().toISOString()))+'</span></div><div class="meta"><span>Table: <b>'+esc(v.table_number||"—")+'</b></span><span>Orders: '+rows.length+'</span></div><div class="meta"><span>Customer: '+esc(v.customer_name||"Guest")+'</span></div><div class="meta"><span>Mobile: '+esc(v.customer_phone||"—")+'</span></div><div class="meta"><span>Visit started: '+esc(dateTime(v.started_at))+'</span></div><div class="rule"></div>'+orderMarkup+'<div class="rule"></div><div class="grand"><span>GRAND TOTAL</span><span>'+money(total)+'</span></div><p>Cancelled/rejected orders are excluded.</p><div class="rule"></div><p class="foot">Thank you for visiting TCC!</p></body></html>';
 popup.document.open();popup.document.write(html);popup.document.close();popup.focus();setTimeout(()=>{popup.print();},350);popup.onafterprint=()=>popup.close();
}
async function closeVisit(v){
 if(!confirm("Close this visit for "+(v.customer_name||"Guest")+" at table "+v.table_number+"? Orders will remain unchanged."))return;
 try{await api("close-order-visit",{method:"PATCH",body:{id:v.id}});await loadVisits();}catch(error){$("#customerVisitsError").textContent=error.message||"Unable to close this visit.";}
}
async function loadVisits(){
 if(loading)return;loading=true;$("#customerVisitsError").textContent="";$("#customerVisitsRefresh").disabled=true;$("#customerVisitsRefresh").textContent="Fetching…";
 try{
  const data=await api("customer-visits");visits=Array.isArray(data.visits)?data.visits:[];orders=Array.isArray(data.orders)?data.orders:[];
  renderMetrics();renderList();
 }catch(error){$("#customerVisitsError").textContent=error.message||"Unable to load visits.";if(/log in/i.test(error.message)){localStorage.removeItem(TOKEN_KEY);}}
 finally{loading=false;$("#customerVisitsRefresh").disabled=false;$("#customerVisitsRefresh").textContent="↻ Fetch Latest Data";}
}
function setVisitView(){
 const section=$("#customerVisitsView");section.hidden=false;
 const hide=["#menuUpdatesView","#customerEngagementView","#billAssistancePanel","#historyTabs","#stats","#historyTools",".toolbar","#resultsSummary","#dashboardError","#ordersList","#loadMoreOrdersButton",".desk-main>footer"];
 hide.forEach(sel=>document.querySelectorAll(sel).forEach(el=>el.hidden=true));
 document.querySelectorAll(".sidebar-nav .sidebar-link").forEach(el=>{el.classList.remove("active");el.setAttribute("aria-pressed","false");el.removeAttribute("aria-current");});
 const nav=$("#sidebarCustomerVisitsButton");nav.classList.add("active");nav.setAttribute("aria-pressed","true");
 loadVisits();if(refreshTimer)clearInterval(refreshTimer);refreshTimer=setInterval(()=>{if(!section.hidden&&localStorage.getItem(TOKEN_KEY))loadVisits();},60000);
}
function restoreOrderDesk(){
 const section=$("#customerVisitsView");if(section.hidden)return;section.hidden=true;clearInterval(refreshTimer);refreshTimer=null;
 ["#billAssistancePanel","#historyTabs","#stats",".toolbar","#resultsSummary","#dashboardError","#ordersList"].forEach(sel=>document.querySelectorAll(sel).forEach(el=>el.hidden=false));
 const trash=$("#trashViewButton");if(trash?.classList.contains("trash-active")){$("#historyTools").hidden=true;$("#loadMoreOrdersButton").hidden=true;}else{$("#historyTools").hidden=!$("#sidebarHistoryButton").classList.contains("active");}
}
function init(){
 const nav=$("#sidebarCustomerVisitsButton");if(!nav)return;
 nav.addEventListener("click",e=>{e.preventDefault();e.stopPropagation();setVisitView();});
 document.querySelector(".sidebar-nav")?.addEventListener("click",e=>{if(!e.target.closest("#sidebarCustomerVisitsButton"))restoreOrderDesk();});
 $("#customerVisitsRefresh")?.addEventListener("click",loadVisits);
 $("#customerVisitsStatus")?.addEventListener("change",renderList);
 $("#customerVisitsSearch")?.addEventListener("input",renderList);
 $("#logoutButton")?.addEventListener("click",restoreOrderDesk);
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init);else init();
})();