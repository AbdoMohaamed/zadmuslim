const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const {JSDOM} = require('jsdom');
const source = fs.readFileSync('assets/js/share-card-generator.js', 'utf8');
function setup() {
    const dom = new JSDOM('<button id="open">Open</button>', {runScripts:'outside-only',url:'https://example.com'});
    const w = dom.window, draws = [], logos = [];
    w.Image = class {
        set src(url) { this.url = url; queueMicrotask(() => this.onload()); }
    };
    w.ZAD_APP_SHARE_URL = 'https://play.google.com/store/apps/details?id=com.abdomohamed.zadmuslim';
    const ctx = new Proxy({font:'', measureText(text) { return {width:[...text.replace(/[\u064b-\u065f]/g,'')].length * (parseFloat(this.font.match(/\d+/)?.[0]) || 30)*.5}; },
        fillText(text,x,y) { draws.push({text,x,y}); }, drawImage(logo,x,y,width,height) { logos.push({logo,x,y,width,height}); }, createLinearGradient() {return {addColorStop(){}};}
    }, {get(target,key) {return key in target ? target[key] : ()=>{};}});
    w.HTMLCanvasElement.prototype.getContext = () => ctx;
    w.HTMLCanvasElement.prototype.toBlob = function(callback) {callback(new w.Blob(['PNG-'+this.height],{type:'image/png'}));};
    w.HTMLCanvasElement.prototype.toDataURL = function() {return 'data:image/png;base64,PNG'+this.height;};
    w.eval(source);
    return {dom,w,g:w.ShareCardGenerator,ctx,draws,logos};
}
const ready = () => new Promise(resolve=>setImmediate(resolve));
test('personal dhikr can replace a verse for sharing and restore the original card', async () => {
    const { dom, w, g, draws } = setup();
    try {
        g.openModal({ text: 'Original verse', ref: 'Original reference', dailyVerse: true });
        await ready();
        const editor = w.document.querySelector('.share-custom-dhikr');
        const input = editor.querySelector('textarea');
        const share = w.document.querySelector('.btn-share-story');
        editor.open = true;
        editor.dispatchEvent(new w.Event('toggle'));
        assert.equal(share.disabled, true);
        assert.equal(g.prepared, null);
        draws.length = 0;
        input.value = 'سبحان الله وبحمده';
        input.dispatchEvent(new w.Event('input'));
        g.switchFormat('square');
        await ready();
        assert.ok(draws.some(draw => draw.text === input.value));
        assert.ok(draws.every(draw => !draw.text.includes('Original reference')));
        let shared;
        w.Capacitor = { isPluginAvailable: () => true, Plugins: { ImageShare: {
            share: async payload => { shared = payload; }
        } } };
        await g.shareDirectlyToStory();
        assert.equal(shared.base64, 'PNG1080');
        editor.open = false;
        editor.dispatchEvent(new w.Event('toggle'));
        await ready();
        assert.ok(draws.some(draw => draw.text === 'Original verse'));
        assert.equal(w.document.querySelector('.btn-copy-story-text').hidden, true);
    } finally {
        dom.window.close();
    }
});
test('an open daily verse card updates its controls and exported labels when the language changes',async()=>{
    const {dom,w,g,draws}=setup();
    try {
        for (const file of ['i18n-dictionary','i18n']) w.eval(fs.readFileSync('assets/js/'+file+'.js','utf8'));
        const verse='إِنَّ مَعَ الْعُسْرِ يُسْرًا';
        g.openModal({text:verse,title:'آية اليوم',ref:'سورة الشرح: ٦',dailyVerse:true});
        await ready();
        for (const [lang,title,format,dir] of [
            ['en','Verse of the day','Square post · 1:1','ltr'],
            ['ur','آج کی آیت','مربع پوسٹ · 1:1','rtl'],
            ['ar','آية اليوم','منشور مربع · 1:1','rtl']
        ]) {
            draws.length=0;
            w.ZadI18n.set(lang);
            await ready();
            assert.equal(w.document.documentElement.dir,dir);
            assert.equal(w.document.querySelector('[data-format="square"]').textContent,format);
            assert.ok(draws.some(draw=>draw.text==='✦ '+title+' ✦'));
            assert.ok(draws.some(draw=>draw.text===verse));
            assert.ok(g.prepared.file instanceof w.File);
        }
    } finally {dom.window.close();}
});
test('daily card offers both image formats, hides copy, and closes with focus restored',async()=>{
    const {dom,w,g}=setup();
    try {
        w.document.getElementById('open').focus();
        g.openModal({text:'إِنَّ مَعَ الْعُسْرِ يُسْرًا',ref:'سورة الشرح: ٦',dailyVerse:true});await ready();
        assert.ok(g.prepared.file instanceof w.File);
        assert.equal(w.document.querySelector('canvas').height,1920);
        assert.equal(w.document.querySelector('.btn-copy-story-text').hidden,true);
        g.switchFormat('square');await ready();assert.equal(w.document.querySelector('canvas').height,1080);
        assert.equal(g.prepared.file.name,'zadmuslim-square.png');
        assert.equal(w.document.querySelector('[data-format="square"]').getAttribute('aria-pressed'),'true');
        g.closeModal();assert.equal(w.document.activeElement.id,'open');assert.equal(g.prepared,null);
    } finally {dom.window.close();}
});
test('all daily verses and a long verse keep every word within the available text box',()=>{
    const {dom,g,ctx}=setup();
    try {
        const app=fs.readFileSync('assets/js/home-daily-verse.js','utf8');
        const texts=[...app.slice(app.indexOf('const DAILY_QURAN_VERSES'),app.indexOf('function initDailyQuranVerse')).matchAll(/text: "([^"]+)"/g)].map(m=>m[1]);
        assert.ok(texts.length>10);texts.push('إِنَّ اللَّهَ عَلَىٰ كُلِّ شَيْءٍ قَدِيرٌ '.repeat(40).trim());
        for(const text of texts)for(const height of [480,1050]){
            const result=g.fitText(ctx,text,820,height);
            assert.equal(result.lines.join(' '),text.replace(/\s+/g,' '));
            assert.ok(result.lines.length*result.lineHeight<=height);
            assert.ok(result.lines.every(line=>ctx.measureText(line).width<=820));
        }
    } finally {dom.window.close();}
});
test('sharing uses a prepared PNG immediately and cancellation never downloads or copies',async()=>{
    const {dom,w,g}=setup();
    try {
        g.openModal({text:'آية',ref:'مرجع'});await ready();let called=false;
        w.navigator.canShare=()=>true;
        w.navigator.share=({files,text})=>{called=true;assert.equal(text,w.ZAD_APP_SHARE_URL);assert.equal(files[0],g.prepared.file);return Promise.reject(new w.DOMException('Cancelled','AbortError'));};
        w.URL.createObjectURL=()=>{throw Error('Unexpected download');};
        const result=g.shareDirectlyToStory();assert.ok(called);await result;
        assert.equal(g.sharing,false);
        assert.doesNotMatch(w.document.getElementById('share-card-status').textContent,/تعذّر/);
    } finally {dom.window.close();}
});
test('new format wins over stale font loading and native sharing receives its matching image',async()=>{
    const {dom,w,g}=setup();
    try {
        const waits=[];Object.defineProperty(w.document,'fonts',{value:{load:()=>new Promise(r=>waits.push(r))}});
        g.openModal({text:'آية',ref:'مرجع'});g.switchFormat('square');
        waits.slice(2).forEach(r=>r());await ready();assert.equal(g.prepared.base64,'PNG1080');
        waits.slice(0,2).forEach(r=>r());await ready();assert.equal(g.prepared.base64,'PNG1080');
        let payload;w.Capacitor={isPluginAvailable:()=>true,Plugins:{ImageShare:{share:async value=>{payload=value;}}}};
        await g.shareDirectlyToStory();assert.equal(payload.base64,'PNG1080');assert.equal(payload.text,w.ZAD_APP_SHARE_URL);
    } finally {dom.window.close();}
});

test('exports the app logo within the footer on square and story cards', async () => {
    const {dom,w,g,logos} = setup();
    try {
        g.openModal({text:'Test card',title:'آية كريمة',ref:'Test reference'});
        await ready();
        assert.equal(logos.at(-1).logo.url, 'assets/branding/app-logo.png');
        assert.equal(logos.at(-1).height, 92);
        g.switchFormat('square');
        await ready();
        assert.equal(logos.at(-1).height, 78);
        assert.ok(logos.at(-1).y + logos.at(-1).height < 1080);
    } finally { w.close(); }
});

test('supports switching between Mihrab Noor, Twilight Mosque, and Royal Minimal styles across formats and themes', async () => {
    const { dom, w, g, draws, logos } = setup();
    try {
        const verse = 'إِنَّ رَحْمَتَ اللَّهِ قَرِيبٌ مِّنَ الْمُحْسِنِينَ';
        g.openModal({ text: verse, title: 'آية اليوم', ref: 'سورة الأعراف: ٥٦' });
        await ready();

        for (const style of ['mihrab_noor', 'twilight_mosque', 'royal_minimal']) {
            for (const fmt of ['story', 'square']) {
                draws.length = 0;
                logos.length = 0;
                g.switchStyle(style);
                g.switchFormat(fmt);
                g.switchTheme(style === 'twilight_mosque' ? 'parchment_gold' : 'makkah_night');
                await ready();

                const activeBtn = w.document.querySelector(`[data-style="${style}"]`);
                assert.equal(activeBtn.getAttribute('aria-pressed'), 'true');
                assert.ok(draws.some(d => d.text === '✦ آية اليوم ✦'), `${style}/${fmt} title`);
                assert.ok(draws.map(d => d.text).join(' ').includes(verse), `${style}/${fmt} verse`);
                assert.ok(logos.length > 0, `${style}/${fmt} logo`);
                const expectedH = fmt === 'square' ? 78 : 92;
                assert.equal(logos.at(-1).height, expectedH, `${style}/${fmt} logo height`);
                assert.ok(logos.at(-1).y + logos.at(-1).height < (fmt === 'square' ? 1080 : 1920), `${style}/${fmt} logo bounds`);
                assert.ok(g.prepared.file instanceof w.File);
            }
        }
        assert.equal(w.localStorage.getItem('zad_share_style'), 'royal_minimal');
    } finally {
        dom.window.close();
    }
});
