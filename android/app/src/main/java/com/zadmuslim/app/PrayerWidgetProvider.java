package com.zadmuslim.app;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.location.Address;
import android.location.Geocoder;
import android.os.Build;
import android.os.Bundle;
import android.util.Log;
import android.widget.RemoteViews;

import org.json.JSONObject;

import java.util.Calendar;
import java.util.List;
import java.util.Locale;

/**
 * PrayerWidgetProvider.java
 * ويدجت الشاشة الرئيسية وشاشة القفل لتطبيق زاد المسلم (Android Home Screen Widget)
 * يعرض الصلاة القادمة، العد التنازلي المتبقي، شريط الصلوات الخمس، والتاريخ والذكر اليومي
 */
public class PrayerWidgetProvider extends AppWidgetProvider {
    private static final String TAG = "PrayerWidgetProvider";
    public static final String ACTION_UPDATE_PRAYER_WIDGET = "com.zadmuslim.app.ACTION_UPDATE_PRAYER_WIDGET";
    private static final String PREFS_NAME = "zad_adhan_native_prefs";

    // باقة مختارة من الأذكار والآيات القرآنية المطمئنة للقلب تتناوب دورياً
    private static final String[] SPIRITUAL_REMINDERS = {
            "«أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ» 🌿",
            "«وَاسْتَعِينُوا بِالصَّبْرِ وَالصَّلَاةِ» 🕋",
            "«رَبِّ اجْعَلْنِي مُقِيمَ الصَّلَاةِ وَمِن ذُرِّيَّتِي» 🤲",
            "اللهم صلِّ وسلِّم وبارك على نبينا محمد ﷺ",
            "سُبْحَانَ اللَّهِ وَبِحَمْدِهِ ، سُبْحَانَ اللَّهِ الْعَظِيمِ 🕊️",
            "لَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ الْعَلِيِّ الْعَظِيمِ ✨",
            "أَسْتَغْفِرُ اللَّهَ الْعَظِيمَ وَأَتُوبُ إِلَيْهِ 🤍",
            "«إِنَّ الصَّلَاةَ كَانَتْ عَلَى الْمُؤْمِنِينَ كِتَابًا مَّوْقُوتًا» 🕌"
    };

    @Override
    public void onUpdate(Context context, AppWidgetManager appWidgetManager, int[] appWidgetIds) {
        for (int widgetId : appWidgetIds) {
            updateWidget(context, appWidgetManager, widgetId);
        }
    }

    @Override
    public void onAppWidgetOptionsChanged(Context context, AppWidgetManager appWidgetManager, int appWidgetId, Bundle newOptions) {
        super.onAppWidgetOptionsChanged(context, appWidgetManager, appWidgetId, newOptions);
        updateWidget(context, appWidgetManager, appWidgetId);
    }

    @Override
    public void onReceive(Context context, Intent intent) {
        super.onReceive(context, intent);
        String action = intent.getAction();
        if (ACTION_UPDATE_PRAYER_WIDGET.equals(action)
                || Intent.ACTION_TIME_CHANGED.equals(action)
                || Intent.ACTION_TIMEZONE_CHANGED.equals(action)
                || Intent.ACTION_DATE_CHANGED.equals(action)) {
            updateAllWidgets(context);
        }
    }

    public static void updateAllWidgets(Context context) {
        try {
            AppWidgetManager manager = AppWidgetManager.getInstance(context);
            for (Class<?> provider : new Class<?>[]{PrayerWidgetProvider.class, PrayerWidgetNightProvider.class, PrayerWidgetIvoryProvider.class, PrayerWidgetHorizonProvider.class, PrayerWidgetArchProvider.class}) {
            ComponentName widgetComponent = new ComponentName(context, provider);
            int[] widgetIds = manager.getAppWidgetIds(widgetComponent);
            if (widgetIds != null && widgetIds.length > 0) {
                for (int id : widgetIds) {
                    updateWidget(context, manager, id);
                }
            }
            }
        } catch (Exception e) {
            Log.e(TAG, "Error updating all prayer widgets: ", e);
        }
    }

    public static void updateWidget(Context context, AppWidgetManager appWidgetManager, int widgetId) {
        try {
            android.appwidget.AppWidgetProviderInfo info = appWidgetManager.getAppWidgetInfo(widgetId);
            int layout = info != null ? info.initialLayout : R.layout.prayer_widget_layout;
            RemoteViews views = new RemoteViews(context.getPackageName(), layout);
            views.setInt(R.id.widget_root, "setLayoutDirection", "en".equals(NativeLanguage.language(context)) ? 0 : 1);
            if (layout != R.layout.prayer_widget_wide) views.setTextViewText(R.id.widget_label_next, NativeLanguage.text(context, "الصلاة القادمة"));
            int[] labelIds = {R.id.widget_label_fajr, R.id.widget_label_dhuhr, R.id.widget_label_asr, R.id.widget_label_maghrib, R.id.widget_label_isha};
            String[] labelNames = {"الفجر", "الظهر", "العصر", "المغرب", "العشاء"};
            for (int i=0; i<labelIds.length; i++) views.setTextViewText(labelIds[i], NativeLanguage.text(context, labelNames[i]));

            // 1. فتح التطبيق عند النقر على الويدجت
            Intent appIntent = new Intent(context, MainActivity.class);
            appIntent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
            int flags = PendingIntent.FLAG_UPDATE_CURRENT;
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                flags |= PendingIntent.FLAG_IMMUTABLE;
            }
            PendingIntent pendingApp = PendingIntent.getActivity(context, 0, appIntent, flags);
            views.setOnClickPendingIntent(R.id.widget_root, pendingApp);

            // 2. زر التحديث اليدوي السريع
            Intent refreshIntent = new Intent(context, PrayerWidgetProvider.class);
            refreshIntent.setAction(ACTION_UPDATE_PRAYER_WIDGET);
            PendingIntent pendingRefresh = PendingIntent.getBroadcast(context, 1001, refreshIntent, flags);
            views.setOnClickPendingIntent(R.id.widget_btn_refresh, pendingRefresh);

            // 3. قراءة البيانات المحفوظة لمواقيت الصلاة والتاريخ
            SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
            String timingsJson = prefs.getString("last_timings_json", null);
            String displayCity = resolveWidgetCity(context, prefs);
            views.setTextViewText(R.id.widget_city, NativeLanguage.text(context, displayCity));
            String savedHijri = sanitizeHijriDate(prefs.getString("widget_hijri_date", null));
            String savedGregorian = sanitizeGregorianDate(prefs.getString("widget_gregorian_date", null));

            if (savedHijri.isEmpty()) {
                savedHijri = getNativeHijriDate();
            }
            if (savedGregorian.isEmpty()) {
                savedGregorian = getNativeGregorianDate();
            }

            views.setTextViewText(R.id.widget_txt_hijri_date, NativeLanguage.text(context, savedHijri));
            views.setTextViewText(R.id.widget_txt_gregorian_date, NativeLanguage.text(context, savedGregorian));

            // اختيار ذكر / آية دورية بحسب ساعة اليوم
            Calendar nowCal = Calendar.getInstance();
            int dhikrIndex = nowCal.get(Calendar.HOUR_OF_DAY) % SPIRITUAL_REMINDERS.length;
            views.setTextViewText(R.id.widget_txt_dhikr, SPIRITUAL_REMINDERS[dhikrIndex]);

            if (hasCompleteTimings(timingsJson)) {
                JSONObject json = new JSONObject(timingsJson);

                String fajrTime = formatPrayerTime12H(getPrayerTimeRaw(json, "Fajr", "fajr", "05:00"));
                String dhuhrTime = formatPrayerTime12H(getPrayerTimeRaw(json, "Dhuhr", "dhuhr", "12:00"));
                String asrTime = formatPrayerTime12H(getPrayerTimeRaw(json, "Asr", "asr", "15:30"));
                String maghribTime = formatPrayerTime12H(getPrayerTimeRaw(json, "Maghrib", "maghrib", "18:00"));
                String ishaTime = formatPrayerTime12H(getPrayerTimeRaw(json, "Isha", "isha", "19:30"));

                views.setTextViewText(R.id.widget_time_fajr, NativeLanguage.text(context, fajrTime));
                views.setTextViewText(R.id.widget_time_dhuhr, NativeLanguage.text(context, dhuhrTime));
                views.setTextViewText(R.id.widget_time_asr, NativeLanguage.text(context, asrTime));
                views.setTextViewText(R.id.widget_time_maghrib, NativeLanguage.text(context, maghribTime));
                views.setTextViewText(R.id.widget_time_isha, NativeLanguage.text(context, ishaTime));

                // حساب الصلاة القادمة والوقت المتبقي
                attachIqama(json, prefs);
                PrayerCalculation calc = calculateNextPrayer(json);
                scheduleWidgetTransition(context, calc);
                if (calc.iqama && layout != R.layout.prayer_widget_wide)
                    views.setTextViewText(R.id.widget_label_next, NativeLanguage.text(context,"الإقامة"));
                views.setTextViewText(R.id.widget_txt_next_prayer_name, NativeLanguage.text(context, calc.prayerName));
                views.setTextViewText(R.id.widget_txt_next_prayer_time, NativeLanguage.text(context, calc.prayerTime12H));
                views.setTextViewText(R.id.widget_txt_countdown, NativeLanguage.text(context, calc.countdownText));

                // إبراز عمود الصلاة القادمة بلون متناسق حسب تصميم الويدجت (عاجي فاتح أو زمردي ليلي)
                boolean isIvory = (layout == R.layout.prayer_widget_center);
                resetPrayerColumnBackgrounds(views, isIvory);
                highlightActivePrayerColumn(views, calc.prayerKey, isIvory);
            } else {
                views.setTextViewText(R.id.widget_txt_next_prayer_name, NativeLanguage.text(context, "افتح التطبيق لضبط المدينة"));
                views.setTextViewText(R.id.widget_txt_next_prayer_time, "--:--");
                views.setTextViewText(R.id.widget_txt_countdown, NativeLanguage.text(context, "اضغط للإعداد"));
                resetPrayerColumnBackgrounds(views, layout == R.layout.prayer_widget_center);
            }

            appWidgetManager.updateAppWidget(widgetId, views);
        } catch (Exception e) {
            Log.e(TAG, "Failed to render prayer widget: ", e);
        }
    }

    private static boolean hasCompleteTimings(String value) {
        try {
            JSONObject json = new JSONObject(value);
            for (String key : new String[]{"Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"}) {
                String raw = getPrayerTimeRaw(json, key, key.toLowerCase(Locale.US), "");
                if (!raw.matches("(?:[01]?\\d|2[0-3]):[0-5]\\d(?:\\s.*)?")) return false;
            }
            return true;
        } catch (Exception ignored) { return false; }
    }

    private static String getPrayerTimeRaw(JSONObject json, String keyCap, String keyLower, String def) {
        String val = json.optString(keyCap, "");
        if (val.isEmpty()) val = json.optString(keyLower, def);
        return val;
    }

    private static void resetPrayerColumnBackgrounds(RemoteViews views, boolean isIvory) {
        int normalBg = isIvory ? R.drawable.widget_prayer_col_ivory_normal : R.drawable.widget_prayer_col_normal;
        int normalLabelColor = isIvory ? 0xFF6B532C : 0xFFBBD1C6;
        int normalTimeColor = isIvory ? 0xFF073F35 : 0xFFFFFFFF;

        views.setInt(R.id.col_fajr, "setBackgroundResource", normalBg);
        views.setTextColor(R.id.widget_label_fajr, normalLabelColor);
        views.setTextColor(R.id.widget_time_fajr, normalTimeColor);

        views.setInt(R.id.col_dhuhr, "setBackgroundResource", normalBg);
        views.setTextColor(R.id.widget_label_dhuhr, normalLabelColor);
        views.setTextColor(R.id.widget_time_dhuhr, normalTimeColor);

        views.setInt(R.id.col_asr, "setBackgroundResource", normalBg);
        views.setTextColor(R.id.widget_label_asr, normalLabelColor);
        views.setTextColor(R.id.widget_time_asr, normalTimeColor);

        views.setInt(R.id.col_maghrib, "setBackgroundResource", normalBg);
        views.setTextColor(R.id.widget_label_maghrib, normalLabelColor);
        views.setTextColor(R.id.widget_time_maghrib, normalTimeColor);

        views.setInt(R.id.col_isha, "setBackgroundResource", normalBg);
        views.setTextColor(R.id.widget_label_isha, normalLabelColor);
        views.setTextColor(R.id.widget_time_isha, normalTimeColor);
    }

    private static void highlightActivePrayerColumn(RemoteViews views, String prayerKey, boolean isIvory) {
        int activeBg = isIvory ? R.drawable.widget_prayer_col_ivory_active : R.drawable.widget_prayer_col_active;
        int activeLabelColor = isIvory ? 0xFFFFE699 : 0xFFF5C644;
        int activeTimeColor = isIvory ? 0xFFFFFFFF : 0xFFFFE699;

        if ("fajr".equalsIgnoreCase(prayerKey)) {
            views.setInt(R.id.col_fajr, "setBackgroundResource", activeBg);
            views.setTextColor(R.id.widget_label_fajr, activeLabelColor);
            views.setTextColor(R.id.widget_time_fajr, activeTimeColor);
        } else if ("dhuhr".equalsIgnoreCase(prayerKey)) {
            views.setInt(R.id.col_dhuhr, "setBackgroundResource", activeBg);
            views.setTextColor(R.id.widget_label_dhuhr, activeLabelColor);
            views.setTextColor(R.id.widget_time_dhuhr, activeTimeColor);
        } else if ("asr".equalsIgnoreCase(prayerKey)) {
            views.setInt(R.id.col_asr, "setBackgroundResource", activeBg);
            views.setTextColor(R.id.widget_label_asr, activeLabelColor);
            views.setTextColor(R.id.widget_time_asr, activeTimeColor);
        } else if ("maghrib".equalsIgnoreCase(prayerKey)) {
            views.setInt(R.id.col_maghrib, "setBackgroundResource", activeBg);
            views.setTextColor(R.id.widget_label_maghrib, activeLabelColor);
            views.setTextColor(R.id.widget_time_maghrib, activeTimeColor);
        } else if ("isha".equalsIgnoreCase(prayerKey)) {
            views.setInt(R.id.col_isha, "setBackgroundResource", activeBg);
            views.setTextColor(R.id.widget_label_isha, activeLabelColor);
            views.setTextColor(R.id.widget_time_isha, activeTimeColor);
        }
    }

    public static String formatPrayerTime12H(String raw) {
        if (raw == null || raw.isEmpty()) return "--:--";
        try {
            String clean = raw.split(" ")[0].trim();
            String[] parts = clean.split(":");
            if (parts.length >= 2) {
                int h = Integer.parseInt(parts[0]);
                int m = Integer.parseInt(parts[1]);
                String period = (h >= 12) ? "م" : "ص";
                int h12 = h % 12;
                if (h12 == 0) h12 = 12;
                return String.format(Locale.US, "%02d:%02d %s", h12, m, period);
            }
        } catch (Exception e) {}
        return raw;
    }

    // Only installed widgets need updates. One non-waking alarm serves all layouts.
    private static void scheduleWidgetTransition(Context context, PrayerCalculation calc) {
        if (calc.transitionAt <= System.currentTimeMillis()) return;
        android.app.AlarmManager alarms = context.getSystemService(android.app.AlarmManager.class);
        if (alarms == null) return;
        Intent intent = new Intent(context, PrayerWidgetProvider.class).setAction(ACTION_UPDATE_PRAYER_WIDGET);
        PendingIntent pending = PendingIntent.getBroadcast(context, 41012, intent,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        long at = calc.transitionAt;
        if (calc.iqama) {
            long left = at - System.currentTimeMillis();
            if (left > 60000) at -= ((left - 1) / 60000) * 60000;
        }
        try {
            if (Build.VERSION.SDK_INT < 31 || alarms.canScheduleExactAlarms()) {
                alarms.setExact(android.app.AlarmManager.RTC, at, pending);
            } else {
                alarms.set(android.app.AlarmManager.RTC, at, pending);
            }
        } catch (SecurityException denied) {
            alarms.set(android.app.AlarmManager.RTC, at, pending);
        }
    }

    // Renewed native timetables replace the clocks, but keep mosque preferences.
    static void attachIqama(JSONObject json, android.content.SharedPreferences prefs) {
        try {
            if (!json.has("iqama")) json.put("iqama", new JSONObject(prefs.getString("iqama_minutes","{}")));
            if (!json.has("iqamaZone")) json.put("iqamaZone", prefs.getString("iqama_zone",""));
        } catch (org.json.JSONException ignored) {}
    }

    public static class PrayerCalculation {
        public boolean iqama;
        public long transitionAt;
        public String prayerKey;
        public String prayerName;
        public String prayerTime12H;
        public String countdownText;
    }

    public static PrayerCalculation calculateNextPrayer(JSONObject json) {
        PrayerCalculation res = new PrayerCalculation();
        try {
            String[] keys = {"fajr", "dhuhr", "asr", "maghrib", "isha"};
            String[] names = {"صلاة الفجر", "صلاة الظهر", "صلاة العصر", "صلاة المغرب", "صلاة العشاء"};
            String[] jsonKeys = {"Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"};

            Calendar now = Calendar.getInstance();
            long nowMs = now.getTimeInMillis();
            JSONObject instants = json.optJSONObject("instants");

            Calendar nextCal = null;
            int foundIdx = -1;
            String nextClock = null;

            JSONObject plan = json.optJSONObject("iqama");
            String zone = json.optString("iqamaZone");
            Calendar city = Calendar.getInstance(zone.isEmpty() ? now.getTimeZone() : java.util.TimeZone.getTimeZone(zone));
            long nextAdhan = Long.MAX_VALUE;
            for (int i = keys.length - 1; plan != null && i >= 0; i--) {
                String raw = getPrayerTimeRaw(json, jsonKeys[i], keys[i], "");
                String[] parts = raw.split(" ")[0].split(":");
                if (parts.length < 2) continue;
                int hour = Integer.parseInt(parts[0]), minute = Integer.parseInt(parts[1]);
                city.setTimeInMillis(nowMs);
                city.set(Calendar.HOUR_OF_DAY, hour);
                city.set(Calendar.MINUTE, minute);
                city.set(Calendar.SECOND, 0);
                city.set(Calendar.MILLISECOND, 0);
                long start = instants == null ? city.getTimeInMillis() : instants.optLong(jsonKeys[i],city.getTimeInMillis());
                if (start > nowMs) {
                    nextAdhan = start;
                    continue;
                }
                city.setTimeInMillis(start);
                int offset = plan.optInt(jsonKeys[i],0);
                long remaining = start + offset * 60000L - nowMs;
                if (offset < 1 || offset > 120 || remaining <= 0 || nowMs + remaining >= nextAdhan ||
                    (i == 1 && city.get(Calendar.DAY_OF_WEEK) == Calendar.FRIDAY)) break;
                int clock = (hour*60 + minute + offset) % 1440;
                res.iqama = true;
                res.transitionAt = nowMs + remaining;
                res.prayerKey = keys[i];
                res.prayerName = "إقامة " + names[i];
                res.prayerTime12H = formatPrayerTime12H(String.format(java.util.Locale.US,"%02d:%02d",clock/60,clock%60));
                res.countdownText = "متبقي " + ((remaining+59999)/60000) + " دقيقة";
                return res;
            }

            // 2. البحث عن الصلاة القادمة اليوم
            for (int i = 0; i < keys.length; i++) {
                String raw = getPrayerTimeRaw(json, jsonKeys[i], keys[i], "");
                if (raw.isEmpty()) continue;
                String clean = raw.split(" ")[0];
                String[] p = clean.split(":");
                if (p.length < 2) continue;

                Calendar cal = (Calendar) now.clone();
                cal.set(Calendar.HOUR_OF_DAY, Integer.parseInt(p[0]));
                cal.set(Calendar.MINUTE, Integer.parseInt(p[1]));
                cal.set(Calendar.SECOND, 0);
                cal.set(Calendar.MILLISECOND, 0);
                if (instants != null && instants.has(jsonKeys[i])) {
                    cal.setTimeInMillis(instants.optLong(jsonKeys[i], cal.getTimeInMillis()));
                }

                if (cal.getTimeInMillis() > nowMs) {
                    nextCal = cal;
                    foundIdx = i;
                    break;
                }
            }

            // 3. إذا انتهت صلوات اليوم بعد العشاء، الصلاة القادمة هي فجر الغد
            if (foundIdx == -1) {
                long tomorrowFajr = instants == null ? 0 : instants.optLong("TomorrowFajr");
                if (tomorrowFajr > nowMs) {
                    foundIdx = 0;
                    nextCal = (Calendar) now.clone();
                    nextCal.setTimeInMillis(tomorrowFajr);
                    nextClock = json.optString("tomorrowFajrTime");
                } else if (instants != null) {
                    res.prayerKey = "";
                    res.prayerName = "";
                    res.prayerTime12H = "--:--";
                    res.countdownText = "";
                    return res;
                }
            }
            if (foundIdx == -1) {
                foundIdx = 0; // Fajr
                String raw = getPrayerTimeRaw(json, "Fajr", "fajr", "05:00");
                String clean = raw.split(" ")[0];
                String[] p = clean.split(":");
                Calendar cal = (Calendar) now.clone();
                cal.add(Calendar.DAY_OF_YEAR, 1);
                cal.set(Calendar.HOUR_OF_DAY, Integer.parseInt(p[0]));
                cal.set(Calendar.MINUTE, Integer.parseInt(p[1]));
                cal.set(Calendar.SECOND, 0);
                cal.set(Calendar.MILLISECOND, 0);
                nextCal = cal;
            }

            res.prayerKey = keys[foundIdx];
            res.prayerName = names[foundIdx];
            String targetRaw = nextClock != null ? nextClock : getPrayerTimeRaw(json, jsonKeys[foundIdx], keys[foundIdx], "");
            res.prayerTime12H = formatPrayerTime12H(targetRaw);

            res.transitionAt = nextCal.getTimeInMillis();
            long diffMs = res.transitionAt - nowMs;
            long diffMins = Math.max(1, diffMs / (60 * 1000L));
            long hours = diffMins / 60;
            long mins = diffMins % 60;

            if (hours > 0) {
                res.countdownText = "متبقي " + hours + " س و " + mins + " د";
            } else {
                res.countdownText = "متبقي " + mins + " دقيقة";
            }

        } catch (Exception e) {
            res.prayerKey = "fajr";
            res.prayerName = "مواقيت الصلاة";
            res.prayerTime12H = "--:--";
            res.countdownText = "افتح التطبيق لتحديث المواقيت";
        }
        return res;
    }

    public static String sanitizeHijriDate(String raw) {
        if (raw == null) return "";
        String text = raw.trim();
        if (text.isEmpty()) return "";
        if (text.contains("AH") || text.contains("ھ")) return text;
        String stripped = text.replaceAll("(?:\\s*هـ\\.?|\\s+ه\\.?)+$", "").trim();
        return stripped.isEmpty() ? "" : (stripped + " هـ");
    }

    private static String sanitizeGregorianDate(String raw) {
        if (raw == null) return "";
        String text = raw.trim();
        if (text.isEmpty()) return "";
        if (text.contains("CE") || text.contains("AD")) return text;
        String stripped = text.replaceAll("(?:\\s+م\\.?)+$", "").trim();
        return stripped.isEmpty() ? "" : (stripped + " م");
    }

    private static volatile String lastGeocodeAttemptKey = "";

    private static boolean isGenericLocationLabel(String city) {
        if (city == null) return true;
        String c = city.trim();
        return c.isEmpty()
                || "موقعك الحالي".equals(c)
                || "موقعي".equals(c)
                || "موقعي الحالي (GPS)".equals(c)
                || "موقعي المحفوظ (GPS)".equals(c)
                || "الموقع الحالي (GPS)".equals(c)
                || "Your location".equalsIgnoreCase(c)
                || "Current location".equalsIgnoreCase(c)
                || "آپ کا مقام".equals(c);
    }

    private static final Object[][] OFFLINE_CITIES = {
        {"مكة المكرمة", 21.4225, 39.8262}, {"المدينة المنورة", 24.4672, 39.6112},
        {"الرياض", 24.7136, 46.6753}, {"جدة", 21.4858, 39.1925},
        {"الدمام", 26.4207, 50.0888}, {"الطائف", 21.2703, 40.4158},
        {"أبها", 18.2164, 42.5053}, {"تبوك", 28.3838, 36.5550},
        {"بريدة", 26.3260, 43.9750}, {"حائل", 27.5114, 41.7208},
        {"القاهرة", 30.0444, 31.2357}, {"الجيزة", 30.0131, 31.2089},
        {"الإسكندرية", 31.2001, 29.9187}, {"المنصورة", 31.0409, 31.3785},
        {"طنطا", 30.7865, 31.0004}, {"الزقازيق", 30.5877, 31.5020},
        {"بورسعيد", 31.2653, 32.3019}, {"السويس", 29.9668, 32.5498},
        {"أسيوط", 27.1809, 31.1837}, {"الأقصر", 25.6872, 32.6396},
        {"أسوان", 24.0889, 32.8998}, {"شرم الشيخ", 27.9158, 34.3300},
        {"دبي", 25.2048, 55.2708}, {"أبوظبي", 24.4539, 54.3773},
        {"الشارقة", 25.3463, 55.4209}, {"الدوحة", 25.2854, 51.5310},
        {"الكويت", 29.3759, 47.9774}, {"المنامة", 26.2285, 50.5860},
        {"مسقط", 23.5880, 58.3829}, {"عمّان", 31.9454, 35.9284},
        {"القدس", 31.7683, 35.2137}, {"بيروت", 33.8938, 35.5018},
        {"دمشق", 33.5138, 36.2765}, {"بغداد", 33.3152, 44.3661},
        {"صنعاء", 15.3694, 44.1910}, {"الدار البيضاء", 33.5731, -7.5898},
        {"الرباط", 34.0209, -6.8416}, {"الجزائر", 36.7538, 3.0588},
        {"تونس", 36.8065, 10.1815}, {"طرابلس", 32.8872, 13.1913},
        {"الخرطوم", 15.5007, 32.5599}, {"إسطنبول", 41.0082, 28.9784},
        {"لندن", 51.5074, -0.1278}, {"باريس", 48.8566, 2.3522},
        {"كوالالمبور", 3.1390, 101.6869}, {"جاكرتا", -6.2088, 106.8456}
    };

    private static String nearestOfflineCity(double lat, double lon) {
        String best = "";
        double bestKm = Double.MAX_VALUE;
        for (Object[] c : OFFLINE_CITIES) {
            double cLat = (Double) c[1];
            double cLon = (Double) c[2];
            double dLat = Math.toRadians(cLat - lat);
            double dLon = Math.toRadians(cLon - lon);
            double a = Math.sin(dLat / 2) * Math.sin(dLat / 2)
                    + Math.cos(Math.toRadians(lat)) * Math.cos(Math.toRadians(cLat))
                    * Math.sin(dLon / 2) * Math.sin(dLon / 2);
            double km = 6371.0 * 2.0 * Math.atan2(Math.sqrt(a), Math.sqrt(1.0 - a));
            if (km < bestKm) {
                bestKm = km;
                best = (String) c[0];
            }
        }
        return bestKm <= 180.0 ? best : "";
    }

    private static String resolveWidgetCity(Context context, SharedPreferences prefs) {
        String savedCity = prefs.getString("widget_city", "");
        if (!isGenericLocationLabel(savedCity)) {
            return savedCity.trim();
        }
        try {
            String rawLocal = prefs.getString("local_calculation", null);
            if (rawLocal != null && !rawLocal.isEmpty()) {
                JSONObject cfg = new JSONObject(rawLocal);
                if (cfg.has("latitude") && cfg.has("longitude")) {
                    double lat = cfg.optDouble("latitude", Double.NaN);
                    double lon = cfg.optDouble("longitude", Double.NaN);
                    if (Double.isFinite(lat) && Double.isFinite(lon)) {
                        String key = String.format(Locale.US, "%.2f,%.2f", lat, lon);
                        String cachedCity = prefs.getString("widget_resolved_city", "");
                        String cachedKey = prefs.getString("widget_resolved_coords", "");
                        if (!isGenericLocationLabel(cachedCity) && key.equals(cachedKey)) {
                            return cachedCity.trim();
                        }
                        if (Geocoder.isPresent() && !key.equals(lastGeocodeAttemptKey)) {
                            lastGeocodeAttemptKey = key;
                            final Context appCtx = context.getApplicationContext();
                            new Thread(() -> {
                                try {
                                    Locale loc = new Locale(NativeLanguage.language(appCtx));
                                    Geocoder geocoder = new Geocoder(appCtx, loc);
                                    List<Address> addresses = geocoder.getFromLocation(lat, lon, 1);
                                    if (addresses != null && !addresses.isEmpty()) {
                                        Address addr = addresses.get(0);
                                        String resolved = addr.getLocality();
                                        if (resolved == null || resolved.trim().isEmpty()) resolved = addr.getSubAdminArea();
                                        if (resolved == null || resolved.trim().isEmpty()) resolved = addr.getAdminArea();
                                        if (resolved != null && !resolved.trim().isEmpty()) {
                                            String clean = resolved.trim();
                                            appCtx.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE).edit()
                                                    .putString("widget_resolved_city", clean)
                                                    .putString("widget_resolved_coords", key)
                                                    .putString("widget_city", clean)
                                                    .apply();
                                            updateAllWidgets(appCtx);
                                        }
                                    }
                                } catch (Exception ignored) {}
                            }).start();
                        }
                        String nearby = nearestOfflineCity(lat, lon);
                        if (!nearby.isEmpty()) return nearby;
                    }
                }
            }
        } catch (Exception ignored) {}
        return savedCity != null && !savedCity.trim().isEmpty() ? savedCity.trim() : "اختر المدينة من التطبيق";
    }

    public static String getNativeGregorianDate() {
        try {
            java.text.SimpleDateFormat sdf = new java.text.SimpleDateFormat("d MMMM yyyy", new java.util.Locale("ar"));
            return sanitizeGregorianDate(sdf.format(new java.util.Date()));
        } catch (Exception e) {
            return "";
        }
    }

    public static String getNativeHijriDate() {
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) {
                android.icu.util.IslamicCalendar cal = new android.icu.util.IslamicCalendar();
                android.icu.text.SimpleDateFormat sdf = new android.icu.text.SimpleDateFormat("d MMMM yyyy", new java.util.Locale("ar"));
                sdf.setCalendar(cal);
                return sanitizeHijriDate(sdf.format(new java.util.Date()));
            }
        } catch (Exception ignored) {}
        return "التقويم الهجري المبارك";
    }
}
