(function () {
'use strict';
function init() {
 const $=id=>document.getElementById(id);
 const service=()=>window.NativeAdhanService;
 const platform=window.Capacitor?.getPlatform?.();
 const native=window.Capacitor?.isNativePlatform?.();
 if(native)document.body.classList.add('is-native-app');
 document.querySelectorAll('.settings-section-card').forEach(section=>{
  const title=section.querySelector(':scope > .settings-section-title'); if(!title)return;
  const details=document.createElement('details');details.open=['notifications-section','settings-language-section'].includes(section.id);
  const summary=document.createElement('summary');summary.append(title);details.append(summary);
  while(section.firstChild)details.append(section.firstChild);
  section.append(details);
  summary.querySelectorAll('button').forEach(button=>button.addEventListener('click',event=>event.stopPropagation()));
 });
 function revealHash() { const section=$(location.hash.slice(1)); if(section){const details=section.querySelector('details')||section.closest('details');if(details)details.open=true;} }
 window.addEventListener('hashchange',revealHash);revealHash();
 document.querySelectorAll('.settings-nav-chip, #hero-city-link').forEach(link=>link.addEventListener('click',()=>{
  if(link.classList.contains('settings-nav-chip')){
   document.querySelectorAll('.settings-nav-chip.active').forEach(c=>c.classList.remove('active'));
   link.classList.add('active');
  }
  const section=$(link.hash.slice(1));const details=section?.querySelector('details');if(details)details.open=true;
 }));
 if(platform==='android')document.querySelectorAll('[data-tip-os="ios"]').forEach(el=>el.hidden=true);
 if(platform==='ios')document.querySelectorAll('[data-tip-os="android"]').forEach(el=>el.hidden=true);
 const state=$('zad-notification-state');if(!state)return;
 const panel=document.createElement('div');panel.className='settings-delivery-status';panel.setAttribute('aria-live','polite');
 const text=document.createElement('p');const actions=document.createElement('div');actions.className='settings-status-actions';panel.append(text,actions);state.parentElement.after(panel);
 if(native){
  state.hidden=true;
  if(state.parentElement?.classList.contains('settings-notif-state-box'))state.parentElement.hidden=true;
  const webTestBtn=$('zad-test-notification');if(webTestBtn)webTestBtn.hidden=true;
 }
 const message=document.createElement('p');message.setAttribute('role','status');panel.append(message);
 function button(label,fn){const b=document.createElement('button');b.type='button';b.className='btn outline';b.textContent=label;b.onclick=async()=>{b.disabled=true;try{const r=await fn();if(r?.message)message.textContent=r.message;}catch{message.textContent='تعذّر تنفيذ الطلب. حاول مرة أخرى.';}finally{b.disabled=false;await refresh();}};actions.append(b);return b;}
 let notificationButton,exactButton,batteryButton,fullScreenButton;
 if(platform==='android') {
  notificationButton=button('فتح أذونات الإشعارات',()=>service().openNotificationSettings());
  exactButton=button('السماح بالمواعيد الدقيقة',()=>service().requestExactAlarmPermission());
  batteryButton=button('إعدادات تشغيل الخلفية',()=>service().openBatterySettings());
  fullScreenButton=button('إذن شاشة الأذان الكاملة',()=>service().requestFullScreenIntentPermission());
 }
 if(native)button('اختبار الأذان بعد دقيقة',()=>service().scheduleBackgroundDiagnosticTest('adhan',60));
 const help=document.createElement('p');help.className='settings-test-help';help.textContent=native?'لاختبار الأذان، اضغط «اختبار الأذان بعد دقيقة» واقفل الشاشة.':'اختبار الخلفية متاح داخل تطبيق الهاتف.';panel.append(help);
 const tr=value=>value.replace(value.trim(),()=>window.ZadI18n?.t(value.trim())||value.trim());
 async function refresh(){
  try {
   if(platform==='android') {
    const plugin=window.Capacitor.Plugins.AdhanNative;
    const [permissions,schedule]=await Promise.all([plugin.checkAlarmPermissions(),plugin.getPrayerScheduleStatus()]);
    const fmt=value=>new Date(value).toLocaleString(window.ZadI18n?.locale() || 'ar-EG');
    text.textContent=tr('الإشعارات: ')+(permissions.notificationsGranted?tr('مسموح بها'):tr('غير مسموح بها'))+tr(' — المواعيد الدقيقة: ')+(permissions.exactAlarmsGranted?tr('مسموح بها'):tr('تحتاج إذنًا'))+(permissions.fullScreenIntentGranted===false?tr(' — شاشة الأذان: تحتاج إذنًا لفتح الشاشة عند القفل'):'')+'. '+(schedule.count ? tr('تنبيه الصلاة القادم: ')+fmt(schedule.next)+tr('. المواعيد محفوظة حتى ')+fmt(schedule.until)+(schedule.automaticRenewal?tr('. يتم تجديدها تلقائيًا دون إنترنت حسب الموقع المحفوظ.'):tr('. افتح التطبيق قبلها لتجديدها.')) : tr('لا توجد تنبيهات صلاة قادمة محفوظة. راجع تفعيل الأذان ومواقيت مدينتك.'));
    notificationButton.hidden=permissions.notificationsGranted===true;exactButton.hidden=permissions.exactAlarmsGranted===true;batteryButton.hidden=permissions.batteryOptimizationsIgnored===true;
    const reqPermBtn=$('btn-request-notification-perm');if(reqPermBtn)reqPermBtn.hidden=permissions.notificationsGranted===true;
    if(fullScreenButton)fullScreenButton.hidden=permissions.fullScreenIntentGranted!==false;
    if(!permissions.batteryOptimizationsIgnored)text.textContent+=tr(' راجع قيود البطارية إذا تأخر التنبيه.');
    const healthy = permissions.notificationsGranted === true && permissions.exactAlarmsGranted === true && schedule.count > 0;
    panel.classList.toggle('is-ok', healthy);
    panel.classList.toggle('is-warning', !healthy);
   } else if(native) {
    const plugin=window.Capacitor.Plugins.LocalNotifications;
    const [permission,pending]=await Promise.all([plugin.checkPermissions(),plugin.getPending()]);
    const times=(pending.notifications||[]).filter(n=>n.id>0&&n.id<70000).map(n=>new Date(n.schedule?.at).getTime()).filter(t=>t>Date.now()).sort((a,b)=>a-b);
    text.textContent=tr('إذن الإشعارات: ')+(permission.display==='granted'?tr('مسموح'):tr('غير مفعّل'))+'. '+(times.length?tr('تنبيه الصلاة القادم: ')+new Date(times[0]).toLocaleString(window.ZadI18n?.locale() || 'ar-EG')+tr('. الجدولة حتى ')+new Date(times.at(-1)).toLocaleString(window.ZadI18n?.locale() || 'ar-EG')+tr('. افتح التطبيق لتجديدها؛ يصلك تذكير قبل انتهاء الجدولة.'):tr('لا توجد تنبيهات صلاة قادمة يمكن تأكيدها.'));
    const healthy = permission.display === 'granted' && times.length > 0;
    const reqPermBtn=$('btn-request-notification-perm');if(reqPermBtn)reqPermBtn.hidden=permission.display==='granted';
    panel.classList.toggle('is-ok', healthy);
    panel.classList.toggle('is-warning', !healthy);
   } else {
    text.textContent=tr('المتصفح لا يضمن تشغيل الأذان عند إغلاقه.');
    panel.classList.remove('is-ok');
    panel.classList.add('is-warning');
   }
  }catch{text.textContent=tr('تعذّر التحقق من الجدولة. حدّث التطبيق أو أعد المحاولة؛ حفظ الاختيارات لا يؤكد وصول التنبيه.');}
 }
 window.addEventListener('zad:language-change',refresh);
 $('zad-refresh-notifications')?.addEventListener('click',refresh);
 document.addEventListener('zad:notification-saved',refresh);
 document.addEventListener('zad:prayer-schedule-updated',refresh);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh();});
 let prayerEngineLoading;
 function ensurePrayerEngine() {
  if(typeof window.fetchPrayerTimes==='function')return Promise.resolve();
  if(prayerEngineLoading)return prayerEngineLoading;
  prayerEngineLoading=new Promise((resolve,reject)=>{
   const script=document.createElement('script');
   script.src='assets/js/app.js?v=57';
   script.onload=()=>{if(typeof window.fetchPrayerTimes==='function')resolve();else reject(new Error('Prayer engine unavailable'));};
   script.onerror=()=>{script.remove();prayerEngineLoading=null;reject(new Error('Prayer engine failed to load'));};
   document.head.append(script);
  });
  return prayerEngineLoading;
 }
 let locationRevision=0;
 for(const id of ['zad-city','zad-method','zad-school']) $(id)?.addEventListener('change',async()=>{
  if(!native)return;
  const revision=++locationRevision;
  window.zadPrayerVerified=false;
  localStorage.removeItem('zad_prayer_verified');
  message.textContent=window.ZadI18n?.t('جاري تحديث التنبيهات…') || 'جاري تحديث التنبيهات…';
  try {
   await service()?.cancelPrayerAlarms();
   await ensurePrayerEngine();
   if(revision!==locationRevision)return;
   await window.fetchPrayerTimes(localStorage.getItem('selected_prayer_city') || 'Cairo');
   message.textContent='';
  } catch {
   if(revision===locationRevision)message.textContent=window.ZadI18n?.t('تعذّر تنفيذ الطلب. حاول مرة أخرى.') || 'تعذّر تنفيذ الطلب. حاول مرة أخرى.';
  } finally {if(revision===locationRevision)await refresh();}
 });
 const volume=$('slider-adhan-volume');
 const hint=document.createElement('p');hint.className='settings-test-help';
 if(platform==='ios') {hint.textContent='يتبع مستوى صوت الإشعارات في الهاتف.';}
 else if(platform==='android') {hint.textContent='يتبع مستوى صوت المنبّه في الهاتف.';}
 else hint.textContent='مستوى الصوت للمعاينة داخل المتصفح.';
 volume?.parentElement.after(hint);
 refresh();
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
