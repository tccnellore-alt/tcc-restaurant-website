/* TCC MENU REDESIGN V3 — editorial discovery and navigation; legacy cart/order engine remains the source of truth. */
(()=>{'use strict';
const clean=s=>(s||'').replace(/\s+/g,' ').trim();
const norm=s=>clean(s).toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
const make=(tag,cls,text)=>{const node=document.createElement(tag);if(cls)node.className=cls;if(text!==undefined)node.textContent=text;return node};
const start=()=>{
 const root=document.querySelector('.menu-content'),intro=document.querySelector('.menu-category-intro'),hero=document.querySelector('.menu-intro .container');
 if(!root||!intro||!hero||document.documentElement.dataset.tccRedesignReady==='1')return;
 document.documentElement.dataset.tccRedesignReady='1';
 const getName=card=>{const heading=card.querySelector('h3')?.cloneNode(true);heading?.querySelectorAll('[class*="badge"],.food-badge,.availability-status,.spice-level').forEach(n=>n.remove());return clean(heading?.textContent)};
 const getCard=name=>[...root.querySelectorAll('.m-item')].find(card=>norm(getName(card))===norm(name));
 // Keep the hero focused: one clear route into the menu, no duplicate favourites catalogue.
 const heroCopy=hero.querySelector('p');
 if(heroCopy)heroCopy.textContent='Good Food, Brighter Days. Coffee, refreshers and food made for your day.';
 const oldActions=hero.querySelector('.menu-intro-actions');
 if(oldActions)oldActions.remove();
 const actions=make('div','menu-intro-actions');
 const combos=make('a','menu-intro-action primary','Explore TCC Combos →');combos.href='#tcc-combos';
 combos.addEventListener('click',event=>{event.preventDefault();const tab=document.querySelector('.menu-tab[data-target="tcc-combos"]');if(tab&&!tab.classList.contains('active'))tab.click();requestAnimationFrame(()=>document.getElementById('tcc-combos')?.scrollIntoView({behavior:'smooth',block:'start'}))});
 actions.append(combos);hero.append(actions);
 // Search clear button is additive: the original search listener still performs filtering.
 const search=document.getElementById('menuSearch');
 if(search&&!search.parentElement.classList.contains('menu-search-wrap')){
  const wrap=make('div','menu-search-wrap');search.parentNode.insertBefore(wrap,search);wrap.append(search);
  const clear=make('button','menu-search-clear','×');clear.type='button';clear.setAttribute('aria-label','Clear menu search');clear.hidden=!search.value;
  clear.addEventListener('click',()=>{search.value='';search.dispatchEvent(new Event('input',{bubbles:true}));clear.hidden=true;search.focus()});
  search.addEventListener('input',()=>{clear.hidden=!search.value});wrap.append(clear);
 }
 // Count real menu items per category; no hard-coded catalogue totals.
 document.querySelectorAll('.menu-tab[data-target]').forEach(tab=>{
  const group=document.getElementById(tab.dataset.target);if(!group)return;
  const count=group.querySelectorAll('.menu-section .m-item').length+group.querySelectorAll('.tcc-combo-card').length;
  if(count&&!tab.querySelector('.menu-tab-count')){const badge=make('span','menu-tab-count',String(count));badge.setAttribute('aria-label',count+' menu options');tab.append(' ',badge)}
  tab.setAttribute('aria-pressed',String(tab.classList.contains('active')));
  tab.addEventListener('click',()=>document.querySelectorAll('.menu-tab').forEach(item=>item.setAttribute('aria-pressed',String(item===tab))));
 });
 // Keep unavailable presentation in sync with the existing live availability updater.
 const syncAvailability=()=>root.querySelectorAll('.m-item').forEach(card=>{
  const status=card.querySelector('.availability-status'),label=clean(status?.textContent).toLowerCase();
  card.classList.toggle('tcc-menu-sold-out',!!status&&(/sold out|unavailable|not available/.test(label)||status.classList.contains('sold-out')));
 });
 syncAvailability();
 const observer=new MutationObserver(syncAvailability);
 observer.observe(root,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['class']});
};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>setTimeout(start,0),{once:true});
else setTimeout(start,0);
})();