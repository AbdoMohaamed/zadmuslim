/* One shared radio view; embedded pages use the host's existing controls. */
(function(){
 if(window.ZadRadioEmbedded || document.getElementById('live-radio-widget'))return;
 const template=document.createElement('template');
 template.innerHTML=`<div class="live-radio-widget" id="live-radio-widget">
        <!-- الزر العائم المصغر -->
        <button class="radio-fab-btn" id="radio-fab-btn" title="إذاعة القرآن الكريم" aria-controls="radio-panel" aria-expanded="false">
            <i class="fa-solid fa-radio radio-icon" id="radio-icon"></i>
            <span class="radio-pulse"></span>
            <div class="radio-waves" id="radio-waves">
                <span></span><span></span><span></span><span></span>
            </div>
        </button>

        <!-- لوحة التحكم المنبثقة بتصميم مشغل زاد المسلم العصري -->
        <div class="radio-panel" id="radio-panel" aria-label="مشغل إذاعات القرآن الكريم">
            <!-- ترويسة الراديو -->
            <div class="radio-panel-header">
                <div class="radio-header-title">راديو زاد المسلم</div>
                <div class="radio-header-actions">
                    <div class="radio-live-status-badge">
                        <span class="radio-live-dot"></span>
                        <span class="radio-live-status-text">متوقف</span>
                    </div>
                    <button type="button" class="btn-close-radio" id="btn-close-radio" aria-label="إغلاق">
                        <i class="fa-solid fa-xmark"></i>
                    </button>
                </div>
            </div>

            <!-- بطاقة المحطة الحالية (Now Playing) -->
            <div class="radio-now-playing-card">
                <button type="button" class="btn-radio-favorite" id="btn-radio-favorite" aria-label="إضافة للمفضلة" title="المفضلة">
                    <i class="fa-regular fa-star" id="radio-favorite-icon"></i>
                    <span class="sr-only" id="radio-favorite-label">إضافة للمفضلة</span>
                </button>
                <div class="radio-station-text">
                    <div class="radio-station-name" id="current-station-name">إذاعة القرآن الكريم من القاهرة</div>
                    <div class="radio-station-desc" id="current-station-desc">اضغط سماع لبدء البث المباشر</div>
                </div>
                <div class="radio-artwork-box">
                    <div class="radio-equalizer" id="radio-equalizer">
                        <span class="eq-bar eq-1"></span>
                        <span class="eq-bar eq-2"></span>
                        <span class="eq-bar eq-3"></span>
                    </div>
                </div>
            </div>

            <!-- صف التحكم: التشغيل ومستوى الصوت -->
            <div class="radio-controls-row">
                <button type="button" class="btn-radio-play" id="btn-radio-play" title="تشغيل" aria-label="تشغيل">
                    <i class="fa-solid fa-play" id="radio-play-icon"></i>
                    <span id="radio-play-label" class="sr-only">تشغيل</span>
                </button>

                <div class="radio-volume-group">
                    <button type="button" class="btn-radio-mute" id="btn-radio-mute" title="كتم / تشغيل الصوت" aria-label="كتم / تشغيل الصوت">
                        <i class="fa-solid fa-volume-high" id="radio-volume-icon"></i>
                    </button>
                    <input type="range" id="radio-volume-slider" min="0" max="1" step="0.01" value="0.8" aria-label="مستوى الصوت" dir="ltr">
                    <output id="radio-volume-value" for="radio-volume-slider">80%</output>
                </div>
            </div>

            <div id="radio-offline-transport" hidden></div>
            <!-- شريط التبويبات (Tabs) -->
            <div class="radio-tabs-nav" role="tablist">
                <button type="button" class="radio-tab-btn active" id="tab-btn-stations" role="tab" aria-selected="true" data-tab="stations">البث المباشر</button>
                <button type="button" class="radio-tab-btn" id="tab-btn-downloads" role="tab" aria-selected="false" data-tab="downloads">تنزيلاتي</button>
                <button type="button" class="radio-tab-btn" id="tab-btn-timer" role="tab" aria-selected="false" data-tab="timer">مؤقت النوم</button>
            </div>

            <!-- تبويب المحطات -->
            <div class="radio-tab-content active" id="radio-tab-stations" role="tabpanel">
                <div class="radio-fav-filter-row">
                    <label class="radio-fav-filter-label" for="radio-fav-only-checkbox">
                        <span>المفضلة فقط</span>
                        <input type="checkbox" id="radio-fav-only-checkbox" class="radio-custom-checkbox">
                    </label>
                </div>
                <div class="radio-stations-list" id="radio-stations-list">
                    <!-- يتم بناؤها وتحديثها برمجياً -->
                </div>
                <!-- عنصر select مخفي للتوافق التام مع الفحوصات والبرمجيات الأخرى -->
                <select id="radio-station-select" class="radio-station-select" style="display:none;" aria-hidden="true"></select>
            </div>

            <div class="radio-tab-content" id="radio-tab-downloads" role="tabpanel" aria-labelledby="tab-btn-downloads" style="display:none;"></div>
            <!-- تبويب مؤقت النوم -->
            <div class="radio-tab-content" id="radio-tab-timer" role="tabpanel" style="display:none;">
                <div class="radio-timer-options" id="radio-timer-options">
                    <button type="button" class="radio-timer-chip active" data-minutes="0">إيقاف المؤقت (تشغيل مستمر)</button>
                    <button type="button" class="radio-timer-chip" data-minutes="15">15 دقيقة</button>
                    <button type="button" class="radio-timer-chip" data-minutes="30">30 دقيقة</button>
                    <button type="button" class="radio-timer-chip" data-minutes="45">45 دقيقة</button>
                    <button type="button" class="radio-timer-chip" data-minutes="60">60 دقيقة (ساعة)</button>
                </div>
                <div id="radio-timer-countdown" class="radio-timer-countdown" style="display:none;">
                    <i class="fa-solid fa-clock"></i> <span>سيتوقف البث بعد:</span> <strong id="radio-timer-rem-time">00:00</strong>
                </div>

                <!-- عناصر مخفية للحفاظ على التوافق التام مع الاختبارات (ui.test.cjs) -->
                <div style="display:none;" aria-hidden="true">
                    <details class="radio-sleep-details">
                        <summary>مؤقت النوم</summary>
                        <select id="radio-sleep-timer-select">
                            <option value="0">0</option>
                            <option value="15">15</option>
                            <option value="30">30</option>
                            <option value="45">45</option>
                            <option value="60">60</option>
                        </select>
                    </details>
                </div>
            </div>

            <audio id="live-radio-audio" preload="none"></audio>
        </div>
    </div>`;
 document.body.append(template.content);

 const STORAGE_KEY='zad_radio_fab_pos';
 const widget=document.getElementById('live-radio-widget');
 const fab=document.getElementById('radio-fab-btn');
 const panel=document.getElementById('radio-panel');
 if(!widget||!fab||!panel)return;

 const getViewport=()=>({
  vw:Math.max(window.innerWidth||0,document.documentElement?.clientWidth||0)||360,
  vh:Math.max(window.innerHeight||0,document.documentElement?.clientHeight||0)||640
 });

 const clampPosition=(left,top)=>{
  const {vw,vh}=getViewport();
  const rect=fab.getBoundingClientRect();
  const fabW=rect.width||fab.offsetWidth||48;
  const fabH=rect.height||fab.offsetHeight||48;
  const margin=8;
  const topMin=12;
  const safeBottom=parseFloat(getComputedStyle(widget).getPropertyValue('--radio-safe-bottom'))||0;
  const bottomSafe=vw<=900?84+safeBottom:12;
  const maxLeft=Math.max(margin,vw-fabW-margin);
  const maxTop=Math.max(topMin,vh-fabH-bottomSafe);
  return {
   x:Math.round(Math.min(Math.max(margin,left),maxLeft)),
   y:Math.round(Math.min(Math.max(topMin,top),maxTop)),
   vw,vh
  };
 };

 const positionPanel=()=>{
  if(!widget.classList.contains('is-positioned')||!panel.classList.contains('open'))return;
  const {vw,vh}=getViewport();
  const fabRect=fab.getBoundingClientRect();
  const pRect=panel.getBoundingClientRect();
  const panelW=pRect.width||Math.min(335,vw-24);
  const panelH=pRect.height||Math.min(460,vh-96);
  const pad=12;
  let pLeft=fabRect.left;
  if(pLeft+panelW>vw-pad)pLeft=fabRect.right-panelW;
  pLeft=Math.min(Math.max(pad,pLeft),Math.max(pad,vw-panelW-pad));
  let pTop=fabRect.top-panelH-12;
  if(pTop<pad)pTop=fabRect.bottom+12;
  pTop=Math.min(Math.max(pad,pTop),Math.max(pad,vh-panelH-pad));
  widget.style.setProperty('--radio-panel-left',Math.round(pLeft)+'px');
  widget.style.setProperty('--radio-panel-top',Math.round(pTop)+'px');
 };

 const applyPosition=(left,top,{persist=false}={})=>{
  const pos=clampPosition(left,top);
  widget.classList.add('is-positioned');
  widget.style.setProperty('--radio-left',pos.x+'px');
  widget.style.setProperty('--radio-top',pos.y+'px');
  if(persist){try{localStorage.setItem(STORAGE_KEY,JSON.stringify(pos));}catch{}}
  positionPanel();
  return pos;
 };

 const restorePosition=()=>{
  try{
   const raw=localStorage.getItem(STORAGE_KEY);
   if(!raw)return;
   const saved=JSON.parse(raw);
   if(!saved||typeof saved.x!=='number'||typeof saved.y!=='number')return;
   const {vw,vh}=getViewport();
   const x=saved.vw&&saved.vw!==vw?(saved.x/saved.vw)*vw:saved.x;
   const y=saved.vh&&saved.vh!==vh?(saved.y/saved.vh)*vh:saved.y;
   applyPosition(x,y,{persist:false});
  }catch{}
 };

 const resetPosition=()=>{
  widget.classList.remove('is-positioned','is-dragging');
  widget.style.removeProperty('--radio-left');
  widget.style.removeProperty('--radio-top');
  widget.style.removeProperty('--radio-panel-left');
  widget.style.removeProperty('--radio-panel-top');
  try{localStorage.removeItem(STORAGE_KEY);}catch{}
 };

 let activePointer=null,startX=0,startY=0,origLeft=0,origTop=0,dragging=false,lastPos=null,suppressClickUntil=0;

 const beginDrag=(clientX,clientY,pointerId)=>{
  const rect=fab.getBoundingClientRect();
  activePointer=pointerId;
  startX=clientX;
  startY=clientY;
  origLeft=rect.left;
  origTop=rect.top;
  dragging=false;
  lastPos=null;
 };

 const moveDrag=(clientX,clientY,event)=>{
  if(activePointer===null)return;
  const dx=clientX-startX;
  const dy=clientY-startY;
  if(!dragging&&Math.hypot(dx,dy)<8)return;
  if(!dragging){
   dragging=true;
   widget.classList.add('is-dragging');
   if(panel.classList.contains('open')){
    panel.classList.remove('open');
    fab.setAttribute('aria-expanded','false');
   }
  }
  if(event?.cancelable)event.preventDefault();
  lastPos=applyPosition(origLeft+dx,origTop+dy,{persist:false});
 };

 const endDrag=()=>{
  if(activePointer===null)return;
  activePointer=null;
  widget.classList.remove('is-dragging');
  if(dragging&&lastPos){
   applyPosition(lastPos.x,lastPos.y,{persist:true});
   suppressClickUntil=Date.now()+350;
  }
  dragging=false;
  lastPos=null;
 };

 fab.addEventListener('click',event=>{
  if(Date.now()<suppressClickUntil){
   event.stopImmediatePropagation();
   event.preventDefault();
  }
 },true);

 if(typeof window.PointerEvent==='function'){
  fab.addEventListener('pointerdown',event=>{
   if(event.button!==undefined&&event.button!==0)return;
   beginDrag(event.clientX,event.clientY,event.pointerId??1);
   try{fab.setPointerCapture?.(event.pointerId);}catch{}
  });
  window.addEventListener('pointermove',event=>{
   if(activePointer!==null&&(event.pointerId===undefined||event.pointerId===activePointer)){
    moveDrag(event.clientX,event.clientY,event);
   }
  },{passive:false});
  window.addEventListener('pointerup',event=>{
   if(activePointer!==null&&(event.pointerId===undefined||event.pointerId===activePointer))endDrag();
  });
  window.addEventListener('pointercancel',endDrag);
 } else {
  fab.addEventListener('touchstart',event=>{
   const touch=event.touches?.[0];
   if(touch)beginDrag(touch.clientX,touch.clientY,'touch');
  },{passive:true});
  window.addEventListener('touchmove',event=>{
   const touch=event.touches?.[0];
   if(activePointer==='touch'&&touch)moveDrag(touch.clientX,touch.clientY,event);
  },{passive:false});
  window.addEventListener('touchend',()=>{if(activePointer==='touch')endDrag();});
  window.addEventListener('touchcancel',()=>{if(activePointer==='touch')endDrag();});
  fab.addEventListener('mousedown',event=>{
   if(event.button===0)beginDrag(event.clientX,event.clientY,'mouse');
  });
  window.addEventListener('mousemove',event=>{if(activePointer==='mouse')moveDrag(event.clientX,event.clientY,event);});
  window.addEventListener('mouseup',()=>{if(activePointer==='mouse')endDrag();});
 }

 if(typeof MutationObserver==='function'){
  new MutationObserver(()=>positionPanel()).observe(panel,{attributes:true,attributeFilter:['class']});
 }
 window.addEventListener('resize',()=>{
  if(widget.classList.contains('is-positioned'))restorePosition();
  positionPanel();
 });

 restorePosition();
 window.ZadRadioWidgetDrag={applyPosition,resetPosition,positionPanel,STORAGE_KEY};
})();
