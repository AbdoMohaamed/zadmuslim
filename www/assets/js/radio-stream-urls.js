(() => {
    const stations = window.RADIO_STATIONS_LIST;
    if (!stations?.length) return;
    const defaults = stations.map(({ id, url, backupUrl }) => ({ id, url, backupUrl }));
    const cacheKey = 'zad_radio_stream_urls_v1';
    function isStreamUrl(value) {
        if (typeof value !== 'string' || value.length > 2048) return false;
        try {
            const parsed = new URL(value);
            return parsed.protocol === 'https:' && !parsed.username && !parsed.password;
        } catch { return false; }
    }

    function apply(overrides) {
        for (const [index, station] of stations.entries()) {
            const original = defaults[index];
            if (!original || original.id !== station.id) continue;
            const update = overrides?.[station.id];
            station.url = isStreamUrl(update?.url) ? update.url : original.url;
            station.backupUrl = isStreamUrl(update?.backupUrl) ? update.backupUrl : original.backupUrl;
        }
    }

    window.ZadRadioStreamUrls = { isStreamUrl };
    if (document.getElementById('radio-stream-admin-form')) return;
    try { apply(JSON.parse(localStorage.getItem(cacheKey))); } catch {}
    let listening = false;
    function subscribe() {
        if (listening || window.ZadRadioEmbedded) return;
        const database = window.getFirebaseDb?.();
        if (!database) return;
        listening = true;
        database.ref('radio_streams').on('value', snapshot => {
            const data = snapshot.val();
            apply(data);
            try { localStorage.setItem(cacheKey, JSON.stringify(data)); } catch {}
        }, () => { listening = false; });
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', subscribe, { once: true });
    else subscribe();
    window.addEventListener('online', subscribe);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) subscribe(); });
})();
