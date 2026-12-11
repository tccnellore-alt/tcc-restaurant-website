/* TCC MENU REDESIGN V1 — progressive discovery layer; legacy ordering logic remains authoritative */
(()=>{'use strict';
const ready=fn=>document.readyState==='loading'?document.addEventListener('DOMContentLoaded',fn,{once:true}):fn();
ready(()=>{
 const root=document.querySelector('.menu-content'),intro=document.querySelector('.menu-category-intro');
 if(!root||!intro||document.querySelector('.tcc-redesign-discovery'))return;
 const groups=[...root.querySelectorAll(':scope > .menu-group')];
 const featureCandidates=['Maska Bun','Peri Peri French Fries','Penne Alfredo','Cheese Grilled Sandwich'];
 const norm=s=>(s||'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
 const findCard=name=>[...root.querySelectorAll('.m-item')].find(card=>norm(card.querySelector('h3')?.textContent)===norm(name));
 const features=featureCandidates.map(name=>findCard(name)).filter(Boolean);
 if(!features.length)return;
 const panel=document.createElement('section');panel.className='tcc-redesign-discovery';panel.setAttribute('aria-label','TCC customer favourites');
 panel.innerHTML='<div class="tcc-redesign-discovery-head"><div><p class="tcc-redesign-discovery-kicker">LOVED AT TCC · NELLORE</p><h2>Customer favourites</h2></div><span class="tcc-redesign-discovery-note">A few favourites to help you decide. Explore the full menu below.</span></div><div class="tcc-redesign-feature-grid"></div>';
 const grid=panel.querySelector('.tcc-redesign-feature-grid');
 features.forEach(card=>{
  const title=card.querySelector('h3')?.cloneNode(true);title?.querySelectorAll('.tcc-bestseller-badge,.tcc-special-badge,.tcc-new-arrival-badge').forEach(n=>n.remove());
  const name=(title?.textContent||'').trim(),price=card.querySelector(':scope > strong')?.textContent?.trim()||card.querySelector('strong')?.textContent?.trim()||'';
  const image=card.querySelector('.m-photo');
  const button=document.createElement('button');button.type='button';button.className='tcc-redesign-feature';
  const media=document.createElement('span');media.className='tcc-redesign-feature-media';
  if(image?.src){const img=document.createElement('img');img.src=image.currentSrc||image.src;img.alt='';img.loading='lazy';media.replaceChildren(img)}else media.textContent='TCC';
  const copy=document.createElement('span');copy.className='tcc-redesign-feature-copy';const strong=document.createElement('strong');strong.textContent=name;const small=document.createElement('small');small.textContent=price?'₹'+price.replace(/[₹,]/g,''):'Explore';
  copy.append(strong,small);button.append(media,copy);button.addEventListener('click',()=>{
   const group=card.closest('.menu-group'),tab=group&&document.querySelector('.menu-tab[data-target="'+group.id+'"]');
   if(tab&&!group.classList.contains('active'))tab.click();
   requestAnimationFrame(()=>{card.scrollIntoView({behavior:'smooth',block:'center'});card.classList.add('tcc-redesign-highlight');setTimeout(()=>card.classList.remove('tcc-redesign-highlight'),1300)});
  });grid.append(button);
 });
 intro.insertAdjacentElement('afterend',panel);
 // Improve accessible active-tab state without replacing the site's existing category controller.
 document.querySelectorAll('.menu-tab').forEach(tab=>{tab.setAttribute('aria-pressed',String(tab.classList.contains('active')));tab.addEventListener('click',()=>{document.querySelectorAll('.menu-tab').forEach(t=>t.setAttribute('aria-pressed',String(t===tab)))})});
});
})();