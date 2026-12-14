(function(){
 "use strict";
 const slot=document.querySelector(".menu-intro-actions");
 if(!slot)return;
 const style=document.createElement("style");
 style.id="tcc-request-bill-layout-final";
 style.textContent=`
 @media(max-width:849px){
  .menu-intro .container{
   display:grid!important;
   grid-template-columns:repeat(12,minmax(0,1fr))!important;
   grid-template-rows:66px 108px!important;
   column-gap:7px!important;row-gap:8px!important;
   padding-left:14px!important;padding-right:14px!important;
   box-sizing:border-box!important;
  }
  .menu-intro .menu-brand-lockup{grid-column:1/3!important;grid-row:1!important}
  .menu-intro h1{grid-column:3/13!important;grid-row:1!important}
  .menu-intro .menu-intro-actions{
   display:grid!important;
   grid-column:1/13!important;grid-row:2!important;
   grid-template-columns:minmax(0,1fr) minmax(0,1fr)!important;
   grid-template-rows:108px!important;
   gap:14px!important;
   width:100%!important;min-width:0!important;max-width:none!important;
   height:108px!important;min-height:108px!important;max-height:108px!important;
   margin:0!important;padding:0!important;
   align-items:stretch!important;justify-self:stretch!important;
   box-sizing:border-box!important;
  }
  .menu-intro .menu-intro-actions>.takeaway-charge-notice,
  .menu-intro .menu-intro-actions>.tcc-table-action.bill{
   display:flex!important;position:relative!important;inset:auto!important;
   transform:none!important;float:none!important;
   grid-row:1!important;align-self:stretch!important;justify-self:stretch!important;
   width:100%!important;min-width:0!important;
   height:108px!important;min-height:108px!important;max-height:108px!important;
   margin:0!important;padding:10px 12px!important;
   box-sizing:border-box!important;border-radius:20px!important;
   overflow:hidden!important;
  }
  .menu-intro .menu-intro-actions>.takeaway-charge-notice{
   grid-column:1!important;justify-content:center!important;
   gap:9px!important;text-align:left!important;
   background:#fffaf0!important;color:#173c2b!important;
  }
  .menu-intro .menu-intro-actions .takeaway-charge-icon{
   flex:0 0 30px!important;width:30px!important;height:30px!important;
   font-size:25px!important;line-height:1!important;
  }
  .menu-intro .menu-intro-actions .takeaway-charge-notice>span:last-child{
   display:grid!important;gap:3px!important;min-width:0!important;
  }
  .menu-intro .menu-intro-actions .takeaway-charge-notice strong{
   display:block!important;margin:0!important;font:800 9px/1.2 Manrope,Arial,sans-serif!important;
   letter-spacing:.08em!important;
  }
  .menu-intro .menu-intro-actions .takeaway-charge-notice .takeaway-charge-amount{
   display:block!important;margin:0!important;font:800 15px/1.2 Manrope,Arial,sans-serif!important;
   overflow-wrap:anywhere!important;
  }
  .menu-intro .menu-intro-actions .takeaway-charge-notice .takeaway-charge-detail{
   display:block!important;margin:0!important;font:500 10px/1.25 Manrope,Arial,sans-serif!important;
  }
  .menu-intro .menu-intro-actions>.tcc-table-action.bill{
   grid-column:2!important;align-items:center!important;justify-content:center!important;
   border:1px solid rgba(226,211,169,.62)!important;
   border-radius:20px!important;background:#dce8dc!important;color:#214b37!important;
   box-shadow:none!important;font:800 16px/1.2 Manrope,Arial,sans-serif!important;
   text-align:center!important;white-space:normal!important;
  }
  .menu-intro .menu-intro-actions>.tcc-table-action.bill[hidden]{display:none!important}
  .menu-intro .menu-intro-actions>.tcc-table-action-note{
   grid-column:1/-1!important;margin:0!important;
  }
 }
 @media(max-width:380px){
  .menu-intro .container{padding-left:12px!important;padding-right:12px!important}
  .menu-intro .menu-intro-actions{gap:10px!important}
  .menu-intro .menu-intro-actions .takeaway-charge-notice{padding:8px!important;gap:6px!important}
  .menu-intro .menu-intro-actions .takeaway-charge-notice .takeaway-charge-amount{font-size:13px!important}
  .menu-intro .menu-intro-actions .takeaway-charge-notice .takeaway-charge-detail{font-size:9px!important}
  .menu-intro .menu-intro-actions>.tcc-table-action.bill{font-size:14px!important}
 }
 @media(min-width:850px){.menu-intro .menu-intro-actions .tcc-table-action.bill{display:none!important}}
 `;
 document.head.append(style);
 let restored=false,billButton=null,note=null;
 function restore(){
  if(restored)return;
  const actions=slot.querySelector(".tcc-table-actions");
  if(!actions)return;
  billButton=actions.querySelector(".tcc-table-action.bill");
  if(!billButton)return;
  note=actions.querySelector(".tcc-table-action-note");
  const notice=document.createElement("div");
  notice.className="takeaway-charge-notice";
  notice.setAttribute("role","note");
  notice.setAttribute("aria-label","Takeaway packaging charge");
  notice.innerHTML='<span class="takeaway-charge-icon" aria-hidden="true">🛍</span><span><strong>TAKEAWAY ORDERS</strong><small class="takeaway-charge-amount">10 Packaging Charge</small><small class="takeaway-charge-detail">Per product on takeaway orders</small></span>';
  slot.replaceChildren(notice,billButton);
  if(note)slot.append(note);
  restored=true;
  updateVisibility();
 }
 function updateVisibility(){
  if(!billButton)return;
  const banner=document.querySelector(".tcc-table-qr-banner");
  const valid=!!(banner&&/Ordering for Table/i.test(banner.textContent||""));
  billButton.hidden=!valid;
 }
 const observer=new MutationObserver(()=>{restore();updateVisibility()});
 observer.observe(document.body,{childList:true,subtree:true,characterData:true});
 restore();updateVisibility();
})();