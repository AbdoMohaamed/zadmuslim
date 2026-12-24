/**
 * Service Worker لتطبيق زاد المسلم • رفيق طاعاتك اليومية
 * متوافق 100% مع iOS Safari و WebKit وأجهزة Android والحواسيب
 * يمنع أخطاء التوجيه "Response served by service worker has redirections"
 */

const CACHE_NAME = "zad-muslim-v316";
const QURAN_CACHE_NAME = "sadqah-quran-cache-v1";
const ASSETS_TO_CACHE = [
  "./assets/css/mobile-layout.css?v=9",
  "./assets/css/prayer-view.css?v=7",
  "./assets/js/iqama.js?v=1",
  "./assets/js/prayer-view.js?v=4",
  "./assets/js/service-translations.js?v=3",
  "./assets/js/extended-modules.js?v=58",
  "./assets/js/reading-font.js?v=7",
  "./assets/js/i18n.js?v=22",
  "./assets/css/i18n.css?v=10",
  "./assets/js/adhan-4.4.3/adhan.umd.min.js",
  "./assets/js/offline-prayers.js?v=2",
  "./assets/js/app.js?v=64",
  "./assets/css/loading-indicator.css?v=2",
  "./assets/js/route-loading.js?v=5",
  "./assets/js/i18n-dictionary.js?v=28",
  "./assets/css/quran-reading.css?v=4",
  "./assets/js/app-developer.js?v=6",
  "./assets/js/offline-audio-catalog.js?v=2",
  "./assets/js/offline-audio.js?v=4",
  "./assets/css/offline-audio.css?v=1",
  "./assets/fonts/Iura6YBj_oCad4k1nzGBCw.woff2",
  "./assets/fonts/Iura6YBj_oCad4k1nzSBC45I.woff2",
  "./assets/fonts/Iurf6YBj_oCad4k1l4qkHrFpiQ.woff2",
  "./assets/fonts/Iurf6YBj_oCad4k1l4qkHrRpiYlJ.woff2",
  "./assets/fonts/Iurf6YBj_oCad4k1l5anHrFpiQ.woff2",
  "./assets/fonts/Iurf6YBj_oCad4k1l5anHrRpiYlJ.woff2",
  "./assets/fonts/Iurf6YBj_oCad4k1l5qjHrFpiQ.woff2",
  "./assets/fonts/Iurf6YBj_oCad4k1l5qjHrRpiYlJ.woff2",
  "./assets/fonts/Iurf6YBj_oCad4k1l7KmHrFpiQ.woff2",
  "./assets/fonts/Iurf6YBj_oCad4k1l7KmHrRpiYlJ.woff2",
  "./assets/fonts/Iurf6YBj_oCad4k1l8KiHrFpiQ.woff2",
  "./assets/fonts/Iurf6YBj_oCad4k1l8KiHrRpiYlJ.woff2",
  "./assets/fonts/J7acnpd8CGxBHp2VkaY6zp5yGw.woff2",
  "./assets/fonts/J7acnpd8CGxBHp2VkaYxzp5yGw.woff2",
  "./assets/fonts/J7acnpd8CGxBHp2VkaY_zp4.woff2",
  "./assets/fonts/J7afnpd8CGxBHpUrhL8Y66NL.woff2",
  "./assets/fonts/J7afnpd8CGxBHpUrhLEY6w.woff2",
  "./assets/fonts/J7afnpd8CGxBHpUrhLQY66NL.woff2",
  "./assets/fonts/J7aRnpd8CGxBHpUgtLMA7w.woff2",
  "./assets/fonts/J7aRnpd8CGxBHpUrtLMA7w.woff2",
  "./assets/fonts/J7aRnpd8CGxBHpUutLM.woff2",
  "./assets/fonts/NotoNaskhArabic-Regular.ttf",
  "./assets/fonts/ScheherazadeNew-Regular.ttf",
  "./assets/fonts/SLXVc1nY6HkvangtZmpQdkhzfH5lkSscQyyS4J0.woff2",
  "./assets/fonts/SLXVc1nY6HkvangtZmpQdkhzfH5lkSscRiyS.woff2",
  "./assets/fonts/SLXVc1nY6HkvangtZmpQdkhzfH5lkSscSCyS4J0.woff2",
  "./assets/css/reading-font.css?v=4",
  "./assets/js/ask-zad.js?v=14",
  "./assets/js/ask-zad-knowledge.js?v=4",
  "./assets/css/ask-zad.css?v=13",
  "./assets/js/services-personal.js?v=9",
  "./assets/css/services-personal.css?v=39",
  "./assets/js/hisn-data.js?v=2",
  "./assets/js/hisn-situations.js?v=4",
  "./assets/js/brand-intro.js?v=2",
  "./assets/css/brand-intro.css?v=1",
  "./assets/branding/intro-logo.png",
  "./assets/icon-192.png?v=2",
  "./assets/icon-512.png?v=2",
  "./assets/icon.svg?v=2",
  "./assets/js/radio-widget.js?v=6",
  "./assets/js/radio-navigation.js?v=8",
  "./assets/js/radio-stream-urls.js",
  "./assets/css/radio-player.css?v=7",
  "./assets/js/radio-player.js?v=7",
  "./assets/js/location-service.js?v=3",
  "./assets/css/style.css?v=137",
  "./assets/js/theme-controller.js",
  "./assets/css/user-tools.css?v=9",
  "./assets/js/data.js",
  "./assets/js/azkar-data.js?v=10",
  "./assets/js/asmaa-allah-data.js?v=1",
  "./assets/js/islamic-guide-data.js?v=1",
  "./assets/js/daily-message-data.js?v=2",
  "./assets/js/radio-stations-data.js?v=8",
  "./assets/js/quiz-data.js?v=3",
  "./assets/js/daily-quiz.js?v=5",
  "./assets/js/islamic-stories-data.js?v=3",
  "./assets/js/media-data.js?v=2",
  "./assets/js/firebase-config.js",
  "./assets/js/native-adhan-service.js?v=29",
  "./assets/js/onesignal-service.js?v=6",
  "./assets/js/quran.js?v=35",
  "./assets/js/home-daily-verse.js?v=1",
  "./assets/js/home-prayer-display.js?v=10",
  "./assets/js/smart-khatma.js?v=6",
  "./assets/js/share-card-generator.js?v=7",
  "./assets/branding/app-logo.png",
  "./assets/js/mood-compass.js?v=2",
  "./assets/js/smart-tasbih.js?v=4",
  "./assets/js/prayer-guide.js?v=1",
  "./assets/js/user-tools.js?v=21",
  "./assets/js/zakat-calculator.js?v=3",
  "./assets/js/nearby-mosques.js?v=14",
  "./assets/js/wall-of-duas.js?v=2",
  "./",
  "./index.html",
  "./services.html",
  "./settings.html",
  "./assets/js/settings-review.js?v=12",
  "./assets/css/settings-review.css?v=16",
  "./assets/js/prayer-cities.js?v=3",
  "./privacy.html",
  "./assets/js/user-tools.js?v=21",
  "./assets/css/user-tools.css?v=9",
  "./assets/css/style.css",
  "./assets/images/logo.png",
  "./assets/js/theme-controller.js",
  "./assets/js/data.js",
  "./assets/js/azkar-data.js",
  "./assets/js/asmaa-allah-data.js",
  "./assets/js/islamic-guide-data.js",
  "./assets/js/daily-message-data.js",
  "./assets/js/radio-stations-data.js",
  "./assets/js/quiz-data.js",
  "./assets/js/islamic-stories-data.js",
  "./assets/js/media-data.js",
  "./assets/js/mood-compass.js",
  "./assets/js/smart-khatma.js",
  "./assets/js/smart-tasbih.js",
  "./assets/js/wall-of-duas.js",
  "./assets/js/prayer-guide.js",
  "./assets/js/share-card-generator.js",
  "./assets/js/onesignal-service.js",
  "./assets/js/extended-modules.js",
  "./assets/js/firebase-config.js",
  "./assets/js/native-adhan-service.js",
  "./assets/js/app.js",
  "./assets/js/quran.js",
  "./assets/js/zakat-calculator.js",
  "./assets/js/nearby-mosques.js",
  "./assets/icon.svg",
  "./assets/icon-192.png",
  "./assets/icon-512.png",
  "./assets/audio/salawat.mp3",
  "./assets/audio/salawat-1.mp3",
  "./assets/audio/salawat-2.mp3",
  "./assets/audio/pre/pre_fajr.mp3",
  "./assets/audio/pre/pre_dhuhr.mp3",
  "./assets/audio/pre/pre_asr.mp3",
  "./assets/audio/pre/pre_maghrib.mp3",
  "./assets/audio/pre/pre_isha.mp3",
  "./assets/audio/pre/pre_prayer.mp3",
  "./assets/audio/adhan/qatami.mp3",
  "./assets/audio/adhan/abdulbasit.mp3",
  "./assets/audio/adhan/refaat.mp3",
  "./assets/audio/adhan/makkah.mp3",
  "./assets/audio/adhan/madinah.mp3",
  "./assets/audio/adhan/aqsa.mp3",
  "./assets/audio/adhan/fajr.mp3",
  "./assets/images/prayers/pre_fajr.jpg",
  "./assets/images/prayers/pre_dhuhr.jpg",
  "./assets/images/prayers/pre_asr.jpg",
  "./assets/images/prayers/pre_maghrib.jpg",
  "./assets/images/prayers/pre_isha.jpg",
  "./assets/share-preview.jpg",
  "./manifest.json",
  "./assets/css/fonts.css",
  "./assets/css/all.min.css",
  "./assets/webfonts/fa-solid-900.woff2",
  "./assets/webfonts/fa-regular-400.woff2",
  "./assets/webfonts/fa-brands-400.woff2",
  "./assets/webfonts/fa-v4compatibility.woff2",
  "https://cdn.jsdelivr.net/npm/swiper@11/swiper-bundle.min.css",
  "https://cdn.jsdelivr.net/npm/swiper@11/swiper-bundle.min.js"
];

// دالة حماية Safari على آيفون: تجريد علامة التوجيه (redirected flag) لمنع خطأ Safari iOS
function cleanResponse(response) {
  if (!response || !response.redirected) {
    return response;
  }
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers: response.headers
  });
}

// جدول مواقيت الصلاة والمؤذن المختار لتنبيهات الخلفية
let scheduledPrayerAlarms = [];
let activeAlarmTimers = [];
let selectedMuazzinPreference = "qatami";
let showPrayerImagesPreference = true;

// مرحلة التثبيت وتخزين الملفات الأساسية بأمان
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(async (cache) => {
      for (const asset of ASSETS_TO_CACHE) {
        try {
          const res = await fetch(asset, { redirect: "follow" });
          if (res && (res.status === 200 || res.type === "opaque")) {
            await cache.put(asset, cleanResponse(res));
          }
        } catch (err) {
          console.warn("Asset caching skipped:", asset);
        }
      }
    })
  );
  self.skipWaiting();
});

// مرحلة التفعيل وحذف الكاش القديم
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.map((key) => {
          if (key !== CACHE_NAME && key !== QURAN_CACHE_NAME && key !== "zad-downloads-v1") {
            return caches.delete(key);
          }
        })
      );
    })
  );
  self.clients.claim();
});

// استراتيجية جلب البيانات (معالجة متقدمة لحماية Safari و WebKit)
self.addEventListener("fetch", (event) => {
  const url = event.request.url;
  // Private APIs and live prayer data must never be returned from an old cache.
  const parsedUrl = new URL(url);
  if (parsedUrl.pathname.endsWith('/service-titles.json')) return;
  // Mosque results have their own bounded, user-refreshable local cache.
  if (['overpass-api.de', 'overpass.private.coffee', 'photon.komoot.io', 'nominatim.openstreetmap.org'].includes(parsedUrl.hostname)) return;
  if (event.request.method !== 'GET' || parsedUrl.pathname.startsWith('/api/') || url.includes('api.aladhan.com') || parsedUrl.pathname.endsWith('/admin.html') || url.includes('identitytoolkit.googleapis.com') || url.includes('securetoken.googleapis.com')) return;
  const managed = url.includes('/assets/quran-pages/') || url.includes('api.alquran.cloud/v1/page/') || url.includes('server8.mp3quran.net/afs/');
  if (managed) {
    event.respondWith((async () => {
      const saved = await (await caches.open('zad-downloads-v1')).match(event.request.url);
      if (saved) {
        const range = event.request.headers.get('range');
        if (range) {
          const bytes = await saved.arrayBuffer();
          const match = /^bytes=(\d+)-(\d*)$/.exec(range);
          if (!match) return new Response(null, { status: 416, headers: { 'Content-Range': 'bytes */' + bytes.byteLength } });
          const start = Number(match[1]), end = Math.min(match[2] ? Number(match[2]) : bytes.byteLength - 1, bytes.byteLength - 1);
          if (start > end || start >= bytes.byteLength) return new Response(null, { status: 416, headers: { 'Content-Range': 'bytes */' + bytes.byteLength } });
          return new Response(bytes.slice(start, end + 1), { status: 206, headers: { 'Content-Type': saved.headers.get('content-type') || 'audio/mpeg', 'Accept-Ranges': 'bytes', 'Content-Range': 'bytes ' + start + '-' + end + '/' + bytes.byteLength, 'Content-Length': String(end - start + 1) } });
        }
        return saved;
      }
      try { return await fetch(event.request); }
      catch { return await caches.match(event.request) || new Response('', { status: 503 }); }
    })());
    return;
  }

  if (new URL(event.request.url).pathname.endsWith("/assets/branding/intro.mp4")) return;

  // تجاهل طلبات الفيربيز والبث المباشر والصوتيات الكبيرة
  if (
    url.includes("firebaseio.com") ||
    url.includes("stream.zeno.fm") ||
    url.includes("qurango.net") ||
    url.includes("mp3quran.net") ||
    url.includes("chrome-extension")
  ) {
    return;
  }

  // 1. طلبات التنقل بين الصفحات (HTML Navigation)
  // حماية آيفون Safari من أخطاء الـ redirection
  if (event.request.mode === "navigate") {
    // Public app shells are already precached for this release. Paint them without
    // waiting for the network; keep a fresh copy for the next visit in the background.
    if (parsedUrl.origin === self.location.origin && /\/(?:index|services|settings|privacy)\.html$/.test(parsedUrl.pathname)) {
      const cacheKey = new URL(parsedUrl.pathname, self.location.origin).href;
      const refreshed = fetch(event.request, { redirect: "follow" }).then(async response => {
        const cleaned = cleanResponse(response);
        if (cleaned?.status === 200) {
          const cache = await caches.open(CACHE_NAME);
          await cache.put(cacheKey, cleaned.clone());
        }
        return cleaned;
      });
      event.waitUntil(refreshed.catch(() => {}));
      event.respondWith((async () => {
        const cache = await caches.open(CACHE_NAME);
        const cached = await cache.match(cacheKey);
        if (cached) return cleanResponse(cached);
        try { return await refreshed; }
        catch { return new Response("Offline", { status: 503, statusText: "Offline" }); }
      })());
      return;
    }
    event.respondWith(
      fetch(event.request, { redirect: "follow" })
        .then((networkResponse) => {
          const cleaned = cleanResponse(networkResponse);
          if (cleaned && cleaned.status === 200) {
            const cacheCopy = cleaned.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, cacheCopy));
          }
          return cleaned;
        })
        .catch(async () => {
          const cached = await caches.match(event.request) || 
                         await caches.match("./index.html") || 
                         await caches.match("./");
          if (cached) {
            return cleanResponse(cached);
          }
          return new Response("Offline", { status: 503, statusText: "Offline" });
        })
    );
    return;
  }

  // 2. المصحف الشريف والتفاسير: Cache-First للسرعة العالية وبدون نت
  // إعادة توجيه أي طلب خارجي لصفحات المصحف (cdn.quran.ws) إلى ملفات الـ SVG المحلية بدون إنترنت وبدون أخطاء CORS
  if (url.includes("cdn.quran.ws")) {
    const pageMatch = url.match(/(\d+)\.svg/);
    if (pageMatch) {
      const paddedPage = pageMatch[1].padStart(3, "0");
      const localSvgUrl = `./assets/quran-pages/${paddedPage}.svg`;
      event.respondWith(
        caches.match(localSvgUrl).then((cached) => {
          if (cached) return cleanResponse(cached);
          return fetch(localSvgUrl).then(resp => cleanResponse(resp)).catch(() => new Response("", { status: 404 }));
        })
      );
      return;
    }
  }

  const isQuranAsset = 
    url.includes("quran.ksu.edu.sa") || 
    url.includes("raw.githubusercontent.com/quran") ||
    url.includes("api.alquran.cloud");

  if (isQuranAsset && event.request.method === "GET") {
    event.respondWith(
      caches.open(QURAN_CACHE_NAME).then((cache) => {
        return cache.match(event.request).then((cachedResponse) => {
          if (cachedResponse) {
            return cleanResponse(cachedResponse);
          }
          return fetch(event.request, { redirect: "follow" }).then((networkResponse) => {
            const cleaned = cleanResponse(networkResponse);
            if (cleaned && cleaned.status === 200) {
              cache.put(event.request, cleaned.clone());
            }
            return cleaned;
          }).catch(() => {
            return new Response("", { status: 408, statusText: "Offline" });
          });
        });
      })
    );
    return;
  }

  // 3. باقي أصول وموارد الموقع (Cache first مع Network update آمن لـ Safari)
  event.respondWith(
    caches.match(event.request).then((cachedResponse) => {
      if (cachedResponse) {
        return cleanResponse(cachedResponse);
      }

      return fetch(event.request, { redirect: "follow" })
        .then((networkResponse) => {
          const cleaned = cleanResponse(networkResponse);
          if (cleaned && cleaned.status === 200 && event.request.method === "GET") {
            const responseToCache = cleaned.clone();
            caches.open(CACHE_NAME).then((cache) => {
              cache.put(event.request, responseToCache);
            });
          }
          return cleaned;
        })
        .catch(() => {
          if (event.request.headers.get("accept") && event.request.headers.get("accept").includes("text/html")) {
            return caches.match("./index.html").then((fallback) => cleanResponse(fallback));
          }
          return new Response("", { status: 404 });
        });
    })
  );
});

// ==========================================================================
// إدارة تنبيهات مواقيت الصلاة والأذان في الخلفية (Background Prayer Alarms)
// ==========================================================================
let prayerNotificationLanguage = "ar";
let prayerActionLabels = [];
let prayerPreferences = {};

self.addEventListener("message", (event) => {
  if (!event.data) return;

  if (event.data.type === "SCHEDULE_PRAYERS") {
    prayerPreferences = event.data.preferences || prayerPreferences;
    scheduledPrayerAlarms = event.data.schedule || [];
    prayerNotificationLanguage = event.data.language || "ar";
    prayerActionLabels = event.data.actionLabels || [];
    if (event.data.muazzin) {
      selectedMuazzinPreference = event.data.muazzin;
    }
    if (event.data.prayerImages !== undefined) {
      showPrayerImagesPreference = event.data.prayerImages === true;
    }
    armBackgroundPrayerAlarms();
  }

  if (event.data.type === "PRAYER_PREFERENCES") {
    prayerPreferences = event.data.preferences || {};
    armBackgroundPrayerAlarms();
  }

  if (event.data.type === "SET_MUAZZIN") {
    if (event.data.muazzin) {
      selectedMuazzinPreference = event.data.muazzin;
    }
  }

  if (event.data.type === "SET_PRAYER_IMAGES") {
    showPrayerImagesPreference = event.data.showImages === true;
  }

  if (event.data.type === "TRIGGER_NOTIFICATION") {
    const { title, body, url, tag } = event.data;
    showDeviceNotification(title, body, url || "./", tag);
  }
});

function armBackgroundPrayerAlarms() {
  activeAlarmTimers.forEach(t => clearTimeout(t));
  activeAlarmTimers = [];

  const now = Date.now();
  scheduledPrayerAlarms.forEach(prayer => {
    if (!prayer || prayer.key === "sunrise") return;
    const rule = prayerPreferences.prayerRules?.[prayer.key];
    if (!rule && prayerPreferences.enabledPrayers?.[prayer.key] === false) return;

    const targetTime = Number(prayer.timestamp);
    const delay = targetTime - now;

    const minutes = rule?.minutes ?? (prayerPreferences.prePrayer === false ? 0 : prayerPreferences.prePrayerInterval || 5);
    const preAlertDelay = delay - minutes * 60000;
    if (minutes > 0 && preAlertDelay > 0) {
      const preTimer = setTimeout(() => {
        const preImage = showPrayerImagesPreference ? `./assets/images/prayers/pre_${prayer.key}.jpg` : null;
        showDeviceNotification(
          prayer.upcoming?.title ?? `⏳ اقتربت ${prayer.name}`,
          prayer.upcoming?.body?.replace(/\b5\b/, String(minutes)) ?? `بقي ${minutes} دقائق على دخول وقت ${prayer.name}. تَهَيّأْ للوضوء والصلاة وأَقْبِلْ على الله بقلب خاشع 🌿`,
          `./#prayer-times`,
          `pre_prayer_${prayer.key}_${new Date().toISOString().slice(0, 10)}`,
          preImage,
          prayerNotificationLanguage
        );
      }, preAlertDelay);
      activeAlarmTimers.push(preTimer);
    }

    // 2. إشعار دخول وقت الصلاة وسماع الأذان
    const mode = rule?.mode ?? (prayerPreferences.adhan === false ? "off" : "adhan");
    if (mode !== "off" && delay > 0) {
      const timer = setTimeout(() => {
        showPrayerNotification(prayer, mode === "silent");
      }, delay);
      activeAlarmTimers.push(timer);
    }
  });
}

function showPrayerNotification(prayer, silent = false) {
  const muazzinAudioFile = `${selectedMuazzinPreference || "qatami"}.mp3`;
  const soundUrl = `./assets/audio/adhan/${muazzinAudioFile}`;
  const playUrl = `./#prayer-times?playAdhan=1&prayer=${prayer.key}&muazzin=${selectedMuazzinPreference || "qatami"}&t=${Date.now()}`;
  const prayerImage = `./assets/images/prayers/pre_${prayer.key}.jpg`;

  const options = {
    body: prayer.notification?.body ?? `الله أكبر، الله أكبر.. حان الآن موعد ${prayer.name} حسب توقيتك المحلي. حيّ على الصلاة، حيّ على الفلاح 🕌`,
    icon: "./assets/icon-192.png",
    badge: "./assets/icon-192.png",
    vibrate: [500, 200, 500, 200, 500, 200, 800, 400, 800, 400, 1200],
    tag: `prayer_${prayer.key}_${new Date().toISOString().slice(0, 10)}`,
    dir: prayerNotificationLanguage === "en" ? "ltr" : "rtl",
    lang: prayerNotificationLanguage,
    renotify: true,
    requireInteraction: true,
    sound: soundUrl,
    data: {
      url: playUrl,
      prayerKey: prayer.key,
      muazzin: selectedMuazzinPreference,
      defaultActionUrl: playUrl
    },
    actions: [
      { action: "play_adhan", title: prayerActionLabels[0] ?? "🔊 سماع الأذان كاملاً" },
      { action: "open", title: prayerActionLabels[1] ?? "🕌 مواقيت الصلاة" }
    ]
  };

  if (showPrayerImagesPreference) {
    options.image = prayerImage;
  }
  if (silent) {
    options.silent = true;
    delete options.vibrate;
    delete options.sound;
    options.actions = [];
    options.data = { url: "./#prayer-times" };
  }

  self.registration.showNotification(prayer.notification?.title ?? `🕌 حان الآن موعد ${prayer.name}`, options);
}

function showDeviceNotification(title, body, url, tag, image = null, language = "ar") {
  const options = {
    body: body || "تذكير بذكر الله والصلاة على النبي ﷺ 🌿",
    icon: "./assets/icon-192.png",
    badge: "./assets/icon-192.png",
    vibrate: [200, 100, 200, 100, 400],
    tag: tag || `zad_notif_${Date.now()}`,
    dir: language === "en" ? "ltr" : "rtl",
    lang: language,
    renotify: true,
    data: { url: url || "./" },
    actions: [
      { action: "open", title: language === "ar" ? "📖 فتح التطبيق" : prayerActionLabels[2] ?? "📖 فتح التطبيق" },
      { action: "close", title: language === "ar" ? "إغلاق" : prayerActionLabels[3] ?? "إغلاق" }
    ]
  };
  if (image) {
    options.image = image;
  }

  self.registration.showNotification(title || "زاد المسلم 🌿", options);
}

// التزامن الدوري للصلوات في الخلفية (Periodic Sync إذا كان مدعوماً)
self.addEventListener("periodicsync", (event) => {
  if (event.tag === "check-prayers") {
    event.waitUntil(checkUpcomingPrayersOnWakeup());
  }
});

function checkUpcomingPrayersOnWakeup() {
  const now = Date.now();
  scheduledPrayerAlarms.forEach(prayer => {
    if (prayer.key === "sunrise") return;
    const diff = Math.abs(prayer.timestamp - now);
    if (diff < 60000) {
      showPrayerNotification(prayer);
    }
  });
}

// ==========================================================================
// استقبال إشعارات الويب السحابية (Web Push Protocol / FCM)
// ==========================================================================
self.addEventListener("push", (event) => {
  let data = {
    title: "زاد المسلم - رفيق طاعاتك اليومية 🌿",
    body: "تذكير بذكر الله والطاعات والصلوات",
    icon: "./assets/icon.svg",
    badge: "./assets/icon.svg",
    data: { url: "./" }
  };

  if (event.data) {
    try {
      const parsed = event.data.json();
      data = { ...data, ...parsed };
    } catch (e) {
      data.body = event.data.text();
    }
  }

  const options = {
    body: data.body,
    icon: data.icon || "./assets/icon.svg",
    badge: data.badge || "./assets/icon.svg",
    vibrate: [300, 150, 300, 150, 450],
    data: data.data || { url: data.url || "./" },
    tag: data.tag || ("zad-broadcast-" + Date.now()),
    dir: "rtl",
    lang: "ar",
    renotify: true,
    requireInteraction: false,
    timestamp: Date.now(),
    actions: [
      { action: "open", title: "📖 فتح وقراءة" },
      { action: "close", title: "تجاهل" }
    ]
  };

  event.waitUntil(
    self.registration.showNotification(data.title || "زاد المسلم 🌿", options)
  );
});

// التفاعل عند نقر المستخدم على الإشعار
self.addEventListener("notificationclick", (event) => {
  event.notification.close();

  if (event.action === "close") return;

  let targetUrl = "./";
  const notifData = event.notification.data || {};

  if (event.action === "open") {
    targetUrl = notifData.url ? notifData.url.replace("playAdhan=1&", "") : "./#prayer-times";
  } else {
    // الضغط على الإشعار الرئيسي أو زر "play_adhan"
    targetUrl = notifData.url || "./";
  }

  event.waitUntil(
    clients.matchAll({ type: "window", includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if ("navigate" in client) {
          client.focus();
          return client.navigate(targetUrl);
        }
      }
      if (clients.openWindow) {
        return clients.openWindow(targetUrl);
      }
    })
  );
});
