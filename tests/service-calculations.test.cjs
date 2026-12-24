const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { JSDOM } = require('jsdom');

function setup(t, script, html = '') {
    const { window: w } = new JSDOM(html, { url: 'https://zad.test/', runScripts: 'outside-only' });
    t.after(() => w.close());
    w.eval(fs.readFileSync('assets/js/' + script + '.js', 'utf8'));
    w.document.dispatchEvent(new w.Event('DOMContentLoaded'));
    return w;
}

test('catch-up spreads unread pages without marking missed pages complete',t=>{
    const k=setup(t,'smart-khatma').SmartKhatmaService;
    k.setPlan(30);
    const start=new Date();
    start.setDate(start.getDate()-5);
    k.plan.startDate=start.toLocaleDateString('en-CA');
    k.plan.completedPagesCount=20;
    k.plan.currentDay=2;
    assert.equal(k.catchUpDays(),4);
    k.catchUp();
    assert.equal(k.plan.completedPagesCount,20);
    assert.equal(k.getTodayWirdPages().fromPage,21);
    assert.equal(k.getTodayWirdPages().toPage,43);
    assert.equal(k.catchUpDays(),0);
});
test('every plan covers all 604 pages once and finishes on the selected day', t => {
    const k = setup(t, 'smart-khatma').SmartKhatmaService;
    k.triggerCelebrationEffect = () => {};
    for (const length of [null, 3, 15, 30, 60, 365]) {
        if (length) k.setPlan(length);
        const previous = k.plan.totalKhatmas;
        let next = 1;
        for (let day = 1; day <= (length || 30); day++) {
            k.plan.lastCompletedDate = null;
            const task = k.getTodayWirdPages();
            assert.equal(task.fromPage, next);
            assert.equal(task.prayerPages.reduce((a,b) => a+b, 0), task.pagesCount);
            assert.equal(task.dayIndex, day);
            assert.equal(k.plan.totalKhatmas, previous);
            next = task.toPage + 1;
            k.markTodayWirdComplete();
            k.markTodayWirdComplete();
            assert.equal(k.getTodayWirdPages().fromPage, task.fromPage);
            assert.equal(k.plan.completedPagesCount, task.toPage);
        }
        assert.equal(next, 605);
        k.plan.lastCompletedDate = null;
        k.markTodayWirdComplete();
        assert.equal(k.plan.totalKhatmas, previous + 1);
    }
});

test('legacy monthly credit leaves four pages to read without double counting', t => {
    const w = setup(t, 'smart-khatma', '<div id="smart-khatma-dashboard-slot"></div>');
    const k = w.SmartKhatmaService;
    w.localStorage.setItem('zad_smart_khatma_plan', JSON.stringify({
        ...k.plan, currentDay: 31, completedPagesCount: 600, totalKhatmas: 2, pagesPerDay: 20
    }));
    k.loadState();
    assert.equal(k.getTodayWirdPages().fromPage, 601);
    k.triggerCelebrationEffect = () => {};
    k.markTodayWirdComplete();
    k.loadState();
    assert.equal(k.plan.completedPagesCount, 604);
    assert.equal(k.plan.totalKhatmas, 2);
    assert.equal(w.document.querySelector('.btn-complete-wird'), null);
    k.startNewKhatma();
    assert.equal(k.getTodayWirdPages().fromPage, 1);
});

test('zakat saves and shares the same net amount, separates currencies and checks required prices', t => {
    const html = fs.readFileSync('services.html', 'utf8');
    const start = html.indexOf('<section id="zakat-calculator-section"');
    const w = setup(t, 'zakat-calculator', html.slice(start, html.indexOf('</section>', start) + 10));
    const el = id => w.document.getElementById(id);
    function enter(id, value, event = 'input') {
        const input = el('zakat-' + id);
        input.value = value;
        input.dispatchEvent(new w.Event(event, { bubbles: true }));
    }
    let shared;
    w.navigator.share = async ({ text }) => { shared = text; };
    enter('cash-in-hand', 105000);
    enter('debts-due', 5000);
    assert.ok(el('btn-zakat-save').disabled);
    enter('gold24-price', 310.25);
    el('btn-zakat-save').click();
    el('btn-zakat-share').click();
    const record = JSON.parse(w.localStorage.getItem('zad_zakat_last_calculation'));
    assert.equal(record.wealth, (100000).toLocaleString('ar-EG'));
    assert.equal(record.due, (2500).toLocaleString('ar-EG'));
    assert.equal(el('zakat-res-due-amount').textContent, record.due);
    assert.ok(shared.includes(record.wealth) && shared.includes(record.due));
    assert.doesNotMatch(shared, /undefined/);
    enter('silver-grams', 10);
    assert.ok(el('btn-zakat-share').disabled);
    enter('silver-price', 3.8);
    assert.ok(!el('btn-zakat-share').disabled);
    enter('currency-select', 'EGP', 'change');
    assert.equal(el('zakat-cash-in-hand').value, '');
    assert.equal(el('zakat-silver-grams').value, '10');
    enter('currency-select', 'SAR', 'change');
    assert.equal(el('zakat-cash-in-hand').value, '105000');
    assert.ok(el('btn-zakat-save').disabled);
});
