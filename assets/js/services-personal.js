/* Personal shortcuts stay on this device; no account or network request. */
(function () {
 'use strict';
 const read=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key))??fallback;}catch{return fallback;}};
 const write=(key,value)=>{try{localStorage.setItem(key,JSON.stringify(value));return true;}catch{return false;}};
 let savedReading=read('zad_services_reading',null);
 if(read('zad_services_personal_seen',false)!==true)savedReading=read('zad_quran_last_read',null);
 function init(){
  const directory=document.getElementById('services-directory');if(!directory)return;
  write('zad_services_personal_seen',true);
  if(savedReading)write('zad_services_reading',savedReading);
  let openedQuran=location.hash==='#quran-khatma?tab=mushaf';
  const cards=[...directory.querySelectorAll('.service-card')];
  const byId=new Map(cards.map(card=>[card.getAttribute('href'),card]));
  const validList=value=>Array.isArray(value)?[...new Set(value.map(id=>id==='#challenges'?'#islamic-quiz':id))].filter(id=>byId.has(id)):[];
  let favorites=validList(read('zad_services_favorites',[])).slice(0,4);
  let recent=validList(read('zad_services_recent',[])).slice(0,3);
  let hideRecent=read('zad_services_recent_hidden',false)===true;
  const area=document.createElement('div');area.className='services-personal';area.id='services-personal';
  area.innerHTML='<section id="services-favorites" hidden aria-label="خدماتك المفضلة"><h2>مفضلتك</h2><div class="services-personal-links"></div></section><section id="services-recent" hidden aria-label="آخر الخدمات"><div class="services-personal-heading"><h2>استخدمتها مؤخرًا</h2><button type="button" id="services-hide-recent">إخفاء</button></div><div class="services-personal-links"></div></section><div class="services-personal-tools"><button type="button" id="services-show-recent" hidden>إظهار آخر الخدمات</button><span id="services-offline-count"></span></div><p id="services-personal-status" role="status" aria-live="polite"></p>';
  directory.querySelector('.services-directory-content').prepend(area);
  const $=id=>document.getElementById(id);
  let statusTimer;
  function say(text){
   clearTimeout(statusTimer);
   const status=$('services-personal-status');
   status.textContent='';
   if(document.body.classList.contains('single-service-mode') && typeof window.showToast==='function'){
    window.showToast(window.ZadI18n?.t(text)||text);
    return;
   }
   status.textContent=text;
   statusTimer=setTimeout(()=>{status.textContent='';},4000);
  }
  const title=id=>{const node=byId.get(id).querySelector('h3');return (window.ZadI18n?.originalText(node)||node.textContent).trim();};
  const iconClass=id=>byId.get(id)?.querySelector('.service-icon-box i')?.className || 'fa-solid fa-star';
  const categoryOf=id=>byId.get(id)?.closest('.category-block')?.dataset.category || '';
  const launch=id=>{const card=byId.get(id);if(card)card.click();};
  const search=$('servicesSearch');
  function listSearch(id,selector,placeholder,anchor){
   const box=$(id);
   if(!box)return;
   const input=document.createElement('input');
   input.type='search';input.className='service-local-search';input.dir='auto';
   input.placeholder=placeholder;input.setAttribute('aria-label',placeholder);
   const empty=document.createElement('p');
   empty.hidden=true;empty.textContent='لا توجد نتائج مطابقة';empty.setAttribute('role','status');
   (anchor||box).before(input,empty);
   const clean=s=>s.toLowerCase().replace(/[ًٌٍَُِّْـ]/g,'').replace(/[إأآ]/g,'ا').trim();
   function filter(){
    const terms=clean(input.value).split(/\s+/);
    const rows=[...box.querySelectorAll(selector)];
    for(const row of rows){
     const haystack=clean(row.textContent);
     row.classList.toggle('service-search-hidden',!terms.every(term=>haystack.includes(term)));
    }
    empty.hidden=!input.value.trim()||!rows.length||rows.some(row=>!row.classList.contains('service-search-hidden'));
    box.scrollLeft=0;
    if(id==='mosques-results-list')input.hidden=!rows.length;
   }
   input.oninput=filter;
   new MutationObserver(filter).observe(box,{childList:true});
   filter();
  }
  listSearch('stories-grid','.story-card','ابحث في القصص',$('stories-filter-bar'));
  listSearch('islamic-faq-list','.faq-item','ابحث في الأسئلة والإجابات');
  listSearch('mosques-results-list','.mosque-card','ابحث في المساجد القريبة');
  listSearch('wall-duas-grid','.dua-wall-card','ابحث في طلبات الدعاء');
  const readingIds=['azkar','categorized-duas','islamic-guide','prayer-guide-section','asmaa-allah','islamic-stories','prayers','wall-of-duas','mood-compass-section','seasons'];
  const size=document.createElement('button');
  size.type='button';size.id='service-reading-size';size.hidden=true;
  size.setAttribute('aria-label','تكبير خط القراءة');
  $('btnServiceFocusFav').before(size);
  function font(large){
   document.body.classList.toggle('service-large-text',large);
   size.setAttribute('aria-pressed',String(large));
   size.textContent=large?'A−':'A+';
  }
  font(read('zad_service_large_text',false)===true);
  size.onclick=()=>{const large=size.getAttribute('aria-pressed')!=='true';font(large);write('zad_service_large_text',large);};
  function showReadingSize(){
   size.hidden=!readingIds.some(id=>$(id)?.classList.contains('active-service-view'));
  }
  document.addEventListener('zad:service-view-change',showReadingSize);
  showReadingSize();
  const suggestions=document.createElement('div');
  suggestions.id='service-suggestions';
  search.closest('.services-search-wrapper').after(suggestions);
  function suggest(){
   suggestions.replaceChildren();
   if(!search.value.trim()||!$('service-match').hidden)return;
   const matches=cards.filter(card=>card.style.display!=='none');
   if(matches.length<2)return;
   for(const card of matches.slice(0,4)){
    const btn=document.createElement('button');
    btn.type='button';
    btn.textContent=card.querySelector('h3').textContent;
    btn.onclick=()=>card.click();
    suggestions.append(btn);
   }
  }
  search.addEventListener('input',suggest);
  search.addEventListener('keydown',event=>{
   if(event.key==='Enter'&&!event.isComposing&&!event.defaultPrevented&&search.value.trim()&&$('service-match').hidden){
    const found=cards.filter(card=>card.style.display!=='none');
    if(found.length===1){event.preventDefault();found[0].click();}
   }
  });
  const localRoutes=new Set(['#smart-dhikr-panel','#azkar','#azkar?tab=sleep','#categorized-duas',
   '#daily-wird','#prayer-guide-section','#asmaa-allah','#islamic-stories','#seven-day-challenge',
   '#zakat-calculator-section','#islamic-guide','#spiritual-garden','#mood-compass-section']);
  function updateConnection(){
   for(const [id,card] of byId){
    const target=card.querySelector('.service-info');
    if(!target)continue;
    target.querySelector('.connection-note')?.remove();
    const local=localRoutes.has(id);
    const remote=['#wall-of-duas','#prayers','#quran-khatma?tab=khatma','#islamic-media'].includes(id);
    if(!(local||remote)||navigator.onLine)continue;
    const tag=document.createElement('small');
    tag.className='connection-note';
    tag.textContent=local?'متاح بدون إنترنت':'يتطلب اتصالًا بالإنترنت';
    target.append(tag);
   }
  }
  window.addEventListener('online',updateConnection);
  window.addEventListener('offline',updateConnection);
  updateConnection();
  function progress(){
   const plan=read('zad_smart_khatma_plan',null);
   const media=read('zad_media_progress',{});
   const pending=Object.values(media).filter(p=>p?.seconds>=10&&p.percent<100).length;
   function badge(route,value){
    const title=byId.get(route)?.querySelector('h3');
    if(!title)return;
    title.parentElement.querySelector('.extra-progress')?.remove();
    if(!value)return;
    const node=document.createElement('span');
    node.className='service-live-badge extra-progress';
    node.dir='ltr';
    node.textContent=value;
    title.after(node);
   }
   badge('#quran-khatma?tab=mushaf&panel=wird',plan?.completedPagesCount>0?plan.completedPagesCount+' / 604':'');
   badge('#islamic-media',pending?'▶ '+pending:'');
   const season=$('seasons-grid')?.querySelector('.is-next-season .season-card-title');
   badge('#seasons',season?.textContent);
   const garden=$('garden-progress-ratio')?.textContent.trim();
   badge('#spiritual-garden',parseInt(garden,10)>0?garden:'');
   badge('#quran-khatma?tab=khatma',$('khatma-percent-display')?.textContent!=='0%'?$('khatma-percent-display')?.textContent:'');
  }
  document.addEventListener('zad:services-return',progress);
  window.addEventListener('pageshow',progress);
  progress();
  function links(container,ids){
   container.replaceChildren();
   for(const id of ids){
    const button=document.createElement('button');
    button.type='button';
    const cat=categoryOf(id);
    if(cat)button.dataset.category=cat;
    const iconWrap=document.createElement('span');
    iconWrap.className='personal-chip-icon';
    iconWrap.setAttribute('aria-hidden','true');
    const icon=document.createElement('i');
    icon.className=iconClass(id);
    icon.setAttribute('aria-hidden','true');
    iconWrap.append(icon);
    const label=document.createElement('span');
    label.className='personal-chip-label';
    label.textContent=title(id);
    button.append(iconWrap,label);
    button.onclick=()=>launch(id);
    container.append(button);
   }
  }
  function render(){
   $('services-favorites').hidden=!favorites.length;links($('services-favorites').querySelector('.services-personal-links'),favorites);
   const visibleRecent=recent.filter(id=>!favorites.includes(id));
   $('services-recent').hidden=!visibleRecent.length||hideRecent;$('services-show-recent').hidden=!visibleRecent.length||!hideRecent;
   links($('services-recent').querySelector('.services-personal-links'),visibleRecent);
   for(const [id,card] of byId){const button=card.parentElement.querySelector('.service-favorite');const selected=favorites.includes(id);button.textContent=selected?'★':'☆';button.setAttribute('aria-pressed',String(selected));button.setAttribute('aria-label',(selected?'إزالة من المفضلة: ':'إضافة للمفضلة: ')+title(id));}
  }
  for(const [id,card] of byId){
   const wrap=document.createElement('div');wrap.className='service-card-shell';card.before(wrap);wrap.append(card);
   const button=document.createElement('button');button.type='button';button.className='service-favorite';
   button.onclick=()=>{if(!favorites.includes(id)&&favorites.length>=4){say('يمكنك تثبيت 4 خدمات. أزل نجمة من خدمة لاستبدالها.');return;}
    const next=favorites.includes(id)?favorites.filter(item=>item!==id):[...favorites,id];
    if(!write('zad_services_favorites',next)){say('تعذّر حفظ المفضلة على هذا الجهاز. حاول مجددًا.');return;}
    favorites=next;render();say(favorites.includes(id)?'تمت الإضافة إلى مفضلتك.':'تمت الإزالة من المفضلة.');};wrap.append(button);
  }
  function resume(){
    let box=$('services-resume');
    if(!box){
      box=document.createElement('div');box.id='services-resume';box.hidden=true;
      const qBlock=document.querySelector('.category-block[data-category="القرآن الكريم"]');
      if(qBlock){const g=qBlock.querySelector('.services-grid');if(g)g.before(box);else qBlock.append(box);}
      else{const p=$('services-personal');if(p)p.prepend(box);}
    }box.replaceChildren();box.hidden=true;
   if(savedReading&&Number.isInteger(savedReading.pageNumber)&&savedReading.pageNumber>=1&&savedReading.pageNumber<=604){
    const button=document.createElement('button');button.type='button';button.className='services-resume-button';
    const textWrap=document.createElement('div');textWrap.className='services-resume-text';
    const heading=document.createElement('strong');heading.textContent='كمّل من مكانك';const detail=document.createElement('span');detail.textContent='آخر موضع محفوظ في المصحف — صفحة '+savedReading.pageNumber;
    textWrap.append(heading,detail);button.append(textWrap);button.onclick=()=>{launch('#quran-khatma?tab=mushaf');if(typeof window.goToMushafPage==='function')window.goToMushafPage(savedReading.pageNumber);};box.append(button);box.hidden=false;
   }
  }
  document.addEventListener('click',event=>{
   if(event.target.closest?.('.quran-tab-btn[data-tab="mushaf"]')&&document.getElementById('quran-khatma')?.classList.contains('active-service-view'))openedQuran=true;
   const card=event.target.closest?.('.service-card');if(!cards.includes(card))return;
   const id=card.getAttribute('href');if(id==='#quran-khatma?tab=mushaf')openedQuran=true;recent=[id,...recent.filter(item=>item!==id)].slice(0,3);write('zad_services_recent',recent);render();
  });
  $('services-hide-recent').onclick=()=>{hideRecent=true;write('zad_services_recent_hidden',true);render();};
  $('services-show-recent').onclick=()=>{hideRecent=false;write('zad_services_recent_hidden',false);render();};
  let cacheBusy=false;
  async function downloads(){if(cacheBusy)return;cacheBusy=true;try{
   const label=$('services-offline-count');label.textContent='';directory.querySelector('.service-offline-badge')?.remove();if(!window.caches)return;
   const names=await caches.keys();if(!names.includes('zad-downloads-v1'))return;
   const cache=await caches.open('zad-downloads-v1');const entries=await cache.keys();
   const files=entries.filter(req=>/\/quran-pages\/\d+\.svg(?:\?|$)|\/\d+\.mp3(?:\?|$)|\/ar\.muyassar/.test(req.url));
   if(files.length)label.textContent=files.length+' ملف محفوظ على الجهاز';
   const pages=files.filter(req=>/\/quran-pages\/\d+\.svg(?:\?|$)/.test(req.url));
   if(pages.length){const badge=document.createElement('span');badge.className='service-offline-badge';badge.textContent=pages.length+' صفحة منزّلة';byId.get('#quran-khatma?tab=mushaf')?.append(badge);}
  }catch{}finally{cacheBusy=false;}}
  document.addEventListener('zad:services-return',()=>{if(openedQuran){savedReading=read('zad_quran_last_read',savedReading);write('zad_services_reading',savedReading);openedQuran=false;}resume();downloads();});
  window.addEventListener('pagehide',()=>{if(openedQuran)write('zad_services_reading',read('zad_quran_last_read',savedReading));});
  window.addEventListener('focus',downloads);document.addEventListener('zad:downloads-changed',downloads);
  render();resume();downloads();
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
