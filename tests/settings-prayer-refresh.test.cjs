const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {JSDOM}=require('jsdom');
const source=fs.readFileSync('assets/js/settings-review.js','utf8');

for(const platform of ['android','ios'])test(`${platform}: changing location refreshes prayer times without leaving settings and ignores older changes`,async()=>{
 const dom=new JSDOM('<main><div><p id="zad-notification-state"></p></div><select id="zad-city"></select><select id="zad-method"></select><select id="zad-school"></select></main>',{url:'https://local.test/settings.html',runScripts:'outside-only'});
 const w=dom.window,pending=[],requests=[];
 try{
  w.Capacitor={isNativePlatform:()=>true,getPlatform:()=>platform,Plugins:{
   AdhanNative:{checkAlarmPermissions:async()=>({notificationsGranted:true,exactAlarmsGranted:true,batteryOptimizationsIgnored:true}),getPrayerScheduleStatus:async()=>({count:0})},
   LocalNotifications:{checkPermissions:async()=>({display:'granted'}),getPending:async()=>({notifications:[]})}
  }};
  w.NativeAdhanService={cancelPrayerAlarms:()=>new Promise(resolve=>pending.push(resolve))};
  w.fetchPrayerTimes=async city=>requests.push(city);
  w.localStorage.setItem('selected_prayer_city','Cairo');
  w.eval(source);w.document.dispatchEvent(new w.Event('DOMContentLoaded'));
  w.localStorage.setItem('selected_prayer_city','Paris');
  w.document.getElementById('zad-city').dispatchEvent(new w.Event('change'));
  w.localStorage.setItem('selected_prayer_city','Riyadh');
  w.document.getElementById('zad-city').dispatchEvent(new w.Event('change'));
  assert.equal(w.zadPrayerVerified,false);
  pending[1]();await new Promise(resolve=>setTimeout(resolve,0));
  pending[0]();await new Promise(resolve=>setTimeout(resolve,0));
  assert.deepEqual(requests,['Riyadh']);
  assert.equal(w.location.pathname,'/settings.html');
 }finally{w.close();}
});

test('packaged knowledge retains paragraph breaks in every answer',()=>{
 const source=require('../assets/js/ask-zad-knowledge.js');
 const mobile=require('../www/assets/js/ask-zad-knowledge.js');
 assert.deepEqual(mobile.KNOWLEDGE_BASE,source.KNOWLEDGE_BASE);
});
