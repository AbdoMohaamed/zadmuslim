/* Personal data stays on this device. Backups deliberately exclude credentials,
   GPS coordinates, shared records and cached network responses. */
(function (root) {
    'use strict';
    const homeSlots = {
        hero: 'section.hero', verse: '.home-verse-section', daily_journey: '#home-next-prayer', today: '#home-today',
        quick_services: '#home-services-section', quiz: '#daily-quiz',
        smart_reminder: '#smart-reminder-banner', daily_clip: '#daily-featured-media-card'
    };
    const EXACT = new Set([
        'zad_services_favorites', 'zad_services_recent', 'zad_services_recent_hidden', 'zad_services_reading', 'zad_services_personal_seen',
        'zad_quran_last_read', 'zad_quran_bookmarks', 'mushaf_last_page', 'mushaf_saved_bookmark',
        'golden_quran_theme', 'zad_smart_khatma_plan', 'zad_user_badges_unlocked',
        'zad_khatma_streak_data', 'zad_7days_challenge_progress', 'zad_quick_tasbeeh_count',
        'tasbeeh_lifetime_total', 'zadmuslim-theme', 'sadqah_theme', 'selected_prayer_city',
        'user_manually_selected_city', 'smart_notify_settings', 'zad_enabled_prayers', 'zad_prayer_overrides',
        'zad_prayer_method', 'zad_prayer_school', 'zad_font_size', 'zad_language', 'zad_reading_preferences', 'zad_favorites',
        'zadTasks', 'zad_setup_done', 'spiritual_garden_streak', 'wird_streak_history', 'counter', 'total_dhikr_count',
        'zad_selected_muazzin', 'adhan_sound_enabled', 'smart_notify_configured', 'zad_hijri_offset',
        'zad_zakat_currency', 'zad_zakat_nisab_basis', 'zad_sticky_prayer_notification', 'zad_media_bookmarks', 'zad_media_progress',
        'zad_home_sections', 'zad_home_order', 'zad_adhan_volume', 'zad_pre_prayer_volume', 'zad_show_prayer_images',
        'zadmuslim_active_radio_station', 'zadmuslim_radio_volume', 'zadmuslim_radio_favorites'
    ]);
    const allowed = key => EXACT.has(key) || /^(zad_note_p[1-9]\d{0,2}|zad_memorized_[1-9]\d{0,3}|zad_tasbih_(lifetime_count|today_count|today_date|sound_enabled|haptic_enabled)|azkar_progress_[\w -]+|zad_daily_tasks_[\w-]+|daily_wird_[\w-]+|spiritual_garden_[\w-]+|zad_quran_pages_read_[\w-]+)$/.test(key);
    function makeBackup(storage) {
        const data = {};
        for (let i = 0; i < storage.length; i++) {
            const key = storage.key(i);
            if (allowed(key)) data[key] = storage.getItem(key);
        }
        return { app: 'zad-muslim', version: 1, createdAt: new Date().toISOString(), data };
    }
    function validateBackup(value) {
        if (!value || value.app !== 'zad-muslim' || value.version !== 1 ||
            !value.data || Array.isArray(value.data) || typeof value.data !== 'object') throw Error('ملف النسخة الاحتياطية غير صالح.');
        const entries = Object.entries(value.data);
        if (entries.length > 12000 || JSON.stringify(value).length > 5 * 1024 * 1024) throw Error('حجم النسخة أكبر من الحد المسموح.');
        for (const [key, val] of entries) {
            if (!allowed(key) || typeof val !== 'string' || val.length > 200000) throw Error('الملف يحتوي على بيانات غير مسموح بها.');
            if (['zad_adhan_volume', 'zad_pre_prayer_volume', 'zadmuslim_radio_volume'].includes(key) && (val.trim() === '' || !Number.isFinite(Number(val)) || Number(val) < 0 || Number(val) > 1)) throw Error('مستوى الصوت غير صالح.');
            if (key === 'zad_language' && !['ar','en','ur'].includes(val)) throw Error('لغة غير صالحة.');
            if (key === 'zad_show_prayer_images' && !['0', '1'].includes(val)) throw Error('إعداد صور الصلاة غير صالح.');
            if (/^daily_wird_home_import_\d{4}-\d{2}-\d{2}$/.test(key)) {
                if (!['true', 'false'].includes(val)) throw Error('علامة ورد يومي غير صالحة.');
                continue;
            }
            if (/bookmarks|progress|plan|badges|streak_data|streak_history|last_read|settings|enabled_prayers|favorites|daily_tasks|daily_wird|zadTasks|zad_home_sections|zad_home_order/.test(key)) {
                try {
                    const parsed = JSON.parse(val); if (!parsed || typeof parsed !== 'object') throw Error();
                    if (['zad_quran_bookmarks', 'zad_user_badges_unlocked', 'zad_favorites', 'zadmuslim_radio_favorites'].includes(key) || key.startsWith('daily_wird_')) {
                        if (!Array.isArray(parsed)) throw Error();
                    }
                    if (key === 'zad_quran_bookmarks' && !parsed.every(b => Number.isInteger(b.page) && b.page >= 1 && b.page <= 604 && typeof b.surahName === 'string')) throw Error();
                    if (key === 'zad_quran_last_read' && (!Number.isInteger(parsed.pageNumber) || parsed.pageNumber < 1 || parsed.pageNumber > 604)) throw Error();
                    if (key === 'zad_home_order' && (!Array.isArray(parsed) || parsed.length !== new Set(parsed).size ||
                        !parsed.every(id => typeof id === 'string' && Object.hasOwn(homeSlots,id)))) throw Error();
                    if (key === 'zad_home_sections' && (Array.isArray(parsed) || !Object.values(parsed).every(item => typeof item === 'boolean'))) throw Error();
                }
                catch { throw Error('بيانات غير صالحة في النسخة: ' + key); }
            }
        }
        return entries;
    }
    function restoreBackup(storage, value) {
        const entries = validateBackup(value);
        const previous = entries.map(([key]) => [key, storage.getItem(key)]);
        try { for (const [key, val] of entries) storage.setItem(key, val); }
        catch (e) {
            for (const [key] of entries) storage.removeItem(key);
            for (const [key, val] of previous) if (val !== null) storage.setItem(key, val);
            throw e;
        }
        return entries.length;
    }
    const api = { allowed, makeBackup, validateBackup, restoreBackup };
    if (typeof module !== 'undefined' && module.exports) module.exports = api;
    if (!root.document) return;
    const CACHE = 'zad-downloads-v1';
    const $ = id => (typeof document !== 'undefined' && document ? document.getElementById(id) : null);
    const store = localStorage;
    const standalone = document.body?.dataset.settingsPage === 'true';
    const read = (key, fallback) => { try { return JSON.parse(store.getItem(key)) ?? fallback; } catch { return fallback; } };

    const services = [
        ['quran-khatma', 'المصحف', 'book-quran'],
        ['azkar', 'أذكاري', 'hands-praying'],
        ['tasbeeh', 'السبحة', 'ring'],
        ['seasons', 'مواسم الطاعات', 'calendar-days'],
        ['prayer-times', 'المواقيت', 'mosque'],
        ['islamic-media', 'مقتطفات', 'circle-play'],
        ['zakat-calculator-section', 'الزكاة', 'calculator'],
        ['sadaqa', 'الصدقة', 'heart']
    ];

    const serviceMeta = {
        'quran-khatma': { fi: '📖', icon: 'book-quran', shortTitle: 'المصحف', title: 'المصحف الشريف', desc: 'تلاوة وتدبر ومتابعة الورد والختمة القرآنية' },
        'azkar': { fi: '🤲', icon: 'hands-praying', shortTitle: 'أذكاري', title: 'الأذكار والأدعية', desc: 'حصن المسلم وأذكار الصباح والمساء والأدعية المأثورة' },
        'prayer-times': { fi: '🕌', icon: 'mosque', shortTitle: 'المواقيت', title: 'مواقيت الصلاة', desc: 'تحديد دقيق للمواقيت واتجاه القبلة مع تنبيهات الأذان' },
        'seasons': { icon: 'calendar-days', shortTitle: 'مواسم الطاعات', title: 'مواسم الطاعات والتقويم', desc: 'مواسم الطاعات والتقويم الهجري' },
        'tasbeeh': { fi: '📿', icon: 'ring', shortTitle: 'السبحة', title: 'السبحة', desc: 'تسبيح ذكي مع عداد تفاعلي وأهداف يومية مباركة' },
        'islamic-media': { fi: '🎥', icon: 'circle-play', shortTitle: 'مقتطفات', title: 'مقتطفات', desc: 'محاضرات ودروس وبث إذاعي إسلامي مباشر خاشع' },
        'zakat-calculator-section': { fi: '🪙', icon: 'calculator', shortTitle: 'الزكاة', title: 'حاسبة الزكاة', desc: 'حساب زكاة المال والذهب بسهولة ودقة شرعية' },
        'sadaqa': { fi: '🤍', icon: 'heart', shortTitle: 'الصدقة', title: 'الصدقة الجارية', desc: 'بطاقات دعاء للمتوفى ومشاركة الدعاء' }
    };

    // Routes include tab parameters so related services can be pinned separately.
    const moreShortcuts = [
        ["radio-panel","إذاعات القرآن","radio","استمع لإذاعة القاهرة وباقي المحطات."],
        ["quran-khatma?tab=mushaf&panel=wird","ختمتي ووردي","book-open","حدّد مدة الختمة وتابع صفحات اليوم."],
        ["quran-khatma?tab=khatma","الختمة الجماعية","users","احجز جزءًا وشارك في الختمة."],
        ["qibla-section","بوصلة القبلة","compass","حدّد اتجاه الكعبة بدقة حسب موقعك."],
        ["prayer-guide-section","دليل الصلاة","person-praying","تعلّم الصلاة خطوة بخطوة."],
        ["nearby-mosques-section","المساجد القريبة","location-dot","اعثر على أقرب المساجد من موقعك الحالي."],
        ["azkar?tab=sleep","حصن المسلم","shield-halved","أذكار النوم وبعد الصلاة والرقية الشرعية."],
        ["categorized-duas","الأدعية النبوية والقرآنية","hands-praying","أدعية مصنفة للنسخ والمشاركة."],
        ["mood-compass-section","بوصلة القلوب","heart-pulse","اختر شعورك واقرأ ذكرًا وآيةً تناسب قلبك."],
        ["wall-of-duas","ادعُ لغيرك","hand-holding-heart","اطلب الدعاء لنفسك أو لغيرك، وادعُ لأصحاب الطلبات."],
        ["daily-wird","الورد اليومي","list-check","تابع عباداتك اليومية."],
        ["spiritual-garden","حديقة الحسنات","seedling","شاهد شجرتك تنمو مع الذكر وتلاوة القرآن."],
        ["asmaa-allah","أسماء الله الحسنى","star-and-crescent","تعرّف على الأسماء ومعانيها."],
        ["islamic-stories","قصص الأنبياء والصحابة","scroll","قصص وعِبر مختارة من سير الأنبياء والصحابة."],
        ["islamic-quiz","المسابقة الإسلامية","trophy","٥ أسئلة يومية في القرآن والسنة والسيرة."],
        ["seven-day-challenge","تحدي 7 أيام","fire-flame-curved","خطوة إيمانية بسيطة كل يوم."],
        ["prayers","أدعية الزوار","heart","اكتب دعاءً للمتوفى أو رسالة مواساة لأهله."],
        ["islamic-guide","دليل الجنائز","scale-balanced","دليل أحكام الجنائز والصدقة."]
    ];
    for (const [id,title,icon,desc] of moreShortcuts) {
        services.push([id,title,icon]);
        serviceMeta[id] = {title,shortTitle:title,icon,desc};
    }
    function openRadioShortcut(event) {
        event?.preventDefault();
        event?.stopPropagation();
        const host = window.ZadRadioEmbedded ? parent.ZadRadioHost : window.ZadRadioHost;
        if (host) host.openPanel();
        else document.getElementById('radio-fab-btn')?.click();
    }

    function go(id) {
        if (id === 'radio-panel') { close(); openRadioShortcut(); return; }
        close();
        if (id === 'tasbeeh') {
            (window.zadNavigate || location.assign.bind(location))('services.html#smart-dhikr-panel');
        } else if (id === 'sadaqa') {
            const el = document.getElementById('sadaqa');
            if (el) el.scrollIntoView({ behavior: 'smooth' });
            else (window.zadNavigate || location.assign.bind(location))('index.html#sadaqa');
        } else {
            (window.zadNavigate || location.assign.bind(location))('services.html#' + id);
        }
    }

    let lastFocus;

    function scrollCardTop(modal) {
        const card = modal?.querySelector('.modal-card');
        if (card) {
            if (typeof card.scrollTo === 'function') {
                try { card.scrollTo({ top: 0, behavior: 'smooth' }); } catch (_) { card.scrollTop = 0; }
            } else {
                card.scrollTop = 0;
            }
        }
    }

    function showNotificationsView() {
        const alerts = $('notif-view-alerts');
        const settings = $('notif-view-settings');
        if (settings) settings.style.display = 'none';
        if (alerts) alerts.style.display = 'block';

        scrollCardTop($('notifications-modal'));
    }

    async function showSettingsView(section) {
        if (standalone) {
            if (section === 'downloads') { await listDownloads(); $('zad-downloads')?.scrollIntoView({ block: 'start' }); }
            return;
        }
        const modal = $('notifications-modal');
        if (modal) modal.classList.add('open');
        const alerts = $('notif-view-alerts');
        const settings = $('notif-view-settings');
        if (alerts) alerts.style.display = 'none';
        if (settings) settings.style.display = 'block';


        const statusEl = $('zad-tools-status');
        if (statusEl) statusEl.textContent = '';
        syncFavoriteCheckboxes();
        const targetTab = section === 'downloads' ? 'downloads' : (section === 'backup' ? 'backup' : (section === 'report' ? 'report' : 'setup'));
        settings?.querySelectorAll('.zad-tab-btn').forEach(b => b.classList.toggle('active', b.dataset.tab === targetTab));
        settings?.querySelectorAll('.zad-tab-panel').forEach(p => p.style.display = p.dataset.tab === targetTab ? 'block' : 'none');
        await refreshNotifications();
        if (targetTab === 'downloads') await listDownloads();
        scrollCardTop(modal);
    }

    function close() {
        const modal = $('notifications-modal');
        if (modal) modal.classList.remove('open');
        if (typeof root.closeNotificationsModal === 'function') root.closeNotificationsModal();

        showNotificationsView();
        lastFocus?.focus();
    }

    async function open(section) {
        lastFocus = document.activeElement;
        await showSettingsView(section);
    }

    function status(text, targetId = 'zad-tools-status') {
        const el = $(targetId) || $('zad-tools-status');
        if (el) { el.setAttribute('role','status');el.setAttribute('aria-live','polite');el.textContent = text; }
    }

    function applyFont() {
        document.documentElement.removeAttribute('data-reading-size');
        root.ZadReadingSettings?.refresh();
    }

    function hasCurrentPrayerTimes() {
        const meta = read('zad_prayer_verified', null);
        return Boolean(meta && meta.date === new Date().toLocaleDateString('en-CA') &&
            meta.city === store.getItem('selected_prayer_city') && meta.method === (store.getItem('zad_prayer_method') || '') &&
            meta.school === (store.getItem('zad_prayer_school') || '0'));
    }
    async function refreshNotifications() {
        const box = $('zad-notification-state');
        if (!box) return;
        const tr = value => root.ZadI18n?.t(value) || value;
        const status = value => tr(({granted:'مسموح',denied:'مرفوض؛ غيّره من إعدادات المتصفح',default:'لم يُطلب بعد',prompt:'لم يُطلب بعد','prompt-with-rationale':'لم يُطلب بعد'})[value] || value || 'غير مدعوم في هذا المتصفح');
        let message = tr('الإذن:') + ' ' + status(root.Notification?.permission);
        const native = root.Capacitor?.Plugins?.LocalNotifications;
        if (root.Capacitor?.isNativePlatform() && native) {
            try {
                const permission = await native.checkPermissions();
                const pending = await native.getPending();
                const dates = pending.notifications.map(n => ({ ...n, at: new Date(n.schedule?.at) })).filter(n => n.at > new Date()).sort((a,b) => a.at - b.at);
                message = tr('إذن الهاتف:') + ' ' + status(permission.display) + '. ' + tr('التذكير المحلي القادم:') + ' ' + (dates.length ? dates[0].at.toLocaleString(root.ZadI18n?.locale() || 'ar-EG') : tr('لا توجد تذكيرات محلية مجدولة'));
                if (root.Capacitor?.getPlatform?.() === 'android') message += '. ' + tr('أذان Android يُدار أيضًا بواسطة منبّه الصلاة الأصلي.');
                if (native.checkExactNotificationSetting) {
                    const exact = await native.checkExactNotificationSetting();
                    message += '. ' + tr('إذن الموعد الدقيق:') + ' ' + status(exact.exact_alarm);
                }
            } catch { message = tr('تعذّر قراءة حالة تنبيهات الهاتف.'); }
        } else {
            message += '. ' + tr('تنبيهات الصلاة في الويب لا تُضمن عند إغلاق المتصفح.');
        }
        box.textContent = message + ' ' + tr(hasCurrentPrayerTimes() ? 'مواقيت اليوم محدّثة.' : 'مواقيت اليوم لم تُؤكد بعد؛ اتصل بالإنترنت وحدّث المدينة.');
    }
    root.addEventListener('zad:language-change', refreshNotifications);

    async function testNotification() {
        const native = root.Capacitor?.Plugins?.LocalNotifications;
        if (root.Capacitor?.isNativePlatform() && native) {
            const permission = await native.requestPermissions();
            if (permission.display !== 'granted') throw Error('اسمح بالإشعارات من إعدادات الهاتف.');
            await native.schedule({ notifications: [{ id: 990001, title: 'زاد المسلم', body: 'تنبيه تجريبي', schedule: { at: new Date(Date.now() + 5000) } }] });
            status('تمت جدولة تجربة بعد ٥ ثوانٍ. تحقق من وصولها على الجهاز.');
        } else {
            if (!root.Notification) throw Error('الإشعارات غير مدعومة.');
            if (await Notification.requestPermission() !== 'granted') throw Error('لم يتم منح إذن الإشعارات.');
            const reg = await navigator.serviceWorker?.getRegistration();
            if (reg) await reg.showNotification('زاد المسلم', { body: 'تنبيه تجريبي', icon: 'assets/icon-192.png' });
            else new Notification('زاد المسلم', { body: 'تنبيه تجريبي' });
            status('أُرسل التنبيه التجريبي إلى المتصفح.');
        }
        await refreshNotifications();
    }

    let downloadAbort;
    function urlsFor(kind) {
        if (kind === 'pages') return Array.from({ length: 604 }, (_, i) => new URL(`assets/quran-pages/${String(i + 1).padStart(3, '0')}.svg`, location.href).href);
        if (kind === 'tafsir') return Array.from({ length: 604 }, (_, i) => `https://api.alquran.cloud/v1/page/${i + 1}/ar.muyassar`);
        const surah = Number($('zad-audio-surah').value);
        if (!Number.isInteger(surah) || surah < 1 || surah > 114) throw Error('اختر سورة صحيحة.');
        return [`https://server8.mp3quran.net/afs/${String(surah).padStart(3, '0')}.mp3`];
    }

    async function download(kind) {
        if (downloadAbort) throw Error('انتظر اكتمال التنزيل الحالي أو أوقفه.');
        if (!('caches' in root)) throw Error('التنزيل يحتاج إلى متصفح يدعم التخزين الآمن.');
        downloadAbort = new AbortController();
        const stopBtn = $('zad-stop-download');
        if (stopBtn) stopBtn.hidden = false;
        let completed = 0;
        try {
            const cache = await caches.open(CACHE), urls = urlsFor(kind);
            for (const url of urls) {
                if (downloadAbort.signal.aborted) throw new DOMException('Aborted', 'AbortError');
                if (!(await cache.match(url))) {
                    const response = await fetch(url, { signal: downloadAbort.signal, cache: 'no-store' });
                    if (!response.ok || response.type === 'opaque') throw Error('تعذّر تنزيل أحد الملفات. يمكنك المحاولة مجددًا لاستكمال الناقص.');
                    if (kind === 'tafsir') {
                        const json = await response.clone().json();
                        if (!Array.isArray(json?.data?.ayahs) || !json.data.ayahs.length) throw Error('لم تتوفر بيانات التفسير لهذه الصفحة.');
                    }
                    if (kind === 'pages' && !(await response.clone().text()).includes('<svg')) throw Error('ملف صفحة المصحف غير صالح.');
                    await cache.put(url, response);
                }
                completed++;
                status(`جاري التنزيل: ${completed} / ${urls.length} — يمكنك إيقافه واستكماله لاحقًا.`);
            }
            await navigator.storage?.persist?.();
            status('اكتمل التنزيل. الموارد محفوظة على هذا الجهاز.');
        } catch (e) {
            status(e.name === 'AbortError' ? 'توقف التنزيل؛ الملفات المكتملة محفوظة ويمكن استكماله.' : e.message);
        } finally {
            downloadAbort = null;
            if (stopBtn) stopBtn.hidden = true;
            await listDownloads();
        }
    }

    async function listDownloads() {
        document.dispatchEvent(new Event('zad:downloads-changed'));
        const box = $('zad-download-list');
        if (!box) return;
        box.replaceChildren();
        if (!('caches' in root)) { box.textContent = 'التخزين غير مدعوم.'; return; }
        const cache = await caches.open(CACHE), requests = await cache.keys();
        const groups = new Map();
        for (const req of requests) {
            const kind = req.url.includes('/quran-pages/') ? 'pages' : req.url.includes('/ar.muyassar') ? 'tafsir' : req.url;
            if (!groups.has(kind)) groups.set(kind, []);
            groups.get(kind).push(req);
        }
        if (!requests.length) box.textContent = 'لا توجد تنزيلات محفوظة بعد. البث المباشر والخدمات السحابية تحتاج إلى الإنترنت.';
        for (const [kind, files] of groups) {
            let bytes = 0;
            for (const req of files) bytes += (await (await cache.match(req)).blob()).size;
            const row = document.createElement('p'), label = document.createElement('span'), remove = document.createElement('button');
            label.textContent = `${kind === 'pages' ? 'صفحات المصحف' : kind === 'tafsir' ? 'التفسير الميسر' : 'تلاوة السورة ' + kind.match(/(\d+)\.mp3/)?.[1]}: ${files.length} ملف — ${(bytes / 1048576).toFixed(1)} م.ب `;
            remove.className = 'btn outline'; remove.textContent = 'حذف التنزيل';
            remove.onclick = async () => {
                if (downloadAbort) return status('أوقف التنزيل أولاً.');
                if (!confirm('حذف هذه الملفات المنزّلة؟ تقدّمك في القراءة سيظل محفوظًا.')) return;
                for (const req of files) await cache.delete(req);
                await listDownloads(); status('تم حذف التنزيل.');
            };
            row.append(label, remove); box.append(row);
        }
    }

    const defaultFavorites = ['quran-khatma', 'azkar', 'tasbeeh', 'seasons'];
    function getFavorites() {
        const saved = read('zad_favorites', null);
        const valid = Array.isArray(saved) ? [...new Set(saved)].filter(id => services.some(s => s[0] === id)) : [];
        return valid.length ? valid : defaultFavorites;
    }
    function setFavorites(ids) {
        if (!ids.length) { status('احتفظ باختصار واحد على الأقل.'); syncFavoriteCheckboxes(); return false; }
        store.setItem('zad_favorites', JSON.stringify(ids));
        syncFavoriteCheckboxes(); renderFavorites();
        status('تم تحديث اختصاراتك.');
        return true;
    }
    function renderSettingsShortcuts() {
        const grid = $('settings-shortcuts-grid');
        if (!grid) return;
        const active = getFavorites(); grid.replaceChildren();
        services.forEach(([id, name, icon]) => {
            const card = document.createElement('button');
            card.type = 'button'; card.className = 'settings-fav-card' + (active.includes(id) ? ' active' : '');
            card.dataset.id = id; card.setAttribute('aria-pressed', String(active.includes(id)));
            const meta = serviceMeta[id];
            const iconHtml = (icon === 'ring' || id === 'tasbeeh') ? '<span aria-hidden="true">📿</span>' : '<i class="fa-solid fa-' + icon + '" aria-hidden="true"></i>';
            card.innerHTML = '<span class="settings-fav-icon">' + iconHtml + '</span><span class="settings-fav-info"><span class="settings-fav-name"></span><span class="settings-fav-desc"></span></span><span class="settings-fav-check" aria-hidden="true">✓</span>';
            card.querySelector('.settings-fav-name').textContent = meta?.title || name;
            card.querySelector('.settings-fav-desc').textContent = meta?.desc || '';
            card.onclick = () => {
                const selected = getFavorites();
                if (setFavorites(selected.includes(id) ? selected.filter(x => x !== id) : [...selected, id])) {
                    const feedback = $('settings-shortcuts-feedback');
                    if (feedback) {
                        feedback.style.display = 'block';
                        feedback.innerHTML = '<i class="fa-solid fa-circle-check"></i> تم حفظ وتحديث اختصاراتك في الصفحة الرئيسية فوراً ✨';
                        clearTimeout(root._zadShortcutsFeedbackTimer);
                        root._zadShortcutsFeedbackTimer = setTimeout(() => { feedback.style.display = 'none'; }, 2500);
                    }
                }
            };
            grid.append(card);
        });
    }
    function syncFavoriteCheckboxes() {
        const selected = getFavorites();
        const container = $('zad-favorite-choices');
        if (container) {
            container.querySelectorAll('input[type=checkbox]').forEach(input => {
                input.checked = selected.includes(input.value);
            });
        }
    }

    function initShortcutEditor() {
        const editor = $('shortcut-editor');
        if (!editor) return;
        const list = $('shortcut-list');
        const search = $('shortcut-search');
        const normalize = str => str.trim().toLowerCase().replace(/[أإآ]/g,'ا').replace(/[ًٌٍَُِّْـ]/g,'');
        function filterOptions() {
            const query = normalize(search.value);
            for (const row of list.querySelectorAll('[data-shortcut]')) {
                row.hidden = !normalize(row.textContent+' '+serviceMeta[row.dataset.shortcut].title).includes(query);
            }
            for(const h of list.querySelectorAll('h3')) h.hidden=!!query;
            list.querySelector('[role=status]')?.remove();
            if (!list.querySelector('[data-shortcut]:not([hidden])')) {
                const status=document.createElement('p');
                status.setAttribute('role','status');
                status.textContent='لا توجد نتائج مطابقة';
                list.append(status);
            }
        }
        search.oninput=filterOptions;
        const trigger = document.querySelector('.home-shortcuts-customize-link');
        const text = (ar,en,ur) => document.documentElement.lang === 'en' ? en : document.documentElement.lang === 'ur' ? ur : ar;
        let draft;
        function draw(focusId, action) {
            const available = services.map(([id]) => id).filter(id => !draft.includes(id));
            list.replaceChildren();
            function heading(title) {
                const h = document.createElement('h3');
                h.textContent = title;
                list.append(h);
            }
            heading(text('على الرئيسية','On your home page','ہوم پر'));
            for (const id of [...draft, ...available]) {
                if (id === available[0]) heading(text('اختصارات أخرى','More shortcuts','مزید شارٹ کٹس'));
                const index = draft.indexOf(id);
                const meta = serviceMeta[id];
                const row = document.createElement('div');
                row.dataset.shortcut = id;
                const name = root.ZadI18n?.t(meta.shortTitle) || meta.shortTitle;
                row.innerHTML = '<i aria-hidden="true" class="fa-solid fa-' + meta.icon + '"></i><span></span>';
                row.querySelector('span').textContent = name;
                function control(key,icon,label,disabled,change) {
                    const btn = document.createElement('button');
                    btn.type = 'button';
                    btn.dataset.action = key;
                    btn.disabled = disabled;
                    btn.setAttribute('aria-label', label + ' ' + name);
                    btn.innerHTML = '<i aria-hidden="true" class="fa-solid fa-' + icon + '"></i>';
                    btn.onclick = () => { change(); search.value=''; draw(id,key); };
                    row.append(btn);
                }
                if (index >= 0) {
                    const move = to => { draft.splice(index,1); draft.splice(to,0,id); };
                    control('up','arrow-up',text('تقديم','Move up','اوپر کریں'),index === 0,()=>move(index-1));
                    control('down','arrow-down',text('تأخير','Move down','نیچے کریں'),index === draft.length-1,()=>move(index+1));
                    control('remove','minus',text('إزالة','Remove','ہٹائیں'),draft.length === 1,()=>draft.splice(index,1));
                } else {
                    control('add','plus',text('إضافة','Add','شامل کریں'),false,()=>draft.push(id));
                }
                list.append(row);
                if (id === focusId) {
                    const btn = row.querySelector('[data-action="'+action+'"]:enabled') || row.querySelector('button:enabled');
                    btn?.focus({preventScroll:true});
                    row.scrollIntoView?.({block:'nearest'});
                }
            }
        }
        trigger.onclick = () => {
            search.value='';
            draft = [...getFavorites()];
            draw();
            editor.showModal();
            list.scrollTop = 0;
        };
        $('shortcut-reset').onclick = () => { search.value=''; draft = [...defaultFavorites]; draw(); list.scrollTop = 0; };
        $('shortcut-cancel').onclick = () => editor.close();
        $('shortcut-save').onclick = () => { if (setFavorites(draft)) editor.close(); };
        editor.addEventListener('close',()=>trigger.focus({preventScroll:true}));
    }
    function renderFavorites() {
        renderSettingsShortcuts();
        const favoriteIds = getFavorites();
        const listToRender = favoriteIds.map(id => services.find(s => s[0] === id));

        // 1. تحديث شبكة اختصارات الصفحة الرئيسية في التطبيق
        const webGrid = document.querySelector('.features.quick-access-grid');
        if (webGrid) {
            webGrid.replaceChildren();
            const count = listToRender.length;
            webGrid.style.setProperty('--shortcut-columns', count === 5 || count === 6 ? 3 : Math.min(count, 4));
            listToRender.forEach(([id, name, iconClass]) => {
                const meta = serviceMeta[id] || { fi: '✨', icon: iconClass || 'star', shortTitle: name, title: name, desc: 'الوصول السريع إلى قسم ' + name };
                const card = document.createElement('a');
                card.className = 'feature home-quick-card';
                card.href = id === 'tasbeeh' ? 'services.html#smart-dhikr-panel' : (id === 'sadaqa' ? '#sadaqa' : 'services.html#' + id + (id === 'quran-khatma' ? '?tab=mushaf' : ''));
                card.dataset.service = id;
                if (id === 'radio-panel') {
                    card.href = '#radio-panel';
                    card.onclick = openRadioShortcut;
                }
                const iconName = meta.icon || iconClass || 'star';
                const tasbihSvg = '<svg class="tasbih-vector-icon" viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true"><circle cx="12" cy="4" r="2"/><circle cx="16.4" cy="5.8" r="1.85"/><circle cx="18.8" cy="9.8" r="1.85"/><circle cx="17.6" cy="14.3" r="1.85"/><circle cx="14.5" cy="17.2" r="1.7"/><circle cx="9.5" cy="17.2" r="1.7"/><circle cx="6.4" cy="14.3" r="1.85"/><circle cx="5.2" cy="9.8" r="1.85"/><circle cx="7.6" cy="5.8" r="1.85"/><rect x="11.15" y="17.8" width="1.7" height="3.2" rx="0.85"/><path d="M10.4 22.3c.5-1.1 1.1-1.6 1.6-1.6s1.1.5 1.6 1.6h-3.2z"/></svg>';
                const iconHtml = (iconName === 'ring' || id === 'tasbeeh') ? tasbihSvg : `<i class="fa-solid fa-${iconName}" aria-hidden="true"></i>`;
                card.innerHTML = `
                    <div class="home-quick-icon-box">
                        ${iconHtml}
                    </div>
                    <span class="home-quick-title">${meta.shortTitle || meta.title || name}</span>
                `;
                webGrid.appendChild(card);
            });
        }

        // 3. تحديث الحاويات في أي مكان يحمل .zad-favorite-links (مثل تاب المزيد)
        document.querySelectorAll('.zad-favorite-links').forEach(container => {
            container.replaceChildren();
            listToRender.forEach(([id, name, icon]) => {
                const btn = document.createElement('button');
                btn.className = 'btn outline';
                btn.type = 'button';
                if (icon === 'ring' || id === 'tasbeeh') {
                    const glyph = document.createElement('span');
                    glyph.textContent = '📿 ';
                    glyph.setAttribute('aria-hidden', 'true');
                    btn.append(glyph, document.createTextNode(name));
                } else {
                    const glyph = document.createElement('i');
                    glyph.className = 'fa-solid fa-' + icon + ' text-gold';
                    glyph.setAttribute('aria-hidden', 'true');
                    btn.append(glyph, document.createTextNode(' ' + name));
                }
                btn.onclick = (e) => { e.preventDefault(); go(id); };
                container.append(btn);
            });
        });
    }

    const HOME_SECTIONS = [
        {
            id: 'hero',
            name: 'بنر الترحيب الرئيسي',
            desc: 'التحية والتاريخ الهجري والميلادي',
            icon: 'fa-sun'
        },
        {
            id: 'today', name: 'ملخص اليوم', desc: 'آخر صفحة في المصحف وتقدم ورد اليوم', icon: 'fa-book-open'
        },
        {
            id: 'verse', name: 'آية اليوم', desc: 'آية متجددة مع التلاوة والمشاركة', icon: 'fa-book-quran'
        },
        {
            id: 'quiz', name: 'سؤال اليوم', desc: 'سؤال يومي لاختبار معلوماتك', icon: 'fa-circle-question'
        },
        {
            id: 'smart_reminder',
            name: 'التذكير الذكي',
            desc: 'أذكار وأدعية مناسبة للوقت الحالي',
            icon: 'fa-bell'
        },
        {
            id: 'daily_journey',
            name: 'بطاقة الصلاة القادمة',
            desc: 'مواقيت الصلوات الخمس والعدّاد التنازلي',
            icon: 'fa-calendar-check'
        },
        {
            id: 'daily_clip',
            name: 'موعظة اليوم',
            desc: 'مقطع إيماني متجدد يومياً',
            icon: 'fa-film'
        },
        {
            id: 'quick_services',
            name: 'الوصول السريع للخدمات',
            desc: 'القرآن، الأذكار، القبلة، والخدمات المفضلة',
            icon: 'fa-table-cells'
        }
    ];

    function getHomeSectionsConfig() {
        try {
            const raw = store.getItem('zad_home_sections');
            return raw ? JSON.parse(raw) : {};
        } catch {
            return {};
        }
    }

    function isHomeSectionVisible(id) {
        const config = getHomeSectionsConfig();
        return config[id] !== false;
    }

    function setHomeSectionVisible(id, visible) {
        const config = getHomeSectionsConfig();
        config[id] = !!visible;
        try {
            store.setItem('zad_home_sections', JSON.stringify(config));
        } catch (_) {}
        applyHomeSectionsVisibility();
        try {
            document.dispatchEvent(new CustomEvent('zad:home-sections-updated', { detail: config }));
        } catch (_) {}
    }

    function resetAllHomeSections() {
        try {
            store.removeItem('zad_home_sections');
            store.removeItem('zad_home_order');
        } catch (_) {}
        applyHomeSectionsVisibility();
        try {
            document.dispatchEvent(new CustomEvent('zad:home-sections-updated', { detail: {} }));
        } catch (_) {}
    }

    const todayTasks = ['fajr','quran','morning_azkar','evening_azkar','dhuha_witr','sleep_azkar','prophet_salawat','charity_good'];
    let todayTimer;
    function refreshToday() {
        if (!$('home-today')) return;
        const now = new Date();
        const day = [now.getFullYear(), now.getMonth()+1, now.getDate()].map(n => String(n).padStart(2,'0')).join('-');
        const tasks = read('daily_wird_' + day);
        const done = new Set(Array.isArray(tasks) ? tasks : []);
        const legacy = read('zadTasks');
        if (legacy?.date === day && !store.getItem('daily_wird_home_import_' + day)) {
            if (legacy.tasks?.morning) done.add('morning_azkar');
            if (legacy.tasks?.evening) done.add('evening_azkar');
            if (legacy.tasks?.quran) done.add('quran');
        }
        const selection = read('daily_wird_selection');
        const chosen = todayTasks.filter(task => Array.isArray(selection) && selection.includes(task));
        const active = chosen.length ? chosen : todayTasks;
        const count = active.filter(task => done.has(task)).length;
        const pct = Math.round(count * 100 / active.length);
        const last = read('zad_quran_last_read');
        const page = last?.pageNumber;
        const valid = Number.isInteger(page) && page > 0 && page <= 604;
        const lang = document.documentElement.lang;
        const t = (ar,en,ur) => lang === 'en' ? en : lang === 'ur' ? ur : ar;
        const number = n => n.toLocaleString(lang || 'ar');
        const reading = $('today-reading');
        reading.href = 'services.html#quran-khatma?tab=mushaf' + (valid ? '&page=' + page : '');
        reading.querySelector('strong').textContent = valid ? t('تابع القراءة','Continue reading','پڑھنا جاری رکھیں') : t('قراءة القرآن','Read Quran','قرآن پڑھیں');
        const name = typeof last?.surahName === 'string' && lang !== 'en' ? last.surahName + ' · ' : '';
        $('today-page').textContent = valid ? name + t('ص ','Page ','صفحہ ') + number(page) : t('افتح المصحف','Open Mushaf','مصحف کھولیں');
        $('today-tasks').querySelector('strong').textContent = t('وردي اليومي','Daily goals','روزانہ کے اعمال');
        $('today-count').textContent = count === active.length ? t('اكتمل ورد اليوم','All done','مکمل') :
            number(count) + t(' من ',' of ',' / ') + number(active.length) + t(' مهام',' tasks',' اعمال');
        $('today-ring').textContent = pct + '%';
        $('today-ring').style.setProperty('--done', pct + '%');
        clearTimeout(todayTimer);
        todayTimer = setTimeout(refreshToday, new Date(now.getFullYear(), now.getMonth(), now.getDate()+1) - now + 100);
    }

    function homeOrder() {
        const saved = read('zad_home_order', []);
        const ids = Object.keys(homeSlots);
        return [...new Set([...(Array.isArray(saved) ? saved.filter(id => ids.includes(id)) : []), ...ids])];
    }

    function applyHomeSectionsVisibility() {
        const home = $('home');
        if (home) {
            const order = homeOrder();
            if (home.dataset.order !== order.join(',')) {
                let anchor = $('home-empty-sections-notice');
                for (const id of order.slice().reverse()) {
                    const node = home.querySelector(homeSlots[id]);
                    if (!node) continue;
                    let next = node.nextElementSibling;
                    while (next?.tagName === 'SCRIPT') next = next.nextElementSibling;
                    if (next !== anchor) home.insertBefore(node, anchor);
                    anchor = node;
                }
                home.dataset.order = order.join(',');
            }
        }
        const config = getHomeSectionsConfig();
        const isVisible = id => config[id] !== false;

        // 1. Hero
        const heroEl = document.querySelector('section.hero');
        if (heroEl) heroEl.style.setProperty('display', isVisible('hero') ? 'flex' : 'none', 'important');
        const verseSection = document.querySelector('.home-verse-section');
        if (verseSection) verseSection.style.setProperty('display', isVisible('verse') ? 'flex' : 'none', 'important');
        const today = $('home-today');
        if (today) {
            today.hidden = !isVisible('today');
            if (!today.hidden) refreshToday();
        }
        const quiz = $('daily-quiz');
        if (quiz) quiz.classList.toggle('home-disabled', !isVisible('quiz') && location.hash !== '#daily-quiz' && !new URLSearchParams(location.search).has('quiz'));

        // 2. Smart Reminder
        const reminderEl = $('smart-reminder-banner');
        if (reminderEl) {
            if (!isVisible('smart_reminder')) {
                reminderEl.dataset.reminderDisabled = 'true';
                reminderEl.style.display = 'none';
            } else if (reminderEl.dataset.reminderDisabled === 'true') {
                delete reminderEl.dataset.reminderDisabled;
                window.initSmartTimelyReminders?.();
            }
        }

        const nextPrayerPanel = $('home-next-prayer');
        if (nextPrayerPanel) nextPrayerPanel.style.display = isVisible('daily_journey') ? '' : 'none';

        // 5. Smart Khatma
        const khatmaSlot = $('smart-khatma-dashboard-slot');
        if (khatmaSlot) khatmaSlot.style.display = isVisible('smart_khatma') ? '' : 'none';


        // 7. Daily Clip
        const clipCard = $('daily-featured-media-card');
        if (clipCard) clipCard.style.display = isVisible('daily_clip') ? '' : 'none';

        // 8. Quick Services
        const homeServices = $('home-services-section');
        const sVis = isVisible('quick_services');
        if (homeServices) {
            homeServices.style.display = sVis ? '' : 'none';
        } else {
            const sHead = $('services');
            const sGrid = document.querySelector('.features.quick-access-grid');
            const sBtn = document.querySelector('.explore-all-btn')?.closest('div');
            if (sHead) sHead.style.display = sVis ? '' : 'none';
            if (sGrid) sGrid.style.display = sVis ? '' : 'none';
            if (sBtn) sBtn.style.display = sVis ? '' : 'none';
        }

        // Empty notice if all sections are hidden
        const emptyNotice = $('home-empty-sections-notice');
        if (emptyNotice) {
            const allHidden = HOME_SECTIONS.every(s => !isVisible(s.id));
            emptyNotice.style.display = allHidden ? 'block' : 'none';
        }
    }

    function renderHomeSectionsSettings() {
        const grid = $('home-sections-toggle-grid');
        if (!grid) return;
        const config = getHomeSectionsConfig();

        const order = homeOrder();
        if (grid.dataset.order === order.join(',') && grid.children.length === HOME_SECTIONS.length) {
            grid.querySelectorAll('.settings-home-section-card').forEach(card => {
                const id = card.dataset.sectionId;
                const visible = config[id] !== false;
                card.classList.toggle('active', visible);
                card.setAttribute('aria-checked', String(visible));
                const pill = card.querySelector('.home-toggle-pill');
                if (pill) {
                    pill.innerHTML = `<i class="fa-solid ${visible ? 'fa-check' : 'fa-xmark'}"></i> <span>${visible ? 'ظاهر' : 'مخفي'}</span>`;
                }
            });
            return;
        }

        grid.replaceChildren();

        grid.dataset.order = order.join(',');
        function move(id, position) {
            const updated = order.filter(key => key !== id);
            updated.splice(position, 0, id);
            store.setItem('zad_home_order', JSON.stringify(updated));
            renderHomeSectionsSettings();
            grid.querySelector('[data-section-id="' + id + '"]')?.focus({preventScroll:true});
        }

        order.forEach((id, index) => {
            const sec = HOME_SECTIONS.find(item => item.id === id);
            const visible = config[sec.id] !== false;
            const card = document.createElement('button');
            card.type = 'button';
            card.className = 'settings-home-section-card' + (visible ? ' active' : '');
            card.dataset.sectionId = sec.id;
            card.setAttribute('role', 'switch');
            card.setAttribute('aria-checked', String(visible));

            card.innerHTML = `
                <div class="settings-home-section-icon">
                    <i class="fa-solid ${sec.icon}"></i>
                </div>
                <div class="settings-home-section-info">
                    <div class="settings-home-section-title">${sec.name}</div>
                    <div class="settings-home-section-desc">${sec.desc}</div>
                </div>
                <div class="settings-home-section-toggle">
                    <span class="home-toggle-pill">
                        <i class="fa-solid ${visible ? 'fa-check' : 'fa-xmark'}"></i>
                        <span>${visible ? 'ظاهر' : 'مخفي'}</span>
                    </span>
                </div>
            `;

            card.onclick = () => {
                const currentConfig = getHomeSectionsConfig();
                const current = currentConfig[sec.id] !== false;
                const next = !current;
                setHomeSectionVisible(sec.id, next);
                renderHomeSectionsSettings();

                const feedback = $('home-sections-feedback');
                if (feedback) {
                    feedback.style.display = 'block';
                    feedback.innerHTML = `<i class="fa-solid fa-circle-check"></i> تم ${next ? 'إظهار' : 'إخفاء'} قسم "${sec.name}" فوراً ✨`;
                    clearTimeout(root._zadHomeSectionsFeedbackTimer);
                    root._zadHomeSectionsFeedbackTimer = setTimeout(() => { feedback.style.display = 'none'; }, 2500);
                }
            };

            const row = document.createElement('div');
            row.className = 'home-sort-row';
            row.draggable = true;
            row.dataset.slot = id;
            row.ondragstart = event => event.dataTransfer.setData('text/plain', id);
            row.ondragover = event => event.preventDefault();
            row.ondrop = event => {
                event.preventDefault();
                const source = event.dataTransfer.getData('text/plain');
                if (order.includes(source) && source !== id) move(source, index);
            };
            const controls = document.createElement('div');
            controls.className = 'home-sort-controls';
            for (const step of [-1, 1]) {
                const button = document.createElement('button');
                button.type = 'button';
                button.disabled = !order[index + step];
                const lang = document.documentElement.lang;
                const label = lang === 'en' ? ['Move up','Move down'] : lang === 'ur' ? ['اوپر','نیچے'] : ['نقل لأعلى','نقل لأسفل'];
                button.setAttribute('aria-label', label[step < 0 ? 0 : 1] + ' · ' + sec.name);
                button.innerHTML = '<i aria-hidden="true" class="fa-solid fa-chevron-' + (step < 0 ? 'up' : 'down') + '"></i>';
                button.onclick = () => move(id, index + step);
                controls.append(button);
            }
            row.append(card, controls);
            grid.append(row);
        });

        const resetBtn = $('btn-reset-home-sections');
        if (resetBtn && !resetBtn.dataset.bound) {
            resetBtn.dataset.bound = 'true';
            resetBtn.onclick = () => {
                resetAllHomeSections();
                renderHomeSectionsSettings();
                const feedback = $('home-sections-feedback');
                if (feedback) {
                    feedback.style.display = 'block';
                    feedback.innerHTML = '<i class="fa-solid fa-circle-check"></i> تم إظهار جميع أقسام الصفحة الرئيسية بنجاح ✨';
                    clearTimeout(root._zadHomeSectionsFeedbackTimer);
                    root._zadHomeSectionsFeedbackTimer = setTimeout(() => { feedback.style.display = 'none'; }, 2500);
                }
            };
        }
    }

    function init() {
        initShortcutEditor();
        applyFont();
        const tapSound = $('zad-tap-sound');
        if (tapSound) {
            const syncTapSound = () => { tapSound.checked = store.getItem('zad_tasbih_sound_enabled') !== 'false'; };
            syncTapSound();
            tapSound.addEventListener('change', () => store.setItem('zad_tasbih_sound_enabled', String(tapSound.checked)));
            root.addEventListener('pageshow', syncTapSound);
            root.addEventListener('storage', event => {
                if (event.key === 'zad_tasbih_sound_enabled' || event.key === null) syncTapSound();
            });
        }
        if (standalone) {
            if (!root.Capacitor?.isNativePlatform?.() && navigator.serviceWorker) {
                navigator.serviceWorker.register('./sw.js').catch(() => status('تعذّر تجهيز القراءة بدون إنترنت؛ أعد المحاولة عند الاتصال.'));
            }
            let destination = 'index.html';
            let destTitle = 'الرئيسية';
            try {
                const ref = new URL(document.referrer);
                if (ref.origin === location.origin && /\/(index|services)\.html$/.test(ref.pathname)) {
                    destination = ref.pathname.split('/').pop();
                    if (destination === 'services.html') destTitle = 'الخدمات';
                }
            } catch {}
            if ($('btn-settings-back')) {
                $('btn-settings-back').href = destination;
                const label = $('btn-settings-back').querySelector('span');
                if (label) label.textContent = destTitle;
            }
            if ($('settings-open-notifications')) $('settings-open-notifications').href = destination + '?panel=notifications';
        }

        // 1. إعداد النافذة الموحدة داخل notifications-modal (للصفحات الأخرى فقط)
        const notifModal = $('notifications-modal');
        const modalCard = notifModal?.querySelector('.modal-card');

        if (!standalone && modalCard) {
            let alertsView = $('notif-view-alerts');
        if (modalCard && !alertsView) {
            alertsView = document.createElement('div');
            alertsView.id = 'notif-view-alerts';
            const closeBtn = $('btn-close-notifications-modal');
            const nodesToMove = [...modalCard.childNodes].filter(n => n !== closeBtn);
            nodesToMove.forEach(n => alertsView.appendChild(n));
            modalCard.appendChild(alertsView);
        }

        if (alertsView && !alertsView.querySelector('#btn-switch-to-settings')) {
            const wrap = document.createElement('div');
            wrap.style.cssText = 'margin-top: 12px; padding-top: 10px; border-top: 1px dashed rgba(255,255,255,0.12); display: flex; flex-direction: column; gap: 8px;';

            const row = document.createElement('div');
            row.style.cssText = 'display: flex; gap: 8px; align-items: center; justify-content: space-between; flex-wrap: wrap;';

            const switchBtn = document.createElement('button');
            switchBtn.type = 'button';
            switchBtn.className = 'btn btn-outline zad-open-tools';
            switchBtn.id = 'btn-switch-to-settings';
            switchBtn.innerHTML = '<i class="fa-solid fa-sliders text-gold"></i> <span>تخصيص الإعدادات والتنزيلات</span>';
            switchBtn.onclick = () => showSettingsView();

            const fullPageLink = document.createElement('a');
            fullPageLink.href = 'settings.html';
            fullPageLink.className = 'btn btn-outline';
            fullPageLink.style.cssText = 'text-decoration: none; font-size: 0.8rem; padding: 6px 12px;';
            fullPageLink.innerHTML = '<i class="fa-solid fa-up-right-from-square text-gold"></i> <span>صفحة الإعدادات الشاملة</span>';

            row.append(switchBtn, fullPageLink);
            wrap.appendChild(row);
            alertsView.appendChild(wrap);
        }

        let settingsView = $('notif-view-settings');
        if (modalCard && !settingsView) {
            settingsView = document.createElement('div');
            settingsView.id = 'notif-view-settings';
            settingsView.style.display = 'none';
            settingsView.innerHTML = `
              <div class="zad-notif-settings-header">
                <button type="button" id="btn-back-to-notifications" class="zad-back-btn">
                  <i class="fa-solid fa-arrow-right"></i>
                  <span>العودة للإشعارات</span>
                </button>
                <h3 class="modal-title" style="margin: 0; font-size: 1.15rem; color: var(--text-primary);">
                  <i class="fa-solid fa-sliders text-gold"></i> إعداداتك وبياناتك
                </h3>
              </div>

              <nav class="zad-tools-tabs" role="tablist">
                <button type="button" class="zad-tab-btn active" data-tab="setup"><i class="fa-solid fa-gear"></i> العامة والمواقيت</button>
                <button type="button" class="zad-tab-btn" data-tab="downloads"><i class="fa-solid fa-cloud-arrow-down"></i> التنزيلات</button>
                <button type="button" class="zad-tab-btn" data-tab="backup"><i class="fa-solid fa-database"></i> النسخ والاحتياط</button>
                <button type="button" class="zad-tab-btn" data-tab="report"><i class="fa-solid fa-flag"></i> ملاحظة أو خطأ</button>
              </nav>

              <p id="zad-tools-status" role="status" aria-live="polite"></p>

              <div class="zad-tools-body">
                <!-- 1. التبويب الأول: العامة والمواقيت -->
                <section id="zad-setup" class="zad-tab-panel" data-tab="setup">
                  <h3><i class="fa-solid fa-mosque"></i> تخصيص المواقيت والواجهة</h3>
                  <p>اختر مدينتك وطريقة الحساب الفقهية المناسبة لك وحجم الخط:</p>

                  <div class="zad-form-grid">
                    <div class="zad-form-group">
                      <label for="zad-city"><i class="fa-solid fa-location-dot text-gold"></i> المدينة:</label>
                      <select id="zad-city"></select>
                    </div>

                    <div class="zad-form-group">
                      <label for="zad-method"><i class="fa-solid fa-calculator text-gold"></i> طريقة الحساب الفقهية:</label>
                      <select id="zad-method">
                        <option value="">تلقائي حسب المدينة</option>
                        <option value="4">أم القرى (مكة المكرمة والخليج)</option>
                        <option value="5">الهيئة المصرية العامة للمساحة</option>
                        <option value="3">رابطة العالم الإسلامي</option>
                        <option value="2">أمريكا الشمالية (ISNA)</option>
                        <option value="7">معهد الجيوفيزياء (طهران)</option>
                        <option value="8">منطقة الخليج</option>
                        <option value="9">وزارة الأوقاف والشؤون الإسلامية (الكويت)</option>
                        <option value="10">وزارة الأوقاف (قطر)</option>
                        <option value="13">رئاسة الشؤون الدينية (تركيا)</option>
                      </select>
                    </div>

                    <div class="zad-form-group">
                      <label for="zad-school"><i class="fa-solid fa-scale-balanced text-gold"></i> حساب صلاة العصر:</label>
                      <select id="zad-school">
                        <option value="0">الجمهور (الشافعي، المالكي، الحنبلي)</option>
                        <option value="1">المذهب الحنفي</option>
                      </select>
                    </div>

                    <p><a class="btn outline" href="settings.html#settings-reading-section">الخط والقراءة</a></p>
                  </div>

                  <fieldset id="zad-favorite-choices">
                    <legend><i class="fa-solid fa-star text-gold"></i> اختصاراتك المفضلة في الصفحة الرئيسية</legend>
                    <div class="zad-chips-container"></div>
                  </fieldset>

                  <div class="zad-feature-card" style="margin-top: 10px;">
                    <div class="zad-feature-card-header">
                      <span class="zad-feature-card-title"><i class="fa-solid fa-bell text-gold"></i> حالة الأذان والتنبيهات</span>
                    </div>
                    <p id="zad-notification-state" style="font-size: 0.8rem; margin: 0; color: var(--text-muted);"></p>
                    <div style="display: flex; gap: 8px; flex-wrap: wrap; margin-top: 6px;">
                      <button type="button" class="btn outline" id="zad-config-notifications" style="font-size: 0.78rem; padding: 4px 10px;">
                        <i class="fa-solid fa-sliders text-gold"></i> تخصيص الأذان والمنبهات
                      </button>
                      <button type="button" class="btn outline" id="zad-test-notification" style="font-size: 0.78rem; padding: 4px 10px;">
                        <i class="fa-solid fa-flask text-gold"></i> تجربة تنبيه
                      </button>
                      <button type="button" class="btn outline" id="zad-refresh-notifications" style="font-size: 0.78rem; padding: 4px 10px;">
                        <i class="fa-solid fa-arrows-rotate text-gold"></i> تحديث الحالة
                      </button>
                    </div>
                  </div>

                  <div style="margin-top: 14px;">
                    <button type="button" class="btn solid btn-block" id="zad-save-settings" style="width: 100%; font-size: 0.95rem; padding: 10px;">
                      <i class="fa-solid fa-check"></i> حفظ اختياراتي ✨
                    </button>
                  </div>
                </section>

                <!-- 2. التبويب الثاني: التنزيلات بدون إنترنت -->
                <section id="zad-downloads" class="zad-tab-panel" data-tab="downloads" style="display: none;">
                  <h3><i class="fa-solid fa-cloud-arrow-down"></i> التنزيل للقراءة والاستماع أوفلاين</h3>
                  <p>نزّل ما تحتاجه ليعمل التطبيق بكامل كفاءته حتى بدون اتصال بالإنترنت:</p>

                  <div class="zad-feature-card" style="background: rgba(14, 102, 84, 0.18); border-color: rgba(115, 211, 171, 0.35);">
                    <div class="zad-feature-card-header">
                      <span class="zad-feature-card-title"><i class="fa-solid fa-circle-check text-gold" style="color: #10B981;"></i> المصحف الشريف (٦٠٤ صفحة)</span>
                      <span style="background: rgba(16, 185, 129, 0.2); color: #73D3AB; border: 1px solid rgba(16, 185, 129, 0.4); padding: 3px 10px; border-radius: 9999px; font-size: 0.74rem; font-weight: 700;">مضمّن في نسخة الهاتف؛ نزّله أولاً على الويب</span>
                    </div>
                    <p class="zad-feature-card-desc" style="color: var(--text-primary, #F3F8F4);">صفحات المصحف مضمّنة في نسخة الهاتف. في المتصفح استخدم زر التنزيل قبل القراءة بدون إنترنت.</p>
                    <button type="button" class="btn outline" data-download="pages" >تنزيل صفحات المصحف</button>
                  </div>

                  <div class="zad-feature-card">
                    <div class="zad-feature-card-header">
                      <span class="zad-feature-card-title"><i class="fa-solid fa-book-open text-gold"></i> التفسير الميسر</span>
                      <button type="button" class="btn outline" data-download="tafsir"><i class="fa-solid fa-download"></i> تنزيل التفسير</button>
                    </div>
                    <p class="zad-feature-card-desc">تنزيل تفسير آيات القرآن الكريم الميسر لجميع الصفحات.</p>
                  </div>

                  <div class="zad-feature-card">
                    <div class="zad-feature-card-header">
                      <span class="zad-feature-card-title"><i class="fa-solid fa-headphones text-gold"></i> تلاوة سورة كاملة بصوت العفاسي</span>
                    </div>
                    <div style="display: flex; gap: 8px; align-items: center; flex-wrap: wrap;">
                      <label style="flex: 1; min-width: 140px; margin: 0;">اختر السورة:
                        <select id="zad-audio-surah" style="margin-top: 4px;">
                          <option value="1">1. الفاتحة</option>
                          <option value="18">18. الكهف</option>
                          <option value="36">36. يس</option>
                          <option value="55">55. الرحمن</option>
                          <option value="56">56. الواقعة</option>
                          <option value="67" selected>67. الملك</option>
                          <option value="112">112. الإخلاص</option>
                          <option value="113">113. الفلق</option>
                          <option value="114">114. الناس</option>
                        </select>
                      </label>
                      <button type="button" class="btn outline" data-download="audio" style="margin-top: auto;">
                        <i class="fa-solid fa-download"></i> تنزيل السورة
                      </button>
                    </div>
                  </div>

                  <div style="display: flex; gap: 8px; flex-wrap: wrap; margin: 12px 0 6px;">
                    <button type="button" class="btn outline" id="zad-list-downloads">
                      <i class="fa-solid fa-hard-drive text-gold"></i> عرض الملفات المنزلة والمساحة
                    </button>
                    <button type="button" class="btn btn-danger-outline" id="zad-stop-download" hidden>
                      <i class="fa-solid fa-stop"></i> إيقاف التنزيل
                    </button>
                  </div>
                  <div id="zad-download-list"></div>
                </section>

                <!-- 3. التبويب الثالث: النسخ الاحتياطي -->
                <section id="zad-backup-section" class="zad-tab-panel" data-tab="backup" style="display: none;">
                  <h3><i class="fa-solid fa-database"></i> النسخ الاحتياطي لتقدمك الإيماني</h3>
                  <p>احفظ ختماتك، علامات القراءة، الملاحظات، وسجل أذكارك في ملف آمن لنقله لأي جهاز آخر:</p>
                  <p id="zad-backup-status" role="status" aria-live="polite"></p>

                  <div class="zad-feature-card">
                    <div class="zad-feature-card-header">
                      <span class="zad-feature-card-title"><i class="fa-solid fa-file-export text-gold"></i> تصدير نسخة احتياطية</span>
                      <button type="button" class="btn solid" id="zad-export-backup">
                        <i class="fa-solid fa-download"></i> حفظ ملف النسخة
                      </button>
                    </div>
                    <p class="zad-feature-card-desc">يحفظ تقدمك وملاحظاتك وتفضيلاتك، ولا يشمل كلمات المرور أو الموقع الدقيق أو الملفات الصوتية المنزّلة.</p>
                  </div>

                  <div class="zad-feature-card">
                    <div class="zad-feature-card-header">
                      <span class="zad-feature-card-title"><i class="fa-solid fa-file-import text-gold"></i> استرجاع نسخة سابقة</span>
                    </div>
                    <p class="zad-feature-card-desc">اختر ملف نسخة احتياطية محفوظة لاسترجاع تقدمك السابق على هذا الجهاز:</p>
                    <div style="margin-top: 6px;">
                      <label style="cursor: pointer; display: block; margin: 0;">
                        <span class="btn outline" style="width: 100%; display: flex; align-items: center; justify-content: center; gap: 6px;">
                          <i class="fa-solid fa-folder-open text-gold"></i> اختيار ملف النسخة (.json)
                        </span>
                        <input id="zad-import-backup" type="file" accept=".json,application/json" style="display: none;">
                      </label>
                    </div>
                  </div>
                </section>

                <!-- 4. التبويب الرابع: إبلاغ عن خطأ بالمحتوى -->
                <section id="zad-report-section" class="zad-tab-panel" data-tab="report" style="display: none;">
                  <h3><i class="fa-solid fa-flag"></i> الإبلاغ عن خطأ أو اقتراح تصويب</h3>
                  <p>جزاك الله خيراً على تنبيهنا لأي خطأ طباعي أو لغوي؛ يسعدنا مراجعته وتصويبه فوراً:</p>

                  <label for="zad-report-location"><i class="fa-solid fa-map-pin text-gold"></i> موضع الخطأ:
                    <input id="zad-report-location" maxlength="200" placeholder="مثال: سورة البقرة، آية ٢٥٥">
                  </label>

                  <label for="zad-report-text"><i class="fa-solid fa-pen-to-square text-gold"></i> تفاصيل الخطأ أو الملاحظة:
                    <textarea id="zad-report-text" maxlength="3000" rows="3" placeholder="اكتب التصويب المقترح أو الملاحظة بالتفصيل..."></textarea>
                  </label>

                  <div style="margin-top: 12px;">
                    <button type="button" class="btn solid btn-block" id="zad-send-report" style="width: 100%;">
                      <i class="fa-solid fa-envelope"></i> فتح البلاغ في تطبيق البريد للإرسال
                    </button>
                  </div>
                </section>
              </div>


            `;
            modalCard.appendChild(settingsView);
        }
    }

        // 3. ربط أزرار التنقل والتبديل
        const backBtn = $('btn-back-to-notifications');
        if (backBtn) backBtn.onclick = showNotificationsView;

        const configNotifBtn = $('zad-config-notifications');
        if (configNotifBtn) configNotifBtn.onclick = showNotificationsView;

        const closeNotifBtn = $('btn-close-notifications-modal');
        if (closeNotifBtn) closeNotifBtn.addEventListener('click', close);



        document.querySelectorAll('.zad-tab-btn').forEach(btn => {
            btn.onclick = () => {
                const tab = btn.dataset.tab;
                document.querySelectorAll('.zad-tab-btn').forEach(b => b.classList.toggle('active', b === btn));
                document.querySelectorAll('.zad-tab-panel').forEach(p => p.style.display = p.dataset.tab === tab ? 'block' : 'none');
                if (tab === 'downloads') listDownloads().catch(e => status(e.message));
            };
        });

        const testNotifBtn = $('zad-test-notification');
        if (testNotifBtn) testNotifBtn.onclick = () => testNotification().catch(e => status(e.message));

        const refreshNotifBtn = $('zad-refresh-notifications');
        if (refreshNotifBtn) refreshNotifBtn.onclick = refreshNotifications;

        const listDlBtn = $('zad-list-downloads');
        if (listDlBtn) listDlBtn.onclick = () => listDownloads().catch(e => status(e.message));

        document.querySelectorAll('[data-download]').forEach(btn => {
            btn.onclick = () => download(btn.dataset.download).catch(e => status(e.message));
        });

        const stopDlBtn = $('zad-stop-download');
        if (stopDlBtn) stopDlBtn.onclick = () => downloadAbort?.abort();

        // 4. خيارات المدن والمواقيت والخط
        const cities = $('select-prayer-city');
        const zadCity = $('zad-city');
        if (zadCity) {
            const cityOptions = root.ZadPrayerCities || {};
            zadCity.replaceChildren();
            Object.entries(cityOptions).forEach(([key, config]) => zadCity.add(new Option(config.label || config.city, key)));
            if (store.getItem('selected_prayer_city') === 'gps') {
                const gpsResolved = (store.getItem('gps_city_name') || root.ZadLocation?.savedCityName?.() || '').trim();
                zadCity.add(new Option(gpsResolved ? `${gpsResolved} (GPS)` : 'الموقع الحالي (GPS)', 'gps'));
            }
            zadCity.value = store.getItem('selected_prayer_city') || 'Cairo';
            if (!zadCity.value) zadCity.selectedIndex = 0;
            zadCity.addEventListener('change', () => {
                store.setItem('selected_prayer_city', zadCity.value);
                if (zadCity.value !== 'gps') store.removeItem('zad_travel_updates');
                root.ZadLocation?.syncTravel?.().catch(console.warn);
                store.setItem('user_manually_selected_city', 'true');
                if (cities) cities.value = zadCity.value;
                if (typeof root.fetchPrayerTimes === 'function') root.fetchPrayerTimes(zadCity.value);
                status('تم حفظ وتطبيق المدينة فوراً ✨');
            });
        }

        const zadMethod = $('zad-method');
        if (zadMethod) {
            zadMethod.value = store.getItem('zad_prayer_method') || '';
            zadMethod.addEventListener('change', () => {
                store.setItem('zad_prayer_method', zadMethod.value);
                root.ZadLocation?.syncTravel?.().catch(console.warn);
                if (zadCity && typeof root.fetchPrayerTimes === 'function') root.fetchPrayerTimes(zadCity.value);
                status('تم حفظ وتطبيق طريقة الحساب فوراً ✨');
            });
        }

        const zadSchool = $('zad-school');
        if (zadSchool) {
            zadSchool.value = store.getItem('zad_prayer_school') || '0';
            zadSchool.addEventListener('change', () => {
                store.setItem('zad_prayer_school', zadSchool.value);
                root.ZadLocation?.syncTravel?.().catch(console.warn);
                if (zadCity && typeof root.fetchPrayerTimes === 'function') root.fetchPrayerTimes(zadCity.value);
                status('تم حفظ وتطبيق المذهب فوراً ✨');
            });
        }

        const zadFont = $('zad-font');
        if (zadFont) {
            zadFont.value = store.getItem('zad_font_size') || 'normal';
            zadFont.addEventListener('change', () => {
                store.setItem('zad_font_size', zadFont.value);
                applyFont();
                status('تم تطبيق حجم النصوص العامة فوراً ✨');
            });
        }

        const zadHijri = $('zad-hijri-offset');
        if (zadHijri) {
            zadHijri.value = store.getItem('zad_hijri_offset') || '0';
            zadHijri.addEventListener('change', () => {
                store.setItem('zad_hijri_offset', zadHijri.value);
                if (typeof root.adjustHijriOffset === 'function') {
                    root.adjustHijriOffset(0);
                }
                status('تم ضبط وتطبيق تعديل التاريخ الهجري فوراً 🌙');
            });
        }

        // 5. اختصاراتك المفضلة في الصفحة الرئيسية مع التحديث اللحظي
        const selected = getFavorites();
        const chipContainer = $('zad-favorite-choices')?.querySelector('.zad-chips-container') || $('zad-favorite-choices');
        if (chipContainer) {
            chipContainer.replaceChildren();
            services.forEach(([id, name, icon]) => {
                const label = document.createElement('label'), input = document.createElement('input');
                label.className = 'zad-chip-item';
                input.type = 'checkbox';
                input.value = id;
                input.checked = selected.includes(id);
                input.onchange = () => {
                    const checked = [...chipContainer.querySelectorAll('input:checked')].map(el => el.value);
                    setFavorites(checked);
                };
                const glyph = document.createElement('i');
                glyph.className = 'fa-solid fa-' + (icon || 'star') + ' text-gold';
                label.append(input, glyph, document.createTextNode(' ' + name));
                chipContainer.append(label);
            });
        }

        const saveSettingsBtn = $('zad-save-settings');
        if (saveSettingsBtn) {
            saveSettingsBtn.onclick = async () => {
                const previousPrayerPrefs = ['selected_prayer_city', 'zad_prayer_method', 'zad_prayer_school'].map(k => store.getItem(k)).join('|');
                if (zadCity) {
                    store.setItem('selected_prayer_city', zadCity.value);
                    store.setItem('user_manually_selected_city', 'true');
                    if (cities) cities.value = zadCity.value;

                }
                if (zadMethod) store.setItem('zad_prayer_method', zadMethod.value);
                if (zadSchool) store.setItem('zad_prayer_school', zadSchool.value);
                root.ZadLocation?.syncTravel?.().catch(console.warn);
                if (zadFont) store.setItem('zad_font_size', zadFont.value);
                if (zadHijri) store.setItem('zad_hijri_offset', zadHijri.value);
                store.setItem('zad_setup_done', '1');
                applyFont();
                const changedPrayerPrefs = previousPrayerPrefs !== ['selected_prayer_city', 'zad_prayer_method', 'zad_prayer_school'].map(k => store.getItem(k)).join('|');
                if (zadCity && typeof root.fetchPrayerTimes === 'function') root.fetchPrayerTimes(zadCity.value);
                else if (changedPrayerPrefs) {
                    store.removeItem('zad_prayer_verified');
                    try {
                        await root.Capacitor?.Plugins?.AdhanNative?.cancelAllAlarms?.();
                        const local = root.Capacitor?.Plugins?.LocalNotifications;
                        const pending = await local?.getPending();
                        const prayerAlarms = pending?.notifications?.filter(n => n.id < 70000) || [];
                        if (prayerAlarms.length) await local.cancel({ notifications: prayerAlarms });
                    } catch { status('حُفظت الإعدادات. افتح لوحة المواقيت لتحديث تنبيهات الهاتف.'); return; }
                }
                renderFavorites();
                status(standalone ? 'تم حفظ اختياراتك وتطبيقها بنجاح ✨' : 'تم حفظ اختياراتك.');
                refreshNotifications();
            };
        }

        const resetSettingsBtn = $('zad-reset-settings');
        if (resetSettingsBtn) {
            resetSettingsBtn.onclick = () => {
                if (!confirm('هل تريد استعادة الإعدادات الافتراضية للتطبيق؟ (لن يتم حذف علامات قراءة المصحف أو أذكارك المحفوظة)')) return;
                store.removeItem('selected_prayer_city');
                store.removeItem('zad_travel_updates');
                root.ZadLocation?.syncTravel?.().catch(console.warn);
                store.removeItem('user_manually_selected_city');
                store.removeItem('zad_prayer_method');
                store.removeItem('zad_prayer_school');
                store.removeItem('zad_font_size');
                store.removeItem('zad_language');
                store.removeItem('zad_reading_preferences');
                for (const group of ['azkar','hadith']) { store.removeItem('zad_reading_font_'+group); store.removeItem('zad_reading_font_'+group+'_options'); }
                store.removeItem('zad_hijri_offset');
                store.removeItem('zadmuslim-theme');
                store.removeItem('zad_favorites');
                status('تمت استعادة الإعدادات الافتراضية بنجاح.');
                setTimeout(() => location.reload(), 600);
            };
        }

        const exportBtn = $('zad-export-backup');
        if (exportBtn) {
            exportBtn.onclick = async () => {
                try {
                    const backup = makeBackup(store);
                    validateBackup(backup);
                    const fileName = `zad-backup-${new Date().toISOString().slice(0,10)}.json`;
                    if (root.Capacitor?.isNativePlatform?.() && ['android', 'ios'].includes(root.Capacitor.getPlatform?.())) {
                        const plugin = root.Capacitor.Plugins?.BackupFiles;
                        if (!plugin?.saveBackup) throw Error('حدّث التطبيق لحفظ ملف النسخة على الهاتف.');
                        exportBtn.disabled = true;
                        status('اختر مكان حفظ ملف النسخة الاحتياطية.', 'zad-backup-status');
                        const result = await plugin.saveBackup({ fileName, content: JSON.stringify(backup, null, 2) });
                        if (result?.cancelled) status('تم إلغاء حفظ النسخة؛ بياناتك لم تتغير.', 'zad-backup-status');
                        else if (result?.saved) status('تم حفظ ملف النسخة الاحتياطية بنجاح ✨', 'zad-backup-status');
                        else throw Error('لم يؤكد الهاتف حفظ الملف.');
                        return;
                    }
                    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
                    const url = URL.createObjectURL(blob), link = document.createElement('a');
                    link.href = url; link.download = fileName;
                    document.body.appendChild(link);
                    link.click();
                    link.remove();
                    setTimeout(() => URL.revokeObjectURL(url), 30000); status('تم تجهيز النسخة الاحتياطية للتحميل بنجاح ✨', 'zad-backup-status');
                } catch (error) { status('تعذّر تجهيز النسخة الاحتياطية: ' + error.message, 'zad-backup-status'); }
                finally { exportBtn.disabled = false; }
            };
        }

        const importInput = $('zad-import-backup');
        if (importInput) {
            importInput.onchange = async e => {
                try {
                    const file = e.target.files[0]; if (!file) return;
                    if (file.size > 5 * 1024 * 1024) throw Error('الملف أكبر من ٥ م.ب.');
                    const data = JSON.parse(await file.text()), entries = validateBackup(data);
                    if (!confirm(`استرجاع ${entries.length} إعداد وسجل؟ ستُستبدل القيم المطابقة ثم يُعاد فتح التطبيق.`)) return;
                    restoreBackup(store, data); location.reload();
                } catch (err) { status('تعذّر الاسترجاع: ' + err.message, 'zad-backup-status'); }
                finally { e.target.value = ''; }
            };
        }

        const sendReportBtn = $('zad-send-report');
        if (sendReportBtn) {
            sendReportBtn.onclick = async () => {
                const detail = $('zad-report-text')?.value.trim();
                if (!detail) return status('اكتب تفاصيل الخطأ أو الملاحظة أولاً.');
                const loc = $('zad-report-location')?.value?.trim() || '';

                status('جاري إرسال البلاغ إلى لوحة تحكم المسؤول...');
                const payload = {
                    location: loc,
                    details: detail,
                    page: location.pathname + location.hash,
                    platform: (root.Capacitor?.isNativePlatform?.() ? root.Capacitor.getPlatform?.() : 'web') || 'web',
                    userAgent: navigator.userAgent || '',
                    createdAt: new Date().toISOString(),
                    timestamp: Date.now(),
                    status: 'new'
                };

                try {
                    let sent = false;
                    if (root.firebase?.database) {
                        try {
                            await root.firebase.database().ref('user_reports').push({
                                ...payload,
                                timestamp: root.firebase.database.ServerValue ? root.firebase.database.ServerValue.TIMESTAMP : Date.now()
                            });
                            sent = true;
                        } catch (_) {}
                    }
                    if (!sent) {
                        const res = await fetch('https://sadqah-jaddi-default-rtdb.firebaseio.com/user_reports.json', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify(payload)
                        });
                        if (!res.ok) throw Error('تعذّر الاتصال بخادم البلاغات.');
                    }
                    if ($('zad-report-text')) $('zad-report-text').value = '';
                    if ($('zad-report-location')) $('zad-report-location').value = '';
                    status('جزاك الله خيراً، تم إرسال البلاغ إلى لوحة تحكم الإدارة بنجاح وستتم مراجعته وتصويبه فوراً ✨');
                } catch (err) {
                    const text = `الموضع: ${loc}\nالصفحة: ${location.pathname}${location.hash}\nالتفاصيل: ${detail}`;
                    location.href = 'mailto:abdelrahman.developer@gmail.com?subject=' + encodeURIComponent('بلاغ محتوى — زاد المسلم') + '&body=' + encodeURIComponent(text);
                    status('تم تحويل البلاغ إلى تطبيق البريد الإلكتروني.');
                }
            };
        }

        // إضافة لوحة إعدادات تاب المزيد في التطبيق
        document.querySelectorAll('.zad-open-tools').forEach(btn => btn.onclick = () => open().catch(e => status(e.message)));
        document.querySelectorAll('.zad-open-downloads').forEach(btn => btn.onclick = () => open('downloads').catch(e => status(e.message)));

        // تغليف فتح التنبيهات لضمان البدء بشاشة الإشعارات دائماً
        const origOpenNotif = root.openNotificationsModal;
        root.openNotificationsModal = function() {
            showNotificationsView();
            if (typeof origOpenNotif === 'function') origOpenNotif();
            else $('notifications-modal')?.classList.add('open');
        };

        renderFavorites();
        renderHomeSectionsSettings();
        applyHomeSectionsVisibility();
        if (standalone) refreshNotifications();
        if (!standalone && new URLSearchParams(location.search).get('panel') === 'notifications') root.openNotificationsModal();
        window.addEventListener('pageshow', event => {
            renderFavorites(); syncFavoriteCheckboxes(); applyFont();
            renderHomeSectionsSettings(); applyHomeSectionsVisibility();
            if (event.persisted && typeof root.fetchPrayerTimes === 'function') root.fetchPrayerTimes(store.getItem('selected_prayer_city') || 'Cairo');
        });
        document.addEventListener('visibilitychange', () => {
            if (document.visibilityState === 'visible') {
                renderFavorites(); syncFavoriteCheckboxes(); applyFont();
                renderHomeSectionsSettings(); applyHomeSectionsVisibility();
            }
        });
        document.addEventListener('zad:prayer-updated', () => {
            const settings = $('notif-view-settings');
            if (settings && settings.style.display !== 'none') refreshNotifications();
        });
        document.addEventListener('zad:home-sections-updated', () => {
            applyHomeSectionsVisibility();
            renderHomeSectionsSettings();
        });

        if ($('home-today')) {
            window.addEventListener('zad:language-change', refreshToday);
            window.addEventListener('focus', refreshToday);
        }
        window.addEventListener('storage', (e) => {
            if (!e.key || e.key === 'zad_quran_last_read' || e.key === 'zadTasks' || e.key.startsWith('daily_wird_')) refreshToday();
            if (e.key === 'zad_favorites') { renderFavorites(); syncFavoriteCheckboxes(); }
            if (e.key === 'zad_font_size') applyFont();
            if (e.key === 'zad_home_sections' || e.key === 'zad_home_order') { applyHomeSectionsVisibility(); renderHomeSectionsSettings(); }
            if (['selected_prayer_city','zad_prayer_method','zad_prayer_school'].includes(e.key) && typeof root.fetchPrayerTimes === 'function') root.fetchPrayerTimes(store.getItem('selected_prayer_city') || 'Cairo');
        });
    }

    function revealHomeDestination() {
        if (!document.getElementById('home')) return;
        const id = location.hash.slice(1).split('?')[0];
        if (id === 'daily' || id === 'daily-wird') {
            (window.zadNavigate || location.replace.bind(location))('services.html#daily-wird');
            return;
        }
        if (id === 'smart-dhikr-panel') {
            (window.zadNavigate || location.replace.bind(location))('services.html#smart-dhikr-panel');
            return;
        }
        if (id === 'sadaqa' && typeof window.showModal === 'function') {
            history.replaceState(history.state, '', location.pathname + location.search);
            window.showModal('sadaqa');
            return;
        }
        if (!['home','services'].includes(id)) return;
        const target = document.getElementById(id);
        if (!target) return;
        for (let el=target; el && el!==document.body; el=el.parentElement) {
            if (el.style.display === 'none') el.style.removeProperty('display');
        }
        target.scrollIntoView({block:'start'});
    }
    window.addEventListener('hashchange', revealHomeDestination);
    document.addEventListener('click', event => {
        const link=event.target.closest?.('a[href^="#"]');
        if (link && link.hash===location.hash) revealHomeDestination();
    });
    if (document.readyState==='loading') document.addEventListener('DOMContentLoaded', revealHomeDestination);
    else revealHomeDestination();

    root.ZadHomeSections = {
        HOME_SECTIONS,
        getHomeSectionsConfig,
        isHomeSectionVisible,
        setHomeSectionVisible,
        resetAllHomeSections,
        applyHomeSectionsVisibility,
        renderHomeSectionsSettings
    };

    root.ZadUserTools = {
        ...api,
        open,
        close,
        showSettingsView,
        showNotificationsView,
        renderFavorites,
        report(locationText) {
            open('report');
            const loc = $('zad-report-location');
            if (loc) loc.value = locationText || '';
            $('zad-report-text')?.focus();
        }
    };

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => { init(); revealHomeDestination(); });
    else { init(); revealHomeDestination(); }
    window.addEventListener('pageshow', () => setTimeout(revealHomeDestination, 0));
})(typeof window === 'undefined' ? globalThis : window);
