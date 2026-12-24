const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const {JSDOM} = require('jsdom');
const read = file => fs.readFileSync(file,'utf8');
const flush = () => new Promise(resolve=>setImmediate(resolve));
const times = {Fajr:'05:00',Sunrise:'06:15',Dhuhr:'12:35',Asr:'15:10',Maghrib:'17:25',Isha:'19:00'};

async function setup(t) {
    const dom = new JSDOM(read('services.html'),{url:'https://zad.test/services.html',runScripts:'outside-only',pretendToBeVisual:true});
    t.after(()=>dom.window.close());
    const w=dom.window, d=w.document, $=id=>d.getElementById(id);
    const today=new Date(2028,1,29,12);
    w.zadPrayerVerified=true;
    w.prayerTimings={...times};
    w.zadPrayerCalendarDate=()=>today;
    w.zadPrayerApiSource='https://zad.test/calendar?city=Cairo';
    w.zadPrayerCalendarUrl=(src,date)=>src+'&month='+(date.getMonth()+1);
    w.zadPrayerContext='cairo';
    w.localStorage.setItem('zad_prayer_verified',JSON.stringify({calendarDate:today.toDateString()}));
    w.localStorage.setItem('zad_local_prayer_calculation',JSON.stringify({
        context:'cairo',latitude:30.0444,longitude:31.2357,timeZone:'Africa/Cairo',methodId:5,params:{Fajr:19.5,Isha:17.5}
    }));
    Object.defineProperty(w.navigator,'onLine',{value:false,configurable:true});
    w.adhan=require('../assets/js/adhan-4.4.3/adhan.umd.min.js');
    w.eval(read('assets/js/offline-prayers.js'));
    w.scrollTo=()=>{};
    w.renderPrayerClock=(el,time)=>{el.textContent=time;};
    $('prayer-times').classList.add('active-service-view');
    $('pt-sheet').showModal=function(){this.open=true;};
    $('pt-sheet').close=function(){this.open=false;this.dispatchEvent(new w.Event('close'));};
    w.eval(read('assets/js/iqama.js'));
    w.eval(read('assets/js/prayer-view.js'));
    await flush();
    return {w,d,$};
}

test('offline month handles leap day, navigation, date selection and preserves the live schedule',async t=>{
    const {w,d,$}=await setup(t);
    $('pt-month').click(); await flush();
    assert.equal(d.querySelectorAll('.pt-table tbody tr').length,29);
    assert.match(d.querySelector('[aria-current=date]').textContent,/05:00/);
    d.querySelector('.pt-month-nav button:last-child').click(); await flush();
    assert.equal(d.querySelectorAll('.pt-table tbody tr').length,31);
    d.querySelector('.pt-table button').click(); await flush();
    assert.equal($('pt-other').hidden,false);
    assert.equal(d.querySelectorAll('#pt-other-grid .prayer-time').length,6);
    assert.equal(d.querySelector('[data-day="1"]').getAttribute('aria-pressed'),'true');
    d.querySelector('[data-day="-1"]').click(); await flush();
    assert.equal(d.querySelectorAll('#pt-other-grid .prayer-time').length,6);
    d.querySelector('[data-day="0"]').click();
    assert.equal($('pt-other').hidden,true);
    assert.deepEqual(w.prayerTimings,times);
    assert.equal(d.querySelectorAll('#time-fajr').length,1);
});

test('a different city or disabled local calculation cannot reuse old times',async t=>{
    const {w,d,$}=await setup(t);
    w.zadPrayerContext='elsewhere';
    d.querySelector('[data-day="-1"]').click(); await flush();
    assert.equal($('pt-other-grid').children.length,0);
    w.zadPrayerContext='cairo';
    w.localStorage.setItem('zad_local_disabled_context','cairo');
    d.querySelector('[data-day="1"]').click(); await flush();
    assert.equal($('pt-other-grid').children.length,0);
    assert.ok($('pt-day-status').textContent);
});

test('iqama defaults can be overridden and individual prayers disabled',async t=>{
    const {w,d,$}=await setup(t);
    const now = new Date(2028,1,29,15,12);
    w.Date = class extends Date { constructor(...args){super(...(args.length ? args : [now]));} static now(){return +now;} };
    w.zadPrayerInstants={Asr:new Date(+now-120000).toISOString()};
    $('pt-iqama').click();
    assert.equal(d.querySelectorAll('.pt-iqama-form input').length,5);
    assert.deepEqual([...d.querySelectorAll('.pt-iqama-form input')].map(el=>el.value),['25','20','20','5','20']);
    d.querySelector('[name="Maghrib"]').value='';
    d.querySelector('[name="Asr"]').value='12';
    d.querySelector('.pt-iqama-form').dispatchEvent(new w.Event('submit',{cancelable:true}));
    assert.equal($('pt-iqama-count').hidden,false);
    assert.match($('pt-iqama-count').textContent,/العصر.*00:(10:00|09:59)/);
    assert.deepEqual(JSON.parse(w.localStorage.getItem('zad_iqama_minutes_v1')),{Fajr:25,Dhuhr:20,Asr:12,Isha:20});
    assert.equal(w.localStorage.getItem('zad_prayer_overrides'),null);
});

test('today image uses verified times while browsing another day and requires explicit sharing',async t=>{
    const {w,d,$}=await setup(t);
    const lines=[],shares=[];
    w.HTMLCanvasElement.prototype.getContext=()=>({
        createLinearGradient:()=>({addColorStop(){}}),fillRect(){},fillText(text){lines.push([text,this.direction]);}
    });
    w.HTMLCanvasElement.prototype.toBlob=fn=>fn(new w.Blob(['image']));
    w.HTMLCanvasElement.prototype.toDataURL=()=>'data:image/png;base64,cG5n';
    w.Capacitor={isPluginAvailable:()=>true,Plugins:{ImageShare:{share:opts=>shares.push(opts)}}};
    d.querySelector('[data-day="1"]').click(); await flush();
    $('pt-share').click(); await flush();
    assert.deepEqual(lines.filter(([text])=>/ [صم]$/.test(text)),[
        ['5:00 ص','rtl'],['6:15 ص','rtl'],['12:35 م','rtl'],
        ['3:10 م','rtl'],['5:25 م','rtl'],['7:00 م','rtl']
    ]);
    assert.equal(shares.length,0);
    d.querySelector('.pt-image-actions button').click();
    assert.equal(shares[0].base64,'cG5n');
    $('pt-close').click();
    w.zadPrayerVerified=false;
    $('pt-share').click(); await flush();
    assert.equal(d.querySelector('.pt-preview'),null);
});
