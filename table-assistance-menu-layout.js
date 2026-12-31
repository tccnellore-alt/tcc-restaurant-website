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
   grid-template-rows:66px 66px!important;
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
   grid-template-rows:66px!important;
   gap:14px!important;
   width:100%!important;min-width:0!important;max-width:none!important;
   height:66px!important;min-height:66px!important;max-height:66px!important;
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
   height:66px!important;min-height:66px!important;max-height:66px!important;
   margin:0!important;padding:5px 7px!important;
   box-sizing:border-box!important;border-radius:20px!important;
   overflow:hidden!important;
  }
  .menu-intro .menu-intro-actions>.tcc-google-review-tile{
   text-decoration:none!important;cursor:pointer!important;color:#173c2b!important;
  }
  .menu-intro .menu-intro-actions>.tcc-google-review-tile:focus-visible{
   outline:3px solid #d2b878!important;outline-offset:3px!important;
  }
  .menu-intro .menu-intro-actions>.takeaway-charge-notice{
   grid-column:1!important;justify-content:center!important;
   gap:5px!important;text-align:left!important;
   background:#fffaf0!important;color:#173c2b!important;
  }
  .menu-intro .menu-intro-actions .takeaway-charge-icon{
   flex:0 0 22px!important;width:22px!important;height:22px!important;
   font-size:19px!important;line-height:1!important;
  }
  .menu-intro .menu-intro-actions .takeaway-charge-notice>span:last-child{
   display:grid!important;gap:1px!important;min-width:0!important;
  }
  .menu-intro .menu-intro-actions .takeaway-charge-notice strong{
   display:block!important;margin:0!important;font:800 7.5px/1.1 Manrope,Arial,sans-serif!important;
   letter-spacing:.08em!important;
  }
  .menu-intro .menu-intro-actions .takeaway-charge-notice .takeaway-charge-amount{
   display:block!important;margin:0!important;font:800 11.5px/1.1 Manrope,Arial,sans-serif!important;
   overflow-wrap:anywhere!important;
  }
  .menu-intro .menu-intro-actions .takeaway-charge-notice .takeaway-charge-detail{
   display:block!important;margin:0!important;font:500 8px/1.1 Manrope,Arial,sans-serif!important;
  }
  .menu-intro .menu-intro-actions>.tcc-table-action.bill{
   grid-column:2!important;align-items:center!important;justify-content:center!important;
   border:1px solid rgba(226,211,169,.62)!important;
   border-radius:20px!important;background:#dce8dc!important;color:#214b37!important;
   box-shadow:none!important;font:800 12px/1.15 Manrope,Arial,sans-serif!important;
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
  .menu-intro .menu-intro-actions .takeaway-charge-notice{padding:5px!important;gap:4px!important}
  .menu-intro .menu-intro-actions .takeaway-charge-notice .takeaway-charge-amount{font-size:11px!important}
  .menu-intro .menu-intro-actions .takeaway-charge-notice .takeaway-charge-detail{font-size:7.5px!important}
  .menu-intro .menu-intro-actions>.tcc-table-action.bill{font-size:11px!important}
 }
 @media(min-width:850px){.menu-intro .menu-intro-actions .tcc-table-action.bill{display:none!important}}
 `;
 document.head.append(style);

 const placementFix=document.createElement("style");
 placementFix.id="tcc-table-actions-clear-row-v2";
 placementFix.textContent=`
 @media(max-width:849px){
  body.tcc-menu-page main.menu-page>section.menu-intro{
   display:block!important;
   height:auto!important;min-height:0!important;max-height:none!important;
   padding-bottom:18px!important;margin-bottom:0!important;
   overflow:visible!important;
  }
  body.tcc-menu-page main.menu-page>section.menu-intro>.container{
   display:grid!important;
   grid-template-columns:repeat(12,minmax(0,1fr))!important;
   grid-template-rows:66px 78px!important;
   grid-auto-rows:0!important;
   row-gap:8px!important;
   height:auto!important;min-height:0!important;max-height:none!important;
   overflow:visible!important;
  }
  body.tcc-menu-page main.menu-page>section.menu-intro .menu-intro-actions{
   display:grid!important;
   grid-column:1 / 13!important;grid-row:2!important;
   grid-template-columns:minmax(0,1fr) minmax(0,1fr)!important;
   grid-template-rows:66px!important;
   align-items:stretch!important;align-content:start!important;
   gap:10px!important;
   position:relative!important;
   width:100%!important;height:66px!important;min-height:66px!important;max-height:66px!important;
   margin:0!important;padding:0!important;transform:none!important;
   overflow:visible!important;box-sizing:border-box!important;
  }
  body.tcc-menu-page main.menu-page>section.menu-intro .menu-intro-actions>.tcc-google-review-tile{
   grid-column:1!important;grid-row:1!important;
   position:relative!important;inset:auto!important;
   width:100%!important;height:66px!important;min-height:66px!important;max-height:66px!important;
   margin:0!important;box-sizing:border-box!important;
  }
  body.tcc-menu-page main.menu-page>section.menu-intro .menu-intro-actions>.tcc-table-action.bill{
   display:flex!important;grid-column:2!important;grid-row:1!important;
   position:relative!important;inset:auto!important;align-self:stretch!important;justify-self:stretch!important;
   width:100%!important;height:66px!important;min-height:66px!important;max-height:66px!important;
   margin:0!important;padding:6px 8px!important;box-sizing:border-box!important;
   transform:none!important;float:none!important;z-index:1!important;
  }
 }
 `;
 document.head.append(placementFix);

 const contentFix=document.createElement("style");
 contentFix.id="tcc-google-review-tile-content-fix-v3";
 contentFix.textContent=`
 @media(max-width:849px){
  body.tcc-menu-page .menu-intro .menu-intro-actions>.tcc-google-review-tile{
   display:flex!important;flex-direction:row!important;
   align-items:center!important;justify-content:flex-start!important;
   gap:8px!important;padding:8px 9px!important;
   overflow:hidden!important;white-space:normal!important;
   text-align:left!important;
  }
  body.tcc-menu-page .menu-intro .menu-intro-actions>.tcc-google-review-tile>.takeaway-charge-icon{
   display:grid!important;place-items:center!important;
   flex:0 0 30px!important;width:30px!important;min-width:30px!important;
   height:30px!important;margin:0!important;font-size:21px!important;
  }
  body.tcc-menu-page .menu-intro .menu-intro-actions>.tcc-google-review-tile>span:last-child{
   display:flex!important;flex:1 1 0!important;flex-direction:column!important;
   align-items:flex-start!important;justify-content:center!important;
   width:0!important;min-width:0!important;max-width:none!important;
   gap:2px!important;margin:0!important;padding:0!important;
   overflow:hidden!important;white-space:normal!important;
  }
  body.tcc-menu-page .menu-intro .menu-intro-actions>.tcc-google-review-tile strong,
  body.tcc-menu-page .menu-intro .menu-intro-actions>.tcc-google-review-tile .takeaway-charge-amount,
  body.tcc-menu-page .menu-intro .menu-intro-actions>.tcc-google-review-tile .takeaway-charge-detail{
   display:block!important;position:static!important;
   width:100%!important;max-width:100%!important;min-width:0!important;
   height:auto!important;max-height:none!important;margin:0!important;padding:0!important;
   overflow:visible!important;white-space:normal!important;
   word-break:normal!important;overflow-wrap:break-word!important;
   transform:none!important;writing-mode:horizontal-tb!important;
   text-align:left!important;
  }
  body.tcc-menu-page .menu-intro .menu-intro-actions>.tcc-google-review-tile strong{
   font:800 7.5px/1.15 Manrope,Arial,sans-serif!important;letter-spacing:.06em!important;
  }
  body.tcc-menu-page .menu-intro .menu-intro-actions>.tcc-google-review-tile .takeaway-charge-amount{
   font:800 11px/1.15 Manrope,Arial,sans-serif!important;color:#173c2b!important;
  }
  body.tcc-menu-page .menu-intro .menu-intro-actions>.tcc-google-review-tile .takeaway-charge-detail{
   font:500 8px/1.2 Manrope,Arial,sans-serif!important;color:#173c2b!important;
  }
 }
 `;
 document.head.append(contentFix);

 const gridContentFix=document.createElement("style");
 gridContentFix.id="tcc-google-review-tile-grid-content-v4";
 gridContentFix.textContent=`
 @media(max-width:849px){
  body.tcc-menu-page .menu-intro .menu-intro-actions>a.tcc-google-review-tile{
   display:grid!important;
   grid-template-columns:30px minmax(0,1fr)!important;
   grid-template-rows:minmax(0,1fr)!important;
   grid-auto-flow:initial!important;
   align-items:center!important;
   justify-items:stretch!important;
   column-gap:8px!important;
   row-gap:0!important;
   width:100%!important;min-width:0!important;max-width:100%!important;
   padding:7px 8px!important;box-sizing:border-box!important;
   overflow:hidden!important;text-align:left!important;
  }
  body.tcc-menu-page .menu-intro .menu-intro-actions>a.tcc-google-review-tile>span:first-child{
   grid-column:1!important;grid-row:1!important;
   display:grid!important;place-items:center!important;
   width:30px!important;min-width:30px!important;max-width:30px!important;
   height:30px!important;margin:0!important;padding:0!important;
  }
  body.tcc-menu-page .menu-intro .menu-intro-actions>a.tcc-google-review-tile>span:last-child{
   grid-column:2!important;grid-row:1!important;
   display:flex!important;flex-direction:column!important;
   align-items:flex-start!important;justify-content:center!important;
   width:auto!important;min-width:0!important;max-width:none!important;
   height:auto!important;margin:0!important;padding:0!important;
   overflow:hidden!important;gap:2px!important;
  }
  body.tcc-menu-page .menu-intro .menu-intro-actions>a.tcc-google-review-tile>span:last-child>*{
   display:block!important;position:static!important;
   width:100%!important;min-width:0!important;max-width:100%!important;
   height:auto!important;max-height:none!important;
   margin:0!important;padding:0!important;
   overflow:visible!important;white-space:normal!important;
   word-break:normal!important;overflow-wrap:break-word!important;
   writing-mode:horizontal-tb!important;transform:none!important;
   text-align:left!important;
  }
 }
 `;
 document.head.append(gridContentFix);

 const ratingButtonStyle=document.createElement("style");
 ratingButtonStyle.id="tcc-google-review-button-look-v5";
 ratingButtonStyle.textContent=`
 @media(max-width:849px){
  body.tcc-menu-page .menu-intro .menu-intro-actions>a.tcc-google-review-tile{
   position:relative!important;
   border:1.5px solid #c7a75d!important;
   border-radius:18px!important;
   background:linear-gradient(145deg,#fffdf5 0%,#f6e9c8 100%)!important;
   box-shadow:0 4px 0 rgba(139,111,48,.25),0 5px 12px rgba(29,54,39,.12)!important;
   color:#173c2b!important;
   padding-right:25px!important;
  }
  body.tcc-menu-page .menu-intro .menu-intro-actions>a.tcc-google-review-tile:after{
   content:"› ★★★★★";
   position:absolute!important;
   right:7px!important;top:7px!important;
   display:block!important;
   color:#a27c28!important;
   font:900 8px/1 Manrope,Arial,sans-serif!important;
   letter-spacing:.4px!important;
   white-space:nowrap!important;
  }
  body.tcc-menu-page .menu-intro .menu-intro-actions>a.tcc-google-review-tile>.takeaway-charge-icon{
   border:1px solid rgba(174,137,49,.3)!important;
   border-radius:10px!important;
   background:linear-gradient(145deg,#fff5d8,#ead39a)!important;
   box-shadow:inset 0 1px 2px rgba(255,255,255,.8)!important;
  }
  body.tcc-menu-page .menu-intro .menu-intro-actions>a.tcc-google-review-tile:active{
   transform:translateY(2px)!important;
   box-shadow:0 1px 0 rgba(139,111,48,.25)!important;
  }
 }
 `;
 document.head.append(ratingButtonStyle);
 const ratingButtonRefine=document.createElement("style");
 ratingButtonRefine.id="tcc-google-review-button-reference-v6";
 ratingButtonRefine.textContent=`
 @media(max-width:849px){
 body.tcc-menu-page .menu-intro .menu-intro-actions>a.tcc-google-review-tile{display:grid!important;grid-template-columns:28px minmax(0,1fr) 10px!important;grid-template-rows:minmax(0,1fr)!important;column-gap:6px!important;align-items:center!important;padding:6px 8px!important;text-align:left!important}
 body.tcc-menu-page .menu-intro .menu-intro-actions>a.tcc-google-review-tile>.tcc-google-mark{grid-column:1!important;grid-row:1!important;display:grid!important;place-items:center!important;width:28px!important;height:28px!important;border-right:1px solid rgba(160,132,70,.45)!important;border-radius:0!important;background:none!important;box-shadow:none!important;font:900 25px/1 Arial,sans-serif!important;color:#4285f4!important}
 body.tcc-menu-page .menu-intro .menu-intro-actions>a.tcc-google-review-tile>.tcc-google-copy{grid-column:2!important;grid-row:1!important;display:flex!important;flex-direction:column!important;align-items:flex-start!important;justify-content:center!important;min-width:0!important;width:100%!important;gap:1px!important;overflow:hidden!important}
 body.tcc-menu-page .menu-intro .menu-intro-actions>a.tcc-google-review-tile .tcc-google-stars{display:block!important;color:#e3a91f!important;font:900 12px/1 Arial,sans-serif!important;letter-spacing:1px!important;white-space:nowrap!important;margin:0!important}
 body.tcc-menu-page .menu-intro .menu-intro-actions>a.tcc-google-review-tile .tcc-google-copy strong{display:block!important;color:#8c7130!important;font:800 7px/1.1 Manrope,Arial,sans-serif!important;letter-spacing:.055em!important;white-space:nowrap!important}
 body.tcc-menu-page .menu-intro .menu-intro-actions>a.tcc-google-review-tile .takeaway-charge-amount{display:block!important;color:#173c2b!important;font:800 10px/1.15 Manrope,Arial,sans-serif!important;white-space:normal!important;overflow-wrap:normal!important}
 body.tcc-menu-page .menu-intro .menu-intro-actions>a.tcc-google-review-tile>.tcc-google-arrow{grid-column:3!important;grid-row:1!important;display:grid!important;place-items:center!important;color:#173c2b!important;font:700 25px/1 Arial,sans-serif!important}
 body.tcc-menu-page .menu-intro .menu-intro-actions>a.tcc-google-review-tile:after{content:none!important;display:none!important}
 }
 `;
 document.head.append(ratingButtonRefine);
 const ratingArrowFix=document.createElement("style");
 ratingArrowFix.id="tcc-google-review-arrow-position-v7";
 ratingArrowFix.textContent=`
 @media(max-width:849px){
 body.tcc-menu-page .menu-intro .menu-intro-actions>a.tcc-google-review-tile{grid-template-columns:28px minmax(0,1fr)!important;grid-template-rows:minmax(0,1fr)!important;padding-right:23px!important}
 body.tcc-menu-page .menu-intro .menu-intro-actions>a.tcc-google-review-tile>.tcc-google-copy{grid-column:2!important;grid-row:1!important;padding:0!important;margin:0!important;min-width:0!important;transform:none!important}
 body.tcc-menu-page .menu-intro .menu-intro-actions>a.tcc-google-review-tile>.tcc-google-arrow{position:absolute!important;right:9px!important;top:50%!important;left:auto!important;bottom:auto!important;display:grid!important;place-items:center!important;width:12px!important;height:24px!important;margin:0!important;padding:0!important;transform:translateY(-50%)!important;grid-column:auto!important;grid-row:auto!important;z-index:2!important;font:700 24px/1 Arial,sans-serif!important;color:#173c2b!important}
 body.tcc-menu-page .menu-intro .menu-intro-actions>a.tcc-google-review-tile .tcc-google-stars{margin:0 0 2px!important;line-height:1!important}
 body.tcc-menu-page .menu-intro .menu-intro-actions>a.tcc-google-review-tile .tcc-google-copy strong{margin:0!important;line-height:1.1!important}
 }
 `;
 document.head.append(ratingArrowFix);
 const introSpacingFix=document.createElement("style");
 introSpacingFix.id="tcc-table-intro-bottom-spacing-v8";
 introSpacingFix.textContent=`
 @media(max-width:849px){
 body.tcc-menu-page main.menu-page>section.menu-intro{padding-bottom:0!important;margin-bottom:0!important}
 body.tcc-menu-page main.menu-page>section.menu-intro>.container{padding-bottom:0!important;margin-bottom:0!important}
 body.tcc-menu-page main.menu-page>section.menu-intro .menu-intro-actions{margin-bottom:0!important}
 }
 `;
 document.head.append(introSpacingFix);
 const billButtonStyle=document.createElement("style");
 billButtonStyle.id="tcc-request-bill-premium-button-v9";
 billButtonStyle.textContent=`
 @media(max-width:849px){
 body.tcc-menu-page .menu-intro .menu-intro-actions>.tcc-table-action.bill{
 display:flex!important;align-items:center!important;justify-content:center!important;gap:9px!important;
 background:linear-gradient(135deg,#174b35 0%,#0f3828 100%)!important;
 color:#fffaf0!important;border:1.5px solid #c8ad69!important;
 border-radius:18px!important;
 box-shadow:0 4px 0 #09291d,0 7px 13px rgba(10,40,27,.2),inset 0 1px 0 rgba(255,255,255,.16)!important;
 font:800 13px/1.15 Manrope,Arial,sans-serif!important;letter-spacing:.01em!important;
 text-align:center!important;text-shadow:0 1px 1px rgba(0,0,0,.18)!important;
 transition:transform .15s ease,box-shadow .15s ease!important;
 }
 body.tcc-menu-page .menu-intro .menu-intro-actions>.tcc-table-action.bill:before{
 content:"";display:inline-block!important;flex:0 0 18px!important;width:18px!important;height:18px!important;
 background:currentColor!important;
 -webkit-mask:url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 24 24%27 fill=%27none%27 stroke=%27black%27 stroke-width=%272%27 stroke-linecap=%27round%27 stroke-linejoin=%27round%27%3E%3Cpath d=%27M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01%27/%3E%3C/svg%3E") center/contain no-repeat!important;
 mask:url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 24 24%27 fill=%27none%27 stroke=%27black%27 stroke-width=%272%27 stroke-linecap=%27round%27 stroke-linejoin=%27round%27%3E%3Cpath d=%27M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01%27/%3E%3C/svg%3E") center/contain no-repeat!important;
 }
 body.tcc-menu-page .menu-intro .menu-intro-actions>.tcc-table-action.bill:active{
 transform:translateY(2px)!important;box-shadow:0 1px 0 #09291d,0 2px 5px rgba(10,40,27,.18)!important;
 }
 }
 `;
 document.head.append(billButtonStyle);
 let restored=false,billButton=null,note=null;
 function restore(){
  if(restored)return;
  const actions=slot.querySelector(".tcc-table-actions");
  if(!actions)return;
  billButton=actions.querySelector(".tcc-table-action.bill");
  if(!billButton)return;
  note=actions.querySelector(".tcc-table-action-note");
  const notice=document.createElement("a");
  notice.className="takeaway-charge-notice tcc-google-review-tile";
  notice.href="https://g.page/r/CTLF5lr7fxTIEBI/review";
  notice.target="_blank";
  notice.rel="noopener noreferrer";
  notice.setAttribute("aria-label","Rate TCC on Google");
  notice.addEventListener("click",()=>{
   const reviewKey="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBjeHNkeXBxbGF2dHVsaWRweWRuIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTQ2NzM3MjcsImV4cCI6MjExMDI0OTcyN30.RJ6Q8gcGbC-cfX93oG-6Y7-YGpNkUCDzkrDioTHgM_A";
   fetch("https://pcxsdypqlavtulidpydn.supabase.co/functions/v1/tcc-orders?action=track-google-review-click",{method:"POST",keepalive:true,headers:{"Content-Type":"application/json","apikey":reviewKey,"Authorization":"Bearer "+reviewKey},body:JSON.stringify({source:"menu",table_qr_token:new URLSearchParams(window.location.search).get("tcc_qr")||""})}).catch(()=>{});
  });
  notice.innerHTML='<span class="tcc-google-mark" aria-hidden="true">G</span><span class="tcc-google-copy"><span class="tcc-google-stars" aria-hidden="true">★★★★★</span><strong>ENJOYED YOUR VISIT?</strong><small class="takeaway-charge-amount">Rate Us on Google</small></span><span class="tcc-google-arrow" aria-hidden="true">›</span>';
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