(function(){
 "use strict";
 const slot=document.querySelector(".menu-intro-actions");if(!slot)return;
 const style=document.createElement("style");
 style.textContent=`
 .menu-intro .container .menu-intro-actions{display:grid!important;grid-template-columns:repeat(2,minmax(0,min(1fr,50%)))!important;grid-column:1/-1!important;grid-row:2!important;align-self:stretch!important;justify-self:stretch!important;align-items:stretch!important;gap:10px!important;width:100%!important;max-width:none!important;min-width:0!important;margin:0!important;box-sizing:border-box!important}
 .menu-intro-actions .takeaway-charge-notice,.menu-intro-actions .tcc-table-action.bill{position:static!important;inset:auto!important;transform:none!important;float:none!important;display:flex!important;align-self:stretch!important;grid-row:auto!important;grid-column:auto!important;align-items:center!important;justify-content:center!important;gap:10px!important;width:100%!important;min-width:0!important;height:104px!important;min-height:104px!important;max-height:104px!important;max-width:none!important;margin:0!important;padding:12px!important;box-sizing:border-box!important;border-radius:16px!important;overflow:hidden!important}
 .menu-intro-actions .takeaway-charge-notice{background:#fffaf0!important;color:#173c2b!important}
 .menu-intro-actions .takeaway-charge-notice>span:last-child{display:grid!important;gap:3px!important;min-width:0!important}
 .menu-intro-actions .takeaway-charge-notice strong{display:block!important;font-size:10px!important;line-height:1.2!important;letter-spacing:.08em!important}
 .menu-intro-actions .takeaway-charge-notice .takeaway-charge-amount{display:block!important;font-size:16px!important;line-height:1.2!important;font-weight:900!important;overflow-wrap:anywhere!important}
 .menu-intro-actions .takeaway-charge-notice .takeaway-charge-detail{display:block!important;font-size:10px!important;line-height:1.3!important}
 .menu-intro-actions .tcc-table-action.bill{border:1px solid rgba(226,211,169,.62)!important;background:#fffaf0!important;color:#173c2b!important;font:800 14px/1.25 Manrope,Arial,sans-serif!important;text-align:center!important;box-shadow:0 5px 16px rgba(0,0,0,.12)!important}
 .menu-intro-actions .tcc-table-action.bill[hidden]{display:none!important;}
 .menu-intro-actions .tcc-table-action.bill:disabled{background:#eaf1e8!important;color:#24583c!important}
 .menu-intro-actions .tcc-table-action-note{grid-column:1/-1!important;margin:0!important}
 @media(max-width:480px){.menu-intro-actions{grid-template-columns:repeat(2,minmax(0,1fr))!important;gap:8px!important}.menu-intro-actions .takeaway-charge-notice,.menu-intro-actions .tcc-table-action.bill{height:104px!important;min-height:104px!important;padding:9px!important;gap:7px!important}.menu-intro-actions .takeaway-charge-notice .takeaway-charge-amount{font-size:14px!important}.menu-intro-actions .takeaway-charge-notice .takeaway-charge-detail{font-size:9px!important}.menu-intro-actions .tcc-table-action.bill{font-size:13px!important}}
 @media(max-width:340px){.menu-intro-actions{gap:6px!important}.menu-intro-actions .takeaway-charge-notice,.menu-intro-actions .tcc-table-action.bill{padding:7px!important}.menu-intro-actions .takeaway-charge-notice .takeaway-charge-amount{font-size:12px!important}}
 `;


 style.textContent+=`
 /* Match both header cards to the original compact takeaway card (108px). */
 @media(max-width:849px){
  .menu-intro .container{grid-template-rows:66px 108px!important;row-gap:8px!important}
  .menu-intro .container .menu-intro-actions{
   display:grid!important;grid-template-columns:minmax(0,1fr) minmax(0,1fr)!important;
   grid-template-rows:108px!important;align-items:stretch!important;
   height:108px!important;min-height:108px!important;max-height:108px!important;
   overflow:visible!important;
  }
  .menu-intro .container .menu-intro-actions>.takeaway-charge-notice,
  .menu-intro .container .menu-intro-actions>.tcc-table-action.bill{
   display:flex!important;position:relative!important;inset:auto!important;transform:none!important;
   grid-row:1!important;align-self:stretch!important;justify-self:stretch!important;
   width:100%!important;height:108px!important;min-height:108px!important;max-height:108px!important;
   margin:0!important;padding:9px!important;box-sizing:border-box!important;overflow:hidden!important;
   border-radius:16px!important;
  }
  .menu-intro .container .menu-intro-actions>.takeaway-charge-notice{grid-column:1!important}
  .menu-intro .container .menu-intro-actions>.tcc-table-action.bill{
   grid-column:2!important;min-width:0!important;white-space:normal!important;
   font-size:14px!important;line-height:1.2!important;
  }
  .menu-intro .container .menu-intro-actions>.tcc-table-action-note{
   position:absolute!important;top:calc(100% + 4px)!important;left:0!important;right:0!important;
   grid-column:1/-1!important;
  }
 }
 `;

 style.textContent+=`
 /* Match the supplied reference: wide paired cards, compact side margins. */
 @media(max-width:849px){
  .menu-intro .container{
   grid-template-rows:66px 198px!important;
   row-gap:18px!important;
   padding-left:15px!important;padding-right:15px!important;
  }
  .menu-intro .container .menu-intro-actions{
   display:grid!important;
   grid-column:1/-1!important;grid-row:2!important;
   grid-template-columns:minmax(0,1fr) minmax(0,1fr)!important;
   grid-template-rows:198px!important;
   align-self:stretch!important;justify-self:stretch!important;align-items:stretch!important;
   gap:18px!important;width:100%!important;min-width:0!important;max-width:none!important;
   height:198px!important;min-height:198px!important;max-height:198px!important;
   margin:0!important;padding:0!important;box-sizing:border-box!important;overflow:visible!important;
  }
  .menu-intro .container .menu-intro-actions>.takeaway-charge-notice,
  .menu-intro .container .menu-intro-actions>.tcc-table-action.bill,
  .menu-intro .container .menu-intro-actions>.tcc-request-bill-action{
   display:flex!important;position:relative!important;inset:auto!important;transform:none!important;float:none!important;
   grid-row:1!important;align-self:stretch!important;justify-self:stretch!important;
   width:100%!important;min-width:0!important;height:198px!important;min-height:198px!important;max-height:198px!important;
   margin:0!important;padding:18px!important;box-sizing:border-box!important;border-radius:24px!important;
   overflow:hidden!important;white-space:normal!important;
  }
  .menu-intro .container .menu-intro-actions>.takeaway-charge-notice{grid-column:1!important}
  .menu-intro .container .menu-intro-actions>.tcc-table-action.bill,
  .menu-intro .container .menu-intro-actions>.tcc-request-bill-action{
   grid-column:2!important;align-items:center!important;justify-content:center!important;
   text-align:center!important;font:800 18px/1.2 Manrope,Arial,sans-serif!important;
  }
  .menu-intro .container .menu-intro-actions>.takeaway-charge-notice{
   justify-content:flex-start!important;gap:12px!important;text-align:left!important;
  }
  .menu-intro .container .menu-intro-actions .takeaway-charge-notice strong{font-size:11px!important}
  .menu-intro .container .menu-intro-actions .takeaway-charge-notice .takeaway-charge-amount{font-size:18px!important}
  .menu-intro .container .menu-intro-actions .takeaway-charge-notice .takeaway-charge-detail{font-size:13px!important}
 }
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