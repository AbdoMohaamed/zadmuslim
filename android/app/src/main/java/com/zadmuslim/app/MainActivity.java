package com.zadmuslim.app;

import android.content.pm.PackageManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.graphics.Color;
import android.os.Build;
import android.os.Bundle;
import android.view.HapticFeedbackConstants;
import android.view.Window;
import android.webkit.JavascriptInterface;
import android.widget.Toast;
import androidx.activity.OnBackPressedCallback;
import androidx.core.app.ActivityCompat;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import androidx.core.graphics.Insets;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    private long lastBackPressAt = 0L;

    private void applyNativeSystemTheme(boolean isLight) {
        runOnUiThread(() -> {
            try {
                Window window = getWindow();
                int bgColor = isLight ? Color.parseColor("#F5FAF7") : Color.parseColor("#081C17");
                int navColor = isLight ? Color.parseColor("#FFFFFF") : Color.parseColor("#0A211A");
                window.getDecorView().setBackgroundColor(bgColor);
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.LOLLIPOP) {
                    window.setStatusBarColor(bgColor);
                    window.setNavigationBarColor(navColor);
                }
                WindowInsetsControllerCompat controller = WindowCompat.getInsetsController(window, window.getDecorView());
                if (controller != null) {
                    controller.setAppearanceLightStatusBars(isLight);
                    controller.setAppearanceLightNavigationBars(isLight);
                }
                if (bridge != null && bridge.getWebView() != null) {
                    bridge.getWebView().setBackgroundColor(bgColor);
                }
            } catch (Exception ignored) {}
        });
    }

    private class NativeUiBridge {
        @JavascriptInterface
        public void setSystemTheme(boolean isLight) {
            applyNativeSystemTheme(isLight);
        }

        @JavascriptInterface
        public void hapticTap() {
            runOnUiThread(() -> {
                try {
                    if (bridge != null && bridge.getWebView() != null) {
                        bridge.getWebView().performHapticFeedback(
                            HapticFeedbackConstants.KEYBOARD_TAP,
                            HapticFeedbackConstants.FLAG_IGNORE_GLOBAL_SETTING
                        );
                    }
                } catch (Exception ignored) {}
            });
        }
    }

    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(AdhanNativePlugin.class);
        registerPlugin(PrayerTravelPlugin.class);
        registerPlugin(BackupFilesPlugin.class);
        registerPlugin(ImageSharePlugin.class);
        registerPlugin(RadioNativePlugin.class);
        super.onCreate(savedInstanceState);
        WindowCompat.enableEdgeToEdge(getWindow());

        // Create remote push's channel independently of prayer setup or WebView execution.
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationManager manager = getSystemService(NotificationManager.class);
            if (manager != null) {
                NotificationChannel channel = new NotificationChannel(
                    AdhanAlarmReceiver.BROADCAST_CHANNEL_ID,
                    NativeLanguage.text(this, "رسائل زاد المسلم"),
                    NotificationManager.IMPORTANCE_HIGH
                );
                channel.setDescription(NativeLanguage.text(this, "الإشعارات المرسلة من إدارة زاد المسلم"));
                channel.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
                manager.createNotificationChannel(channel);
            }
        }

        // حماية رأس التطبيق من تداخل شريط حالة النظام (Status Bar & Display Cutout Insets)
        ViewCompat.setOnApplyWindowInsetsListener(findViewById(android.R.id.content), (view, windowInsets) -> {
            Insets insets = windowInsets.getInsets(WindowInsetsCompat.Type.systemBars() | WindowInsetsCompat.Type.displayCutout());
            view.setPadding(insets.left, insets.top, insets.right, insets.bottom);
            return windowInsets.inset(insets.left, insets.top, insets.right, insets.bottom);
        });

        // التعامل الذكي مع زر الرجوع وإيماءات السحب لنظام الأندرويد (Hardware Back & Predictive Back Gesture)
        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                if (bridge != null && bridge.getWebView() != null) {
                    android.webkit.WebView webView = bridge.getWebView();
                    webView.evaluateJavascript(
                        "(function(){ return (typeof window.__zadHandleBack === 'function' ? window.__zadHandleBack() : false); })()",
                        value -> {
                            if (!"true".equals(value)) {
                                if (webView.canGoBack()) {
                                    webView.goBack();
                                } else {
                                    long now = System.currentTimeMillis();
                                    if (now - lastBackPressAt > 2000L) {
                                        lastBackPressAt = now;
                                        String exitMsg = NativeLanguage.choose(
                                            MainActivity.this,
                                            "اضغط مرة أخرى للخروج من التطبيق",
                                            "Press back again to exit",
                                            "باہر نکلنے کے لیے دوبارہ دبائیں"
                                        );
                                        webView.evaluateJavascript(
                                            "(function(){ if(typeof showToast==='function'){ showToast(" + org.json.JSONObject.quote(exitMsg) + "); return true; } return false; })()",
                                            shown -> {
                                                if (!"true".equals(shown)) {
                                                    Toast.makeText(MainActivity.this, exitMsg, Toast.LENGTH_SHORT).show();
                                                }
                                            }
                                        );
                                    } else {
                                        setEnabled(false);
                                        getOnBackPressedDispatcher().onBackPressed();
                                        setEnabled(true);
                                    }
                                }
                            }
                        }
                    );
                } else {
                    setEnabled(false);
                    getOnBackPressedDispatcher().onBackPressed();
                    setEnabled(true);
                }
            }
        });

        // LocalNotifications owns the runtime permission request and its completion.

        // Retire the old polling alarm; OneSignal owns admin push delivery.
        AdhanAlarmReceiver.cancelLegacyBroadcastCheck(this);

        // تهيئة إعدادات الـ WebView لتشغيل مرئيات YouTube والوسائط المتعددة بسلاسة ودون حظر
        try {
            if (this.bridge != null && this.bridge.getWebView() != null) {
                android.webkit.WebView webView = this.bridge.getWebView();
                webView.setBackgroundColor(Color.parseColor("#081C17"));
                webView.addJavascriptInterface(new NativeUiBridge(), "ZadNativeUI");
                android.webkit.WebSettings settings = webView.getSettings();
                settings.setJavaScriptEnabled(true);
                settings.setDomStorageEnabled(true);
                settings.setDatabaseEnabled(true);
                settings.setMediaPlaybackRequiresUserGesture(false);
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.LOLLIPOP) {
                    android.webkit.CookieManager.getInstance().setAcceptThirdPartyCookies(webView, true);
                }
            }
            applyNativeSystemTheme(false);
        } catch (Exception ignored) {}
    }

    @Override
    public void onResume() {
        super.onResume();
        PrayerTravelPlugin.restore(this);
        // Recover saved schedules after returning from Android permission settings.
        BackgroundReminderReceiver.restore(this);
        AdhanNativePlugin.rescheduleAlarmsFromPrefs(this);
    }

}
