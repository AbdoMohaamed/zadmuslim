const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { JSDOM } = require('jsdom');

function setupDuasPage(storage = {}) {
    const html = fs.readFileSync('services.html', 'utf8');
    const dom = new JSDOM(html, { url: 'https://zad.test/services.html', runScripts: 'outside-only' });
    const w = dom.window;
    for (const [k, v] of Object.entries(storage)) w.localStorage.setItem(k, v);
    w.ZAD_APP_SHARE_URL = 'https://zadmuslim-zeta.vercel.app';
    w.showToast = msg => { w.__lastToast = msg; };
    w.copyTextToClipboard = text => { w.__lastCopied = text; };
    w.playCompletionChime = () => {};
    w.drawDuaCard = () => { w.__drewCard = true; };

    const azkarSrc = fs.readFileSync('assets/js/azkar-data.js', 'utf8');
    const appSrc = fs.readFileSync('assets/js/app.js', 'utf8');
    const start = appSrc.indexOf('/* ==========================================================================\n   21.');
    const altStart = start !== -1 ? start : appSrc.indexOf('/* ==========================================================================\r\n   21.');
    const end = appSrc.indexOf('function initAndroidBackButton()', altStart);
    w.eval(azkarSrc + '\n;' + appSrc.slice(altStart, end) + '\n;window.initCategorizedDuas = initCategorizedDuas;');
    w.initCategorizedDuas();
    return { dom, w, d: w.document };
}

test('categorized duas shows all 20 duas, distinguishes Quranic vs Prophetic, and formats repeat grammar', () => {
    const { dom, d } = setupDuasPage();
    try {
        const cards = [...d.querySelectorAll('#categorized-duas-grid .cat-dua-card')];
        assert.equal(cards.length, 20);

        const quranCard = d.getElementById('cat-dua-card-jq1');
        assert.ok(quranCard.classList.contains('is-quran'));
        assert.match(quranCard.querySelector('.cat-dua-type-badge').textContent, /دعاء قرآني/);
        assert.doesNotMatch(quranCard.querySelector('.cat-dua-body').textContent, /^"/);

        const propheticCard = d.getElementById('cat-dua-card-kd2');
        assert.ok(propheticCard.classList.contains('is-prophetic'));
        assert.match(propheticCard.querySelector('.cat-dua-type-badge').textContent, /دعاء نبوي/);

        const singleRepeatCard = d.getElementById('cat-dua-card-jq3');
        assert.match(singleRepeatCard.querySelector('.btn-repeat-dua').textContent, /مرة واحدة/);
        assert.doesNotMatch(singleRepeatCard.textContent, /1 مرات/);
    } finally {
        dom.window.close();
    }
});

test('duas search ignores Arabic diacritics and finds Quranic text cleanly', () => {
    const { dom, w, d } = setupDuasPage();
    try {
        const input = d.getElementById('duas-search-input');
        input.value = 'ربنا اتنا';
        input.dispatchEvent(new w.Event('input', { bubbles: true }));
        const cards = [...d.querySelectorAll('#categorized-duas-grid .cat-dua-card')];
        assert.ok(cards.length >= 1);
        assert.ok(cards.some(c => c.id === 'cat-dua-card-jq1'));
        assert.match(d.getElementById('duas-results-summary').textContent, /نتائج البحث/);
    } finally {
        dom.window.close();
    }
});

test('favorites, daily completion persistence, focus mode, and card generator handoff work end-to-end', () => {
    const { dom, w, d } = setupDuasPage();
    try {
        // Favorite a dua and switch to favorites tab
        d.querySelector('#cat-dua-card-jq1 .btn-fav-dua').click();
        assert.equal(d.querySelector('[data-tab-count="favorites"]').textContent, '1');
        d.querySelector('#duas-categories-tabs .duas-tab-btn[data-cat="favorites"]').click();
        assert.equal(d.querySelectorAll('#categorized-duas-grid .cat-dua-card').length, 1);

        // Complete a 3-repeat dua and verify daily persistence across tabs
        const repeatBtn = d.querySelector('#cat-dua-card-jq1 .btn-repeat-dua');
        repeatBtn.click();
        assert.match(repeatBtn.textContent, /تبقى 2 من 3/);
        repeatBtn.click();
        assert.match(repeatBtn.textContent, /تبقى 1 من 3/);
        repeatBtn.click();
        assert.ok(repeatBtn.classList.contains('all-done'));
        assert.ok(d.getElementById('cat-dua-card-jq1').classList.contains('is-finished'));

        // Switch back to all and ensure completion is preserved
        d.querySelector('#duas-categories-tabs .duas-tab-btn[data-cat="all"]').click();
        assert.ok(d.getElementById('cat-dua-card-jq1').classList.contains('is-finished'));

        // Switch to Focus Mode and step forward/backward
        d.querySelector('.duas-view-btn[data-view="focus"]').click();
        assert.equal(d.getElementById('duas-focus-bar').hidden, false);
        assert.equal(d.querySelectorAll('#categorized-duas-grid .cat-dua-card').length, 1);
        assert.equal(d.getElementById('duas-focus-counter').textContent, '1 / 20');
        d.getElementById('btn-duas-focus-next').click();
        assert.equal(d.getElementById('duas-focus-counter').textContent, '2 / 20');

        // Open current dua in Dua Card Generator modal
        d.querySelector('#categorized-duas-grid .btn-card-cat-dua').click();
        assert.ok(d.getElementById('dua-card-modal').classList.contains('open'));
        assert.equal(d.getElementById('dua-template-select').value, 'custom');
        assert.ok(d.getElementById('custom-dua-input').value.length > 10);
        assert.equal(w.__drewCard, true);
    } finally {
        dom.window.close();
    }
});
