(function(){
 "use strict";
 const slot=document.querySelector(".menu-intro-actions");if(!slot)return;
 const style=document.createElement("style");
 style.textContent=`
 .menu-intro-actions{display:grid!important;grid-template-columns:minmax(0,1fr) minmax(112px,.9fr)!important;align-items:stretch!important;gap:9px!important;width:min(100%,700px)!important;margin:12px auto 0!important}
 .menu-intro-actions .takeaway-charge-notice{width:100%!important;max-width:none!important;min-height:68px!important;margin:0!important;box-sizing:border-box!important}
 .menu-intro-actions .tcc-table-action.bill{display:flex!important;align-items:center!important;justify-content:center!important;gap:7px!important;width:100%!important;min-height:68px!important;padding:9px 6px!important;border:1px solid rgba(226,211,169,.62)!important;border-radius:14px!important;background:#fffaf0!important;color:#173c2b!important;font:800 12px/1.25 Manrope,Arial,sans-serif!important;box-shadow:0 5px 16px rgba(0,0,0,.12)!important}
 .menu-intro-actions .tcc-table-action.bill[hidden]{display:none!important}
 .menu-intro-actions .tcc-table-action.bill:disabled{background:#eaf1e8!important;color:#24583c!important}
 .menu-intro-actions .tcc-table-action-note{grid-column:1/-1!important;margin:0!important}
 @media(max-width:480px){.menu-intro-actions{grid-template-columns:minmax(0,1fr) minmax(112px,.9fr)!important;gap:8px!important}.menu-intro-actions .takeaway-charge-notice,.menu-intro-actions .tcc-table-action.bill{min-height:64px!important}.menu-intro-actions .takeaway-charge-notice strong{font-size:8px!important}.menu-intro-actions .takeaway-charge-notice .takeaway-charge-amount{font-size:12px!important}.menu-intro-actions .takeaway-charge-notice .takeaway-charge-detail{font-size:8px!important}}
 `;
 document.head.append(style);
 let done=false,billButton=null,note=null;
 function restore(){
  if(done)return;
  const actions=slot.querySelector(".tcc-table-actions");if(!actions)return;
  billButton=actions.querySelector(".tcc-table-action.bill");if(!billButton)return;
  note=actions.querySelector(".tcc-table-action-note");
  const notice=document.createElement("div");notice.className="takeaway-charge-notice";notice.setAttribute("role","note");notice.setAttribute("aria-label","Takeaway packaging charge");
  notice.innerHTML='<span class="takeaway-charge-icon" aria-hidden="true">🛍</span><span><strong>TAKEAWAY ORDERS</strong><small class="takeaway-charge-amount">10 Packaging Charge</small><small class="takeaway-charge-detail">Per product on takeaway orders</small></span>';
  slot.replaceChildren(notice,billButton);if(note)slot.append(note);done=true;updateVisibility();
 }
 function updateVisibility(){
  if(!billButton)return;
  const banner=document.querySelector(".tcc-table-qr-banner");
  const valid=!!(banner&&/Ordering for Table/i.test(banner.textContent||""));
  billButton.hidden=!valid;
 }
 const observer=new MutationObserver(()=>{restore();updateVisibility();});
 observer.observe(document.body,{childList:true,subtree:true,characterData:true});
 restore();updateVisibility();
})();