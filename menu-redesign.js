/* TCC MENU REDESIGN V2 — discovery, navigation and accessibility. Existing order/cart code remains untouched. */
(()=>{'use strict';
const ready=fn=>document.readyState==='loading'?document.addEventListener('DOMContentLoaded',fn,{once:true}):fn();
const clean=s=>(s||'').replace(/\s+/g,' ').trim();
const norm=s=>clean(s).toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
const el=(tag,cls,txt)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(txt!==undefined)n.textContent=txt;return n};
ready(()=>{
 const root=document.querySelector('.menu-content'),intro=document.querySelector('.menu-category-intro'),hero=document.querySelector('.menu-intro .container');
 if(!root||!intro||!hero)return;
 const heroCopy=hero.querySelector('p');if(heroCopy)heroCopy.textContent='Good Food, Brighter Days. Thoughtful coffee, comforting plates and little treats for every mood.';
 const getCardName=card=>{const h=card.querySelector('h3')?.cloneNode(true);h?.querySelectorAll('.tcc-bestseller-badge,.tcc-special-badge,.tcc-new-arrival-badge,.food-badge,.availability-status,[class*="badge"]').forEach(n=>n.remove());return clean(h?.textContent)};
 const findCard=name=>[...root.querySelectorAll('.m-item')].find(card=>norm(getCardName(card))===norm(name));
 if(!hero.querySelector('.menu-intro-actions')){
  const actions=el('div','menu-intro-actions');
  const favourites=el('a','menu-intro-action primary','Explore favourites ↓');favourites.href='#tcc-redesign-favourites';
  favourites.addEventListener('click',e=>{e.preventDefault();document.getElementById('tcc-redesign-favourites')?.scrollIntoView({behavior:'smooth',block:'start'})});
  const combos=el('a','menu-intro-action','Explore TCC Combos →');combos.href='#tcc-combos';
  combos.addEventListener('click',e=>{e.preventDefault();const tab=document.querySelector('.menu-tab[data-target="tcc-combos"]');if(tab&&!tab.classList.contains('active'))tab.click();document.getElementById('tcc-combos')?.scrollIntoView({behavior:'smooth',block:'start'})});
  actions.append(favourites,combos);hero.append(actions);
 }
 const candidates=['Maska Bun','Peri Peri French Fries','Penne Alfredo','Cheese Grilled Sandwich','Bombay Street Sandwich','Hot Chocolate'];
 const cards=candidates.map(findCard).filter(Boolean);
 document.querySelector('.tcc-redesign-discovery')?.remove();
 if(cards.length){
  const panel=el('section','tcc-redesign-discovery');panel.id='tcc-redesign-favourites';panel.setAttribute('aria-labelledby','tccRedesignFavouritesTitle');
  const head=el('div','tcc-redesign-discovery-head'),left=el('div');
  left.append(el('p','tcc-redesign-discovery-kicker','LOVED AT TCC · NELLORE'),el('h2','', 'Customer favourites'));
  head.append(left,el('span','tcc-redesign-discovery-note','A few popular picks to get you started. Explore the full menu below.'));
  const grid=el('div','tcc-redesign-feature-grid');
  cards.forEach(card=>{
   const h=card.querySelector('h3')?.cloneNode(true);h?.querySelectorAll('.tcc-bestseller-badge,.tcc-special-badge,.tcc-new-arrival-badge,.food-badge,.availability-status').forEach(n=>n.remove());
   const name=clean(h?.textContent),price=clean(card.querySelector(':scope > strong')?.textContent||card.querySelector('strong')?.textContent);
   const group=card.closest('.menu-group'),image=card.querySelector('.m-photo-wrap img');
   const article=el('article','tcc-redesign-feature'),media=el('div','tcc-redesign-feature-media');
   if(image){const img=el('img');img.src=image.currentSrc||image.src;img.alt=name;img.loading='lazy';img.decoding='async';media.append(img)}else media.textContent='TCC';
   const copy=el('div','tcc-redesign-feature-copy'),actualAdd=card.querySelector('.tcc-wish-add');
   const flag=el('span','tcc-redesign-feature-flag',card.querySelector('.tcc-bestseller-badge')?'TCC bestseller':'A TCC favourite');
   const title=el('strong','',name),cost=el('small','',price?'₹'+price.replace(/[₹,]/g,''):'');
   const view=el('span','tcc-redesign-feature-view','View item'),add=el('button','tcc-redesign-feature-action',actualAdd?'Add +':'View');
   const openCard=()=>{if(group){const tab=document.querySelector('.menu-tab[data-target="'+group.id+'"]');if(tab&&!group.classList.contains('active'))tab.click()}requestAnimationFrame(()=>{card.scrollIntoView({behavior:'smooth',block:'center'});card.classList.add('tcc-redesign-highlight');setTimeout(()=>card.classList.remove('tcc-redesign-highlight'),1400)})};
   add.type='button';add.disabled=!!(actualAdd&&(actualAdd.disabled||actualAdd.getAttribute('aria-disabled')==='true'))||!!card.querySelector('.availability-status.sold-out,.sold-out');
   if(add.disabled)add.textContent='Unavailable';
   add.addEventListener('click',event=>{event.stopPropagation();if(actualAdd&&!add.disabled)actualAdd.click();else openCard()});
   view.addEventListener('click',openCard);article.addEventListener('click',event=>{if(event.target!==add)openCard()});
   copy.append(flag,title,cost,view,add);article.append(media,copy);grid.append(article);
  });
  panel.append(head,grid);intro.insertAdjacentElement('afterend',panel);
 }
 const search=document.getElementById('menuSearch');
 if(search&&!search.parentElement.classList.contains('menu-search-wrap')){
  const wrap=el('div','menu-search-wrap');search.parentNode.insertBefore(wrap,search);wrap.append(search);
  const clear=el('button','menu-search-clear','×');clear.type='button';clear.setAttribute('aria-label','Clear menu search');clear.hidden=!search.value;
  clear.addEventListener('click',()=>{search.value='';search.dispatchEvent(new Event('input',{bubbles:true}));clear.hidden=true;search.focus()});
  search.addEventListener('input',()=>{clear.hidden=!search.value});wrap.append(clear);
 }
 document.querySelectorAll('.menu-tab[data-target]').forEach(tab=>{
  const group=document.getElementById(tab.dataset.target);if(!group)return;
  const count=[...group.querySelectorAll('.menu-section .m-item')].filter(item=>!item.hidden&&item.dataset.temporarilyHidden!=='true').length;
  if(count&&!tab.querySelector('.menu-tab-count')){const badge=el('span','menu-tab-count',String(count));badge.setAttribute('aria-label',count+' items');tab.append(' ');tab.append(badge)}
  tab.setAttribute('aria-pressed',String(tab.classList.contains('active')));
  tab.addEventListener('click',()=>document.querySelectorAll('.menu-tab').forEach(t=>t.setAttribute('aria-pressed',String(t===tab))));
 });
 const syncAvailability=()=>root.querySelectorAll('.m-item').forEach(card=>{
  const status=card.querySelector('.availability-status'),text=clean(status?.textContent).toLowerCase();
  card.classList.toggle('tcc-menu-sold-out',!!status&&(/sold out|unavailable|not available/.test(text)||status.classList.contains('sold-out')));
 });
 syncAvailability();
 const observer=new MutationObserver(()=>{observer.disconnect();syncAvailability();observer.observe(root,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['class']})});
 observer.observe(root,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['class']});
});
})();