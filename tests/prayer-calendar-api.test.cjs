const test = require('node:test');
const assert = require('node:assert/strict');
const handler = require('../api/prayer-calendar');

const month = Array.from({ length: 28 }, (_, index) => {
    const date = `2027-02-${String(index + 1).padStart(2, '0')}`;
    const hours = { Fajr: '05', Sunrise: '06', Dhuhr: '12', Asr: '15', Maghrib: '18', Isha: '19' };
    return { timings: Object.fromEntries(Object.entries(hours).map(([name, hour]) =>
        [name, `${date}T${hour}:00:00+03:00`])) };
});

async function request(query) {
    const response = {
        headers: {},
        setHeader(name, value) { this.headers[name] = value; },
        status(code) { this.code = code; return this; },
        json(body) { this.body = body; }
    };
    await handler({ method: 'GET', query: { year: '2027', month: '2', ...query } }, response);
    return response;
}

test('calendar shares city responses and keeps GPS and failures out of the CDN cache', async t => {
    const fetch = t.mock.method(globalThis, 'fetch', async () => ({
        ok: true, json: async () => ({ code: 200, data: month })
    }));
    const city = await request({ city: 'Riyadh', country: 'Saudi Arabia', method: '4' });
    assert.equal(city.code, 200);
    assert.match(city.headers['Vercel-CDN-Cache-Control'], /s-maxage/);
    assert.equal(fetch.mock.calls[0].arguments[0].pathname, '/v1/calendarByCity/2027/2');
    assert.equal(fetch.mock.calls[0].arguments[0].searchParams.get('iso8601'), 'true');

    const gps = await request({ latitude: '24.713600', longitude: '46.675300' });
    assert.equal(gps.code, 200);
    assert.equal(gps.headers['Cache-Control'], 'no-store');
    assert.equal(gps.headers['Vercel-CDN-Cache-Control'], undefined);
    assert.equal((await request({ latitude: '99', longitude: '50' })).code, 400);
    assert.equal(fetch.mock.callCount(), 2);

    fetch.mock.mockImplementation(async () => ({ ok: true, json: async () => ({ code: 200, data: [] }) }));
    const invalid = await request({ city: 'Riyadh', country: 'Saudi Arabia' });
    assert.equal(invalid.code, 422);
    assert.equal(invalid.headers['Vercel-CDN-Cache-Control'], undefined);
});

test('calendar rejects missing time offsets and out-of-order prayers', async t => {
    const data = structuredClone(month);
    t.mock.method(globalThis, 'fetch', async () => ({
        ok: true, json: async () => ({ code: 200, data })
    }));
    const city = { city: 'Riyadh', country: 'Saudi Arabia' };
    data[0].timings.Asr = '2027-02-01T15:00:00';
    assert.equal((await request(city)).code, 422);
    data[0].timings.Asr = data[0].timings.Dhuhr;
    const response = await request(city);
    assert.equal(response.code, 422);
    assert.equal(response.headers['Vercel-CDN-Cache-Control'], undefined);
});
