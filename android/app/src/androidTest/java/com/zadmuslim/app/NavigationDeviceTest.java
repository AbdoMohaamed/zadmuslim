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
        // Read the rendered link's position, then send an actual Android touch.
        String selector = ".mobilebar a[href=\"" + href + "\"]";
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
        instrumentation.runOnMainSync(() -> webView = activity.getBridge().getWebView());
        until("document.readyState==='complete' && document.querySelector('.mobilebar a[href=\"services.html\"]')");
        assertEquals("true", evaluate("Boolean(document.querySelector('script[src=\"assets/js/route-loading.js?v=5\"]'))"));

        long started = SystemClock.elapsedRealtime();
        tap("services.html");
        until("location.pathname.endsWith('/services.html') && document.readyState==='complete' && document.body.classList.contains('services-hub-mode')");
        Log.i("ZadNavTest", "home-to-services-ready=" + (SystemClock.elapsedRealtime() - started) + "ms (includes instrumentation polling)");
        SystemClock.sleep(500);
        assertEquals("0", evaluate("document.querySelectorAll('#azkar-cards-container .azkar-card').length"));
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
        until("location.pathname.endsWith('/index.html') && document.readyState==='complete'");
        Log.i("ZadNavTest", "services-to-home-ready=" + (SystemClock.elapsedRealtime() - started) + "ms (includes instrumentation polling)");
        assertEquals("true", evaluate("document.querySelector('.mobilebar a[href=\"#home\"]').classList.contains('active')"));
    }
}
