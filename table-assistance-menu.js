(function(){
 const API="https://pcxsdypqlavtulidpydn.supabase.co/functions/v1/tcc-orders";
 const KEY="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBjeHNkeXBxbGF2dHVsaWRweWRuIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTQ2NzM3MjcsImV4cCI6MjExMDI0OTcyN30.RJ6Q8gcGbC-cfX93oG-6Y7-YGpNkUCDzkrDioTHgM_A";
 const token=new URLSearchParams(location.search).get("tcc_qr")?.trim();if(!token)return;
 const slot=document.querySelector(".menu-intro-actions");if(!slot)return;
 const style=document.createElement("style");style.textContent=`
 .menu-intro-actions{display:block!important;margin:18px 0 0!important;width:100%!important}
 .tcc-table-actions{padding:13px;border:1px solid rgba(237,221,181,.25);border-radius:16px;background:rgba(255,255,255,.07)}
 .tcc-table-actions-heading{margin:0 0 10px;color:#e8dfc9;font:800 9px/1.2 Manrope,Arial,sans-serif;letter-spacing:.16em;text-transform:uppercase}
 .tcc-table-actions-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px}
 .tcc-table-action{display:flex;min-height:54px;align-items:center;justify-content:center;gap:8px;padding:11px 10px;border:1px solid rgba(237,221,181,.3);border-radius:12px;background:#fffaf0;color:#173c2b;font:800 13px/1.2 Manrope,Arial,sans-serif;cursor:pointer;box-shadow:0 5px 16px #071d1330}
 .tcc-table-action span{font-size:17px}
 .tcc-table-action.bill{background:#e8dfc9}
 .tcc-table-action:disabled{opacity:.78;cursor:default}
 .tcc-table-action-note{display:none;margin:9px 2px 0;color:#e8efdf;font:600 11px/1.4 Manrope,Arial,sans-serif}
 @media(max-width:360px){.tcc-table-actions-grid{gap:7px}.tcc-table-action{font-size:11px;padding:10px 6px}}
 .tcc-bill-confirm{width:min(calc(100% - 36px),360px);padding:24px;border:1px solid #d6c79e;border-radius:20px;background:#fffdf7;color:#173c2b;box-shadow:0 22px 70px #0005;font-family:Manrope,Arial,sans-serif}
 .tcc-bill-confirm::backdrop{background:rgba(8,25,17,.62);backdrop-filter:blur(3px)}
 .tcc-bill-confirm h3{margin:0 0 9px;font-size:19px;line-height:1.3}
 .tcc-bill-confirm p{margin:0 0 20px;color:#526456;font-size:13px;line-height:1.55}
 .tcc-bill-confirm-actions{display:grid;grid-template-columns:1fr 1fr;gap:10px}
 .tcc-bill-confirm-actions button{min-height:44px;border-radius:11px;padding:10px 8px;font:800 12px Manrope,Arial,sans-serif;cursor:pointer}
 .tcc-bill-confirm-send{border:1px solid #174b35;background:#174b35;color:#fffaf0}
 .tcc-bill-confirm-cancel{border:1px solid #d8ddcf;background:#f3f3eb;color:#244331}
 `;document.head.append(style);
 const actions=document.createElement("section");actions.className="tcc-table-actions";actions.setAttribute("aria-label","Table assistance");
 actions.innerHTML='<p class="tcc-table-actions-heading">Need anything else?</p><div class="tcc-table-actions-grid"><button type="button" class="tcc-table-action staff"><span aria-hidden="true">♧</span>Call Staff</button><button type="button" class="tcc-table-action bill"><span aria-hidden="true">▤</span>Request Bill</button></div><p class="tcc-table-action-note" role="status"></p>';
 slot.replaceChildren(actions);
 const note=actions.querySelector(".tcc-table-action-note");let wasValid=false;
 const buttons={staff:actions.querySelector(".staff"),bill:actions.querySelector(".bill")};
 const labels={staff:"Call Staff",bill:"Request Bill"};
 const billDialog=document.createElement("dialog");
 billDialog.className="tcc-bill-confirm";
 billDialog.setAttribute("aria-labelledby","tccBillConfirmTitle");
 billDialog.innerHTML='<h3 id="tccBillConfirmTitle">Request your bill?</h3><p>Would you like us to send a bill request to the bill counter?</p><div class="tcc-bill-confirm-actions"><button type="button" class="tcc-bill-confirm-send">Send Request</button><button type="button" class="tcc-bill-confirm-cancel">Cancel</button></div>';
 document.body.append(billDialog);
 const closeBillDialog=()=>billDialog.close();
 billDialog.querySelector(".tcc-bill-confirm-cancel").addEventListener("click",closeBillDialog);
 billDialog.querySelector(".tcc-bill-confirm-send").addEventListener("click",()=>{closeBillDialog();send("bill");});
 billDialog.addEventListener("click",event=>{if(event.target===billDialog)closeBillDialog();});
 const show=(msg,error=false)=>{note.textContent=msg;note.style.display=msg?"block":"none";note.style.color=error?"#ffd6ce":"#e8efdf";};
 async function sync(){try{const r=await fetch(API+"?action=table-assistance-status&token="+encodeURIComponent(token),{headers:{apikey:KEY,Authorization:"Bearer "+KEY},cache:"no-store"});if(!r.ok)return;const d=await r.json();(d.requests||[]).forEach(item=>{const type=item.request_type==="bill"?"bill":"staff";const b=buttons[type];b.disabled=true;b.innerHTML='<span aria-hidden="true">✓</span>'+(type==="bill"?"Bill Requested":"Staff Called");});}catch{}}
 async function send(type){const b=buttons[type];if(b.disabled)return;b.disabled=true;b.textContent="Sending…";show("");
  try{const r=await fetch(API+"?action=create-table-assistance",{method:"POST",headers:{apikey:KEY,Authorization:"Bearer "+KEY,"Content-Type":"application/json"},body:JSON.stringify({table_qr_token:token,request_type:type,...(type==="bill"?(()=>{try{const c=JSON.parse(localStorage.getItem("tccCustomerDetailsV1")||"null")||{},phone=String(c.phone||"").replace(/\D/g,"").replace(/^91(?=\d{10}$)/,"");return /^\d{10}$/.test(phone)?{customer_name:String(c.name||"").trim().slice(0,120),customer_phone:phone}:{}}catch{return {}}})():{})})});const d=await r.json().catch(()=>({}));if(!r.ok)throw new Error(d.error||"Unable to send request. Please try again.");b.innerHTML='<span aria-hidden="true">✓</span>'+(type==="bill"?"Bill Requested":"Staff Called");show(type==="bill"?"Your bill request has been sent. Our team will assist you shortly.":"Our team has been notified and will come to your table.");}
  catch(e){b.disabled=false;b.innerHTML='<span aria-hidden="true">'+(type==="bill"?"▤":"♧")+'</span>'+labels[type];show(e.message,true);}
 }
 buttons.staff.addEventListener("click",()=>send("staff"));buttons.bill.addEventListener("click",()=>{if(!buttons.bill.disabled)billDialog.showModal();});
 const attach=()=>{const banner=document.querySelector(".tcc-table-qr-banner");const valid=!!(banner&&banner.textContent.includes("Ordering for Table"));actions.hidden=!valid;if(valid&&!wasValid){wasValid=true;sync();}else if(!valid)wasValid=false;};
 const observer=new MutationObserver(attach);observer.observe(document.body,{childList:true,subtree:true,characterData:true});attach();
})();