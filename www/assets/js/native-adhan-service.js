/**
 * native-adhan-service.js
 * نظام جدولة الأذان والمنبهات الأصلية لتطبيقات الموبايل (Capacitor Android & iOS)
 * تنبيهات نظام الهاتف: أذان كامل على Android، وصوت إشعار محدود على iOS، حسب الأذونات.
 */

const NativeAdhanService = {
    isNative: false,
    channelsCreated: false,

    localizedNotifications(notifications) {
        const translate = text => typeof text==='string' ? (window.ZadI18n?.t(text) || text) : text;
        return notifications.map(item => ({...item, title:translate(item.title), body:translate(item.body)}));
    },

    async syncLanguage() {
        const plugin = window.Capacitor?.Plugins?.AdhanNative;
        if (window.Capacitor?.isNativePlatform?.() && plugin?.setLanguage) {
            try { await plugin.setLanguage({language:window.ZadI18n?.language || 'ar',cityName:this.widgetCityName()}); }
            catch (error) { console.warn('Native language update deferred', error); }
        }
    },

    getSalawatAudioUrl() {
        const voice=this.getNotificationSettings().salawatVoice;
        return 'assets/audio/' + ({voice1:'salawat-1',voice2:'salawat-2'}[voice] || 'salawat') + '.mp3';
    },

    normalizeHijriDate(raw) {
        const text = String(raw || '').trim();
        if (!text) return '';
        if (/\bAH\b/i.test(text)) return text;
        const stripped = text.replace(/(?:\s*هـ\.?|\s+ه\.?)+$/g, '').trim();
        return stripped ? (stripped + ' هـ') : '';
    },

    widgetCityName() {
        const key = localStorage.getItem('selected_prayer_city');
        const translate = text => window.ZadI18n?.t(text) || text;
        if (!key) return translate('اختر المدينة من التطبيق');
        if (key === 'gps') {
            const resolved = (localStorage.getItem('gps_city_name') || window.ZadLocation?.savedCityName?.() || '').trim();
            return resolved ? translate(resolved) : translate('موقعك الحالي');
        }
        const option = Array.from(document.getElementById('select-prayer-city')?.options || []).find(o => o.value === key);
        return translate(option?.textContent?.trim() || window.ZadPrayerCities?.[key]?.label || window.ZadPrayerCities?.[key]?.city || key);
    },

    widgetTimings(timings) {
        if (window.ZadIqama) timings = {...timings, iqama:window.ZadIqama.minutes(), iqamaZone:window.zadPrayerCalendarZone || Intl.DateTimeFormat().resolvedOptions().timeZone};
        const instants = Object.fromEntries(Object.entries(window.zadPrayerInstants || {})
            .filter(([, value]) => typeof value === 'string' && Number.isFinite(Date.parse(value)))
            .map(([key, value]) => [key, Date.parse(value)]));
        const tomorrow = window.zadTomorrowPrayer?.Fajr;
        if (typeof tomorrow === 'string' && Number.isFinite(Date.parse(tomorrow))) {
            instants.TomorrowFajr = Date.parse(tomorrow);
            return { ...timings, instants, tomorrowFajrTime: tomorrow.slice(11, 16) };
        }
        return Object.keys(instants).length ? { ...timings, instants } : timings;
    },

    async init() {
        this.initPrayerOverrides();
        // التحقق مما إذا كان التطبيق يعمل كـ Native App (Capacitor)
        if (typeof window !== "undefined" && window.Capacitor && window.Capacitor.isNativePlatform()) {
            this.isNative = true;
            // منع تكرار إنشاء القنوات وإعادة جدولة المنبهات على كل تنقل سريع بين الصفحات
            let sessionSig = "";
            let recentlySynced = false;
            try {
                sessionSig = [
                    localStorage.getItem("zad_language") || "ar",
                    localStorage.getItem("selected_prayer_city") || "Cairo",
                    localStorage.getItem("zad_selected_muazzin") || "qatami",
                    localStorage.getItem("smart_notify_configured") || "",
                    localStorage.getItem("smart_notify_settings") || ""
                ].join("|");
                const prev = JSON.parse(sessionStorage.getItem("zad_native_adhan_session_sync") || "null");
                if (prev && prev.sig === sessionSig && (Date.now() - prev.ts) < 5 * 60 * 1000) {
                    recentlySynced = true;
                }
            } catch (_) {}

            this.setupListeners();
            if (!this.renewalListenerInstalled) {
                this.renewalListenerInstalled=true;
                document.addEventListener('visibilitychange', async () => {
                    if(document.hidden || localStorage.getItem('smart_notify_configured')!=='true' || Date.now()-(this.lastForegroundRenewal||0)<60000) return;
                    this.lastForegroundRenewal=Date.now();
                    try {
                        const permissions=await window.Capacitor.Plugins.LocalNotifications.checkPermissions();
                        if(permissions.display==='granted') await this.scheduleLocalNotifications();
                    } catch(e) { console.warn('Prayer renewal deferred',e); }
                });
            }
            if (recentlySynced) {
                this.channelsCreated = true;
                this.prayerActionsRegistered = true;
                return;
            }

            await this.syncLanguage();
            console.log("🕌 Native Adhan Service: Running on Native Platform (Android / iOS)");
            await this.requestPermissions();
            await this.createNotificationChannels();
            await this.registerPrayerActions();
            if (localStorage.getItem('smart_notify_configured') === 'true') await this.scheduleLocalNotifications();
            else if (window.ZadIqama?.alerts().at || window.ZadIqama?.alerts().before) {
                // Refresh the independent reminders without enabling adhan or other alarms.
                if (window.zadPrayerVerified) await this.syncIqamaAlerts();
                else document.addEventListener('zad:prayer-updated', () => {
                    if (window.zadPrayerVerified) this.syncIqamaAlerts().catch(() => {});
                }, {once:true});
            }
            try {
                if (sessionSig) {
                    sessionStorage.setItem("zad_native_adhan_session_sync", JSON.stringify({ sig: sessionSig, ts: Date.now() }));
                }
            } catch (_) {}
        } else {
            console.log("🌐 Native Adhan Service: Running on Web / PWA fallback mode");
        }
    },

    getSelectedMuazzin() {
        if (typeof window !== "undefined" && typeof window.getSelectedMuazzinId === "function") {
            const id = window.getSelectedMuazzinId();
            if (id) return id;
        }
        const saved = typeof localStorage !== "undefined" ? localStorage.getItem("zad_selected_muazzin") : null;
        const valid = ["qatami", "abdulbasit", "refaat", "makkah", "madinah", "aqsa"];
        return (saved && valid.includes(saved)) ? saved : "qatami";
    },

    prayerSound(stem) {
        return stem + (window.Capacitor?.getPlatform?.() === 'ios' ? '.caf' : '.mp3');
    },

    prayerImageOptions(prayerKey) {
        const enabled = this.getNotificationSettings().prayerImages !== false && localStorage.getItem('zad_show_prayer_images') !== '0';
        if (!enabled || window.Capacitor?.getPlatform?.() !== 'ios' || !['fajr','dhuhr','asr','maghrib','isha'].includes(prayerKey)) return {};
        return {attachments:[{id:'prayer-'+prayerKey,url:'res:///assets/images/prayers/pre_'+prayerKey+'.jpg'}]};
    },

    async registerPrayerActions() {
        const plugin = window.Capacitor?.Plugins?.LocalNotifications;
        if (window.Capacitor?.getPlatform?.() !== 'ios' || this.prayerActionsRegistered || !plugin?.registerActionTypes) return;
        await plugin.registerActionTypes({types:[
            {id:'OPEN_PRAYER',actions:[{id:'dismiss_adhan',title:window.ZadI18n?.t('إغلاق التنبيه') || 'إغلاق التنبيه',foreground:false}]},
            {id:'ADHKAR_RADIO',actions:[{id:'play_adhkar',title:window.ZadI18n?.t('تشغيل الأذكار') || 'تشغيل الأذكار',foreground:true}]}
        ]});
        this.prayerActionsRegistered = true;
    },

    async requestPermissions() {
        try {
            if (!window.Capacitor || !window.Capacitor.Plugins) return;
            const LocalNotifications = window.Capacitor.Plugins.LocalNotifications;
            if (!LocalNotifications) return;
            const status = await LocalNotifications.checkPermissions();
            if (status.display !== "granted") {
                const requested = await LocalNotifications.requestPermissions();
                return requested.display === "granted";
            }
            return true;
        } catch (e) {
            console.warn("Failed to request native notification permissions:", e);
        }
        return false;
    },

    async createNotificationChannels() {
        try {
            if (!window.Capacitor || !window.Capacitor.Plugins) return;
            const LocalNotifications = window.Capacitor.Plugins.LocalNotifications;
            if (!LocalNotifications || this.channelsCreated) return;

            const currentLang = (typeof localStorage !== "undefined" && localStorage.getItem("zad_language")) || "ar";
            try {
                if (typeof sessionStorage !== "undefined" && sessionStorage.getItem("zad_native_channels_lang") === currentLang) {
                    this.channelsCreated = true;
                    return;
                }
            } catch (_) {}

            // قنوات الأذان وقنوات التنبيه المسبق بصوت ناطق
            const channels = [
                { id: "prayer_silent", name: "إشعار صلاة صامت", sound: null, importance: 2, vibration: false },
                { id: "prayer_pre_alert", name: "تنبيه اقتراب موعد الصلاة", sound: "pre_prayer", importance: 4 },
                { id: "prayer_pre_fajr", name: "تنبيه اقتراب صلاة الفجر", sound: "pre_fajr", importance: 4 },
                { id: "prayer_pre_dhuhr", name: "تنبيه اقتراب صلاة الظهر", sound: "pre_dhuhr", importance: 4 },
                { id: "prayer_pre_asr", name: "تنبيه اقتراب صلاة العصر", sound: "pre_asr", importance: 4 },
                { id: "prayer_pre_maghrib", name: "تنبيه اقتراب صلاة المغرب", sound: "pre_maghrib", importance: 4 },
                { id: "prayer_pre_isha", name: "تنبيه اقتراب صلاة العشاء", sound: "pre_isha", importance: 4 },
                { id: "adhan_qatami", name: "أذان الشيخ ناصر القطامي (الافتراضي)", sound: "adhan_qatami", importance: 5 },
                { id: "adhan_abdulbasit", name: "أذان الشيخ عبد الباسط", sound: "adhan_abdulbasit", importance: 5 },
                { id: "adhan_refaat", name: "أذان الشيخ محمد رفعت", sound: "adhan_refaat", importance: 5 },
                { id: "adhan_makkah", name: "أذان المسجد الحرام", sound: "adhan_makkah", importance: 5 },
                { id: "adhan_madinah", name: "أذان المسجد النبوي", sound: "adhan_madinah", importance: 5 },
                { id: "adhan_aqsa", name: "أذان المسجد الأقصى", sound: "adhan_aqsa", importance: 5 },
                { id: "daily_adhkar", name: "أذكار الصباح والمساء وسورة الكهف", sound: null, importance: 4 },
                { id: "hourly_salawat", name: "تذكير الصلاة على النبي ﷺ", sound: "salawat", importance: 4 },
                { id: "hourly_salawat_voice1", name: "الصلاة على النبي ﷺ — الصوت الأول", sound: "salawat_1", importance: 4 },
                { id: "hourly_salawat_voice2", name: "الصلاة على النبي ﷺ — الصوت الثاني", sound: "salawat_2", importance: 4 },
                { id: "hourly_salawat_silent", name: "تذكير الصلاة على النبي ﷺ (بدون صوت)", sound: null, importance: 3 },
                { id: "zad_cloud_broadcast_channel", name: "إشعارات ورسائل زاد المسلم العامة", sound: null, importance: 4 }
            ];

            await Promise.all(channels.map(ch =>
                Promise.resolve(LocalNotifications.createChannel({
                    id: ch.id,
                    name: window.ZadI18n?.t(ch.name) || ch.name,
                    description: `قناة تنبيهات ${ch.name}`,
                    sound: ch.sound,
                    importance: ch.importance, // 5 = MAX (Heads-up notification + Full Sound), 4 = HIGH
                    visibility: 1, // إشعار مرئي على شاشة القفل
                    vibration: ch.vibration ?? true,
                    lights: true,
                    lightColor: "#d4af37"
                })).catch(() => {})
            ));

            this.channelsCreated = true;
            try {
                if (typeof sessionStorage !== "undefined") sessionStorage.setItem("zad_native_channels_lang", currentLang);
            } catch (_) {}
            console.log("✅ Native Adhan Channels created successfully");
        } catch (e) {
            console.warn("Failed to create native notification channels:", e);
        }
    },

    setupListeners() {
        try {
            if (!window.Capacitor || !window.Capacitor.Plugins) return;
            const LocalNotifications = window.Capacitor.Plugins.LocalNotifications;
            if (!LocalNotifications) return;

            // عند النقر على إشعار من شاشة القفل أو الستارة في نظام iOS و Android
            LocalNotifications.addListener("localNotificationActionPerformed", (action) => {
                console.log("🕌 Native Notification Action performed:", action);
                const notif = action.notification;
                if (action.actionId === 'play_adhkar') {
                    const stationId = {morning_azkar:'azkar',evening_azkar:'azkar-evening'}[notif?.extra?.type];
                    const station = window.RADIO_STATIONS_LIST?.find(item => item.id === stationId);
                    if (station) this.playAdhkarReminder(station).catch(() => window.showToast?.('تعذّر تشغيل الأذكار'));
                    return;
                }
                if (action.actionId === "dismiss_adhan") {
                    LocalNotifications.removeDeliveredNotifications({notifications:[{id:notif.id}]}).catch(e=>console.warn("Dismiss notification failed",e));
                    return;
                }
                if (notif?.extra?.type === 'iqama') {
                    if (window.openServiceView) window.openServiceView('#prayer-times',true);
                    else (window.zadNavigate || location.assign.bind(location))('services.html#prayer-times');
                    return;
                }
                if (notif?.extra?.url === 'services.html#spiritual-garden') {
                    const target = 'services.html#spiritual-garden';
                    if (window.location.pathname.endsWith('/services.html') && typeof window.openServiceView === 'function') {
                        window.openServiceView('#spiritual-garden', true);
                    } else if (typeof window.zadNavigate === 'function') window.zadNavigate(target);
                    else window.location.assign(target);
                    return;
                }
                if (notif?.extra?.type === 'prayer_schedule_expiry') {
                    if(typeof window.zadNavigate==='function') window.zadNavigate('settings.html');
                    else window.location.href='settings.html';
                    return;
                }
                if (notif && notif.extra) {
                    // تشغيل صوت الأذان داخل التطبيق فقط إذا ضغط المستخدم عمداً وبشكل صريح على زر "سماع الأذان" (actionId === 'play_adhan')
                    // أما إذا نقر على الإشعار لفتح التطبيق، فلن يتم تشغيل الصوت مجدداً لأن الأذان أذّن في وقته بالفعل
                    if (notif.extra.type === "adhan_call" && notif.extra.prayerKey && action.actionId === "play_adhan") {
                        const pKey = notif.extra.prayerKey;
                        const pName = notif.extra.prayerName || "الصلاة";
                        const muazzin = notif.extra.muazzin;
                        if (typeof playAdhanAudio === "function") {
                            playAdhanAudio(pKey, muazzin, pName);
                        }
                    }
                }
            });

            // الاستماع أيضاً لاستلام الإشعار أثناء فتح التطبيق (دون إعادة تشغيل أصوات قديمة)
            LocalNotifications.addListener("localNotificationReceived", (notif) => {
                console.log("🕌 Native Notification received:", notif);
            });
        } catch (e) {
            console.warn("Error setting up native notification listeners:", e);
        }
    },

    /**
     * جدولة مواقيت الصلوات الخمس والتنبيه المسبق بـ 5 دقائق في نظام الهاتف الأصلي (AlarmManager / iOS Notifications)
     */
    async cancelPrayerAlarms() {
        this.scheduleRevision = (this.scheduleRevision || 0) + 1;
        const plugins = window.Capacitor?.Plugins;
        try { await plugins?.AdhanNative?.cancelAllAlarms(); } catch {}
        try {
            const pending = await plugins?.LocalNotifications?.getPending();
            const prayers = pending?.notifications?.filter(n => n.id < 70000 || n.id === 89990) || [];
            if (prayers.length) await plugins.LocalNotifications.cancel({ notifications: prayers });
            if (window.Capacitor?.getPlatform?.() === 'ios' && window.Capacitor.isPluginAvailable?.('PrayerTravel')) await plugins.PrayerTravel.remember({minutes:5});
        } catch {}
    },
    async futurePrayerDays(now) {
        if (window.zadLocalPrayerDays) {
            return window.zadLocalPrayerDays.map((timings, index) => ({
                date:new Date(now.getFullYear(),now.getMonth(),now.getDate()+index+1), timings
            }));
        }
        const source = window.zadPrayerApiSource;
        if (!source || !window.Capacitor?.isNativePlatform?.()) return [];
        const days = [];
        const months = new Map();
        for (let offset = 1; offset < 14; offset++) {
            const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset);
            const month = date.getFullYear() + '/' + (date.getMonth() + 1);
            if (!months.has(month)) {
                const url = window.zadPrayerCalendarUrl(source, date);
                const key = 'zad_alarm_calendar_v3:' + url;
                let saved;
                try { saved = JSON.parse(localStorage.getItem(key) || 'null'); } catch {}
                const latest = window.zadLatestPrayerCalendar;
                const activeVersion = localStorage.getItem('zad_prayer_config_version') || '';
                const versionStale = Boolean(activeVersion) && saved?.configVersion !== activeVersion;
                const hasNewCalendar = latest?.url === url && (!activeVersion || latest.configVersion === activeVersion) && (latest.fetchedAt > (saved?.fetchedAt || 0) || versionStale);
                let entries = hasNewCalendar ? latest.data : saved?.entries;
                if (hasNewCalendar) {
                    try {
                        localStorage.setItem(key, JSON.stringify({ entries, fetchedAt: latest.fetchedAt, configVersion: latest.configVersion, zadPolicy: latest.zadPolicy }));
                    } catch { /* Schedule directly from the in-memory calendar. */ }
                } else if (!Array.isArray(entries) || versionStale || Date.now() - saved.fetchedAt >= 15 * 60 * 1000) {
                    try {
                        const response = await (window.zadFetchPrayerCalendar || fetch)(url, { signal: AbortSignal.timeout(12000) });
                        if (!response.ok) throw new Error('Calendar unavailable');
                        const result = await response.json();
                        if (result.code === 200 && Array.isArray(result.data) && result.data.length) {
                            entries = result.data;
                            const configVersion = result.zadPolicy?.configVersion;
                            localStorage.setItem(key, JSON.stringify({ entries, fetchedAt: response.calendarSavedAt ?? Date.now(), configVersion, zadPolicy: result.zadPolicy }));
                        }
                    } catch { /* Retain the saved calendar during an outage. */ }
                }
                months.set(month, entries || []);
            }
            const entry = months.get(month).find(e => Number(e?.date?.gregorian?.day) === date.getDate());
            const expected = date.getFullYear() + '-' + String(date.getMonth()+1).padStart(2,'0') + '-' + String(date.getDate()).padStart(2,'0') + 'T';
            if (entry && ['Fajr','Dhuhr','Asr','Maghrib','Isha'].every(k => entry.timings?.[k]?.startsWith(expected) && Number.isFinite(Date.parse(entry.timings[k])))) days.push({date, timings:entry.timings});
        }
        return window.zadPrayerApiSource === source ? days : [];
    },

    async playAdhkarReminder(station) {
        const radio = window.Capacitor.Plugins.RadioNative;
        if (navigator.onLine === false) {
            const {items} = await radio.listDownloads();
            if (!items.some(item => item.id === station.id)) {
                window.showToast?.('نزّل الأذكار أولًا للاستماع بدون إنترنت');
                return;
            }
        }
        await radio.play({...station, name:window.ZadI18n?.t(station.name) || station.name});
    },

    async recurringReminders(settings) {
        const list = [];
        const daily = (id, type, title, body, time, weekday) => {
            const [hour, minute] = time.split(':').map(Number);
            const action = type === 'morning_azkar' || type === 'evening_azkar' ? {actionTypeId:'ADHKAR_RADIO'} : {};
            list.push({id, title, body, ...action, channelId:'daily_adhkar', smallIcon:'res://ic_stat_icon', extra:{type}, schedule:{on:{hour,minute,...(weekday ? {weekday}: {})},allowWhileIdle:true}});
        };
        if (settings.morning !== false) daily(70000,'morning_azkar','أذكار الصباح','ابدأ يومك بذكر الله',settings.morningTime);
        if (settings.evening !== false) daily(71000,'evening_azkar','أذكار المساء','حان وقت أذكار المساء',settings.eveningTime);
        if (settings.sleep) daily(73000,'sleep_azkar','أذكار النوم','باسمك ربي وضعت جنبي وبك أرفعه',settings.sleepTime);
        if (settings.friday !== false) daily(72000,'friday_kahf','جمعة مباركة','تذكير بسورة الكهف والصلاة على النبي ﷺ','09:00',6);
        if (settings.fasting) for (const day of [1,4]) daily(74000+day,'fasting','تذكير بالصيام','غدًا موعد صيام الإثنين أو الخميس','20:00',day);
        const salawatStem = {voice1:'salawat_1',voice2:'salawat_2'}[settings.salawatVoice] || 'salawat';
        const salawatChannel = {voice1:'hourly_salawat_voice1',voice2:'hourly_salawat_voice2'}[settings.salawatVoice] || 'hourly_salawat';
        if (settings.hourlySalawat !== false) list.push({id:80001,title:'ﷺ صلِّ على النبي',body:'اللهم صلِّ وسلِّم وبارك على نبينا محمد ﷺ',sound:settings.salawatSound !== false ? salawatStem + (window.Capacitor?.getPlatform?.()==='ios' ? '.wav' : '.mp3'):null,channelId:settings.salawatSound !== false ? salawatChannel:'hourly_salawat_silent',extra:{type:'hourly_salawat'},schedule:{every:'minute',count:settings.salawatInterval,allowWhileIdle:true}});
        if (window.Capacitor?.getPlatform?.() === 'android') {
            const plugin = window.Capacitor.Plugins.AdhanNative;
            if (!plugin?.scheduleReminders) throw new Error('حدّث تطبيق الهاتف لتفعيل التذكيرات المستمرة');
            const scheduled = await plugin.scheduleReminders({reminders:list});
            if (scheduled?.success === false) throw new Error('تعذّرت جدولة تذكيرات أندرويد');
            return [];
        }
        return list;
    },

    scheduleExpiryReminder(requests, now = new Date()) {
        const prayers=requests.filter(n=>n.id>0 && n.id<70000 && n.schedule?.at instanceof Date);
        if(!prayers.length) return null;
        const until=Math.max(...prayers.map(n=>n.schedule.at.getTime()));
        const at=Math.max(now.getTime()+60000,until-86400000);
        if(at>=until) return null;
        return {id:89990,title:'جدّد مواقيت الصلاة',body:'افتح التطبيق لتجديد تنبيهات الصلاة قبل انتهاء المواعيد المحفوظة.',schedule:{at:new Date(at)},extra:{type:'prayer_schedule_expiry',url:'settings.html'}};
    },

    showPrayerStatus(state) {
        const status = document.getElementById('prayer-schedule-status');
        if (!status) return;
        const language = window.ZadI18n?.language || 'ar';
        const t = value => window.ZadI18n?.t(value) || value;
        const gps = localStorage.getItem('selected_prayer_city') === 'gps';
        const mode = gps ? (localStorage.getItem('zad_travel_updates') === '1' ? 'تحديث السفر مفعّل' : 'الموقع الحالي') : 'مدينة ثابتة';
        status.hidden = false;
        status.querySelector('[data-prayer-place]').textContent = this.widgetCityName() + ' · ' + t(mode);
        const details = status.querySelector('[data-prayer-status]');
        details.textContent = t(state);
        const fix = gps ? window.ZadLocation?.saved?.() : null;
        const location = status.querySelector('[data-prayer-location]');
        location.hidden = !Number.isFinite(fix?.timestamp);
        if (!location.hidden) location.textContent = t('آخر قراءة للموقع') + ' · ' +
            new Intl.DateTimeFormat(language, {dateStyle:'short', timeStyle:'short'}).format(fix.timestamp);
        status.querySelector('a').hidden = !['الإشعارات غير مسموح بها','اسمح بالتنبيهات الدقيقة','تعذّرت جدولة التنبيهات'].includes(state);
    },

    async schedulePrayers(prayersTimings, options) {
        // Background travel monitoring may already have scheduled a newer location.
        if (window.zadUsingSavedLocation) return false;
        const tracking = document.getElementById('prayer-schedule-status') && window.Capacitor?.isNativePlatform?.();
        let autoSig = '';
        try {
            const t = prayersTimings || window.prayerTimings || {};
            autoSig = JSON.stringify([
                new Date().toLocaleDateString('en-CA'),
                localStorage.getItem('zad_language') || 'ar',
                localStorage.getItem('selected_prayer_city') || 'Cairo',
                localStorage.getItem('gps_prayer_coords') || '',
                localStorage.getItem('zad_selected_muazzin') || 'qatami',
                localStorage.getItem('smart_notify_configured') || '',
                localStorage.getItem('smart_notify_settings') || '',
                localStorage.getItem('zad_iqama_minutes_v1'), localStorage.getItem('zad_iqama_alerts_v1'),
                t.Fajr || '', t.Dhuhr || '', t.Asr || '', t.Maghrib || '', t.Isha || ''
            ]);
            if (options && options.auto && typeof sessionStorage !== 'undefined' && window.Capacitor?.isNativePlatform?.()) {
                const prev = JSON.parse(sessionStorage.getItem('zad_last_auto_sched') || 'null');
                if (prev && prev.sig === autoSig && (Date.now() - prev.ts) < 15 * 60 * 1000) {
                    if (tracking && window.zadPrayerVerified) {
                        this.showPrayerStatus('التنبيهات محدثة ومجدولة');
                    }
                    return { success: true, cached: true, statusLabel: 'التنبيهات محدثة ومجدولة' };
                }
            }
        } catch (_) {}
        if (tracking) this.showPrayerStatus('جاري تحديث التنبيهات…');
        const pending = this.schedulePrayerRequests(prayersTimings);
        const revision = this.scheduleRevision;
        const result = await pending;
        if (result?.success && autoSig && typeof sessionStorage !== 'undefined') {
            try { sessionStorage.setItem('zad_last_auto_sched', JSON.stringify({ sig: autoSig, ts: Date.now() })); } catch (_) {}
        }
        if (tracking && revision === this.scheduleRevision && window.zadPrayerVerified) {
            const state = result?.statusLabel ||
                (result?.success ? 'التنبيهات محدثة ومجدولة' : 'تعذرت جدولة التنبيهات');
            this.showPrayerStatus(state);
        }
        if (revision === this.scheduleRevision) {
            document.dispatchEvent?.(new Event('zad:prayer-schedule-updated'));
        }
        return result;
    },

    async syncIqamaAlerts() {
        const plugin = window.Capacitor.Plugins.LocalNotifications;
        const {before, at} = window.ZadIqama.alerts();
        const active = Object.values(window.ZadIqama.minutes()).some(duration => at || (before && duration >= 5));
        const pending = await plugin.getPending();
        const old = pending.notifications.filter(n => n.id >= 60000 && n.id < 60140);
        if (old.length) await plugin.cancel({notifications:old});
        if (!active) return true;
        const result = await this.schedulePrayerRequests(window.prayerTimings, true);
        return result?.success === true;
    },

    async schedulePrayerRequests(prayersTimings, iqamaOnly = false) {
        const revision = this.scheduleRevision = (this.scheduleRevision || 0) + 1;
        const city = localStorage.getItem('selected_prayer_city');
        const gpsCoords = city === 'gps' ? localStorage.getItem('gps_prayer_coords') : null;
        const locationUnchanged = () => city === localStorage.getItem('selected_prayer_city') &&
            (city !== 'gps' || gpsCoords === localStorage.getItem('gps_prayer_coords'));
        if (!window.zadPrayerVerified) {
            try {
                const saved = JSON.parse(localStorage.getItem('zad_alarm_days') || 'null');
                const signature = JSON.stringify([localStorage.getItem('selected_prayer_city'),localStorage.getItem('zad_prayer_method')||'',localStorage.getItem('zad_prayer_school')||'0',localStorage.getItem('gps_prayer_coords'),Intl.DateTimeFormat().resolvedOptions().timeZone,new Date().getTimezoneOffset()]);
                const today = new Date().toLocaleDateString('en-CA');
                const cityDay = window.zadPrayerCalendarDate?.(new Date(), saved?.cityZone);
                const entry = saved?.signature === signature && saved.days.find(d => d.date === (cityDay?.toLocaleDateString('en-CA') || today));
                if (entry) {
                    prayersTimings = Object.fromEntries(Object.entries(entry.timings).map(([k,v])=>[k,v.includes('T') ? v.slice(11,16) : v]));
                    window.zadPrayerApiSource = saved.source;
                    window.zadPrayerCalendarZone = saved.cityZone;
                    window.zadPrayerInstants = entry.timings;
                    window.zadPrayerVerified = true;
                    localStorage.setItem('zad_prayer_verified',JSON.stringify({date:today,city,gpsCoords,method:localStorage.getItem('zad_prayer_method')||'',school:localStorage.getItem('zad_prayer_school')||'0',offset:new Date().getTimezoneOffset(),zone:Intl.DateTimeFormat().resolvedOptions().timeZone}));
                }
            } catch {}
        }
        let verified;
        try { verified = JSON.parse((window.zadVolatileVerification || localStorage.getItem('zad_prayer_verified')) || 'null'); } catch { return; }
        if (verified?.offset !== new Date().getTimezoneOffset() || verified?.zone !== Intl.DateTimeFormat().resolvedOptions().timeZone || !window.zadPrayerVerified || verified?.date !== new Date().toLocaleDateString('en-CA') ||
            verified.city !== city || (city === 'gps' && (!gpsCoords || verified.gpsCoords !== gpsCoords)) ||
            verified.method !== (localStorage.getItem('zad_prayer_method') || '') ||
            verified.school !== (localStorage.getItem('zad_prayer_school') || '0')) return;
        if (!prayersTimings) {
            if (typeof window !== "undefined" && typeof window.getPrayerTimings === "function") {
                prayersTimings = window.getPrayerTimings();
            } else if (typeof window !== "undefined" && window.prayerTimings) {
                prayersTimings = window.prayerTimings;
            } else {
                try {
                    const raw = localStorage.getItem("last_active_prayer_timings");
                    if (raw) prayersTimings = JSON.parse(raw);
                } catch(e) {}
            }
        }
        if (!prayersTimings) return;
        if (!this.isNative) {
            if (typeof window !== "undefined" && window.Capacitor && window.Capacitor.isNativePlatform()) {
                this.isNative = true;
            }
        }

        try {
            if (!window.Capacitor || !window.Capacitor.Plugins) return;
            const LocalNotifications = window.Capacitor.Plugins.LocalNotifications;
            if (!LocalNotifications) return;

            // التأكد من الصلاحيات والقنوات أولاً
            if (!await this.requestPermissions()) return { success: false, statusLabel:"الإشعارات غير مسموح بها", message: 'إذن الإشعارات غير متاح؛ فعّله من إعدادات الهاتف.' };
            await this.createNotificationChannels();
            await this.registerPrayerActions();

            const selectedMuazzin = this.getSelectedMuazzin();
            const enabledPrayers = this.getEnabledPrayers();
            const prayerRules = this.getPrayerRules();
            const now = new Date();
            const cityZone = window.zadPrayerCalendarZone;
            const today = window.zadPrayerCalendarDate?.(now, cityZone) || now;

            const iqamaSnapshot = [localStorage.getItem('zad_iqama_minutes_v1'), localStorage.getItem('zad_iqama_alerts_v1')];
            const settingsSnapshot = localStorage.getItem('smart_notify_settings');
            const verifiedSnapshot = JSON.stringify(verified);
            const scheduleIsCurrent = () => {
                const currentTime = new Date();
                const currentCityDay = window.zadPrayerCalendarDate?.(currentTime, cityZone) || currentTime;
                return revision === this.scheduleRevision && locationUnchanged() && window.zadPrayerVerified &&
                    iqamaSnapshot[0] === localStorage.getItem('zad_iqama_minutes_v1') &&
                    iqamaSnapshot[1] === localStorage.getItem('zad_iqama_alerts_v1') &&
                    settingsSnapshot === localStorage.getItem('smart_notify_settings') &&
                    verifiedSnapshot === (window.zadVolatileVerification || localStorage.getItem('zad_prayer_verified')) &&
                    verified.method === (localStorage.getItem('zad_prayer_method') || '') &&
                    verified.school === (localStorage.getItem('zad_prayer_school') || '0') &&
                    currentTime.getTimezoneOffset() === verified.offset && Intl.DateTimeFormat().resolvedOptions().timeZone === verified.zone &&
                    currentTime.toLocaleDateString('en-CA') === verified.date && currentCityDay.toDateString() === today.toDateString();
            };
            const futureDays = await this.futurePrayerDays(today);
            if (!scheduleIsCurrent()) return { success: false };
            try { localStorage.setItem('zad_alarm_days',JSON.stringify({
                signature:JSON.stringify([localStorage.getItem('selected_prayer_city'),localStorage.getItem('zad_prayer_method')||'',localStorage.getItem('zad_prayer_school')||'0',localStorage.getItem('gps_prayer_coords'),Intl.DateTimeFormat().resolvedOptions().timeZone,new Date().getTimezoneOffset()]),
                source:window.zadPrayerApiSource,
                calculatedLocally:!!window.zadLocalPrayerDays,
                cityZone:window.zadPrayerCalendarZone,
                days:[{date:today.toLocaleDateString('en-CA'),timings:window.zadPrayerInstants || prayersTimings},...futureDays.map(d=>({date:d.date.toLocaleDateString('en-CA'),timings:d.timings}))]
            })); } catch { /* A full cache must not prevent scheduling. */ }
            const prayersList = [
                { idBase: 100, name: "صلاة الفجر", key: "fajr", time: prayersTimings.Fajr },
                { idBase: 200, name: "صلاة الظهر", key: "dhuhr", time: prayersTimings.Dhuhr },
                { idBase: 300, name: "صلاة العصر", key: "asr", time: prayersTimings.Asr },
                { idBase: 400, name: "صلاة المغرب", key: "maghrib", time: prayersTimings.Maghrib },
                { idBase: 500, name: "صلاة العشاء", key: "isha", time: prayersTimings.Isha }
            ];

            const notificationsToSchedule = [];
            const iqamaRequests = [];
            const plan = window.ZadIqama?.minutes();
            const alertPrefs = window.ZadIqama?.alerts();

            const notifySettings = this.getNotificationSettings();


            // Dated daily timings; iOS requests are capped below before submission.
            for (let dayOffset = 0; dayOffset < 14; dayOffset++) {
                const targetDay = new Date(today.getFullYear(), today.getMonth(), today.getDate() + dayOffset);

                for (const p of prayersList) {
                    const { mode, minutes: preInterval } = prayerRules[p.key];
                    const future = futureDays.find(d => d.date.toDateString() === targetDay.toDateString());
                    if (dayOffset > 0 && !future) continue;
                    if (!p.time) continue;
                    const clean = p.time.split(" ")[0];
                    const [h, m] = clean.split(":").map(Number);

                    const timingKey = p.key[0].toUpperCase() + p.key.slice(1);
                    const stamp = dayOffset > 0 ? future.timings[timingKey] : window.zadPrayerInstants?.[timingKey];
                    const hasInstant = Number.isFinite(Date.parse(stamp));
                    if (dayOffset > 0 && !hasInstant) continue;
                    const prayerMoment = hasInstant ? new Date(stamp) :
                        new Date(targetDay.getFullYear(), targetDay.getMonth(), targetDay.getDate(), h, m, 0);

                    if (alertPrefs?.before || alertPrefs?.at) {
                        iqamaRequests.push(...window.ZadIqama.reminders(timingKey, p.name, prayerMoment, dayOffset,
                            alertPrefs, plan, now, cityZone, dayOffset ? null : prayersTimings,
                            dayOffset ? future.timings : window.zadPrayerInstants));
                    }
                    if (iqamaOnly) continue;

                    // 1. تنبيه اقتراب موعد الصلاة قبل دقائق مخصصة (Pre-prayer reminder بصوت ناطق)
                    if (preInterval > 0) {
                        const preAlertMoment = new Date(prayerMoment.getTime() - (preInterval * 60 * 1000));
                        if (preAlertMoment.getTime() > now.getTime() + 1000) {
                            const preNotifId = p.idBase + 1000 + (dayOffset * 2000);
                            const preSoundName = this.prayerSound(`pre_${p.key}`);
                            notificationsToSchedule.push({
                                id: preNotifId,
                                ...this.prayerImageOptions(p.key),
                                actionTypeId: "OPEN_PRAYER",
                                title: `⏳ اقتربت ${p.name}`,
                                body: `بقي ${preInterval} دقائق على دخول وقت ${p.name}. تَهَيّأْ للوضوء والصلاة وأَقْبِلْ على الله بقلب خاشع 🌿`,
                                schedule: {
                                    at: preAlertMoment,
                                    allowWhileIdle: true
                                },
                                sound: preSoundName,
                                channelId: `prayer_pre_${p.key}`,
                                smallIcon: "res://ic_stat_icon",
                                iconColor: "#d4af37",
                                extra: {
                                    prayerKey: p.key,
                                    prayerName: p.name,
                                    preAlertInterval: preInterval,
                                    type: "pre_prayer_alert"
                                }
                            });
                        }
                    }

                    // 2. إشعار دخول وقت الصلاة والأذان التام (Main Adhan Notification)
                    if (mode !== 'off' && prayerMoment.getTime() > now.getTime() + 1000) {
                        const notifId = p.idBase + (dayOffset * 2000);
                        const channelId = `adhan_${selectedMuazzin}`;
                        const soundName = this.prayerSound(`adhan_${selectedMuazzin}`);

                        notificationsToSchedule.push({
                            id: notifId,
                            ...this.prayerImageOptions(p.key),
                            title: `🕌 حَانَ الآنَ مَوْعِدُ ${p.name}`,
                            body: `الله أكبر، الله أكبر.. حان الآن موعد ${p.name} حسب توقيتك المحلي. حيّ على الصلاة، حيّ على الفلاح 🕋`,
                            schedule: {
                                at: prayerMoment,
                                allowWhileIdle: true // يعمل حتى في وضع توفير الطاقة وقفل الشاشة العميق (Doze Mode)
                            },
                            sound: mode === 'silent' ? null : soundName,
                            channelId: mode === 'silent' ? 'prayer_silent' : channelId,
                            smallIcon: "res://ic_stat_icon",
                            iconColor: "#d4af37",
                            actionTypeId: "OPEN_PRAYER",
                            extra: {
                                prayerKey: p.key,
                                prayerName: p.name,
                                muazzin: selectedMuazzin,
                                silent: mode === 'silent',
                                type: "adhan_call"
                            }
                        });
                    }
                }

            }

            // 1. استخدام بلجن الأذان الأصلي لنظام أندرويد (AdhanNative) لتشغيل الأذان الحقيقي وتحديث ويدجت الشاشة
            if (iqamaOnly) {
                if (!scheduleIsCurrent()) return {success:false};
                const pending = await LocalNotifications.getPending();
                const capacity = window.Capacitor.getPlatform() === 'ios' ? Math.max(0, 64 - pending.notifications.length) : 140;
                const requests = iqamaRequests.sort((a,b)=>a.schedule.at-b.schedule.at).slice(0,capacity);
                if (requests.length) await LocalNotifications.schedule({notifications:requests});
                return {success:requests.length > 0};
            }

            let hasNativePlugin = false;
            let automaticRenewal = false;
            let nativeNextAlert;
            let nativeScheduledCount;
            if (window.Capacitor?.getPlatform?.() === 'android' && window.Capacitor.Plugins.AdhanNative) {
                try {
                    let hijriDateStr = "";
                    let gregorianDateStr = "";
                    try {
                        const hEl = document.getElementById("daily-hijri-date") || document.getElementById("hijri-date-text") || document.getElementById("app-header-hijri-date") || document.getElementById("hero-hijri-date-text");
                        if (hEl && hEl.innerText) hijriDateStr = hEl.innerText.trim();
                    } catch(e) {}
                    if (!hijriDateStr) {
                        try {
                            const hijriFormatter = new Intl.DateTimeFormat('ar-SA-u-ca-islamic-umalqura', {
                                day: 'numeric',
                                month: 'long',
                                year: 'numeric'
                            });
                            hijriDateStr = this.normalizeHijriDate(hijriFormatter.format(new Date()));
                        } catch(e) {}
                    } else {
                        hijriDateStr = this.normalizeHijriDate(hijriDateStr);
                    }
                    try {
                        const gregFormatter = new Intl.DateTimeFormat('ar-EG', {
                            day: 'numeric',
                            month: 'long',
                            year: 'numeric'
                        });
                        gregorianDateStr = gregFormatter.format(new Date()) + " م";
                    } catch(e) {}

                    const showPrayerImages = notifySettings.prayerImages !== false && localStorage.getItem('zad_show_prayer_images') !== '0';
                    await window.Capacitor.Plugins.AdhanNative.setAdhanVolume?.({prePrayerVolume:this.getPrePrayerVolume(),volume:Math.max(0.1,Math.min(1,Number(localStorage.getItem('zad_adhan_volume') || 1)))});
                    let localCalculation;
                    try {
                        const saved=JSON.parse(localStorage.getItem('zad_local_prayer_calculation')||'null');
                        const context=JSON.stringify([localStorage.getItem('selected_prayer_city'),localStorage.getItem('zad_prayer_method')||'',localStorage.getItem('zad_prayer_school')||'0',localStorage.getItem('gps_prayer_coords')]);
                        if(saved?.context===context) localCalculation=saved;
                    } catch {}
                    if (!scheduleIsCurrent()) return { success: false };
                    const nativeRes = await window.Capacitor.Plugins.AdhanNative.schedulePrayerAlarms({
                        alarmSchedule: notificationsToSchedule.filter(n => n.id < 70000).map(n => ({at:n.schedule.at.getTime(),prayerKey:n.extra.prayerKey,prayerName:n.extra.prayerName,isPreAlert:n.extra.type==='pre_prayer_alert',muazzin:selectedMuazzin,preAlertInterval:n.extra.preAlertInterval,silent:n.extra.silent===true,showImages:showPrayerImages})),
                        prayerRules,
                        localCalculation,
                        timings: this.widgetTimings(prayersTimings),
                        muazzin: selectedMuazzin,
                        preAlert: Object.values(prayerRules).some(rule => rule.minutes > 0),
                        preAlertInterval: notifySettings.prePrayerInterval,
                        adhan: Object.values(prayerRules).some(rule => rule.mode !== 'off'),
                        enabledPrayers: enabledPrayers,
                        cityName: this.widgetCityName(),
                        prayerImages: showPrayerImages,
                        hijriDate: hijriDateStr,
                        gregorianDate: gregorianDateStr
                    });
                    if (nativeRes?.success === false) throw new Error('Native scheduling rejected');
                    hasNativePlugin = true;
                    automaticRenewal = nativeRes?.automaticRenewal === true;
                    if (Number.isInteger(nativeRes?.scheduledCount) && nativeRes.scheduledCount >= 0) {
                        nativeScheduledCount = nativeRes.scheduledCount;
                    }
                    const next = nativeRes?.nextPrayerAlert;
                    if (typeof next?.at === 'number' && next.at > Date.now()) {
                        nativeNextAlert = {
                            schedule: { at: new Date(next.at) },
                            extra: { prayerName: next.prayerName, silent: next.silent,
                                type: next.isPreAlert ? 'pre_prayer_alert' : 'adhan_call' }
                        };
                    }
                    console.log("✅ Native Adhan Android Service: Alarms & Home Widget scheduled successfully:", nativeRes);
                } catch(nativeErr) {
                    await window.Capacitor.Plugins.AdhanNative.cancelAllAlarms();
                    console.warn("Native Adhan Android plugin call failed, falling back to LocalNotifications:", nativeErr);
                }
            }

            // في نظام أندرويد: بلجن AdhanNative يتكفل بجميع منبهات الأذان والتنبيه المسبق وتشغيل الصوت والتحكم بأزرار الصوت والقفل
            // بينما نجدول عبر LocalNotifications تذكيرات الأذكار الصباحية والمسائية وسورة الكهف فقط لمنع ازدواجية الإشعارات
            const isAndroid = window.Capacitor && window.Capacitor.getPlatform && window.Capacitor.getPlatform() === 'android';
            let notificationsForLocal = notificationsToSchedule;
            if (isAndroid && hasNativePlugin) {
                notificationsForLocal = notificationsToSchedule.filter(n => n.id >= 70000);
            }

            notificationsForLocal = notificationsForLocal.filter(n => n.id < 70000).concat(iqamaRequests)
                .sort((a,b)=>a.schedule.at-b.schedule.at).slice(0,isAndroid ? 190 : 50);
            if (window.Capacitor?.getPlatform?.() === 'ios') {
                const reminder=this.scheduleExpiryReminder(notificationsForLocal, now);
                if(reminder) notificationsForLocal.push(reminder);
            }
            notificationsForLocal.push(...await this.recurringReminders(notifySettings));
            if (!scheduleIsCurrent()) return { success: false };
            // Remove legacy iOS native prayer requests; LocalNotifications owns iOS scheduling.
            if (window.Capacitor?.getPlatform?.() === 'ios') await window.Capacitor.Plugins.AdhanNative?.cancelAllAlarms?.();
            const pending = await LocalNotifications.getPending();
            const owned = (pending.notifications || []).filter(n => n.id > 0 && n.id < 90000);
            if (owned.length) await LocalNotifications.cancel({ notifications: owned });

            if (notificationsForLocal.length > 0) {
                // جدولة الإشعارات الكاملة في نظام التشغيل (يدعم نظام iOS وأندرويد)
                await LocalNotifications.schedule({ notifications: this.localizedNotifications(notificationsForLocal) });
                console.log(`✅ Native Adhan Service: Scheduled ${notificationsForLocal.length} notifications via LocalNotifications directly into OS.`);
            }
            if (window.Capacitor?.getPlatform?.() === 'ios' && window.Capacitor.isPluginAvailable?.('PrayerTravel')) {
                await window.Capacitor.Plugins.PrayerTravel.remember({minutes:notifySettings.prePrayerInterval, prayerRules});
            }
            if (isAndroid && !hasNativePlugin && (notifySettings.adhan !== false || notifySettings.prePrayer !== false)) {
                return {success:false, remindersScheduled:true, message:'تم حفظ التذكيرات، لكن تعذّر تفعيل تشغيل الأذان الكامل في أندرويد. أعد التفعيل بعد مراجعة الأذونات.'};
            }
            const prayerRequests = notificationsToSchedule.filter(n=>n.id<70000);
            const actualRequests = isAndroid && hasNativePlugin ? prayerRequests : notificationsForLocal.filter(n=>n.id<70000);
            const needsPrayerAlerts = Object.values(prayerRules).some(rule => rule.mode !== 'off' || rule.minutes > 0);
            const scheduledCount = nativeScheduledCount ?? actualRequests.length;
            if (needsPrayerAlerts && scheduledCount === 0) return {success:false,remindersScheduled:true,message:'لا توجد مواعيد صلاة قادمة مجدولة. حدّث المواقيت من الرئيسية؛ التذكيرات الأخرى محفوظة.'};
            if (isAndroid && scheduledCount > 0 && !await this.checkExactAlarmPermission()) return {success:false,prayersScheduled:true,remindersScheduled:true,statusLabel:"اسمح بالتنبيهات الدقيقة",message:'حُفظت التنبيهات، لكن إذن المنبّهات الدقيقة غير مفعّل. فعّله لضبط توقيت الأذان وتشغيله في الخلفية.'};
            const until = actualRequests.length ? new Date(Math.max(...actualRequests.map(n=>n.schedule.at.getTime()))).toLocaleDateString('ar-EG') : '';
            const nextPrayerAlert = isAndroid ? nativeNextAlert : notificationsForLocal.find(n => n.id < 70000);
            const statusLabel = needsPrayerAlerts && !nextPrayerAlert ? 'تعذّرت جدولة التنبيهات' : undefined;
            return { success: true, nextPrayerAlert, statusLabel, message: automaticRenewal ? 'تم حفظ الأذان وتجديد مواقيته تلقائيًا على أندرويد حسب الموقع المحفوظ، دون إنترنت.' : until ? 'تمت الجدولة في الهاتف؛ الأذان حتى ' + until + '. افتح التطبيق لتجديد المواعيد قبل انتهاء المدة.' : 'تم حفظ التذكيرات المتكررة في الهاتف.' };
        } catch (e) {
            console.warn("Failed to schedule native prayer alarms:", e);
            return { success: false, message: 'تعذّرت جدولة التنبيهات في نظام الهاتف.' };
        }
    },

    webPrayerPreferences() {
        const {adhan, prePrayer, prePrayerInterval} = this.getNotificationSettings();
        return {adhan, prePrayer, prePrayerInterval, enabledPrayers:this.getEnabledPrayers() || {}, prayerRules:this.getPrayerRules()};
    },

    syncWebPrayerPreferences() {
        const workers = navigator.serviceWorker;
        if (!workers) return;
        const send = worker => worker?.postMessage({type:"PRAYER_PREFERENCES", preferences:this.webPrayerPreferences()});
        if (workers.controller) send(workers.controller);
        else workers.ready.then(reg => send(reg.active)).catch(() => {});
    },

    getPrePrayerVolume() {
        const value = Number(localStorage.getItem('zad_pre_prayer_volume') || 1);
        return Number.isFinite(value) ? Math.max(0.1, Math.min(1, value)) : 1;
    },

    getNotificationSettings() {
        const defaults = { morning: true, morningTime: '06:30', evening: true, eveningTime: '17:00', sleep: true, sleepTime: '22:30', friday: true, hourlySalawat: true, salawatInterval: 60, prePrayer: true, prePrayerInterval: 5, adhan: true, prayerImages: true };
        let saved;
        try { saved = JSON.parse(localStorage.getItem('smart_notify_settings')); } catch {}
        const settings = { ...defaults, ...(saved && typeof saved === 'object' ? saved : {}) };
        for (const key of ['morningTime','eveningTime','sleepTime']) {
            if (!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(settings[key])) settings[key] = defaults[key];
        }
        for (const key of ['salawatInterval','prePrayerInterval']) {
            const value = Number(settings[key]);
            settings[key] = Number.isInteger(value) && value > 0 && value <= 1440 ? value : defaults[key];
        }
        settings.salawatVoice = ["voice1","voice2"].includes(settings.salawatVoice) ? settings.salawatVoice : "default";
        return settings;
    },

    getEnabledPrayers() {
        try {
            const raw = localStorage.getItem("zad_enabled_prayers");
            const value = JSON.parse(raw);
            if (value && typeof value === 'object' && !Array.isArray(value)) return value;
        } catch(e) {}
        return { fajr: true, dhuhr: true, asr: true, maghrib: true, isha: true };
    },

    getPrayerOverrides() {
        try { return JSON.parse(localStorage.getItem('zad_prayer_overrides')) || {}; } catch { return {}; }
    },

    getPrayerRules() {
        const defaults = this.getNotificationSettings();
        const enabled = this.getEnabledPrayers();
        const overrides = this.getPrayerOverrides();
        return Object.fromEntries(['fajr','dhuhr','asr','maghrib','isha'].map(key => {
            const { mode, minutes } = overrides[key] || {};
            return [key, {
                mode: ['adhan','silent','off'].includes(mode) ? mode : (enabled[key] !== false && defaults.adhan !== false ? 'adhan' : 'off'),
                minutes: Number.isInteger(minutes) && minutes >= 0 && minutes <= 120 ? minutes :
                    (enabled[key] !== false && defaults.prePrayer !== false ? defaults.prePrayerInterval : 0)
            }];
        }));
    },

    initPrayerOverrides() {
        const switches = [...(document.querySelectorAll?.('.prayer-sub-toggle') || [])];
        const group = switches[0]?.parentElement?.parentElement;
        if (!group || document.getElementById('zad-prayer-overrides')) return;
        const panel = document.createElement('details');
        panel.id = 'zad-prayer-overrides';
        panel.innerHTML = '<summary>تخصيص تنبيهات كل صلاة</summary>';
        for (const input of switches) {
            const key = input.dataset.prayer;
            const row = document.createElement('fieldset');
            row.innerHTML = '<legend></legend><label>عند الموعد <select><option value="">استخدم الإعداد العام</option><option value="adhan">أذان</option><option value="silent">إشعار صامت</option><option value="off">إيقاف</option></select></label> <label>قبل الموعد بالدقائق <select><option value="">استخدم الإعداد العام</option><option value="0">إيقاف</option></select></label>';
            row.querySelector('legend').textContent = input.parentElement.textContent.trim();
            const [mode, minutes] = row.querySelectorAll('select');
            for (const value of [5,10,15,20,30,45,60]) minutes.add(new Option(String(value), value));
            const refresh = () => {
                const saved = this.getPrayerOverrides()[key];
                mode.value = saved?.mode ?? '';
                minutes.value = saved?.minutes ?? '';
            };
            refresh();
            window.addEventListener('pageshow', refresh);
            window.addEventListener('storage', event => {
                if (event.key === 'zad_prayer_overrides') refresh();
            });
            row.addEventListener('change', () => {
                const overrides = this.getPrayerOverrides();
                overrides[key] = { mode: mode.value, minutes: minutes.value === '' ? null : Number(minutes.value) };
                localStorage.setItem('zad_prayer_overrides', JSON.stringify(overrides));
                if (window.Capacitor?.isNativePlatform?.()) this.schedulePrayers();
                else this.syncWebPrayerPreferences();
            });
            panel.append(row);
        }
        group.after(panel);
    },

    setPrayerEnabled(prayerKey, isEnabled) {
        const current = this.getEnabledPrayers();
        current[prayerKey] = !!isEnabled;
        localStorage.setItem("zad_enabled_prayers", JSON.stringify(current));
        // إعادة الجدولة إن كانت المواقيت متوفرة
        if (window.Capacitor?.isNativePlatform?.()) this.schedulePrayers();
        else this.syncWebPrayerPreferences();
        return current;
    },

    /**
     * جدولة إشعارات الأذكار والصلاة على النبي وسنن الأسبوع فورياً في نظام التشغيل (مع تحديث الصلوات إن كانت متوفرة)
     */
    async scheduleLocalNotifications() {
        if (!window.Capacitor?.isNativePlatform?.()) {
            this.syncWebPrayerPreferences();
            return;
        }
        {
            const result = await this.schedulePrayers();
            if (result) return result;
        }
        if (!window.Capacitor || !window.Capacitor.Plugins) return;
        const LocalNotifications = window.Capacitor.Plugins.LocalNotifications;
        if (!LocalNotifications) return;

        try {
            if (!await this.requestPermissions()) return { success: false, message: 'إذن الإشعارات غير متاح؛ فعّله من إعدادات الهاتف.' };
            await this.createNotificationChannels();
            await this.registerPrayerActions();

            const notifySettings = this.getNotificationSettings();
            if (!Object.values(this.getPrayerRules()).some(rule => rule.mode !== 'off' || rule.minutes > 0)) await this.cancelPrayerAlarms();
            // إلغاء الإشعارات السابقة من نوع أذكار وصلاة على النبي فقط (IDs 70000 to 89999)
            const pending = await LocalNotifications.getPending();
            if (pending && pending.notifications && pending.notifications.length > 0) {
                const oldNonPrayers = pending.notifications.filter(n => n.id >= 70000 && n.id < 90000 && n.id !== 89990);
                if (oldNonPrayers.length > 0) {
                    await LocalNotifications.cancel({ notifications: oldNonPrayers });
                }
            }

            const recurring = await this.recurringReminders(notifySettings);
            if (recurring.length > 0) {
                await LocalNotifications.schedule({ notifications: this.localizedNotifications(recurring) });
            }

            if ((notifySettings.adhan !== false || notifySettings.prePrayer !== false)) {
                return {success:false, remindersScheduled:true, message:'تم حفظ الأذكار والصلاة على النبي، لكن الأذان لم يُجدول لعدم توفر مواقيت مؤكدة. افتح الرئيسية وحدّث مواقيت الصلاة لموقعك ثم أعد التفعيل.'};
            }
            return { success: true };
        } catch (e) {
            console.warn("NativeAdhanService.scheduleLocalNotifications error:", e);
            return { success: false, message: 'تعذّرت جدولة التذكيرات في نظام الهاتف.' };
        }
    },

    /**
     * تحديث ويدجت الشاشة الرئيسية (Home Screen Widget) بمواقيت الصلاة والتاريخ الهجري والميلادي
     */
    async updateWidget(timings, hijriDate, gregorianDate) {
        if (window.zadUsingSavedLocation) return false;
        const plugin = window.Capacitor?.getPlatform?.() === 'ios' ? window.Capacitor?.Plugins?.PrayerWidgetNative : window.Capacitor?.Plugins?.AdhanNative;
        if (plugin) {
            try {
                let hDate = hijriDate || "";
                let gDate = gregorianDate || "";
                if (!hDate) {
                    try {
                        const hEl = document.getElementById("daily-hijri-date") || document.getElementById("hijri-date-text") || document.getElementById("app-header-hijri-date") || document.getElementById("hero-hijri-date-text");
                        if (hEl && hEl.innerText) hDate = hEl.innerText.trim();
                    } catch(e) {}
                    if (!hDate) {
                        try {
                            const hijriFormatter = new Intl.DateTimeFormat('ar-SA-u-ca-islamic-umalqura', {
                                day: 'numeric',
                                month: 'long',
                                year: 'numeric'
                            });
                            hDate = this.normalizeHijriDate(hijriFormatter.format(new Date()));
                        } catch(e) {}
                    }
                }
                if (hDate) hDate = this.normalizeHijriDate(hDate);
                if (!gDate) {
                    try {
                        const gregFormatter = new Intl.DateTimeFormat('ar-EG', {
                            day: 'numeric',
                            month: 'long',
                            year: 'numeric'
                        });
                        gDate = gregFormatter.format(new Date()) + " م";
                    } catch(e) {}
                }

                const finalTimings = timings || window.prayerTimings || window.lastFetchedPrayerTimings || (function() {
                    try { return JSON.parse(localStorage.getItem("last_active_prayer_timings") || "null"); } catch(e) { return null; }
                })();

                let widgetVerified = false;
                try {
                    const verified = JSON.parse((window.zadVolatileVerification || localStorage.getItem('zad_prayer_verified')) || 'null');
                    const selectedCity = localStorage.getItem('selected_prayer_city');
                    const gpsCoords = selectedCity === 'gps' ? localStorage.getItem('gps_prayer_coords') : null;
                    widgetVerified = !!window.zadPrayerVerified && verified?.date === new Date().toLocaleDateString('en-CA') &&
                        verified?.city === selectedCity &&
                        (selectedCity !== 'gps' || (!!gpsCoords && verified?.gpsCoords === gpsCoords)) &&
                        verified?.offset === new Date().getTimezoneOffset() && verified?.zone === Intl.DateTimeFormat().resolvedOptions().timeZone &&
                        verified?.method === (localStorage.getItem('zad_prayer_method') || '') && verified?.school === (localStorage.getItem('zad_prayer_school') || '0');
                } catch {}
                const widgetTimings = widgetVerified ? this.widgetTimings(finalTimings) : finalTimings;
                await plugin.updatePrayerWidget({
                    dataVerified: widgetVerified,
                    cityName: this.widgetCityName(),
                    timings: widgetTimings,
                    timingsJson: JSON.stringify(widgetTimings || {}),
                    hijriDate: hDate,
                    gregorianDate: gDate
                });
                if (!widgetVerified) return { success: false, message: 'حدّث مواقيت مدينتك في الرئيسية أولاً، ثم أعد تحديث الويدجت.' };
                console.log("✅ Prayer widget data sent to native storage");
                return { success: true };
            } catch(e) {
                console.warn("Update prayer widget notice:", e);
                return { success: false, message: e?.code === 'WIDGET_APP_GROUP_UNAVAILABLE'
                    ? 'توقيع نسخة الآيفون لا يتيح مشاركة بيانات الويدجت. يلزم إعادة توقيع التطبيق والويدجت بصلاحية App Groups للمجموعة نفسها.'
                    : 'تعذّر إرسال البيانات للويدجت. حاول مجددًا وتأكد من تثبيت أحدث نسخة من التطبيق.' };
            }
        }
        return { success: false, message: 'تحديث الويدجت غير متاح في هذه النسخة. استخدم أحدث نسخة من تطبيق الهاتف.' };
    },

    async refreshWidgetFromGuide(button) {
        if (button) button.disabled = true;
        try {
            const result = await this.updateWidget();
            window.showToast?.(result.success ? 'تم إرسال بيانات الويدجت للتحديث 🔄' : result.message);
            if (result.success) document.getElementById('zad-widget-guide-modal')?.remove();
            return result;
        } finally {
            if (button) button.disabled = false;
        }
    },

    updatePrayerWidget(timings, hijriDate, gregorianDate) {
        return this.updateWidget(timings, hijriDate, gregorianDate);
    },

    async toggleStickyNotification(enable) {
        localStorage.setItem("zad_sticky_prayer_notification", enable ? "true" : "false");
        if (window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.AdhanNative) {
            try {
                await window.Capacitor.Plugins.AdhanNative.toggleStickyNotification({ enabled: enable });
                console.log("🕌 Sticky Notification toggled:", enable);
            } catch (e) {
                console.warn("Failed to toggle native sticky notification:", e);
            }
        }
    },

    async updateStickyNotification() {
        if (window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.AdhanNative) {
            try {
                await window.Capacitor.Plugins.AdhanNative.updateStickyNotification();
            } catch (e) {}
        }
    },

    /**
     * تجربة صوت الأذان
     */
    async testAdhanAudio(muazzin) {
        const m = muazzin || this.getSelectedMuazzin();
        if (window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.AdhanNative) {
            try {
                return await window.Capacitor.Plugins.AdhanNative.testAdhanAudio({ muazzin: m });
            } catch(e) {
                console.warn("Native test adhan failed:", e);
            }
        }
        // Fallback for Web
        const previewAudio = document.getElementById("audio-adhan-preview") || document.getElementById("audio-adhan");
        if (previewAudio) {
            if (!previewAudio.paused) {
                previewAudio.pause();
                previewAudio.currentTime = 0;
            } else {
                previewAudio.src = `assets/audio/adhan/${m}.mp3`;
                previewAudio.play().catch(e => console.warn("HTML5 adhan preview failed:", e));
            }
        }
        return { success: true, muazzin: m, fallback: "web" };
    },

    /**
     * تجربة صوت الصلاة على النبي ﷺ
     */
    async testSalawatAudio() {
        if (typeof window.playSalawatAudio === "function") {
            window.playSalawatAudio(true);
            return { success: true };
        }
        try {
            const audio = new Audio(this.getSalawatAudioUrl());
            audio.volume = 1.0;
            await audio.play();
            return { success: true };
        } catch(e) {
            console.warn("Error playing salawat audio:", e);
            return { success: false, error: e };
        }
    },

    /**
     * اختبار إرسال إشعار الأذان الفوري
     */
    async testNotification(prayerKey = "asr", prayerName = "صلاة العصر") {
        const muazzin = this.getSelectedMuazzin();
        try {
            if (window.Capacitor?.isNativePlatform?.()) {
                if (!await this.requestPermissions()) return { success: false, message: 'اسمح بالإشعارات من إعدادات الهاتف.' };
                await this.createNotificationChannels();
            await this.registerPrayerActions();
                const plugins = window.Capacitor.Plugins;
                if (plugins.AdhanNative) {
                    await plugins.AdhanNative.testAdhanNotification({ prayerKey, prayerName, muazzin });
                } else {
                    await plugins.LocalNotifications.schedule({ notifications: this.localizedNotifications([{
                        id: 99999, title: 'تجربة إشعار الأذان', body: prayerName,
                        schedule: { at: new Date(Date.now() + 1000), allowWhileIdle: true },
                        sound: this.prayerSound('adhan_' + muazzin), channelId: 'adhan_' + muazzin
                    }]) });
                }
                return { success: true };
            }
            if (typeof Notification === 'undefined') return { success: false, message: 'الإشعارات غير مدعومة في هذا المتصفح.' };
            const permission = Notification.permission === 'default' ? await Notification.requestPermission() : Notification.permission;
            if (permission !== 'granted') return { success: false, message: 'إذن الإشعارات مرفوض؛ غيّره من إعدادات المتصفح.' };
            const [message] = this.localizedNotifications([{title:'تجربة إشعار الأذان',body:prayerName}]);
            const options = { body: message.body, icon: 'assets/icon-192.png' };
            const reg = await navigator.serviceWorker?.getRegistration();
            if (reg) await reg.showNotification(message.title, options);
            else new Notification(message.title, options);
            return { success: true };
        } catch (e) {
            return { success: false, message: 'تعذّر إرسال الإشعار التجريبي.' };
        }
    },

    async openNotificationSettings() {
        if (window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.AdhanNative) {
            try {
                await window.Capacitor.Plugins.AdhanNative.openNotificationSettings();
            } catch(e) {
                console.warn("Cannot open notification settings:", e);
            }
        }
    },

    async openBatterySettings() {
        if (window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.AdhanNative) {
            try {
                await window.Capacitor.Plugins.AdhanNative.openBatteryOptimizationSettings();
            } catch(e) {
                console.warn("Cannot open battery settings:", e);
            }
        }
    },

    async checkExactAlarmPermission() {
        if (window.Capacitor?.getPlatform?.() !== 'android') return true;
        try {
            const plugins = window.Capacitor.Plugins;
            if (plugins.AdhanNative) return (await plugins.AdhanNative.checkExactAlarmPermission()).canSchedule === true;
            return (await plugins.LocalNotifications.checkExactNotificationSetting()).exact_alarm === 'granted';
        } catch { return false; }
    },

    async requestExactAlarmPermission() {
        if (window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.AdhanNative) {
            try {
                await window.Capacitor.Plugins.AdhanNative.requestExactAlarmPermission();
            } catch(e) {
                console.warn("Cannot request exact alarm permission:", e);
            }
        }
    },

    async requestFullScreenIntentPermission() {
        if (window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.AdhanNative?.requestFullScreenIntentPermission) {
            try {
                await window.Capacitor.Plugins.AdhanNative.requestFullScreenIntentPermission();
            } catch(e) {
                console.warn("Cannot request full screen intent permission:", e);
            }
        }
    },

    /**
     * إيقاف الأذان الجاري تشغيله في الخلفية فوراً
     */
    async stopAdhan() {
        try {
            if (window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.AdhanNative) {
                await window.Capacitor.Plugins.AdhanNative.stopAdhan();
            }
            const audioEl = document.getElementById("audio-adhan");
            if (audioEl) {
                audioEl.pause();
                audioEl.currentTime = 0;
            }
            const previewEl = document.getElementById("audio-adhan-preview");
            if (previewEl) {
                previewEl.pause();
                previewEl.currentTime = 0;
            }
        } catch(e) {
            console.warn("Error stopping native adhan:", e);
        }
    },

    /**
     * اختبار حقيقي في الخلفية والشاشة مقفلة (منبه أندرويد حقيقي / إشعار iOS مسموع)
     * type: "pre_prayer" (تنبيه مسبق 60 ثانية) أو "adhan" (أذان كامل 120 ثانية)
     */
    async scheduleBackgroundDiagnosticTest(type = "adhan", delaySeconds = null) {
        if (!window.Capacitor?.isNativePlatform?.()) return { success: false, message: 'اختبار الخلفية يحتاج تطبيق الهاتف؛ المتصفح لا يضمن التنبيه عند قفل الشاشة.' };
        if (!await this.requestPermissions()) return { success: false, message: 'فعّل إذن الإشعارات قبل الاختبار.' };
        await this.createNotificationChannels();
            await this.registerPrayerActions();
        if (window.Capacitor.getPlatform?.() === 'android' && !await this.checkExactAlarmPermission()) return { success: false, message: 'فعّل إذن المنبّهات الدقيقة من إعدادات الهاتف ثم أعد الاختبار.' };
        if (!delaySeconds) {
            delaySeconds = (type === "pre_prayer") ? 60 : 120;
        }
        const muazzin = this.getSelectedMuazzin();
        const triggerTime = new Date(Date.now() + (delaySeconds * 1000));
        const timeStr = triggerTime.toLocaleTimeString("ar-EG", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
        const isPreAlert = (type === "pre_prayer");
        const testTitle = isPreAlert ? "⏳ اختبار التنبيه المسبق للصلاة" : "🕌 اختبار الأذان في الخلفية";
        const testBody = isPreAlert ? "اقتربت الصلاة، تَهَيّأْ للوضوء والصلاة وأَقْبِلْ على الله بقلب خاشع 🌿" : "الله أكبر، الله أكبر.. حيّ على الصلاة، حيّ على الفلاح 🕋";

        // بلجن أصلي (أندرويد / iOS عبر AdhanNative)
        if (window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.AdhanNative) {
            try {
                const res = await window.Capacitor.Plugins.AdhanNative.scheduleDiagnosticTestAlarm({
                    type: type,
                    delaySeconds: delaySeconds,
                    muazzin: muazzin,
                    prayerName: isPreAlert ? "صلاة العصر (تنبيه مسبق)" : "صلاة العصر (أذان)"
                });
                return {
                    success: true,
                    type: type,
                    platform: "native_alarm",
                    delaySeconds: delaySeconds,
                    triggerTime: timeStr,
                    message: `تمت جدولة ${isPreAlert ? "التنبيه المسبق الناطق" : "الأذان الكامل"} في نظام الهاتف بعد ${delaySeconds} ثانية (${timeStr}). يرجى قفل شاشة الهاتف أو الخروج من التطبيق الآن للتأكد من انطلاق الصوت والتنبيه تلقائياً 📱✨`
                };
            } catch(e) {
                console.warn("Native diagnostic alarm failed:", e);
            }
        }

        // iOS أو Fallback عبر LocalNotifications
        if (window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.LocalNotifications) {
            try {
                await this.registerPrayerActions();
                const soundFile = this.prayerSound(isPreAlert ? 'pre_asr' : `adhan_${muazzin}`);
                const channelId = isPreAlert ? "prayer_pre_asr" : `adhan_${muazzin}`;
                await window.Capacitor.Plugins.LocalNotifications.schedule({
                    notifications: this.localizedNotifications([{
                        id: isPreAlert ? 99981 : 99982,
                        ...this.prayerImageOptions("asr"),
                        actionTypeId: "OPEN_PRAYER",
                        title: testTitle,
                        body: testBody,
                        schedule: { at: triggerTime, allowWhileIdle: true },
                        sound: soundFile,
                        channelId: channelId,
                        smallIcon: "res://ic_stat_icon",
                        iconColor: "#d4af37",
                        extra: { type: isPreAlert ? "pre_prayer_alert" : "adhan_call", prayerKey: "asr", muazzin: muazzin }
                    }])
                });
                return {
                    success: true,
                    type: type,
                    platform: "local_notifications",
                    delaySeconds: delaySeconds,
                    triggerTime: timeStr,
                    message: `تمت جدولة إشعار ${isPreAlert ? "التنبيه المسبق" : "الأذان"} بنجاح بعد ${delaySeconds} ثانية (${timeStr}). اقفل شاشة هاتفك للتجربة 📱`
                };
            } catch(e) {
                console.warn("LocalNotifications test failed:", e);
            }
        }

        return { success: false, platform: 'unsupported', message: 'تعذّرت جدولة اختبار الخلفية. راجع أذونات الهاتف؛ مؤقت المتصفح لا يضمن العمل والشاشة مقفولة.' };
    },

    /**
     * فحص صلاحيات المنبهات الدقيقة والإشعارات وتحسين البطارية وشاشة الأذان الكاملة
     */
    async checkPermissionsStatus() {
        if (window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.AdhanNative) {
            try {
                return await window.Capacitor.Plugins.AdhanNative.checkAlarmPermissions();
            } catch (e) {
                console.warn("Error checking alarm permissions:", e);
            }
        }
        if (window.Capacitor?.isNativePlatform?.() && window.Capacitor?.Plugins?.LocalNotifications?.checkPermissions) {
            try {
                const status = await window.Capacitor.Plugins.LocalNotifications.checkPermissions();
                return {
                    notificationsGranted: status?.display === 'granted',
                    exactAlarmsGranted: true,
                    batteryOptimizationsIgnored: true,
                    fullScreenIntentGranted: null
                };
            } catch (e) {
                console.warn("Error checking native notification permissions:", e);
            }
        }
        return {
            notificationsGranted: typeof Notification !== 'undefined' && Notification.permission === 'granted',
            exactAlarmsGranted: null,
            batteryOptimizationsIgnored: null,
            fullScreenIntentGranted: null
        };
    }
};

// إتاحة الكائن عالمياً
if (typeof window !== "undefined") {
    window.NativeAdhanService = NativeAdhanService;
    window.addEventListener?.('zad:language-change', async () => {
        if (!window.Capacitor?.isNativePlatform?.()) return;
        await NativeAdhanService.syncLanguage();
        try {
            NativeAdhanService.channelsCreated=false;
            NativeAdhanService.prayerActionsRegistered=false;
            try { sessionStorage.removeItem('zad_native_channels_lang'); sessionStorage.removeItem('zad_last_auto_sched'); } catch (_) {}
            await NativeAdhanService.createNotificationChannels();
            await NativeAdhanService.registerPrayerActions();
            if (localStorage.getItem('smart_notify_configured')==='true') await NativeAdhanService.scheduleLocalNotifications();
        } catch (error) { console.warn('Notification language update deferred',error); }
    });
}

// التهيئة التلقائية: ربط واجهة الإعدادات فورياً وتأجيل جسر الإشعارات الثقيل لما بعد الرسم الأول
if (typeof document !== "undefined") {
    const startNativeAdhan = () => {
        NativeAdhanService.initPrayerOverrides();
        if (typeof window !== "undefined" && typeof window.requestIdleCallback === "function") {
            window.requestIdleCallback(() => NativeAdhanService.init(), { timeout: 600 });
        } else {
            setTimeout(() => NativeAdhanService.init(), 120);
        }
    };
    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", startNativeAdhan, { once: true });
    } else {
        startNativeAdhan();
    }
}
