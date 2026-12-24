const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { JSDOM } = require('jsdom');

function loadServicesDom(storage = {}) {
    const html = fs.readFileSync('services.html', 'utf8');
    const dom = new JSDOM(html, { url: 'https://zad.test/services.html', runScripts: 'outside-only' });
    const w = dom.window;
    for (const [k, v] of Object.entries(storage)) w.localStorage.setItem(k, v);
    w.ZAD_APP_SHARE_URL = 'https://zadmuslim-zeta.vercel.app';
    w.showToast = msg => { w.__lastToast = msg; };
    w.copyTextToClipboard = text => { w.__lastCopied = text; };
    w.playBeadSound = () => {};
    w.playCompletionChime = () => {};
    return { dom, w, d: w.document };
}

test('Azkar renders vertical list, proper repeat grammar, Focus Mode, and reset pack cleanly', () => {
    const { dom, w, d } = loadServicesDom();
    try {
        const azkarSrc = fs.readFileSync('assets/js/azkar-data.js', 'utf8');
        const appSrc = fs.readFileSync('assets/js/app.js', 'utf8');
        const start = appSrc.indexOf('let currentAzkarMode');
        const end = appSrc.indexOf('function initLiveRadio()');
        w.escapeHTML = s => String(s || '');
        w.eval(azkarSrc + '\n;' + appSrc.slice(start, end) + '\n;window.initSmartAzkar = initSmartAzkar;');
        w.initSmartAzkar();

        const cards = [...d.querySelectorAll('#azkar-cards-container .azkar-card')];
        assert.ok(cards.length > 0);
        assert.doesNotMatch(cards[0].textContent, /1 مرات/);
        assert.doesNotMatch(cards[0].querySelector('.azkar-text').textContent, /^"/);

        // Switch to Focus Mode
        d.querySelector('.azkar-view-btn[data-azkar-view="focus"]').click();
        assert.equal(d.getElementById('azkar-focus-bar').hidden, false);
        assert.equal(d.querySelectorAll('#azkar-cards-container .azkar-card').length, 1);
        assert.match(d.getElementById('azkar-focus-counter').textContent, /^1 \/ \d+$/);

        // Step next in Focus Mode
        d.getElementById('btn-azkar-focus-next').click();
        assert.match(d.getElementById('azkar-focus-counter').textContent, /^2 \/ \d+$/);
    } finally {
        dom.window.close();
    }
});

test('Smart Tasbih updates circular SVG progress ring and daily rounds/total counters', () => {
    const { dom, w, d } = loadServicesDom();
    try {
        w.eval(fs.readFileSync('assets/js/smart-tasbih.js', 'utf8'));
        w.SmartTasbih.init();
        const ring = d.getElementById('tasbih-progress-ring');
        assert.ok(ring);
        const beforeOffset = parseFloat(ring.style.strokeDashoffset);

        w.SmartTasbih.tapBead();
        const afterOffset = parseFloat(ring.style.strokeDashoffset);
        assert.ok(afterOffset < beforeOffset, 'ring offset should decrease as progress grows');
        assert.equal(d.getElementById('tasbih-today-total').textContent, '1');
    } finally {
        dom.window.close();
    }
});

test('Mood Compass removes duplicate header and renders inline prescription with counter', () => {
    const { dom, w, d } = loadServicesDom();
    try {
        // Single header inside mood-compass-section (no duplicate .section-header)
        assert.equal(d.querySelectorAll('#mood-compass-section .section-header').length, 0);
        w.eval(fs.readFileSync('assets/js/mood-compass.js', 'utf8'));
        w.MoodCompass.init();

        w.MoodCompass.openMoodModal('anxiety');
        const inlineHost = d.getElementById('mood-inline-result');
        assert.equal(inlineHost.hidden, false);
        assert.equal(d.getElementById('mood-compass-modal'), null);
        assert.ok(inlineHost.querySelector('.mood-ayah-quote'));
        assert.ok(inlineHost.querySelector('.btn-mood-copy'));

        w.MoodCompass.incrementCount('anxiety');
        assert.equal(d.getElementById('mood-count-digit').textContent, '1');

        w.MoodCompass.closeModal();
        assert.equal(inlineHost.hidden, true);
    } finally {
        dom.window.close();
    }
});

test('Daily Wird updates circular progress ring and exposes direct service shortcuts', () => {
    const { dom, w, d } = loadServicesDom();
    try {
        const appSrc = fs.readFileSync('assets/js/app.js', 'utf8');
        const start = appSrc.indexOf('function initDailyWird()');
        const end = appSrc.indexOf('function initDailyWisdom()', start);
        w.eval(appSrc.slice(start, end) + '\n;window.initDailyWird = initDailyWird;');
        w.initDailyWird();

        const shortcuts = d.querySelectorAll('#daily-wird .wird-shortcut-btn');
        assert.ok(shortcuts.length >= 5);

        const firstCb = d.querySelector('#daily-wird .wird-checkbox');
        firstCb.checked = true;
        firstCb.dispatchEvent(new w.Event('change', { bubbles: true }));
        assert.equal(d.getElementById('wird-ring-pct').textContent, '13%');
        const options = [...d.querySelectorAll('#wird-selection input')];
        assert.equal(options.length,8);
        options[0].click();
        assert.equal(d.getElementById('wird-ring-pct').textContent,'0%');
        assert.equal(firstCb.closest('.wird-task-item').hidden,true);
        options[0].click();
        assert.equal(firstCb.checked,true);
        options.slice(1).forEach(o=>o.click());
        assert.equal(options[0].disabled,true);
        assert.equal(d.getElementById('wird-ring-pct').textContent,'100%');
        assert.ok(parseFloat(d.getElementById('wird-ring-fill').style.strokeDashoffset) < 163.36);
    } finally {
        dom.window.close();
    }
});

test('Seasons highlights the nearest upcoming season as a featured card and Light/Dark CSS exists for all 6 sections', () => {
    const { dom, w, d } = loadServicesDom();
    try {
        const extSrc = fs.readFileSync('assets/js/extended-modules.js', 'utf8');
        const start = extSrc.indexOf('function initSeasonsOfWorship()');
        const end = extSrc.indexOf('window.initSeasonsOfWorship = initSeasonsOfWorship;');
        w.eval(extSrc.slice(start, end) + '\n;window.initSeasonsOfWorship = initSeasonsOfWorship;');
        w.initSeasonsOfWorship();

        const cards = [...d.querySelectorAll('#seasons-grid .season-card')];
        assert.ok(cards.length >= 10);
        assert.ok(cards[0].classList.contains('is-next-season'));
        assert.ok(cards[0].querySelector('.season-next-badge'));

        // Verify Light Theme selectors exist for all 6 upgraded sections in style.css
        const css = fs.readFileSync('assets/css/style.css', 'utf8');
        for (const section of ['#azkar', '#smart-dhikr-panel', '#mood-compass-section', '#daily-wird', '#seasons', '.wall-of-duas-section']) {
            assert.ok(css.includes(`light-theme ${section}`) || css.includes(`data-theme="light"] ${section}`), `Missing light theme CSS for ${section}`);
        }
    } finally {
        dom.window.close();
    }
});

test('Settings sticky nav & semantic delivery status, Privacy topbar, and unified theme CSS are wired cleanly', () => {
    const settingsCss = fs.readFileSync('assets/css/settings-review.css', 'utf8');
    assert.match(settingsCss, /\.settings-nav-strip\s*\{[^}]*position:\s*sticky;/);
    assert.match(settingsCss, /\.settings-delivery-status\.is-ok/);
    assert.match(settingsCss, /\.settings-delivery-status\.is-warning/);

    const privacyDom = new JSDOM(fs.readFileSync('privacy.html', 'utf8'), { url: 'https://zad.test/privacy.html' });
    try {
        const pd = privacyDom.window.document;
        assert.ok(pd.getElementById('btn-privacy-back'));
        assert.ok(pd.getElementById('btn-toggle-theme-privacy').classList.contains('btn-theme-toggle'));
    } finally {
        privacyDom.window.close();
    }

    const css = fs.readFileSync('assets/css/style.css', 'utf8');
    assert.match(css, /#asmaa-allah \.asmaa-card/);
    assert.match(css, /#islamic-stories \.stories-grid/);
    assert.match(css, /#quran-khatma \.khatma-grid/);
    assert.match(css, /#home \.home-hero-greeting-card/);
    assert.match(css, /\.service-live-badge/);

    // Verify style.css & i18n-dictionary.js versions are unified across HTML pages and sw.js
    for (const page of ['index.html', 'services.html', 'settings.html']) {
        const html = fs.readFileSync(page, 'utf8');
        assert.match(html, /style\.css\?v=137/, page);
        assert.match(html, /i18n-dictionary\.js\?v=27/, page);
    }
    const sw = fs.readFileSync('sw.js', 'utf8');
    assert.match(sw, /style\.css\?v=137/);
    assert.match(sw, /i18n-dictionary\.js\?v=27/);
    assert.doesNotMatch(sw, /style\.css\?v=122/);
    assert.match(css, /#daily-wird \.wird-task-item\s*\{[^}]*flex-direction:\s*row\s*!important/);
    assert.match(css, /#daily-wird \.wird-task-reward\s*\{[^}]*padding-inline-start:\s*0\s*!important/);
});

test('Services directory live badges reflect today tasbih, favorite duas, and azkar progress', () => {
    const today = new Date();
    const todayKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
    const { dom, w, d } = loadServicesDom({
        zad_tasbih_today_date: todayKey,
        zad_tasbih_today: '66',
        zad_favorite_duas: JSON.stringify(['jq1', 'kd1'])
    });
    try {
        const azkarSrc = fs.readFileSync('assets/js/azkar-data.js', 'utf8');
        const appSrc = fs.readFileSync('assets/js/app.js', 'utf8');
        const start = appSrc.indexOf('/* ==========================================================================\n   21.');
        const altStart = start !== -1 ? start : appSrc.indexOf('/* ==========================================================================\r\n   21.');
        const end = appSrc.indexOf('function initAndroidBackButton()', altStart);
        w.eval(azkarSrc + '\n;' + appSrc.slice(altStart, end));
        w.updateServicesDirectoryBadges();

        const tasbihBadge = d.getElementById('services-tasbih-badge');
        assert.equal(tasbihBadge.hidden, false);
        assert.match(tasbihBadge.textContent, /66/);

        const duasBadge = d.getElementById('services-duas-badge');
        assert.equal(duasBadge.hidden, false);
        assert.match(duasBadge.textContent, /2 في المفضلة/);
    } finally {
        dom.window.close();
    }
});
