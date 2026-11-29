const orderedTimings = ['Fajr', 'Sunrise', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'];

module.exports = async function handler(req, res) {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Cache-Control', 'no-store');
    if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });

    const { year, month, city, country, latitude, longitude, timezonestring, method, school } = req.query;
    const byCity = city !== undefined || country !== undefined;
    const validName = value => typeof value === 'string' && /^[\p{L}\p{M}\d .'-]{1,80}$/u.test(value);
    const validCoordinate = (value, limit) => typeof value === 'string' &&
        /^-?\d{1,3}(\.\d{1,12})?$/.test(value) && Math.abs(Number(value)) <= limit;
    if (Object.values(req.query).some(value => typeof value !== 'string') ||
        !/^20\d{2}$/.test(year) || !/^(?:[1-9]|1[0-2])$/.test(month) ||
        (byCity ? !validName(city) || !validName(country) : !validCoordinate(latitude, 90) || !validCoordinate(longitude, 180)) ||
        (method !== undefined && !/^(?:[0-9]|1[0-5]|2[0-3])$/.test(method)) ||
        (school !== undefined && !/^[01]$/.test(school)) ||
        (timezonestring !== undefined && (typeof timezonestring !== 'string' || !/^[A-Za-z0-9_+/-]{1,80}$/.test(timezonestring)))) {
        return res.status(400).json({ error: 'Invalid prayer calendar request' });
    }

    const endpoint = byCity ? 'calendarByCity' : 'calendar';
    const url = new URL(`https://api.aladhan.com/v1/${endpoint}/${year}/${month}`);
    url.searchParams.set('iso8601', 'true');
    for (const [key, value] of Object.entries(byCity ? { city, country } : { latitude, longitude })) {
        url.searchParams.set(key, value);
    }
    if (timezonestring) url.searchParams.set('timezonestring', timezonestring);
    if (method !== undefined) url.searchParams.set('method', method);
    url.searchParams.set('school', school ?? '0');

    try {
        const corrections = JSON.parse(process.env.PRAYER_CITY_CORRECTIONS || '{}');
        const tune = byCity && corrections[`${city},${country}`];
        if (typeof tune === 'string' && /^-?\d{1,2}(,-?\d{1,2}){8}$/.test(tune)) {
            url.searchParams.set('tune', tune);
        }
        const upstream = await fetch(url, { signal: AbortSignal.timeout(5000) });
        if (!upstream.ok) throw new Error('Upstream unavailable');
        const calendar = await upstream.json();
        if (calendar.code !== 200 || !Array.isArray(calendar.data) ||
            calendar.data.length !== new Date(Date.UTC(Number(year), Number(month), 0)).getUTCDate() ||
            !calendar.data.every((day, index) => {
                const date = `${year}-${month.padStart(2, '0')}-${String(index + 1).padStart(2, '0')}T`;
                let previous = -Infinity;
                return orderedTimings.every(key => {
                    const value = day?.timings?.[key];
                    if (typeof value !== 'string' || !value.startsWith(date) ||
                        !/(?:Z|[+-]\d{2}:\d{2})$/.test(value)) return false;
                    const instant = Date.parse(value);
                    if (!Number.isFinite(instant) || instant <= previous) return false;
                    previous = instant;
                    return true;
                });
            })) {
            return res.status(422).json({ error: 'Invalid upstream calendar' });
        }
        // GPS queries can contain a precise location. Keep those responses private.
        if (byCity) res.setHeader('Vercel-CDN-Cache-Control', 'public, s-maxage=900, stale-if-error=86400');
        return res.status(200).json(calendar);
    } catch {
        return res.status(502).json({ error: 'Prayer calendar unavailable' });
    }
};
