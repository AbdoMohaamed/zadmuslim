(function (root) {
    'use strict';
    let pending;
    const valid = (lat, lng) => typeof lat === 'number' && typeof lng === 'number' && Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180;
    function saved() {
        try {
            const p = JSON.parse(localStorage.getItem('gps_prayer_coords'));
            const lat = p?.lat ?? p?.latitude, lng = p?.lng ?? p?.longitude;
            return valid(lat, lng) ? { ...p, lat, lng } : null;
        } catch { return null; }
    }
    function errorMessage(error) {
        if (error?.code === 1 || /denied|permission|OS-PLUG-GLOC-0003/i.test(error?.message || '')) return 'إذن الموقع مرفوض. اسمح بالموقع من إعدادات الهاتف أو اختر المدينة يدويًا.';
        return 'تعذّر تحديد الموقع. فعّل خدمة الموقع في الهاتف وحاول في مكان مفتوح، أو ابحث باسم المدينة.';
    }
    async function locate() {
        let pos;
        if (root.Capacitor?.isNativePlatform?.()) {
            const geo = root.Capacitor.Plugins?.Geolocation;
            if (!geo) throw Error('خدمة الموقع غير متاحة في هذه النسخة.');
            let permission = await geo.checkPermissions();
            const granted = () => permission.location === 'granted' || permission.coarseLocation === 'granted';
            if (!granted()) permission = await geo.requestPermissions();
            if (!granted()) throw Object.assign(Error('Permission denied'), { code: 1 });
            try {
                pos = await geo.getCurrentPosition({ enableHighAccuracy: permission.location === 'granted', timeout: 8000, maximumAge: 60000 });
            } catch (e) {
                if (e?.code === 1) throw e;
                pos = await geo.getCurrentPosition({ enableHighAccuracy: false, timeout: 8000, maximumAge: 300000 });
            }
        } else {
            if (!navigator.geolocation) throw Error('خدمة الموقع غير متاحة في المتصفح.');
            try {
                pos = await new Promise((resolve, reject) => navigator.geolocation.getCurrentPosition(resolve, reject, { enableHighAccuracy: true, timeout: 8000, maximumAge: 60000 }));
            } catch (e) {
                if (e?.code === 1) throw e;
                pos = await new Promise((resolve, reject) => navigator.geolocation.getCurrentPosition(resolve, reject, { enableHighAccuracy: false, timeout: 8000, maximumAge: 300000 }));
            }
        }
        const lat = pos?.coords?.latitude, lng = pos?.coords?.longitude;
        if (!valid(lat, lng)) throw Error('إحداثيات الموقع غير صالحة.');
        const result = { lat, lng, accuracy: pos.coords.accuracy, timestamp: Date.now(), name: 'موقعي المحفوظ (GPS)' };
        return result;
    }
    function current() {
        if (pending) return pending;
        pending = locate().finally(() => { pending = null; });
        return pending;
    }
    async function hasPermission() {
        if (root.Capacitor?.isNativePlatform?.()) {
            const permission = await root.Capacitor.Plugins?.Geolocation?.checkPermissions();
            return permission?.location === 'granted' || permission?.coarseLocation === 'granted';
        }
        if (!navigator.permissions?.query) return null;
        try { return (await navigator.permissions.query({name:'geolocation'})).state === 'granted'; }
        catch { return null; }
    }
    function coordsKey(lat, lng) {
        return Number(lat).toFixed(2) + ',' + Number(lng).toFixed(2);
    }
    function nearestKnownCity(lat, lng) {
        if (!valid(lat, lng)) return '';
        const cities = root.ZadPrayerCities;
        if (!cities || typeof cities !== 'object') return '';
        let best = null, bestDist = Infinity;
        const toRad = d => (d * Math.PI) / 180;
        for (const entry of Object.values(cities)) {
            if (!entry || !valid(entry.lat, entry.lng)) continue;
            const dLat = toRad(entry.lat - lat);
            const dLng = toRad(entry.lng - lng);
            const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat)) * Math.cos(toRad(entry.lat)) * Math.sin(dLng / 2) ** 2;
            const km = 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
            if (km < bestDist) { bestDist = km; best = entry; }
        }
        if (best && bestDist <= 160) {
            return String(best.label || best.city || '').replace(/\s*\([^)]*\)\s*/g, '').trim();
        }
        return '';
    }
    function savedCityName() {
        try {
            const p = saved();
            const cached = (localStorage.getItem('gps_city_name') || '').trim();
            const cachedKey = localStorage.getItem('gps_city_name_coords') || '';
            if (cached && (!p || !cachedKey || cachedKey === coordsKey(p.lat, p.lng))) {
                return cached;
            }
            if (p) {
                const nearby = nearestKnownCity(p.lat, p.lng);
                if (nearby) {
                    try {
                        localStorage.setItem('gps_city_name', nearby);
                        localStorage.setItem('gps_city_name_coords', coordsKey(p.lat, p.lng));
                    } catch {}
                    return nearby;
                }
            }
        } catch {}
        return '';
    }
    let reversePendingKey = '';
    async function resolveCityName(coords) {
        const p = coords && valid(coords.lat, coords.lng) ? coords : saved();
        if (!p) return '';
        const key = coordsKey(p.lat, p.lng);
        // 1. Offline instant fallback from nearest known city
        const existing = (localStorage.getItem('gps_city_name') || '').trim();
        const existingKey = localStorage.getItem('gps_city_name_coords') || '';
        const existingExact = localStorage.getItem('gps_city_name_exact') === '1';
        if (existing && existingKey === key && existingExact) return existing;
        const nearby = nearestKnownCity(p.lat, p.lng);
        if (nearby && (!existing || existingKey !== key)) {
            try {
                localStorage.setItem('gps_city_name', nearby);
                localStorage.setItem('gps_city_name_coords', key);
                localStorage.setItem('gps_city_name_exact', '0');
            } catch {}
            document.dispatchEvent?.(new Event('zad:location-updated'));
            setTimeout(() => { root.NativeAdhanService?.updateWidget?.(); }, 400);
        }
        // 2. Online exact reverse-geocoding for already-granted GPS coordinates
        if (typeof fetch !== 'function' || (typeof navigator !== 'undefined' && navigator.onLine === false)) {
            return existing || nearby || '';
        }
        if (reversePendingKey === key) return existing || nearby || '';
        reversePendingKey = key;
        try {
            const lang = root.ZadI18n?.language || localStorage.getItem('zad_language') || 'ar';
            const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
            const timer = controller ? setTimeout(() => controller.abort(), 5000) : null;
            try {
                const url = `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${encodeURIComponent(p.lat)}&longitude=${encodeURIComponent(p.lng)}&localityLanguage=${encodeURIComponent(lang)}`;
                const res = await fetch(url, controller ? { signal: controller.signal } : undefined);
                if (res && res.ok) {
                    const data = await res.json();
                    const latest = saved();
                    if (!latest || coordsKey(latest.lat, latest.lng) !== key) return '';
                    const picked = String(data?.city || data?.locality || data?.principalSubdivision || '').trim();
                    if (picked) {
                        localStorage.setItem('gps_city_name', picked);
                        localStorage.setItem('gps_city_name_coords', key);
                        localStorage.setItem('gps_city_name_exact', '1');
                        document.dispatchEvent?.(new Event('zad:location-updated'));
                        root.NativeAdhanService?.updateWidget?.();
                        return picked;
                    }
                }
            } finally {
                if (timer) clearTimeout(timer);
            }
        } catch {} finally {
            if (reversePendingKey === key) reversePendingKey = '';
        }
        return (existingKey === key ? existing : '') || nearby || '';
    }
    async function get({ refresh = false } = {}) {
        const previous = saved();
        if (!refresh && previous) return previous;
        const result = await current();
        // A nearby-mosque search must not change the active prayer calendar.
        if (previous && root.requestGPSPosition && localStorage.getItem('selected_prayer_city') === 'gps') return result;
        try { localStorage.setItem('gps_prayer_coords', JSON.stringify(result)); } catch {}
        void resolveCityName(result);
        return result;
    }
    async function syncTravel(prompt = false) {
        if (!root.Capacitor?.isPluginAvailable?.('PrayerTravel')) return;
        const enabled = localStorage.getItem('selected_prayer_city') === 'gps' && localStorage.getItem('zad_travel_updates') === '1';
        return root.Capacitor.Plugins.PrayerTravel.configure({enabled, prompt, method:localStorage.getItem('zad_prayer_method') || '', school:localStorage.getItem('zad_prayer_school') || '0'});
    }
    function initTravelSettings() {
        const travel = document.getElementById('prayer-travel-updates');
        if (!travel || !root.Capacitor?.isPluginAvailable?.('PrayerTravel')) return;
        travel.hidden = false;
        const toggle = travel.querySelector('input');
        const status = travel.querySelector('[role=status]');
        const dialog = travel.querySelector('dialog');
        const citySelect = document.getElementById('zad-city');
        const update = async (prompt = false) => {
            toggle.checked = localStorage.getItem('selected_prayer_city') === 'gps' &&
                localStorage.getItem('zad_travel_updates') === '1';
            const result = await syncTravel(prompt);
            const message = toggle.checked && !result?.authorized
                ? 'اسمح بالموقع دائمًا من إعدادات الهاتف لتحديث الأذان أثناء السفر.' : '';
            status.textContent = root.ZadI18n?.t(message) || message;
        };
        const sync = () => update().catch(console.warn);
        toggle.addEventListener('change', async () => {
            toggle.disabled = true;
            let cityChanged = false;
            try {
                if (toggle.checked) {
                    const accepted = typeof dialog.showModal === 'function'
                        ? await new Promise(resolve => {
                            dialog.returnValue = 'cancel';
                            dialog.addEventListener('close', () => resolve(dialog.returnValue === 'allow'), {once: true});
                            dialog.showModal();
                        })
                        : root.confirm(dialog.querySelector('p').textContent);
                    if (!accepted) { toggle.checked = false; return; }
                    await get({refresh: true});
                    cityChanged = localStorage.getItem('selected_prayer_city') !== 'gps';
                    if (cityChanged) {
                        await root.NativeAdhanService?.cancelPrayerAlarms?.();
                    }
                    localStorage.setItem('selected_prayer_city', 'gps');
                    localStorage.setItem('user_manually_selected_city', 'true');
                    localStorage.setItem('zad_travel_updates', '1');
                    if (citySelect) {
                        if (!Array.from(citySelect.options).some(option => option.value === 'gps')) {
                            citySelect.add(new Option(root.ZadI18n?.t('الموقع الحالي (GPS)') || 'الموقع الحالي (GPS)', 'gps'));
                        }
                        citySelect.value = 'gps';
                    }
                } else {
                    localStorage.removeItem('zad_travel_updates');
                }
                await update(toggle.checked);
                if (toggle.checked && root.Capacitor.getPlatform?.() === 'ios') {
                    const minutes = root.NativeAdhanService?.getNotificationSettings().prePrayerInterval || 5;
                    await root.Capacitor.Plugins.PrayerTravel.remember({minutes});
                }
                if (cityChanged) root.location.assign("services.html#prayer-times");
            } catch (error) {
                toggle.checked = localStorage.getItem('zad_travel_updates') === '1';
                const message = errorMessage(error);
                status.textContent = root.ZadI18n?.t(message) || message;
            } finally {
                toggle.disabled = false;
            }
        });
        citySelect?.addEventListener('change', () => queueMicrotask(sync));
        document.addEventListener('visibilitychange', () => { if (!document.hidden) sync(); });
        sync();
    }
    if (typeof document !== 'undefined') {
        const bootLocation = () => {
            initTravelSettings();
            try {
                if (localStorage.getItem('selected_prayer_city') === 'gps') {
                    const p = saved();
                    if (p) void resolveCityName(p);
                }
            } catch {}
        };
        if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bootLocation, {once:true});
        else bootLocation();
    }
    root.ZadLocation = { get, current, saved, valid, errorMessage, hasPermission, syncTravel, savedCityName, resolveCityName, nearestKnownCity };
})(window);
