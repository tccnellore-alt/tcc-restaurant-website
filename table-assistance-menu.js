(function(){
 const API="https://pcxsdypqlavtulidpydn.supabase.co/functions/v1/tcc-orders";
 const KEY="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBjeHNkeXBxbGF2dHVsaWRweWRuIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTQ2NzM3MjcsImV4cCI6MjExMDI0OTcyN30.RJ6Q8gcGbC-cfX93oG-6Y7-YGpNkUCDzkrDioTHgM_A";
 const token=new URLSearchParams(location.search).get("tcc_qr")?.trim();if(!token)return;
 const slot=document.querySelector(".menu-intro-actions");if(!slot)return;
 const style=document.createElement("style");style.textContent=`
 .menu-intro-actions{display:grid!important;grid-template-columns:minmax(0,1fr) minmax(112px,.82fr);align-items:stretch;gap:10px;width:min(100%,700px);margin:12px auto 0!important}
 .menu-intro-actions .takeaway-charge-notice{width:100%;max-width:none;margin:0;min-width:0}
 .tcc-request-bill{display:flex;align-items:center;justify-content:center;gap:8px;min-width:0;min-height:68px;padding:10px;border:1px solid rgba(226,211,169,.62);border-radius:14px;background:#e8dfc9;color:#173c2b;box-shadow:0 5px 16px rgba(0,0,0,.12);font:800 13px/1.25 Manrope,Arial,sans-serif;cursor:pointer}
 .tcc-request-bill span{font-size:17px}.tcc-request-bill:disabled{opacity:1;background:#eaf1e8;color:#24583c;cursor:default}
 .tcc-request-bill-note{grid-column:1/-1;margin:0;color:#e8efdf;font:600 11px/1.4 Manrope,Arial,sans-serif;text-align:center}
 .tcc-request-bill-note[hidden]{display:none}
 @media(max-width:480px){.menu-intro-actions{grid-template-columns:minmax(0,1fr) minmax(104px,.82fr);gap:8px}.menu-intro-actions .takeaway-charge-notice{padding:9px 8px;gap:6px}.menu-intro-actions .takeaway-charge-notice strong{font-size:7px}.menu-intro-actions .takeaway-charge-notice .takeaway-charge-amount{font-size:12px}.menu-intro-actions .takeaway-charge-notice .takeaway-charge-detail{font-size:8px}.tcc-request-bill{min-height:64px;padding:8px;font-size:11px;border-radius:12px}.tcc-request-bill-note{font-size:10px}}
 `;document.head.append(style);
 const button=document.createElement("button");button.type="button";button.className="tcc-request-bill";button.innerHTML='<span aria-hidden="true">▤</span> Request Bill';button.hidden=true;
 const note=document.createElement("p");note.className="tcc-request-bill-note";note.setAttribute("role","status");note.hidden=true;
 slot.append(button,note);
 const show=(message,error=false)=>{note.textContent=message;note.hidden=!message;note.style.color=error?"#ffd6ce":"#e8efdf";};
 async function sync(){try{const r=await fetch(API+"?action=table-assistance-status&token="+encodeURIComponent(token),{headers:{apikey:KEY,Authorization:"Bearer "+KEY},cache:"no-store"});if(!r.ok)return;const d=await r.json();if((d.requests||[]).some(x=>x.request_type==="bill")){button.disabled=true;button.innerHTML='<span aria-hidden="true">✓</span> Bill Requested';}}catch(error){console.warn("Unable to check bill request status",error);}}
 async function send(){if(button.disabled)return;button.disabled=true;button.textContent="Sending…";show("");try{const r=await fetch(API+"?action=create-table-assistance",{method:"POST",headers:{apikey:KEY,Authorization:"Bearer "+KEY,"Content-Type":"application/json"},body:JSON.stringify({table_qr_token:token,request_type:"bill"})});const d=await r.json().catch(()=>({}));if(!r.ok)throw new Error(d.error||"Unable to send bill request. Please try again.");button.innerHTML='<span aria-hidden="true">✓</span> Bill Requested';show("Your bill request has been sent. Our team will assist you shortly.");}catch(error){button.disabled=false;button.innerHTML='<span aria-hidden="true">▤</span> Request Bill';show(error.message,true);}}
 button.addEventListener("click",send);
 let wasValid=false;const attach=()=>{const banner=document.querySelector(".tcc-table-qr-banner"),valid=!!(banner&&banner.textContent.includes("Ordering for Table"));button.hidden=!valid;if(valid&&!wasValid){wasValid=true;sync();}else if(!valid){wasValid=false;button.disabled=false;button.innerHTML='<span aria-hidden="true">▤</span> Request Bill';show("");}};
 const observer=new MutationObserver(attach);observer.observe(document.body,{childList:true,subtree:true,characterData:true});attach();
})();