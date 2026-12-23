package com.zadmuslim.app;

import android.app.Instrumentation;
import android.content.Intent;
import android.os.SystemClock;
import android.util.Log;
import android.view.MotionEvent;
import android.webkit.WebView;
import androidx.test.platform.app.InstrumentationRegistry;
import org.json.JSONObject;
import org.json.JSONTokener;
import org.junit.Test;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicReference;
import static org.junit.Assert.*;

/** Opt-in real-device navigation smoke test. Keeps the app's existing user data. */
public class NavigationDeviceTest {
    private Instrumentation instrumentation;
    private WebView webView;

    private String evaluate(String script) throws Exception {
        CountDownLatch done = new CountDownLatch(1);
        AtomicReference<String> result = new AtomicReference<>();
        instrumentation.runOnMainSync(() -> webView.evaluateJavascript(script, value -> {
            result.set(value); done.countDown();
        }));
        assertTrue("WebView script timed out", done.await(15, TimeUnit.SECONDS));
        return result.get();
    }

    private void until(String condition) throws Exception {
        long deadline = SystemClock.elapsedRealtime() + 30000;
        do {
            if ("true".equals(evaluate("Boolean(" + condition + ")"))) return;
            SystemClock.sleep(80);
        } while (SystemClock.elapsedRealtime() < deadline);
        fail("Timed out waiting for " + condition);
    }

    private void tap(String href) throws Exception {
        tapSelector(".mobilebar a[href=\"" + href + "\"]");
    }

    private void tapSelector(String selector) throws Exception {
        // Read the rendered control's position, then send an actual Android touch.
        until("document.querySelector(" + JSONObject.quote(selector) + ")?.getClientRects().length");
        Object raw = new JSONTokener(evaluate("JSON.stringify((()=>{const el=document.querySelector(" +
            JSONObject.quote(selector) + ");const r=el.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2,width:innerWidth};})())")).nextValue();
        JSONObject point = new JSONObject((String) raw);
        int[] location = new int[2], width = new int[1];
        instrumentation.runOnMainSync(() -> { webView.getLocationOnScreen(location); width[0] = webView.getWidth(); });
        float scale = (float) (width[0] / point.getDouble("width"));
        float x = location[0] + (float) point.getDouble("x") * scale;
        float y = location[1] + (float) point.getDouble("y") * scale;
        long now = SystemClock.uptimeMillis();
        MotionEvent down = MotionEvent.obtain(now, now, MotionEvent.ACTION_DOWN, x, y, 0);
        MotionEvent up = MotionEvent.obtain(now, now + 35, MotionEvent.ACTION_UP, x, y, 0);
        try { instrumentation.sendPointerSync(down); instrumentation.sendPointerSync(up); }
        finally { down.recycle(); up.recycle(); }
    }

    private void checkDirectory() throws Exception {
        evaluate("window.scrollTo({top:0,behavior:'instant'})");
        SystemClock.sleep(350);
        until("document.querySelector('link[href*=\"services-personal.css?v=\"]')");
        Log.i("ZadNavTest", "Viewport " + evaluate("[innerWidth,innerHeight,devicePixelRatio,document.documentElement.lang]"));
        assertEquals("true", evaluate("document.documentElement.scrollWidth<=innerWidth && document.querySelector('#radio-fab-btn').getClientRects().length===1"));
        assertEquals("6", evaluate("[...document.querySelectorAll('.services-quick-chip')].filter(b=>{const r=b.getBoundingClientRect();return r.width>=44 && r.height>=44 && r.left>=0 && r.right<=innerWidth}).length"));
        tapSelector("#radio-fab-btn");
        until("document.querySelector('#radio-panel.open')");
        tapSelector("#btn-close-radio");
        until("!document.querySelector('#radio-panel.open')");
        evaluate("const field=document.getElementById('servicesSearch');field.value='القبلة';field.dispatchEvent(new Event('input',{bubbles:true}))");
        until("document.querySelector('.service-card[href=\"#qibla-section\"]').offsetWidth && !document.querySelector('.service-card[href=\"#azkar\"]').offsetWidth");
        tapSelector("#services-clear-search");
        until("!document.getElementById('servicesSearch').value");
        evaluate("document.activeElement.blur();window.scrollTo({top:0,behavior:'instant'})");
        SystemClock.sleep(500);
        tapSelector("[data-quick-target='#quran-khatma?tab=mushaf']");
        until("document.querySelector('#quran-khatma.active-service-view .quran-tab-btn.active[data-tab=mushaf]')");
        SystemClock.sleep(350);
        tapSelector(".quran-tab-btn[data-tab=khatma]");
        until("location.hash==='#quran-khatma?tab=khatma' && document.querySelector('.quran-tab-btn.active[data-tab=khatma]')");
        String fav = "#btnServiceFocusFav";
        String pinned = "document.querySelector('.service-card[href=\"#quran-khatma?tab=khatma\"]').parentElement.querySelector('.service-favorite').getAttribute('aria-pressed')";
        String before = evaluate(pinned);
        if ("\"false\"".equals(before) && "true".equals(evaluate("document.querySelectorAll('.service-favorite[aria-pressed=true]').length<4"))) {
            try {
                tapSelector(fav);
                until(pinned + "==='true'");
                Log.i("ZadNavTest", "Khatma favorite verified");
            } finally {
                if (!before.equals(evaluate(pinned))) tapSelector(fav);
                until(pinned + "==='false'");
            }
        }
        tapSelector("#btnServiceFocusBack");
        until("!location.hash && document.body.classList.contains('services-hub-mode')");
        SystemClock.sleep(400);
        tapSelector("[data-quick-target='#azkar?tab=sleep']");
        until("document.querySelector('#tab-sleep.active')");
        evaluate("document.getElementById('tab-hisn-situations').scrollIntoView({block:'nearest',inline:'center',behavior:'instant'})");
        SystemClock.sleep(400);
        tapSelector("#tab-hisn-situations");
        until("location.hash==='#azkar?tab=situations' && document.getElementById('serviceFocusTitle').textContent===document.querySelector('#tab-hisn-situations span').textContent");
        instrumentation.sendKeyDownUpSync(android.view.KeyEvent.KEYCODE_BACK);
        until("!location.hash && document.body.classList.contains('services-hub-mode')");
        Log.i("ZadNavTest", "Directory checks passed");
    }

    private void checkRadioContinuity() throws Exception {
        // Use the real web transport and a bundled file even on an offline handset.
        evaluate("window.probeAudio=document.getElementById('live-radio-audio');" +
            "probeAudio.muted=true;window.probePlayer=new ZadRadioPlayer(probeAudio);" +
            "ZadRadioHost.attach(probePlayer);probePlayer.select({offline:true,url:new URL('assets/audio/adhan/qatami.mp3',location.href).href},true)");
        try {
            until("probeAudio.currentTime>0.4 && !probeAudio.paused");
            evaluate("window.probeBreaks=[];for(const type of ['pause','emptied','loadstart','ended'])probeAudio.addEventListener(type,()=>probeBreaks.push(type))");
            double before=Double.parseDouble(evaluate("probeAudio.currentTime"));
            tap("services.html");
            until("document.getElementById('zad-radio-page')?.contentDocument?.querySelector('#services-directory') && document.getElementById('zad-radio-page').contentDocument.readyState==='complete'");
            assertEquals("true", evaluate("document.getElementById('zad-radio-page').contentWindow.ZadRadioEmbedded && !document.getElementById('zad-radio-page').contentDocument.querySelector('#live-radio-widget')"));
            tapSelector("#radio-fab-btn");
            until("document.querySelector('#radio-panel.open')");
            tapSelector("#btn-close-radio");
            until("!document.querySelector('#radio-panel.open')");
            evaluate("document.getElementById('zad-radio-page').contentDocument.querySelector('.mobilebar a[href=\"index.html#home\"]').click()");
            until("!document.getElementById('zad-radio-page')");
            double after=Double.parseDouble(evaluate("probeAudio.currentTime"));
            Log.i("ZadNavTest","Radio seconds "+before+" -> "+after+" breaks="+evaluate("probeBreaks"));
            assertTrue(after>before);
            assertEquals("[]",evaluate("probeBreaks"));
            assertEquals("true",evaluate("probeAudio===document.getElementById('live-radio-audio') && !probeAudio.paused"));
        } finally {
            evaluate("window.probePlayer?.stop()");
        }
    }

    private void tab(String href, String condition) throws Exception {
        evaluate("window.__zadNavProbe=null;document.querySelector('.mobilebar').addEventListener('click',()=>{const start=performance.now();requestAnimationFrame(()=>requestAnimationFrame(()=>{window.__zadNavProbe=performance.now()-start;}));},{once:true,capture:true});");
        tap(href);
        until(condition + " && typeof window.__zadNavProbe==='number'");
        double milliseconds = Double.parseDouble(evaluate("window.__zadNavProbe"));
        Log.i("ZadNavTest", href + " click-to-two-animation-frames=" + milliseconds + "ms");
        assertTrue("Navigation exceeded 2 seconds: " + href, milliseconds < 2000);
        assertEquals("1", evaluate("document.querySelectorAll('.mobilebar a.active').length"));
    }

    @Test public void realTouchesSwitchTabsAndBackWithoutReloadingServices() throws Exception {
        org.junit.Assume.assumeTrue("true".equals(InstrumentationRegistry.getArguments().getString("navigation")));
        instrumentation = InstrumentationRegistry.getInstrumentation();
        Intent intent = new Intent(instrumentation.getTargetContext(), MainActivity.class);
        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        MainActivity activity = (MainActivity) instrumentation.startActivitySync(intent);
        instrumentation.runOnMainSync(() -> {
            activity.getWindow().addFlags(android.view.WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
            webView = activity.getBridge().getWebView();
        });
        until("document.readyState==='complete' && document.querySelector('.mobilebar a[href=\"services.html\"]')");
        assertEquals("true", evaluate("Boolean(document.querySelector('script[src=\"assets/js/route-loading.js?v=5\"]'))"));

        long started = SystemClock.elapsedRealtime();
        evaluate("document.querySelector('.brand-intro-close')?.click()");
        SystemClock.sleep(400);
        if ("true".equals(InstrumentationRegistry.getArguments().getString("radio"))) {
            checkRadioContinuity();
            return;
        }
        tap("services.html");
        SystemClock.sleep(350); // Allow the old JS context to detach before polling the new page.
        until("location.pathname.endsWith('/services.html') && document.readyState==='complete' && document.body.classList.contains('services-hub-mode')");
        Log.i("ZadNavTest", "home-to-services-ready=" + (SystemClock.elapsedRealtime() - started) + "ms (includes instrumentation polling)");
        SystemClock.sleep(500);
        assertEquals("0", evaluate("document.querySelectorAll('#azkar-cards-container .azkar-card').length"));
        if ("true".equals(InstrumentationRegistry.getArguments().getString("directory"))) {
            checkDirectory();
            return;
        }
        evaluate("window.__zadDocumentMarker='navigation-device-test'");
        String historyLength = evaluate("history.length");
        tab("#daily-wird", "location.hash==='#daily-wird' && document.querySelector('#daily-wird.active-service-view')");
        tab("#islamic-media", "location.hash==='#islamic-media' && document.querySelector('#islamic-media.active-service-view')");
        tab("services.html", "!location.hash && document.body.classList.contains('services-hub-mode')");
        for (int i = 0; i < 3; i++) { tap("#daily-wird"); tap("#islamic-media"); tap("services.html"); }
        tap("#daily-wird");
        until("location.hash==='#daily-wird' && document.querySelector('.mobilebar a.active').getAttribute('href')==='#daily-wird'");
        assertEquals(historyLength, evaluate("history.length"));
        assertEquals("\"navigation-device-test\"", evaluate("window.__zadDocumentMarker"));
        assertEquals("1", evaluate("document.querySelectorAll('.active-service-view').length"));
        instrumentation.sendKeyDownUpSync(android.view.KeyEvent.KEYCODE_BACK);
        until("document.body.classList.contains('services-hub-mode') && !location.hash");
        started = SystemClock.elapsedRealtime();
        tap("index.html#home");
        SystemClock.sleep(350);
        until("location.pathname.endsWith('/index.html') && document.readyState==='complete'");
        Log.i("ZadNavTest", "services-to-home-ready=" + (SystemClock.elapsedRealtime() - started) + "ms (includes instrumentation polling)");
        assertEquals("true", evaluate("document.querySelector('.mobilebar a[href=\"#home\"]').classList.contains('active')"));
    }
}
