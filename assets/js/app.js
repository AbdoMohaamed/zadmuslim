window.ZAD_APP_SHARE_URL = (() => {
    const platform = window.Capacitor?.isNativePlatform?.() ? window.Capacitor.getPlatform?.() : 'web';
    const webUrl = 'https://zadmuslim-zeta.vercel.app/';
    if (platform === 'android') return 'https://play.google.com/store/apps/details?id=com.abdomohamed.zadmuslim';
    if (platform === 'ios') {
        const appBanner = document.querySelector('meta[name="apple-itunes-app"]')?.content;
        const appId = appBanner?.match(/(?:^|,)\s*app-id\s*=\s*(\d+)\s*(?:,|$)/)?.[1];
        if (appId) return `https://apps.apple.com/app/id${appId}`;
    }
    return webUrl;
})();

/**
 * الرابط العام المعتمد للمشاركة والإهداء في الويب وتطبيق الهاتف
 */
window.getPublicAppUrl = function(pathAndQuery = "") {
    let base = "https://zadmuslim-zeta.vercel.app/";
    const isNative = (typeof window !== "undefined" && window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());
    if (!isNative && typeof window !== "undefined" && window.location && window.location.hostname && !["localhost", "127.0.0.1", ""].includes(window.location.hostname) && !window.location.hostname.includes("capacitor")) {
        base = window.location.origin + window.location.pathname;
    }
    if (!pathAndQuery) return base;
    if (pathAndQuery.startsWith("?") || pathAndQuery.startsWith("#")) {
        return base.replace(/\/+$/, "") + pathAndQuery;
    }
    return base.replace(/\/+$/, "") + "/" + pathAndQuery.replace(/^\/+/, "");
};

// كشف أجهزة iOS و Android و Capacitor لتأمين الحواف الآمنة للجزيرة التفاعلية وضبط الرأس
(function initSafeAreaDetection() {
    try {
        const ua = navigator.userAgent || '';
        const isIOS = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
        const isAndroid = /Android/i.test(ua) || (window.Capacitor && window.Capacitor.getPlatform && window.Capacitor.getPlatform() === 'android');
        if (isIOS) {
            document.documentElement.classList.add('ios-device');
        } else if (isAndroid) {
            document.documentElement.classList.add('android-device');
        }
        if (window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform()) {
            document.documentElement.classList.add('capacitor-native-app');
        }
    } catch(e) {}
})();

// قياس وتحديث ارتفاع الهيدر الفعلي لدعم الحواف الآمنة والجزيرة التفاعلية (Dynamic Island & Safe Area)
function updateNavbarActualHeight() {
    try {
        const navbar = document.querySelector('.navbar') || document.querySelector('header.top');
        if (navbar) {
            const h = navbar.getBoundingClientRect().height || navbar.offsetHeight;
            if (h > 0) {
                document.documentElement.style.setProperty('--navbar-actual-height', `${Math.round(h)}px`);
            }
        }
    } catch(e) {}
}
window.addEventListener('resize', updateNavbarActualHeight);
window.addEventListener('orientationchange', () => setTimeout(updateNavbarActualHeight, 250));
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', updateNavbarActualHeight);
} else {
    updateNavbarActualHeight();
}

/* ==========================================================================
   Smart Scroll Header (إظهار الهيدر عند التمرير لأعلى وإخفاؤه عند التمرير لأسفل)
   ========================================================================== */
function initSmartHeaderScroll() {
    if (window._smartHeaderScrollInitialized) return;
    window._smartHeaderScrollInitialized = true;

    let lastScrollY = Math.max(0, window.pageYOffset || document.documentElement.scrollTop || 0);
    let ticking = false;
    const scrollThreshold = 8; // عتبة الحركة لتفادي الاهتزاز مع اللمس الدقيق
    const minScrollToShowHide = 45; // لا يتم الإخفاء إذا كان المستخدم قريباً جداً من قمة الصفحة

    function getHeaders() {
        return document.querySelectorAll('.app-native-header, header.top');
    }

    function isAnyModalOpen() {
        return Boolean(
            document.body.classList.contains('modal-open') ||
            document.body.classList.contains('no-scroll') ||
            document.querySelector('.modal.active, .modal.show, .custom-modal.active, .native-overlay.active, .real-mushaf-card.mushaf-fullscreen-mode, .mushaf-fullscreen')
        );
    }

    function updateHeader() {
        const currentScrollY = Math.max(0, window.pageYOffset || document.documentElement.scrollTop || 0);
        const headers = getHeaders();
        
        if (!headers.length) {
            ticking = false;
            return;
        }

        // إذا كانت نافذة منبثقة أو وضع القراءة بملء الشاشة مفعلاً، نظهر الهيدر ونخرج
        if (isAnyModalOpen()) {
            headers.forEach(h => h.classList.remove('header-hidden'));
            lastScrollY = currentScrollY;
            ticking = false;
            return;
        }

        // عند الوصول إلى أعلى الصفحة (أول 25px)، يظهر الهيدر دائماً
        if (currentScrollY <= 25) {
            headers.forEach(h => h.classList.remove('header-hidden'));
        } 
        // تمرير لأسفل وتجاوز العتبة: إخفاء الهيدر بسلاسة
        else if (currentScrollY > lastScrollY + scrollThreshold && currentScrollY > minScrollToShowHide) {
            headers.forEach(h => h.classList.add('header-hidden'));
        } 
        // تمرير لأعلى وتجاوز العتبة: إظهار الهيدر بسلاسة
        else if (currentScrollY < lastScrollY - scrollThreshold) {
            headers.forEach(h => h.classList.remove('header-hidden'));
        }

        lastScrollY = currentScrollY;
        ticking = false;
    }

    window.addEventListener('scroll', () => {
        if (!ticking) {
            window.requestAnimationFrame(updateHeader);
            ticking = true;
        }
    }, { passive: true });

    // إعادة إظهار الهيدر دائماً عند النقر على أيقونات التنقل أو الشعار أو أزرار التطبيق
    document.addEventListener('click', (e) => {
        if (e.target.closest('.app-nav-tab, .mobilebar-link, .app-icon-btn, .logo, .mobile-toggle')) {
            getHeaders().forEach(h => h.classList.remove('header-hidden'));
        }
    }, { passive: true });

    window.resetHeaderVisibility = function() {
        getHeaders().forEach(h => h.classList.remove('header-hidden'));
        lastScrollY = Math.max(0, window.pageYOffset || document.documentElement.scrollTop || 0);
    };
}

// تهيئة فورية للهيدر إذا تم تحميل المستند بالفعل
if (document.readyState !== 'loading') {
    initSmartHeaderScroll();
}

function scheduleServiceInit(sectionIds, fn, idleDelay = 120) {
    const isServicesPage = !!document.getElementById('services-directory');
    if (!isServicesPage) {
        fn();
        return;
    }
    const activeHash = (location.hash || '').replace(/^#/, '').split('?')[0];
    if (!sectionIds || sectionIds.includes(activeHash)) {
        fn();
        return;
    }
    let done = false;
    const run = () => {
        if (done) return;
        done = true;
        document.removeEventListener('zad:service-view-change', onViewChange);
        fn();
    };
    const onViewChange = event => {
        if (event.detail?.sectionId !== undefined) {
            if (sectionIds.includes(event.detail.sectionId)) run();
            return;
        }
        const activeElId = document.querySelector('.service-view-section.active-service-view')?.id || '';
        const current = activeElId || (location.hash || '').replace(/^#/, '').split('?')[0];
        if (sectionIds.includes(current)) run();
    };
    document.addEventListener('zad:service-view-change', onViewChange);
    // On phones, hidden sections must not compete with navigation or start media work.
    if (window.ZadRouteLoading?.onDemandServices?.()) return;
    if (typeof window.requestIdleCallback === 'function') {
        window.requestIdleCallback(run, { timeout: 1200 + idleDelay });
    } else {
        setTimeout(run, idleDelay);
    }
}

document.addEventListener("DOMContentLoaded", () => {
    updateNavbarActualHeight();
    initSmartHeaderScroll();
    // 1. تهيئة اسم الجد والمعلومات الرئيسية والتقويم الهجري
    initDeceasedInfo();
    initHijriDate();
    initOfflineIndicator();

    // 2. تهيئة الأدعية وسلايدر Swiper
    scheduleServiceInit(['prayers'], initPrayersSwiper, 120);

    // 3. تهيئة السبحة الإلكترونية والعداد الموحد
    scheduleServiceInit(['smart-dhikr-panel'], initTasbeeh, 140);

    // 4. تهيئة سكشن المصحف وختمة القرآن الموحد
    scheduleServiceInit(['quran-khatma'], () => {
        initQuranKhatmaTabs();
        initKhatma();
    }, 160);

    // 5. تهيئة أذكار اليوم وحصن المسلم التفاعلية
    scheduleServiceInit(['azkar'], initSmartAzkar, 180);

    // 6. تهيئة نافذة إضافة دعاء
    initAddPrayerModal();

    // 7. تهيئة أزرار المشاركة والنسخ
    initShareButtons();

    // 8. تهيئة مشغل التلاوة الخاشعة وإذاعة القرآن الكريم
    initAudioPlayer();
    initLiveRadio();

    // 9. تهيئة تطبيق الهاتف التقدمي (PWA) وزر الرجوع الذكي للأندرويد
    initPWA();
    initAndroidBackButton();

    // 10. تهيئة مواقيت الصلاة وساعة الاستجابة ومواسم الصيام وبوصلة القبلة وتحديد الموقع GPS وصوت الأذان
    initPrayerTimes();
    initGPSLocation();
    scheduleServiceInit(['prayer-times'], initFastingTracker, 200);
    scheduleServiceInit(['qibla-section'], initQiblaCompass, 220);
    initAdhanNotifications();
    initMuazzinSelector();
    checkUrlForAdhanAutoPlay();

    // 11. تهيئة جدول الورد والمهام الإيمانية وتتابع الإنجاز (Streak)
    scheduleServiceInit(['daily-wird'], initDailyWird, 100);

    // 12. تهيئة بطاقة قبس اليوم (آية وحديث اليوم ومشاركة الستوري)
    initDailyWisdom();

    // 13. تهيئة موسوعة الأدعية النبوية المبوبة
    scheduleServiceInit(['categorized-duas'], initCategorizedDuas, 240);

    // 14. تهيئة صانع بطاقات الأدعية المصورة
    scheduleServiceInit(['prayers', 'categorized-duas'], initDuaCardGenerator, 260);

    // 15. تهيئة دليل وآداب زيارة القبور
    scheduleServiceInit(['cemetery-guide'], initCemeteryGuide, 280);
});

/* ==========================================================================
   1. معلومات المتوفى
   ========================================================================== */
function initDeceasedInfo() {
    const nameElements = document.querySelectorAll(".deceased-name");
    nameElements.forEach(el => {
        el.textContent = DECEASED_INFO.name;
    });

    const bioElement = document.getElementById("deceased-bio");
    if (bioElement) {
        bioElement.textContent = DECEASED_INFO.shortBio;
    }
}

/**
 * حساب وعرض التاريخ الهجري والميلادي واليوم بتنسيق عربي كامل وفاخر
 */
function localizedCalendarParts(date, offsetDays = 0) {
    if (!window.ZadI18n || window.ZadI18n.language === 'ar') return null;
    const locale = window.ZadI18n.locale();
    const hijri = new Date(date.getTime() + offsetDays * 86400000);
    const options = {day:'numeric',month:'long',year:'numeric'};
    // Some WebViews format the Islamic calendar with Gregorian month names
    // and era labels in Urdu. Use its calendar numbers and our month names.
    const hijriOptions = {day:'numeric', month:'numeric', year:'numeric'};
    let parts;
    try { parts = new Intl.DateTimeFormat('en', {...hijriOptions, calendar:'islamic-umalqura'}).formatToParts(hijri); }
    catch { parts = new Intl.DateTimeFormat('en', {...hijriOptions, calendar:'islamic'}).formatToParts(hijri); }
    const values = Object.fromEntries(parts.map(({type, value}) => [type, value]));
    const months = ['محرّم', 'صفر', 'ربيع الأول', 'ربيع الآخر', 'جمادى الأولى', 'جمادى الآخرة', 'رجب', 'شعبان', 'رمضان', 'شوّال', 'ذو القعدة', 'ذو الحجة'];
    const month = window.ZadI18n.t(months[Number(values.month) - 1]);
    const era = window.ZadI18n.language === 'ur' ? 'ھ' : 'AH';
    const hijriPart = `${values.day} ${month} ${values.year} ${era}`;
    return { weekday:new Intl.DateTimeFormat(locale,{weekday:'long'}).format(date), hijriPart, gregPart:new Intl.DateTimeFormat(locale,{...options,calendar:'gregory'}).format(date) };
}

function getFullFormattedDate(date = new Date()) {
    let offsetDays = 0;
    try {
        offsetDays = parseInt(localStorage.getItem('zad_hijri_offset') || '0', 10) || 0;
    } catch (e) {}
    const localized = localizedCalendarParts(date, offsetDays);
    if (localized) return localized.weekday + (window.ZadI18n.language === 'en' ? ', ' : '، ') + localized.hijriPart + ' • ' + localized.gregPart;
    const hijriDate = new Date(date.getTime() + (offsetDays * 86400000));

    // 1. اليوم (اسم يوم الأسبوع بالعربية)
    const WEEKDAYS = ["الأحد", "الإثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];
    const weekday = WEEKDAYS[date.getDay()] || "";

    // 2. التاريخ الهجري (أم القرى مع الاحتياطي الخوارزمي)
    const HIJRI_MONTHS = [
        "المحرّم", "صفر", "ربيع الأول", "ربيع الآخر",
        "جمادى الأولى", "جمادى الآخرة", "رجب", "شعبان",
        "رمضان", "شوّال", "ذو القعدة", "ذو الحجة"
    ];
    let hijriPart = "";
    try {
        const hFormatter = new Intl.DateTimeFormat('ar-SA-u-ca-islamic-umalqura', {
            day: 'numeric',
            month: 'long',
            year: 'numeric'
        });
        hijriPart = hFormatter.format(hijriDate).replace(/(?:\s*هـ\.?|\s+ه\.?)+$/g, '').trim() + " هـ";
    } catch (e) {
        try {
            const hFallback = new Intl.DateTimeFormat('ar-SA-u-ca-islamic', {
                day: 'numeric',
                month: 'long',
                year: 'numeric'
            });
            hijriPart = hFallback.format(hijriDate).replace(/(?:\s*هـ\.?|\s+ه\.?)+$/g, '').trim() + " هـ";
        } catch (err) {
            const jd = Math.floor(hijriDate.getTime() / 86400000) + 2440587.5;
            const l = Math.floor(jd - 1948440 + 10632);
            const n = Math.floor((l - 1) / 10631);
            const l2 = l - 10631 * n + 354;
            const j = (Math.floor((10985 - l2) / 5316)) * (Math.floor((50 * l2) / 17719)) + (Math.floor(l2 / 5670)) * (Math.floor((43 * l2) / 15238));
            const l3 = l2 - (Math.floor((30 - j) / 15)) * (Math.floor((17719 * j) / 50)) - (Math.floor(j / 16)) * (Math.floor((15238 * j) / 43)) + 29;
            const m = Math.floor((24 * l3) / 709);
            const d = l3 - Math.floor((709 * m) / 24);
            const y = 30 * n + j - 30;
            hijriPart = `${d} ${HIJRI_MONTHS[(m - 1 + 12) % 12]} ${y} هـ`;
        }
    }

    // 3. التاريخ الميلادي (محدد صراحة بتقويم gregory لتفادي فرض التقويم الهجري في بيئات ar-SA)
    const GREGORIAN_MONTHS = [
        "يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو",
        "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"
    ];
    let gregPart = "";
    try {
        const gFormatter = new Intl.DateTimeFormat('ar-EG-u-ca-gregory', {
            day: 'numeric',
            month: 'long',
            year: 'numeric'
        });
        gregPart = gFormatter.format(date);
        if (!gregPart.includes("م")) gregPart += " م";
    } catch (e) {
        const d = date.getDate();
        const m = GREGORIAN_MONTHS[date.getMonth()];
        const y = date.getFullYear();
        gregPart = `${d} ${m} ${y} م`;
    }

    // دمج اليوم والتاريخ الهجري والتاريخ الميلادي
    if (weekday && hijriPart && gregPart) {
        return `${weekday}، ${hijriPart} • ${gregPart}`;
    } else if (hijriPart && gregPart) {
        return `${hijriPart} - ${gregPart}`;
    } else if (weekday && gregPart) {
        return `${weekday}، ${gregPart}`;
    }
    return gregPart || weekday || "تاريخ اليوم المبارك";
}
window.getFullFormattedDate = getFullFormattedDate;

/**
 * حساب وعرض التاريخ الهجري والميلادي واليوم في الواجهة
 */
function initHijriDate() {
    const heroHijriEl = document.getElementById("hero-hijri-date-text");
    const prayerHijriEl = document.getElementById("prayer-hijri-text");
    const todayEl = document.getElementById("today");

    let offsetDays = 0;
    try {
        offsetDays = parseInt(localStorage.getItem('zad_hijri_offset') || '0', 10) || 0;
    } catch (e) {}

    const now = new Date();
    const hijriDate = new Date(now.getTime() + (offsetDays * 86400000));

    const ARABIC_WEEKDAYS = [
        "الأحد", "الإثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"
    ];
    const HIJRI_MONTHS = [
        "محرم", "صفر", "ربيع الأول", "ربيع الآخر",
        "جمادى الأولى", "جمادى الآخرة", "رجب", "شعبان",
        "رمضان", "شوال", "ذو القعدة", "ذو الحجة"
    ];
    const GREGORIAN_MONTHS = [
        "يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو",
        "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"
    ];

    let weekday = ARABIC_WEEKDAYS[now.getDay()];

    let hijriPart = "";
    try {
        const hFormatter = new Intl.DateTimeFormat('ar-SA-u-ca-islamic-umalqura', {
            day: 'numeric',
            month: 'long',
            year: 'numeric'
        });
        hijriPart = hFormatter.format(hijriDate).replace(/(?:\s*هـ\.?|\s+ه\.?)+$/g, '').trim() + " هـ";
    } catch (e) {
        try {
            const hFallback = new Intl.DateTimeFormat('ar-SA-u-ca-islamic', {
                day: 'numeric',
                month: 'long',
                year: 'numeric'
            });
            hijriPart = hFallback.format(hijriDate).replace(/(?:\s*هـ\.?|\s+ه\.?)+$/g, '').trim() + " هـ";
        } catch (err) {
            hijriPart = `${hijriDate.getDate()} هـ`;
        }
    }

    let gregPart = "";
    try {
        const gFormatter = new Intl.DateTimeFormat('ar-EG-u-ca-gregory', {
            day: 'numeric',
            month: 'long',
            year: 'numeric'
        });
        gregPart = gFormatter.format(now);
        if (!gregPart.includes("م")) gregPart += " م";
    } catch (e) {
        const d = now.getDate();
        const m = GREGORIAN_MONTHS[now.getMonth()];
        const y = now.getFullYear();
        gregPart = `${d} ${m} ${y} م`;
    }

    const localized = localizedCalendarParts(now, offsetDays);
    if (localized) ({weekday, hijriPart, gregPart} = localized);
    const dateSeparator = window.ZadI18n?.language === 'en' ? ', ' : '، ';
    const fullFormatted = weekday + dateSeparator + hijriPart + ' • ' + gregPart;

    if (todayEl) {
        todayEl.setAttribute("aria-label", fullFormatted);
        todayEl.innerHTML = `
            <div class="home-date-pill">
                <span class="date-chip date-chip-hijri">
                    <i class="fa-solid fa-moon text-gold"></i>
                    <span class="date-hijri-text">${weekday}${dateSeparator}${hijriPart}</span>
                </span>
                <span class="date-chip-divider" aria-hidden="true">✦</span>
                <span class="date-chip date-chip-greg">
                    <i class="fa-regular fa-calendar-days text-emerald-400"></i>
                    <span class="date-greg-text">${gregPart}</span>
                </span>
            </div>
        `;
    }
    window.initDailyQuranVerse?.();

    let formattedDate = weekday + dateSeparator + hijriPart;
    if (heroHijriEl) heroHijriEl.textContent = formattedDate;
    if (prayerHijriEl) prayerHijriEl.textContent = formattedDate;
}
window.initHijriDate = initHijriDate;
window.addEventListener("zad:language-change", initHijriDate);

/* ==========================================================================
   آية اليوم المتجددة تلقائياً (Daily Quranic Verse)
   ========================================================================== */
/* ==========================================================================
   2. سلايدر الأدعية (Swiper.js) والمزامنة السحابية (Firebase Realtime)
   ========================================================================== */
let prayersSwiperInstance = null;
let allPrayers = [];
let firebaseDb = null;
let prayersRef = null;

/**
 * تحويل الطابع الزمني (Timestamp) إلى نص نسبي عربي بليغ ودقيق
 * (الآن، منذ دقيقة، منذ دقيقتين، منذ 5 دقائق، منذ ساعتين، منذ يوم، إلخ)
 */
function formatArabicRelativeTime(timestamp) {
    if (!timestamp || isNaN(timestamp)) return null;
    const now = Date.now();
    const diff = Math.max(0, now - Number(timestamp));

    const seconds = Math.floor(diff / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);
    const months = Math.floor(days / 30);
    const years = Math.floor(days / 365);

    if (seconds < 60) {
        return "الآن";
    } else if (minutes === 1) {
        return "منذ دقيقة";
    } else if (minutes === 2) {
        return "منذ دقيقتين";
    } else if (minutes >= 3 && minutes <= 10) {
        return `منذ ${minutes} دقائق`;
    } else if (minutes < 60) {
        return `منذ ${minutes} دقيقة`;
    } else if (hours === 1) {
        return "منذ ساعة";
    } else if (hours === 2) {
        return "منذ ساعتين";
    } else if (hours >= 3 && hours <= 10) {
        return `منذ ${hours} ساعات`;
    } else if (hours < 24) {
        return `منذ ${hours} ساعة`;
    } else if (days === 1) {
        return "منذ يوم";
    } else if (days === 2) {
        return "منذ يومين";
    } else if (days >= 3 && days <= 10) {
        return `منذ ${days} أيام`;
    } else if (days < 30) {
        return `منذ ${days} يوماً`;
    } else if (months === 1) {
        return "منذ شهر";
    } else if (months === 2) {
        return "منذ شهرين";
    } else if (months >= 3 && months <= 10) {
        return `منذ ${months} أشهر`;
    } else if (months < 12) {
        return `منذ ${months} شهراً`;
    } else if (years === 1) {
        return "منذ عام";
    } else if (years === 2) {
        return "منذ عامين";
    } else {
        return `منذ ${years} أعوام`;
    }
}

/**
 * فك تشفير الطابع الزمني من معرف Firebase Push ID تلقائياً
 */
function decodeFirebasePushIdTimestamp(id) {
    if (!id || typeof id !== 'string' || id.length < 8) return 0;
    const PUSH_CHARS = "-0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ_abcdefghijklmnopqrstuvwxyz";
    let time = 0;
    for (let i = 0; i < 8; i++) {
        const c = id.charAt(i);
        const idx = PUSH_CHARS.indexOf(c);
        if (idx === -1) return 0;
        time = (time * 64) + idx;
    }
    return time;
}

/**
 * استخراج الطابع الزمني وتحديد النص المعروض لتاريخ الدعاء
 */
function getPrayerDisplayDate(prayer) {
    let ts = prayer.timestamp;

    // استخراج الطابع الزمني من user_TIMESTAMP للأدعية المحلية السابقة
    if (!ts && typeof prayer.id === "string" && prayer.id.startsWith("user_")) {
        const extracted = parseInt(prayer.id.replace("user_", ""), 10);
        if (!isNaN(extracted) && extracted > 1600000000000) {
            ts = extracted;
            prayer.timestamp = ts;
        }
    }

    // استخراج الطابع الزمني من معرف فيربيز push id إن لم يكن مسجلاً كخاصية
    if (!ts && typeof prayer.id === "string" && prayer.id.startsWith("-")) {
        const decoded = decodeFirebasePushIdTimestamp(prayer.id);
        if (decoded > 1600000000000) {
            ts = decoded;
            prayer.timestamp = ts;
        }
    }

    if (ts) {
        const formatted = formatArabicRelativeTime(ts);
        if (formatted) return formatted;
    }

    // إذا كان محفوظاً كنص "الآن" قديماً ولا يوجد وقت محدد
    if (prayer.date === "الآن") {
        return "منذ قليل";
    }

    return prayer.date || "مؤخراً";
}

/**
 * تحديث تواريخ الأدعية المعروضة تلقائياً كل 30 ثانية لتتحول "الآن" إلى "منذ دقيقة" ثم "منذ 5 دقائق" وهكذا
 */
function updateAllPrayerRelativeDates() {
    const dateElements = document.querySelectorAll(".prayer-date[data-timestamp]");
    dateElements.forEach(el => {
        const ts = Number(el.getAttribute("data-timestamp"));
        if (ts && !isNaN(ts)) {
            const formatted = formatArabicRelativeTime(ts);
            if (formatted && el.textContent !== formatted) {
                el.textContent = formatted;
            }
        }
    });
}

function initPrayersSwiper() {
    const swiperEl = document.querySelector(".swiper-prayers");
    if (!swiperEl) return;

    // 1. تحميل الأدعية المحلية أو الافتراضية أولاً لضمان سرعة الفتح الفوري
    const storedPrayers = localStorage.getItem("user_prayers_list");
    if (storedPrayers) {
        try {
            const parsed = JSON.parse(storedPrayers);
            allPrayers = [...parsed, ...DEFAULT_PRAYERS];
        } catch (e) {
            allPrayers = [...DEFAULT_PRAYERS];
        }
    } else {
        allPrayers = [...DEFAULT_PRAYERS];
    }

    renderPrayerSlides();

    // تهيئة مكتبة Swiper عند الحاجة فقط (لا تزامنياً دون تعطيل تحميل الصفحة)
    if (typeof Swiper === "undefined") {
        initFirebaseRealtimeSync();
        if (typeof navigator === "undefined" || navigator.onLine !== false) {
            if (!document.querySelector('link[href*="swiper-bundle.min.css"]')) {
                const css = document.createElement("link");
                css.rel = "stylesheet";
                css.href = "https://cdn.jsdelivr.net/npm/swiper@11/swiper-bundle.min.css";
                document.head.appendChild(css);
            }
            if (!document.querySelector('script[src*="swiper-bundle.min.js"]')) {
                const js = document.createElement("script");
                js.src = "https://cdn.jsdelivr.net/npm/swiper@11/swiper-bundle.min.js";
                js.async = true;
                js.onload = () => {
                    if (!prayersSwiperInstance && typeof Swiper !== "undefined") {
                        initPrayersSwiper();
                    }
                };
                document.head.appendChild(js);
            }
        }
        return;
    }

    prayersSwiperInstance = new Swiper(".swiper-prayers", {
        slidesPerView: 1,
        spaceBetween: 24,
        loop: allPrayers.length > 3,
        rewind: allPrayers.length <= 3,
        autoplay: {
            delay: 4500,
            disableOnInteraction: false,
            pauseOnMouseEnter: true
        },
        pagination: {
            el: ".swiper-pagination",
            clickable: true
        },
        navigation: {
            nextEl: ".swiper-button-next",
            prevEl: ".swiper-button-prev"
        },
        breakpoints: {
            640: {
                slidesPerView: 2,
                spaceBetween: 20
            },
            1024: {
                slidesPerView: 3,
                spaceBetween: 28
            }
        }
    });

    // تحديث التواريخ النسبية للأدعية تلقائياً كل 30 ثانية
    setInterval(updateAllPrayerRelativeDates, 30000);

    // 2. إذا تم تفعيل Firebase، ابدأ المزامنة السحابية اللحظية مع جميع الزوار في العالم
    initFirebaseRealtimeSync();
}

function getFirebaseDb() {
    if (firebaseDb) return firebaseDb;
    if (typeof firebase !== "undefined" && typeof isFirebaseConfigured === "function" && isFirebaseConfigured()) {
        try {
            if (!firebase.apps.length) {
                firebase.initializeApp(FIREBASE_CONFIG);
            }
            firebaseDb = firebase.database();
            return firebaseDb;
        } catch (e) {
            console.warn("Firebase init error:", e);
        }
    }
    return null;
}

function initFirebaseRealtimeSync() {
    const db = getFirebaseDb();
    if (!db) {
        if (typeof window !== "undefined" && !window.__zadPrayersFbPending) {
            window.__zadPrayersFbPending = true;
            window.addEventListener("zad:firebase-ready", () => {
                window.__zadPrayersFbPending = false;
                initFirebaseRealtimeSync();
            }, { once: true });
        }
        return;
    }

    try {
        prayersRef = db.ref("prayers");

        // استماع لحظي لأي أدعية جديدة يضيفها أي شخص حول العالم
        prayersRef.limitToLast(60).on("value", (snapshot) => {
            const data = snapshot.val();
            if (data) {
                const cloudPrayers = [];
                Object.keys(data).forEach((key) => {
                    let ts = data[key].timestamp || 0;
                    if (!ts && typeof key === "string" && key.startsWith("-")) {
                        ts = decodeFirebasePushIdTimestamp(key);
                    }
                    cloudPrayers.push({
                        id: key,
                        isCloud: true,
                        author: data[key].author || "فاعل خير",
                        text: data[key].text || "",
                        date: data[key].date || "",
                        amenCount: data[key].amenCount || 0,
                        timestamp: ts
                    });
                });

                // ترتيب الأدعية من الأحدث للأقدم
                cloudPrayers.sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));

                // دمج الأدعية السحابية مع الأدعية المأثورة الافتراضية
                allPrayers = [...cloudPrayers, ...DEFAULT_PRAYERS];
                renderPrayerSlides();

                if (prayersSwiperInstance) {
                    prayersSwiperInstance.update();
                }
            }
        });
        console.log("Firebase Realtime Database connected successfully! 🌍✨");
    } catch (err) {
        console.warn("Firebase sync error:", err);
    }
}

function renderPrayerSlides() {
    const wrapper = document.getElementById("prayers-swiper-wrapper");
    if (!wrapper) return;

    wrapper.innerHTML = "";

    // جلب الأدعية التي أمّن عليها المستخدم سابقاً
    const amenState = JSON.parse(localStorage.getItem("amen_prayers_voted") || "{}");

    allPrayers.forEach(prayer => {
        const slide = document.createElement("div");
        slide.className = "swiper-slide";

        const hasVoted = !!amenState[prayer.id];
        const displayDate = getPrayerDisplayDate(prayer);
        const tsAttr = prayer.timestamp ? ` data-timestamp="${prayer.timestamp}"` : "";

        slide.innerHTML = `
            <div class="prayer-card">
                <div class="prayer-card-header">
                    <div class="prayer-author">
                        <div class="author-avatar">
                            <i class="fa-solid fa-hands-praying"></i>
                        </div>
                        <span class="author-name">${escapeHTML(prayer.author)}</span>
                    </div>
                    <span class="prayer-date"${tsAttr}>${escapeHTML(displayDate)}</span>
                </div>
                <div class="prayer-body">
                    "${escapeHTML(prayer.text)}"
                </div>
                <div class="prayer-card-footer">
                    <button class="btn-amen ${hasVoted ? 'active' : ''}" 
                            data-prayer-id="${prayer.id}" 
                            onclick="handleAmenClick('${prayer.id}')">
                        <i class="fa-solid fa-heart"></i>
                        <span>اللهم آمين</span>
                        (<span class="amen-count" id="amen-count-${prayer.id}">${prayer.amenCount || 0}</span>)
                    </button>
                    <span style="font-size: 0.8rem; color: var(--text-muted)">أثابكم الله</span>
                </div>
            </div>
        `;
        wrapper.appendChild(slide);
    });
}

// التفاعل مع زر التأمين (اللهم آمين)
window.handleAmenClick = function(prayerId) {
    const amenState = JSON.parse(localStorage.getItem("amen_prayers_voted") || "{}");
    const countEl = document.getElementById(`amen-count-${prayerId}`);
    const buttonEl = document.querySelector(`button[data-prayer-id="${prayerId}"]`);

    if (amenState[prayerId]) {
        showToast("لقد أمّنت على هذا الدعاء مسبقاً، تقبل الله منك ✨");
        return;
    }

    // زيادة العداد
    const prayer = allPrayers.find(p => p.id === prayerId);
    if (prayer) {
        prayer.amenCount = (prayer.amenCount || 0) + 1;
        if (countEl) countEl.textContent = prayer.amenCount;
        if (buttonEl) buttonEl.classList.add("active");
        
        amenState[prayerId] = true;
        localStorage.setItem("amen_prayers_voted", JSON.stringify(amenState));

        // إذا كان الدعاء سحابياً في Firebase، حدّث العداد عالمياً ليراه الجميع
        if (prayer.isCloud && firebaseDb) {
            try {
                firebaseDb.ref(`prayers/${prayerId}/amenCount`).transaction(curr => (curr || 0) + 1);
            } catch (e) {
                console.warn("Amen transaction error:", e);
            }
        }

        // تأثير صوتي خفيف
        playBeadSound(650);
        showToast("آمين يا رب العالمين، كُتب لك أجر التأمين 🤲");
    }
};

/* ==========================================================================
   3. السبحة الإلكترونية للتسبيح على روحه والعداد الموحد
   ========================================================================== */
let activeZkrIndex = 0;
let currentZkrCount = 0;
let totalTasbeehSession = 0;
let globalTasbeehCount = 0;
let pendingTasbeehBatch = 0;
let tasbeehBatchTimer = null;
const RADIUS = 110;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

function initTasbeeh() {
    renderAzkarList();
    loadActiveZkr(0);

    // استرجاع الإجمالي التاريخي المخزن
    const storedTotal = localStorage.getItem("tasbeeh_lifetime_total") || "0";
    totalTasbeehSession = parseInt(storedTotal, 10);
    updateTotalDisplays();

    // إعداد المزامنة السحابية للعداد العالمي الموحد
    initGlobalTasbeehSync();

    // إعداد دائرة شريط التقدم SVG
    const circle = document.querySelector(".progress-ring__circle");
    if (circle) {
        circle.style.strokeDasharray = `${CIRCUMFERENCE} ${CIRCUMFERENCE}`;
        circle.style.strokeDashoffset = CIRCUMFERENCE;
    }

    // الاستماع لنقر مساحة التسبيح
    const clickArea = document.getElementById("tasbeeh-click-area");
    if (clickArea) {
        clickArea.addEventListener("click", incrementTasbeeh);
    }

    // زر التصفير
    const resetBtn = document.getElementById("btn-reset-tasbeeh");
    if (resetBtn) {
        resetBtn.addEventListener("click", resetCurrentZkr);
    }
}

function initGlobalTasbeehSync() {
    const db = getFirebaseDb();
    if (!db) return;

    try {
        const statsRef = db.ref("stats/globalTasbeehCount");
        statsRef.on("value", snapshot => {
            const val = snapshot.val();
            if (typeof val === "number") {
                globalTasbeehCount = val;
                updateGlobalTasbeehDisplays();
            } else if (val === null) {
                db.ref("stats/globalTasbeehCount").set(24530);
                globalTasbeehCount = 24530;
                updateGlobalTasbeehDisplays();
            }
        });
    } catch (e) {
        console.warn("Global tasbeeh sync error:", e);
    }
}

function updateGlobalTasbeehDisplays() {
    const statEl = document.getElementById("global-tasbeeh-stat");
    const tasbeehEl = document.getElementById("total-global-tasbeeh-count");
    const formatted = (globalTasbeehCount + pendingTasbeehBatch).toLocaleString("ar-EG");

    if (statEl) statEl.textContent = formatted;
    if (tasbeehEl) tasbeehEl.textContent = formatted;
}

function syncTasbeehBatchToCloud() {
    if (pendingTasbeehBatch <= 0) return;
    const db = getFirebaseDb();
    const batchToPush = pendingTasbeehBatch;
    pendingTasbeehBatch = 0;

    if (db) {
        try {
            db.ref("stats/globalTasbeehCount").transaction(curr => (curr || 0) + batchToPush);
        } catch (e) {
            console.warn("Error incrementing global tasbeeh:", e);
        }
    }
}

function renderAzkarList() {
    const listContainer = document.getElementById("azkar-list");
    if (!listContainer) return;

    listContainer.innerHTML = "";
    TASBEEH_ITEMS.forEach((zkr, idx) => {
        const item = document.createElement("div");
        item.className = `zkr-btn ${idx === activeZkrIndex ? 'active' : ''}`;
        item.onclick = () => selectZkr(idx);
        item.innerHTML = `
            <div class="zkr-text">${zkr.text}</div>
            <div class="zkr-target">${zkr.target} مرة</div>
        `;
        listContainer.appendChild(item);
    });
}

function selectZkr(index) {
    if (index === activeZkrIndex) return;
    activeZkrIndex = index;
    currentZkrCount = 0;
    renderAzkarList();
    loadActiveZkr(index);
    updateCounterDisplay();
}

function loadActiveZkr(index) {
    const zkr = TASBEEH_ITEMS[index];
    const nameEl = document.getElementById("active-zkr-name");
    const virtueEl = document.getElementById("active-zkr-virtue");
    const targetEl = document.getElementById("zkr-target-display");

    if (nameEl) nameEl.textContent = zkr.text;
    if (virtueEl) virtueEl.textContent = zkr.virtue;
    if (targetEl) targetEl.textContent = zkr.target;

    updateCounterDisplay();
}

function incrementTasbeeh() {
    const zkr = TASBEEH_ITEMS[activeZkrIndex];
    currentZkrCount++;
    totalTasbeehSession++;

    // حفظ الإجمالي المحلي
    localStorage.setItem("tasbeeh_lifetime_total", totalTasbeehSession.toString());

    // تحديث العداد السحابي العالمي الموحد بالدفع المجمع
    pendingTasbeehBatch++;
    updateGlobalTasbeehDisplays();

    if (tasbeehBatchTimer) clearTimeout(tasbeehBatchTimer);
    tasbeehBatchTimer = setTimeout(syncTasbeehBatchToCloud, 1200);

    // اهتزاز خفيف للموبايل إن كان مدعوماً
    if ("vibrate" in navigator) {
        navigator.vibrate(30);
    }

    // نغمة صوتية هادئة تمثل خرزة السبحة
    playBeadSound(480 + (currentZkrCount % 10) * 15);

    if (typeof window.addSpiritualGardenDeed === "function") {
        window.addSpiritualGardenDeed("tasbeeh", 1);
    }

    updateCounterDisplay();
    updateTotalDisplays();

    // فحص إتمام الهدف
    if (currentZkrCount >= zkr.target) {
        playCompletionChime();
        showToast(`هنيئاً لك! أتممت ${zkr.target} تسبيحة، وننتقل الآن للذكر التالي 🌿`);
        currentZkrCount = 0;
        
        // الانتقال التلقائي للذكر التالي في القائمة
        const nextIndex = (activeZkrIndex + 1) % TASBEEH_ITEMS.length;
        setTimeout(() => {
            selectZkr(nextIndex);
            // تحريك التمرير ليظهر الذكر النشط الجديد
            const activeBtn = document.querySelectorAll(".zkr-btn")[nextIndex];
            if (activeBtn) {
                activeBtn.scrollIntoView({ behavior: "smooth", block: "nearest" });
            }
        }, 700);
    }
}

function resetCurrentZkr() {
    currentZkrCount = 0;
    updateCounterDisplay();
    showToast("تم تصفير عداد الذكر الحالي.");
}

function updateCounterDisplay() {
    const numberEl = document.getElementById("counter-number");
    if (numberEl) {
        numberEl.textContent = currentZkrCount;
    }

    const zkr = TASBEEH_ITEMS[activeZkrIndex];
    const circle = document.querySelector(".progress-ring__circle");
    if (circle && zkr) {
        const percent = Math.min(currentZkrCount / zkr.target, 1);
        const offset = CIRCUMFERENCE - (percent * CIRCUMFERENCE);
        circle.style.strokeDashoffset = offset;
    }
}

function updateTotalDisplays() {
    const totalEl = document.getElementById("total-tasbeeh-count");
    if (totalEl) {
        totalEl.textContent = totalTasbeehSession.toLocaleString("ar-EG");
    }
}

/* ==========================================================================
   4. نافذة إضافة دعاء (Modal & Form)
   ========================================================================== */
function initAddPrayerModal() {
    const modal = document.getElementById("add-prayer-modal");
    if (!modal) return;

    const openBtns = document.querySelectorAll(".btn-open-prayer-modal");
    const closeBtn = document.getElementById("btn-close-modal");
    const form = document.getElementById("add-prayer-form");
    const quickPillsContainer = document.getElementById("quick-pills-container");
    const textarea = document.getElementById("prayer-input-text");

    // ملء قوالب الأدعية السريعة
    if (quickPillsContainer && textarea) {
        QUICK_PRAYER_TEMPLATES.forEach(template => {
            const pill = document.createElement("button");
            pill.type = "button";
            pill.className = "quick-pill";
            pill.textContent = template;
            pill.onclick = () => {
                textarea.value = window.ZadI18n?.t(template) ?? template;
                textarea.focus();
            };
            quickPillsContainer.appendChild(pill);
        });
    }

    openBtns.forEach(btn => {
        btn.addEventListener("click", () => {
            modal.classList.add("open");
        });
    });

    if (closeBtn) {
        closeBtn.addEventListener("click", () => {
            modal.classList.remove("open");
        });
    }

    // إغلاق عند النقر بالخلفية
    modal.addEventListener("click", (e) => {
        if (e.target === modal) {
            modal.classList.remove("open");
        }
    });

    // إرسال النموذج
    if (form) {
        form.addEventListener("submit", (e) => {
            e.preventDefault();
            const authorInput = document.getElementById("prayer-input-author");
            const author = authorInput.value.trim() || "فاعل خير";
            const text = textarea.value.trim();

            if (!text) {
                alert("يرجى كتابة نص الدعاء");
                return;
            }

            const now = Date.now();
            const newPrayer = {
                id: "user_" + now,
                author: author,
                text: text,
                timestamp: now,
                amenCount: 1
            };

            // 1. إضافة الدعاء محلياً للأمام فوراً لضمان ظهوره اللحظي
            allPrayers.unshift(newPrayer);
            renderPrayerSlides();
            if (prayersSwiperInstance) {
                prayersSwiperInstance.update();
                prayersSwiperInstance.slideToLoop(0, 600);
            }

            // 2. إذا كان Firebase متصلاً، ارفع الدعاء للسحابة ليظهر فوراً لجميع الزوار حول العالم
            if (prayersRef) {
                try {
                    prayersRef.push({
                        author: author,
                        text: text,
                        timestamp: (typeof firebase !== 'undefined' && firebase.database && firebase.database.ServerValue) ? firebase.database.ServerValue.TIMESTAMP : now,
                        amenCount: 1
                    }).then(() => {
                        console.log("Prayer published to cloud successfully!");
                    }).catch(err => {
                        console.error("Firebase push error:", err);
                    });
                } catch (e) {
                    console.warn("Could not push to Firebase:", e);
                }
            }

            // 3. حفظ محلياً أيضاً لضمان ظهوره الدائم
            const stored = JSON.parse(localStorage.getItem("user_prayers_list") || "[]");
            stored.unshift(newPrayer);
            localStorage.setItem("user_prayers_list", JSON.stringify(stored));

            // 4. إغلاق وتفريغ
            modal.classList.remove("open");
            form.reset();

            playCompletionChime();
            showToast("جزاك الله خيراً! تم نشر دعائك ويظهر الآن في السلايدر 🤲");

            // 5. التوجه الفوري السلس إلى قسم السلايدر والانتقال لأول شريحة وإبرازها
            setTimeout(() => {
                const prayersSection = document.getElementById("prayers");
                if (prayersSection) {
                    prayersSection.scrollIntoView({ behavior: "smooth" });
                }
                if (prayersSwiperInstance) {
                    prayersSwiperInstance.slideToLoop(0, 600);
                }
                const firstCard = document.querySelector("#prayers-swiper-wrapper .swiper-slide-active .prayer-card") || document.querySelector("#prayers-swiper-wrapper .prayer-card");
                if (firstCard) {
                    firstCard.classList.add("prayer-card-newly-added");
                    setTimeout(() => firstCard.classList.remove("prayer-card-newly-added"), 5000);
                }
            }, 350);
        });
    }
}

/* ==========================================================================
   5. أزرار المشاركة والنسخ
   ========================================================================== */
function initShareButtons() {
    const copyBtns = document.querySelectorAll(".btn-copy-link");
    const whatsappBtns = document.querySelectorAll(".btn-share-whatsapp");
    const twitterBtns = document.querySelectorAll(".btn-share-twitter");

    const pageUrl = window.ZAD_APP_SHARE_URL;
    const shareMessage = `تطبيق زاد المسلم | القرآن الكريم كاملاً، مواقيت الصلاة، الأذكار والسبحة (صدقة جارية لوجه الله تعالى):\n${pageUrl}`;

    copyBtns.forEach(btn => {
        btn.addEventListener("click", () => {
            navigator.clipboard.writeText(pageUrl).then(() => {
                showToast("تم نسخ رابط الموقع بنجاح، شاركه لتنال الأجر 🔗");
            }).catch(() => {
                // بديل للمتصفحات القديمة
                const input = document.createElement("input");
                input.value = pageUrl;
                document.body.appendChild(input);
                input.select();
                document.execCommand("copy");
                document.body.removeChild(input);
                showToast("تم نسخ رابط الموقع بنجاح 🔗");
            });
        });
    });

    whatsappBtns.forEach(btn => {
        btn.addEventListener("click", () => {
            const url = `https://api.whatsapp.com/send?text=${encodeURIComponent(shareMessage)}`;
            window.open(url, "_blank");
        });
    });

    twitterBtns.forEach(btn => {
        btn.addEventListener("click", () => {
            const url = `https://twitter.com/intent/tweet?text=${encodeURIComponent(shareMessage)}`;
            window.open(url, "_blank");
        });
    });
}

/* ==========================================================================
   6. التلاوة الخاشعة (Audio Player)
   ========================================================================== */
function initAudioPlayer() {
    const audioBtn = document.getElementById("btn-toggle-audio");
    const audioEl = document.getElementById("quran-audio");
    if (!audioBtn || !audioEl) return;

    let isPlaying = false;

    audioBtn.addEventListener("click", () => {
        if (isPlaying) {
            audioEl.pause();
            audioBtn.innerHTML = `<i class="fa-solid fa-volume-xmark"></i> <span>تشغيل تلاوة خاشعة</span>`;
            isPlaying = false;
        } else {
            audioEl.play().then(() => {
                audioBtn.innerHTML = `<i class="fa-solid fa-volume-high"></i> <span>إيقاف التلاوة</span>`;
                isPlaying = true;
            }).catch(e => {
                console.log("Audio play error", e);
                showToast("تعذر تشغيل الصوت تلقائياً، يرجى التفاعل مع الصفحة أولاً");
            });
        }
    });
}

/* ==========================================================================
   7. ختمة القرآن الكريم الجماعية (Live Quran Khatma)
   ========================================================================== */
let currentKhatmaData = {
    cycle: 1,
    parts: {}
};
let activeKhatmaFilter = "all";

/* ==========================================================================
   تبويبات سكشن المصحف وختمة القرآن الموحد
   ========================================================================== */
function initQuranKhatmaTabs() {
    const tabBtns = document.querySelectorAll(".quran-tab-btn");
    const mushafBlock = document.getElementById("subpart-mushaf");
    const khatmaBlock = document.getElementById("subpart-khatma");

    if (!tabBtns.length || !mushafBlock || !khatmaBlock) return;

    window.switchQuranKhatmaTab = function(targetTab) {
        tabBtns.forEach(btn => {
            if (btn.dataset.tab === targetTab) {
                btn.classList.add("active");
            } else {
                btn.classList.remove("active");
            }
        });

        if (targetTab === "khatma") {
            mushafBlock.classList.add("is-hidden");
            khatmaBlock.classList.remove("is-hidden");
        } else {
            // الافتراضي هو المصحف الشريف
            mushafBlock.classList.remove("is-hidden");
            khatmaBlock.classList.add("is-hidden");
        }
    };

    tabBtns.forEach(btn => {
        btn.addEventListener("click", () => {
            const targetTab = btn.dataset.tab || "mushaf";
            window.switchQuranKhatmaTab(targetTab);
        });
    });

    if (window.location.hash === "#khatma") {
        window.switchQuranKhatmaTab("khatma");
    } else {
        window.switchQuranKhatmaTab("mushaf");
    }
}

function initKhatma() {
    initDefaultKhatmaParts();
    renderKhatmaGrid();
    initKhatmaFirebaseSync();
    initKhatmaFilters();
    initKhatmaModal();
}

function initDefaultKhatmaParts() {
    const stored = localStorage.getItem("local_khatma_cache");
    if (stored) {
        try {
            currentKhatmaData = JSON.parse(stored);
        } catch (e) {
            buildDefaultKhatmaObject();
        }
    } else {
        buildDefaultKhatmaObject();
    }
}

function buildDefaultKhatmaObject() {
    currentKhatmaData.cycle = currentKhatmaData.cycle || 1;
    currentKhatmaData.parts = {};
    if (typeof QURAN_PARTS_INFO !== "undefined") {
        QURAN_PARTS_INFO.forEach(p => {
            currentKhatmaData.parts[p.id] = {
                id: p.id,
                status: "available",
                reader: "",
                time: 0
            };
        });
    }
}

function initKhatmaFirebaseSync() {
    const db = getFirebaseDb();
    if (!db) {
        if (typeof window !== "undefined" && !window.__zadKhatmaFbPending) {
            window.__zadKhatmaFbPending = true;
            window.addEventListener("zad:firebase-ready", () => {
                window.__zadKhatmaFbPending = false;
                initKhatmaFirebaseSync();
            }, { once: true });
        }
        return;
    }

    try {
        const khatmaRef = db.ref("khatma");
        khatmaRef.on("value", snapshot => {
            const data = snapshot.val();
            if (data && data.parts) {
                currentKhatmaData = data;
                localStorage.setItem("local_khatma_cache", JSON.stringify(currentKhatmaData));
                updateKhatmaUI();
            } else if (!data) {
                buildDefaultKhatmaObject();
                khatmaRef.set(currentKhatmaData);
                updateKhatmaUI();
            }
        });
    } catch (e) {
        console.warn("Khatma Firebase error:", e);
    }
}

function updateKhatmaUI() {
    const cycle = currentKhatmaData.cycle || 1;
    let completedCount = 0;

    Object.keys(currentKhatmaData.parts || {}).forEach(k => {
        if (currentKhatmaData.parts[k].status === "completed") {
            completedCount++;
        }
    });

    const percent = Math.round((completedCount / 30) * 100);

    const cycleDisplay = document.getElementById("khatma-cycle-display");
    const completedCountEl = document.getElementById("khatma-completed-count");
    const percentEl = document.getElementById("khatma-percent-display");
    const fillEl = document.getElementById("khatma-progress-fill");
    const globalKhatmaStat = document.getElementById("global-khatma-stat");

    if (cycleDisplay) cycleDisplay.textContent = `رقم ${cycle}`;
    if (completedCountEl) completedCountEl.textContent = completedCount;
    if (percentEl) percentEl.textContent = `${percent}%`;
    if (fillEl) fillEl.style.width = `${percent}%`;
    if (globalKhatmaStat) globalKhatmaStat.textContent = cycle;

    renderKhatmaGrid();

    // فحص اكتمال الختمة بالكامل
    if (completedCount === 30) {
        handleKhatmaCompleted(cycle);
    }
}

function handleKhatmaCompleted(currentCycle) {
    const celebrationKey = `khatma_cycle_${currentCycle}_celebrated`;
    if (!sessionStorage.getItem(celebrationKey)) {
        sessionStorage.setItem(celebrationKey, "true");
        playCompletionChime();
        showToast(`مبارك! اكتملت الختمة رقم ${currentCycle} كاملة بحمد الله، ونبدأ الآن ختمة جديدة لروحه 🌿✨`);

        const db = getFirebaseDb();
        if (db) {
            setTimeout(() => {
                const nextCycle = currentCycle + 1;
                buildDefaultKhatmaObject();
                currentKhatmaData.cycle = nextCycle;
                db.ref("khatma").set(currentKhatmaData);
            }, 3000);
        }
    }
}

function renderKhatmaGrid() {
    const container = document.getElementById("khatma-grid-container");
    if (!container || typeof QURAN_PARTS_INFO === "undefined") return;

    container.innerHTML = "";
    const myReserved = JSON.parse(localStorage.getItem("my_reserved_parts") || "{}");

    QURAN_PARTS_INFO.forEach(partInfo => {
        const partState = (currentKhatmaData.parts && currentKhatmaData.parts[partInfo.id]) || {
            status: "available",
            reader: ""
        };

        if (activeKhatmaFilter === 'mine' ? !(myReserved[partInfo.id] && partState.status === 'reading') :
            activeKhatmaFilter !== "all" && partState.status !== activeKhatmaFilter) {
            return;
        }

        const card = document.createElement("div");
        card.className = `juz-card status-${partState.status}`;

        let statusText = "متاح للقراءة";
        let actionBtnHTML = "";

        if (partState.status === "available") {
            statusText = "متاح للقراءة";
            actionBtnHTML = `
                <button type="button" class="juz-btn juz-btn-reserve" onclick="openReserveModal(${partInfo.id})">
                    <i class="fa-solid fa-bookmark"></i>
                    <span>احجز لقراءته</span>
                </button>
            `;
        } else if (partState.status === "reading") {
            statusText = "قيد القراءة";
            const isMine = !!myReserved[partInfo.id];
            actionBtnHTML = `
                <button type="button" class="juz-btn juz-btn-complete" onclick="markPartCompleted(${partInfo.id})">
                    <i class="fa-solid fa-check"></i>
                    <span>${isMine ? "أتممت القراءة بحمد الله" : "تأكيد إتمام الجزء"}</span>
                </button>
            `;
        } else if (partState.status === "completed") {
            statusText = "تمت القراءة";
            actionBtnHTML = `
                <div class="juz-btn juz-btn-done">
                    <i class="fa-solid fa-circle-check"></i>
                    <span>تمت القراءة بحمد الله</span>
                </div>
            `;
        }

        card.innerHTML = `
            <div class="juz-header">
                <span class="juz-number-badge">${partInfo.id}</span>
                <span class="juz-badge-tag">${statusText}</span>
            </div>
            <div class="juz-title">${partInfo.name}</div>
            <div class="juz-meta">
                <i class="fa-regular fa-compass text-gold"></i> يبدأ من: ${escapeHTML(partInfo.start)}
                <br>
                <i class="fa-regular fa-file text-muted"></i> الصفحات: ${escapeHTML(partInfo.pages)}
            </div>
            ${partState.reader ? `
                <div class="juz-reader-info">
                    <i class="fa-solid fa-user-check"></i>
                    <span>القارئ: ${escapeHTML(partState.reader)}</span>
                </div>
            ` : ''}
            <div class="juz-actions">
                ${actionBtnHTML}
            </div>
        `;

        container.appendChild(card);
    });
    if (activeKhatmaFilter === 'mine' && !container.childElementCount) {
        const empty = document.createElement('p');
        empty.textContent = 'لا توجد أجزاء محجوزة لك على هذا الجهاز.';
        container.append(empty);
    }
}

function initKhatmaFilters() {
    const filterBtns = document.querySelectorAll(".khatma-filter-btn");
    filterBtns.forEach(btn => {
        btn.addEventListener("click", () => {
            filterBtns.forEach(b => b.classList.remove("active"));
            btn.classList.add("active");
            activeKhatmaFilter = btn.dataset.filter || "all";
            renderKhatmaGrid();
            document.getElementById('khatma-grid-container').scrollLeft = 0;
        });
    });
}

window.openReserveModal = function(partId) {
    if (typeof QURAN_PARTS_INFO === "undefined") return;
    const partInfo = QURAN_PARTS_INFO.find(p => p.id === partId);
    if (!partInfo) return;

    const modal = document.getElementById("reserve-part-modal");
    const idInput = document.getElementById("khatma-selected-part-id");
    const titleEl = document.getElementById("khatma-modal-title");
    const descEl = document.getElementById("khatma-modal-desc");

    if (idInput) idInput.value = partId;
    if (titleEl) titleEl.textContent = `حجز ${partInfo.name} لروحه الطاهرة`;
    if (descEl) descEl.textContent = `يبدأ من ${partInfo.start} (صفحات ${partInfo.pages}). اكتب اسمك لتأكيد الحجز ونيل الأجر بإذن الله.`;

    if (modal) modal.classList.add("open");
};

function initKhatmaModal() {
    const modal = document.getElementById("reserve-part-modal");
    const closeBtn = document.getElementById("btn-close-khatma-modal");
    const form = document.getElementById("reserve-part-form");
    const readNowBtn = document.getElementById("btn-read-now-in-mushaf");

    if (closeBtn && modal) {
        closeBtn.addEventListener("click", () => modal.classList.remove("open"));
    }

    if (modal) {
        modal.addEventListener("click", (e) => {
            if (e.target === modal) modal.classList.remove("open");
        });
    }

    if (readNowBtn) {
        readNowBtn.addEventListener("click", () => {
            const partId = parseInt(document.getElementById("khatma-selected-part-id").value, 10);
            if (typeof window.switchQuranKhatmaTab === "function") {
                const mushafBlock = document.getElementById("subpart-mushaf");
                if (mushafBlock && mushafBlock.classList.contains("is-hidden")) {
                    window.switchQuranKhatmaTab("mushaf");
                }
            }
            if (typeof QURAN_PARTS_INFO !== "undefined") {
                const partInfo = QURAN_PARTS_INFO.find(p => p.id === partId);
                if (partInfo && typeof window.goToQuranPage === "function") {
                    const startPage = parseInt(partInfo.pages.split("-")[0].trim(), 10);
                    if (startPage) {
                        window.goToQuranPage(startPage);
                    }
                }
            }
            if (modal) modal.classList.remove("open");
            const readerSection = document.getElementById("subpart-mushaf") || document.getElementById("quran-reader");
            if (readerSection) readerSection.scrollIntoView({ behavior: "smooth" });
        });
    }

    if (form) {
        form.addEventListener("submit", (e) => {
            e.preventDefault();
            const partId = parseInt(document.getElementById("khatma-selected-part-id").value, 10);
            const nameInput = document.getElementById("khatma-reader-name");
            const readerName = (nameInput && nameInput.value.trim()) || "فاعل خير";

            reservePart(partId, readerName);
            if (modal) modal.classList.remove("open");
            if (nameInput) nameInput.value = "";
        });
    }
}

function reservePart(partId, readerName) {
    if (!currentKhatmaData.parts) currentKhatmaData.parts = {};
    currentKhatmaData.parts[partId] = {
        id: partId,
        status: "reading",
        reader: readerName,
        time: Date.now()
    };

    const myReserved = JSON.parse(localStorage.getItem("my_reserved_parts") || "{}");
    myReserved[partId] = true;
    localStorage.setItem("my_reserved_parts", JSON.stringify(myReserved));

    const db = getFirebaseDb();
    if (db) {
        db.ref(`khatma/parts/${partId}`).set(currentKhatmaData.parts[partId]);
    } else {
        localStorage.setItem("local_khatma_cache", JSON.stringify(currentKhatmaData));
    }

    updateKhatmaUI();
    playBeadSound(600);
    showToast(`تم حجز الجزء ${partId} باسم (${readerName})، تقبل الله منك ونفع بك 🤲`);
}

window.markPartCompleted = function(partId) {
    if (!currentKhatmaData.parts || !currentKhatmaData.parts[partId]) return;

    const currentReader = currentKhatmaData.parts[partId].reader || "فاعل خير";
    currentKhatmaData.parts[partId].status = "completed";
    currentKhatmaData.parts[partId].time = Date.now();

    const db = getFirebaseDb();
    if (db) {
        db.ref(`khatma/parts/${partId}`).set(currentKhatmaData.parts[partId]);
    } else {
        localStorage.setItem("local_khatma_cache", JSON.stringify(currentKhatmaData));
    }

    updateKhatmaUI();
    playCompletionChime();
    showToast(`هنيئاً لك! كُتبت تلاوة الجزء ${partId} نوراً لروح فقيدنا وفي ميزان حسنات (${currentReader}) 🌿✨`);
};

/* ==========================================================================
   8. أذكار الصباح والمساء التفاعلية (Smart Azkar)
   ========================================================================== */
let currentAzkarMode = "morning";
let azkarProgressMap = {};

const AZKAR_MODE_HINTS = {
    morning: "حان الآن وقت أذكار الصباح وسؤال العافية ☀️",
    evening: "حان الآن وقت أذكار المساء وحفظ الليل 🌙",
    sleep: "أذكار النوم والاضطجاع وسكينة الروح 🛏️",
    post_prayer: "أذكار دبر الصلوات المكتوبة والاستغفار 🕌",
    roqya: "آيات وسور الرقية الشرعية والشفاء والتحصين النبوي 🛡️"
};

function getAzkarListByMode(mode) {
    switch (mode) {
        case "morning":
            return (typeof MORNING_AZKAR !== "undefined") ? MORNING_AZKAR : [];
        case "evening":
            return (typeof EVENING_AZKAR !== "undefined") ? EVENING_AZKAR : [];
        case "sleep":
            return (typeof SLEEP_AZKAR !== "undefined") ? SLEEP_AZKAR : [];
        case "post_prayer":
            return (typeof POST_PRAYER_AZKAR !== "undefined") ? POST_PRAYER_AZKAR : [];
        case "roqya":
            return (typeof ROQYA_AZKAR !== "undefined") ? ROQYA_AZKAR : [];
        default:
            return (typeof MORNING_AZKAR !== "undefined") ? MORNING_AZKAR : [];
    }
}

let currentAzkarView = "list";
let currentAzkarFocusIndex = 0;

function formatAzkarRepeatLabel(count) {
    const n = Number(count) || 1;
    if (n === 1) return "مرة واحدة";
    if (n === 2) return "مرتان";
    if (n <= 10) return `${n} مرات`;
    return `${n} مرة`;
}

async function shareAzkarItem(item) {
    const shareUrl = window.ZAD_APP_SHARE_URL || window.location.href;
    const msg = `📿 ${item.text}\n\n✨ ${item.virtue || ""}\n\n🌸 من تطبيق زاد المسلم (صدقة جارية)\n📲 ${shareUrl}`;
    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
        try {
            await navigator.share({ title: "ذكر من زاد المسلم", text: msg });
            return;
        } catch (err) {
            if (err && err.name === "AbortError") return;
        }
    }
    copyTextToClipboard(msg);
}

function initSmartAzkar() {
    const currentHour = new Date().getHours();
    if (currentHour >= 3 && currentHour < 12) {
        currentAzkarMode = "morning";
    } else if (currentHour >= 12 && currentHour < 21) {
        currentAzkarMode = "evening";
    } else {
        currentAzkarMode = "sleep";
    }

    try {
        currentAzkarView = localStorage.getItem("zad_azkar_view_mode") === "focus" ? "focus" : "list";
    } catch {
        currentAzkarView = "list";
    }

    const viewBtns = document.querySelectorAll(".azkar-view-btn");
    const syncAzkarViewBtns = () => {
        viewBtns.forEach(btn => {
            const active = btn.dataset.azkarView === currentAzkarView;
            btn.classList.toggle("active", active);
            btn.setAttribute("aria-pressed", active ? "true" : "false");
        });
    };

    viewBtns.forEach(btn => {
        btn.addEventListener("click", () => {
            const next = btn.dataset.azkarView === "focus" ? "focus" : "list";
            if (next === currentAzkarView) return;
            currentAzkarView = next;
            currentAzkarFocusIndex = 0;
            try { localStorage.setItem("zad_azkar_view_mode", currentAzkarView); } catch {}
            syncAzkarViewBtns();
            renderAzkarCards();
        });
    });

    const stepAzkarFocus = (delta) => {
        const list = getAzkarListByMode(currentAzkarMode);
        if (currentAzkarView !== "focus" || list.length <= 1) return;
        const nextIdx = Math.max(0, Math.min(list.length - 1, currentAzkarFocusIndex + delta));
        if (nextIdx === currentAzkarFocusIndex) return;
        currentAzkarFocusIndex = nextIdx;
        renderAzkarCards();
    };

    document.getElementById("btn-azkar-focus-prev")?.addEventListener("click", () => stepAzkarFocus(-1));
    document.getElementById("btn-azkar-focus-next")?.addEventListener("click", () => stepAzkarFocus(1));

    const resetBtn = document.getElementById("btn-azkar-reset-pack");
    resetBtn?.addEventListener("click", () => {
        const cacheKey = `azkar_progress_${currentAzkarMode}_${new Date().toDateString()}`;
        azkarProgressMap = {};
        try { localStorage.removeItem(cacheKey); } catch {}
        currentAzkarFocusIndex = 0;
        renderAzkarCards();
        showToast?.("تمت إعادة ضبط أذكار هذه الباقة 🔄");
    });

    const container = document.getElementById("azkar-cards-container");
    if (container && !container.dataset.swipeReady) {
        container.dataset.swipeReady = "true";
        let startX = null, startY = null;
        container.addEventListener("touchstart", (e) => {
            if (currentAzkarView !== "focus" || e.touches.length !== 1) return;
            startX = e.touches[0].clientX;
            startY = e.touches[0].clientY;
        }, { passive: true });
        container.addEventListener("touchend", (e) => {
            if (currentAzkarView !== "focus" || startX === null || e.changedTouches.length !== 1) return;
            const dx = e.changedTouches[0].clientX - startX;
            const dy = e.changedTouches[0].clientY - startY;
            startX = null; startY = null;
            if (Math.abs(dx) < 48 || Math.abs(dx) < Math.abs(dy) * 1.2) return;
            const isRtl = (getComputedStyle(container).direction || document.documentElement.dir) === "rtl";
            if (isRtl) stepAzkarFocus(dx > 0 ? 1 : -1);
            else stepAzkarFocus(dx < 0 ? 1 : -1);
        }, { passive: true });
    }

    syncAzkarViewBtns();
    updateAzkarModeUI();

    const azkarTabs = document.querySelectorAll(".azkar-tab-btn");
    azkarTabs.forEach(btn => {
        btn.addEventListener("click", () => {
            const mode = btn.dataset.mode;
            if (mode) {
                currentAzkarMode = mode;
                currentAzkarFocusIndex = 0;
                updateAzkarModeUI();
            }
        });
    });
}

function updateAzkarModeUI() {
    const azkarTabs = document.querySelectorAll(".azkar-tab-btn");
    azkarTabs.forEach(btn => {
        if (btn.dataset.mode === currentAzkarMode) {
            btn.classList.add("active");
        } else {
            btn.classList.remove("active");
        }
    });

    const hintText = document.getElementById("azkar-time-hint-text");
    if (hintText && AZKAR_MODE_HINTS[currentAzkarMode]) {
        hintText.textContent = AZKAR_MODE_HINTS[currentAzkarMode];
    }

    renderAzkarCards();
}

function renderAzkarCards() {
    const container = document.getElementById("azkar-cards-container");
    if (!container) return;

    const list = getAzkarListByMode(currentAzkarMode);
    container.innerHTML = "";

    const cacheKey = `azkar_progress_${currentAzkarMode}_${new Date().toDateString()}`;
    try { azkarProgressMap = JSON.parse(localStorage.getItem(cacheKey) || "{}"); } catch { azkarProgressMap = {}; }

    let completedCount = 0;
    list.forEach(item => {
        const remaining = (typeof azkarProgressMap[item.id] === "number") ? azkarProgressMap[item.id] : item.count;
        if (remaining <= 0) completedCount++;
    });

    const isFocus = currentAzkarView === "focus";
    container.classList.toggle("is-focus-mode", isFocus);

    const focusBar = document.getElementById("azkar-focus-bar");
    const focusCounter = document.getElementById("azkar-focus-counter");
    const focusFill = document.getElementById("azkar-focus-progress-fill");
    const focusPrev = document.getElementById("btn-azkar-focus-prev");
    const focusNext = document.getElementById("btn-azkar-focus-next");

    if (currentAzkarFocusIndex >= list.length) currentAzkarFocusIndex = Math.max(0, list.length - 1);
    if (currentAzkarFocusIndex < 0) currentAzkarFocusIndex = 0;

    if (focusBar) {
        focusBar.hidden = !isFocus || list.length === 0;
        if (isFocus && list.length > 0) {
            if (focusCounter) focusCounter.textContent = `${currentAzkarFocusIndex + 1} / ${list.length}`;
            if (focusFill) focusFill.style.width = `${(((currentAzkarFocusIndex + 1) / list.length) * 100).toFixed(1)}%`;
            if (focusPrev) focusPrev.disabled = currentAzkarFocusIndex <= 0;
            if (focusNext) focusNext.disabled = currentAzkarFocusIndex >= list.length - 1;
        }
    }

    const entries = isFocus && list.length > 0
        ? [{ item: list[currentAzkarFocusIndex], index: currentAzkarFocusIndex }]
        : list.map((item, index) => ({ item, index }));

    entries.forEach(({ item, index }) => {
        const remaining = (typeof azkarProgressMap[item.id] === "number") ? azkarProgressMap[item.id] : item.count;
        const isFinished = remaining <= 0;
        const total = Math.max(1, Number(item.count) || 1);
        const doneSoFar = Math.max(0, total - Math.max(0, remaining));
        const pct = Math.round((doneSoFar / total) * 100);
        const repeatLabel = formatAzkarRepeatLabel(total);

        const card = document.createElement("article");
        card.className = `azkar-card${isFinished ? " is-finished" : ""}${isFocus ? " is-focus-card" : ""}`;
        card.id = `azkar-card-${item.id}`;

        const btnLabel = isFinished
            ? "تم الذكر بنجاح"
            : (doneSoFar === 0
                ? (total === 1 ? "أتممت الذكر · مرة واحدة" : `ابدأ الذكر · ${repeatLabel}`)
                : `تبقى ${remaining} من ${total}`);

        card.innerHTML = `
            <div class="azkar-card-top">
                <span class="azkar-index-pill">ذكر ${index + 1} من ${list.length}</span>
                <span class="azkar-repeat-pill">${repeatLabel}</span>
            </div>
            <div class="azkar-text">${escapeHTML(item.text)}</div>
            ${item.virtue ? `
                <div class="azkar-virtue">
                    <i class="fa-solid fa-award text-gold" aria-hidden="true"></i>
                    <span>${escapeHTML(item.virtue)}</span>
                </div>
            ` : ""}
            <div class="azkar-footer">
                <button type="button" class="azkar-tap-btn${isFinished ? " all-done" : ""}" style="--azkar-progress:${pct}%;" onclick="handleAzkarTap('${item.id}', ${total})">
                    <span class="azkar-tap-progress" aria-hidden="true"></span>
                    <span class="azkar-tap-content">
                        <i class="fa-solid ${isFinished ? "fa-check-double" : "fa-hand-pointer"}" aria-hidden="true"></i>
                        <span class="azkar-tap-label">${btnLabel}</span>
                    </span>
                </button>
                <div class="azkar-icon-actions">
                    <button type="button" class="btn-azkar-action btn-copy-azkar" title="نسخ الذكر" aria-label="نسخ الذكر">
                        <i class="fa-regular fa-copy" aria-hidden="true"></i>
                    </button>
                    <button type="button" class="btn-azkar-action btn-share-azkar" title="مشاركة الذكر" aria-label="مشاركة الذكر">
                        <i class="fa-solid fa-share-nodes" aria-hidden="true"></i>
                    </button>
                </div>
            </div>
        `;

        card.querySelector(".btn-copy-azkar")?.addEventListener("click", (e) => {
            e.stopPropagation();
            copyTextToClipboard(`📿 ${item.text}\n\n✨ ${item.virtue || ""}\n\n🕊️ زاد المسلم: ${window.ZAD_APP_SHARE_URL || ""}`);
        });
        card.querySelector(".btn-share-azkar")?.addEventListener("click", (e) => {
            e.stopPropagation();
            shareAzkarItem(item);
        });

        container.appendChild(card);
    });

    updateAzkarSummary(completedCount, list.length);
}

window.handleAzkarTap = function(itemId, totalCount) {
    const list = getAzkarListByMode(currentAzkarMode);
    const cacheKey = `azkar_progress_${currentAzkarMode}_${new Date().toDateString()}`;
    const total = Math.max(1, Number(totalCount) || 1);

    let remaining = (typeof azkarProgressMap[itemId] === "number") ? azkarProgressMap[itemId] : total;
    if (remaining <= 0) return;

    remaining--;
    azkarProgressMap[itemId] = remaining;
    try { localStorage.setItem(cacheKey, JSON.stringify(azkarProgressMap)); } catch {}

    if ("vibrate" in navigator) navigator.vibrate(25);
    playBeadSound(520 + (remaining * 20));

    if (typeof window.addSpiritualGardenDeed === "function") {
        window.addSpiritualGardenDeed("azkar", 1);
    }

    const card = document.getElementById(`azkar-card-${itemId}`);
    if (card) {
        const tapBtn = card.querySelector(".azkar-tap-btn");
        const label = card.querySelector(".azkar-tap-label") || card.querySelector(".azkar-tap-btn span");
        const icon = card.querySelector(".azkar-tap-btn i");
        const pct = Math.round(((total - remaining) / total) * 100);
        if (tapBtn) tapBtn.style.setProperty("--azkar-progress", `${pct}%`);

        if (remaining > 0) {
            if (label) label.textContent = `تبقى ${remaining} من ${total}`;
        } else {
            card.classList.add("is-finished");
            if (tapBtn) tapBtn.classList.add("all-done");
            if (label) label.textContent = "تم الذكر بنجاح";
            if (icon) icon.className = "fa-solid fa-check-double";
            playCompletionChime();

            if (typeof window.addSpiritualGardenDeed === "function") {
                window.addSpiritualGardenDeed("azkar", 5);
            }

            if (currentAzkarView === "focus") {
                setTimeout(() => {
                    if (currentAzkarFocusIndex < list.length - 1) {
                        currentAzkarFocusIndex++;
                        renderAzkarCards();
                    }
                }, 480);
            } else {
                setTimeout(() => {
                    const nextCard = card.nextElementSibling;
                    if (nextCard && typeof nextCard.scrollIntoView === "function") {
                        nextCard.scrollIntoView({ behavior: "smooth", block: "nearest" });
                    }
                }, 450);
            }
        }
    }

    let completedCount = 0;
    list.forEach(i => {
        if (azkarProgressMap[i.id] === 0) completedCount++;
    });

    updateAzkarSummary(completedCount, list.length);

    if (completedCount === list.length) {
        showToast("هنيئاً لك! أتممت أذكار هذه الباقة كاملة، جعله الله حصناً لك ونوراً لروح فقيدنا 🌿✨");
    }
};

function updateAzkarSummary(completed, total) {
    const completedEl = document.getElementById("azkar-completed-count");
    const totalEl = document.getElementById("azkar-total-count");
    const fillEl = document.getElementById("azkar-progress-fill");
    const pctEl = document.getElementById("azkar-progress-pct");
    const pct = total > 0 ? Math.round((completed / total) * 100) : 0;

    if (completedEl) completedEl.textContent = completed;
    if (totalEl) totalEl.textContent = total;
    if (pctEl) pctEl.textContent = `${pct}%`;
    if (fillEl) {
        fillEl.style.width = `${pct}%`;
    }
}

/* ==========================================================================
   9. إذاعة القرآن الكريم المباشرة 24/7 (Live Radio)
   ========================================================================== */
function initLiveRadio() {
    // تم توحيد المنطق البرمجي لإذاعة القرآن الكريم ومؤقت النوم بالكامل في extended-modules.js
}

/* ==========================================================================
   10. تطبيق الهاتف التقدمي (PWA & Offline Support)
   ========================================================================== */
let deferredPrompt = null;

function initPWA() {
    if ("serviceWorker" in navigator) {
        // إذا كنا داخل تطبيق أصلي (Capacitor على Android أو iOS)، نلغي أي Service Worker قديم لتفادي تجميد الكاش
        const isNative = (window.Capacitor && typeof window.Capacitor.isNativePlatform === "function" && window.Capacitor.isNativePlatform());
        if (isNative) {
            navigator.serviceWorker.getRegistrations().then(regs => {
                for (let reg of regs) reg.unregister();
            });
            if (window.caches) {
                caches.keys().then(keys => {
                    for (let key of keys) if (key !== "zad-downloads-v1") caches.delete(key);
                });
            }
        } else {
            window.addEventListener("load", () => {
                navigator.serviceWorker.register("./sw.js").then(reg => {
                    reg.update();
                    console.log("PWA Service Worker registered successfully! Scope:", reg.scope);
                }).catch(err => {
                    console.warn("PWA Service Worker registration failed:", err);
                });
            });
        }
    }

    const installBtn = document.getElementById("btn-install-app");
    const banner = document.getElementById("pwa-install-banner");
    const bannerInstallBtn = document.getElementById("btn-pwa-banner-install");
    const bannerDismissBtn = document.getElementById("btn-pwa-banner-dismiss");

    // عناصر نافذة إرشادات الآيفون
    const iosModal = document.getElementById("ios-install-modal");
    const closeIosModalBtn = document.getElementById("btn-close-ios-install-modal");
    const understoodIosBtn = document.getElementById("btn-ios-install-understood");

    // Recheck current platform state: the native bridge or installed display mode can arrive late.
    const readFlag = key => { try { return localStorage.getItem(key) === 'true'; } catch { return false; } };
    const writeFlag = key => { try { localStorage.setItem(key, 'true'); } catch {} };
    const displayModes = ['standalone', 'minimal-ui', 'fullscreen'].map(mode => window.matchMedia?.('(display-mode: ' + mode + ')')).filter(Boolean);
    const nativeNow = () => {
        try {
            return Boolean(window.Capacitor?.isNativePlatform?.() ||
                ['android', 'ios'].includes(window.Capacitor?.getPlatform?.()) ||
                window.location.protocol === 'capacitor:' ||
                ['android', 'ios'].includes(window.cordova?.platformId));
        } catch { return false; }
    };
    const installedContext = () => nativeNow() || navigator.standalone === true ||
        displayModes.some(mode => mode.matches) ||
        document.referrer.startsWith('android-app://com.abdomohamed.zadmuslim') ||
        new URLSearchParams(window.location.search).get('mode') === 'standalone';
    const isIOSBrowser = () => /iPad|iPhone|iPod/.test(navigator.userAgent) ||
        (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    let bannerTimer = null;
    const cancelBanner = () => { if (bannerTimer !== null) clearTimeout(bannerTimer); bannerTimer = null; };
    const hideInstallUI = () => {
        cancelBanner();
        if (installBtn) installBtn.style.display = 'none';
        if (banner) banner.style.display = 'none';
        iosModal?.classList.remove('open');
        deferredPrompt = null;
    };
    const alreadyInstalled = () => {
        if (installedContext()) { writeFlag('zad_app_installed'); return true; }
        return readFlag('zad_app_installed');
    };
    const eligible = () => !alreadyInstalled() && (Boolean(deferredPrompt) || isIOSBrowser());
    const refreshInstallUI = () => {
        if (alreadyInstalled()) { hideInstallUI(); return; }
        const available = eligible();
        if (installBtn) installBtn.style.display = available ? 'inline-flex' : 'none';
        if (!available || readFlag('pwa_banner_dismissed')) {
            cancelBanner();
            if (banner) banner.style.display = 'none';
            return;
        }
        if (banner && banner.style.display !== 'flex' && bannerTimer === null) {
            bannerTimer = setTimeout(() => {
                bannerTimer = null;
                if (eligible() && !readFlag('pwa_banner_dismissed') && !document.hidden) banner.style.display = 'flex';
            }, 3000);
        }
    };

    window.addEventListener('beforeinstallprompt', event => {
        event.preventDefault();
        if (alreadyInstalled()) { hideInstallUI(); return; }
        deferredPrompt = event;
        refreshInstallUI();
    });
    window.addEventListener('appinstalled', () => {
        writeFlag('zad_app_installed');
        hideInstallUI();
    });
    document.addEventListener('deviceready', refreshInstallUI);
    window.addEventListener('pageshow', refreshInstallUI);
    document.addEventListener('visibilitychange', () => {
        if (document.hidden) cancelBanner();
        else refreshInstallUI();
    });
    window.addEventListener('storage', event => {
        if (event.key === null || ['zad_app_installed', 'pwa_banner_dismissed'].includes(event.key)) refreshInstallUI();
    });
    displayModes.forEach(mode => {
        if (mode.addEventListener) mode.addEventListener('change', refreshInstallUI);
        else mode.addListener?.(refreshInstallUI);
    });

    const openIosGuide = () => {
        if (alreadyInstalled()) { hideInstallUI(); return; }
        if (iosModal) iosModal.classList.add('open');
        else alert('لتثبيت التطبيق على الآيفون: افتح قائمة المشاركة في Safari ثم اختر إضافة إلى الشاشة الرئيسية.');
    };
    const triggerInstall = async () => {
        if (alreadyInstalled()) { hideInstallUI(); return; }
        if (!deferredPrompt) { if (isIOSBrowser()) openIosGuide(); return; }
        const prompt = deferredPrompt;
        deferredPrompt = null;
        cancelBanner();
        if (installBtn) installBtn.disabled = true;
        if (bannerInstallBtn) bannerInstallBtn.disabled = true;
        try {
            await prompt.prompt();
            const choice = await prompt.userChoice;
            if (choice?.outcome === 'accepted') {
                writeFlag('zad_app_installed');
                hideInstallUI();
                if (typeof showToast === 'function') showToast('تم تثبيت تطبيق زاد المسلم بنجاح');
            } else {
                if (banner) banner.style.display = 'none';
                if (installBtn) installBtn.style.display = 'none';
            }
        } catch {
            refreshInstallUI();
        } finally {
            if (installBtn) installBtn.disabled = false;
            if (bannerInstallBtn) bannerInstallBtn.disabled = false;
        }
    };
    installBtn?.addEventListener('click', triggerInstall);
    bannerInstallBtn?.addEventListener('click', triggerInstall);
    bannerDismissBtn?.addEventListener('click', () => {
        writeFlag('pwa_banner_dismissed');
        cancelBanner();
        if (banner) banner.style.display = 'none';
    });
    const closeIosGuide = () => {
        iosModal?.classList.remove('open');
        writeFlag('pwa_banner_dismissed');
        refreshInstallUI();
    };
    closeIosModalBtn?.addEventListener('click', closeIosGuide);
    understoodIosBtn?.addEventListener('click', closeIosGuide);
    iosModal?.addEventListener('click', event => { if (event.target === iosModal) closeIosGuide(); });
    refreshInstallUI();
}

/* ==========================================================================
   11. مواقيت الصلاة وساعة الاستجابة وتنبيهات يوم الجمعة (Prayer Times)
   ========================================================================== */
let prayerTimings = null;
window.prayerTimings = null;
window.getPrayerTimings = function() {
    return window.zadPrayerVerified ? prayerTimings : null;
};
let prayerTimerInterval = null;

const CITY_CONFIGS = window.ZadPrayerCities;

// كشف المدينة المبدئية بالمنطقة الزمنية لحظياً دون انتظار أي شبكة
function detectInitialDefaultCity() {
    try {
        const tz = (Intl && Intl.DateTimeFormat) ? Intl.DateTimeFormat().resolvedOptions().timeZone : "";
        if (tz) {
            const tzLower = tz.toLowerCase();
            if (tzLower.includes("cairo") || tzLower.includes("egypt")) return "Cairo";
            if (tzLower.includes("riyadh") || tzLower.includes("saudi")) return "Riyadh";
            if (tzLower.includes("dubai") || tzLower.includes("uae") || tzLower.includes("muscat")) return "Dubai";
            if (tzLower.includes("kuwait")) return "Kuwait";
            if (tzLower.includes("qatar") || tzLower.includes("doha")) return "Doha";
            if (tzLower.includes("amman") || tzLower.includes("jordan")) return "Amman";
            if (tzLower.includes("jerusalem") || tzLower.includes("gaza") || tzLower.includes("hebron")) return "Jerusalem";
        }
    } catch(e) {}
    // الافتراضي يتطابق تماماً مع المدينة الافتراضية المختارة في واجهة HTML (القاهرة)
    return "Cairo";
}

// مواقيت افتراضية احتياطية واقعية للعرض المؤقت فقط (في حال انقطاع الإنترنت التام)

function initPrayerTimes() {
    const citySelect = document.getElementById("select-prayer-city");
    const isManual = localStorage.getItem("user_manually_selected_city") === "true";
    let savedCity = localStorage.getItem("selected_prayer_city");

    if (!savedCity) {
        savedCity = detectInitialDefaultCity();
        localStorage.setItem("selected_prayer_city", savedCity);
    }

    // Only date- and location-matched timings may start alarms.
    if (citySelect) {
        if (CITY_CONFIGS[savedCity] && ![...citySelect.options].some(o => o.value === savedCity)) {
            citySelect.add(new Option(CITY_CONFIGS[savedCity].label || CITY_CONFIGS[savedCity].city, savedCity));
        }
        citySelect.value = savedCity;
        citySelect.addEventListener("change", (e) => {
            const city = e.target.value;
            localStorage.setItem("selected_prayer_city", city);
            if (city !== "gps") {
                localStorage.setItem("user_manually_selected_city", "true");
                localStorage.removeItem('zad_travel_updates');
                window.ZadLocation?.syncTravel?.().catch(console.warn);
                fetchPrayerTimes(city);
            } else {
                localStorage.removeItem("user_manually_selected_city");
                if (typeof window.requestGPSPosition === "function") {
                    window.requestGPSPosition(false);
                } else {
                    fetchPrayerTimes("gps");
                }
            }
        });
        initPrayerCityPicker(citySelect);
    }

    checkSpecialTimesNotice();
    const savedHome = window.readHomePrayerTimings?.();
    if (savedHome) {
        window.prayerTimings = savedHome;
        document.dispatchEvent(new Event('zad:prayer-updated'));
    }
    // A background travel update may already have replaced the alarms for the saved coordinates.
    if (savedCity !== 'gps' || localStorage.getItem('zad_travel_updates') !== '1') fetchPrayerTimes(savedCity);
    const refresh = () => {
        if (document.hidden) return;
        const city = localStorage.getItem('selected_prayer_city');
        if (city && (city !== 'gps' || localStorage.getItem('zad_travel_updates') !== '1')) fetchPrayerTimes(city);
    };
    document.addEventListener('visibilitychange', refresh);
    window.addEventListener('online', refresh);
}

function initPrayerCityPicker(citySelect) {
    const selectorWrap = document.getElementById('prayer-location-selector');
    const triggerBtn = document.getElementById('btn-open-city-picker');
    const triggerLabel = document.getElementById('prayer-city-trigger-label');
    const triggerMeta = document.getElementById('prayer-city-trigger-meta');
    const gpsChip = document.getElementById('btn-gps-location');
    const sheet = document.getElementById('prayer-city-picker-sheet');
    const closeBtn = document.getElementById('btn-close-city-picker');
    const pickerGpsBtn = document.getElementById('btn-picker-gps');
    const pickerGpsStatus = document.getElementById('picker-gps-status');
    const searchInput = document.getElementById('prayer-city-search');
    const clearSearchBtn = document.getElementById('btn-clear-city-search');
    const listEl = document.getElementById('prayer-city-list');
    if (!citySelect || !selectorWrap || !triggerBtn || !sheet || !listEl) return;

    selectorWrap.classList.add('has-custom-city-picker');
    const tr = text => window.ZadI18n?.t(text) || text;
    const normalize = value => String(value || '')
        .toLowerCase()
        .replace(/[\u064B-\u065F\u0670]/g, '')
        .replace(/[أإآ]/g, 'ا')
        .replace(/ة/g, 'ه')
        .replace(/ى/g, 'ي')
        .trim();

    const syncUI = () => {
        const value = citySelect.value || localStorage.getItem('selected_prayer_city') || 'Cairo';
        const isGps = value === 'gps';
        const option = [...citySelect.options].find(o => o.value === value);
        const rawLabel = isGps
            ? ((localStorage.getItem('gps_city_name') || window.ZadLocation?.savedCityName?.() || '').trim() || tr('موقعي الحالي (GPS)'))
            : (option?.textContent?.trim() || CITY_CONFIGS?.[value]?.label || value);
        if (triggerLabel) triggerLabel.textContent = rawLabel.replace(/^📍\s*/, '');

        const savedGps = window.ZadLocation?.saved?.();
        const zone = window.zadPrayerCalendarZone || CITY_CONFIGS?.[value]?.timeZone || '';
        if (triggerMeta) {
            if (isGps) {
                triggerMeta.textContent = zone ? `${tr('تحديد تلقائي')} · ${zone}` : tr('تحديد تلقائي (GPS)');
            } else {
                const travelOff = tr('مدينة ثابتة');
                triggerMeta.textContent = zone ? `${travelOff} · ${zone}` : travelOff;
            }
        }
        selectorWrap.classList.toggle('is-gps-active', isGps);
        gpsChip?.classList.toggle('is-active', isGps);
        const triggerIcon = triggerBtn.querySelector('.prayer-city-trigger-icon i');
        if (triggerIcon) {
            triggerIcon.className = isGps ? 'fa-solid fa-location-crosshairs' : 'fa-solid fa-location-dot';
        }
        if (pickerGpsStatus) {
            const actionBadge = pickerGpsBtn?.querySelector('.prayer-picker-gps-action');
            if (savedGps && Number.isFinite(savedGps.lat) && Number.isFinite(savedGps.lng)) {
                const acc = Number.isFinite(savedGps.accuracy) ? ` · ${tr('دقة')} ${Math.round(savedGps.accuracy)}م` : '';
                const zText = isGps && zone ? ` · ${zone}` : '';
                pickerGpsStatus.textContent = `${tr('موقع محفوظ')}${acc}${zText}`;
                if (actionBadge) actionBadge.textContent = tr(isGps ? 'تحديث' : 'تفعيل');
            } else {
                pickerGpsStatus.textContent = tr('تحديد تلقائي دقيق لموقعك الحالي حول العالم');
                if (actionBadge) actionBadge.textContent = tr('تحديد');
            }
        }
    };

    const renderList = (query = '') => {
        const q = normalize(query);
        const current = citySelect.value || localStorage.getItem('selected_prayer_city') || 'Cairo';
        listEl.innerHTML = '';
        let total = 0;

        const appendGroup = (title, options) => {
            const matched = options.filter(opt => {
                if (opt.value === 'gps') return false;
                if (!q) return true;
                const cfg = CITY_CONFIGS?.[opt.value];
                const haystack = normalize([opt.textContent, opt.value, cfg?.city, cfg?.country, cfg?.label].filter(Boolean).join(' '));
                return haystack.includes(q);
            });
            if (!matched.length) return;
            const groupEl = document.createElement('div');
            groupEl.className = 'prayer-city-group';
            if (title) {
                const heading = document.createElement('div');
                heading.className = 'prayer-city-group-title';
                heading.textContent = tr(title);
                groupEl.appendChild(heading);
            }
            for (const opt of matched) {
                total++;
                const btn = document.createElement('button');
                btn.type = 'button';
                btn.className = 'prayer-city-option' + (opt.value === current ? ' is-selected' : '');
                btn.setAttribute('role', 'option');
                btn.setAttribute('aria-selected', opt.value === current ? 'true' : 'false');
                const labelSpan = document.createElement('span');
                labelSpan.textContent = opt.textContent.trim();
                btn.appendChild(labelSpan);
                if (opt.value === current) {
                    const check = document.createElement('i');
                    check.className = 'fa-solid fa-circle-check prayer-city-option-check';
                    check.setAttribute('aria-hidden', 'true');
                    btn.appendChild(check);
                }
                btn.addEventListener('click', () => {
                    citySelect.value = opt.value;
                    citySelect.dispatchEvent(new Event('change', { bubbles: true }));
                    closeSheet();
                });
                groupEl.appendChild(btn);
            }
            listEl.appendChild(groupEl);
        };

        const groups = [...citySelect.querySelectorAll('optgroup')];
        if (groups.length) {
            groups.forEach(group => appendGroup(group.label, [...group.querySelectorAll('option')]));
            const ungrouped = [...citySelect.children].filter(el => el.tagName === 'OPTION' && el.value !== 'gps');
            if (ungrouped.length) appendGroup(tr('مدن أخرى'), ungrouped);
        } else {
            appendGroup('', [...citySelect.querySelectorAll('option')]);
        }

        if (!total) {
            const empty = document.createElement('div');
            empty.className = 'prayer-city-empty';
            empty.textContent = tr('لم يتم العثور على مدينة مطابقة — يمكنك استخدام موقعك الحالي (GPS) لأي مكان في العالم.');
            listEl.appendChild(empty);
        }
    };

    const closeSheet = () => {
        if (sheet.open) {
            if (typeof sheet.close === 'function') sheet.close();
            else sheet.removeAttribute('open');
        }
        triggerBtn.setAttribute('aria-expanded', 'false');
    };

    const openSheet = () => {
        syncUI();
        if (searchInput) searchInput.value = '';
        if (clearSearchBtn) clearSearchBtn.hidden = true;
        renderList('');
        if (!sheet.open) {
            if (typeof sheet.showModal === 'function') sheet.showModal();
            else sheet.setAttribute('open', '');
        }
        triggerBtn.setAttribute('aria-expanded', 'true');
        listEl.querySelector('.prayer-city-option.is-selected')?.scrollIntoView?.({ block: 'nearest' });
    };

    triggerBtn.addEventListener('click', openSheet);
    closeBtn?.addEventListener('click', closeSheet);
    sheet.addEventListener('close', () => triggerBtn.setAttribute('aria-expanded', 'false'));
    sheet.addEventListener('click', (event) => {
        if (event.target === sheet) closeSheet();
    });
    pickerGpsBtn?.addEventListener('click', () => {
        closeSheet();
        if (typeof window.requestGPSPosition === 'function') {
            window.requestGPSPosition(false);
        } else {
            citySelect.value = 'gps';
            citySelect.dispatchEvent(new Event('change', { bubbles: true }));
        }
    });
    searchInput?.addEventListener('input', () => {
        if (clearSearchBtn) clearSearchBtn.hidden = !searchInput.value;
        renderList(searchInput.value);
    });
    clearSearchBtn?.addEventListener('click', () => {
        if (searchInput) {
            searchInput.value = '';
            searchInput.focus();
        }
        clearSearchBtn.hidden = true;
        renderList('');
    });

    citySelect.addEventListener('change', syncUI);
    document.addEventListener('zad:location-updated', syncUI);
    document.addEventListener('zad:prayer-updated', syncUI);
    window.addEventListener('zad:language-change', () => {
        syncUI();
        if (sheet.open) renderList(searchInput?.value || '');
    });
    syncUI();
}

function checkSpecialTimesNotice() {
    const banner = document.getElementById("response-hour-banner");
    const titleEl = document.getElementById("response-banner-title");
    const textEl = document.getElementById("response-banner-text");
    if (!banner || !titleEl || !textEl) return;

    const now = new Date();
    const dayOfWeek = now.getDay(); // 5 = الجمعة
    const currentHour = now.getHours();

    // 1. يوم الجمعة
    if (dayOfWeek === 5) {
        banner.style.display = "flex";
        titleEl.textContent = "🕌 فضل يوم الجمعة وساعة الاستجابة";
        textEl.textContent = "خير يوم طلعت عليه الشمس؛ لا تنسَ قراءة سورة الكهف، والإكثار من الصلاة على النبي ﷺ، واغتنام ساعة الاستجابة بالدعاء لفقيدنا الغالي.";
    } 
    // 2. الثلث الأخير من الليل (بين 2:00 صباحاً والفجر)
    else if (currentHour >= 2 && currentHour < 5) {
        banner.style.display = "flex";
        titleEl.textContent = "✨ نسائم السحر والثلث الأخير من الليل";
        textEl.textContent = "ينزل ربنا تبارك وتعالى إلى السماء الدنيا ويقول: 'هل من داعٍ فأستجيب له؟'... اذكروا فقيدنا الحبيب في هذه اللحظات المباركة بدعوة تضيء قبره.";
    } 
    else {
        banner.style.display = "none";
    }
}

let prayerRequestVersion = 0;
// Only discard replaceable calendars, never preferences or pending alarm data.
function prunePrayerCache() {
    try {
        const keys = Array.from({length:localStorage.length}, (_,i)=>localStorage.key(i));
        for (const [prefix,limit] of [['zad_alarm_calendar_v3:',8],['prayer_times_',24]]) {
            const entries = keys.filter(k=>k?.startsWith(prefix) &&
                (prefix !== 'prayer_times_' || k.includes('_calendar_v2_')));
            if (entries.length <= limit) continue;
            const dated = entries.map(key=>{
                let date = 0;
                try { date = Number(JSON.parse(localStorage.getItem(key))?.fetchedAt) || 0; } catch {}
                return {key,date};
            });
            dated.sort((a,b)=>b.date-a.date).slice(limit).forEach(({key})=>localStorage.removeItem(key));
        }
    } catch {}
}
function savePrayerData(key,value) {
    try { localStorage.setItem(key,value); return true; }
    catch { return false; }
}
let prayerFetchController;
function prayerTimeZone(value) {
    if (typeof value !== 'string' || !value) return null;
    try {
        return new Intl.DateTimeFormat('en', {timeZone:value}).resolvedOptions().timeZone;
    } catch {
        return null;
    }
}
function prayerCalendarUrl(source, date) {
    return source + '&year=' + date.getFullYear() + '&month=' + (date.getMonth() + 1);
}

async function fetchPrayerCalendar(source, options) {
    let saved;
    try {
        const cache = JSON.parse(localStorage.getItem('zad_alarm_calendar_v3:' + source) || 'null');
        if (Array.isArray(cache?.entries) && cache.entries.length) {
            saved = { ok: true, calendarSavedAt: cache.fetchedAt, json: async () => ({ code: 200, data: cache.entries, zadPolicy: cache.zadPolicy ?? { configVersion: cache.configVersion } }) };
        }
    } catch {}
    if (saved && navigator.onLine === false) return saved;
    let response;
    try {
        response = await fetch(source, options);
        if (response.ok || (response.status !== 404 && response.status < 500)) return response;
    } catch (error) {
        if (options.signal?.aborted) throw error;
    }
    if (saved && !options.signal?.aborted) return saved;
    const request = new URL(source);
    const year = request.searchParams.get('year');
    const month = request.searchParams.get('month');
    const endpoint = request.searchParams.has('city') ? 'calendarByCity' : 'calendar';
    request.searchParams.delete('year');
    request.searchParams.delete('month');
    request.searchParams.delete('automaticMethod');
    request.searchParams.set('iso8601', 'true');
    return fetch('https://api.aladhan.com/v1/' + endpoint + '/' + year + '/' + month + '?' + request.searchParams, options);
}

function prayerCalendarDate(now, zone) {
    if (!zone) return now;
    const parts = new Intl.DateTimeFormat('en-CA', {
        timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit'
    }).formatToParts(now);
    const date = Object.fromEntries(parts.map(part => [part.type, Number(part.value)]));
    return new Date(date.year, date.month - 1, date.day, 12);
}

function prayerMoment(date, clock, stamp) {
    if (typeof stamp === 'string' && Number.isFinite(Date.parse(stamp))) return new Date(stamp);
    const [hour, minute] = (clock || '').split(' ')[0].split(':').map(Number);
    return new Date(date.getFullYear(), date.getMonth(), date.getDate(), hour, minute, 0);
}

function prayerCalendarDay(result, date) {
    const day = result?.code === 200 && Array.isArray(result.data) && result.data[date.getDate() - 1];
    const expected = [String(date.getDate()).padStart(2, '0'), String(date.getMonth() + 1).padStart(2, '0'), date.getFullYear()].join('-');
    return day?.date?.gregorian?.date === expected ? day : null;
}

window.zadPrayerCalendarUrl = prayerCalendarUrl;
window.zadFetchPrayerCalendar = fetchPrayerCalendar;
window.zadPrayerCalendarDate = prayerCalendarDate;

function prayerClockTimes(timings) {
    return Object.fromEntries(Object.entries(timings || {}).map(([key, value]) =>
        [key, typeof value === 'string' && /^\d{4}-\d{2}-\d{2}T/.test(value) ? value.slice(11, 16) : value]));
}

async function fetchPrayerTimes(cityKey) {
    prunePrayerCache();
    if (cityKey !== 'gps' || localStorage.getItem('zad_travel_updates') !== '1') window.zadUsingSavedLocation = false;
    const requestVersion = ++prayerRequestVersion;
    prayerFetchController?.abort();
    window.zadPrayerLoadFailed = false;
    window.zadPrayerVerified = false;
    window.zadPrayerContext = null;
    document.dispatchEvent(new Event('zad:prayer-loading'));
    if (window.Capacitor?.isNativePlatform?.()) window.NativeAdhanService?.showPrayerStatus?.('جاري تحديث المواقيت…');
    window.zadPrayerApiSource = null;
    window.zadPrayerCalendarZone = null;
    window.zadPrayerInstants = null;
    window.zadTomorrowPrayer = null;
    window.zadLocalPrayerDays = null;
    const localNotice = document.getElementById?.('prayer-local-source');
    if (localNotice) localNotice.hidden = true;
    prayerTimings = null;
    window.prayerTimings = null;
    if (prayerTimerInterval) clearInterval(prayerTimerInterval);
    navigator.serviceWorker?.controller?.postMessage({ type: "SCHEDULE_PRAYERS", schedule: [] });
    let previous;
    try { previous=JSON.parse((window.zadVolatileVerification || localStorage.getItem('zad_prayer_verified'))||'null'); } catch {}
    const preferencesChanged = previous && (previous.city !== cityKey || previous.method !== (localStorage.getItem('zad_prayer_method') || '') ||
        previous.school !== (localStorage.getItem('zad_prayer_school') || '0'));
    if (preferencesChanged) useFallbackTimings();
    let storedSchedule;
    try { storedSchedule=JSON.parse(localStorage.getItem('zad_alarm_days')||'null'); } catch {}
    let offlinePrayer;
    const gpsCoords = cityKey === 'gps' ? localStorage.getItem('gps_prayer_coords') : null;
    const gpsUnchanged = () => cityKey !== 'gps' || gpsCoords === localStorage.getItem('gps_prayer_coords');
    const savedGps = cityKey === 'gps' ? window.ZadLocation?.saved?.() : null;
    const gpsKey = savedGps ? [savedGps.lat.toFixed(6), savedGps.lng.toFixed(6)].join(',') : null;
    let gpsZone = null;
    if (gpsKey) {
        try {
            const saved = JSON.parse(localStorage.getItem('zad_gps_prayer_zone') || 'null');
            if (saved?.key === gpsKey) gpsZone = prayerTimeZone(saved.zone);
        } catch {}
    }
    const localContext=JSON.stringify([cityKey,localStorage.getItem('zad_prayer_method')||'',localStorage.getItem('zad_prayer_school')||'0',localStorage.getItem('gps_prayer_coords')]);
    // A phone can still be on the departure zone after crossing a border.
    // Use a nearby city's rules only, retaining the actual GPS coordinates.
    let nearbyCity;
    if (savedGps) {
        let closest = 15;
        for (const candidate of Object.values(CITY_CONFIGS)) {
            if (!candidate.timeZone || !Number.isFinite(candidate.lat) || !Number.isFinite(candidate.lng)) continue;
            const distance = 111.32 * Math.hypot(candidate.lat - savedGps.lat,
                (candidate.lng - savedGps.lng) * Math.cos(savedGps.lat * Math.PI / 180));
            if (distance < closest) { closest = distance; nearbyCity = candidate; }
        }
    }
    let iosCalculation;
    if(['android','ios'].includes(window.Capacitor?.getPlatform?.())) {
        const city = nearbyCity || CITY_CONFIGS[cityKey];
        const methodAngles = {
            2:{Fajr:15,Isha:15}, 3:{Fajr:18,Isha:17}, 4:{Fajr:18.5,Isha:'90 min'}, 5:{Fajr:19.5,Isha:17.5},
            8:{Fajr:19.5,Isha:'90 min'}, 9:{Fajr:18,Isha:17.5}, 10:{Fajr:18,Isha:'90 min'},
            11:{Fajr:20,Isha:18}, 12:{Fajr:12,Isha:12}, 13:{Fajr:18,Isha:17}, 14:{Fajr:16,Isha:15},
            15:{Fajr:18,Isha:18}, 16:{Fajr:18.2,Isha:18.2}
        };
        const legacyCoords = { Riyadh:[24.7136,46.6753], Makkah:[21.3891,39.8579], Cairo:[30.0444,31.2357] }[cityKey];
        const coords = cityKey === 'gps' && savedGps && Number.isFinite(Number(savedGps.lat)) && Number.isFinite(Number(savedGps.lng))
            ? [Number(savedGps.lat), Number(savedGps.lng)]
            : (Number.isFinite(city?.lat) && Number.isFinite(city?.lng) ? [city.lat, city.lng] : legacyCoords);
        const method = Number(localStorage.getItem('zad_prayer_method') || city?.method || (cityKey === 'gps' ? 3 : 0));
        const angles = methodAngles[method];
        const fallbackZone = cityKey === 'gps'
            ? (gpsZone || nearbyCity?.timeZone || Intl.DateTimeFormat().resolvedOptions().timeZone)
            : city?.timeZone;
        let fallback;
        try { fallback=JSON.parse(localStorage.getItem('zad_local_prayer_calculation')||'null'); } catch {}
        const ios = window.Capacitor.getPlatform() === 'ios';
        const knownMethod = cityKey !== 'gps' || nearbyCity || !!localStorage.getItem('zad_prayer_method');
        if (fallback?.context !== localContext) fallback = coords && angles && (!ios || knownMethod) ? {
            context:localContext, latitude:coords[0], longitude:coords[1], timeZone:fallbackZone || '',
            methodId:method, params:angles, school:Number(localStorage.getItem('zad_prayer_school')||0),
            // Provider method 16 includes these offsets in addition to its solar angles.
            offset:method === 16 ? {Dhuhr:3, Maghrib:3} : undefined
        } : undefined;
        if (ios) {
            if (localStorage.getItem('zad_local_disabled_context') !== localContext) iosCalculation = fallback;
        } else {
            try {offlinePrayer=await window.Capacitor.Plugins.AdhanNative?.getLocalPrayerTimings?.({context:localContext,fallback});} catch {}
        }
    }
    if (requestVersion !== prayerRequestVersion || !gpsUnchanged()) return;
    const scheduleSignature=JSON.stringify([cityKey,localStorage.getItem('zad_prayer_method')||'',localStorage.getItem('zad_prayer_school')||'0',localStorage.getItem('gps_prayer_coords'),Intl.DateTimeFormat().resolvedOptions().timeZone,new Date().getTimezoneOffset()]);
    const backgroundTravel = cityKey === 'gps' && localStorage.getItem('zad_travel_updates') === '1';
    if ((storedSchedule && storedSchedule.signature!==scheduleSignature) || !previous || previous.city!==cityKey || previous.method!==(localStorage.getItem('zad_prayer_method')||'') || previous.school!==(localStorage.getItem('zad_prayer_school')||'0') || previous.offset!==new Date().getTimezoneOffset() || previous.zone!==Intl.DateTimeFormat().resolvedOptions().timeZone) { if(!offlinePrayer?.renewed && !backgroundTravel) await window.NativeAdhanService?.cancelPrayerAlarms?.(); }
    if (requestVersion !== prayerRequestVersion || !gpsUnchanged()) return;
    if (preferencesChanged && window.Capacitor?.getPlatform?.() === 'ios') {
        await window.NativeAdhanService?.updateWidget?.();
        if (requestVersion !== prayerRequestVersion || !gpsUnchanged()) return;
    }
    let url;
    let cacheKey;

    const now = new Date();
    let cityZone = gpsZone || nearbyCity?.timeZone || CITY_CONFIGS[cityKey]?.timeZone;
    let calendarDate = prayerCalendarDate(now, cityZone);
    const dateKey = date => `${date.getFullYear()}_${String(date.getMonth() + 1).padStart(2, '0')}_${String(date.getDate()).padStart(2, '0')}`;
    const localDateStr = dateKey(calendarDate);
    const userTz = (Intl && Intl.DateTimeFormat) ? Intl.DateTimeFormat().resolvedOptions().timeZone : "";
    let prayerZone = cityZone || userTz;
    // The calendar provider resolves the zone from GPS coordinates.
    const tzParam = cityKey !== 'gps' && prayerZone ? `&timezonestring=${encodeURIComponent(prayerZone)}` : "";
    const webHost = !window.Capacitor?.isNativePlatform?.() && window.location?.hostname?.endsWith('.vercel.app');
    const origin = webHost ? window.location.origin : 'https://zadmuslim-zeta.vercel.app';
    const endpoint = origin + '/api/prayer-calendar';

    if (cityKey === "gps") {
        if (gpsCoords) {
            try {
                const parsed = JSON.parse(gpsCoords);
                if (Number.isFinite(Number(parsed.lat)) && Number.isFinite(Number(parsed.lng)) && Math.abs(Number(parsed.lat)) <= 90 && Math.abs(Number(parsed.lng)) <= 180) {
                    const latNum = Number(parsed.lat);
                    const lngNum = Number(parsed.lng);
                    const latitude = latNum.toFixed(6), longitude = lngNum.toFixed(6);
                    cacheKey = `prayer_times_gps_${latitude}_${longitude}_${localDateStr}`;
                    url = `${endpoint}?latitude=${latitude}&longitude=${longitude}${tzParam}`;
                }
            } catch(e) {}
        }
    }

    if (!url && cityKey === "gps") { useFallbackTimings(); return; }
    if (!url) {
        const config = CITY_CONFIGS[cityKey];
        if (!config) { useFallbackTimings(); return; }
        cacheKey = `prayer_times_${cityKey}_${localDateStr}`;
        url = `${endpoint}?city=${encodeURIComponent(config.city)}&country=${encodeURIComponent(config.country)}&method=${config.method}${tzParam}`;
    }

    const methodOverride = localStorage.getItem('zad_prayer_method') || '';
    if (/^(2|3|4|5|7|8|9|10|11|12|13|14|15|16)$/.test(methodOverride)) {
        const request = new URL(url);
        request.searchParams.set('method', methodOverride);
        url = request.href;
    } else if (cityKey !== 'gps') {
        url += '&automaticMethod=1';
    }
    const school = localStorage.getItem('zad_prayer_school') === '1' ? '1' : '0';
    url += '&school=' + school;
    const datedCacheKey = (key, zone) => key + '_calendar_v2_' + methodOverride + '_' + school + '_' + zone + '_' + now.getTimezoneOffset();
    cacheKey = datedCacheKey(cacheKey, prayerZone);
    window.zadPrayerApiSource = url;
    window.zadPrayerCalendarZone = cityZone || null;
    const markVerified = () => {
        window.zadPrayerContext = localContext;
        window.zadPrayerVerified = true;
        const record = JSON.stringify({ date: new Date().toLocaleDateString('en-CA'), city: cityKey, method: methodOverride, school, gpsCoords, offset: new Date().getTimezoneOffset(), zone: userTz, calendarDate: calendarDate.toDateString() });
        window.zadVolatileVerification = savePrayerData('zad_prayer_verified', record) ? null : record;
        document.dispatchEvent(new Event('zad:prayer-updated'));
    };
    const validTimings = value => ['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'].every(key => /^(?:[01]\d|2[0-3]):[0-5]\d/.test(value?.[key] || ''));
    const localCalculationFor = (meta, policy) => {
        const city = CITY_CONFIGS[cityKey];
        const latitude = city?.lat ?? meta?.latitude;
        const longitude = city?.lng ?? meta?.longitude;
        if (policy?.allowLocalRenewal === false || !meta?.method?.params ||
            !Number.isFinite(latitude) || !Number.isFinite(longitude)) return null;
        return { context: localContext, latitude, longitude,
            timeZone: prayerZone, params: meta.method.params, methodId: meta.method.id,
            school: Number(school), latitudeAdjustmentMethod: meta.latitudeAdjustmentMethod, offset: meta.offset };
    };
    const saveLocalCalculation = calculation => {
        if (calculation) savePrayerData('zad_local_prayer_calculation', JSON.stringify(calculation));
        else localStorage.removeItem?.('zad_local_prayer_calculation');
    };
    url = prayerCalendarUrl(url, calendarDate);
    let month;
    try {
        const legacyUrl = url.replace('&automaticMethod=1', '');
        month = JSON.parse(localStorage.getItem('zad_alarm_calendar_v3:' + url) ||
            localStorage.getItem('zad_alarm_calendar_v3:' + legacyUrl) || 'null');
    } catch {}
    let cached = localStorage.getItem(cacheKey);
    if (!cached) {
        try {
            const calendar = { code: 200, data: month?.entries };
            const entry = prayerCalendarDay(calendar, calendarDate);
            if (entry && validTimings(prayerClockTimes(entry.timings))) {
                const tomorrow = new Date(calendarDate.getFullYear(), calendarDate.getMonth(), calendarDate.getDate() + 1);
                const tomorrowUrl = prayerCalendarUrl(window.zadPrayerApiSource, tomorrow);
                const nextMonth = tomorrowUrl === url ? month :
                    JSON.parse(localStorage.getItem('zad_alarm_calendar_v3:' + tomorrowUrl) || 'null');
                cached = JSON.stringify({
                    timings: prayerClockTimes(entry.timings), instants: entry.timings, fetchedAt: month.fetchedAt, configVersion: month.configVersion,
                    localCalculation: localCalculationFor(entry.meta, month.zadPolicy),
                    tomorrow: prayerCalendarDay({ code: 200, data: nextMonth?.entries }, tomorrow)?.timings
                });
            }
        } catch {}
    }
    // Recalculate the rolling window instead of reducing a local schedule to a single day.
    if (!cached && storedSchedule?.signature === scheduleSignature && storedSchedule.source === window.zadPrayerApiSource &&
        !(storedSchedule.calculatedLocally && (iosCalculation || offlinePrayer?.future))) {
        const savedDays = storedSchedule.days || [];
        const tomorrow = new Date(calendarDate.getFullYear(), calendarDate.getMonth(), calendarDate.getDate() + 1);
        const entry = savedDays.find(day => day.date === calendarDate.toLocaleDateString('en-CA'));
        if (entry) cached = JSON.stringify({
            timings: prayerClockTimes(entry.timings), instants: entry.timings, fetchedAt: 0,
            tomorrow: savedDays.find(day => day.date === tomorrow.toLocaleDateString('en-CA'))?.timings
        });
    }
    let cachedTimings;
    function loadTomorrow(calendar) {
        const tomorrow = new Date(calendarDate.getFullYear(), calendarDate.getMonth(), calendarDate.getDate() + 1);
        const tomorrowUrl = prayerCalendarUrl(window.zadPrayerApiSource, tomorrow);
        if (tomorrowUrl === url && calendar) {
            window.zadTomorrowPrayer = prayerCalendarDay(calendar, tomorrow)?.timings;
            return;
        }
        const control = new AbortController();
        const limit = window.setTimeout?.(() => control.abort(), 8000);
        fetchPrayerCalendar(tomorrowUrl, { signal: control.signal }).then(async response => {
            if (!response.ok) return null;
            const result = await response.json();
            if (requestVersion === prayerRequestVersion && gpsUnchanged() && validTimings(prayerClockTimes(prayerCalendarDay(result, tomorrow)?.timings))) {
                try {
                    savePrayerData('zad_alarm_calendar_v3:' + tomorrowUrl, JSON.stringify({
                        entries:result.data, fetchedAt:response.calendarSavedAt ?? Date.now(),
                        configVersion: result.zadPolicy?.configVersion, zadPolicy: result.zadPolicy
                    }));
                } catch {}
            }
            return result;
        }).then(result => {
            if (requestVersion !== prayerRequestVersion || !gpsUnchanged()) return;
            window.zadTomorrowPrayer = prayerCalendarDay(result, tomorrow)?.timings;
            try {
                const saved = JSON.parse(localStorage.getItem(cacheKey) || 'null');
                if (saved) savePrayerData(cacheKey, JSON.stringify({ ...saved, tomorrow: window.zadTomorrowPrayer }));
            } catch {}
            document.dispatchEvent(new Event('zad:prayer-updated'));
            window.NativeAdhanService?.updateWidget?.(window.prayerTimings);
        }).catch(() => {}).finally(() => window.clearTimeout?.(limit));
    }

    if (cached) {
        try {
            const saved = JSON.parse(cached);
            if (!validTimings(saved.timings)) throw new Error("Invalid timings");
            if (saved.localCalculation !== undefined) {
                const config = saved.localCalculation;
                saveLocalCalculation(config?.context === localContext ? localCalculationFor({
                    ...config, method: { id: config.methodId, params: config.params }
                }) : null);
            } else if (month && month.fetchedAt === saved.fetchedAt &&
                (month.configVersion || '') === (saved.configVersion || '')) {
                const entry = prayerCalendarDay({ code: 200, data: month.entries }, calendarDate);
                saveLocalCalculation(localCalculationFor(entry?.meta, month.zadPolicy));
            }
            prayerTimings = cachedTimings = saved.timings;
            window.zadPrayerInstants = saved.instants;
            window.zadTomorrowPrayer = saved.tomorrow;
            window.prayerTimings = prayerTimings;
            markVerified();
            renderPrayerTimesUI(prayerTimings);
            startPrayerCountdown();
            initFastingTracker();
            const activeVersion = localStorage.getItem('zad_prayer_config_version');
            const currentVersion = !activeVersion || saved.configVersion === activeVersion;
            if (navigator.onLine === false || (currentVersion && Date.now() - saved.fetchedAt < 15 * 60 * 1000)) {
                window.NativeAdhanService?.schedulePrayers?.(prayerTimings, { auto: true });
                return;
            }
        } catch(e) {}
    }

    // Native timings are calculated for today and checked against the exact
    // location/settings context. Alarm renewal may be off while timings are valid.
    let hasLocalTimings = validTimings(offlinePrayer?.timings) && (offlinePrayer?.instants
        ? offlinePrayer.instants.Fajr?.startsWith(localDateStr.replaceAll('_', '-') + 'T')
        : !cityZone || cityZone === userTz);
    const showLocalTimings = () => {
        if (hasLocalTimings) {
            prayerTimings=offlinePrayer.timings;window.prayerTimings=prayerTimings;
            window.zadPrayerInstants=offlinePrayer.instants || null;
            window.zadLocalPrayerDays=offlinePrayer.future || null;
            window.zadTomorrowPrayer=offlinePrayer.future?.[0] || null;
            if (offlinePrayer.config) savePrayerData('zad_local_prayer_calculation',JSON.stringify(offlinePrayer.config));
            markVerified();renderPrayerTimesUI(prayerTimings);startPrayerCountdown();initFastingTracker();
        }
    };
    const clockChanged = () => now.getTimezoneOffset() !== new Date().getTimezoneOffset() || userTz !== Intl.DateTimeFormat().resolvedOptions().timeZone ||
        now.toDateString() !== new Date().toDateString() || calendarDate.toDateString() !== prayerCalendarDate(new Date(), cityZone).toDateString();
    const fallbackToLocal = () => {
        if (requestVersion !== prayerRequestVersion || !gpsUnchanged()) return;
        if (clockChanged()) { fetchPrayerTimes(cityKey); return; }
        if (!cachedTimings && !hasLocalTimings && iosCalculation && month?.zadPolicy?.allowLocalRenewal !== false) {
            try {
                offlinePrayer = window.calculateOfflinePrayers?.(iosCalculation,calendarDate);
                hasLocalTimings = validTimings(offlinePrayer?.timings);
                showLocalTimings();
            } catch { hasLocalTimings = false; }
        }
        if (cachedTimings) window.NativeAdhanService?.schedulePrayers?.(cachedTimings, { auto: true });
        else if (!hasLocalTimings) useFallbackTimings();
        else if (window.zadLocalPrayerDays) window.NativeAdhanService?.schedulePrayers?.(prayerTimings, { auto: true });
        else if (window.Capacitor?.isNativePlatform?.()) window.NativeAdhanService?.showPrayerStatus?.('المواقيت متاحة · حالة التنبيه غير مؤكدة');
    };
    if (!cachedTimings) showLocalTimings();
    if (navigator.onLine === false) { fallbackToLocal(); return; }
    const controller = new AbortController();
    prayerFetchController = controller;
    const timeout = setTimeout(() => controller.abort(), 8000);
    fetchPrayerCalendar(url, { cache: "no-store", signal: controller.signal })
        .then(async res => {
            if (!res.ok) throw new Error("Unavailable");
            return { result: await res.json(), fetchedAt: res.calendarSavedAt ?? Date.now(), fromCache: res.calendarSavedAt != null };
        })
        .then(({ result, fetchedAt, fromCache }) => {
            if (requestVersion !== prayerRequestVersion || !gpsUnchanged()) return;
            if (clockChanged()) {
                fetchPrayerTimes(cityKey);
                return;
            }
            if (gpsKey) {
                const resolvedZone = prayerTimeZone(result.data?.[0]?.meta?.timezone);
                if (!resolvedZone) { fallbackToLocal(); return; }
                if (resolvedZone !== gpsZone) {
                    savePrayerData('zad_gps_prayer_zone', JSON.stringify({key:gpsKey,zone:resolvedZone}));
                    const resolvedDate = prayerCalendarDate(new Date(), resolvedZone);
                    if (prayerCalendarUrl(window.zadPrayerApiSource, resolvedDate) !== url) {
                        fetchPrayerTimes(cityKey);
                        return;
                    }
                    cityZone = prayerZone = resolvedZone;
                    calendarDate = resolvedDate;
                    window.zadPrayerCalendarZone = resolvedZone;
                    cacheKey = datedCacheKey(`prayer_times_gps_${gpsKey.replace(',', '_')}_${dateKey(calendarDate)}`, resolvedZone);
                }
            }
            const day = prayerCalendarDay(result, calendarDate);
            const timings = prayerClockTimes(day?.timings);
            if (validTimings(timings)) {
                const configVersion = result.zadPolicy?.configVersion || '';
                if (configVersion && !fromCache) {
                    try { savePrayerData('zad_prayer_config_version', configVersion); } catch {}
                }
                window.zadLatestPrayerCalendar = { url, data: result.data, fetchedAt, configVersion, zadPolicy: result.zadPolicy };
                try {
                    savePrayerData('zad_alarm_calendar_v3:' + url, JSON.stringify({ entries: result.data, fetchedAt, configVersion, zadPolicy: result.zadPolicy }));
                } catch {}
                window.zadLocalPrayerDays = null;
                const localCalculation = localCalculationFor(day.meta, result.zadPolicy);
                if (result.zadPolicy?.allowLocalRenewal === false) savePrayerData('zad_local_disabled_context', localContext);
                else if (localStorage.getItem('zad_local_disabled_context') === localContext) localStorage.removeItem?.('zad_local_disabled_context');
                saveLocalCalculation(localCalculation);
                prayerTimings = timings;
                window.zadPrayerInstants = day.timings;
                if (Number.isFinite(Date.parse(day.timings.Fajr))) loadTomorrow(result);
                window.prayerTimings = prayerTimings;
                markVerified();
                savePrayerData(cacheKey, JSON.stringify({ timings: prayerTimings, instants: day.timings,
                    tomorrow: window.zadTomorrowPrayer, fetchedAt, configVersion, localCalculation }));
                savePrayerData("last_active_prayer_timings", JSON.stringify(prayerTimings));
                renderPrayerTimesUI(prayerTimings);
                startPrayerCountdown();
                initFastingTracker();
                if (window.NativeAdhanService && typeof window.NativeAdhanService.schedulePrayers === "function") {
                    window.NativeAdhanService.schedulePrayers(prayerTimings);
                }
            } else {
                fallbackToLocal();
            }
        })
        .catch(() => {
            if (requestVersion !== prayerRequestVersion) return;
            fallbackToLocal();
        })
        .finally(() => {
            clearTimeout(timeout);
            if (prayerFetchController === controller) prayerFetchController = null;
        });
}

function useFallbackTimings() {
    const localNotice = document.getElementById('prayer-local-source');
    if (localNotice) localNotice.hidden = true;
    const needsCity = localStorage.getItem('selected_prayer_city') === 'gps' && !localStorage.getItem('gps_prayer_coords');
    if (needsCity) {
        const trigger = document.getElementById('btn-open-city-picker');
        const select = (trigger && trigger.offsetParent !== null) ? trigger : document.getElementById('select-prayer-city');
        select?.focus({preventScroll:true});
    }
    if (window.Capacitor?.isNativePlatform?.()) window.NativeAdhanService?.showPrayerStatus?.('المواقيت غير متاحة للمكان الحالي');
    window.zadPrayerVerified = false;
    window.zadPrayerLoadFailed = true;
    prayerTimings = null; window.prayerTimings = null;
    if (prayerTimerInterval) clearInterval(prayerTimerInterval);
    const timer = document.getElementById('next-prayer-timer'); if (timer) timer.textContent = '--:--';
    const exactTimeEl = document.getElementById('next-prayer-exact-time'); if (exactTimeEl) exactTimeEl.textContent = '—';
    const progressEl = document.getElementById('prayer-hero-progress-bar'); if (progressEl) progressEl.style.width = '0%';
    document.querySelectorAll?.('.prayer-time-item')?.forEach(item => item.classList.remove('is-next', 'is-passed'));
    ['fajr','sunrise','dhuhr','asr','maghrib','isha'].forEach(key => {
        const el = document.getElementById('time-' + key); if (el) el.textContent = '—';
    });
    const nextPrayerEl = document.getElementById('next-prayer-name');
    if (nextPrayerEl) nextPrayerEl.textContent = 'المواقيت غير متاحة';
    const dailyName = document.getElementById('daily-next-prayer-name');
    const detail = document.getElementById('daily-next-prayer-time');
    const hasOfflineTimings = !!localStorage.getItem('last_active_prayer_timings');
    if (dailyName && !hasOfflineTimings) {
        dailyName.textContent = 'المواقيت غير متاحة';
    }
    if (detail && !hasOfflineTimings) {
        detail.textContent = 'اتصل بالإنترنت لتحديث مواقيت مدينتك؛ لم تُجدول مواعيد بديلة.';
    }
    document.dispatchEvent(new Event('zad:prayer-updated'));
}

function renderPrayerClock(el, time) {
    if (!el) return;
    const match = /^(\d{1,2}):([0-5]\d)(?:\s|$)/.exec(time || '');
    const hour = match ? Number(match[1]) : NaN;
    if (!match || hour > 23) {
        el.textContent = '--:--';
        return;
    }
    const number = (hour % 12 || 12) + ':' + match[2];
    const english = window.ZadI18n?.language === 'en';
    const suffix = hour < 12 ? (english ? 'AM' : 'ص') : (english ? 'PM' : 'م');
    if (el.textContent === number + ' ' + suffix && el.lastElementChild?.className === 'prayer-clock-period') return;
    const period = document.createElement('span');
    period.className = 'prayer-clock-period';
    period.textContent = ' ' + suffix;
    el.replaceChildren(number, period);
}

function renderPrayerTimesUI(timings) {
    const citySelect = document.getElementById('select-prayer-city');
    let localNotice = document.getElementById('prayer-local-source');
    if (!localNotice && citySelect && (window.zadLocalPrayerDays || window.zadUsingSavedLocation)) {
        localNotice = document.createElement('small');
        localNotice.id = 'prayer-local-source';
        localNotice.setAttribute('role', 'status');
        citySelect.after(localNotice);
    }
    if (localNotice) {
        const language = (document.documentElement.lang || 'ar').split('-')[0];
        localNotice.textContent = { ar:'محسوبة محليًا', en:'Calculated locally', ur:'مقامی طور پر حساب کیا گیا' }[language] || 'Calculated locally';
        if (window.zadUsingSavedLocation) {
            localNotice.textContent = {ar:'تعذّر تحديد موقعك. المواقيت لآخر موقع محفوظ.',ur:'آخری محفوظ مقام کے اوقات'}[language] || 'Showing times for the last saved location.';
        }
        localNotice.hidden = !window.zadLocalPrayerDays && !window.zadUsingSavedLocation;
    }
    const setTime = (id, time) => renderPrayerClock(document.getElementById(id), time);

    setTime("time-fajr", timings.Fajr);
    setTime("time-sunrise", timings.Sunrise);
    setTime("time-dhuhr", timings.Dhuhr);
    setTime("time-asr", timings.Asr);
    setTime("time-maghrib", timings.Maghrib);
    setTime("time-isha", timings.Isha);

    syncPrayersWithServiceWorker(timings);
    if (window.NativeAdhanService && typeof window.NativeAdhanService.updateWidget === "function") {
        window.NativeAdhanService.updateWidget(timings);
    }
}

function prayerNotificationText(name, upcoming = false, minutes = 5) {
    const translate = text => window.ZadI18n?.t(text) ?? text;
    return upcoming ? {
        title: translate(`⏳ اقتربت ${name}`),
        body: translate(`بقي ${minutes} دقائق على دخول وقت ${name}. تَهَيّأْ للوضوء والصلاة وأَقْبِلْ على الله بقلب خاشع 🌿`)
    } : {
        title: translate(`🕌 حان الآن موعد ${name}`),
        body: translate(`الله أكبر، الله أكبر.. حان الآن موعد ${name} حسب التوقيت المحلي. حيّ على الصلاة، حيّ على الفلاح 🌿`)
    };
}

window.addEventListener("zad:language-change", () => {
    if (window.zadPrayerVerified && prayerTimings) syncPrayersWithServiceWorker(prayerTimings);
});

let webScheduleRevision = 0;
async function syncPrayersWithServiceWorker(timings) {
    if (window.Capacitor?.isNativePlatform?.() || !timings || !("serviceWorker" in navigator)) return;
    const revision = ++webScheduleRevision;
    try {
        const now = new Date();
        const prayers = {Fajr:"صلاة الفجر", Dhuhr:"صلاة الظهر", Asr:"صلاة العصر", Maghrib:"صلاة المغرب", Isha:"صلاة العشاء"};
        const schedule = [];
        function appendDay(date, dayTimings, instants) {
            for (const [key, name] of Object.entries(prayers)) {
                const time = dayTimings[key];
                if (typeof time !== "string" || !/^(?:[01]\d|2[0-3]):[0-5]\d(?: |$)/.test(time)) continue;
                const timestamp = prayerMoment(date, time, instants?.[key]).getTime();
                schedule.push({name, key:key.toLowerCase(), timestamp, timeStr:time});
            }
        }
        appendDay(now, timings, window.zadPrayerInstants);
        const postToSW = (worker) => {
            if (worker && revision === webScheduleRevision && window.zadPrayerVerified && timings === window.prayerTimings) {
                localStorage.setItem("zad_cached_prayers_schedule", JSON.stringify(schedule));
                worker.postMessage({
                    type: "SCHEDULE_PRAYERS",
                    preferences: window.NativeAdhanService.webPrayerPreferences(),
                    schedule: schedule.map(prayer => ({
                        ...prayer,
                        notification: prayerNotificationText(prayer.name),
                        upcoming: prayerNotificationText(prayer.name, true)
                    })),
                    language: window.ZadI18n?.language ?? "ar",
                    actionLabels: ["🔊 سماع الأذان كاملاً", "🕌 مواقيت الصلاة", "📖 فتح التطبيق", "إغلاق"]
                        .map(label => window.ZadI18n?.t(label) ?? label),
                    muazzin: (typeof getSelectedMuazzinId === "function") ? getSelectedMuazzinId() : (localStorage.getItem("zad_selected_muazzin") || "qatami"),
                    prayerImages: localStorage.getItem("zad_show_prayer_images") !== "0"
                });
            }
        };

        const worker = navigator.serviceWorker.controller || (await navigator.serviceWorker.ready).active;
        postToSW(worker);
        if (!worker || !window.zadPrayerApiSource) return;
        const today = prayerCalendarDate(now, window.zadPrayerCalendarZone);
        const tomorrow = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1);
        const source = window.zadPrayerApiSource;
        const url = prayerCalendarUrl(source, tomorrow);
        const latest = window.zadLatestPrayerCalendar;
        let result = latest?.url === url ? { code: 200, data: latest.data } : null;
        if (!result) {
            const response = await fetchPrayerCalendar(url, {signal:AbortSignal.timeout(8000)});
            if (!response.ok) return;
            result = await response.json();
        }
        const day = prayerCalendarDay(result, tomorrow);
        if (!day?.timings || source !== window.zadPrayerApiSource || !window.zadPrayerVerified) return;
        appendDay(tomorrow, prayerClockTimes(day.timings), day.timings);
        postToSW(worker);
    } catch(e) {
        console.warn("Failed to sync prayers with Service Worker:", e);
    }
}

function startPrayerCountdown() {
    if (!window.zadPrayerVerified || !prayerTimings) return;
    if (prayerTimerInterval) clearInterval(prayerTimerInterval);

    const updateCountdown = () => {
        if (!prayerTimings) return;
        const verified = JSON.parse((window.zadVolatileVerification || localStorage.getItem('zad_prayer_verified')) || 'null');
        const now = new Date();
        const today = window.zadPrayerCalendarDate?.(now, window.zadPrayerCalendarZone) || now;
        if (verified?.date !== now.toLocaleDateString('en-CA') || verified.offset !== now.getTimezoneOffset() || verified.zone !== Intl.DateTimeFormat().resolvedOptions().timeZone ||
            (verified.calendarDate && verified.calendarDate !== today.toDateString())) {
            clearInterval(prayerTimerInterval);
            fetchPrayerTimes(localStorage.getItem('selected_prayer_city') || 'Cairo');
            return;
        }
        const prayersList = [
            { name: "صلاة الفجر", key: "fajr", time: prayerTimings.Fajr },
            { name: "الشروق", key: "sunrise", time: prayerTimings.Sunrise },
            { name: "صلاة الظهر", key: "dhuhr", time: prayerTimings.Dhuhr },
            { name: "صلاة العصر", key: "asr", time: prayerTimings.Asr },
            { name: "صلاة المغرب", key: "maghrib", time: prayerTimings.Maghrib },
            { name: "صلاة العشاء", key: "isha", time: prayerTimings.Isha }
        ];

        const preferences = window.NativeAdhanService.webPrayerPreferences();
        const native = window.Capacitor?.isNativePlatform?.();
        const instant = prayer => window.zadPrayerInstants?.[prayer.key[0].toUpperCase() + prayer.key.slice(1)];
        const moment = prayer => typeof prayerMoment === 'function' ? prayerMoment(today, prayer.time, instant(prayer)) :
            new Date(today.getFullYear(), today.getMonth(), today.getDate(), ...prayer.time.split(' ')[0].split(':').map(Number));
        for (const p of prayersList) {
            const rule = preferences.prayerRules?.[p.key];
            if (native || p.key === "sunrise" || (!rule && preferences.enabledPrayers[p.key] === false)) continue;
            const minutes = rule?.minutes ?? (preferences.prePrayer === false ? 0 : preferences.prePrayerInterval);
            const mode = rule?.mode ?? (preferences.adhan === false ? "off" : "adhan");
            const pDate = moment(p);
            const diffMs = pDate.getTime() - now.getTime();
            const elapsedMs = now.getTime() - pDate.getTime();
            const dateStr = `${now.getFullYear()}_${now.getMonth()}_${now.getDate()}`;

            // أ) تنبيه اقتراب موعد الصلاة قبل 5 دقائق (بين 5 دقائق و 4 دقائق قبل الوقت)
            if (minutes > 0 && diffMs > 0 && diffMs <= minutes * 60000) {
                const preKey = `pre_${p.key}_${dateStr}`;
                if (!window._prePrayerAlertTriggered) window._prePrayerAlertTriggered = {};
                if (!window._prePrayerAlertTriggered[preKey] && localStorage.getItem(preKey) !== "1") {
                    window._prePrayerAlertTriggered[preKey] = true;
                    localStorage.setItem(preKey, "1");
                    showToast(prayerNotificationText(p.name, true, Math.ceil(diffMs / 60000)).body);
                    if ("Notification" in window && Notification.permission === "granted") {
                        try {
                            const { title, body } = prayerNotificationText(p.name, true, Math.ceil(diffMs / 60000));
                            new Notification(title, {
                                body,
                                lang: window.ZadI18n?.language ?? "ar",
                                dir: window.ZadI18n?.language === "en" ? "ltr" : "rtl",
                                icon: "assets/icon-192.png",
                                tag: `pre_${p.key}_${dateStr}`
                            });
                        } catch(e) {}
                    }
                }
            }

            // ب) إذا دخل وقت الصلاة في اللحظة الراهنة بالضبط (أثناء متابعة العداد التنازلي)
            if (mode !== "off" && elapsedMs >= 0 && elapsedMs <= 15 * 1000) {
                const todayPrayerKey = `${p.key}_${dateStr}`;
                const lastTriggered = localStorage.getItem("zad_last_adhan_date_key");
                if (window._lastAdhanTriggeredKey !== todayPrayerKey && lastTriggered !== todayPrayerKey) {
                    window._lastAdhanTriggeredKey = todayPrayerKey;
                    localStorage.setItem("zad_last_adhan_date_key", todayPrayerKey);
                    // صمام أمان صارم: تشغيل الأذان فقط إذا كان العداد يعمل مسبقاً والتطبيق مفتوح عند حلول الوقت وليس عند الفتح المفاجئ
                    if (window._hasPrayerCountdownStarted) {
                        if (mode === 'adhan') triggerPrayerAdhanNotification(p.name, p.key);
                        else if (!navigator.serviceWorker?.controller && "Notification" in window && Notification.permission === "granted") {
                            const { title, body } = prayerNotificationText(p.name);
                            new Notification(title, { body, silent: true });
                        }
                    }
                    break;
                }
            }
        }

        // 2. تحديد الصلاة القادمة لحساب العداد التنازلي
        let nextPrayer = null;
        let nextPrayerDate = null;
        let nextIndex = -1;
        const prayerDates = prayersList.map(p => moment(p));

        for (let i = 0; i < prayersList.length; i++) {
            if (prayerDates[i] > now) {
                nextPrayer = prayersList[i];
                nextPrayerDate = prayerDates[i];
                nextIndex = i;
                break;
            }
        }

        // إذا انتهت صلوات اليوم كلها، فالصلاة القادمة فجر الغد
        let prevPrayerDate = null;
        if (!nextPrayer) {
            nextPrayer = prayersList[0];
            prevPrayerDate = prayerDates[prayerDates.length - 1];
            const tomorrow = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1);
            const tomorrowStamp = window.zadTomorrowPrayer?.Fajr;
            const [h, m] = nextPrayer.time.split(" ")[0].split(":").map(Number);
            if (tomorrowStamp || !Number.isFinite(Date.parse(window.zadPrayerInstants?.Fajr))) {
                nextPrayerDate = typeof prayerMoment === 'function' ? prayerMoment(tomorrow, nextPrayer.time, tomorrowStamp)
                    : new Date(tomorrow.getFullYear(), tomorrow.getMonth(), tomorrow.getDate(), h, m, 0);
            }
        } else if (nextIndex > 0) {
            prevPrayerDate = prayerDates[nextIndex - 1];
        } else {
            prevPrayerDate = new Date(prayerDates[prayerDates.length - 1].getTime() - 86400000);
        }

        // إبراز بطاقة الصلاة القادمة وتخفيف الصلوات التي مضت اليوم
        prayersList.forEach((p, idx) => {
            const item = document.getElementById(`prayer-${p.key}`);
            if (!item) return;
            item.classList.remove("is-next", "is-passed");
            const statusLabel = item.querySelector(".prayer-status-label");
            if (statusLabel) statusLabel.textContent = "";
            if (prayerDates[idx] <= now && p.key !== nextPrayer.key) {
                item.classList.add("is-passed");
            }
        });

        const activeCard = document.getElementById(`prayer-${nextPrayer.key}`);
        if (activeCard) {
            activeCard.classList.add("is-next");
            activeCard.classList.remove("is-passed");
            const statusLabel = activeCard.querySelector(".prayer-status-label");
            if (statusLabel) statusLabel.textContent = window.ZadI18n?.t("الصلاة القادمة") || "الصلاة القادمة";
        }

        // تحديث العداد والوقت الدقيق وشريط التقدم
        const diffMs = nextPrayerDate - now;
        const totalSecs = Math.max(0, Math.floor(diffMs / 1000));
        const hours = Math.floor(totalSecs / 3600);
        const mins = Math.floor((totalSecs % 3600) / 60);
        const secs = totalSecs % 60;

        const nameEl = document.getElementById("next-prayer-name");
        const timerEl = document.getElementById("next-prayer-timer");
        const exactTimeEl = document.getElementById("next-prayer-exact-time");
        const progressEl = document.getElementById("prayer-hero-progress-bar");

        if (nameEl) nameEl.textContent = nextPrayer.name;
        if (timerEl) {
            timerEl.textContent = nextPrayerDate ? `${String(hours).padStart(2, "0")}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}` : "--:--";
        }
        const nextClock = nextIndex === -1 && window.zadTomorrowPrayer?.Fajr
            ? window.zadTomorrowPrayer.Fajr.split('T').pop().slice(0, 5) : nextPrayer.time;
        renderPrayerClock(exactTimeEl, nextClock);
        if (progressEl && nextPrayerDate && prevPrayerDate) {
            const spanMs = nextPrayerDate.getTime() - prevPrayerDate.getTime();
            const pct = spanMs > 0 ? Math.max(0, Math.min(100, ((now.getTime() - prevPrayerDate.getTime()) / spanMs) * 100)) : 0;
            progressEl.style.width = `${pct.toFixed(1)}%`;
        }
    };

    updateCountdown();
    window._hasPrayerCountdownStarted = true;
    prayerTimerInterval = setInterval(updateCountdown, 1000);

    window._zadRefreshPrayerCountdown = updateCountdown;
    if (!window._zadPrayerClockListeners) {
        window._zadPrayerClockListeners = true;
        const refresh = () => { if (!document.hidden) window._zadRefreshPrayerCountdown?.(); };
        document.addEventListener('visibilitychange', refresh);
        window.addEventListener('focus', refresh);
    }
}

/* ==========================================================================
   12. صانع بطاقات الأدعية المصورة (Dua Card Image Generator)
   ========================================================================== */
let currentDuaTheme = "royal-navy";

function initDuaCardGenerator() {
    const modal = document.getElementById("dua-card-modal");
    const openBtns = [
        document.getElementById("btn-open-dua-card"),
        document.getElementById("btn-open-dua-card-hero")
    ];
    const closeBtn = document.getElementById("btn-close-dua-card-modal");
    const selectTemplate = document.getElementById("dua-template-select");
    const customGroup = document.getElementById("custom-dua-group");
    const customInput = document.getElementById("custom-dua-input");
    const themePills = document.querySelectorAll(".theme-pill");
    const downloadBtn = document.getElementById("btn-download-dua-image");
    const shareBtn = document.getElementById("btn-share-dua-image");

    const recipientInput = document.getElementById("dua-card-recipient-input");
    const recipientPills = document.querySelectorAll(".recipient-pill");

    openBtns.forEach(btn => {
        if (btn) {
            btn.addEventListener("click", () => {
                if (modal) modal.classList.add("open");
                drawDuaCard();
            });
        }
    });

    if (closeBtn && modal) {
        closeBtn.addEventListener("click", () => modal.classList.remove("open"));
    }

    if (modal) {
        modal.addEventListener("click", (e) => {
            if (e.target === modal) modal.classList.remove("open");
        });
    }

    if (recipientInput) {
        recipientInput.addEventListener("input", () => {
            recipientPills.forEach(p => {
                if (p.dataset.name === recipientInput.value.trim()) {
                    p.classList.add("active");
                } else {
                    p.classList.remove("active");
                }
            });
            drawDuaCard();
        });
    }

    recipientPills.forEach(pill => {
        pill.addEventListener("click", () => {
            recipientPills.forEach(p => p.classList.remove("active"));
            pill.classList.add("active");
            if (recipientInput) {
                recipientInput.value = pill.dataset.name;
                drawDuaCard();
            }
        });
    });

    if (selectTemplate) {
        selectTemplate.addEventListener("change", (e) => {
            if (e.target.value === "custom") {
                if (customGroup) customGroup.style.display = "block";
            } else {
                if (customGroup) customGroup.style.display = "none";
            }
            drawDuaCard();
        });
    }

    if (customInput) {
        customInput.addEventListener("input", () => {
            drawDuaCard();
        });
    }

    themePills.forEach(pill => {
        pill.addEventListener("click", () => {
            themePills.forEach(p => p.classList.remove("active"));
            pill.classList.add("active");
            currentDuaTheme = pill.dataset.theme || "royal-navy";
            drawDuaCard();
        });
    });

    if (downloadBtn) {
        downloadBtn.addEventListener("click", downloadDuaCardImage);
    }

    if (shareBtn) {
        shareBtn.addEventListener("click", shareDuaCardImage);
    }
}

function getSelectedDuaText() {
    const select = document.getElementById("dua-template-select");
    const custom = document.getElementById("custom-dua-input");
    if (select && select.value === "custom" && custom && custom.value.trim()) {
        return custom.value.trim();
    }
    if (select && select.value && select.value !== "custom") {
        return select.value;
    }
    return "اللهم اغفر له وارحمه، وعافه واعف عنه، وأكرم نزله، ووسع مدخله، واغسله بالماء والثلج والبرد، ونقه من الذنوب والخطايا كما ينقى الثوب الأبيض من الدنس.";
}

function drawDuaCard() {
    const canvas = document.getElementById("dua-card-canvas");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const width = 1080;
    const height = 1350;
    canvas.width = width;
    canvas.height = height;

    const duaText = getSelectedDuaText();
    const recipientInput = document.getElementById("dua-card-recipient-input");
    const rawRecipient = (recipientInput && recipientInput.value.trim()) || ((typeof DECEASED_INFO !== "undefined" && DECEASED_INFO.name) ? DECEASED_INFO.name : "عبدالمعبود أمين سعيد");

    // 1. رسم الخلفية
    if (currentDuaTheme === "emerald") {
        const bg = ctx.createRadialGradient(width / 2, height * 0.4, 100, width / 2, height / 2, 850);
        bg.addColorStop(0, "#0a4736");
        bg.addColorStop(0.7, "#04241b");
        bg.addColorStop(1, "#02130e");
        ctx.fillStyle = bg;
    } else if (currentDuaTheme === "parchment") {
        const bg = ctx.createLinearGradient(0, 0, width, height);
        bg.addColorStop(0, "#fbf8ee");
        bg.addColorStop(0.5, "#f3ecd7");
        bg.addColorStop(1, "#e6dac0");
        ctx.fillStyle = bg;
    } else {
        // Royal Navy
        const bg = ctx.createRadialGradient(width / 2, height * 0.35, 120, width / 2, height / 2, 880);
        bg.addColorStop(0, "#12233f");
        bg.addColorStop(0.7, "#071224");
        bg.addColorStop(1, "#030812");
        ctx.fillStyle = bg;
    }
    ctx.fillRect(0, 0, width, height);

    // 2. تدرج الذهب للإطارات والزخارف
    const goldGrad = ctx.createLinearGradient(100, 100, width - 100, height - 100);
    goldGrad.addColorStop(0, "#fce38a");
    goldGrad.addColorStop(0.4, "#d4af37");
    goldGrad.addColorStop(0.8, "#aa820a");
    goldGrad.addColorStop(1, "#f3d179");

    // 3. الإطار الإسلامي الخارجي المزدوج
    ctx.save();
    ctx.strokeStyle = goldGrad;
    ctx.lineWidth = 6;
    ctx.strokeRect(50, 50, width - 100, height - 100);

    ctx.lineWidth = 2;
    ctx.strokeRect(70, 70, width - 140, height - 140);

    // زوايا مزخرفة
    const cornerSize = 45;
    const corners = [
        [50, 50, 1, 1],
        [width - 50, 50, -1, 1],
        [50, height - 50, 1, -1],
        [width - 50, height - 50, -1, -1]
    ];
    ctx.lineWidth = 4;
    corners.forEach(([cx, cy, dx, dy]) => {
        ctx.beginPath();
        ctx.moveTo(cx + dx * cornerSize, cy);
        ctx.lineTo(cx, cy);
        ctx.lineTo(cx, cy + dy * cornerSize);
        ctx.stroke();

        ctx.fillStyle = goldGrad;
        ctx.beginPath();
        ctx.arc(cx + dx * 28, cy + dy * 28, 5, 0, Math.PI * 2);
        ctx.fill();
    });
    ctx.restore();

    // 4. البسملة والترويسة العلوية
    ctx.save();
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    ctx.fillStyle = currentDuaTheme === "parchment" ? "#8a6d1a" : "#d4af37";
    ctx.font = "bold 34px 'Amiri', serif";
    ctx.fillText("بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ", width / 2, 140);

    // زخرفة علوية
    ctx.fillStyle = goldGrad;
    ctx.beginPath();
    ctx.arc(width / 2, 195, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = goldGrad;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(width / 2 - 140, 195);
    ctx.lineTo(width / 2 - 25, 195);
    ctx.moveTo(width / 2 + 25, 195);
    ctx.lineTo(width / 2 + 140, 195);
    ctx.stroke();

    // عبارة الصدقة الجارية
    ctx.fillStyle = currentDuaTheme === "parchment" ? "#6b5413" : "#e2d2a2";
    ctx.font = "26px 'Tajawal', sans-serif";
    if (rawRecipient.includes("المسلمين")) {
        ctx.fillText("صَدَقَةٌ جَارِيَةٌ وَدُعَاءٌ لِمَوْتَى المُسْلِمِينَ جَمِيعاً", width / 2, 245);
    } else {
        ctx.fillText("صَدَقَةٌ جَارِيَةٌ وَدُعَاءٌ لِرُوحِ المَغْفُورِ لَهُ بِإِذْنِ اللَّهِ", width / 2, 245);
    }

    // اسم الفقيد / المهدى له بالفخامة الذهبية
    ctx.fillStyle = currentDuaTheme === "parchment" ? "#2a1f05" : "#ffffff";
    let nameFontSize = 46;
    if (rawRecipient.length > 32) nameFontSize = 34;
    else if (rawRecipient.length > 22) nameFontSize = 38;

    ctx.font = `bold ${nameFontSize}px 'Amiri', serif`;
    ctx.shadowColor = currentDuaTheme === "parchment" ? "rgba(0,0,0,0.1)" : "rgba(212, 175, 55, 0.4)";
    ctx.shadowBlur = 12;
    ctx.fillText(`( ${rawRecipient} )`, width / 2, 305);
    ctx.shadowBlur = 0;

    ctx.fillStyle = currentDuaTheme === "parchment" ? "#855e09" : "#d4af37";
    ctx.font = "italic 24px 'Amiri', serif";
    if (rawRecipient.includes("المسلمين")) {
        ctx.fillText("تغمّدهم الله جميعاً بواسع رحمته ومغفرته وأسكنهم الفردوس الأعلى", width / 2, 360);
    } else {
        ctx.fillText("تغمّده الله بواسع رحمته ومغفرته وأسكنه الفردوس الأعلى", width / 2, 360);
    }
    ctx.restore();

    // خط فاصل علوي مزخرف
    ctx.strokeStyle = "rgba(212, 175, 55, 0.4)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(180, 410);
    ctx.lineTo(width - 180, 410);
    ctx.stroke();

    // 5. نص الدعاء في المنتصف
    ctx.save();
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    let fontSize = 48;
    if (duaText.length > 200) fontSize = 38;
    else if (duaText.length > 130) fontSize = 42;

    ctx.font = `bold ${fontSize}px 'Amiri', serif`;
    ctx.fillStyle = currentDuaTheme === "parchment" ? "#1a1303" : "#fbf0cd";
    ctx.shadowColor = currentDuaTheme === "parchment" ? "rgba(0,0,0,0.05)" : "rgba(0, 0, 0, 0.7)";
    ctx.shadowBlur = 10;

    const maxWidth = width - 260;
    const lineHeight = fontSize * 1.85;
    const lines = wrapArabicText(ctx, `« ${duaText} »`, maxWidth);
    
    const blockHeight = lines.length * lineHeight;
    const startY = 440 + (580 - blockHeight) / 2 + lineHeight / 2;

    lines.forEach((line, index) => {
        ctx.fillText(line, width / 2, startY + index * lineHeight);
    });
    ctx.restore();

    // 6. الفاصل السفلي والشعار
    ctx.strokeStyle = "rgba(212, 175, 55, 0.4)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(180, 1070);
    ctx.lineTo(width - 180, 1070);
    ctx.stroke();

    // 7. تذييل البطاقة
    ctx.save();
    ctx.textAlign = "center";
    ctx.fillStyle = currentDuaTheme === "parchment" ? "#6b5413" : "#d4af37";
    ctx.font = "bold 26px 'Amiri', serif";
    ctx.fillText("اللَّهُمَّ تَقَبَّلْ هَذَا الدُّعَاءَ وَاجْعَلْهُ نُوراً يَسْعَى بَيْنَ يَدَيْهِ فِي قَبْرِهِ", width / 2, 1130);

    ctx.fillStyle = currentDuaTheme === "parchment" ? "#88703a" : "#94a3b8";
    ctx.font = "22px 'Tajawal', sans-serif";
    ctx.fillText("موقع صدقة جارية • شاركنا بالدعاء وختمة القرآن", width / 2, 1180);

    // وسم ختامي
    ctx.fillStyle = currentDuaTheme === "parchment" ? "#aa820a" : "#fce38a";
    ctx.font = "bold 22px 'Tajawal', sans-serif";
    ctx.fillText("🌿 انشرها ولك الأجر بإذن الله 🌿", width / 2, 1225);
    ctx.restore();
}

function wrapArabicText(ctx, text, maxWidth) {
    const words = text.split(" ");
    const lines = [];
    let currentLine = words[0];

    for (let i = 1; i < words.length; i++) {
        const word = words[i];
        const width = ctx.measureText(currentLine + " " + word).width;
        if (width < maxWidth) {
            currentLine += " " + word;
        } else {
            lines.push(currentLine);
            currentLine = word;
        }
    }
    lines.push(currentLine);
    return lines;
}

function downloadDuaCardImage() {
    const canvas = document.getElementById("dua-card-canvas");
    if (!canvas) return;

    const link = document.createElement("a");
    link.download = `dua-sadqah-jaddi-${Date.now()}.png`;
    link.href = canvas.toDataURL("image/png");
    link.click();
    showToast("تم تحميل بطاقة الدعاء بنجاح! شاركها في حالات واتساب ولك الأجر 🌿🖼️");
}

function shareDuaCardImage() {
    const canvas = document.getElementById("dua-card-canvas");
    if (!canvas) return;

    const recipientInput = document.getElementById("dua-card-recipient-input");
    const recipientName = (recipientInput && recipientInput.value.trim()) || "فقيدنا الغالي";

    if (navigator.share && navigator.canShare) {
        canvas.toBlob((blob) => {
            if (!blob) return;
            const file = new File([blob], "dua-card.png", { type: "image/png" });
            if (navigator.canShare({ files: [file] })) {
                navigator.share({
                    files: [file],
                    title: `صدقة جارية ودعاء لروح: ${recipientName}`,
                    text: `دعاء لروح (${recipientName}) • شاركنا بالدعاء وختمة القرآن: ${window.ZAD_APP_SHARE_URL}`
                }).catch(() => {});
                return;
            }
            fallbackWhatsAppShare();
        }, "image/png");
    } else {
        fallbackWhatsAppShare();
    }
}

function fallbackWhatsAppShare() {
    const dua = getSelectedDuaText();
    const recipientInput = document.getElementById("dua-card-recipient-input");
    const recipientName = (recipientInput && recipientInput.value.trim()) || "فقيدنا الغالي";
    const text = encodeURIComponent(`🌿 صدقة جارية ودعاء لروح (${recipientName}):\n\n"${dua}"\n\nشاركنا الأجر والدعاء وختمات القرآن والتسبيح عبر الرابط:\n${window.ZAD_APP_SHARE_URL}`);
    window.open(`https://api.whatsapp.com/send?text=${text}`, "_blank");
}

/* ==========================================================================
   13. دليل وآداب زيارة القبور (Cemetery Guide)
   ========================================================================== */
function initCemeteryGuide() {
    const copyBtn = document.getElementById("btn-copy-cemetery-dua");
    if (!copyBtn) return;

    copyBtn.addEventListener("click", () => {
        const text = "السَّلامُ عَلَيْكُمْ دَارَ قَوْمٍ مُؤْمِنِينَ، وَإِنَّا إِنْ شَاءَ اللَّهُ بِكُمْ لاحِقُونَ، نَسْأَلُ اللَّهَ لَنَا وَلَكُمُ الْعَافِيَةَ، يَرْحَمُ اللَّهُ الْمُسْتَقْدِمِينَ مِنَّا وَالْمُسْتَأْخِرِينَ";
        navigator.clipboard.writeText(text).then(() => {
            showToast("تم نسخ دعاء دخول المقابر بنجاح 📋🌿");
        }).catch(() => {
            showToast("تعذر النسخ تلقائياً");
        });
    });
}


/* ==========================================================================
   أدوات مساعدة: الصوت التخليقي والإشعارات (Web Audio Synth & Toast)
   ========================================================================== */
let audioCtx = null;

function getAudioContext() {
    if (!audioCtx) {
        audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (audioCtx.state === "suspended") {
        audioCtx.resume();
    }
    return audioCtx;
}

// صوت خرزة السبحة اللطيف
function playBeadSound(frequency = 500) {
    try {
        if (localStorage.getItem('zad_tasbih_sound_enabled') === 'false') return;
        const ctx = getAudioContext();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.type = "sine";
        osc.frequency.setValueAtTime(frequency, ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(150, ctx.currentTime + 0.08);

        gain.gain.setValueAtTime(0.2, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.08);

        osc.connect(gain);
        gain.connect(ctx.destination);

        osc.start();
        osc.stop(ctx.currentTime + 0.09);
    } catch (e) {
        // تجاهل في حالة حظر الصوت
    }
}

// نغمة اكتمال الورد
function playCompletionChime() {
    try {
        if (localStorage.getItem('zad_tasbih_sound_enabled') === 'false') return;
        const ctx = getAudioContext();
        const notes = [523.25, 659.25, 783.99, 1046.50]; // نغمات مريحة C5, E5, G5, C6
        notes.forEach((freq, idx) => {
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            const startTime = ctx.currentTime + idx * 0.1;

            osc.type = "sine";
            osc.frequency.setValueAtTime(freq, startTime);

            gain.gain.setValueAtTime(0.25, startTime);
            gain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.4);

            osc.connect(gain);
            gain.connect(ctx.destination);

            osc.start(startTime);
            osc.stop(startTime + 0.45);
        });
    } catch (e) {
        // تجاهل
    }
}

// إشعار التوست المنبثق
function showToast(message) {
    let container = document.querySelector(".toast-container");
    if (!container) {
        container = document.createElement("div");
        container.className = "toast-container";
        document.body.appendChild(container);
    }

    // Keep at most one active toast so rapid actions never stack clutter on screen
    container.querySelectorAll(".toast").forEach(existing => existing.remove());

    const toast = document.createElement("div");
    toast.className = "toast";
    toast.innerHTML = `<i class="fa-solid fa-moon text-gold"></i> <span>${message}</span>`;
    container.appendChild(toast);

    setTimeout(() => {
        if (!toast.isConnected) return;
        toast.style.opacity = "0";
        toast.style.transition = "opacity 0.32s ease";
        setTimeout(() => toast.remove(), 340);
    }, 2800);
}

// حماية من حقن النصوص (XSS)
function escapeHTML(str) {
    if (!str) return "";
    return str
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}

// تمرير شبكة أجزاء الختمة أفقياً في شاشات الجوال
window.scrollKhatmaGrid = function(direction) {
    const grid = document.getElementById("khatma-grid-container");
    if (!grid) return;
    const scrollAmount = 270;
    const rtl = (getComputedStyle(grid).direction || document.documentElement.dir) === "rtl";
    const delta = (direction === "left" ? -scrollAmount : scrollAmount) * (rtl ? 1 : -1);
    grid.scrollBy({ left: delta, behavior: "smooth" });
};

// تمرير بطاقات الأذكار أفقياً في شاشات الجوال
window.scrollAzkarContainer = function(direction) {
    const container = document.getElementById("azkar-cards-container");
    if (!container) return;
    const card = container.querySelector(".azkar-card");
    const scrollAmount = card ? (card.offsetWidth + 20) : 320;
    const rtl = (getComputedStyle(container).direction || document.documentElement.dir) === "rtl";
    const delta = (direction === "left" ? -scrollAmount : scrollAmount) * (rtl ? 1 : -1);
    container.scrollBy({ left: delta, behavior: "smooth" });
};

/* ==========================================================================
   13. شريط وحالة الاتصال بالإنترنت (Offline Mode & PWA Status)
   ========================================================================== */
function initOfflineIndicator() {
    const banner = document.getElementById("offline-status-banner");
    const updateStatus = () => {
        if (!navigator.onLine) {
            if (banner) banner.style.display = "flex";
            showToast("أنت الآن في وضع عدم الاتصال • جميع الميزات الأساسية والقرآن تعمل بدون إنترنت 📴");
        } else {
            if (banner) banner.style.display = "none";
        }
    };

    window.addEventListener("online", () => {
        if (banner) banner.style.display = "none";
        showToast("عادت شبكة الإنترنت! تم تحديث الاتصال بنجاح 🌐✨");
    });
    window.addEventListener("offline", updateStatus);

    if (!navigator.onLine && banner) {
        banner.style.display = "flex";
    }
}

/* ==========================================================================
   14. مواسم الصيام المستحب والعد التنازلي للإفطار (Fasting Tracker & Duas)
   ========================================================================== */
let fastingCountdownInterval = null;

function getFastingInfo() {
    const now = new Date();
    const dayOfWeek = now.getDay(); // 0: الأحد, 1: الاثنين, 2: الثلاثاء, 3: الأربعاء, 4: الخميس, 5: الجمعة, 6: السبت
    let hijriDay = null;
    let hijriMonth = null;

    try {
        const parts = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', {
            day: 'numeric',
            month: 'numeric'
        }).formatToParts(now);

        parts.forEach(p => {
            if (p.type === 'day') hijriDay = parseInt(p.value, 10);
            if (p.type === 'month') hijriMonth = parseInt(p.value, 10);
        });
    } catch (e) {}

    const timings = window.zadPrayerVerified ? prayerTimings : null;
    if (!timings) return { isFasting: false };

    const maghribStr = timings.Maghrib ? timings.Maghrib.split(" ")[0] : "18:00";
    const fajrStr = timings.Fajr ? timings.Fajr.split(" ")[0] : "04:30";

    const [mH, mM] = maghribStr.split(":").map(Number);
    const [fH, fM] = fajrStr.split(":").map(Number);

    const maghribDate = new Date(now.getFullYear(), now.getMonth(), now.getDate(), mH, mM, 0);
    const fajrDate = new Date(now.getFullYear(), now.getMonth(), now.getDate(), fH, fM, 0);

    const isBeforeFajr = now < fajrDate;
    const isDuringFast = (now >= fajrDate && now < maghribDate);
    const isAfterMaghrib = (now >= maghribDate);

    // 1. شهر رمضان المبارك (كاملاً)
    if (hijriMonth === 9) {
        return {
            isFasting: true,
            isRamadan: true,
            isBeforeFajr,
            isDuringFast,
            isAfterMaghrib,
            fajrDate,
            maghribDate,
            tag: "شهر رمضان المبارك 🌙",
            title: isDuringFast ? "صيام فريضة شهر رمضان" : "ليالي شهر رمضان المبارك",
            desc: "أيام النفحات والبركات والقرآن، نسأل الله أن يرحم فقيدنا ويجعل صيامه وقيامه نوراً في قبره."
        };
    }

    // 2. فحص هل اليوم هو أحد أيام الصيام الشرعية فقط:
    let isTodayFastingDay = false;
    let tag = "";
    let title = "";
    let desc = "";

    // الأيام البيض (13، 14، 15 من أي شهر هجري)
    if (hijriDay === 13 || hijriDay === 14 || hijriDay === 15) {
        isTodayFastingDay = true;
        tag = "صيام الأيام البيض المباركة 🌕";
        title = `اليوم ${hijriDay} من الشهر الهجري (الأيام البيض)`;
        desc = "صيام ثلاثة أيام من كل شهر تعدل صيام الدهر كله كما أخبر النبي ﷺ.";
    } 
    // يوم عرفة (9 ذو الحجة)
    else if (hijriMonth === 12 && hijriDay === 9) {
        isTodayFastingDay = true;
        tag = "يوم عرفة المبارك 🕋";
        title = "صيام يوم عرفة";
        desc = "يكفر السنة الماضية والباقية، وأعظم أيام الدعاء والرجاء.";
    } 
    // عاشوراء وتاسوعاء (9 و 10 محرم)
    else if (hijriMonth === 1 && (hijriDay === 9 || hijriDay === 10)) {
        isTodayFastingDay = true;
        tag = "عاشوراء المبارك 🌊";
        title = `صيام يوم ${hijriDay === 10 ? 'عاشوراء' : 'تاسوعاء'}`;
        desc = "صيام يوم عاشوراء يكفر ذنوب سنة ماضية، نسأل الله القبول لفقيدنا ولكم.";
    } 
    // سنة يوم الاثنين
    else if (dayOfWeek === 1) {
        isTodayFastingDay = true;
        tag = "سنة صيام يوم الاثنين 🌿";
        title = "صيام يوم الاثنين المبارك";
        desc = "قال ﷺ: 'تُعرض الأعمال يوم الاثنين والخميس، فأحب أن يُعرض عملي وأنا صائم'.";
    } 
    // سنة يوم الخميس
    else if (dayOfWeek === 4) {
        isTodayFastingDay = true;
        tag = "سنة صيام يوم الخميس 🌿";
        title = "صيام يوم الخميس المبارك";
        desc = "قال ﷺ: 'تُعرض الأعمال يوم الاثنين والخميس، فأحب أن يُعرض عملي وأنا صائم'.";
    }

    // إذا لم يكن اليوم يوم صيام شرعي، لا يُعرض السكشن نهائياً
    if (!isTodayFastingDay) {
        return { isFasting: false };
    }

    // إذا انتهى نهار يوم الصيام بحلول أذان المغرب، ينتهي وقت الصيام ولا يظهر بالليل
    if (isAfterMaghrib) {
        return { isFasting: false };
    }

    // نحن الآن في وقت يوم الصيام (إما سحراً قبل الفجر أو نهاراً أثناء الصيام حتى المغرب)
    return {
        isFasting: true,
        isRamadan: false,
        isBeforeFajr,
        isDuringFast,
        isAfterMaghrib,
        fajrDate,
        maghribDate,
        tag,
        title,
        desc
    };
}

function initFastingTracker() {
    const banner = document.getElementById("fasting-tracker-banner");
    const tagEl = document.getElementById("fasting-season-tag");
    const titleEl = document.getElementById("fasting-banner-title");
    const descEl = document.getElementById("fasting-banner-desc");
    const showDuaBtn = document.getElementById("btn-show-fasting-dua");
    const fastingModal = document.getElementById("fasting-dua-modal");
    const closeFastingModalBtn = document.getElementById("btn-close-fasting-modal");
    const duasListEl = document.getElementById("fasting-duas-list");

    if (!banner) return;

    const info = getFastingInfo();

    if (info.isFasting) {
        banner.style.display = "flex";
        if (tagEl) tagEl.textContent = info.tag;
        if (titleEl) titleEl.textContent = info.title;
        if (descEl) descEl.textContent = info.desc;

        startFastingCountdown();
    } else {
        banner.style.display = "none";
        if (fastingCountdownInterval) {
            clearInterval(fastingCountdownInterval);
            fastingCountdownInterval = null;
        }
    }

    // إعداد قائمة أدعية الصائم في النافذة المنبثقة
    if (duasListEl && typeof FASTING_DUAS !== "undefined" && duasListEl.children.length === 0) {
        duasListEl.innerHTML = "";
        FASTING_DUAS.forEach(d => {
            const card = document.createElement("div");
            card.className = "fasting-dua-card";
            card.innerHTML = `
                <div class="fasting-dua-title"><i class="fa-solid fa-moon text-gold"></i> ${escapeHTML(d.title)}</div>
                <div class="fasting-dua-text">"${escapeHTML(d.text)}"</div>
                <div class="fasting-dua-footer">
                    <span>${escapeHTML(d.source)}</span>
                    <button type="button" class="btn-copy-dua" onclick="copyTextToClipboard('${escapeHTML(d.text)}')">
                        <i class="fa-solid fa-copy"></i>
                        <span>نسخ</span>
                    </button>
                </div>
            `;
            duasListEl.appendChild(card);
        });
    }

    if (showDuaBtn && fastingModal) {
        showDuaBtn.onclick = () => fastingModal.classList.add("open");
    }
    if (closeFastingModalBtn && fastingModal) {
        closeFastingModalBtn.onclick = () => fastingModal.classList.remove("open");
    }
    if (fastingModal) {
        fastingModal.onclick = (e) => {
            if (e.target === fastingModal) fastingModal.classList.remove("open");
        };
    }
}

function startFastingCountdown() {
    if (fastingCountdownInterval) clearInterval(fastingCountdownInterval);

    const update = () => {
        const banner = document.getElementById("fasting-tracker-banner");
        const timerLabel = document.getElementById("fasting-timer-label");
        const timerVal = document.getElementById("fasting-timer-value");
        if (!banner || !timerVal) return;

        const info = getFastingInfo();
        if (!info.isFasting) {
            banner.style.display = "none";
            clearInterval(fastingCountdownInterval);
            fastingCountdownInterval = null;
            return;
        }

        const now = new Date();
        if (info.isDuringFast) {
            // وقت الصيام نهاراً -> العد التنازلي للمغرب (الإفطار)
            if (timerLabel) timerLabel.textContent = "المتبقي على أذان المغرب والإفطار 🌅:";
            const diff = info.maghribDate - now;
            timerVal.textContent = formatDuration(diff);
        } else if (info.isBeforeFajr) {
            // سحراً قبل الفجر -> العد التنازلي لأذان الفجر والإمساك
            if (timerLabel) timerLabel.textContent = "المتبقي على أذان الفجر والإمساك 🌙:";
            const diff = info.fajrDate - now;
            timerVal.textContent = formatDuration(diff);
        } else if (info.isRamadan && info.isAfterMaghrib) {
            // في ليالي رمضان -> العد التنازلي لفجر الغد
            if (timerLabel) timerLabel.textContent = "المتبقي على أذان الفجر والإمساك 🌙:";
            const nextFajr = new Date(info.fajrDate.getTime() + 24 * 60 * 60 * 1000);
            const diff = nextFajr - now;
            timerVal.textContent = formatDuration(diff);
        }
    };

    update();
    fastingCountdownInterval = setInterval(update, 1000);
}

function formatDuration(ms) {
    if (ms <= 0) return "00:00:00";
    const totalSec = Math.floor(ms / 1000);
    const h = Math.floor(totalSec / 3600);
    const m = Math.floor((totalSec % 3600) / 60);
    const s = totalSec % 60;
    return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

/* ==========================================================================
   16. بوصلة القبلة التفاعلية الذكية (Interactive Qibla Compass)
   ========================================================================== */
function initQiblaCompass() {
 const $=id=>document.getElementById(id),modal=$('qibla-modal'),open=$('btn-open-qibla');
 const section=modal?.closest?.('#qibla-section');
 if(!modal||(!open&&!section)||modal.dataset.initialized)return;modal.dataset.initialized='true';
 const visible=()=>section ? section.classList.contains('active-service-view') : modal.classList.contains('open');
 const text=$('compass-sensor-text'),dial=$('compass-dial'),pointer=$('compass-qibla-pointer');
 let bearing=null,filtered=null,active=false,epoch=0,timer=null,aligned=false,gpsBusy=false;
 let stableSamples=0;
 let compassLocation=null;
 const guidance=$('qibla-guidance'),quality=$('qibla-location-quality'),viewfinder=$('qibla-viewfinder');
 const label=value=>window.ZadI18n?.t(value)||value;
 const number=value=>new Intl.NumberFormat(window.ZadI18n?.language||'ar').format(Math.round(value));
 const normalize=n=>(n%360+360)%360;
 const valid=(lat,lng)=>typeof lat==='number'&&typeof lng==='number'&&Number.isFinite(lat)&&Number.isFinite(lng)&&Math.abs(lat)<=90&&Math.abs(lng)<=180;
 const sensorQuality=$('qibla-sensor-quality');
 const reset=()=>{filtered=null;aligned=false;stableSamples=0;dial.style.transform='rotate(0deg)';dial.style.borderColor='';dial.style.boxShadow='';modal.dataset.qiblaAligned='false';delete modal.dataset.qiblaTracking;if(viewfinder)viewfinder.style.removeProperty('--qibla-position');if(guidance)guidance.hidden=true;if(sensorQuality)sensorQuality.hidden=true;};
 function refresh(){
  let coords=null,city;try{city=localStorage.getItem('selected_prayer_city');if(city==='gps'){const p=JSON.parse(localStorage.getItem('gps_prayer_coords')||'null');if(p&&valid(p.lat,p.lng))coords={...p,name:'الموقع المحفوظ — حدّثه إذا انتقلت'};}else if(typeof QIBLA_CITIES_COORDS!=='undefined')coords=QIBLA_CITIES_COORDS[city];}catch{}
  if(compassLocation)coords=compassLocation;
  if(quality){
   quality.hidden=!coords;
   if(coords){
    const accuracy=coords.accuracy;
    quality.textContent=Number.isFinite(accuracy)&&accuracy>0
     ? label('دقة الموقع')+' · ±'+number(accuracy)+' '+label('متر')
     : label(compassLocation||city==='gps'?'دقة الموقع غير متاحة':'اتجاه تقريبي من مركز المدينة');
   }
  }
  reset();bearing=null;
  if(coords&&valid(coords.lat,coords.lng)){
   const rad=Math.PI/180,phi=coords.lat*rad,delta=(39.8262-coords.lng)*rad;
   const y=Math.sin(delta),x=Math.cos(phi)*Math.tan(21.4225*rad)-Math.sin(phi)*Math.cos(delta);
   if(Math.hypot(x,y)>1e-9)bearing=normalize(Math.atan2(y,x)/rad);
  }
  $('qibla-city-name').textContent=coords?.name||'لم يتم تحديد موقع موثوق';
  $('qibla-angle-value').textContent=bearing===null?'—':Math.round(bearing)+'° من الشمال';
  pointer.hidden=bearing===null;
  const displayAngle=$('qibla-dial-angle'),cardinal=$('qibla-cardinal-direction');
  if(displayAngle)displayAngle.textContent=bearing===null?'—':Math.round(bearing)+'°';
  if(cardinal){
   const directions=['شمال','شمال شرق','شرق','جنوب شرق','جنوب','جنوب غرب','غرب','شمال غرب'];
   cardinal.textContent=bearing===null?'':label(directions[Math.round(bearing/45)%8]);
  }
  if(bearing!==null)pointer.style.transform='rotate('+bearing+'deg)';
  text.textContent=bearing===null?'حدّد موقعك الحالي لحساب القبلة، خصوصًا إذا كنت داخل مكة.':'زاوية القبلة محسوبة للموقع الموضّح. فعّل البوصلة ثم ضع الهاتف مسطحًا وبالوضع الطولي، بعيدًا عن المعادن.';
 }
 function removeSensor(){epoch++;clearTimeout(timer);active=false;window.removeEventListener('deviceorientation',handle,true);window.removeEventListener('deviceorientationabsolute',handle,true);reset();}
 document.addEventListener('zad:location-updated',()=>{if(visible())refresh();});
 function invalid(message){reset();text.textContent=message;}
 function handle(e){
  if(!active||!visible()||bearing===null)return;
  if(!Number.isFinite(e.webkitCompassHeading)&&e.absolute!==true&&e.type!=='deviceorientationabsolute'){if(filtered===null)invalid('الحساس لم يوفّر اتجاه الشمال. الزاوية المعروضة للموقع فقط؛ استخدم بوصلة موثوقة لتوجيهها.');return;}
  const screenAngle=normalize(Number(window.screen?.orientation?.angle??window.orientation??0));
  if(screenAngle!==0){invalid('اجعل الشاشة في الوضع الطولي وضع الهاتف مسطحًا لقراءة الاتجاه.');return;}
  if(!Number.isFinite(e.beta)||!Number.isFinite(e.gamma)||Math.abs(e.beta)>25||Math.abs(e.gamma)>25){invalid('ضع الهاتف مسطحًا، والشاشة لأعلى؛ لا تعتمد على اتجاه السهم أثناء إمالته.');return;}
  let heading=null;
  if(Number.isFinite(e.webkitCompassHeading)){
   if(Number.isFinite(e.webkitCompassAccuracy)&&(e.webkitCompassAccuracy<0||e.webkitCompassAccuracy>20)){invalid('دقة البوصلة ضعيفة. ابتعد عن المعادن وحرّك الهاتف على شكل 8 ثم أعد وضعه مسطحًا.');return;}
   heading=normalize(e.webkitCompassHeading);
  }else if((e.absolute===true||e.type==='deviceorientationabsolute')&&Number.isFinite(e.alpha))heading=normalize(360-e.alpha);
  if(heading===null){invalid('الحساس لم يوفّر اتجاه الشمال. الزاوية المعروضة للموقع فقط؛ استخدم بوصلة موثوقة لتوجيهها.');return;}
  if(sensorQuality){
   const reading=Number.isFinite(e.webkitCompassAccuracy)?label('دقة البوصلة')+' ±'+number(e.webkitCompassAccuracy)+'°':label('الهاتف لا يعرض دقة البوصلة');
   if(sensorQuality.textContent!==reading)sensorQuality.textContent=reading;
   sensorQuality.hidden=false;
  }
  clearTimeout(timer);timer=setTimeout(()=>{if(active)invalid('توقفت قراءة الحساس. اضغط تفعيل الحساس لإعادة المحاولة.');},6000);
  filtered=filtered===null?heading:filtered+(normalize(heading-filtered+180)-180)*.35;
  dial.style.transform='rotate('+(-filtered)+'deg)';
  const difference=normalize(bearing-filtered+180)-180;
  const rawDifference=normalize(bearing-heading+180)-180;
  stableSamples=Math.abs(difference)<=6&&Math.abs(rawDifference)<=6 ? stableSamples+1 : 0;
  const near=stableSamples>=3;
  if(near&&!aligned&&navigator.vibrate)navigator.vibrate(40);aligned=near;
  modal.dataset.qiblaAligned=String(near);
  if(viewfinder){
   modal.dataset.qiblaTracking='true';
   const position=near?50:50+Math.max(-1,Math.min(1,difference/70))*34;
   viewfinder.style.setProperty('--qibla-position',position+'%');
  }
  if(guidance){
   guidance.hidden=false;
   const instruction=near?'اتجاه القبلة قريب':Math.abs(difference)<=6?'ثبّت الموبايل لحظة':difference>0?'لفّ يمينًا':'لفّ يسارًا';
   guidance.textContent=label(instruction)+(Math.abs(difference)>6?' · '+number(Math.abs(difference))+'°':'');
  }
  dial.style.borderColor=near?'#34d399':'';
  text.textContent=near?'أنت قريب من اتجاه القبلة حسب قراءة الحساس. أبقِ الهاتف مسطحًا وبعيدًا عن المعادن.':'وجّه أعلى الهاتف نحو علامة الكعبة. قراءة الحساس تقريبية وقد تتأثر بالمجالات المغناطيسية.';
 }
 async function setup(){
  removeSensor();const ticket=epoch;
  if(bearing===null)return;
  text.textContent='في انتظار قراءة اتجاه موثوقة من الحساس…';
  try{
   if(typeof DeviceOrientationEvent==='undefined'){text.textContent='حساس البوصلة غير متاح هنا. الزاوية المعروضة للموقع فقط.';return;}
   if(typeof DeviceOrientationEvent.requestPermission==='function'){
    const permission=await DeviceOrientationEvent.requestPermission(true);
    if(ticket!==epoch||!visible())return;
    if(permission!=='granted'){text.textContent='إذن حساس الاتجاه غير مسموح. اسمح به من إعدادات المتصفح ثم أعد المحاولة.';return;}
   }
   if(ticket!==epoch||!visible())return;
   active=true;window.addEventListener('deviceorientation',handle,true);window.addEventListener('deviceorientationabsolute',handle,true);
   if(viewfinder)text.textContent=label('خلّي الموبايل مستوي ولفّ لحد ما علامة الكعبة توصل لأعلى البوصلة.');
   timer=setTimeout(()=>{if(active)invalid('لم تصل قراءة موثوقة للبوصلة. فعّل الحساس أو استخدم زاوية الشمال المعروضة مع بوصلة أخرى.');},6000);
  }catch{text.textContent='تعذّر تفعيل حساس الاتجاه. افتح الصفحة في المتصفح أو راجع أذونات الحركة.';}
 }
 open?.addEventListener('click',()=>{refresh();modal.classList.add('open');setup();});
 const close=()=>{modal.classList.remove('open');removeSensor();};
 $('btn-close-qibla-modal')?.addEventListener('click',close);modal.addEventListener('click',e=>{if(e.target===modal)close();});
 $('btn-calibrate-compass')?.addEventListener('click',setup);
 if(section){
  const syncView=()=>{if(visible())refresh();else removeSensor();};
  document.addEventListener('zad:service-view-change',syncView);
  syncView();
 }
 document.addEventListener('visibilitychange',()=>{if(document.hidden)removeSensor();else if(visible())text.textContent='اضغط تفعيل الحساس لاستئناف قراءة الاتجاه.';});
 $('btn-qibla-gps')?.addEventListener('click',async()=>{
  if(gpsBusy)return;gpsBusy=true;const button=$('btn-qibla-gps');button.disabled=true;removeSensor();
  try{if(section){const coords=await window.ZadLocation?.current();if(!coords||!valid(coords.lat,coords.lng))throw Error('Location unavailable');compassLocation=coords;if(visible())refresh();return;}if(typeof window.requestGPSPosition!=='function')throw Error('Location unavailable');const coords=await window.requestGPSPosition(false);if(!coords||!valid(coords.lat,coords.lng))throw Error("Location not updated");refresh();}
  catch{text.textContent='تعذّر تحديد الموقع. اسمح بالموقع أو اختر مدينتك من الإعدادات.';}
  finally{gpsBusy=false;button.disabled=false;}
 });
}

// دالة مساعدة لنسخ النصوص للحافظة
window.copyTextToClipboard = function(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(() => {
            showToast("تم نسخ الدعاء بنجاح للحافظة 📋");
        });
    } else {
        const textarea = document.createElement("textarea");
        textarea.value = text;
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand("copy");
        textarea.remove();
        showToast("تم نسخ الدعاء بنجاح للحافظة 📋");
    }
};

/* ==========================================================================
   17. تحديد الموقع الجغرافي التلقائي لمواقيت الصلاة والقبلة (GPS Location)
   ========================================================================== */
function initGPSLocation() {
    const btnGps = document.getElementById('btn-gps-location');
    let busy = false;
    const selectedCity = () => localStorage.getItem('selected_prayer_city');
    let lastCheck = 0;
    window.requestGPSPosition = async function(isSilent = false, forceRefresh = false) {
        if (busy) return;
        const cityBeforeRequest = selectedCity();
        const travel = cityBeforeRequest === 'gps' && localStorage.getItem('zad_travel_updates') === '1';
        const recover = () => {
            if (!isSilent || !travel || document.hidden || selectedCity() !== 'gps' ||
                localStorage.getItem('zad_travel_updates') !== '1' || !window.ZadLocation.saved()) return;
            if (!window.zadUsingSavedLocation || !window.zadPrayerVerified || forceRefresh) {
                window.zadUsingSavedLocation = true;
                return fetchPrayerTimes('gps');
            }
        };
        if (isSilent && (document.hidden || (cityBeforeRequest !== 'gps' && localStorage.getItem('user_manually_selected_city') === 'true'))) return;
        busy = true;
        lastCheck = Date.now();
        const original = btnGps?.innerHTML;
        if (btnGps && !isSilent) {
            btnGps.disabled = true;
            btnGps.classList.add('is-locating');
            btnGps.innerHTML = '<i class="fa-solid fa-location-crosshairs text-gold" aria-hidden="true"></i><span>جارٍ التحديد...</span>';
        }
        try {
            if (isSilent) {
                const granted = await window.ZadLocation.hasPermission();
                if (granted === false || (granted === null && cityBeforeRequest !== 'gps')) return recover();
            }
            const coords = await window.ZadLocation.current();
            if (selectedCity() !== cityBeforeRequest || (isSilent && document.hidden)) return;
            const previous = window.ZadLocation.saved();
            const wasSaved = window.zadUsingSavedLocation;
            window.zadUsingSavedLocation = false;
            if (cityBeforeRequest === 'gps' && previous) {
                const rad = Math.PI / 180;
                const north = (coords.lat - previous.lat) * 111320;
                const east = ((coords.lng - previous.lng + 540) % 360 - 180) * 111320 * Math.cos(coords.lat * rad);
                // Ignore GPS jitter, but allow a precise fix to replace a coarse one.
                const improved = previous.accuracy > 500 && coords.accuracy < previous.accuracy / 2;
                if (!improved && Math.hypot(north, east) < Math.max(isSilent ? 500 : 50, coords.accuracy || 0)) {
                    if (localStorage.getItem('gps_city_name_exact') !== '1') {
                        void window.ZadLocation?.resolveCityName?.(previous);
                    }
                    if (!isSilent || wasSaved || (travel && (forceRefresh || !window.zadPrayerVerified)) || window.zadPrayerLoadFailed) await fetchPrayerTimes('gps');
                    if (!isSilent) showToast('تم تأكيد موقعك الحالي.');
                    return previous;
                }
            }
            localStorage.setItem('gps_prayer_coords', JSON.stringify(coords));
            localStorage.setItem('selected_prayer_city', 'gps');
            localStorage.setItem('user_manually_selected_city', 'true');
            const instantCity = window.ZadLocation?.savedCityName?.() || '';
            void window.ZadLocation?.resolveCityName?.(coords);
            const select = document.getElementById('select-prayer-city');
            if (select) {
                let option = select.querySelector('option[value="gps"]');
                const gpsOptionLabel = instantCity ? `${instantCity} (GPS)` : 'موقعي المحفوظ (GPS)';
                if (!option) { option = new Option(gpsOptionLabel, 'gps'); select.add(option); }
                else option.textContent = gpsOptionLabel;
                option.style.display = 'block'; select.value = 'gps';
            }
            document.dispatchEvent(new Event('zad:location-updated'));
            if (!isSilent) showToast(instantCity ? `تم تحديد موقعك: ${instantCity}. يجري تحديث المواقيت...` : 'تم حفظ موقعك. يجري تحديث المواقيت حسب الاتصال المتاح.');
            await fetchPrayerTimes('gps');
            return coords;
        } catch (error) {
            if (!isSilent) showToast(window.ZadLocation.errorMessage(error));
            else return recover();
        }
        finally { busy = false; if (btnGps && !isSilent) { btnGps.disabled = false; btnGps.classList.remove('is-locating'); btnGps.innerHTML = original; } }
    };
    if (btnGps) btnGps.addEventListener('click', () => window.requestGPSPosition(false));
    const refresh = () => window.requestGPSPosition(true);
    window.addEventListener('storage', event => {
        if (event.key === 'gps_prayer_coords' && selectedCity() === 'gps') {
            document.dispatchEvent(new Event('zad:location-updated'));
            fetchPrayerTimes('gps');
        }
    });
    const resumeLocation = () => { if (!document.hidden) window.requestGPSPosition(true, true); };
    document.addEventListener('visibilitychange', resumeLocation);
    window.addEventListener('online', resumeLocation);
    window.addEventListener('pageshow', () => { if (Date.now()-lastCheck > 60000) refresh(); });
    setInterval(() => { if (Date.now()-lastCheck >= 60000) refresh(); }, 60000);
    refresh();
}

/* ==========================================================================
   18. جدول الورد والمهام الإيمانية اليومية (Daily Wird Tracker)
   ========================================================================== */
function initDailyWird() {
    const section = document.getElementById("daily-wird");
    if (!section || section.dataset.wirdReady) return;
    section.dataset.wirdReady = "true";

    const checkboxes = section.querySelectorAll(".wird-checkbox");
    const progressBadge = document.getElementById("wird-progress-badge");
    const progressFill = document.getElementById("wird-progress-fill");
    const resetBtn = document.getElementById("btn-reset-wird");
    const streakCountEl = document.getElementById("wird-streak-count");
    const weeklyTrackerEl = document.getElementById("wird-weekly-tracker");

    const dateKey = date => [date.getFullYear(), String(date.getMonth()+1).padStart(2,'0'), String(date.getDate()).padStart(2,'0')].join('-');
    let todayStr = dateKey(new Date());
    let todayKey = 'daily_wird_' + todayStr;
    const validTasks = new Set([...checkboxes].map(cb => cb.dataset.task));
    const selectionKey = 'daily_wird_selection';
    const selection = document.getElementById('wird-selection');
    let activeTasks = validTasks;
    const visibleCount = () => completedTasks.filter(id => activeTasks.has(id)).length;
    function loadSelection() {
        let saved;
        try { saved = JSON.parse(localStorage.getItem(selectionKey)); } catch {}
        const selected = new Set(Array.isArray(saved) ? saved.filter(id=>validTasks.has(id)) : []);
        activeTasks = selected.size ? selected : validTasks;
        selection?.querySelectorAll('input').forEach(input=>{
            input.checked = activeTasks.has(input.value);
            input.disabled = input.checked && activeTasks.size === 1;
        });
    }
    if (selection) {
        checkboxes.forEach(cb=>{
            const option = document.createElement('label');
            const input = document.createElement('input');
            input.type = 'checkbox';
            input.value = cb.dataset.task;
            option.append(input, cb.closest('.wird-task-item').querySelector('.wird-task-text').textContent.trim());
            selection.append(option);
            input.onchange = () => {
                const ids = [...selection.querySelectorAll('input:checked')].map(el=>el.value);
                try { if (ids.length) localStorage.setItem(selectionKey,JSON.stringify(ids)); }
                finally { loadSelection(); refreshDay(); updateUI(); }
            };
        });
    }
    loadSelection();
    let completedTasks = [];

    function loadTasks() {
        completedTasks = [];
        try {
            const stored = localStorage.getItem(todayKey);
            const parsed = stored === null ? [] : JSON.parse(stored);
            completedTasks = Array.isArray(parsed) ? [...new Set(parsed)].filter(id => validTasks.has(id)) : [];
            const importKey = 'daily_wird_home_import_' + todayStr;
            if (!localStorage.getItem(importKey)) {
                const old = JSON.parse(localStorage.getItem('zadTasks') || '{}');
                if (old.date === todayStr && old.tasks) {
                    const aliases = {morning:'morning_azkar', evening:'evening_azkar', quran:'quran'};
                    for (const [from,to] of Object.entries(aliases)) if (old.tasks[from] && !completedTasks.includes(to)) completedTasks.push(to);
                }
                localStorage.setItem(todayKey, JSON.stringify(completedTasks));
                localStorage.setItem(importKey, 'true');
            }
        } catch {}
    }
    function refreshDay() {
        todayStr = dateKey(new Date());
        todayKey = 'daily_wird_' + todayStr;
        loadTasks();
    }
    loadTasks();

    function updateStreakAndWeekly() {
        // تحديث سجل الأيام في localStorage
        let history = {};
        try {
            const h = localStorage.getItem("wird_streak_history");
            if (h) history = JSON.parse(h);
        } catch(e) {
            history = {};
        }

        const isTodayDone = visibleCount() >= Math.min(4, activeTasks.size);
        if (isTodayDone) {
            history[todayStr] = true;
        } else {
            delete history[todayStr];
        }

        try {
            localStorage.setItem("wird_streak_history", JSON.stringify(history));
        } catch(e) {}

        // 1. حساب الـ Streak المتتالي
        let streak = 0;
        let checkDate = new Date();
        
        // فحص اليوم الحالي أولاً
        const checkTodayStr = dateKey(checkDate);
        if (history[checkTodayStr]) {
            streak++;
            checkDate.setDate(checkDate.getDate() - 1);
        } else {
            // فحص إذا كان الأمس مكتمل
            checkDate.setDate(checkDate.getDate() - 1);
        }

        while (true) {
            const dateStr = dateKey(checkDate);
            if (history[dateStr]) {
                streak++;
                checkDate.setDate(checkDate.getDate() - 1);
            } else {
                break;
            }
        }

        if (streakCountEl) {
            streakCountEl.textContent = streak;
            const start = document.getElementById('wird-streak-start');
            const total = document.getElementById('wird-streak-total');
            if (total) total.hidden = !streak;
            if (start) {
                start.hidden = streak > 0;
                start.textContent = visibleCount() ? 'واصل وردك اليوم' : 'ابدأ وردك اليوم';
            }
        }

        // 2. رسم شريط الإنجاز الأسبوعي (السبت إلى الجمعة)
        if (weeklyTrackerEl) {
            weeklyTrackerEl.innerHTML = "";
            const daysNames = ["سبت", "أحد", "اثنين", "ثلاثاء", "أربعاء", "خميس", "جمعة"];
            const currDate = new Date();
            const currDayIndex = currDate.getDay(); // 0 = Sunday, 6 = Saturday
            // في التقويم الإسلامي/العربي: السبت = 0
            const arabicOffset = (currDayIndex + 1) % 7;

            // حساب تاريخ بداية الأسبوع (السبت)
            const weekStart = new Date(currDate);
            weekStart.setDate(currDate.getDate() - arabicOffset);

            for (let i = 0; i < 7; i++) {
                const dayDate = new Date(weekStart);
                dayDate.setDate(weekStart.getDate() + i);
                const dayStr = dateKey(dayDate);
                const isDayDone = !!history[dayStr];
                const isToday = dayStr === todayStr;

                const dayPill = document.createElement("div");
                dayPill.className = "weekly-day-pill";
                dayPill.innerHTML = `
                    <span class="weekly-day-label">${daysNames[i]}</span>
                    <div class="weekly-day-dot ${isDayDone ? 'done' : ''} ${isToday ? 'today' : ''}" title="${isDayDone ? 'تم إتمام الورد بفضل الله' : (isToday ? 'اليوم' : '')}">
                        ${isDayDone ? '<i class="fa-solid fa-check"></i>' : ''}
                    </div>
                `;
                weeklyTrackerEl.appendChild(dayPill);
            }
        }
    }

    function updateUI() {
        const total = activeTasks.size || 8;
        const count = visibleCount();
        const pct = Math.round((count / total) * 100);

        checkboxes.forEach(cb => {
            const taskId = cb.dataset.task;
            const item = cb.closest(".wird-task-item");
            const isDone = completedTasks.includes(taskId);
            cb.checked = isDone;
            if (item) {
                item.classList.toggle("is-completed", isDone);
                item.hidden = !activeTasks.has(taskId);
            }
        });

        if (progressBadge) {
            progressBadge.textContent = `${count} من ${total} مهام (${pct}%)`;
            const directoryProgress = document.getElementById("services-wird-progress");
            if (directoryProgress) directoryProgress.textContent = progressBadge.textContent;
            progressBadge.classList.toggle("all-done", count === total && total > 0);
        }

        if (progressFill) {
            progressFill.style.width = `${pct}%`;
            progressFill.classList.toggle("all-done", count === total && total > 0);
        }

        const ringFill = document.getElementById("wird-ring-fill");
        const ringPct = document.getElementById("wird-ring-pct");
        if (ringFill) {
            const c = 163.36;
            ringFill.style.strokeDashoffset = (c * (1 - pct / 100)).toFixed(2);
            ringFill.classList.toggle("all-done", count === total && total > 0);
        }
        if (ringPct) ringPct.textContent = `${pct}%`;

        updateStreakAndWeekly();
    }

    checkboxes.forEach(cb => {
        cb.addEventListener("change", () => {
            refreshDay();
            const taskId = cb.dataset.task;
            if (cb.checked) {
                if (!completedTasks.includes(taskId)) {
                    completedTasks.push(taskId);
                }
                const isAllDone = visibleCount() === activeTasks.size;
                playWirdAudio(isAllDone);
                if (isAllDone) {
                    showToast("ما شاء الله تبارك الله! أتممت جميع مهام وردك اليومي 🌟 تقبل الله طاعاتكم");
                }
            } else {
                completedTasks = completedTasks.filter(id => id !== taskId);
            }

            try {
                localStorage.setItem(todayKey, JSON.stringify(completedTasks));
            } catch(e) {}

            updateUI();
        });
    });

    if (resetBtn) {
        resetBtn.addEventListener("click", () => {
            refreshDay();
            if (visibleCount() === 0) {
                showToast("الجدول فارغ بالفعل لليوم 🌿");
                return;
            }
            if (confirm("هل تريد إعادة ضبط مهام الورد اليومي والبدء من جديد؟")) {
                completedTasks = completedTasks.filter(id=>!activeTasks.has(id));
                try {
                    localStorage.setItem(todayKey, JSON.stringify(completedTasks));
                } catch(e) {}
                updateUI();
                showToast("تمت إعادة ضبط جدول الورد لليوم 🌿");
            }
        });
    }

    const syncTasks = () => { loadSelection(); refreshDay(); updateUI(); };
    window.addEventListener('storage', event => {
        if (event.key === null || event.key?.startsWith('daily_wird_')) syncTasks();
    });
    window.addEventListener('pageshow', syncTasks);
    window.addEventListener('focus', syncTasks);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) syncTasks(); });
    setInterval(() => { if (dateKey(new Date()) !== todayStr) syncTasks(); }, 60000);

    function playWirdAudio(isFull) {
        try {
            if (localStorage.getItem('zad_tasbih_sound_enabled') === 'false') return;
            const AudioContext = window.AudioContext || window.webkitAudioContext;
            if (!AudioContext) return;
            const ctx = new AudioContext();

            if (isFull) {
                const freqs = [523.25, 659.25, 783.99, 1046.50];
                freqs.forEach((freq, idx) => {
                    const osc = ctx.createOscillator();
                    const gain = ctx.createGain();
                    osc.type = "sine";
                    osc.frequency.value = freq;
                    gain.gain.setValueAtTime(0.001, ctx.currentTime + idx * 0.12);
                    gain.gain.exponentialRampToValueAtTime(0.2, ctx.currentTime + idx * 0.12 + 0.04);
                    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + idx * 0.12 + 0.55);
                    osc.connect(gain);
                    gain.connect(ctx.destination);
                    osc.start(ctx.currentTime + idx * 0.12);
                    osc.stop(ctx.currentTime + idx * 0.12 + 0.65);
                });
            } else {
                const osc = ctx.createOscillator();
                const gain = ctx.createGain();
                osc.type = "sine";
                osc.frequency.setValueAtTime(659.25, ctx.currentTime);
                osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.09);
                gain.gain.setValueAtTime(0.001, ctx.currentTime);
                gain.gain.exponentialRampToValueAtTime(0.18, ctx.currentTime + 0.03);
                gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.42);
                osc.connect(gain);
                gain.connect(ctx.destination);
                osc.start();
                osc.stop(ctx.currentTime + 0.45);
            }
        } catch(e) {}
    }

    // التهيئة الأولى
    updateUI();
}

/* ==========================================================================
   19. بطاقة آية وحديث اليوم ومشاركة الستوري (Daily Wisdom & Story Share)
   ========================================================================== */
function initDailyWisdom() {
    const card = document.getElementById("daily-wisdom-card");
    if (!card || typeof DAILY_WISDOM_LIST === "undefined" || DAILY_WISDOM_LIST.length === 0) return;

    // حساب العنصر اليومي بناءً على يوم السنة ليتغير تلقائياً كل 24 ساعة
    const now = new Date();
    const start = new Date(now.getFullYear(), 0, 0);
    const diff = now - start;
    const oneDay = 1000 * 60 * 60 * 24;
    const dayOfYear = Math.floor(diff / oneDay);
    const wisdomIndex = dayOfYear % DAILY_WISDOM_LIST.length;
    const item = DAILY_WISDOM_LIST[wisdomIndex] || DAILY_WISDOM_LIST[0];

    const ayahSurahEl = document.getElementById("wisdom-ayah-surah");
    const ayahTextEl = document.getElementById("wisdom-ayah-text");
    const ayahTadabburEl = document.getElementById("wisdom-ayah-tadabbur");
    const hadithSourceEl = document.getElementById("wisdom-hadith-source");
    const hadithTextEl = document.getElementById("wisdom-hadith-text");
    const hadithLessonEl = document.getElementById("wisdom-hadith-lesson");
    const dateTagEl = document.getElementById("wisdom-date-tag");
    const shareStoryBtn = document.getElementById("btn-share-wisdom-story");

    if (ayahSurahEl) ayahSurahEl.textContent = item.ayahSurah;
    if (ayahTextEl) ayahTextEl.textContent = `"${item.ayah}"`;
    if (ayahTadabburEl) ayahTadabburEl.textContent = item.ayahTadabbur;

    if (hadithSourceEl) hadithSourceEl.textContent = item.hadithSource;
    if (hadithTextEl) hadithTextEl.textContent = item.hadith;
    if (hadithLessonEl) hadithLessonEl.textContent = item.hadithLesson;

    if (dateTagEl) {
        try {
            const arDate = new Intl.DateTimeFormat("ar-EG", { weekday: "long", day: "numeric", month: "long" }).format(now);
            dateTagEl.textContent = `قبس يوم ${arDate} ☀️`;
        } catch(e) {}
    }

    if (shareStoryBtn) {
        shareStoryBtn.addEventListener("click", () => {
            const storyText = 
`✨ *قَبَسُ اليَوْمِ الإِيمَانِيّ* 🌿
━━━━━━━━━━━━━━
📖 *آيَةٌ وَتَدَبُّر*:
"${item.ayah}"
📍 ${item.ayahSurah}
💡 *وقفة تدبرية*: ${item.ayahTadabbur}

━━━━━━━━━━━━━━
📜 *حَدِيثٌ نَبَوِيٌّ شَرِيف*:
${item.hadith}
📍 [${item.hadithSource}]
💡 *فائدة*: ${item.hadithLesson}

━━━━━━━━━━━━━━
🌸 *تطبيق زاد المسلم (صدقة جارية لوجه الله تعالى)*
📲 تابع أذكارك ووردك اليومي: ${window.ZAD_APP_SHARE_URL}`;

            if (navigator.share) {
                navigator.share({
                    title: "قبس اليوم الإيماني - زاد المسلم",
                    text: storyText
                }).then(() => {
                    showToast("تم فتح نافذة المشاركة بنجاح 🌟");
                }).catch(() => {
                    copyTextToClipboard(storyText);
                });
            } else {
                copyTextToClipboard(storyText);
            }
        });
    }
}

/* ==========================================================================
   20. صوت الأذان واختيار المؤذن وتنبيهات مواقيت الصلاة (Adhan Audio & Web Notifications)
   ========================================================================== */
let isAdhanAudioEnabled = true;

const MUAZZIN_LIST = [
    {
        id: "qatami",
        name: "الشيخ ناصر القطامي",
        title: "أذان عذب وهادئ ومؤثر (الافتراضي)",
        city: "المملكة العربية السعودية",
        file: "assets/audio/adhan/qatami.mp3",
        icon: "fa-volume-high"
    },
    {
        id: "abdulbasit",
        name: "الشيخ عبد الباسط عبد الصمد",
        title: "الأذان بتطريب خاشع ومجود",
        city: "جمهورية مصر العربية",
        file: "assets/audio/adhan/abdulbasit.mp3",
        icon: "fa-microphone"
    },
    {
        id: "refaat",
        name: "الشيخ محمد رفعت",
        title: "قيثارة السماء وعملاق الإذاعة",
        city: "جمهورية مصر العربية",
        file: "assets/audio/adhan/refaat.mp3",
        icon: "fa-radio"
    },
    {
        id: "makkah",
        name: "أذان الحرم المكي الشريف",
        title: "أذان بيت الله الحرام بمكة المكرمة",
        city: "مكة المكرمة",
        file: "assets/audio/adhan/makkah.mp3",
        icon: "fa-kaaba"
    },
    {
        id: "madinah",
        name: "أذان الحرم المدني الشريف",
        title: "أذان المسجد النبوي الشريف",
        city: "المدينة المنورة",
        file: "assets/audio/adhan/madinah.mp3",
        icon: "fa-mosque"
    },
    {
        id: "aqsa",
        name: "أذان المسجد الأقصى المبارك",
        title: "أذان القدس الشريف والمسجد الأقصى",
        city: "القدس الشريف",
        file: "assets/audio/adhan/aqsa.mp3",
        icon: "fa-place-of-worship"
    }
];

function getSelectedMuazzinId() {
    const saved = localStorage.getItem("zad_selected_muazzin");
    const valid = ["qatami", "abdulbasit", "refaat", "makkah", "madinah", "aqsa"];
    if (saved && valid.includes(saved)) {
        return saved;
    }
    // إذا لم تكن هناك قيمة محفوظة أو كانت غير صالحة، اعتمد الشيخ ناصر القطامي كافتراضي
    if (!saved) {
        localStorage.setItem("zad_selected_muazzin", "qatami");
    }
    return saved && valid.includes(saved) ? saved : "qatami";
}
if (typeof window !== "undefined") {
    window.getSelectedMuazzinId = getSelectedMuazzinId;
}

function getSelectedMuazzin() {
    const id = getSelectedMuazzinId();
    return MUAZZIN_LIST.find(m => m.id === id) || MUAZZIN_LIST[0];
}

function setSelectedMuazzin(id) {
    const found = MUAZZIN_LIST.find(m => m.id === id);
    if (!found) return;

    localStorage.setItem("zad_selected_muazzin", id);
    updateMuazzinButtonUI();

    // تحديث مصدر مشغل الأذان الرئيسي
    const audioEl = document.getElementById("audio-adhan");
    if (audioEl) {
        audioEl.src = found.file;
        audioEl.load();
    }

    // إشعار الـ Service Worker لتحديث إشعارات الخلفية
    if ("serviceWorker" in navigator && navigator.serviceWorker.controller) {
        navigator.serviceWorker.controller.postMessage({
            type: "SET_MUAZZIN",
            muazzin: id
        });
    }

    // إعادة جدولة إشعارات ومنبهات الأذان الأصلية في النظام بالصوت الجديد
    if (window.NativeAdhanService && typeof window.NativeAdhanService.schedulePrayers === "function" && prayerTimings) {
        window.NativeAdhanService.schedulePrayers(prayerTimings);
    }

    showToast(`تم اختيار صوت ${found.title} (${found.name}) مؤذناً معتمداً 🕌`);
}

function updateMuazzinButtonUI() {
    const label = document.getElementById("selected-muazzin-label");
    if (!label) return;
    const current = getSelectedMuazzin();
    label.textContent = `المؤذن: ${current.name}`;
}

function initAdhanNotifications() {
    const toggleBtn = document.getElementById("btn-toggle-adhan");
    const label = document.getElementById("adhan-status-label");

    // استعادة حالة الأذان المحفوظة
    const saved = localStorage.getItem("adhan_sound_enabled");
    if (saved !== null) {
        isAdhanAudioEnabled = saved === "1";
    }

    function updateAdhanButtonUI() {
        if (!toggleBtn) return;
        toggleBtn.classList.toggle("is-muted", !isAdhanAudioEnabled);
        if (label) {
            label.textContent = isAdhanAudioEnabled ? "الأذان: مفعّل" : "الأذان: صامت";
        }
        const icon = toggleBtn.querySelector("i");
        if (icon) {
            icon.className = isAdhanAudioEnabled ? "fa-solid fa-volume-high text-gold" : "fa-solid fa-volume-xmark";
        }
    }

    if (toggleBtn) {
        toggleBtn.addEventListener("click", () => {
            isAdhanAudioEnabled = !isAdhanAudioEnabled;
            localStorage.setItem("adhan_sound_enabled", isAdhanAudioEnabled ? "1" : "0");
            updateAdhanButtonUI();

            // طلب إذن الإشعارات والجدولة عند التفعيل / الإلغاء
            if (isAdhanAudioEnabled) {
                if (window.NativeAdhanService && typeof window.NativeAdhanService.requestPermissions === "function") {
                    window.NativeAdhanService.requestPermissions();
                    if (prayerTimings) {
                        window.NativeAdhanService.schedulePrayers(prayerTimings);
                    }
                } else if (("Notification" in window) && Notification.permission === "default") {
                    Notification.requestPermission();
                }
            } else {
                if (window.NativeAdhanService && window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.LocalNotifications) {
                    window.Capacitor.Plugins.LocalNotifications.getPending().then(p => {
                        if (p && p.notifications && p.notifications.length) {
                            window.Capacitor.Plugins.LocalNotifications.cancel({ notifications: p.notifications });
                        }
                    }).catch(() => {});
                }
            }

            showToast(isAdhanAudioEnabled ? "تم تفعيل صوت الأذان وتنبيهات الصلوات 🕌" : "تم كتم صوت الأذان 🔇");
        });
    }

    // زر تفعيل إشعار شريط الحالة الدائم (Sticky Notification)
    const stickyBtn = document.getElementById("btn-toggle-sticky-notification");
    const stickyLabel = document.getElementById("sticky-notif-label");

    let isStickyEnabled = localStorage.getItem("zad_sticky_prayer_notification") === "true";

    function updateStickyUI() {
        if (!stickyBtn) return;
        stickyBtn.classList.toggle("active", isStickyEnabled);
        if (stickyLabel) {
            stickyLabel.textContent = isStickyEnabled ? "شريط الحالة: مفعّل ✓" : "شريط الحالة: معطّل";
        }
    }
    updateStickyUI();

    if (stickyBtn) {
        stickyBtn.addEventListener("click", () => {
            isStickyEnabled = !isStickyEnabled;
            localStorage.setItem("zad_sticky_prayer_notification", isStickyEnabled ? "true" : "false");
            updateStickyUI();

            if (window.NativeAdhanService && typeof window.NativeAdhanService.toggleStickyNotification === "function") {
                window.NativeAdhanService.toggleStickyNotification(isStickyEnabled);
            }
            if (isStickyEnabled) {
                showToast("تم تفعيل إشعار الصلاة والذكر الدائم في شريط الحالة 🌿");
            } else {
                showToast("تم إيقاف إشعار شريط الحالة");
            }
        });
    }

    const btnTestPre = document.getElementById("btn-test-pre-prayer-sound");
    if (btnTestPre) {
        btnTestPre.addEventListener("click", () => {
            const pKey = (typeof currentNextPrayerKey !== "undefined" && currentNextPrayerKey) ? currentNextPrayerKey : "dhuhr";
            playPrePrayerAudio(pKey);
            showToast("جاري تشغيل صوت: اقتربت الصلاة 🔊");
        });
    }

    updateAdhanButtonUI();
    updateMuazzinButtonUI();
    initAdhanAudioUnlock();
}

window.showWidgetInfoModal = function() {
    let existing = document.getElementById("zad-widget-guide-modal");
    if (existing) existing.remove();

    const modalHtml = `
        <div class="modal-overlay active" id="zad-widget-guide-modal" onclick="if(event.target===this)this.remove();" style="z-index: 100000;">
            <div class="modal-card modal-box widget-guide-modal-box">
                <div class="modal-head">
                    <div class="modal-head-title">
                        <i class="fa-solid fa-mobile-screen text-gold"></i>
                        <span>ويدجت زاد المسلم لشاشة هاتفك 📱</span>
                    </div>
                    <button type="button" class="btn-close-modal" aria-label="إغلاق" onclick="document.getElementById('zad-widget-guide-modal').remove();">&times;</button>
                </div>
                <div class="modal-body-content">
                    <p class="widget-guide-lead">أضف مواقيت الصلاة أو راديو القرآن لشاشة هاتفك الرئيسية. ويدجت الراديو يشغّل آخر محطة استمعت إليها ويوقفها مباشرة.</p>
                    <ol class="widget-guide-steps">
                        <li>اخرج للشاشة الرئيسية لهاتفك واضغط مطولاً على أي مساحة فارغة.</li>
                        <li>في أندرويد اختر <strong>التطبيقات المصغرة (Widgets)</strong>، وفي الآيفون اختر <strong>تعديل ثم إضافة ويدجت</strong>.</li>
                        <li>ابحث عن <strong>زاد المسلم</strong> واختر ويدجت الصلاة أو الراديو. ويدجتا الآيفون تتطلبان iOS 17 أو أحدث ونسخة التطبيق المثبتة.</li>
                    </ol>
                    <div class="widget-guide-actions">
                        <button type="button" class="btn btn-gold" onclick="window.NativeAdhanService?.refreshWidgetFromGuide(this);">
                            تحديث الويدجت الآن 🔄
                        </button>
                        <button type="button" class="btn btn-outline" onclick="document.getElementById('zad-widget-guide-modal').remove();">
                            حسناً فهمت
                        </button>
                    </div>
                </div>
            </div>
        </div>
    `;
    document.body.insertAdjacentHTML("beforeend", modalHtml);
};

function initAdhanAudioUnlock() {
    const unlock = () => {
        try {
            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            if (AudioCtx) {
                const ctx = new AudioCtx();
                if (ctx.state === "suspended") {
                    ctx.resume();
                }
            }
        } catch(e) {}
        document.removeEventListener("touchstart", unlock);
        document.removeEventListener("click", unlock);
    };
    document.addEventListener("touchstart", unlock, { once: true, passive: true });
    document.addEventListener("click", unlock, { once: true, passive: true });
}

function triggerPrayerAdhanNotification(prayerName, prayerKey) {
    if (prayerKey === "sunrise") return;

    const isNative = typeof window !== "undefined" && window.Capacitor && typeof window.Capacitor.isNativePlatform === "function" && window.Capacitor.isNativePlatform();

    // 1. تشغيل صوت الأذان في المتصفح / PWA فقط (في تطبيق الموبايل الأصلي تتولى خدمة النظام AdhanNative تشغيل الصوت بدقة)
    if (isAdhanAudioEnabled && !isNative) {
        playAdhanAudio(prayerKey, null, prayerName);
    }

    // 2. إرسال إشعار المتصفح والنظام (في وضع الويب فقط لتجنب ازدواجية الإشعارات مع منبه الهاتف)
    if (!isNative && "Notification" in window && Notification.permission === "granted") {
        const translate = text => window.ZadI18n?.t(text) ?? text;
        const { title: notifTitle, body: notifBody } = prayerNotificationText(prayerName);
        const currentMuazzin = getSelectedMuazzinId();
        const playUrl = `./#prayer-times?playAdhan=1&prayer=${prayerKey}&muazzin=${currentMuazzin}&t=${Date.now()}`;
        
        const showImages = localStorage.getItem('zad_show_prayer_images') === '1';
        const prayerImg = showImages ? `assets/images/prayers/pre_${prayerKey}.jpg` : null;

        const notifOptions = {
            body: notifBody,
            lang: window.ZadI18n?.language ?? "ar",
            dir: window.ZadI18n?.language === "en" ? "ltr" : "rtl",
            icon: "assets/icon-192.png",
            badge: "assets/icon-192.png",
            ...(prayerImg ? { image: prayerImg } : {}),
            vibrate: [500, 200, 500, 200, 500, 200, 800, 400, 800, 400, 1200],
            tag: `prayer_${prayerKey}_${new Date().toISOString().slice(0, 10)}`,
            renotify: true,
            requireInteraction: true,
            data: { url: playUrl, prayer: prayerKey, muazzin: currentMuazzin },
            actions: [
                { action: "play_adhan", title: translate("🔊 سماع الأذان كاملاً") },
                { action: "open", title: translate("🕌 مواقيت الصلاة") }
            ]
        };

        if ("serviceWorker" in navigator) {
            navigator.serviceWorker.ready.then(reg => {
                reg.showNotification(notifTitle, notifOptions);
            }).catch(() => {
                try {
                    new Notification(notifTitle, notifOptions);
                } catch(e) {}
            });
        } else {
            try {
                new Notification(notifTitle, notifOptions);
            } catch(e) {}
        }
    }

    // 3. عرض Toast داخل التطبيق
    showToast(`🕌 حان الآن موعد ${prayerName}.. حيّ على الصلاة، حيّ على الفلاح`);
}

function playAdhanAudio(prayerKey, specificMuazzinId, prayerName) {
    const audioEl = document.getElementById("audio-adhan");
    if (!audioEl) return;


    const muazzin = specificMuazzinId ? (MUAZZIN_LIST.find(m => m.id === specificMuazzinId) || getSelectedMuazzin()) : getSelectedMuazzin();
    const sourceFile = muazzin.file;

    // تحديث مسار الصوت إذا اختلف
    if (!audioEl.src.endsWith(sourceFile)) {
        audioEl.src = sourceFile;
        audioEl.load();
    }

    audioEl.currentTime = 0;
    const playPromise = audioEl.play();
    if (playPromise !== undefined) {
        playPromise.then(() => {
            hideAdhanAutoplayBanner();
        }).catch(err => {
            console.warn("Autoplay audio blocked or pending user gesture on iOS:", err);
            // إظهار بنر تفاعلي مباشر لسماع الأذان فوراً عند النقر أو لمس الشاشة
            showAdhanAutoplayBanner(prayerName || "الصلاة", prayerKey, muazzin);
        });
    }
}

function playPrePrayerAudio(prayerKey) {
    let audioEl = document.getElementById("audio-pre-prayer");
    if (!audioEl) {
        audioEl = document.createElement("audio");
        audioEl.id = "audio-pre-prayer";
        document.body.appendChild(audioEl);
    }
    const key = (prayerKey || "prayer").toLowerCase();
    const sourceFile = `assets/audio/pre/pre_${key}.mp3`;
    audioEl.src = sourceFile;
    audioEl.volume = window.NativeAdhanService?.getPrePrayerVolume?.() ?? 1;
    audioEl.currentTime = 0;
    const playPromise = audioEl.play();
    if (playPromise !== undefined) {
        playPromise.catch(err => {
            console.warn("Pre-prayer voice playback notice:", err);
        });
    }
}

function showAdhanAutoplayBanner(prayerName, prayerKey, muazzin) {
    let banner = document.getElementById("adhan-autoplay-banner");
    if (!banner) {
        banner = document.createElement("div");
        banner.id = "adhan-autoplay-banner";
        banner.className = "adhan-autoplay-banner";
        document.body.appendChild(banner);
    }

    const showImages = localStorage.getItem('zad_show_prayer_images') !== '0';
    const prayerImg = (showImages && prayerKey && prayerKey !== "prayer") ? `assets/images/prayers/pre_${prayerKey}.jpg` : null;

    banner.innerHTML = `
        <div class="adhan-banner-inner">
            ${prayerImg ? `
            <div class="adhan-banner-media">
                <img src="${prayerImg}" alt="${prayerName}" class="adhan-banner-img" />
            </div>` : `
            <div class="adhan-banner-icon">
                <i class="fa-solid fa-mosque fa-bounce text-gold"></i>
            </div>`}
            <div class="adhan-banner-text">
                <strong class="adhan-banner-title">🕌 حَانَ الآنَ مَوْعِدُ ${prayerName}</strong>
                <span class="adhan-banner-sub">اضغط هنا لسماع الأذان المبارك بصوت ${muazzin.name || 'المؤذن'} 🔊</span>
            </div>
            <button type="button" class="btn btn-gold btn-sm adhan-banner-btn">
                <i class="fa-solid fa-volume-high"></i>
                <span>سماع الأذان</span>
            </button>
        </div>
    `;

    banner.classList.add("active");

    const triggerPlayNow = (e) => {
        if (e) e.stopPropagation();
        const audioEl = document.getElementById("audio-adhan");
        if (audioEl) {
            audioEl.play().then(() => {
                hideAdhanAutoplayBanner();
            }).catch(() => {});
        }
    };

    banner.onclick = triggerPlayNow;
}

function hideAdhanAutoplayBanner() {
    const banner = document.getElementById("adhan-autoplay-banner");
    if (banner) {
        banner.classList.remove("active");
        setTimeout(() => {
            if (banner.parentNode) banner.remove();
        }, 400);
    }
}

// دالة فحص وتفعيل الأذان التلقائي عند فتح الإشعار
function checkUrlForAdhanAutoPlay() {
    // في تطبيق الهاتف الأصلي (Capacitor) يتولى نظام أندرويد عبر AdhanNative تشغيل الأذان
    if (window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform()) {
        return;
    }

    const currentHash = window.location.hash || "";
    const currentSearch = window.location.search || "";
    const fullQuery = currentSearch + (currentHash.includes("?") ? ("?" + currentHash.split("?")[1]) : "");

    if (!fullQuery.includes("playAdhan=1")) return;

    // تنظيف عنوان الـ URL فوراً لمنع تكرار التشغيل عند التحديث أو استعادة الجلسة
    try {
        const cleanHash = currentHash.split("?")[0] || "#prayer-times";
        window.history.replaceState(null, "", window.location.pathname + cleanHash);
    } catch(e) {}

    const urlParams = new URLSearchParams(fullQuery.replace(/^\?/, ""));
    const prayerKey = urlParams.get("prayer") || "";
    const muazzinKey = urlParams.get("muazzin") || getSelectedMuazzinId();
    const notifTimestamp = parseInt(urlParams.get("t") || "0", 10);

    // صمام أمان صارم: إذا لم يكن هناك timestamp صالح أو مر أكثر من 30 ثانية على النقر، لا تشغل الأذان
    if (!notifTimestamp || Math.abs(Date.now() - notifTimestamp) > 30 * 1000) {
        return;
    }

    // صمام أمان إضافي: التحقق من عدم تشغيل هذا التنبيه مسبقاً في هذه الجلسة
    const sessionTokenKey = `adhan_played_token_${notifTimestamp}`;
    if (sessionStorage.getItem(sessionTokenKey)) {
        return;
    }
    sessionStorage.setItem(sessionTokenKey, "1");

    // لا تشغل في الويب إذا كان تطبيق أصلي (لأن نظام أندرويد/iOS يتولى صوت الأذان)
    if (window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform()) {
        return;
    }

    // تشغيل صوت الأذان
    setTimeout(() => {
        playAdhanAudio(prayerKey, muazzinKey, "الصلاة");
        showToast("🕌 الله أكبر، الله أكبر.. نداء الأذان المبارك");
    }, 300);
}

// الاستماع لتغيرات الهاش عند النقر على إشعار والتطبيق كان مفتوحاً مسبقاً
window.addEventListener("hashchange", () => {
    checkUrlForAdhanAutoPlay();
});

// تهيئة نافذة اختيار المؤذن وبطاقاتها التفاعلية
function initMuazzinSelector() {
    const openBtn = document.getElementById("btn-select-muazzin");
    const modal = document.getElementById("muazzin-selector-modal");
    const closeBtn = document.getElementById("btn-close-muazzin-modal");
    const container = document.getElementById("muazzin-cards-list");
    const previewAudio = document.getElementById("audio-adhan-preview");

    if (!openBtn || !modal || !container) return;

    let currentlyPlayingPreviewId = null;

    function stopPreview() {
        if (previewAudio) {
            previewAudio.pause();
            previewAudio.currentTime = 0;
        }
        currentlyPlayingPreviewId = null;
        updatePreviewButtonsUI();
    }

    function updatePreviewButtonsUI() {
        const playBtns = container.querySelectorAll(".btn-preview-muazzin");
        playBtns.forEach(btn => {
            const id = btn.getAttribute("data-muazzin-id");
            const icon = btn.querySelector("i");
            const text = btn.querySelector("span");
            if (id === currentlyPlayingPreviewId) {
                btn.classList.add("is-playing");
                if (icon) icon.className = "fa-solid fa-pause";
                if (text) text.textContent = "إيقاف";
            } else {
                btn.classList.remove("is-playing");
                if (icon) icon.className = "fa-solid fa-play";
                if (text) text.textContent = "استماع";
            }
        });
    }

    function renderMuazzinCards() {
        const selectedId = getSelectedMuazzinId();
        container.innerHTML = "";

        MUAZZIN_LIST.forEach(muazzin => {
            const isSelected = muazzin.id === selectedId;
            const card = document.createElement("div");
            card.className = `muazzin-card ${isSelected ? "is-selected" : ""}`;
            card.setAttribute("data-muazzin-id", muazzin.id);

            card.innerHTML = `
                <div class="muazzin-card-header">
                    <div class="muazzin-icon-circle">
                        <i class="fa-solid ${muazzin.icon || 'fa-mosque'} text-gold"></i>
                    </div>
                    <div class="muazzin-info">
                        <div class="muazzin-title-row">
                            <h4 class="muazzin-name">${muazzin.name}</h4>
                            ${isSelected ? '<span class="muazzin-badge-active"><i class="fa-solid fa-check"></i> المعتمد حالياً</span>' : ''}
                        </div>
                        <p class="muazzin-desc">${muazzin.title} • <span class="text-gold-light">${muazzin.city}</span></p>
                    </div>
                </div>
                <div class="muazzin-card-actions">
                    <button type="button" class="btn btn-outline btn-sm btn-preview-muazzin" data-muazzin-id="${muazzin.id}">
                        <i class="fa-solid fa-play"></i>
                        <span>استماع</span>
                    </button>
                    <button type="button" class="btn ${isSelected ? 'btn-primary is-current' : 'btn-gold'} btn-sm btn-choose-muazzin" data-muazzin-id="${muazzin.id}">
                        <i class="fa-solid ${isSelected ? 'fa-check' : 'fa-circle-check'}"></i>
                        <span>${isSelected ? 'المؤذن المختار' : 'اختيار وتفعيل'}</span>
                    </button>
                </div>
            `;

            // حدث الاستماع التجريبي (Preview)
            const previewBtn = card.querySelector(".btn-preview-muazzin");
            previewBtn.addEventListener("click", (e) => {
                e.stopPropagation();
                if (currentlyPlayingPreviewId === muazzin.id) {
                    stopPreview();
                } else {
                    if (previewAudio) {
                        previewAudio.src = muazzin.file;
                        previewAudio.currentTime = 0;
                        previewAudio.play().then(() => {
                            currentlyPlayingPreviewId = muazzin.id;
                            updatePreviewButtonsUI();
                        }).catch(err => {
                            console.warn("Preview playback failed:", err);
                        });
                    }
                }
            });

            // حدث الاختيار والاعتماد
            const chooseBtn = card.querySelector(".btn-choose-muazzin");
            chooseBtn.addEventListener("click", (e) => {
                e.stopPropagation();
                stopPreview();
                setSelectedMuazzin(muazzin.id);
                renderMuazzinCards();
                setTimeout(() => {
                    modal.classList.remove("active");
                }, 400);
            });

            container.appendChild(card);
        });

        updatePreviewButtonsUI();
    }

    if (previewAudio) {
        previewAudio.addEventListener("ended", () => {
            stopPreview();
        });
    }

    // فتح النافذة
    openBtn.addEventListener("click", () => {
        stopPreview();
        renderMuazzinCards();
        modal.classList.add("active");
    });

    // إغلاق النافذة
    if (closeBtn) {
        closeBtn.addEventListener("click", () => {
            stopPreview();
            modal.classList.remove("active");
        });
    }

    modal.addEventListener("click", (e) => {
        if (e.target === modal) {
            stopPreview();
            modal.classList.remove("active");
        }
    });

    updateMuazzinButtonUI();
}

/* ==========================================================================
   21. موسوعة الأدعية النبوية والقرآنية (Categorized Duas Collection)
   ========================================================================== */
let currentDuaCategory = "all";
let currentDuaView = "list";
let currentDuaFocusIndex = 0;
let currentRenderedDuas = [];
let currentDuaSearchQuery = "";

const DUA_CATEGORY_SHORT_LABELS = {
    karb_debt: "الكرب وقضاء الدين",
    shifa_health: "الشفاء والعافية",
    rizq_barakah: "الرزق والتيسير",
    family_children: "صلاح الأبناء والوالدين",
    jawame_quran: "جوامع دعاء القرآن"
};

function normalizeDuaSearchText(value) {
    return String(value || "")
        .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED]/g, "")
        .replace(/[أإآ]/g, "ا")
        .replace(/ة/g, "ه")
        .replace(/ى/g, "ي")
        .toLowerCase()
        .trim();
}

function getDuaKindInfo(dua) {
    const source = String(dua?.source || "");
    if (/سورة\s/.test(source)) {
        return { kind: "quran", label: "دعاء قرآني", icon: "fa-solid fa-book-quran" };
    }
    if (/الصالحين|مأثور/.test(source)) {
        return { kind: "mathur", label: "دعاء مأثور", icon: "fa-solid fa-feather-pointed" };
    }
    return { kind: "prophetic", label: "دعاء نبوي", icon: "fa-solid fa-hands-praying" };
}

function formatDuaRepeatLabel(count) {
    const n = Number(count) || 1;
    if (n === 1) return "مرة واحدة";
    if (n === 2) return "مرتان";
    if (n <= 10) return `${n} مرات`;
    return `${n} مرة`;
}

function getFavoriteDuaIds() {
    try {
        const raw = JSON.parse(localStorage.getItem("zad_favorite_duas") || "[]");
        return new Set(Array.isArray(raw) ? raw.filter(Boolean) : []);
    } catch {
        return new Set();
    }
}

function saveFavoriteDuaIds(set) {
    try {
        localStorage.setItem("zad_favorite_duas", JSON.stringify([...set]));
    } catch {}
}

function getTodayCompletedDuaIds() {
    const key = "zad_duas_done_" + new Date().toLocaleDateString("en-CA");
    try {
        const raw = JSON.parse(localStorage.getItem(key) || "[]");
        return new Set(Array.isArray(raw) ? raw.filter(Boolean) : []);
    } catch {
        return new Set();
    }
}

function saveTodayCompletedDuaIds(set) {
    const key = "zad_duas_done_" + new Date().toLocaleDateString("en-CA");
    try {
        localStorage.setItem(key, JSON.stringify([...set]));
    } catch {}
}

function getAllCategorizedDuaEntries() {
    if (typeof CATEGORIZED_DUAS === "undefined") return [];
    const entries = [];
    Object.keys(CATEGORIZED_DUAS).forEach(catKey => {
        const cat = CATEGORIZED_DUAS[catKey];
        const shortLabel = DUA_CATEGORY_SHORT_LABELS[catKey] || cat.categoryName || catKey;
        (cat.duas || []).forEach((dua, idx) => {
            entries.push({
                ...dua,
                id: dua.id || `${catKey}_${idx}`,
                _catKey: catKey,
                _catLabel: shortLabel
            });
        });
    });
    return entries;
}

function updateDuaTabCounts() {
    const tabContainer = document.getElementById("duas-categories-tabs");
    if (!tabContainer || typeof CATEGORIZED_DUAS === "undefined") return;
    const allEntries = getAllCategorizedDuaEntries();
    const favs = getFavoriteDuaIds();

    const setCount = (key, value) => {
        const badge = tabContainer.querySelector(`[data-tab-count="${key}"]`);
        if (badge) badge.textContent = String(value);
    };

    setCount("all", allEntries.length);
    setCount("favorites", allEntries.filter(d => favs.has(d.id)).length);
    Object.keys(CATEGORIZED_DUAS).forEach(catKey => {
        setCount(catKey, (CATEGORIZED_DUAS[catKey]?.duas || []).length);
    });
}

function updateDuaSummaryBar(list) {
    const summaryEl = document.getElementById("duas-results-summary");
    if (!summaryEl) return;
    const doneSet = getTodayCompletedDuaIds();
    const total = list.length;
    const completedInList = list.filter(d => doneSet.has(d.id)).length;
    const countText = total === 1 ? "دعاء واحد" : total === 2 ? "دعاءان" : total <= 10 ? `${total} أدعية` : `${total} دعاء`;

    if (currentDuaSearchQuery) {
        summaryEl.textContent = total > 0 ? `نتائج البحث: ${countText}` : "لا توجد نتائج مطابقة";
    } else if (currentDuaCategory === "favorites") {
        summaryEl.textContent = total > 0
            ? `في مفضلتك: ${countText}${completedInList ? ` · أتممت ${completedInList} اليوم` : ""}`
            : "لم تضف أدعية للمفضلة بعد";
    } else {
        summaryEl.textContent = completedInList > 0
            ? `${countText} · أتممت ${completedInList} اليوم`
            : `${countText}`;
    }
}

function openDuaInCardGenerator(dua) {
    const modal = document.getElementById("dua-card-modal");
    const selectTemplate = document.getElementById("dua-template-select");
    const customGroup = document.getElementById("custom-dua-group");
    const customInput = document.getElementById("custom-dua-input");
    if (!modal || !selectTemplate || !customInput) {
        showToast?.("صانع البطاقات غير متاح في هذه الصفحة");
        return;
    }
    selectTemplate.value = "custom";
    if (customGroup) customGroup.style.display = "block";
    customInput.value = dua.text;
    selectTemplate.dispatchEvent(new Event("change", { bubbles: true }));
    customInput.dispatchEvent(new Event("input", { bubbles: true }));
    modal.classList.add("open");
    if (typeof drawDuaCard === "function") drawDuaCard();
}

async function shareCategorizedDua(dua) {
    const shareUrl = window.ZAD_APP_SHARE_URL || window.location.href;
    const msg = `🤲 ${dua.title}\n\n${dua.text}\n\n📍 ${dua.source}\n\n🌸 من تطبيق زاد المسلم (صدقة جارية لوجه الله تعالى)\n📲 ${shareUrl}`;
    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
        try {
            await navigator.share({ title: dua.title, text: msg });
            return;
        } catch (err) {
            if (err && err.name === "AbortError") return;
        }
    }
    const url = `https://api.whatsapp.com/send?text=${encodeURIComponent(msg)}`;
    window.open(url, "_blank");
}

function initCategorizedDuas() {
    const tabContainer = document.getElementById("duas-categories-tabs");
    const gridContainer = document.getElementById("categorized-duas-grid");
    const searchInput = document.getElementById("duas-search-input");
    const clearSearchBtn = document.getElementById("btn-clear-duas-search");
    const viewButtons = document.querySelectorAll(".duas-view-btn");
    const focusPrevBtn = document.getElementById("btn-duas-focus-prev");
    const focusNextBtn = document.getElementById("btn-duas-focus-next");

    if (!tabContainer || !gridContainer || typeof CATEGORIZED_DUAS === "undefined") return;

    const activeTabEl = tabContainer.querySelector(".duas-tab-btn.active");
    currentDuaCategory = activeTabEl?.dataset?.cat || "all";
    try {
        currentDuaView = localStorage.getItem("zad_duas_view_mode") === "focus" ? "focus" : "list";
    } catch {
        currentDuaView = "list";
    }

    const syncViewButtons = () => {
        viewButtons.forEach(btn => {
            const isActive = btn.dataset.view === currentDuaView;
            btn.classList.toggle("active", isActive);
            btn.setAttribute("aria-pressed", isActive ? "true" : "false");
        });
    };

    const setActiveCategoryTab = (catKey) => {
        currentDuaCategory = catKey;
        const tabs = tabContainer.querySelectorAll(".duas-tab-btn");
        tabs.forEach(t => {
            const active = t.dataset.cat === catKey;
            t.classList.toggle("active", active);
            t.setAttribute("aria-selected", active ? "true" : "false");
        });
    };

    // التبديل بين التبويبات
    const tabs = tabContainer.querySelectorAll(".duas-tab-btn");
    tabs.forEach(tab => {
        tab.addEventListener("click", () => {
            setActiveCategoryTab(tab.dataset.cat || "all");
            currentDuaSearchQuery = "";
            currentDuaFocusIndex = 0;
            if (searchInput) searchInput.value = "";
            if (clearSearchBtn) clearSearchBtn.style.display = "none";
            renderCategorizedDuasCards(currentDuaCategory);
        });
    });

    // التبديل بين عرض القائمة ووضع التركيز
    viewButtons.forEach(btn => {
        btn.addEventListener("click", () => {
            const nextView = btn.dataset.view === "focus" ? "focus" : "list";
            if (nextView === currentDuaView) return;
            currentDuaView = nextView;
            currentDuaFocusIndex = 0;
            try { localStorage.setItem("zad_duas_view_mode", currentDuaView); } catch {}
            syncViewButtons();
            renderDuasCardsList(currentRenderedDuas);
        });
    });

    // تنقل وضع التركيز
    const stepFocus = (delta) => {
        if (currentDuaView !== "focus" || currentRenderedDuas.length <= 1) return;
        const nextIndex = Math.max(0, Math.min(currentRenderedDuas.length - 1, currentDuaFocusIndex + delta));
        if (nextIndex === currentDuaFocusIndex) return;
        currentDuaFocusIndex = nextIndex;
        renderDuasCardsList(currentRenderedDuas);
    };

    focusPrevBtn?.addEventListener("click", () => stepFocus(-1));
    focusNextBtn?.addEventListener("click", () => stepFocus(1));

    // دعم السحب باللمس في وضع التركيز
    let touchStartX = null;
    let touchStartY = null;
    gridContainer.addEventListener("touchstart", (e) => {
        if (currentDuaView !== "focus" || e.touches.length !== 1) return;
        touchStartX = e.touches[0].clientX;
        touchStartY = e.touches[0].clientY;
    }, { passive: true });
    gridContainer.addEventListener("touchend", (e) => {
        if (currentDuaView !== "focus" || touchStartX === null || e.changedTouches.length !== 1) return;
        const dx = e.changedTouches[0].clientX - touchStartX;
        const dy = e.changedTouches[0].clientY - touchStartY;
        touchStartX = null;
        touchStartY = null;
        if (Math.abs(dx) < 48 || Math.abs(dx) < Math.abs(dy) * 1.2) return;
        const isRtl = (getComputedStyle(gridContainer).direction || document.documentElement.dir) === "rtl";
        // في العربية: السحب يمين ينتقل للتالي (أو حسب القراءة الطبيعية)
        if (isRtl) stepFocus(dx > 0 ? 1 : -1);
        else stepFocus(dx < 0 ? 1 : -1);
    }, { passive: true });

    // البحث اللحظي داخل الأدعية (مع تجاهل التشكيل وتوحيد الهمزات)
    if (searchInput) {
        searchInput.addEventListener("input", (e) => {
            const query = e.target.value.trim();
            currentDuaSearchQuery = query;
            currentDuaFocusIndex = 0;
            if (clearSearchBtn) {
                clearSearchBtn.style.display = query ? "inline-flex" : "none";
            }
            if (query.length >= 1) {
                searchAllCategorizedDuas(query);
            } else {
                renderCategorizedDuasCards(currentDuaCategory);
            }
        });
    }

    if (clearSearchBtn) {
        clearSearchBtn.addEventListener("click", () => {
            if (searchInput) {
                searchInput.value = "";
                currentDuaSearchQuery = "";
                currentDuaFocusIndex = 0;
                clearSearchBtn.style.display = "none";
                renderCategorizedDuasCards(currentDuaCategory);
                searchInput.focus();
            }
        });
    }

    syncViewButtons();
    updateDuaTabCounts();
    renderCategorizedDuasCards(currentDuaCategory);
}

function renderCategorizedDuasCards(catKey) {
    const gridContainer = document.getElementById("categorized-duas-grid");
    if (!gridContainer || typeof CATEGORIZED_DUAS === "undefined") return;

    const allEntries = getAllCategorizedDuaEntries();
    let duasList;
    if (catKey === "all") {
        duasList = allEntries;
    } else if (catKey === "favorites") {
        const favs = getFavoriteDuaIds();
        duasList = allEntries.filter(d => favs.has(d.id));
    } else if (CATEGORIZED_DUAS[catKey]) {
        duasList = allEntries.filter(d => d._catKey === catKey);
    } else {
        duasList = allEntries;
    }

    renderDuasCardsList(duasList);
}

function searchAllCategorizedDuas(query) {
    const gridContainer = document.getElementById("categorized-duas-grid");
    if (!gridContainer || typeof CATEGORIZED_DUAS === "undefined") return;

    const cleanQ = normalizeDuaSearchText(query);
    const language = window.ZadI18n?.language;
    const allEntries = getAllCategorizedDuaEntries();

    const matches = allEntries.filter(d => {
        const kind = getDuaKindInfo(d);
        const fields = [d.text, d.title, d.source || "", d._catLabel || "", kind.label];
        return fields.some(value => {
            const meaning = window.ZadServiceMeanings?.[value]?.[language];
            const label = window.ZadI18n?.t?.(value);
            return [value, meaning, label].some(text => normalizeDuaSearchText(text).includes(cleanQ));
        });
    });

    currentRenderedDuas = matches;
    updateDuaSummaryBar(matches);

    if (matches.length === 0) {
        const focusBar = document.getElementById("duas-focus-bar");
        if (focusBar) focusBar.hidden = true;
        gridContainer.classList.remove("is-focus-mode");
        const safeQ = typeof escapeHtml === "function" ? escapeHtml(query) : String(query).replace(/[<>&"]/g, "");
        gridContainer.innerHTML = `
            <div class="duas-empty-state">
                <div class="duas-empty-icon"><i class="fa-solid fa-magnifying-glass text-gold" aria-hidden="true"></i></div>
                <p class="duas-empty-title">لم نجد دعاءً مطابقاً لكلمة "${safeQ}"</p>
                <p class="duas-empty-desc">جرب البحث بكلمة أخرى مثل (ربنا، الشفاء، الرزق، الدين، الوالدين، الهم)</p>
            </div>
        `;
        return;
    }

    renderDuasCardsList(matches);
}

function renderDuasCardsList(duasList) {
    const gridContainer = document.getElementById("categorized-duas-grid");
    if (!gridContainer) return;

    const list = Array.isArray(duasList) ? duasList : [];
    currentRenderedDuas = list;
    updateDuaSummaryBar(list);
    updateDuaTabCounts();

    const focusBar = document.getElementById("duas-focus-bar");
    const focusCounter = document.getElementById("duas-focus-counter");
    const focusFill = document.getElementById("duas-focus-progress-fill");
    const focusPrevBtn = document.getElementById("btn-duas-focus-prev");
    const focusNextBtn = document.getElementById("btn-duas-focus-next");

    gridContainer.innerHTML = "";

    if (list.length === 0) {
        if (focusBar) focusBar.hidden = true;
        gridContainer.classList.remove("is-focus-mode");
        const isFav = currentDuaCategory === "favorites" && !currentDuaSearchQuery;
        gridContainer.innerHTML = isFav
            ? `
                <div class="duas-empty-state">
                    <div class="duas-empty-icon"><i class="fa-regular fa-heart text-gold" aria-hidden="true"></i></div>
                    <p class="duas-empty-title">قائمة المفضلة فارغة حالياً</p>
                    <p class="duas-empty-desc">اضغط على أيقونة القلب في أي دعاء لحفظه هنا والرجوع إليه بسرعة كل يوم.</p>
                    <button type="button" class="btn btn-outline btn-sm duas-empty-action" id="btn-duas-browse-all">استعراض كل الأدعية</button>
                </div>
            `
            : `
                <div class="duas-empty-state">
                    <div class="duas-empty-icon"><i class="fa-solid fa-hands-praying text-gold" aria-hidden="true"></i></div>
                    <p class="duas-empty-title">لا توجد أدعية للعرض</p>
                    <p class="duas-empty-desc">اختر تصنيفاً آخر أو جرّب كلمة بحث مختلفة.</p>
                </div>
            `;
        gridContainer.querySelector("#btn-duas-browse-all")?.addEventListener("click", () => {
            const allTab = document.querySelector('#duas-categories-tabs .duas-tab-btn[data-cat="all"]');
            allTab?.click();
        });
        return;
    }

    const isFocus = currentDuaView === "focus";
    gridContainer.classList.toggle("is-focus-mode", isFocus);

    if (currentDuaFocusIndex >= list.length) currentDuaFocusIndex = Math.max(0, list.length - 1);
    if (currentDuaFocusIndex < 0) currentDuaFocusIndex = 0;

    if (focusBar) {
        focusBar.hidden = !isFocus;
        if (isFocus) {
            if (focusCounter) focusCounter.textContent = `${currentDuaFocusIndex + 1} / ${list.length}`;
            if (focusFill) focusFill.style.width = `${(((currentDuaFocusIndex + 1) / list.length) * 100).toFixed(1)}%`;
            if (focusPrevBtn) focusPrevBtn.disabled = currentDuaFocusIndex <= 0;
            if (focusNextBtn) focusNextBtn.disabled = currentDuaFocusIndex >= list.length - 1;
        }
    }

    const itemsToRender = isFocus ? [list[currentDuaFocusIndex]] : list;
    const favSet = getFavoriteDuaIds();
    const doneSet = getTodayCompletedDuaIds();
    const showCategoryPill = currentDuaCategory === "all" || currentDuaCategory === "favorites" || Boolean(currentDuaSearchQuery);
    const safe = (str) => typeof escapeHtml === "function"
        ? escapeHtml(str)
        : String(str || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

    itemsToRender.forEach((dua, idx) => {
        const card = document.createElement("article");
        const duaId = dua.id || `dua_${idx}`;
        const targetRepeat = Math.max(1, Number(dua.repeat) || 1);
        const isFav = favSet.has(duaId);
        const isDone = doneSet.has(duaId);
        const kindInfo = getDuaKindInfo(dua);
        const repeatLabel = formatDuaRepeatLabel(targetRepeat);

        card.className = `cat-dua-card is-${kindInfo.kind}${isDone ? " is-finished" : ""}${isFocus ? " is-focus-card" : ""}`;
        card.id = `cat-dua-card-${duaId}`;
        card.setAttribute("data-dua-id", duaId);

        const initialRem = isDone ? 0 : targetRepeat;
        const initialProgress = isDone ? 100 : 0;
        const initialRepeatHtml = isDone
            ? `<i class="fa-solid fa-check-double" aria-hidden="true"></i><span class="btn-repeat-text">تمت القراءة</span>`
            : `<i class="fa-solid fa-hand-pointer" aria-hidden="true"></i><span class="btn-repeat-text">${targetRepeat === 1 ? "أتممت الدعاء · مرة واحدة" : `تكرار · ${repeatLabel}`}</span>`;

        card.innerHTML = `
            <div class="cat-dua-top">
                <div class="cat-dua-badges">
                    <span class="cat-dua-type-badge is-${kindInfo.kind}">
                        <i class="${kindInfo.icon}" aria-hidden="true"></i>
                        <span>${safe(kindInfo.label)}</span>
                    </span>
                    ${showCategoryPill && dua._catLabel ? `<span class="cat-dua-cat-pill">${safe(dua._catLabel)}</span>` : ""}
                </div>
                <button type="button" class="btn-fav-dua${isFav ? " is-active" : ""}" aria-pressed="${isFav ? "true" : "false"}" title="${isFav ? "إزالة من المفضلة" : "حفظ في المفضلة"}" aria-label="${isFav ? "إزالة من المفضلة" : "حفظ في المفضلة"}">
                    <i class="${isFav ? "fa-solid" : "fa-regular"} fa-heart" aria-hidden="true"></i>
                </button>
            </div>
            <h3 class="cat-dua-title">${safe(dua.title)}</h3>
            <div class="cat-dua-body">${safe(dua.text)}</div>
            <div class="cat-dua-source">
                <i class="fa-solid fa-book-open-reader text-gold" aria-hidden="true"></i>
                <span>${safe(dua.source)}</span>
            </div>
            <div class="cat-dua-footer">
                <button type="button" class="btn-repeat-dua${isDone ? " all-done" : ""}" data-remaining="${initialRem}" style="--repeat-progress:${initialProgress}%;" title="انقر لتكرار الدعاء وحساب الإنجاز">
                    <span class="btn-repeat-progress" aria-hidden="true"></span>
                    <span class="btn-repeat-content">${initialRepeatHtml}</span>
                </button>
                <div class="cat-dua-icon-actions">
                    <button type="button" class="btn-dua-action btn-copy-cat-dua" title="نسخ الدعاء" aria-label="نسخ الدعاء">
                        <i class="fa-regular fa-copy" aria-hidden="true"></i>
                    </button>
                    <button type="button" class="btn-dua-action btn-share-cat-dua" title="مشاركة الدعاء" aria-label="مشاركة الدعاء">
                        <i class="fa-solid fa-share-nodes" aria-hidden="true"></i>
                    </button>
                    <button type="button" class="btn-dua-action btn-card-cat-dua" title="تصميم كبطاقة مصورة" aria-label="تصميم كبطاقة مصورة">
                        <i class="fa-regular fa-image" aria-hidden="true"></i>
                    </button>
                </div>
            </div>
        `;

        // 1. زر المفضلة
        const favBtn = card.querySelector(".btn-fav-dua");
        favBtn?.addEventListener("click", (e) => {
            e.stopPropagation();
            const favs = getFavoriteDuaIds();
            const nowFav = !favs.has(duaId);
            if (nowFav) favs.add(duaId);
            else favs.delete(duaId);
            saveFavoriteDuaIds(favs);
            favBtn.classList.toggle("is-active", nowFav);
            favBtn.setAttribute("aria-pressed", nowFav ? "true" : "false");
            favBtn.title = nowFav ? "إزالة من المفضلة" : "حفظ في المفضلة";
            favBtn.setAttribute("aria-label", favBtn.title);
            const icon = favBtn.querySelector("i");
            if (icon) icon.className = `${nowFav ? "fa-solid" : "fa-regular"} fa-heart`;
            updateDuaTabCounts();
            if (currentDuaCategory === "favorites" && !nowFav) {
                renderCategorizedDuasCards("favorites");
            }
            showToast?.(nowFav ? "تم حفظ الدعاء في المفضلة ❤️" : "تمت الإزالة من المفضلة");
        });

        // 2. زر النسخ
        const copyBtn = card.querySelector(".btn-copy-cat-dua");
        copyBtn?.addEventListener("click", (e) => {
            e.stopPropagation();
            const textToCopy = `🤲 ${dua.title}\n\n${dua.text}\n\n📍 [${dua.source}]\n\n🕊️ صدقة جارية: ${window.ZAD_APP_SHARE_URL || ""}`;
            copyTextToClipboard(textToCopy);
        });

        // 3. زر المشاركة
        const shareBtn = card.querySelector(".btn-share-cat-dua");
        shareBtn?.addEventListener("click", (e) => {
            e.stopPropagation();
            shareCategorizedDua(dua);
        });

        // 4. زر تصميم كبطاقة مصورة
        const cardBtn = card.querySelector(".btn-card-cat-dua");
        cardBtn?.addEventListener("click", (e) => {
            e.stopPropagation();
            openDuaInCardGenerator(dua);
        });

        // 5. زر التكرار التفاعلي مع شريط التقدم وحفظ الإنجاز اليومي
        const repeatBtn = card.querySelector(".btn-repeat-dua");
        repeatBtn?.addEventListener("click", (e) => {
            e.stopPropagation();
            const contentEl = repeatBtn.querySelector(".btn-repeat-content");
            let rem = parseInt(repeatBtn.getAttribute("data-remaining"), 10);
            const done = getTodayCompletedDuaIds();

            if (rem > 1) {
                rem--;
                const pct = Math.round(((targetRepeat - rem) / targetRepeat) * 100);
                repeatBtn.setAttribute("data-remaining", String(rem));
                repeatBtn.style.setProperty("--repeat-progress", `${pct}%`);
                if (contentEl) {
                    contentEl.innerHTML = `<i class="fa-solid fa-hand-pointer" aria-hidden="true"></i><span class="btn-repeat-text">تبقى ${rem} من ${targetRepeat}</span>`;
                }
                if ("vibrate" in navigator) navigator.vibrate(20);
                playTasbeehClickTone();
            } else if (rem === 1) {
                rem = 0;
                done.add(duaId);
                saveTodayCompletedDuaIds(done);
                repeatBtn.setAttribute("data-remaining", "0");
                repeatBtn.style.setProperty("--repeat-progress", "100%");
                card.classList.add("is-finished");
                repeatBtn.classList.add("all-done");
                if (contentEl) {
                    contentEl.innerHTML = `<i class="fa-solid fa-check-double" aria-hidden="true"></i><span class="btn-repeat-text">تمت القراءة</span>`;
                }
                if ("vibrate" in navigator) navigator.vibrate([35, 50, 35]);
                playCompletionChime();
                updateDuaSummaryBar(currentRenderedDuas);
                showToast?.("تقبل الله دعاءك وذكرك، وجعله في ميزان حسناتك 🌿🤲");
            } else {
                done.delete(duaId);
                saveTodayCompletedDuaIds(done);
                repeatBtn.setAttribute("data-remaining", String(targetRepeat));
                repeatBtn.style.setProperty("--repeat-progress", "0%");
                card.classList.remove("is-finished");
                repeatBtn.classList.remove("all-done");
                if (contentEl) {
                    contentEl.innerHTML = `<i class="fa-solid fa-hand-pointer" aria-hidden="true"></i><span class="btn-repeat-text">${targetRepeat === 1 ? "أتممت الدعاء · مرة واحدة" : `تكرار · ${repeatLabel}`}</span>`;
                }
                updateDuaSummaryBar(currentRenderedDuas);
            }
        });

        gridContainer.appendChild(card);
    });
}
window.renderDuasCardsList = renderDuasCardsList;

function updateServicesDirectoryBadges() {
    // 1. أذكار اليوم (حسب الوقت الحالي)
    const azkarBadge = document.getElementById("services-azkar-badge");
    if (azkarBadge) {
        try {
            const mode = typeof currentAzkarMode === "string" ? currentAzkarMode : "morning";
            const list = typeof getAzkarListByMode === "function" ? getAzkarListByMode(mode) : [];
            const cacheKey = `azkar_progress_${mode}_${new Date().toDateString()}`;
            const progress = JSON.parse(localStorage.getItem(cacheKey) || "{}");
            const done = list.filter(item => progress[item.id] === 0).length;
            if (list.length > 0 && done > 0) {
                azkarBadge.hidden = false;
                azkarBadge.classList.toggle("is-complete", done === list.length);
                azkarBadge.textContent = done === list.length
                    ? "أتممت الباقة اليوم ✓"
                    : `أتممت ${done} من ${list.length} اليوم`;
            } else {
                azkarBadge.hidden = true;
            }
        } catch {
            azkarBadge.hidden = true;
        }
    }

    // 2. إجمالي تسبيح اليوم
    const tasbihBadge = document.getElementById("services-tasbih-badge");
    if (tasbihBadge) {
        try {
            const d = new Date();
            const todayKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
            const savedDate = localStorage.getItem("zad_tasbih_today_date");
            const todayTotal = savedDate === todayKey ? parseInt(localStorage.getItem("zad_tasbih_today_count") ?? localStorage.getItem("zad_tasbih_today") ?? "0", 10) : 0;
            if (todayTotal > 0) {
                tasbihBadge.hidden = false;
                tasbihBadge.textContent = `اليوم: ${todayTotal} تسبيحة`;
            } else {
                tasbihBadge.hidden = true;
            }
        } catch {
            tasbihBadge.hidden = true;
        }
    }

    // 3. مفضلة وإنجاز الأدعية النبوية والقرآنية
    const duasBadge = document.getElementById("services-duas-badge");
    if (duasBadge) {
        try {
            const favs = getFavoriteDuaIds();
            const done = getTodayCompletedDuaIds();
            const parts = [];
            if (done.size > 0) parts.push(`أتممت ${done.size} اليوم`);
            if (favs.size > 0) parts.push(`${favs.size} في المفضلة`);
            if (parts.length > 0) {
                duasBadge.hidden = false;
                duasBadge.textContent = parts.join(" · ");
            } else {
                duasBadge.hidden = true;
            }
        } catch {
            duasBadge.hidden = true;
        }
    }

    // 4. آخر صفحة في المصحف
    const mushafBadge = document.getElementById("services-mushaf-badge");
    if (mushafBadge) {
        try {
            const saved = JSON.parse(localStorage.getItem("zad_quran_last_read") || "null");
            if (saved && Number.isInteger(saved.pageNumber) && saved.pageNumber >= 1 && saved.pageNumber <= 604) {
                mushafBadge.hidden = false;
                mushafBadge.textContent = `ص ${saved.pageNumber}`;
            } else {
                mushafBadge.hidden = true;
            }
        } catch {
            mushafBadge.hidden = true;
        }
    }

    // 5. الصلاة القادمة والوقت المتبقي
    const prayerBadge = document.getElementById("services-prayer-badge");
    if (prayerBadge) {
        try {
            const timings = window.zadPrayerVerified ? window.prayerTimings : null;
            const names = { Fajr: "الفجر", Dhuhr: "الظهر", Asr: "العصر", Maghrib: "المغرب", Isha: "العشاء" };
            if (timings && ["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"].every(k => timings[k])) {
                const now = new Date();
                const iqama = window.ZadIqama?.active(timings,window.zadPrayerInstants,now,window.zadPrayerCalendarZone);
                const local = window.zadPrayerCalendarZone ? new Intl.DateTimeFormat('en-GB',{timeZone:window.zadPrayerCalendarZone,hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(now).split(':').map(Number) : [now.getHours(),now.getMinutes()];
                const nowMin = local[0] * 60 + local[1];
                let nextKey = "Fajr";
                let diffMin = 0;
                for (const key of ["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"]) {
                    const [h, m] = String(timings[key]).split(" ")[0].split(":").map(Number);
                    if (Number.isFinite(h) && Number.isFinite(m) && (h * 60 + m) > nowMin) {
                        nextKey = key;
                        diffMin = (h * 60 + m) - nowMin;
                        break;
                    }
                }
                if (diffMin === 0) {
                    const [fh, fm] = String(timings.Fajr).split(" ")[0].split(":").map(Number);
                    if (Number.isFinite(fh) && Number.isFinite(fm)) diffMin = (24 * 60 - nowMin) + (fh * 60 + fm);
                }
                const hrs = Math.floor(diffMin / 60);
                const mins = diffMin % 60;
                const rem = hrs > 0 ? `${hrs} س ${mins} د` : `${Math.max(1, mins)} د`;
                prayerBadge.hidden = false;
                prayerBadge.textContent = iqama ? [window.ZadI18n?.t('الإقامة') || 'الإقامة', window.ZadI18n?.t(names[iqama.prayer]) || names[iqama.prayer],iqama.time].join(' · ') : `${names[nextKey]} · بعد ${rem}`;
            } else {
                prayerBadge.hidden = true;
            }
        } catch {
            prayerBadge.hidden = true;
        }
    }

    // 6. حالة المسابقة الإسلامية
    const quizBadge = document.getElementById("services-quiz-badge");
    if (quizBadge) {
        try {
            const best = parseInt(localStorage.getItem("zad_quiz_best_score") || "", 10);
            const doneDate = localStorage.getItem("zad_quiz_last_date") || "";
            const today = new Date().toLocaleDateString("en-CA");
            if (doneDate === today) {
                quizBadge.hidden = false;
                quizBadge.classList.add("is-complete");
                quizBadge.textContent = "أتممت جولة اليوم ✓";
            } else if (Number.isFinite(best) && best > 0) {
                quizBadge.hidden = false;
                quizBadge.classList.remove("is-complete");
                quizBadge.textContent = `أفضل نتيجة: ${best} / 5`;
            } else {
                quizBadge.hidden = true;
            }
        } catch {
            quizBadge.hidden = true;
        }
    }

    // 7. تقدم تحدي 7 أيام
    const challengeBadge = document.getElementById("services-challenge-badge");
    if (challengeBadge) {
        try {
            const progress = JSON.parse(localStorage.getItem("zad_7days_challenge_progress") || "{}");
            const doneCount = Object.values(progress).filter(Boolean).length;
            if (doneCount > 0) {
                challengeBadge.hidden = false;
                challengeBadge.classList.toggle("is-complete", doneCount >= 7);
                challengeBadge.textContent = doneCount >= 7 ? "أتممت التحدي ✓" : `اليوم ${doneCount} من 7`;
            } else {
                challengeBadge.hidden = true;
            }
        } catch {
            challengeBadge.hidden = true;
        }
    }

    // 8. التاريخ الهجري المختصر للمواسم والتقويم
    const seasonsBadge = document.getElementById("services-seasons-badge");
    if (seasonsBadge) {
        try {
            const offsetDays = parseInt(localStorage.getItem("zad_hijri_offset") || "0", 10) || 0;
            const d = new Date(Date.now() + offsetDays * 86400000);
            const hStr = new Intl.DateTimeFormat("ar-SA-u-ca-islamic-umalqura", { day: "numeric", month: "long" }).format(d).replace(/(?:\s*هـ\.?|\s+ه\.?)+$/g, "").trim();
            if (hStr) {
                seasonsBadge.hidden = false;
                seasonsBadge.textContent = hStr;
            } else {
                seasonsBadge.hidden = true;
            }
        } catch {
            seasonsBadge.hidden = true;
        }
    }
}
window.updateServicesDirectoryBadges = updateServicesDirectoryBadges;
if (typeof document !== "undefined") {
    const bindDirectoryBadges = () => {
        updateServicesDirectoryBadges();
        window.addEventListener("hashchange", updateServicesDirectoryBadges);
        document.addEventListener("zad:prayer-updated", updateServicesDirectoryBadges);
        document.addEventListener("zad:services-return", updateServicesDirectoryBadges);
        window.addEventListener("storage", updateServicesDirectoryBadges);
        document.addEventListener("visibilitychange", () => {
            if (!document.hidden) updateServicesDirectoryBadges();
        });
    };
    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", bindDirectoryBadges, { once: true });
    } else {
        bindDirectoryBadges();
    }
}

function playTasbeehClickTone() {
    try {
        if (localStorage.getItem('zad_tasbih_sound_enabled') === 'false') return;
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        if (!AudioContext) return;
        const ctx = new AudioContext();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(659.25, ctx.currentTime);
        gain.gain.setValueAtTime(0.001, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.12, ctx.currentTime + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.25);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 0.3);
    } catch(e) {}
}

/* ==========================================================================
   التعامل الذكي مع زر الرجوع لنظام الأندرويد (Android Hardware Back Button)
/* ==========================================================================
   التعامل الذكي مع زر وإيماءات الرجوع لنظام الأندرويد والآيفون (Native App Back Navigation)
   ========================================================================== */
function initAndroidBackButton() {
    function handleBackNavigation() {
        const shortcuts = document.getElementById('shortcut-editor');
        if (shortcuts?.open) { shortcuts.close(); return true; }
        const prayerSheet = document.getElementById('pt-sheet');
        if (prayerSheet?.open) { prayerSheet.close(); return true; }
        const radioPage = document.getElementById("zad-radio-page")?.contentWindow;
        if (radioPage?.__zadHandleBack?.()) return true;

        // 1. هل هناك مشغل مرئيات أو فيديو مفتوح؟
        const mediaModal = document.getElementById("media-player-modal");
        if (mediaModal && (mediaModal.classList.contains("open") || mediaModal.classList.contains("active"))) {
            const closeBtn = document.getElementById("btn-close-media-modal");
            if (closeBtn) closeBtn.click();
            else {
                mediaModal.classList.remove("open", "active");
                const iframe = document.getElementById("media-player-iframe");
                if (iframe) iframe.src = "";
            }
            return true;
        }

        // 2. هل القائمة الجانبية للهاتف مفتوحة؟
        const drawer = document.getElementById("mobile-nav-drawer");
        if (drawer && (drawer.classList.contains("open") || drawer.classList.contains("active"))) {
            const closeNavBtn = document.getElementById("btn-close-mobile-nav");
            if (closeNavBtn) closeNavBtn.click();
            else drawer.classList.remove("open", "active");
            return true;
        }

        // 3. نوافذ المصحف الذهبي (فهرس السور، نافذة التكرار والحفظ، تفسير الآية)
        const goldenModals = document.querySelectorAll(".golden-index-modal.active, .golden-memorize-modal.active, .golden-ayah-modal.active");
        if (goldenModals.length > 0) {
            goldenModals.forEach(m => m.classList.remove("active"));
            return true;
        }

        // 4. النافذة العامة المنبثقة (overlay.show في services.html و index.html)
        const overlay = document.getElementById("overlay");
        if (overlay && overlay.classList.contains("show")) {
            if (typeof closeModal === "function") closeModal();
            else overlay.classList.remove("show");
            return true;
        }

        // 5. هل هناك أي نافذة منبثقة (Modal) مفتوحة؟
        const openModals = document.querySelectorAll(".modal-overlay.open, .modal-overlay.active, .modal-overlay.show, .modal-wall-dua-overlay.active");
        if (openModals.length > 0) {
            openModals.forEach(m => {
                const closeBtn = m.querySelector(".modal-close-btn, .modal-close-circle-btn, .close-btn");
                if (closeBtn) closeBtn.click();
                else m.classList.remove("open", "active", "show");
            });
            return true;
        }

        // 6. هل المصحف في وضع الشاشة الكاملة؟
        const mushafCard = document.querySelector(".real-mushaf-card.mushaf-fullscreen-mode");
        if (mushafCard) {
            const exitFullscreenBtn = document.getElementById("btn-exit-mushaf-fullscreen");
            if (exitFullscreenBtn) exitFullscreenBtn.click();
            else mushafCard.classList.remove("mushaf-fullscreen-mode");
            return true;
        }

        // 7. إذا كان المستخدم في صفحة الخدمات (services.html) أو الإعدادات (settings.html)، الرجوع للصفحة الرئيسية
        if (document.body.classList.contains("single-service-mode") && typeof window.returnFromService === "function") {
            window.returnFromService();
            return true;
        }

        const pathname = (window.location.pathname || "").toLowerCase();
        const isServicesPage = pathname.includes("services.html");
        const isSettingsPage = pathname.includes("settings.html");
        if (isServicesPage || isSettingsPage) {
            try {
                if (window.history.length > 1 && document.referrer && new URL(document.referrer, window.location.href).origin === window.location.origin) {
                    window.history.back();
                    return true;
                }
            } catch (_) {}
            (window.zadNavigate || location.assign.bind(location))("index.html#home");
            return true;
        }

        return false;
    }

    // إتاحة الدالة للنظام الأصلي في أندرويد عبر WebView
    window.__zadHandleBack = handleBackNavigation;

    // دعم تطبيق Capacitor على أجهزة الأندرويد
    if (window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.App) {
        window.Capacitor.Plugins.App.addListener('backButton', () => {
            const handled = handleBackNavigation();
            if (!handled) {
                if (!window._lastBackPressTime || Date.now() - window._lastBackPressTime > 2000) {
                    window._lastBackPressTime = Date.now();
                    if (typeof showToast === "function") {
                        showToast("اضغط مرة أخرى للخروج من التطبيق 🚪");
                    }
                } else {
                    window.Capacitor.Plugins.App.exitApp();
                }
            }
        });
    }

    // تفعيل إيماءة السحب السلس من الحافة لأجهزة الآيفون والأندرويد (Edge Swipe Back)
    initNativeEdgeSwipeBack();
}

/**
 * دعم إيماءة السحب من حافة الشاشة (Edge Swipe Gesture) في الآيفون والأندرويد
 */
function initNativeEdgeSwipeBack() {
    // WKWebView already owns iOS back/forward gestures; running both skips entries.
    const platform = window.Capacitor?.getPlatform?.();
    if (platform !== 'android') return;
    let startX = 0;
    let startY = 0;
    let startTime = 0;
    let tracking = false;

    window.addEventListener('touchstart', (e) => {
        tracking = false;
        if (!e.touches || e.touches.length !== 1) return;
        if (e.target.closest?.('.mobilebar, input, textarea, select, video, [contenteditable="true"]')) return;
        const touch = e.touches[0];
        const screenWidth = window.innerWidth;
        const isRTL = document.documentElement.dir === 'rtl' || document.dir === 'rtl';

        // في الواجهة العربية (RTL): يبدأ السحب من الحافة اليمنى للشاشة (ضمن مسافة 35px من اليمين)
        // في الواجهة غير العربية (LTR): يبدأ السحب من الحافة اليسرى (ضمن مسافة 35px من اليسار)
        const isNearEdge = isRTL 
            ? (touch.clientX >= screenWidth - 35) 
            : (touch.clientX <= 35);

        if (isNearEdge) {
            startX = touch.clientX;
            startY = touch.clientY;
            startTime = Date.now();
            tracking = true;
        }
    }, { passive: true });

    window.addEventListener('touchcancel', () => { tracking = false; }, { passive: true });

    window.addEventListener('touchmove', (e) => {
        if (!tracking || !e.touches || e.touches.length !== 1) return;
        const touch = e.touches[0];
        const deltaY = Math.abs(touch.clientY - startY);
        // إلغاء التتبع إذا كان المستخدم يقوم بالتمرير الرأسي الطبيعي
        if (deltaY > 40 && Math.abs(touch.clientX - startX) < deltaY) {
            tracking = false;
        }
    }, { passive: true });

    window.addEventListener('touchend', (e) => {
        if (!tracking || !e.changedTouches || e.changedTouches.length === 0) return;
        tracking = false;
        const touch = e.changedTouches[0];
        const deltaX = touch.clientX - startX;
        const deltaY = Math.abs(touch.clientY - startY);
        const elapsed = Date.now() - startTime;
        const isRTL = document.documentElement.dir === 'rtl' || document.dir === 'rtl';

        // في العربية (RTL): السحب من اليمين باتجاه اليسار deltaX < -65px
        // في LTR: السحب من اليسار باتجاه اليمين deltaX > 65px
        const isBackSwipe = isRTL ? (deltaX < -65) : (deltaX > 65);

        if (isBackSwipe && deltaY < 60 && elapsed < 650) {
            try {
                if (navigator.vibrate) navigator.vibrate(15);
            } catch (_) {}
            if (typeof window.__zadHandleBack === 'function') {
                window.__zadHandleBack();
            }
        }
    }, { passive: true });
}

function syncPrayerImagesClass() {
    try {
        const show = localStorage.getItem('zad_show_prayer_images') === '1';
        if (document.body) {
            document.body.classList.toggle('show-prayer-images', show);
        }
    } catch (_) {}
}
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', syncPrayerImagesClass);
} else {
    syncPrayerImagesClass();
}
window.addEventListener('storage', (e) => {
    if (e.key === 'zad_show_prayer_images') syncPrayerImagesClass();
});

// منع تصغير أو تكبير واجهة التطبيق بالإيماءات على الهواتف مع استثناء قارئ المصحف
document.addEventListener('gesturestart', function (e) {
    if (!e.target || !e.target.closest || !e.target.closest('#golden-mushaf-viewport')) {
        e.preventDefault();
    }
}, { passive: false });



