/**
 * إعدادات Firebase و Web Push لتخزين ومزامنة الأدعية والإشعارات
 */

const FIREBASE_CONFIG = {
    apiKey: "AIzaSyAgp_rzi7QhFrNRHpy3D7TU0OEyrCsWjBg",
    authDomain: "sadqah-jaddi.firebaseapp.com",
    databaseURL: "https://sadqah-jaddi-default-rtdb.firebaseio.com",
    projectId: "sadqah-jaddi",
    storageBucket: "sadqah-jaddi.firebasestorage.app",
    messagingSenderId: "649618994454",
    appId: "1:649618994454:web:ebaa20bcb0722818874c37"
};

// المفتاح العام لتشفير وبث إشعارات الويب للأجهزة المقفلة (Web Push VAPID Public Key)
const ZAD_VAPID_PUBLIC_KEY = "BPm0LksyOCC3B9_6l_QqbRwwgZ2m2aX2F-SY4xd-IBzDyovvzc_f9RpjGD5H2xxZjf6IdJDSE7ZY9JaN1eXvy50";

// فحص هل تم تفعيل ووضع الإعدادات
function isFirebaseConfigured() {
    return FIREBASE_CONFIG.apiKey && FIREBASE_CONFIG.apiKey.trim() !== "" &&
           FIREBASE_CONFIG.databaseURL && FIREBASE_CONFIG.databaseURL.trim() !== "";
}

// دالة تحويل مفتاح VAPID العام إلى Uint8Array لتسجيل PushManager
function urlBase64ToUint8Array(base64String) {
    const padding = '='.repeat((4 - base64String.length % 4) % 4);
    const base64 = (base64String + padding)
        .replace(/\-/g, '+')
        .replace(/_/g, '/');

    const rawData = window.atob(base64);
    const outputArray = new Uint8Array(rawData.length);

    for (let i = 0; i < rawData.length; ++i) {
        outputArray[i] = rawData.charCodeAt(i);
    }
    return outputArray;
}

// إتاحة الكائنات والدوال صراحة على كائن window لضمان التوافق مع كافة البيئات والمكتبات
if (typeof window !== "undefined") {
    window.FIREBASE_CONFIG = FIREBASE_CONFIG;
    window.ZAD_VAPID_PUBLIC_KEY = ZAD_VAPID_PUBLIC_KEY;
    window.isFirebaseConfigured = isFirebaseConfigured;

    // تحميل Firebase بشكل غير معطّل بعد اكتمال الرسم الأول (لا يؤخر DOMContentLoaded أبداً)
    let firebaseLoadPromise = null;
    function injectScriptOnce(src) {
        return new Promise((resolve, reject) => {
            const existing = document.querySelector(`script[src="${src}"]`);
            if (existing) {
                if (existing.dataset.loaded === "1") return resolve();
                existing.addEventListener("load", () => resolve(), { once: true });
                existing.addEventListener("error", reject, { once: true });
                return;
            }
            const s = document.createElement("script");
            s.src = src;
            s.async = true;
            s.onload = () => { s.dataset.loaded = "1"; resolve(); };
            s.onerror = reject;
            document.head.appendChild(s);
        });
    }

    window.ZadLoadFirebase = function () {
        if (typeof firebase !== "undefined" && firebase.database) {
            return Promise.resolve(firebase);
        }
        if (firebaseLoadPromise) return firebaseLoadPromise;
        if (typeof navigator !== "undefined" && navigator.onLine === false) {
            return Promise.resolve(null);
        }
        firebaseLoadPromise = injectScriptOnce("https://www.gstatic.com/firebasejs/10.8.0/firebase-app-compat.js")
            .then(() => Promise.all([
                injectScriptOnce("https://www.gstatic.com/firebasejs/10.8.0/firebase-database-compat.js"),
                injectScriptOnce("https://www.gstatic.com/firebasejs/10.8.0/firebase-auth-compat.js")
            ]))
            .then(() => {
                window.dispatchEvent(new Event("zad:firebase-ready"));
                return typeof firebase !== "undefined" ? firebase : null;
            })
            .catch(() => {
                firebaseLoadPromise = null;
                return null;
            });
        return firebaseLoadPromise;
    };

    if (typeof document !== "undefined") {
        const scheduleFirebaseBoot = () => {
            const boot = () => {
                if (typeof navigator !== "undefined" && navigator.onLine === false) return;
                window.ZadLoadFirebase();
            };
            if (typeof window.requestIdleCallback === "function") {
                window.requestIdleCallback(boot, { timeout: 1200 });
            } else {
                setTimeout(boot, 350);
            }
        };
        if (document.readyState === "loading") {
            document.addEventListener("DOMContentLoaded", scheduleFirebaseBoot, { once: true });
        } else {
            scheduleFirebaseBoot();
        }
        window.addEventListener("online", () => {
            if (typeof firebase === "undefined") window.ZadLoadFirebase();
        });
    }
}
