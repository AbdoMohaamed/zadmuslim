const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { JSDOM } = require('jsdom');
const source = fs.readFileSync('assets/js/extended-modules.js', 'utf8');
const helpers = source.slice(source.indexOf('function getHomePrayerTimings()'), source.indexOf('/* ==========================================================================', source.indexOf('function initSmartTimelyReminders()')));
const strip = fs.readFileSync('assets/js/home-prayer-display.js', 'utf8');
const timings = { Fajr: '05:00', Sunrise: '06:30', Dhuhr: '12:00', Asr: '15:00', Maghrib: '18:00', Isha: '20:00' };

test('home switches at adhan and iqama, skips Friday Dhuhr and respects cleared preferences', t=>{
    const {window:w}=new JSDOM(fs.readFileSync('index.html','utf8'),{url:'https://home.test',runScripts:'outside-only'});
    t.after(()=>w.close());
    let now=new Date(2026,11,24,11,59,59);
    w.Date=class extends Date { constructor(...args){super(...(args.length?args:[+now]));} static now(){return +now;} };
    const refresh=()=>{
        w.localStorage.setItem('zad_home_prayer_snapshot',JSON.stringify({
            date:now.toLocaleDateString('en-CA'),timings,
            signature:JSON.stringify([null,'','0',null,Intl.DateTimeFormat().resolvedOptions().timeZone,now.getTimezoneOffset()])
        }));
        w.updateHomePrayerCard();
        return ['.home-prayer-badge','#daily-next-prayer-name','#home-prayer-remaining'].map(s=>w.document.querySelector(s).textContent);
    };
    w.eval(fs.readFileSync('assets/js/iqama.js','utf8'));
    w.eval(strip);
    assert.equal(refresh()[0],'الصلاة القادمة');
    now.setHours(12,0,0);
    assert.deepEqual(refresh(),['الإقامة','صلاة الظهر','00:20:00']);
    now.setHours(12,19,59);
    assert.equal(refresh()[2],'00:00:01');
    now.setHours(12,20,0);
    assert.deepEqual(refresh().slice(0,2),['الصلاة القادمة','صلاة العصر']);
    now.setDate(25);now.setHours(12,2,0);
    assert.equal(refresh()[1],'صلاة العصر');
    assert.equal(w.ZadIqama.reminders('Dhuhr','الظهر',now,0,{at:true,before:true},w.ZadIqama.minutes(),new Date(+now-60000)).length,0);
    now.setHours(18,1,0);
    assert.equal(refresh()[2],'00:04:00');
    w.localStorage.setItem('zad_iqama_minutes_v1','{"Maghrib":120}');
    assert.deepEqual(refresh().slice(0,2),['الصلاة القادمة','صلاة العشاء']);
    w.localStorage.setItem('zad_iqama_minutes_v1','{}');
    assert.equal(refresh()[1],'صلاة العشاء');
});

test('home city waits for its catalogue and follows city and language changes', async () => {
 const dom=new JSDOM('<span id="home-prayer-city" hidden><span id="home-prayer-city-name"></span></span>',{url:'https://home.test',runScripts:'outside-only'});
 const w=dom.window,d=w.document;
 try {
  w.localStorage.setItem('zad_language','ar');
  w.localStorage.setItem('selected_prayer_city','Cairo');
  w.eval(strip);
  assert.equal(d.getElementById('home-prayer-city').hidden,true);
  for(const name of ['prayer-cities','i18n-dictionary','i18n'])w.eval(fs.readFileSync('assets/js/'+name+'.js','utf8'));
  d.dispatchEvent(new w.Event('DOMContentLoaded'));
  assert.equal(d.getElementById('home-prayer-city-name').textContent,'القاهرة (مصر)');
  w.ZadI18n.set('en');
  await new Promise(r=>setTimeout(r,0));
  assert.equal(d.getElementById('home-prayer-city-name').textContent,'Cairo (Egypt)');
  w.localStorage.setItem('selected_prayer_city','Riyadh');
  d.dispatchEvent(new w.Event('zad:prayer-updated'));
  assert.equal(d.getElementById('home-prayer-city-name').textContent,'Riyadh (Saudi Arabia)');
  w.ZadI18n.set('ar');
  await new Promise(r=>setTimeout(r,0));
  assert.equal(d.getElementById('home-prayer-city-name').textContent,'الرياض (السعودية)');
  w.localStorage.setItem('selected_prayer_city','gps');
  d.dispatchEvent(new w.Event('zad:prayer-updated'));
  assert.equal(d.getElementById('home-prayer-city-name').textContent,'موقعي');
 }finally{w.close();}
});
test('home renders the daily verse and matching cached prayers before Firebase', () => {
    const page = fs.readFileSync('index.html', 'utf8');
    const earlyMarkup = page.slice(0, page.indexOf('<script src="https://www.gstatic.com/firebasejs/'));
    const dom = new JSDOM(earlyMarkup, { url: 'https://home.test', runScripts: 'outside-only' });
    const w = dom.window;
    try {
        const now = new w.Date();
        const zone = w.Intl.DateTimeFormat().resolvedOptions().timeZone;
        const signature = JSON.stringify(['Riyadh', '', '0', null, zone, now.getTimezoneOffset()]);
        w.localStorage.setItem('selected_prayer_city', 'Riyadh');
        w.localStorage.setItem('zad_home_prayer_snapshot', JSON.stringify({
            date: now.toLocaleDateString('en-CA'), signature, timings
        }));
        for (const name of ['home-daily-verse', 'home-prayer-display']) {
            const tag = w.document.querySelector('script[src^="assets/js/' + name + '.js"]');
            assert.ok(tag);
            assert.ok(!tag.hasAttribute('defer') && !tag.hasAttribute('async'));
            w.eval(fs.readFileSync(tag.getAttribute('src').split('?')[0], 'utf8'));
        }
        assert.ok(w.document.getElementById('daily-verse-text').textContent.trim());
        assert.notEqual(w.document.getElementById('home-prayer-time').textContent, '--:--');
        w.localStorage.setItem('selected_prayer_city', 'Cairo');
        w.updateHomePrayerCard();
        assert.equal(w.document.getElementById('home-prayer-time').textContent, '--:--');
    } finally {
        w.close();
    }
});
test('every contextual reminder translates its title, explanation and action and restores Arabic',async()=>{
 const dom=setup(12,0,26),w=dom.window,d=w.document;
 try{
  w.localStorage.setItem('zad_language','ar');
  for(const name of ['i18n-dictionary','i18n'])w.eval(fs.readFileSync('assets/js/'+name+'.js','utf8'));
  d.body.insertAdjacentHTML('beforeend','<div id="smart-reminder-banner"><h3 class="smart-reminder-title"></h3><p class="smart-reminder-desc"></p><button class="btn-reminder-act"><span></span></button><button class="btn-dismiss-reminder"></button></div>');
  const slots=['friday_kahf','fasting','eve_fasting','night_qiyam_sahoor','morning_azkar','duha_prayer','noon_quran','evening_azkar','maghrib_isha_awabin','night_mulk'];
  for(const day of [26,29]){
   const NativeDate=w.Date;w.Date=class extends NativeDate{constructor(...args){super(...(args.length?args:[2026,9,day,12,0]));}};
   for(const slot of slots){
    w.ZadI18n.set('ar');w.getHomeReminderSlot=()=>slot;w.initSmartTimelyReminders();await new Promise(r=>setTimeout(r,0));
    const fields=[d.querySelector('.smart-reminder-title'),d.querySelector('.smart-reminder-desc'),d.querySelector('.btn-reminder-act span')];
    const originals=fields.map(el=>el.textContent);
    for(const language of ['en','ur']){
     w.ZadI18n.set(language);await new Promise(r=>setTimeout(r,0));
     fields.forEach((el,index)=>assert.notEqual(el.textContent,originals[index],`${slot}: ${language}: field ${index}`));
     if(language==='en')for(const el of [fields[0],fields[2]])assert.doesNotMatch(el.textContent,/[\u0600-\u06ff]/,slot);
     if(slot==='fasting')assert.ok(fields[1].textContent.includes('تُعرض الأعمال يوم الاثنين والخميس، فأحب أن يُعرض عملي وأنا صائم'));
    }
    w.ZadI18n.set('ar');await new Promise(r=>setTimeout(r,0));assert.deepEqual(fields.map(el=>el.textContent),originals);
   }
  }
 }finally{w.close();}
});
function setup(hour, minute = 0, day = 27) {
    const ids = ['daily-next-prayer-name', 'daily-next-prayer-time', 'home-prayer-remaining', 'home-prayer-time', 'home-prayer-progress-bar', 'next-prayer-name', 'next-prayer-timer'];
    const dom = new JSDOM(ids.map(id => '<div id="' + id + '"></div>').join(''), { url: 'https://home.test', runScripts: 'outside-only' });
    const w = dom.window, NativeDate = w.Date;
    w.Date = class extends NativeDate { constructor(...args) { super(...(args.length ? args : [2026, 9, day, hour, minute])); } };
    w.prayerTimings = timings;
    w.localStorage.setItem('zad_prayer_verified',JSON.stringify({date:new w.Date().toLocaleDateString('en-CA'),city:'Cairo',method:'',school:'0',offset:new w.Date().getTimezoneOffset(),zone:w.Intl.DateTimeFormat().resolvedOptions().timeZone}));
    w.eval(helpers + '\n' + strip);
    return dom;
}
test('all five prayer intervals including both sides of midnight have correct progress', () => {
    for (const [h,m,pct,name] of [[8,30,50,'الظهر'],[13,30,50,'العصر'],[16,30,50,'المغرب'],[19,0,50,'العشاء'],[21,0,100/9,'الفجر'],[0,30,50,'الفجر'],[5,0,0,'الظهر']]) {
        const d=setup(h,m), w=d.window;
        try { w.document.getElementById('next-prayer-name').textContent='existing countdown'; w.updateHomePrayerCard(); assert.ok(Math.abs(parseFloat(w.document.getElementById('home-prayer-progress-bar').style.width)-pct)<0.01); assert.ok(w.document.getElementById('daily-next-prayer-name').textContent.includes(name)); } finally { w.close(); }
    }
});
test('daily reminders retain priority on Friday and follow city times', () => {
    const d=setup(5,30,30),w=d.window;
    try {
        const slot=(h,m=0,t=timings)=>w.getHomeReminderSlot(new w.Date(2026,9,30,h,m),t);
        assert.equal(slot(5,30),'morning_azkar'); assert.equal(slot(10),'duha_prayer'); assert.equal(slot(12),'friday_kahf'); assert.equal(slot(15),'evening_azkar'); assert.equal(slot(3),'night_qiyam_sahoor'); assert.equal(slot(21),'night_mulk');
        assert.equal(slot(5,30,{...timings,Fajr:'07:00',Sunrise:'08:30'}),'night_qiyam_sahoor');
        assert.equal(slot(10,0,null),'noon_quran');
    } finally { w.close(); }
});
test('Friday Kahf returns after the evening adhkar window and fasting eve lasts past Isha', () => {
    const dom = setup(12), w = dom.window;
    try {
        const slot = (day, hour, minute = 0) => w.getHomeReminderSlot(new w.Date(2026, 9, day, hour, minute), timings);
        assert.equal(slot(30, 15, 29), 'evening_azkar');
        assert.equal(slot(30, 15, 30), 'friday_kahf');
        assert.equal(slot(30, 17, 59), 'friday_kahf');
        assert.equal(slot(30, 18), 'maghrib_isha_awabin');
        for (const day of [25, 28]) {
            assert.equal(slot(day, 18), 'eve_fasting');
            assert.equal(slot(day, 20), 'eve_fasting');
            assert.equal(slot(day, 23, 59), 'eve_fasting');
            assert.equal(slot(day + 1, 0), 'night_mulk');
        }
    } finally { w.close(); }
});

test('dismissed reminder still installs refresh and next slot can appear', () => {
    const d=setup(5,30),w=d.window;
    try { w.document.body.insertAdjacentHTML('beforeend','<div id="smart-reminder-banner"></div>'); let intervals=0; w.setInterval=()=>{intervals++;}; w.sessionStorage.setItem('reminder_dismissed_morning_azkar_2026-10-27','1'); w.initSmartTimelyReminders(); assert.equal(intervals,1); assert.equal(w.document.getElementById('smart-reminder-banner').style.display,'none'); w.prayerTimings=null; w.initSmartTimelyReminders(); assert.equal(w.document.getElementById('smart-reminder-banner').style.display,'flex'); assert.equal(intervals,1); } finally {w.close();}
});

test('automatic updates respect home customization and re-enabling respects a dismissed reminder', async () => {
    const dom = setup(5, 30), w = dom.window;
    try {
        w.document.body.insertAdjacentHTML('beforeend', '<div id="smart-reminder-banner"><button class="btn-dismiss-reminder"></button></div>');
        const banner = w.document.getElementById('smart-reminder-banner');
        let refresh;
        w.setInterval = callback => { refresh = callback; };
        w.eval(fs.readFileSync('assets/js/user-tools.js', 'utf8'));
        w.initSmartTimelyReminders();
        assert.equal(banner.style.display, 'flex');

        w.ZadHomeSections.setHomeSectionVisible('smart_reminder', false);
        refresh();
        w.document.dispatchEvent(new w.Event('zad:prayer-updated'));
        await new Promise(resolve => w.setTimeout(resolve, 0));
        assert.equal(banner.style.display, 'none');

        w.ZadHomeSections.setHomeSectionVisible('smart_reminder', true);
        assert.equal(banner.style.display, 'flex');
        banner.querySelector('button').click();
        w.ZadHomeSections.setHomeSectionVisible('smart_reminder', false);
        w.ZadHomeSections.setHomeSectionVisible('smart_reminder', true);
        assert.equal(banner.style.display, 'none');
    } finally { w.close(); }
});

test('home ignores in-memory times from a previous day, city or calculation setting', () => {
    const dom = setup(5, 30), w = dom.window;
    try {
        const key = 'zad_prayer_verified';
        const verified = JSON.parse(w.localStorage.getItem(key));
        assert.equal(w.getHomeReminderSlot(new w.Date(), w.readHomePrayerTimings()), 'morning_azkar');

        for (const mismatch of [{ date: '2000-01-01' }, { city: 'Riyadh' }, { method: '4' }, { school: '1' }]) {
            w.localStorage.setItem(key, JSON.stringify({ ...verified, ...mismatch }));
            assert.equal(w.readHomePrayerTimings(), null);
            assert.equal(w.getHomeReminderSlot(new w.Date(), w.readHomePrayerTimings()), 'noon_quran');
        }
    } finally { w.close(); }
});

test('home card renders saved same-day city timings before the rest of the app loads', () => {
    const d=setup(8,30),w=d.window;
    try {
        w.prayerTimings=null;
        w.localStorage.setItem('selected_prayer_city','Cairo');
        const signature=JSON.stringify(['Cairo','','0',null,w.Intl.DateTimeFormat().resolvedOptions().timeZone,new w.Date().getTimezoneOffset()]);
        const snapshot={date:new w.Date().toLocaleDateString('en-CA'),signature,timings};
        w.localStorage.setItem('zad_home_prayer_snapshot',JSON.stringify(snapshot));
        w.eval(strip);
        assert.notEqual(w.document.getElementById('home-prayer-time').textContent,'--:--');
        w.localStorage.setItem('selected_prayer_city','Riyadh');
        assert.equal(w.readHomePrayerTimings(),null);
        w.localStorage.setItem('selected_prayer_city','Cairo');
        w.localStorage.setItem('zad_home_prayer_snapshot',JSON.stringify({...snapshot,date:'2000-01-01'}));
        assert.equal(w.readHomePrayerTimings(),null);
        w.updateHomePrayerCard();
        assert.match(w.document.getElementById('home-prayer-remaining').textContent,/جارٍ تحديث/);
    } finally {w.close();}
});
test('home visual follows prayer times while the tagline changes only with language', () => {
    const dom = new JSDOM(fs.readFileSync('index.html', 'utf8'), { url:'https://home.test', runScripts:'outside-only' });
    const w = dom.window;
    try {
        w.localStorage.setItem('zad_language', 'ar');
        const clock = new Date(2026, 11, 24, 4, 59);
        w.Date = class extends Date {
            constructor(...args) { super(...(args.length ? args : [clock.getTime()])); }
        };
        const zone = w.Intl.DateTimeFormat().resolvedOptions().timeZone;
        w.localStorage.setItem('zad_home_prayer_snapshot', JSON.stringify({
            signature: JSON.stringify([null, '', '0', null, zone, clock.getTimezoneOffset()]),
            date: clock.toLocaleDateString('en-CA'), timings
        }));
        for (const file of ['i18n-dictionary', 'i18n']) w.eval(fs.readFileSync('assets/js/' + file + '.js', 'utf8'));
        w.eval(strip);
        const visual = w.document.querySelector('.home-hero-visual');
        const tagline = w.document.querySelector('.home-hero-brand .brand-tagline');
        for (const [hour, minute, phase] of [[4,59,'night'],[5,0,'dawn'],[6,30,'day'],[15,0,'sunset'],[20,0,'night']]) {
            clock.setHours(hour, minute);
            w.updateHomePrayerCard();
            assert.equal(visual.dataset.phase, phase);
            assert.equal(tagline.textContent, 'نُورٌ لِقَلْبِكَ وَضِيَاءٌ لِيَوْمِك');
        }
        clock.setDate(25);
        clock.setHours(10);
        w.updateHomePrayerCard();
        assert.equal(visual.dataset.phase, 'day');
        assert.equal(tagline.textContent, 'نُورٌ لِقَلْبِكَ وَضِيَاءٌ لِيَوْمِك');
        w.ZadI18n.set('en');
        assert.equal(tagline.textContent, 'Light for your heart and your day');
        w.ZadI18n.set('ur');
        assert.equal(tagline.textContent, 'آپ کے دل اور دن کے لیے روشنی');
    } finally { w.close(); }
});
