const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');const {JSDOM}=require('jsdom');
const source=fs.readFileSync('assets/js/app.js','utf8').split('function initQiblaCompass() {')[1].split('// دالة مساعدة لنسخ النصوص')[0];
function setup(city='Cairo',gps){const dom=new JSDOM('<button id="btn-open-qibla"></button><div id="qibla-modal"><button id="btn-close-qibla-modal"></button><button id="btn-calibrate-compass"></button><button id="btn-qibla-gps"></button><span id="qibla-city-name"></span><span id="qibla-angle-value"></span><div id="qibla-viewfinder"></div><div id="compass-dial"><div id="compass-qibla-pointer"></div></div><span id="compass-sensor-text"></span></div>',{url:'https://zad.test/services.html',runScripts:'outside-only'});const w=dom.window;w.DeviceOrientationEvent=function(){};w.localStorage.setItem('selected_prayer_city',city);if(gps!==undefined)w.localStorage.setItem('gps_prayer_coords',JSON.stringify(gps));w.eval('const QIBLA_CITIES_COORDS={Cairo:{name:"القاهرة",lat:30.0444,lng:31.2357},London:{name:"لندن",lat:51.5074,lng:-.1278}};function initQiblaCompass(){'+source+';initQiblaCompass();');const click=id=>w.document.getElementById(id).click(),read=id=>w.document.getElementById(id);const send=values=>{const event=new w.Event('deviceorientation');Object.assign(event,{beta:0,gamma:0,...values});w.dispatchEvent(event);};return{dom,w,click,read,send};}
test('qibla calculates city bearing and accepts zero GPS coordinates without Cairo fallback',()=>{for(const [city,gps,angle]of [['Cairo',undefined,136],['London',undefined,119],['gps',{lat:0,lng:0},59]]){const h=setup(city,gps);h.click('btn-open-qibla');assert.ok(Math.abs(parseInt(h.read('qibla-angle-value').textContent)-angle)<=1);h.dom.window.close();}});
test('missing or invalid GPS and unknown cities never show a fabricated bearing',()=>{for(const [city,gps]of [['gps',undefined],['gps',{lat:500,lng:1}],['Unknown',undefined]]){const h=setup(city,gps);h.click('btn-open-qibla');assert.equal(h.read('qibla-angle-value').textContent,'—');assert.equal(h.read('compass-qibla-pointer').hidden,true);h.dom.window.close();}});
test('relative orientation is rejected, absolute heading works, tilt resets stale alignment',()=>{const h=setup();h.click('btn-open-qibla');h.send({alpha:224,absolute:false});assert.equal(h.read('compass-dial').style.transform,'rotate(0deg)');h.send({alpha:224,absolute:true});assert.equal(h.read('compass-dial').style.transform,'rotate(-136deg)');assert.match(h.read('compass-sensor-text').textContent,/قريب/);h.send({alpha:90,absolute:false});assert.equal(h.read('compass-dial').style.transform,'rotate(-136deg)');h.send({alpha:224,absolute:true,beta:70});assert.equal(h.read('compass-dial').style.transform,'rotate(0deg)');assert.match(h.read('compass-sensor-text').textContent,/مسطح/);h.dom.window.close();});
test('iOS inaccurate compass readings are rejected and closing cancels a pending permission request',async()=>{const h=setup();let resolve;h.w.DeviceOrientationEvent.requestPermission=()=>new Promise(r=>resolve=r);h.click('btn-open-qibla');h.click('btn-close-qibla-modal');resolve('granted');await new Promise(r=>setImmediate(r));h.send({webkitCompassHeading:136,webkitCompassAccuracy:5});assert.equal(h.read('compass-dial').style.transform,'rotate(0deg)');h.w.DeviceOrientationEvent.requestPermission=async()=> 'granted';h.click('btn-open-qibla');await new Promise(r=>setImmediate(r));h.send({webkitCompassHeading:136,webkitCompassAccuracy:50});assert.match(h.read('compass-sensor-text').textContent,/ضعيفة/);h.dom.window.close();});
test('alignment waits for stable samples and clears when the user turns away', () => {
    const h = setup();
    try {
        h.click('btn-open-qibla');
        h.send({ alpha:224, absolute:true });
        assert.equal(h.read('qibla-modal').dataset.qiblaAligned, 'false');
        h.send({ alpha:224, absolute:true });
        h.send({ alpha:224, absolute:true });
        assert.equal(h.read('qibla-modal').dataset.qiblaAligned, 'true');
        h.send({ alpha:200, absolute:true });
        assert.equal(h.read('qibla-modal').dataset.qiblaAligned, 'false');
    } finally { h.dom.window.close(); }
});

test("the Kaaba moves toward the center as the phone turns", () => {
 const h = setup();
 try {
  h.click("btn-open-qibla");
  h.send({ alpha:270, absolute:true });
  const scene = h.read("qibla-viewfinder");
  assert.ok(parseFloat(scene.style.getPropertyValue("--qibla-position")) > 50);
  for (let sample = 0; sample < 12; sample++) h.send({ alpha:224, absolute:true });
  assert.equal(scene.style.getPropertyValue("--qibla-position"), "50%");
  h.send({ alpha:224, absolute:true, beta:70 });
  assert.equal(scene.style.getPropertyValue("--qibla-position"), "");
 } finally { h.dom.window.close(); }
});
