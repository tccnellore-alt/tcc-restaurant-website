(()=>{'use strict';
const launch=document.getElementById('tccMakeOwnLaunch');if(!launch)return;
const money=n=>'₹'+Math.round(Number(n)||0).toLocaleString('en-IN');
const clean=s=>String(s||'').replace(/\s+/g,' ').replace(/[·•]/g,'·').trim();
const norm=s=>clean(s).toLocaleLowerCase('en').replace(/\s*·\s*/g,'·');
// Drink choices are sourced from the live menu DOM, not a manually maintained category list.
const drinkMenuGroups='.menu-group#coffee,.menu-group#refreshers-and-tea,.menu-group#shakes-and-teas,.menu-group#signatures';
const excludedDrinkSections=new Set(['south indian favourites','davidoff coffee','packaged water']);
const drinkSectionsFromMenu=()=>['coffee','refreshers-and-tea','shakes-and-teas','signatures']
 .flatMap(id=>[...document.querySelectorAll('.menu-group#'+id+' .menu-section')])
 .filter(section=>!section.hidden&&section.getAttribute('data-temporarily-hidden')!=='true')
 .filter(section=>!excludedDrinkSections.has(norm(section.querySelector('h2')?.textContent)))
 .filter(section=>section.querySelector('.m-item h3')&&section.querySelector('.m-item > strong'))
 .map(section=>clean(section.querySelector('h2')?.textContent))
 .filter((name,index,names)=>name&&names.findIndex(item=>norm(item)===norm(name))===index);
const groups=[
 {id:'main',title:'Choose your mains',hint:'Select 1–5 mains',min:1,max:5,sections:['Rice Bowls','Pastas','Pizzas · Veg','Pizzas · Non-Veg','Burgers · Veg','Burgers · Non-Veg','Sandwiches · Veg','Sandwiches · Non-Veg']},
 {id:'side',title:'Choose your sides',hint:'Select 1–5 sides',min:1,max:5,sections:['Appetizers · Veg','Appetizers · Non-Veg']},
 {id:'drink',title:'Choose your drinks',hint:'Select 1–5 drinks',min:1,max:5,sections:[]},
 {id:'dessert',title:'Add desserts',hint:'Optional · select up to 5',min:0,max:5,sections:['Desserts']}
];
const syncDrinkSections=()=>{const drink=groups.find(group=>group.id==='drink');if(drink)drink.sections=drinkSectionsFromMenu();};
const categoryFor=section=>section.startsWith('Appetizers')?'Starters & Snacks':section;
const readProducts=()=>{
 syncDrinkSections();
 const result={};
 document.querySelectorAll('.menu-section').forEach(section=>{
  if(section.hidden||section.getAttribute('data-temporarily-hidden')==='true')return;
  const sectionName=clean(section.querySelector('h2')?.textContent);
  if(!sectionName)return;
  const menuGroup=section.closest('.menu-group');
  const menuGroupId=menuGroup?.id||'';
  const group=menuGroup?.getAttribute('data-group')||section.getAttribute('data-group')||'Menu';
  section.querySelectorAll('.m-item').forEach(card=>{
   if(card.hidden||card.hasAttribute('hidden')||card.getAttribute('data-temporarily-hidden')==='true'||card.closest('[hidden]')||card.closest('[aria-hidden="true"]'))return;
   const addonOptions=typeof window.TCCGetAddonOptions==='function'?window.TCCGetAddonOptions(card):[];
   const titleNode=card.querySelector('h3')?.cloneNode(true);titleNode?.querySelectorAll('.tcc-bestseller-badge,.tcc-new-arrival-badge,.tcc-special-badge,.food-badge,.availability-status,[class*="bestseller"],[class*="best-seller"]').forEach(el=>el.remove());const name=clean(titleNode?.textContent);
   const priceNode=card.querySelector(':scope > strong')||card.querySelector('.m-item-info + strong')||card.querySelector('strong:last-of-type')||card.querySelector('strong');
   const priceText=clean(priceNode?.textContent);
   const price=Number((priceText.match(/[\d,]+/)||['0'])[0].replace(/,/g,''));
   if(!name||!price)return;
   const img=card.querySelector('img.m-photo,img');
   const unavailable=!!card.querySelector('.availability-status,.sold-out-badge,[data-availability="sold_out"]')||card.classList.contains('sold-out')||card.getAttribute('data-availability')==='sold_out';
   const key=(group+'|'+name).toLowerCase();
   result[key]={name,price,section:sectionName,category:group,menuGroupId,key,image:img?.currentSrc||img?.src||'',card,addonOptions,addons:[],unavailable};
  });
 });
 return result;
};
let products=readProducts(),selected={main:[],side:[],drink:[],dessert:[]},editing=null,step=0,dessertSkipped=false;
const modal=document.createElement('div');modal.className='tcc-makeown-modal';modal.setAttribute('aria-hidden','true');
modal.innerHTML='<section class="tcc-makeown-panel" role="dialog" aria-modal="true" aria-labelledby="tccMakeOwnTitle"><header class="tcc-makeown-head"><div><span class="tcc-makeown-eyebrow">THE TCC COMBO STUDIO</span><h2 id="tccMakeOwnTitle">Make it yours.</h2><p>Four simple choices. One delicious combo.</p></div><button type="button" class="tcc-makeown-close" aria-label="Close builder">×</button></header><div class="tcc-makeown-progress"><div class="tcc-makeown-progress-fill"></div></div><div class="tcc-makeown-layout"><main class="tcc-makeown-main"><div class="tcc-makeown-step-label"></div><div class="tcc-makeown-options"></div><div class="tcc-makeown-nav"><button type="button" class="tcc-makeown-back">Back</button><button type="button" class="tcc-makeown-next">Continue →</button></div></main><aside class="tcc-makeown-summary"><div class="tcc-makeown-tray"><span class="tcc-makeown-tray-kicker">YOUR COMBO TRAY</span><div class="tcc-makeown-slots"></div></div><div class="tcc-makeown-price"><div><span>Menu total</span><del class="tcc-makeown-original">₹0</del></div><div><span class="tcc-makeown-discount-label">Your combo saving</span><strong class="tcc-makeown-saving">−₹0</strong></div><div class="tcc-makeown-total"><span>Combo price</span><strong class="tcc-makeown-payable">₹0</strong></div><small>Takeaway packing: +₹10 per selected item, as usual.</small></div><button type="button" class="tcc-makeown-add" disabled>Add combo to cart</button></aside></div></section>';
document.body.append(modal);
const $=s=>modal.querySelector(s);
const MAX_ADDONS_PER_PRODUCT=2;
const chosen=()=>groups.flatMap(g=>(selected[g.id]||[]).map(product=>({group:g,product})));
const total=()=>chosen().reduce((s,x)=>s+x.product.price+(x.product.addons||[]).reduce((a,b)=>a+b.price,0),0);
const countFor=g=>(selected[g.id]||[]).length;
const ready=()=>groups.filter(g=>g.min>0).every(g=>countFor(g)>=g.min);
const eligible=g=>Object.values(products).filter(p=>(g.id==='drink'?['coffee','refreshers-and-tea','shakes-and-teas','signatures'].includes(p.menuGroupId)&&!excludedDrinkSections.has(norm(p.section)):g.sections.some(section=>norm(section)===norm(p.section)))&&!p.unavailable).sort((a,b)=>a.name.localeCompare(b.name));
const updateSummary=()=>{
 const entries=chosen(),sum=total(),rate=entries.length>=5?.10:.05,discount=Math.round(sum*rate),payable=sum-discount;
 $('.tcc-makeown-slots').innerHTML=groups.map(g=>{const list=selected[g.id]||[];return '<div class="tcc-makeown-slot '+(list.length?'is-filled':'')+'"><span class="tcc-makeown-slot-icon">'+({main:'🍽',side:'🥗',drink:'🥤',dessert:'🍰'}[g.id])+'</span><span><small>'+g.title+' · '+list.length+'/'+g.max+'</small><strong>'+(list.length?list.map(p=>p.name).join(', '):(g.id==='dessert'?'Optional':'Choose '+g.id))+'</strong></span>'+(list.length?'<b>✓</b>':'')+'</div>';}).join('');
 $('.tcc-makeown-original').textContent=money(sum);$('.tcc-makeown-discount-label').textContent=(rate*100)+'% combo saving';$('.tcc-makeown-saving').textContent='−'+money(discount);$('.tcc-makeown-payable').textContent=money(payable);
 const canAdd=ready();
 $('.tcc-makeown-add').disabled=!canAdd;
 $('.tcc-makeown-add').textContent=canAdd?'Add combo · '+money(payable):'Choose at least 1 main, side & drink';
};
const renderStep=()=>{
 const g=groups[step],list=eligible(g),selectedList=selected[g.id]||[],count=selectedList.length;
 $('.tcc-makeown-step-label').innerHTML='<span>STEP '+(step+1)+' OF 4</span><h3>'+g.title+'</h3><small>'+g.hint+' · '+count+'/'+g.max+' selected</small>';
 $('.tcc-makeown-progress-fill').style.width=((step+1)/4*100)+'%';
 $('.tcc-makeown-back').disabled=step===0;$('.tcc-makeown-next').textContent=step===3?'Review combo ✓':'Continue →';$('.tcc-makeown-next').disabled=count<g.min;
 $('.tcc-makeown-options').innerHTML=(list.length?list.map(p=>{const chosenProduct=selectedList.find(x=>x.key===p.key),isSelected=!!chosenProduct,addonMarkup=isSelected&&p.addonOptions?.length?'<div class="tcc-makeown-addon-picker"><strong>Customize '+p.name+'</strong><small class="tcc-makeown-addon-limit">Choose up to '+MAX_ADDONS_PER_PRODUCT+' add-ons</small>'+p.addonOptions.map((a,i)=>{const checked=(chosenProduct.addons||[]).some(x=>x.name===a.name),limitReached=(chosenProduct.addons||[]).length>=MAX_ADDONS_PER_PRODUCT;return '<label><input type="checkbox" data-addon-product="'+p.key.replace(/"/g,'&quot;')+'" data-addon-index="'+i+'" '+(checked?'checked':'')+(!checked&&limitReached?' disabled':'')+'><span>'+a.name+'</span><b>'+(a.price?'+'+money(a.price):'Included')+'</b></label>';}).join('')+'</div>':'';return '<div class="tcc-makeown-product-wrap"><button type="button" class="tcc-makeown-product '+(isSelected?'is-selected':'')+'" data-product-key="'+p.key.replace(/"/g,'&quot;')+'">'+(p.image?'<img src="'+p.image.replace(/"/g,'&quot;')+'" alt="" loading="lazy">':'<span class="tcc-makeown-no-image">TCC</span>')+'<span class="tcc-makeown-product-info"><strong>'+p.name+'</strong><small>'+p.section+'</small>'+(p.addonOptions?.length?'<small class="tcc-makeown-addon-note">'+p.addonOptions.length+' add-on choices · select item to customize</small>':'')+'</span><b>'+money(p.price)+'</b><i>'+(isSelected?'✓':'＋')+'</i></button>'+addonMarkup+'</div>';}).join(''):'<p class="tcc-makeown-empty">No available items found in this category. Please refresh the menu or contact TCC.</p>')+(g.id==='dessert'&&!dessertSkipped?'<button type="button" class="tcc-makeown-skip" data-skip-dessert="true">No dessert, thank you <span>Skip this step</span></button>':(g.id==='dessert'&&dessertSkipped?'<p class="tcc-makeown-skipped">Dessert skipped ✓</p>':''));
 updateSummary();
};
const open=(item=null)=>{
 products=readProducts();editing=item;selected={main:[],side:[],drink:[],dessert:[]};dessertSkipped=false;
 if(item?.combo_components){for(const component of item.combo_components){const g=groups.find(x=>x.id===component.slot);const p=Object.values(products).find(x=>x.name===component.name);if(g&&p&&!p.unavailable&&!selected[g.id].some(x=>x.key===p.key)){p.addons=Array.isArray(component.addons)?component.addons:[];selected[g.id].push(p);}}}
 step=0;renderStep();modal.classList.add('is-open');modal.setAttribute('aria-hidden','false');document.body.style.overflow='hidden';$('.tcc-makeown-close').focus();
};
const close=()=>{modal.classList.remove('is-open');modal.setAttribute('aria-hidden','true');document.body.style.overflow='';editing=null;};
launch.addEventListener('click',()=>open());
$('.tcc-makeown-close').addEventListener('click',close);modal.addEventListener('click',e=>{if(e.target===modal)close();});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&modal.classList.contains('is-open'))close();});
$('.tcc-makeown-options').addEventListener('click',e=>{const btn=e.target.closest('[data-product-key]');if(!btn)return;const p=products[btn.dataset.productKey],g=groups[step];if(!p||p.unavailable)return;const list=selected[g.id]||(selected[g.id]=[]),at=list.findIndex(x=>x.key===p.key);if(at>=0)list.splice(at,1);else if(list.length<g.max)list.push(p);else{const note=$('.tcc-makeown-step-label small');if(note)note.textContent='Maximum '+g.max+' selections reached. Remove one to choose another.';return;}if(g.id==='dessert'&&list.length)dessertSkipped=false;renderStep();});
$('.tcc-makeown-options').addEventListener('click',e=>{if(e.target.closest('[data-skip-dessert]')){selected.dessert=[];dessertSkipped=true;renderStep();}});
$('.tcc-makeown-options').addEventListener('change',e=>{const input=e.target.closest('[data-addon-product][data-addon-index]');if(!input)return;const p=products[input.dataset.addonProduct],g=groups[step],item=(selected[g.id]||[]).find(x=>x.key===input.dataset.addonProduct),option=p?.addonOptions?.[Number(input.dataset.addonIndex)];if(!item||!option)return;item.addons=item.addons||[];const at=item.addons.findIndex(x=>x.name===option.name);if(input.checked&&at<0){if(item.addons.length>=MAX_ADDONS_PER_PRODUCT){input.checked=false;const note=$('.tcc-makeown-step-label small');if(note)note.textContent='Maximum '+MAX_ADDONS_PER_PRODUCT+' add-ons per item. Remove one to choose another.';return;}item.addons.push({name:option.name,price:option.price});}else if(!input.checked&&at>=0)item.addons.splice(at,1);const picker=input.closest('.tcc-makeown-addon-picker');if(picker){const reached=item.addons.length>=MAX_ADDONS_PER_PRODUCT;picker.querySelectorAll('input[data-addon-product]').forEach(box=>{if(!box.checked)box.disabled=reached;});}updateSummary();});
$('.tcc-makeown-back').addEventListener('click',()=>{if(step>0){step--;renderStep();}});
$('.tcc-makeown-next').addEventListener('click',()=>{if(step<3){if(countFor(groups[step])>=groups[step].min){step++;renderStep();}}else{$('.tcc-makeown-add').focus();}});
$('.tcc-makeown-add').addEventListener('click',()=>{
 const entries=chosen();if(!ready())return;
 const sum=total(),rate=chosen().length>=5?.10:.05,discount=Math.round(sum*rate),price=sum-discount;
 const components=entries.map(x=>({slot:x.group.id,name:x.product.name,category:x.product.category,section:x.product.section,price:x.product.price,key:x.product.key,addons:(x.product.addons||[]).map(a=>({name:a.name,price:a.price}))}));
 const included=components.map(x=>x.name+(x.addons.length?' + '+x.addons.map(a=>a.name).join(', '):'')).join(' + ');
 const item={name:'Make Your Own Combo',price,original_price:sum,combo_savings:discount,combo_id:'make-your-own',combo_variant:'Custom selection',combo_variant_id:'custom',combo_included:included,combo_components:components,category:'TCC Combos',section:'TCC Combos',key:'tcc-combo|make-your-own|'+components.map(x=>x.key).join('|'),addons:[],note:'',qty:1,lineId:editing?.lineId||('makeown-'+Date.now()),...(editing?{fulfillment_type:editing.fulfillment_type}: {})};
 if(typeof window.TCCMakeOwnSave!=='function'){alert('Please refresh the menu and try again.');return;}
 window.TCCMakeOwnSave(item,editing);close();
});
window.addEventListener('tcc:makeown-edit',e=>open(e.detail||null));
})();
