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
 // Brand-led hero copy and clear routes into the menu.
 const heroCopy=hero.querySelector('p');
 if(heroCopy)heroCopy.textContent='Good Food, Brighter Days. Thoughtful coffee, comforting plates and little treats for every mood.';
 if(!hero.querySelector('.menu-intro-actions')){
  const actions=make('div','menu-intro-actions');
  const favourites=make('a','menu-intro-action primary','Explore favourites ↓');favourites.href='#tcc-redesign-favourites';
  favourites.addEventListener('click',event=>{event.preventDefault();document.getElementById('tcc-redesign-favourites')?.scrollIntoView({behavior:'smooth',block:'start'})});
  const combos=make('a','menu-intro-action','Explore TCC Combos →');combos.href='#tcc-combos';
  combos.addEventListener('click',event=>{event.preventDefault();const tab=document.querySelector('.menu-tab[data-target="tcc-combos"]');if(tab&&!tab.classList.contains('active'))tab.click();requestAnimationFrame(()=>document.getElementById('tcc-combos')?.scrollIntoView({behavior:'smooth',block:'start'}))});
  actions.append(favourites,combos);hero.append(actions);
 }
 // Curated discovery uses actual menu cards, verified photo mapping, live price and live Add action.
 const picks=['Maska Bun','Peri Peri French Fries','Penne Alfredo','Cheese Grilled Sandwich','Bombay Street Sandwich','Hot Chocolate','Fried Chicken Strips','Crispy Chicken Sandwich','Grilled Chicken Sandwich'];
 const selected=picks.map(name=>getCard(name)).filter(Boolean);
 document.querySelector('.tcc-redesign-discovery')?.remove();
 if(selected.length){
  const panel=make('section','tcc-redesign-discovery');panel.id='tcc-redesign-favourites';panel.setAttribute('aria-labelledby','tccRedesignFavouritesTitle');
  const header=make('div','tcc-redesign-discovery-head'),introCopy=make('div');
  introCopy.append(make('p','tcc-redesign-discovery-kicker','LOVED AT TCC · NELLORE'),Object.assign(make('h2','','Customer favourites'),{id:'tccRedesignFavouritesTitle'}));
  header.append(introCopy,make('span','tcc-redesign-discovery-note','Start with the favourites guests come back for. Then explore the full menu.'));
  const grid=make('div','tcc-redesign-feature-grid');
  selected.forEach(card=>{
   const name=getName(card),group=card.closest('.menu-group'),sourceImage=card.querySelector('.m-photo-wrap img');
   const price=clean(card.querySelector(':scope > strong')?.textContent||card.querySelector('.m-item-info + strong')?.textContent||'');
   const article=make('article','tcc-redesign-feature'),media=make('div','tcc-redesign-feature-media');
   if(sourceImage){const image=make('img');image.src=sourceImage.currentSrc||sourceImage.src;image.alt=name+' at TCC';image.loading='lazy';image.decoding='async';media.append(image)}
   else{const placeholder=card.querySelector('.m-photo-placeholder');if(placeholder)media.append(placeholder.cloneNode(true));else media.textContent='TCC'}
   const copy=make('div','tcc-redesign-feature-copy');
   const bestseller=!!card.querySelector('.tcc-bestseller-badge');
   const flag=make('span','tcc-redesign-feature-flag',bestseller?'TCC bestseller':'Guest favourite');
   const title=make('strong','',name),cost=make('small','',price?'₹'+price.replace(/[₹,]/g,''):'');
   const actualAdd=card.querySelector('.tcc-wish-add');
   const view=make('button','tcc-redesign-feature-view','View item');
   const add=make('button','tcc-redesign-feature-action',actualAdd?'Add +':'View');
   const reveal=()=>{
    if(group){const tab=document.querySelector('.menu-tab[data-target="'+group.id+'"]');if(tab&&!group.classList.contains('active'))tab.click()}
    requestAnimationFrame(()=>{card.scrollIntoView({behavior:'smooth',block:'center'});card.classList.add('tcc-redesign-highlight');setTimeout(()=>card.classList.remove('tcc-redesign-highlight'),1400)});
   };
   view.type='button';view.addEventListener('click',reveal);
   add.type='button';
   const status=clean(card.querySelector('.availability-status')?.textContent).toLowerCase();
   add.disabled=!!(actualAdd&&(actualAdd.disabled||actualAdd.getAttribute('aria-disabled')==='true'))||/sold out|unavailable|not available/.test(status);
   if(add.disabled)add.textContent='Unavailable';
   add.addEventListener('click',event=>{event.stopPropagation();if(actualAdd&&!add.disabled)actualAdd.click();else reveal()});
   article.append(media,copy);copy.append(flag,title,cost,view,add);grid.append(article);
  });
  panel.append(header,grid);intro.insertAdjacentElement('afterend',panel);
 }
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