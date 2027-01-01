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
const orderTaxAmount=o=>(o.items||[]).filter(i=>String(i.item_status||"").toLowerCase()!=="cancelled"&&!/water/i.test(String(i.name||""))).reduce((sum,i)=>sum+(Number(i.unit_price||0)+(i.addons||[]).reduce((a,x)=>a+Number(x.price||0),0))*Math.max(1,Number(i.quantity)||1),0)*0.05;
const orderAmount=o=>["cancelled","rejected"].includes(String(o.status||"").toLowerCase())?0:Number(o.total||0)+orderTaxAmount(o);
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
const VISIT_MENU=[{"category":"PACKAGED WATER","name":"Packaged Drinking Water – 500 ml","price":10},{"category":"Hot Coffee","name":"Espresso","price":99},{"category":"Hot Coffee","name":"Hot Americano","price":149},{"category":"Hot Coffee","name":"Latte","price":239},{"category":"Hot Coffee","name":"Cappuccino","price":249},{"category":"Hot Coffee","name":"Mocha","price":259},{"category":"Hot Coffee","name":"Hot Chocolate","price":315},{"category":"Hot Coffee","name":"Spanish Latte","price":299},{"category":"Hot Coffee","name":"Cortado","price":159},{"category":"Hot Coffee","name":"Affogato","price":249},{"category":"Hot Coffee","name":"Apple Pie Latte","price":280},{"category":"Hot Coffee","name":"Biscoff Latte","price":280},{"category":"Hot Coffee","name":"Nutella Latte","price":280},{"category":"DAVIDOFF COFFEE","name":"DAVIDOFF Fine Aroma","price":99},{"category":"DAVIDOFF COFFEE","name":"DAVIDOFF Rich Aroma","price":119},{"category":"DAVIDOFF COFFEE","name":"DAVIDOFF Espresso 57","price":109},{"category":"Cold Coffee","name":"Vietnamese Coffee","price":269},{"category":"Cold Coffee","name":"TCC's Signature Cold Coffee","price":275},{"category":"Cold Coffee","name":"Tiramisu Latte","price":299},{"category":"Cold Coffee","name":"Iced Americano","price":190},{"category":"Cold Coffee","name":"Iced Latte","price":249},{"category":"Cold Coffee","name":"Iced Mocha","price":279},{"category":"Cold Coffee","name":"Spanish Iced Latte","price":299},{"category":"Cold Coffee","name":"Oreo Spanish Latte","price":289},{"category":"Cold Coffee","name":"Biscoff Spanish Latte","price":299},{"category":"Cold Coffee","name":"Orange Espresso","price":289},{"category":"Cold Brew","name":"Mont Blanc","price":350},{"category":"Cold Brew","name":"Orange Fizzy Brew","price":299},{"category":"Cold Brew","name":"Classic Cold Brew","price":279},{"category":"Cold Brew","name":"Cranberry Cold Brew","price":299},{"category":"South Indian Favourites","name":"Maska Bun","price":105},{"category":"South Indian Favourites","name":"Bun Maska with TCC Chai","price":143},{"category":"Teas","name":"Ginger Honey Lemon Tea","price":129},{"category":"Smoothies","name":"Avo Banana Smoothie","price":299},{"category":"Shakes","name":"Biscoff Shake","price":279},{"category":"Shakes","name":"Nutella Shake","price":249},{"category":"Iced Tea","name":"Peach Iced Tea","price":200},{"category":"Iced Tea","name":"Lemon Iced Tea","price":200},{"category":"Iced Tea","name":"Berry Iced Tea","price":200},{"category":"TCC Specials","name":"Sunset Bliss","price":249},{"category":"TCC Specials","name":"Strawberry Ocean","price":269},{"category":"TCC Specials","name":"Emerald Kiss","price":329},{"category":"TCC Specials","name":"Forest Blue","price":289},{"category":"TCC Specials","name":"Strawberry Santa","price":289},{"category":"TCC Specials","name":"Chilli Guava Blast 🍈🌶️🌶","price":249},{"category":"Mojitos","name":"Virgin Mojito","price":219},{"category":"Mojitos","name":"Blueberry Mojito","price":219},{"category":"Fizzy","name":"Orange Fizzy","price":249},{"category":"Matcha","name":"Classic Matcha Hot","price":249},{"category":"Matcha","name":"Classic Matcha Cold","price":269},{"category":"Matcha","name":"Strawberry Matcha","price":299},{"category":"Matcha","name":"Dirty Matcha","price":299},{"category":"Matcha","name":"Mango Matcha","price":299},{"category":"V60","name":"Pour Over","price":450},{"category":"THE MORNING CLUB","name":"Avocado Toast","price":199},{"category":"THE MORNING CLUB","name":"Avocado Egg Toast","price":249},{"category":"THE MORNING CLUB","name":"Chilli Cheese Toast","price":149},{"category":"THE MORNING CLUB","name":"Pineapple Salad","price":179},{"category":"Appetizers · Veg","name":"Broccoli AOP","price":179},{"category":"Appetizers · Veg","name":"French Fries Classic","price":169},{"category":"Appetizers · Veg","name":"Peri Peri French Fries","price":189},{"category":"Appetizers · Veg","name":"Butter Garlic Mushroom","price":243},{"category":"Appetizers · Veg","name":"Potato Cheese Balls","price":158},{"category":"Appetizers · Veg","name":"Corn Ribs","price":159},{"category":"Appetizers · Non-Veg","name":"Creamy Garlic Prawns (King Size)","price":525},{"category":"Appetizers · Non-Veg","name":"Fried Chicken Strips","price":248},{"category":"Appetizers · Non-Veg","name":"Butter Garlic Chicken","price":279},{"category":"Appetizers · Non-Veg","name":"Tuscan Honey Chicken","price":299},{"category":"Appetizers · Non-Veg","name":"Butter Garlic Prawns","price":349},{"category":"Appetizers · Non-Veg","name":"Chicken Alfredo Bliss","price":299},{"category":"Rice Bowls","name":"Emadazi","price":279},{"category":"Rice Bowls","name":"Veggie's & Rice","price":279},{"category":"Pastas","name":"Fettuccine Aglio Olio","price":309},{"category":"Pastas","name":"Penne Arrabbiata","price":289},{"category":"Pastas","name":"Penne Rossa","price":309},{"category":"Pastas","name":"Penne Alfredo","price":289},{"category":"Pastas","name":"Fettuccine Alfredo","price":339},{"category":"Pastas","name":"Fettuccine Al Pesto","price":319},{"category":"Pastas","name":"Mac & Cheese (Veg)","price":269},{"category":"Pizzas · Veg","name":"Italian Margherita","price":249},{"category":"Pizzas · Veg","name":"The Farmer's Pizza","price":299},{"category":"Pizzas · Veg","name":"Pizza Verde","price":329},{"category":"Pizzas · Veg","name":"Pesto Pizza","price":329},{"category":"Pizzas · Non-Veg","name":"BBQ Chicken Pizza","price":399},{"category":"Pizzas · Non-Veg","name":"Pesto Chicken Pizza","price":449},{"category":"Pizzas · Non-Veg","name":"Chicken Pizzaiola","price":429},{"category":"Burgers · Veg","name":"Mushroom Burger","price":238},{"category":"Burgers · Veg","name":"Grilled Paneer Burger","price":248},{"category":"Burgers · Non-Veg","name":"Grilled Chicken Burger","price":238},{"category":"Burgers · Non-Veg","name":"Crispy Chicken Burger","price":248},{"category":"Sandwiches · Veg","name":"Cheese Grilled Sandwich","price":169},{"category":"Sandwiches · Veg","name":"Bombay Street Sandwich","price":169},{"category":"Sandwiches · Veg","name":"Coleslaw Sandwich","price":179},{"category":"Sandwiches · Non-Veg","name":"Crispy Chicken Sandwich","price":209},{"category":"Sandwiches · Non-Veg","name":"Grilled Chicken Sandwich","price":209},{"category":"Sandwiches · Non-Veg","name":"Chicken Club Sandwich","price":289},{"category":"Desserts","name":"Moist Chocolate Slice","price":249},{"category":"Desserts","name":"Blueberry Moist Slice","price":269},{"category":"Desserts","name":"Belgium Truffle Tin","price":230},{"category":"Desserts","name":"Tiramisu Cake Tin","price":230},{"category":"Desserts","name":"Pistachio Tiramisu Tin","price":249},{"category":"Desserts","name":"Biscoff Cheese Cake Tin","price":230},{"category":"Desserts","name":"Blueberry Cheese Cake Tin","price":230},{"category":"Desserts","name":"Coffee Cashew Cake Tin","price":230},{"category":"Desserts","name":"Mini Cake","price":250},{"category":"Desserts","name":"Butter Croissant","price":152},{"category":"Desserts","name":"Chocolate Croissant","price":199},{"category":"Desserts","name":"Choco Lava Croissant","price":219},{"category":"Ice Creams","name":"Malai Masti","price":199},{"category":"Ice Creams","name":"Royal Chikoo","price":169},{"category":"Ice Creams","name":"Vanilla","price":119},{"category":"Ice Creams","name":"Caramel Nuts","price":159},{"category":"Ice Creams","name":"Chocolate","price":149},{"category":"Ice Creams","name":"Strawberry","price":119},{"category":"Ice Creams","name":"Red Velvet","price":159},{"category":"Ice Creams","name":"Oreo Cookies","price":169},{"category":"Ice Creams","name":"Choco Brownie","price":159},{"category":"Ice Creams","name":"Dry Fruit Dream","price":159},{"category":"Ice Creams","name":"Mango","price":119},{"category":"Ice Creams","name":"Kesari Pista","price":159},{"category":"Ice Creams","name":"Butterscotch","price":169},{"category":"Ice Creams","name":"Tutti Frutti","price":149}];
let addProductOrderId="";
function closeVisitProductPicker(){const modal=$("#visitProductPicker");if(modal)modal.remove();addProductOrderId="";}
function openVisitProductPicker(o){
 closeVisitProductPicker();addProductOrderId=o.id;
 const categories=[...new Set(VISIT_MENU.map(p=>p.category))];
 const modal=document.createElement("div");modal.id="visitProductPicker";modal.className="visit-product-picker-backdrop";
 modal.innerHTML='<section class="visit-product-picker" role="dialog" aria-modal="true" aria-labelledby="visitProductPickerTitle"><header><div><small>TCC MENU</small><h3 id="visitProductPickerTitle">Add product to '+esc(o.order_number||"Order")+'</h3></div><button type="button" class="visit-picker-close" aria-label="Close">×</button></header><label class="visit-picker-search"><span>⌕</span><input id="visitProductSearch" type="search" placeholder="Search all menu items…" autocomplete="off"></label><label class="visit-picker-category-label" for="visitProductCategory">Browse by category</label><select id="visitProductCategory"><option value="all">All categories ('+VISIT_MENU.length+')</option>'+categories.map(c=>'<option value="'+esc(c)+'">'+esc(c)+'</option>').join("")+'</select><div class="visit-picker-results" id="visitProductResults"></div><footer><label for="visitProductQty">Quantity</label><div class="visit-picker-qty"><button type="button" id="visitProductQtyMinus" aria-label="Decrease quantity">−</button><input id="visitProductQty" type="number" min="1" max="99" value="1"><button type="button" id="visitProductQtyPlus" aria-label="Increase quantity">+</button></div><p id="visitProductSelection">Select a product to add</p></footer></section>';
 document.body.append(modal);
 let chosen=null;
 const results=$("#visitProductResults"),search=$("#visitProductSearch"),category=$("#visitProductCategory"),qty=$("#visitProductQty");
 const render=()=>{const term=search.value.trim().toLowerCase(),cat=category.value;const list=VISIT_MENU.filter(p=>(cat==="all"||p.category===cat)&&(!term||(p.name+" "+p.category).toLowerCase().includes(term)));results.innerHTML=list.length?list.map((p,i)=>'<button type="button" class="visit-picker-product" data-product-index="'+VISIT_MENU.indexOf(p)+'"><span><b>'+esc(p.name)+'</b><small>'+esc(p.category)+'</small></span><strong>'+esc(money(p.price))+'</strong></button>').join(""):'<p class="visit-picker-empty">No matching products found.</p>';};
 const choose=p=>{chosen=p;$("#visitProductSelection").textContent=p.name+" · "+money(p.price);results.querySelectorAll(".visit-picker-product").forEach(b=>b.classList.toggle("selected",Number(b.dataset.productIndex)===VISIT_MENU.indexOf(p)));};
 results.addEventListener("click",e=>{const b=e.target.closest("[data-product-index]");if(!b)return;choose(VISIT_MENU[Number(b.dataset.productIndex)]);});
 search.addEventListener("input",render);category.addEventListener("change",render);
 $("#visitProductQtyMinus").addEventListener("click",()=>qty.value=Math.max(1,(Number(qty.value)||1)-1));
 $("#visitProductQtyPlus").addEventListener("click",()=>qty.value=Math.min(99,(Number(qty.value)||1)+1));
 modal.querySelector(".visit-picker-close").addEventListener("click",closeVisitProductPicker);
 modal.addEventListener("click",e=>{if(e.target===modal)closeVisitProductPicker();});
 const add=document.createElement("button");add.type="button";add.className="visit-picker-add";add.textContent="Add to order";add.disabled=true;
 modal.querySelector("footer").append(add);
 results.addEventListener("click",()=>{add.disabled=!chosen;});
 add.addEventListener("click",async()=>{if(!chosen)return;const order=orders.find(x=>x.id===addProductOrderId);if(!order)return alert("Order is no longer available. Refresh visits and try again.");const quantity=Math.max(1,Math.min(99,Math.floor(Number(qty.value)||1)));const items=(order.items||[]).slice();items.push({name:chosen.name,quantity,unit_price:chosen.price,category:chosen.category,addons:[],fulfillment_type:"dine-in",item_status:"pending"});add.disabled=true;add.textContent="Adding…";try{await api("edit-order",{method:"PATCH",body:{id:order.id,items}});closeVisitProductPicker();await loadVisits();}catch(e){add.disabled=false;add.textContent="Add to order";alert(e.message||"Unable to add product.");}});
 render();search.focus();
}
async function visitAddProduct(o){openVisitProductPicker(o);}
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
async function printVisit(v,rows){
 const valid=rows.filter(o=>!["cancelled","rejected"].includes(orderStatus(o)));
 const isWater=item=>/water/i.test(String(item.name||""));
 const lineAmount=item=>Math.max(1,Number(item.quantity)||1)*(Number(item.unit_price||0)+(Array.isArray(item.addons)?item.addons.reduce((s,a)=>s+Number(a.price||0),0):0));
 const taxableSubtotal=valid.reduce((sum,o)=>sum+(Array.isArray(o.items)?o.items.filter(i=>String(i.item_status||"").toLowerCase()!=="cancelled"&&!isWater(i)).reduce((s,i)=>s+lineAmount(i),0):0),0);
 const waterSubtotal=valid.reduce((sum,o)=>sum+(Array.isArray(o.items)?o.items.filter(i=>String(i.item_status||"").toLowerCase()!=="cancelled"&&isWater(i)).reduce((s,i)=>s+lineAmount(i),0):0),0);
 const takeawayFees=valid.reduce((sum,o)=>sum+Math.max(0,Number(o.total||0)-(Array.isArray(o.items)?o.items.filter(i=>String(i.item_status||"").toLowerCase()!=="cancelled").reduce((s,i)=>s+lineAmount(i),0):0)),0);
 const gst=taxableSubtotal*0.05,total=taxableSubtotal+waterSubtotal+takeawayFees+gst,width=42;
 const fmt=n=>money(n).replace(/₹/g,"Rs ");
 const lines=["TCC - THE COFFEE CLUB","NELLORE","Good Food, Brighter Days.","-".repeat(width),"CUSTOMER BILL",dateTime(new Date().toISOString()),"Table: "+(v.table_number||"-"),"Customer: "+(v.customer_name||"Guest"),"Mobile: "+(v.customer_phone||"-"),"Visit started: "+dateTime(v.started_at),"Orders: "+rows.length,"-".repeat(width)];
 const wrap=value=>{const words=String(value||"").replace(/[\\r\\n\\t]+/g," ").split(/\\s+/);const out=[];let line="";for(const word of words){if(!word)continue;if(line&&line.length+1+word.length>width){out.push(line);line=word;}else line+=(line?" ":"")+word;}if(line)out.push(line);return out;};
 rows.forEach(o=>{
  lines.push("ORDER: "+(o.order_number||"Order")+"  "+shortTime(o.created_at));
  if(["cancelled","rejected"].includes(orderStatus(o)))lines.push("CANCELLED / REJECTED - EXCLUDED");
  (Array.isArray(o.items)?o.items:[]).filter(item=>String(item.item_status||"").toLowerCase()!=="cancelled").forEach(item=>{
   const qty=Math.max(1,Number(item.quantity)||1),addons=Array.isArray(item.addons)?item.addons:[],addonTotal=addons.reduce((s,a)=>s+Number(a.price||0),0),unit=Number(item.unit_price||0)+addonTotal;
   lines.push(...wrap(qty+" x "+item.name));
   if(addons.length)lines.push(...wrap("  ADD: "+addons.map(a=>a.name).join(", ")));
   if(item.combo_id){lines.push(...wrap("  Combo value: "+fmt(Number(item.combo_original_price||item.unit_price||0)+addonTotal)));lines.push(...wrap("  Combo discount: -"+fmt(Number(item.combo_savings||0))));}
   lines.push("  "+fmt(unit)+" x "+qty+" = "+fmt(qty*unit));
  });
  lines.push("Order total: "+fmt(o.total),"-".repeat(width));
 });
 lines.push("Taxable items: "+fmt(taxableSubtotal),"Water bottles (GST exempt): "+fmt(waterSubtotal));
 if(takeawayFees)lines.push("Takeaway packing: "+fmt(takeawayFees));
 lines.push("GST 5% (excluding water): "+fmt(gst),"-".repeat(width),"GRAND TOTAL: "+fmt(total),"Cancelled/rejected orders excluded.","","Thank you for visiting TCC!","","");
 try{await window.TCCQZ.printText("bill",lines.join("\\n"));}
 catch(error){alert("Could not print the bill. "+(error.message||"Check QZ Tray and the local printer service."));}
}
window.printTccVisitBill=printVisit;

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