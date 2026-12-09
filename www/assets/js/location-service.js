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
    async function get({ refresh = false } = {}) {
        const previous = saved();
        if (!refresh && previous) return previous;
        const result = await current();
        try { localStorage.setItem('gps_prayer_coords', JSON.stringify(result)); } catch {}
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
        if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initTravelSettings, {once:true});
        else initTravelSettings();
    }
    root.ZadLocation = { get, current, saved, valid, errorMessage, hasPermission, syncTravel };
})(window);
