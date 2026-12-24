// Render the home prayer card before network scripts or the rest of the app load.
(function () {
    const valid = t => t && ['Fajr','Dhuhr','Asr','Maghrib','Isha'].every(k => /^(?:[01]\d|2[0-3]):[0-5]\d(?:\s|$)/.test(t[k] || ''));
    const signature = () => JSON.stringify([localStorage.getItem('selected_prayer_city'), localStorage.getItem('zad_prayer_method') || '', localStorage.getItem('zad_prayer_school') || '0', localStorage.getItem('gps_prayer_coords'), Intl.DateTimeFormat().resolvedOptions().timeZone,new Date().getTimezoneOffset()]);
    let homeCalendar = {};
    function readHomePrayerTimings() {
        homeCalendar = {};
        const now = new Date();
        const today = now.toLocaleDateString('en-CA');
        try {
            const verified = JSON.parse((window.zadVolatileVerification || localStorage.getItem('zad_prayer_verified')) || 'null');
            if (valid(window.prayerTimings) && verified?.date === today &&
                verified.city === (localStorage.getItem('selected_prayer_city') || 'Cairo') &&
                (!verified.gpsCoords || verified.gpsCoords === localStorage.getItem('gps_prayer_coords')) &&
                verified.method === (localStorage.getItem('zad_prayer_method') || '') &&
                verified.school === (localStorage.getItem('zad_prayer_school') === '1' ? '1' : '0') &&
                verified.offset === now.getTimezoneOffset() &&
                verified.zone === Intl.DateTimeFormat().resolvedOptions().timeZone &&
                (!verified.calendarDate || !window.zadPrayerCalendarDate || verified.calendarDate === window.zadPrayerCalendarDate(now, window.zadPrayerCalendarZone).toDateString())) {
                homeCalendar = { instants: window.zadPrayerInstants, tomorrow: window.zadTomorrowPrayer };
                return window.prayerTimings;
            }
        } catch (_) {}
        try {
            const key = signature();
            const saved = JSON.parse(localStorage.getItem('zad_home_prayer_snapshot') || 'null');
            if (saved?.date === today && saved.signature === key && valid(saved.timings)) {
                if (!saved.cityZone || Intl.DateTimeFormat('en-CA', { timeZone: saved.cityZone }).format(now) === saved.cityDate) {
                    homeCalendar = saved;
                    return saved.timings;
                }
            }
            const calendar = JSON.parse(localStorage.getItem('zad_alarm_days') || 'null');
            const selectionDate = calendar?.cityZone ? Intl.DateTimeFormat('en-CA', { timeZone: calendar.cityZone }).format(now) : today;
            const day = calendar?.signature === key && calendar.days?.find(d => d.date === selectionDate);
            if (day) {
                const timings = Object.fromEntries(Object.entries(day.timings).map(([k,v]) => [k, v.includes('T') ? v.slice(11,16) : v]));
                if (valid(timings)) {
                    homeCalendar = { instants: day.timings, cityZone: calendar.cityZone };
                    return timings;
                }
            }
        } catch (_) {}
        return null;
    }
    window.readHomePrayerTimings = readHomePrayerTimings;
    const visual = document.querySelector('.home-hero-visual');
    function updateHeroPhase(timings) {
        if (!visual) return;
        const now = new Date();
        const minutes = now.getHours() * 60 + now.getMinutes();
        function reached(key, fallback) {
            const stamp = homeCalendar.instants?.[key];
            if (stamp?.includes('T') && Number.isFinite(Date.parse(stamp))) return now >= new Date(stamp);
            const time = timings?.[key];
            if (!time) return minutes >= fallback;
            const [h, m] = time.slice(0, 5).split(':').map(Number);
            return minutes >= h * 60 + m;
        }
        const phase = reached('Isha', 20 * 60) ? 'night'
            : reached('Asr', 15 * 60) ? 'sunset'
            : reached('Sunrise', 7 * 60) ? 'day'
            : reached('Fajr', 5 * 60) ? 'dawn' : 'night';
        if (visual.dataset.phase !== phase) visual.dataset.phase = phase;
    }
        function updateHomePrayerCard() {
            const prayerNameEl = document.getElementById("daily-next-prayer-name");
            const prayerTimeEl = document.getElementById("daily-next-prayer-time");
            if (!prayerNameEl || !prayerTimeEl) return;

            const timings = readHomePrayerTimings();
            updateHeroPhase(timings);
            const iqama = timings && window.ZadIqama?.active(timings, homeCalendar.instants, new Date(),
                homeCalendar.cityZone || window.zadPrayerCalendarZone);
            const badge = document.querySelector('.home-prayer-badge');
            const language = document.documentElement.lang;
            const heading = iqama ? (language === 'en' ? 'Iqama' : language === 'ur' ? 'اقامت' : 'الإقامة')
                : (window.ZadI18n?.t('الصلاة القادمة') || 'الصلاة القادمة');
            if (badge && badge.textContent !== heading) badge.textContent = heading;
            const retry = document.getElementById('home-prayer-retry');
            if (retry) retry.hidden = !!timings || !window.zadPrayerLoadFailed;

            const toArabicDigits = (str) => String(str).replace(/[0-9]/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);

            const formatPrayerTime12H = (timeStr) => {
                if (!timeStr) return "--:--";
                const clean = timeStr.split(" ")[0];
                const [h, m] = clean.split(":").map(Number);
                if (isNaN(h) || isNaN(m)) return "--:--";
                const period = h >= 12 ? "م" : "ص";
                const formattedHour = h % 12 || 12;
                return `${toArabicDigits(formattedHour)}:${toArabicDigits(String(m).padStart(2, "0"))} ${period}`;
            };

            if (timings && ['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'].every(k => timings[k])) {
                const now = new Date();
                const prayersList = [
                    { name: "صلاة الفجر", key: "fajr", time: timings.Fajr },
                    { name: "صلاة الظهر", key: "dhuhr", time: timings.Dhuhr },
                    { name: "صلاة العصر", key: "asr", time: timings.Asr },
                    { name: "صلاة المغرب", key: "maghrib", time: timings.Maghrib },
                    { name: "صلاة العشاء", key: "isha", time: timings.Isha }
                ];

                let nextP = null;
                let nextPIndex = -1;
                let nextPDate = null;
                let minDiff = Infinity;
                const prayerDate = (key, fallback) => {
                    const stamp = homeCalendar.instants?.[key[0].toUpperCase() + key.slice(1)];
                    return typeof stamp === 'string' && stamp.includes('T') && Number.isFinite(Date.parse(stamp)) ? new Date(stamp) : fallback;
                };

                for (let i = 0; i < prayersList.length; i++) {
                    const p = prayersList[i];
                    if (!p.time) continue;
                    const clean = p.time.split(" ")[0];
                    const [h, m] = clean.split(":").map(Number);
                    if (isNaN(h) || isNaN(m)) continue;
                    const pDate = prayerDate(p.key, new Date(now.getFullYear(), now.getMonth(), now.getDate(), h, m, 0));
                    const diff = pDate.getTime() - now.getTime();
                    if (diff > 0 && diff < minDiff) {
                        minDiff = diff;
                        nextP = { ...p, diffMs: diff, cleanTime: clean };
                        nextPIndex = i;
                        nextPDate = pDate;
                    }
                }

                if (!nextP) {
                    const stamp = homeCalendar.tomorrow?.Fajr;
                    const hasTomorrow = typeof stamp === 'string' && stamp.includes('T') && Number.isFinite(Date.parse(stamp));
                    const hasVerifiedToday = Number.isFinite(Date.parse(homeCalendar.instants?.Fajr));
                    const fajrClean = hasTomorrow ? stamp.slice(11,16) : (hasVerifiedToday ? '' : timings.Fajr.split(" ")[0]);
                    const [fh, fm] = fajrClean.split(":").map(Number);
                    const tomorrowFajr = hasTomorrow ? new Date(stamp) :
                        (fajrClean ? new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, fh, fm, 0) : null);
                    nextP = {
                        name: "صلاة الفجر",
                        key: "fajr",
                        time: fajrClean,
                        cleanTime: fajrClean,
                        diffMs: tomorrowFajr ? Math.max(0, tomorrowFajr.getTime() - now.getTime()) : null
                    };
                    nextPIndex = 0;
                    nextPDate = tomorrowFajr;
                }

                // اسم الصلاة في البطاقة الرئيسية
                if (iqama) {
                    nextPIndex = prayersList.findIndex(p => p.key === iqama.prayer.toLowerCase());
                    nextP = {...prayersList[nextPIndex], time:iqama.time, cleanTime:iqama.time, diffMs:iqama.end-now};
                    nextPDate = new Date(iqama.end);
                }
                prayerNameEl.textContent = nextP.name;

                // حساب الوقت المتبقي
                const totalMins = Math.max(0, Math.floor(nextP.diffMs / 60000));
                const hours = Math.floor(totalMins / 60);
                const mins = totalMins % 60;
                let remainingBadgeText = '';
                let remainingLegacyText = '';

                if (nextP.diffMs === null) {
                    remainingBadgeText = '--:--';
                } else if (hours > 0) {
                    remainingBadgeText = `متبقي ${toArabicDigits(hours)} س و ${toArabicDigits(mins)} د`;
                    remainingLegacyText = ` (متبقي ${hours} س و ${mins} د)`;
                } else if (mins > 0) {
                    remainingBadgeText = `متبقي ${toArabicDigits(mins)} د`;
                    remainingLegacyText = ` (متبقي ${mins} د)`;
                } else {
                    remainingBadgeText = `متبقي أقل من دقيقة`;
                    remainingLegacyText = ` (متبقي أقل من دقيقة)`;
                }

                // تحديث العداد والموعد في البطاقة الرئيسية
                const homeRemainingEl = document.getElementById("home-prayer-remaining");
                if (homeRemainingEl) homeRemainingEl.textContent = iqama ? iqama.countdown : remainingBadgeText;

                const homeTimeEl = document.getElementById("home-prayer-time");
                if (homeTimeEl) homeTimeEl.textContent = formatPrayerTime12H(nextP.time);

                // حساب نسبة شريط التقدم بين الصلاة السابقة والقادمة
                const progressBarEl = document.getElementById("home-prayer-progress-bar");
                if (progressBarEl) {
                    let prevPDate = null;
                    if (nextPIndex > 0) {
                        const prevP = prayersList[nextPIndex - 1];
                        const [ph, pm] = (prevP.time || "00:00").split(" ")[0].split(":").map(Number);
                        prevPDate = prayerDate(prevP.key, new Date(now.getFullYear(), now.getMonth(), now.getDate(), ph, pm, 0));
                    } else if (nextPDate) {
                        const [ih, im] = (timings.Isha || "20:00").split(" ")[0].split(":").map(Number);
                        const priorIsha = new Date(nextPDate.getFullYear(), nextPDate.getMonth(), nextPDate.getDate() - 1, ih, im, 0);
                        const todayIsha = prayerDate('isha', priorIsha);
                        prevPDate = todayIsha < nextPDate ? todayIsha : priorIsha;
                    }
                    if (iqama) prevPDate = new Date(iqama.start);
                    let pct = 0;
                    if (prevPDate && nextPDate && nextPDate > prevPDate) {
                        const elapsed = now.getTime() - prevPDate.getTime();
                        const total = nextPDate.getTime() - prevPDate.getTime();
                        if (total > 0) {
                            pct = Math.min(100, Math.max(0, (elapsed / total) * 100));
                        }
                    }
                    progressBarEl.style.width = `${pct}%`;
                }

                // تحديث شريط الصلوات الخمس وتحديد الصلاة القادمة
                const setStripVal = (id, time) => {
                    const el = document.getElementById(id);
                    if (el) el.textContent = formatPrayerTime12H(time);
                };
                setStripVal("home-time-fajr", timings.Fajr);
                setStripVal("home-time-dhuhr", timings.Dhuhr);
                setStripVal("home-time-asr", timings.Asr);
                setStripVal("home-time-maghrib", timings.Maghrib);
                setStripVal("home-time-isha", timings.Isha);

                const activeKey = (nextP.key === "sunrise") ? "dhuhr" : nextP.key;
                ["fajr", "dhuhr", "asr", "maghrib", "isha"].forEach(k => {
                    const stripItem = document.getElementById(`home-strip-${k}`);
                    if (stripItem) {
                        if (k === activeKey) {
                            stripItem.classList.add("is-active");
                        } else {
                            stripItem.classList.remove("is-active");
                        }
                    }
                });

                // النص للتوافق القديم
                const clean = nextP.cleanTime;
                const [h, m] = clean.split(":").map(Number);
                const period = h >= 12 ? "م" : "ص";
                const formattedHour = h % 12 || 12;
                const formattedTime = `${formattedHour}:${String(m).padStart(2, "0")} ${period}`;
                prayerTimeEl.textContent = iqama ? heading + ' ' + formattedTime : `موعد الأذان: ${formattedTime}${remainingLegacyText}`;
                return;
            }

            // في حال عدم توفر مواقيت إطلاقاً، إبقاء العبارة الترحيبية اللطيفة دون إظهار أخطاء شبكة
            if (!prayerNameEl.textContent || prayerNameEl.textContent === 'المواقيت غير متاحة') {
                prayerNameEl.textContent = 'صلاتك في وقتها';
                prayerTimeEl.textContent = 'تختلف المواقيت حسب مدينتك';
            }
            const fallbackProgress = document.getElementById("home-prayer-progress-bar");
            if (fallbackProgress) fallbackProgress.style.width = "0%";
            const fallbackRem = document.getElementById("home-prayer-remaining");
            if (fallbackRem) fallbackRem.textContent = 'جارٍ تحديث مواقيت مدينتك…';
            const fallbackTime = document.getElementById("home-prayer-time");
            if (fallbackTime) fallbackTime.textContent = '--:--';
            if (window.zadPrayerLoadFailed && fallbackRem) {
                const message = 'تعذّر تحميل مواقيت الصلاة';
                fallbackRem.textContent = window.ZadI18n?.t(message) || message;
            }
            document.querySelectorAll('.home-strip-item.is-active').forEach(slot => slot.classList.remove('is-active'));
            document.querySelectorAll('.home-strip-time').forEach(time => { time.textContent = '--:--'; });
        }


    function updateHomeCityPill() {
        const cityPill = document.getElementById('home-prayer-city');
        const cityNameEl = document.getElementById('home-prayer-city-name');
        if (!cityPill || !cityNameEl) return;
        try {
            const rawCity = localStorage.getItem('selected_prayer_city') || 'Cairo';
            let label = '';
            if (rawCity === 'gps') {
                const gpsName = (localStorage.getItem('gps_city_name') || window.ZadLocation?.savedCityName?.() || '').trim();
                label = gpsName ? gpsName : 'موقعي';
            } else {
                const found = window.ZadPrayerCities?.[rawCity];
                if (!found) return; // The city catalogue loads after the early prayer card.
                label = found.label || found.city || rawCity;
            }
            if (label) {
                cityNameEl.textContent = window.ZadI18n?.t(label) || label;
                cityPill.hidden = false;
            }
        } catch (_) {}
    }

    window.updateHomePrayerCard = updateHomePrayerCard;
    document.getElementById('home-prayer-retry')?.addEventListener('click', () => {
        const city = localStorage.getItem('selected_prayer_city') || 'Cairo';
        if (city === 'gps' && !localStorage.getItem('gps_prayer_coords') && window.requestGPSPosition) {
            window.requestGPSPosition(false);
        } else {
            window.fetchPrayerTimes?.(city);
            updateHomePrayerCard();
        }
    });
    document.addEventListener('zad:prayer-updated', () => {
        if (window.zadPrayerVerified && valid(window.prayerTimings)) {
            try {
                const now = new Date();
                const cityZone = window.zadPrayerCalendarZone;
                localStorage.setItem('zad_home_prayer_snapshot', JSON.stringify({
                    date: now.toLocaleDateString('en-CA'), signature: signature(), timings: window.prayerTimings,
                    instants: window.zadPrayerInstants, tomorrow: window.zadTomorrowPrayer, cityZone,
                    cityDate: cityZone ? Intl.DateTimeFormat('en-CA', { timeZone: cityZone }).format(now) : null
                }));
            } catch (_) {}
        }
        updateHomePrayerCard();
        updateHomeCityPill();
    });
    document.addEventListener('DOMContentLoaded', updateHomeCityPill);
    document.addEventListener('zad:location-updated', updateHomeCityPill);
    window.addEventListener('pageshow', updateHomeCityPill);
    window.addEventListener('zad:language-change', updateHomeCityPill);
    document.addEventListener('visibilitychange', () => {
        if (!document.hidden) {
            updateHomePrayerCard();
            updateHomeCityPill();
        }
    });
    updateHomePrayerCard();
    updateHomeCityPill();
    window.addEventListener('pageshow', updateHomePrayerCard);
    window.addEventListener('storage', event => { if (event.key === window.ZadIqama?.key) updateHomePrayerCard(); });
    setInterval(() => { if (!document.hidden) updateHomePrayerCard(); }, 1000);
})();
