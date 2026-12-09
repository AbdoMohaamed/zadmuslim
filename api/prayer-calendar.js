const orderedTimings = ['Fajr', 'Sunrise', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'];
const validMethod = value => typeof value === 'string' && /^(?:[0-9]|1[0-9]|2[0-3])$/.test(value);
const validTune = value => typeof value === 'string' && /^-?\d{1,2}(,-?\d{1,2}){8}$/.test(value);
const settingsCache = new Map();

function readSettings(name) {
    const raw = process.env[name] || '{}';
    const cached = settingsCache.get(name);
    if (cached && cached.raw === raw) return cached.value;
    let parsed = {};
    try {
        const value = JSON.parse(raw);
        if (value && typeof value === 'object' && !Array.isArray(value)) parsed = value;
    } catch {
        parsed = {};
    }
    settingsCache.set(name, { raw, value: parsed });
    return parsed;
}

function upstreamBaseUrl() {
    const raw = (process.env.PRAYER_CALENDAR_UPSTREAM || '').trim();
    if (raw) {
        try {
            const parsed = new URL(raw);
            if (parsed.protocol === 'https:') return parsed.href.replace(/\/+$/, '');
        } catch {}
    }
    return 'https://api.aladhan.com/v1';
}

function firstDefined(values) {
    return values.find(value => value !== undefined);
}

function resolvePolicy({ settings, corrections, byCity, cityKey, country, timeZone, method, automaticMethod }) {
    const defaultSettings = settings.default && typeof settings.default === 'object' ? settings.default : null;
    const timezoneSettings = timeZone && settings.timezones?.[timeZone];
    const countrySettings = byCity && settings.countries?.[country];
    const citySettings = byCity && settings.cities?.[cityKey];
    const chain = [citySettings, countrySettings, timezoneSettings, defaultSettings].filter(Boolean);

    const serverMethod = chain
        .map(item => item.method)
        .find(value => Number.isInteger(value) && validMethod(String(value)));
    const forceMethod = firstDefined(chain.map(item => typeof item.forceMethod === 'boolean' ? item.forceMethod : undefined)) === true;
    const effectiveMethod = serverMethod !== undefined && (forceMethod || method === undefined || automaticMethod === '1')
        ? String(serverMethod) : method;

    const latitudeAdjustmentMethod = chain
        .map(item => item.latitudeAdjustmentMethod)
        .find(value => [1, 2, 3].includes(value));

    const tune = firstDefined([
        ...chain.map(item => validTune(item.tune) ? item.tune : undefined),
        byCity && validTune(corrections[cityKey]) ? corrections[cityKey] : undefined
    ]);

    const allowLocalRenewal = firstDefined(
        chain.map(item => typeof item.localRenewal === 'boolean' ? item.localRenewal : undefined)
    ) !== false;

    return { effectiveMethod, latitudeAdjustmentMethod, tune, allowLocalRenewal };
}

function buildUpstreamUrl({ baseUrl, endpoint, year, month, byCity, city, country, latitude, longitude, timezonestring, school, policy }) {
    const url = new URL(`${baseUrl}/${endpoint}/${year}/${month}`);
    url.searchParams.set('iso8601', 'true');
    for (const [key, value] of Object.entries(byCity ? { city, country } : { latitude, longitude })) {
        url.searchParams.set(key, value);
    }
    if (timezonestring) url.searchParams.set('timezonestring', timezonestring);
    if (policy.effectiveMethod !== undefined) url.searchParams.set('method', policy.effectiveMethod);
    url.searchParams.set('school', school ?? '0');
    if (policy.latitudeAdjustmentMethod !== undefined) {
        url.searchParams.set('latitudeAdjustmentMethod', String(policy.latitudeAdjustmentMethod));
    }
    if (policy.tune !== undefined) {
        url.searchParams.set('tune', policy.tune);
    }
    return url;
}

function isValidCalendar(calendar, year, month) {
    return calendar.code === 200 && Array.isArray(calendar.data) &&
        calendar.data.length === new Date(Date.UTC(Number(year), Number(month), 0)).getUTCDate() &&
        calendar.data.every((day, index) => {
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
        });
}

module.exports = async function handler(req, res) {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Cache-Control', 'no-store');
    if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });

    const { year, month, city, country, latitude, longitude, timezonestring, method, school, automaticMethod } = req.query;
    const byCity = city !== undefined || country !== undefined;
    const validName = value => typeof value === 'string' && /^[\p{L}\p{M}\d .'-]{1,80}$/u.test(value);
    const validCoordinate = (value, limit) => typeof value === 'string' &&
        /^-?\d{1,3}(\.\d{1,12})?$/.test(value) && Math.abs(Number(value)) <= limit;
    if (Object.values(req.query).some(value => typeof value !== 'string') ||
        !/^20\d{2}$/.test(year) || !/^(?:[1-9]|1[0-2])$/.test(month) ||
        (byCity ? !validName(city) || !validName(country) : !validCoordinate(latitude, 90) || !validCoordinate(longitude, 180)) ||
        (method !== undefined && !validMethod(method)) ||
        (automaticMethod !== undefined && automaticMethod !== '1') ||
        (school !== undefined && !/^[01]$/.test(school)) ||
        (timezonestring !== undefined && (typeof timezonestring !== 'string' || !/^[A-Za-z0-9_+/-]{1,80}$/.test(timezonestring)))) {
        return res.status(400).json({ error: 'Invalid prayer calendar request' });
    }

    const endpoint = byCity ? 'calendarByCity' : 'calendar';
    const baseUrl = upstreamBaseUrl();
    const cityKey = byCity ? `${city},${country}` : null;
    const settings = readSettings('PRAYER_CALENDAR_SETTINGS');
    const corrections = readSettings('PRAYER_CITY_CORRECTIONS');
    let policy = resolvePolicy({ settings, corrections, byCity, cityKey, country, timeZone: timezonestring, method, automaticMethod });
    let url = buildUpstreamUrl({ baseUrl, endpoint, year, month, byCity, city, country, latitude, longitude, timezonestring, school, policy });

    try {
        const fetchCalendar = async targetUrl => {
            const upstream = await fetch(targetUrl, { signal: AbortSignal.timeout(5000) });
            if (!upstream.ok) throw new Error('Upstream unavailable');
            return upstream.json();
        };

        let calendar = await fetchCalendar(url);
        if (!isValidCalendar(calendar, year, month)) {
            return res.status(422).json({ error: 'Invalid upstream calendar' });
        }

        // For GPS (or requests without timezonestring), apply server timezone overrides once the zone is known.
        const resolvedZone = calendar.data?.[0]?.meta?.timezone;
        if (typeof resolvedZone === 'string' && resolvedZone && resolvedZone !== timezonestring && settings.timezones?.[resolvedZone]) {
            const nextPolicy = resolvePolicy({ settings, corrections, byCity, cityKey, country, timeZone: resolvedZone, method, automaticMethod });
            const nextUrl = buildUpstreamUrl({ baseUrl, endpoint, year, month, byCity, city, country, latitude, longitude, timezonestring, school, policy: nextPolicy });
            policy = nextPolicy;
            if (nextUrl.href !== url.href) {
                url = nextUrl;
                calendar = await fetchCalendar(url);
                if (!isValidCalendar(calendar, year, month)) {
                    return res.status(422).json({ error: 'Invalid upstream calendar' });
                }
            }
        }

        const zadPolicy = { allowLocalRenewal: policy.allowLocalRenewal };
        if (settings.version !== undefined && settings.version !== null && String(settings.version).trim()) {
            zadPolicy.configVersion = String(settings.version).trim();
        }
        calendar.zadPolicy = zadPolicy;

        // GPS queries can contain a precise location. Keep those responses private.
        if (byCity) res.setHeader('Vercel-CDN-Cache-Control', 'public, s-maxage=900, stale-if-error=86400');
        return res.status(200).json(calendar);
    } catch {
        return res.status(502).json({ error: 'Prayer calendar unavailable' });
    }
};
