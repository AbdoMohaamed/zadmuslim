const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const { JSDOM } = require('jsdom');

function serviceWorker(cached, fetchResponse) {
    const handlers = {}, writes = [];
    const context = {
        self: { location: new URL('https://zad.test/sw.js'), addEventListener(name, handler) { handlers[name] = handler; } },
        URL, Response, console,
        caches: { async open() { return { async match() { return cached; }, async put(key, response) { writes.push([key, response]); } }; } },
        fetch: fetchResponse
    };
    vm.runInNewContext(fs.readFileSync('sw.js', 'utf8'), context);
    return { handlers, writes, navigate(path) {
        const result = {};
        handlers.fetch({ request: { url: 'https://zad.test/' + path, method: 'GET', mode: 'navigate' },
            respondWith(response) { result.response = response; }, waitUntil(work) { result.background = work; } });
        return result;
    } };
}

test('cached tab navigation resolves while the network is still pending, then refreshes', { timeout: 1500 }, async () => {
    let finish;
    const sw = serviceWorker(new Response('cached services'), () => new Promise(resolve => { finish = resolve; }));
    const result = sw.navigate('services.html?panel=notifications');
    const response = await result.response;
    assert.equal(await response.text(), 'cached services');
    assert.equal(sw.writes.length, 0);
    finish(new Response('updated services'));
    await result.background;
    assert.equal(sw.writes[0][0], 'https://zad.test/services.html');
    assert.equal(await sw.writes[0][1].text(), 'updated services');
});

test('tab navigation works offline with cache and returns a clear failure on a cold offline start', async () => {
    const offline = () => Promise.reject(Error('offline'));
    let sw = serviceWorker(new Response('offline page'), offline);
    let result = sw.navigate('index.html');
    assert.equal(await (await result.response).text(), 'offline page');
    await result.background;
    sw = serviceWorker(undefined, offline);
    result = sw.navigate('services.html');
    assert.equal((await result.response).status, 503);
    await result.background;
    assert.equal(sw.navigate('admin.html').response, undefined);
    assert.equal(sw.navigate('api/private').response, undefined);
});

function swipeHarness(platform) {
    const dom = new JSDOM('<html dir="rtl"><body><main></main><nav class="mobilebar"><a>Home</a></nav></body></html>', { runScripts: 'outside-only' });
    const w = dom.window;
    let backs = 0;
    w.Capacitor = { getPlatform: () => platform };
    w.__zadHandleBack = () => { backs++; };
    const source = fs.readFileSync('assets/js/app.js', 'utf8');
    w.eval(source.slice(source.indexOf('function initNativeEdgeSwipeBack()'), source.indexOf('function syncPrayerImagesClass()')) + '\ninitNativeEdgeSwipeBack();');
    const fire = (type, target, x, points = 1) => {
        const e = new w.Event(type, { bubbles: true });
        e.touches = Array.from({ length: points }, () => ({ clientX: x, clientY: 100 }));
        e.changedTouches = [{ clientX: x, clientY: 100 }];
        w.document.querySelector(target).dispatchEvent(e);
    };
    return { dom, fire, backs: () => backs };
}

test('iOS uses the native swipe once; Android ignores cancelled and navigation-bar drags', () => {
    for (const platform of ['ios', 'android']) {
        const h = swipeHarness(platform);
        try {
            h.fire('touchstart', 'main', 1015); h.fire('touchend', 'main', 900);
            assert.equal(h.backs(), platform === 'android' ? 1 : 0);
            const before = h.backs();
            h.fire('touchstart', '.mobilebar a', 1015); h.fire('touchend', '.mobilebar a', 900);
            h.fire('touchstart', 'main', 1015); h.fire('touchcancel', 'main', 1015); h.fire('touchend', 'main', 900);
            assert.equal(h.backs(), before);
        } finally { h.dom.window.close(); }
    }
});
