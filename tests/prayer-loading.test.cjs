const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const app = fs.readFileSync('assets/js/app.js', 'utf8');
const source = 'let prayerTimerInterval=null;let prayerTimings=null;' + app.slice(app.indexOf('let prayerRequestVersion = 0;'), app.indexOf('function useFallbackTimings()'));
const local = { Fajr:'04:40', Dhuhr:'11:40', Asr:'14:45', Maghrib:'17:10', Isha:'18:30' };
const updated = { ...local, Fajr:'04:41' };
const flush = () => new Promise(resolve => setImmediate(resolve));
function calendar(timings) {
 const now = new Date();
 const date = [now.getDate(), now.getMonth() + 1, now.getFullYear()].map(n => String(n).padStart(2, '0')).join('-');
 const data = [];
 data[now.getDate() - 1] = { date:{gregorian:{date}}, timings };
 return { code:200, data };
}
function setup(nativeResult = { timings:local, renewed:false }, clock = Date) {
 const data = new Map([['selected_prayer_city','Cairo']]);
 const renders=[], requests=[], timers=new Map(); let serial=0, fallback=0;
 const c = {
  AbortController, Date:clock, Intl, Event, JSON, Number, URL, encodeURIComponent,
  setTimeout(fn,ms){assert.equal(ms,8000);timers.set(++serial,fn);return serial;},
  clearTimeout(id){timers.delete(id);}, clearInterval(){},
  window:{Capacitor:{getPlatform:()=> 'android',Plugins:{AdhanNative:{getLocalPrayerTimings:async()=>nativeResult}}}},
  localStorage:{getItem:k=>data.get(k)||null,setItem:(k,v)=>data.set(k,v)},
  navigator:{},document:{dispatchEvent(){}},
  CITY_CONFIGS:{Cairo:{city:'Cairo',country:'Egypt',method:5},Riyadh:{city:'Riyadh',country:'Saudi Arabia',method:4}},
  renderPrayerTimesUI:t=>renders.push(t),startPrayerCountdown(){},initFastingTracker(){},useFallbackTimings(){fallback++;},
  fetch(url,{signal}){return new Promise((resolve,reject)=>{requests.push({url,signal,resolve,reject});signal.addEventListener('abort',()=>reject(Error('aborted')),{once:true});});}
 };
 vm.runInNewContext(source,c);
 return {c,data,renders,requests,timers,get fallback(){return fallback;}};
}
test('a downloaded calendar supplies the next date without internet or a daily cache', async () => {
 let now = new Date(2026, 10, 10, 12);
 class Clock extends Date {
  constructor(...args) { super(...(args.length ? args : [now.getTime()])); }
 }
 const h = setup({}, Clock);
 await h.c.fetchPrayerTimes('Cairo');
 const rows = [];
 rows[9] = {date:{gregorian:{date:'10-11-2026'}},timings:local};
 rows[10] = {date:{gregorian:{date:'11-11-2026'}},timings:updated};
 h.requests[0].resolve({ok:true,json:async()=>({code:200,data:rows})});
 await flush();
 now = new Date(2026, 10, 11, 12);
 h.c.navigator.onLine = false;
 await h.c.fetchPrayerTimes('Cairo');
 assert.equal(h.requests.length, 1);
 assert.equal(h.renders.at(-1).Fajr, updated.Fajr);
});
test('uses the upstream calendar if the app server route is unavailable', async () => {
 const h = setup({});
 await h.c.fetchPrayerTimes('Cairo');
 h.requests[0].resolve({ok:false, status:404});
 await flush();
 const fallback = new URL(h.requests[1].url);
 assert.equal(fallback.hostname, 'api.aladhan.com');
 assert.match(fallback.pathname, /^\/v1\/calendarByCity\/\d{4}\/\d{1,2}$/);
 assert.equal(fallback.searchParams.get('city'), 'Cairo');
 assert.equal(fallback.searchParams.get('method'), '5');
 assert.equal(fallback.searchParams.get('iso8601'), 'true');
 h.requests[1].resolve({ok:true, json:async()=>calendar(updated)});
 await flush();
 assert.equal(h.renders.at(-1).Fajr, updated.Fajr);
});
test('manual city uses its own calendar date and keeps the absolute prayer timestamp', async () => {
 const now = new Date('2026-12-01T01:00:00Z');
 class Clock extends Date {
  constructor(...args) { super(...(args.length ? args : [now.getTime()])); }
 }
 const h = setup({}, Clock);
 const city = 'New York';
 h.data.set('selected_prayer_city', city);
 h.c.CITY_CONFIGS[city] = {city, country:'United States', method:2, timeZone:'America/New_York'};
 await h.c.fetchPrayerTimes(city);
 const url = new URL(h.requests[0].url);
 assert.equal(url.searchParams.get('timezonestring'), 'America/New_York');
 assert.equal(url.searchParams.get('month'), '11');
 const data = [];
 const timings = Object.fromEntries(Object.keys(local).map(key => [key, '2026-11-30T18:30:00-05:00']));
 data[29] = {date:{gregorian:{date:'30-11-2026'}}, timings};
 h.requests[0].resolve({ok:true,json:async()=>({code:200,data})});
 await flush();
 assert.equal(h.renders.at(-1).Isha, '18:30');
 assert.equal(h.c.window.zadPrayerInstants.Isha, '2026-11-30T18:30:00-05:00');
 assert.equal(h.c.prayerMoment(now, '18:30', h.c.window.zadPrayerInstants.Isha).toISOString(), '2026-11-30T23:30:00.000Z');
});
test('today local timings display before network, even with alarms disabled, then refresh',async()=>{
 const h=setup();await h.c.fetchPrayerTimes('Cairo');
 assert.equal(h.renders[0],local);assert.equal(h.requests.length,1);assert.equal(h.c.window.zadPrayerVerified,true);
 h.requests[0].resolve({ok:true,json:async()=>calendar(updated)});await flush();
 assert.deepEqual({...h.renders.at(-1)},updated);assert.equal(h.timers.size,0);assert.equal(h.fallback,0);
});
test('offline first launch schedules from the same city instants shown on screen', async () => {
 const now = new Date('2026-12-01T02:00:00Z');
 class Clock extends Date {
  constructor(...args) { super(...(args.length ? args : [now.getTime()])); }
 }
 const makeInstants = day => Object.fromEntries(Object.entries(local).map(([key, time]) =>
  [key, `2026-12-${day}T${time}:00+03:00`]));
 const instants = makeInstants('01');
 const future = [makeInstants('02')];
 const h = setup({timings:local, instants, future}, Clock);
 h.c.CITY_CONFIGS.Riyadh.timeZone = 'Asia/Riyadh';
 h.data.set('selected_prayer_city', 'Riyadh');
 h.c.navigator.onLine = false;
 let scheduled;
 h.c.window.NativeAdhanService = {schedulePrayers(timings) {scheduled = timings;}};
 await h.c.fetchPrayerTimes('Riyadh');
 assert.equal(h.requests.length, 0);
 assert.equal(h.renders.at(-1), scheduled);
 assert.equal(h.c.window.zadPrayerInstants, instants);
 assert.equal(h.c.window.zadTomorrowPrayer, future[0]);
});
test('GPS resolves its zone from the calendar before choosing the city day', async () => {
 const now = new Date('2026-12-01T01:00:00Z');
 class Clock extends Date {
  constructor(...args) { super(...(args.length ? args : [now.getTime()])); }
 }
 const h = setup({}, Clock);
 h.c.window.ZadLocation = {saved:()=>({lat:40.7,lng:-74})};
 h.data.set('selected_prayer_city', 'gps');
 h.data.set('gps_prayer_coords', JSON.stringify(h.c.window.ZadLocation.saved()));
 await h.c.fetchPrayerTimes('gps');
 assert.equal(new URL(h.requests[0].url).searchParams.has('timezonestring'), false);
 const meta = {timezone:'America/New_York'};
 h.requests[0].resolve({ok:true,json:async()=>({code:200,data:[{meta}]})});
 await flush();
 assert.equal(new URL(h.requests[1].url).searchParams.get('month'), '11');
 const data = [{meta}];
 data[29] = {meta,date:{gregorian:{date:'30-11-2026'}},timings:local};
 h.requests[1].resolve({ok:true,json:async()=>({code:200,data})});
 await flush();
 assert.equal(h.c.window.zadPrayerCalendarZone, 'America/New_York');
 assert.equal(h.renders.at(-1).Fajr, local.Fajr);
});
test('slow network times out while valid local timings remain visible',async()=>{
 const h=setup();await h.c.fetchPrayerTimes('Cairo');
 [...h.timers.values()][0]();await flush();
 assert.equal(h.requests[0].signal.aborted,true);assert.equal(h.renders.length,1);assert.equal(h.fallback,0);assert.equal(h.timers.size,0);
});
test('missing or invalid context-matched local times do not display old values on failure',async()=>{
 for(const native of [{},{renewed:true,timings:{...local,Fajr:'invalid'}}]){
  const h=setup(native);await h.c.fetchPrayerTimes('Cairo');assert.equal(h.renders.length,0);
  [...h.timers.values()][0]();await flush();assert.equal(h.fallback,1);assert.equal(h.timers.size,0);
 }
});
test('changing city cancels prior request and never displays its late response',async()=>{
 const h=setup({});await h.c.fetchPrayerTimes('Cairo');
 // The response headers arrive before cancellation, but its body is delayed.
 let finish;h.requests[0].resolve({ok:true,json:()=>new Promise(r=>{finish=r;})});await flush();
 h.data.set('selected_prayer_city','Riyadh');await h.c.fetchPrayerTimes('Riyadh');
 assert.equal(h.requests[0].signal.aborted,true);
 finish(calendar(local));await flush();assert.equal(h.renders.length,0);
 h.requests[1].resolve({ok:true,json:async()=>calendar(updated)});await flush();
 assert.deepEqual(h.renders.map(timings=>({...timings})),[updated]);assert.equal(h.fallback,0);assert.equal(h.timers.size,0);
});
test('server zadPolicy can disable local renewal and bump configVersion without app update', async () => {
 const h = setup({});
 h.data.set('zad_local_prayer_calculation', '{"stale":true}');
 h.c.localStorage.removeItem = k => h.data.delete(k);
 await h.c.fetchPrayerTimes('Cairo');
 const payload = calendar(updated);
 const todayRow = payload.data.find(Boolean);
 todayRow.meta = { latitude: 30.0444, longitude: 31.2357, method: { id: 5, params: { Fajr: 19.5, Isha: 17.5 } } };
 payload.zadPolicy = { allowLocalRenewal: false, configVersion: '2026-ramadan-1' };
 h.requests[0].resolve({ ok: true, json: async () => payload });
 await flush();
 assert.equal(h.data.has('zad_local_prayer_calculation'), false);
 assert.equal(h.data.get('zad_prayer_config_version'), '2026-ramadan-1');
 assert.equal(h.c.window.zadLatestPrayerCalendar.configVersion, '2026-ramadan-1');
});
test('offline fallback supports all configured cities including Qatar and GPS coordinates', async () => {
 const received = [];
 const h = setup({});
 h.c.window.Capacitor.Plugins.AdhanNative.getLocalPrayerTimings = async args => { received.push(args); return {}; };
 h.c.CITY_CONFIGS.Doha = { city: 'Doha', country: 'Qatar', method: 10, lat: 25.2854, lng: 51.5310, timeZone: 'Asia/Qatar' };
 h.data.set('selected_prayer_city', 'Doha');
 h.c.navigator.onLine = false;
 await h.c.fetchPrayerTimes('Doha');
 assert.equal(received[0].fallback.methodId, 10);
 assert.equal(received[0].fallback.latitude, 25.2854);
 assert.equal(received[0].fallback.params.Isha, '90 min');

 h.c.window.ZadLocation = { saved: () => ({ lat: 25.2048, lng: 55.2708 }) };
 h.data.set('selected_prayer_city', 'gps');
 h.data.set('gps_prayer_coords', JSON.stringify({ lat: 25.2048, lng: 55.2708 }));
 await h.c.fetchPrayerTimes('gps');
 assert.equal(received[1].fallback.latitude, 25.2048);
 assert.equal(received[1].fallback.longitude, 55.2708);
});

test('offline calendar keeps the server renewal policy and config version', async () => {
 const h = setup();
 const url = 'https://example.test/api/prayer-calendar';
 const entries = [{ timings: local }];
 const zadPolicy = { configVersion: 'v12', allowLocalRenewal: false };
 h.data.set('zad_alarm_calendar_v3:' + url, JSON.stringify({ entries, fetchedAt: 100, zadPolicy }));
 h.c.navigator.onLine = false;
 const response = await h.c.fetchPrayerCalendar(url, {});
 const result = await response.json();
 assert.equal(response.calendarSavedAt, 100);
 assert.equal(result.zadPolicy.configVersion, 'v12');
 assert.equal(result.zadPolicy.allowLocalRenewal, false);
 assert.equal(h.requests.length, 0);
});

test('a newer server config revalidates a fresh daily prayer cache', async () => {
 const h = setup({});
 h.c.localStorage.removeItem = key => h.data.delete(key);
 await h.c.fetchPrayerTimes('Cairo');
 const first = { ...calendar(local), zadPolicy: { configVersion: 'v1' } };
 h.requests[0].resolve({ ok: true, json: async () => first });
 await flush();
 h.data.set('zad_prayer_config_version', 'v2');
 await h.c.fetchPrayerTimes('Cairo');
 assert.equal(h.requests.length, 2);
 h.requests[1].resolve({ ok: true, json: async () => ({ ...calendar(updated), zadPolicy: { configVersion: 'v2' } }) });
 await flush();
 assert.equal(h.renders.at(-1).Fajr, updated.Fajr);
});

test('returning to a cached city restores its own local alarm renewal settings', async () => {
 const h = setup({});
 h.c.localStorage.removeItem = key => h.data.delete(key);
 const load = async (city, latitude, longitude) => {
  h.data.set('selected_prayer_city', city);
  await h.c.fetchPrayerTimes(city);
  const payload = calendar(local);
  payload.data.find(Boolean).meta = { latitude, longitude, method: { id: 4, params: { Fajr: 18.5, Isha: '90 min' } } };
  h.requests.at(-1).resolve({ ok: true, json: async () => payload });
  await flush();
 };
 Object.assign(h.c.CITY_CONFIGS.Riyadh, { lat: 24.7136, lng: 46.6753 });
 await load('Riyadh', 8.8888888, 7.7777777);
 await load('Cairo', 30.0444, 31.2357);
 assert.equal(JSON.parse(h.data.get('zad_local_prayer_calculation')).latitude, 30.0444);
 h.data.set('selected_prayer_city', 'Riyadh');
 h.c.navigator.onLine = false;
 await h.c.fetchPrayerTimes('Riyadh');
 const calculation = JSON.parse(h.data.get('zad_local_prayer_calculation'));
 assert.equal(JSON.parse(calculation.context)[0], 'Riyadh');
 assert.equal(calculation.latitude, 24.7136);
 assert.equal(h.requests.length, 2);
});
