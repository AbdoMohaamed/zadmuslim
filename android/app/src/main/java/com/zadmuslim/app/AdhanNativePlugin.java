package com.zadmuslim.app;

import android.app.AlarmManager;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import android.util.Log;
import androidx.core.app.NotificationCompat;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import org.json.JSONObject;
import org.json.JSONArray;

import java.util.Calendar;

@CapacitorPlugin(name = "AdhanNative")
public class AdhanNativePlugin extends Plugin {
    private static final String TAG = "AdhanNativePlugin";
    public static final String PREFS_NAME = "zad_adhan_native_prefs";
    public static final String STICKY_CHANNEL_ID = "zad_sticky_prayer_channel";
    public static final int STICKY_NOTIF_ID = 10099;

    @Override public void load() {
        if (android.os.Build.VERSION.SDK_INT < 26) return;
        NotificationManager manager = getContext().getSystemService(NotificationManager.class);
        for (boolean vibrate : new boolean[]{false,true}) {
            NotificationChannel channel = new NotificationChannel(vibrate ? "iqama_vibrate" : "iqama_silent",
                vibrate ? "الإقامة · اهتزاز" : "الإقامة · صامت",
                vibrate ? NotificationManager.IMPORTANCE_DEFAULT : NotificationManager.IMPORTANCE_LOW);
            channel.setSound(null, null);
            channel.enableVibration(vibrate);
            manager.createNotificationChannel(channel);
        }
    }

    @PluginMethod
    public void setLanguage(PluginCall call) {
        String language = call.getString("language", "ar");
        if (!"ar".equals(language) && !"en".equals(language) && !"ur".equals(language)) {
            call.reject("Unsupported language"); return;
        }
        Context context = getContext();
        boolean changed = !language.equals(NativeLanguage.language(context));
        context.getSharedPreferences(PREFS_NAME, 0).edit().putString("interface_language", language).apply();
        String city = call.getString("cityName", "");
        if (!city.isEmpty() && city.length() <= 150) context.getSharedPreferences(PREFS_NAME, 0).edit().putString("widget_city", city).apply();
        if (changed) {
            PrayerWidgetProvider.updateAllWidgets(context);
            updateStickyNotificationInternal(context);
        }
        JSObject result = new JSObject(); result.put("success", true); call.resolve(result);
    }

    @PluginMethod
    public void setAdhanVolume(PluginCall call) {
        Double value=call.getDouble("volume",1.0);
        float volume=(float)Math.max(0.1,Math.min(1.0,Double.isFinite(value)?value:1.0));
        android.content.SharedPreferences.Editor editor = getContext().getSharedPreferences(PREFS_NAME,0).edit();
        editor.putFloat("adhan_volume", volume);
        Double preVolume = call.getDouble("prePrayerVolume");
        if (preVolume != null && Double.isFinite(preVolume)) {
            editor.putFloat("pre_prayer_volume", (float) Math.max(0.1, Math.min(1.0, preVolume)));
        }
        editor.apply();
        JSObject result=new JSObject();result.put("success",true);call.resolve(result);
    }

    @PluginMethod
    public void getLocalPrayerTimings(PluginCall call) {
        try {
            String raw=getContext().getSharedPreferences(PREFS_NAME,0).getString("local_calculation",null);
            JSONObject config=raw==null ? null : new JSONObject(raw);
            boolean usedFallback = false;
            if(config==null || !config.optString("context").equals(call.getString("context",""))) {
                config=call.getObject("fallback");
                usedFallback = true;
            }
            if(config==null) {call.resolve(new JSObject());return;}
            Calendar date=LocalPrayerCalculator.cityDate(config);
            date.set(Calendar.HOUR_OF_DAY,12);
            date.set(Calendar.MINUTE,0);
            date.set(Calendar.SECOND,0);
            date.set(Calendar.MILLISECOND,0);
            JSObject result=new JSObject();
            JSONObject instants=LocalPrayerCalculator.instants(config,date);
            result.put("instants",instants);
            JSONObject timings=new JSONObject();
            for(java.util.Iterator<String> keys=instants.keys();keys.hasNext();) {
                String key=keys.next();
                timings.put(key,instants.getString(key).substring(11,16));
            }
            result.put("timings",timings);
            JSONArray days=new JSONArray();
            for(int offset=1;offset<14;offset++) {
                date.add(Calendar.DATE,1);
                days.put(LocalPrayerCalculator.instants(config,date));
            }
            result.put("future",days);
            result.put("config",config);
            result.put("renewed", !usedFallback && PrayerRenewalReceiver.ensureCoverage(getContext()));
            call.resolve(result);
        } catch(Exception e) {call.reject("Local prayer calculation unavailable",e);}
    }

    @PluginMethod
    public void getPrayerScheduleStatus(PluginCall call) {
        try {
            org.json.JSONArray alarms=new org.json.JSONArray(getContext().getSharedPreferences(PREFS_NAME,0).getString("prepared_alarms","[]"));
            long next=Long.MAX_VALUE, until=0;int count=0;
            for(int i=0;i<alarms.length();i++) {
                JSONObject alarm=alarms.getJSONObject(i);long at=alarm.optLong("at");
                if(at<=System.currentTimeMillis()) continue;
                next=Math.min(next,at);until=Math.max(until,at);count++;
            }
            JSObject result=new JSObject();result.put("count",count);result.put("next",count>0?next:0);result.put("until",until);result.put("automaticRenewal",getContext().getSharedPreferences(PREFS_NAME,0).contains("local_calculation") && getContext().getSharedPreferences(PREFS_NAME,0).getBoolean("local_renewal_ok",false));call.resolve(result);
        } catch(Exception e) {call.reject("Could not read prayer schedule",e);}
    }

    @PluginMethod
    public void scheduleReminders(PluginCall call) {
        try {
            BackgroundReminderReceiver.replace(getContext(),call.getArray("reminders",new com.getcapacitor.JSArray()));
            JSObject result=new JSObject();result.put("success",true);call.resolve(result);
        } catch(Exception e) { call.reject("Could not schedule reminders",e); }
    }

    static int restorePrepared(Context context, org.json.JSONArray alarms) throws org.json.JSONException {
        AlarmManager manager=(AlarmManager)context.getSystemService(Context.ALARM_SERVICE);
        SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        boolean defaultShowImages = prefs.getBoolean("show_prayer_images", true);
        int count=0;
        for(int i=0;i<alarms.length() && i<300;i++) {
            JSONObject alarm=alarms.getJSONObject(i);
            long at=alarm.getLong("at");
            if(at<=System.currentTimeMillis()+1000) continue;
            Intent intent=new Intent(context,AdhanAlarmReceiver.class).setAction(AdhanAlarmReceiver.ACTION_PRAYER_ALARM);
            intent.putExtra(AdhanAlarmReceiver.EXTRA_IS_PRE_ALERT,alarm.optBoolean("isPreAlert"));
            intent.putExtra("silent_prayer",alarm.optBoolean("silent"));
            intent.putExtra(AdhanAlarmReceiver.EXTRA_PRAYER_KEY,alarm.getString("prayerKey"));
            intent.putExtra(AdhanAlarmReceiver.EXTRA_PRAYER_NAME,alarm.getString("prayerName"));
            intent.putExtra(AdhanAlarmReceiver.EXTRA_MUAZZIN,alarm.optString("muazzin","qatami"));
            intent.putExtra(AdhanAlarmReceiver.EXTRA_PRE_ALERT_INTERVAL,alarm.optInt("preAlertInterval",5));
            intent.putExtra(AdhanAlarmReceiver.EXTRA_SHOW_PRAYER_IMAGES, alarm.optBoolean("showImages", defaultShowImages));
            intent.putExtra("scheduled_time",at);
            scheduleExactAlarmStatic(context,manager,at,PendingIntent.getBroadcast(context,60000+i,intent,PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE));
            count++;
        }
        return count;
    }

    @PluginMethod
    public void schedulePrayerAlarms(PluginCall call) {
        JSObject timingsObj = call.getObject("timings");
        if (timingsObj == null) {
            call.reject("Timings object is required");
            return;
        }

        String muazzin = call.getString("muazzin", "qatami");
        boolean preAlert = call.getBoolean("preAlert", true);
        boolean adhanEnabled = call.getBoolean("adhan", true);
        int preAlertInterval = call.getInt("preAlertInterval", 5);
        JSObject enabledPrayers = call.getObject("enabledPrayers");
        JSObject prayerRules = call.getObject("prayerRules");

        Context context = getContext();
        AlarmManager alarmManager = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        if (alarmManager == null) {
            call.reject("AlarmManager not available");
            return;
        }

        // حفظ الإعدادات في SharedPreferences للاسترجاع
        String hijriDate = call.getString("hijriDate", null);
        String widgetCity = call.getString("cityName", null);
        String gregorianDate = call.getString("gregorianDate", null);
        JSObject local = call.getObject("localCalculation");
        String timingsDate = local != null
                ? LocalPrayerCalculator.formatDate(LocalPrayerCalculator.cityDate(local))
                : new java.text.SimpleDateFormat("yyyy-MM-dd", java.util.Locale.US).format(new java.util.Date());
        SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        SharedPreferences.Editor editor = prefs.edit()
                .putString("last_timings_json", timingsObj.toString())
                .putString("iqama_minutes", timingsObj.optString("iqama", "{}"))
                .putString("iqama_zone", timingsObj.optString("iqamaZone", ""))
                .putString("timings_date", timingsDate)
                .putString("selected_muazzin", muazzin)
                .putInt("pre_alert_interval", preAlertInterval)
                .putBoolean("pre_alert_enabled", preAlert)
                .putBoolean("adhan_enabled", adhanEnabled);
        editor.putString("prayer_rules_json", prayerRules == null ? "{}" : prayerRules.toString());
        boolean prayerImages = call.getBoolean("prayerImages", true);
        editor.putBoolean("show_prayer_images", prayerImages);
        if (hijriDate != null && !hijriDate.isEmpty()) {
            editor.putString("widget_hijri_date", PrayerWidgetProvider.sanitizeHijriDate(hijriDate));
        }
        if (gregorianDate != null && !gregorianDate.isEmpty()) {
            editor.putString("widget_gregorian_date", gregorianDate);
        }
        if (enabledPrayers != null) {
            editor.putString("enabled_prayers_json", enabledPrayers.toString());
        }
        if (widgetCity != null && !widgetCity.trim().isEmpty()) editor.putString("widget_city", widgetCity.trim());
        editor.apply();

        PrayerRenewalReceiver.cancel(context);
        editor = prefs.edit().remove("local_calculation");
        String renewalError = "";
        if (local != null && (adhanEnabled || preAlert)) {
            try {
                LocalPrayerCalculator.validateReference(local, timingsObj, LocalPrayerCalculator.cityDate(local));
                editor.putString("local_calculation", local.toString());
            } catch (Exception e) { renewalError = e.getMessage(); }
        }
        editor.apply();
        // إلغاء الجدولة القديمة أولاً
        cancelExistingAlarms(context, alarmManager);

        if (call.getArray("alarmSchedule") != null) {
            try {
                org.json.JSONArray alarms=call.getArray("alarmSchedule");
                prefs.edit().putString("prepared_alarms",alarms.toString()).apply();
                int count=restorePrepared(context,alarms);
                boolean hasLocalCalculation = prefs.contains("local_calculation");
                boolean usedLocalSchedule = false;
                if (hasLocalCalculation) {
                    // Fill local 14-day coverage if alarmSchedule is empty (after Isha) or only covers today.
                    // Multi-day server schedules stay untouched because renew() returns false on STILL_VALID.
                    usedLocalSchedule = PrayerRenewalReceiver.renew(context);
                    if (usedLocalSchedule) {
                        count = 0;
                        alarms = new org.json.JSONArray(prefs.getString("prepared_alarms", "[]"));
                    }
                }
                JSONObject next = null;
                long now = System.currentTimeMillis();
                for (int i = 0; i < alarms.length() && i < 300; i++) {
                    JSONObject alarm = alarms.getJSONObject(i);
                    long at = alarm.getLong("at");
                    if (at <= now + 1000) continue;
                    if (usedLocalSchedule) count++;
                    if (next == null || at < next.getLong("at")) next = alarm;
                }
                boolean automaticRenewal = hasLocalCalculation && count > 0;
                prefs.edit().putBoolean("local_renewal_ok", automaticRenewal).apply();
                if (automaticRenewal && !usedLocalSchedule) PrayerRenewalReceiver.arm(context);
                cancelLegacyBroadcastPolling(context,alarmManager);
                PrayerWidgetProvider.updateAllWidgets(context);
                updateStickyNotificationInternal(context);
                JSObject result=new JSObject();result.put("success",true);result.put("scheduledCount",count);result.put("automaticRenewal",automaticRenewal);result.put("renewalError",renewalError);
                if (next != null) result.put("nextPrayerAlert", next);
                call.resolve(result);
            } catch(Exception e) { call.reject("Could not schedule prayer calendar",e); }
            return;
        }
        prefs.edit().remove("prepared_alarms").apply();
        String[] prayerKeys = {"fajr", "dhuhr", "asr", "maghrib", "isha"};
        String[] prayerNames = {"صلاة الفجر", "صلاة الظهر", "صلاة العصر", "صلاة المغرب", "صلاة العشاء"};
        String[] timingKeys = {"Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"};

        long now = System.currentTimeMillis();
        int scheduledCount = 0;

        // جدولة لليوم الحالي وللأيام الـ 4 القادمة لضمان استمرار العمل تلقائياً
        for (int dayOffset = 0; dayOffset <= 0; dayOffset++) {
            Calendar calendar = Calendar.getInstance();
            calendar.add(Calendar.DAY_OF_YEAR, dayOffset);

            for (int i = 0; i < prayerKeys.length; i++) {
                if (enabledPrayers != null && !enabledPrayers.optBoolean(prayerKeys[i], true)) {
                    continue; // الصلاة تم إلغاء تفعيل تنبيهها برغبة المستخدم
                }

                String rawTime = timingsObj.getString(timingKeys[i]);
                if (rawTime == null) continue;

                String clean = rawTime.split(" ")[0]; // إزالة أي رموز
                String[] parts = clean.split(":");
                if (parts.length < 2) continue;

                int hour = Integer.parseInt(parts[0]);
                int minute = Integer.parseInt(parts[1]);

                Calendar prayerCal = (Calendar) calendar.clone();
                prayerCal.set(Calendar.HOUR_OF_DAY, hour);
                prayerCal.set(Calendar.MINUTE, minute);
                prayerCal.set(Calendar.SECOND, 0);
                prayerCal.set(Calendar.MILLISECOND, 0);

                long prayerMillis = prayerCal.getTimeInMillis();

                // 1. تنبيه اقتراب موعد الصلاة بالفاصل المخصص
                if (preAlert) {
                    long preAlertMillis = prayerMillis - (preAlertInterval * 60 * 1000L);
                    if (preAlertMillis > now + 2000L) {
                        int reqCode = 50000 + (dayOffset * 100) + (i * 2);
                        Intent preIntent = new Intent(context, AdhanAlarmReceiver.class);
                        preIntent.setAction(AdhanAlarmReceiver.ACTION_PRAYER_ALARM);
                        preIntent.putExtra(AdhanAlarmReceiver.EXTRA_IS_PRE_ALERT, true);
                        preIntent.putExtra(AdhanAlarmReceiver.EXTRA_PRAYER_NAME, prayerNames[i]);
                        preIntent.putExtra(AdhanAlarmReceiver.EXTRA_PRAYER_KEY, prayerKeys[i]);
                        preIntent.putExtra(AdhanAlarmReceiver.EXTRA_PRE_ALERT_INTERVAL, preAlertInterval);
                        preIntent.putExtra(AdhanAlarmReceiver.EXTRA_SHOW_PRAYER_IMAGES, prayerImages);
                        preIntent.putExtra("scheduled_time", preAlertMillis);

                        PendingIntent pendingPre = PendingIntent.getBroadcast(
                                context, reqCode, preIntent,
                                PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M ? PendingIntent.FLAG_IMMUTABLE : 0)
                        );

                        scheduleExactAlarm(alarmManager, preAlertMillis, pendingPre);
                        scheduledCount++;
                    }
                }

                // 2. تنبيه الأذان الفعلي وتشغيل الصوت كاملاً
                if (adhanEnabled && prayerMillis > now + 2000L) {
                    int reqCode = 50000 + (dayOffset * 100) + (i * 2) + 1;
                    Intent adhanIntent = new Intent(context, AdhanAlarmReceiver.class);
                    adhanIntent.setAction(AdhanAlarmReceiver.ACTION_PRAYER_ALARM);
                    adhanIntent.putExtra(AdhanAlarmReceiver.EXTRA_IS_PRE_ALERT, false);
                    adhanIntent.putExtra(AdhanAlarmReceiver.EXTRA_PRAYER_NAME, prayerNames[i]);
                    adhanIntent.putExtra(AdhanAlarmReceiver.EXTRA_PRAYER_KEY, prayerKeys[i]);
                    adhanIntent.putExtra(AdhanAlarmReceiver.EXTRA_MUAZZIN, muazzin);
                    adhanIntent.putExtra(AdhanAlarmReceiver.EXTRA_SHOW_PRAYER_IMAGES, prayerImages);
                    adhanIntent.putExtra("scheduled_time", prayerMillis);

                    PendingIntent pendingAdhan = PendingIntent.getBroadcast(
                            context, reqCode, adhanIntent,
                            PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M ? PendingIntent.FLAG_IMMUTABLE : 0)
                    );

                    scheduleExactAlarm(alarmManager, prayerMillis, pendingAdhan);
                    scheduledCount++;
                }
            }
        }

        // جدولة فحص الإشعارات السحابية دورياً حتى والتطبيق مغلق
        cancelLegacyBroadcastPolling(context, alarmManager);

        // تحديث ويدجت الشاشة الرئيسية وشاشة القفل فوراً
        try {
            PrayerWidgetProvider.updateAllWidgets(context);
            updateStickyNotificationInternal(context);
        } catch (Exception e) {
            Log.w(TAG, "Notice: could not update prayer widget immediately: ", e);
        }

        Log.d(TAG, "Successfully scheduled " + scheduledCount + " exact alarms in native Android OS");
        JSObject ret = new JSObject();
        ret.put("success", true);
        ret.put("scheduledCount", scheduledCount);
        call.resolve(ret);
    }

    @PluginMethod
    public void updatePrayerWidget(PluginCall call) {
        JSObject timingsObj = call.getObject("timings");
        String hijriDate = call.getString("hijriDate", null);
        String widgetCity = call.getString("cityName", null);
        String gregorianDate = call.getString("gregorianDate", null);
        Context context = getContext();
        SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        SharedPreferences.Editor editor = prefs.edit();
        boolean hasChanges = false;
        if (timingsObj != null) {
            editor.putString("last_timings_json", timingsObj.toString());
            if (timingsObj.has("iqama")) {
                editor.putString("iqama_minutes", timingsObj.optString("iqama"));
                editor.putString("iqama_zone", timingsObj.optString("iqamaZone"));
            }
            hasChanges = true;
        }
        if (hijriDate != null && !hijriDate.isEmpty()) {
            editor.putString("widget_hijri_date", PrayerWidgetProvider.sanitizeHijriDate(hijriDate));
            hasChanges = true;
        }
        if (gregorianDate != null && !gregorianDate.isEmpty()) {
            editor.putString("widget_gregorian_date", gregorianDate);
            hasChanges = true;
        }
        if (widgetCity != null && !widgetCity.trim().isEmpty()) {
            editor.putString("widget_city", widgetCity.trim());
            hasChanges = true;
        }
        if (hasChanges) {
            editor.apply();
        }
        PrayerWidgetProvider.updateAllWidgets(context);
        updateStickyNotificationInternal(context);
        JSObject ret = new JSObject();
        ret.put("success", true);
        call.resolve(ret);
    }

    @PluginMethod
    public void toggleStickyNotification(PluginCall call) {
        boolean enabled = call.getBoolean("enabled", true);
        Context context = getContext();
        SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        prefs.edit().putBoolean("is_sticky_notification_enabled", enabled).apply();

        if (enabled) {
            updateStickyNotificationInternal(context);
        } else {
            cancelStickyNotificationInternal(context);
        }
        JSObject ret = new JSObject();
        ret.put("success", true);
        ret.put("enabled", enabled);
        call.resolve(ret);
    }

    @PluginMethod
    public void updateStickyNotification(PluginCall call) {
        Context context = getContext();
        updateStickyNotificationInternal(context);
        JSObject ret = new JSObject();
        ret.put("success", true);
        call.resolve(ret);
    }

    public static void updateStickyNotificationInternal(Context context) {
        try {
            SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
            boolean isEnabled = prefs.getBoolean("is_sticky_notification_enabled", false);
            if (!isEnabled) return;

            String jsonStr = prefs.getString("last_timings_json", null);
            if (jsonStr == null || jsonStr.isEmpty()) return;

            JSONObject json = new JSONObject(jsonStr);
            PrayerWidgetProvider.attachIqama(json, prefs);
            PrayerWidgetProvider.PrayerCalculation calc = PrayerWidgetProvider.calculateNextPrayer(json);

            NotificationManager notificationManager = (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
            if (notificationManager == null) return;

            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                NotificationChannel channel = new NotificationChannel(
                        STICKY_CHANNEL_ID,
                        NativeLanguage.text(context, "إشعار الصلاة والذكر الدائم"),
                        NotificationManager.IMPORTANCE_LOW
                );
                channel.setDescription(NativeLanguage.text(context, "عرض الصلاة القادمة والوقت المتبقي والذكر في شريط الإشعارات"));
                channel.setShowBadge(false);
                channel.enableLights(false);
                channel.enableVibration(false);
                notificationManager.createNotificationChannel(channel);
            }

            Intent appIntent = new Intent(context, MainActivity.class);
            appIntent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
            int flags = PendingIntent.FLAG_UPDATE_CURRENT;
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                flags |= PendingIntent.FLAG_IMMUTABLE;
            }
            PendingIntent pendingApp = PendingIntent.getActivity(context, 10099, appIntent, flags);

            Calendar nowCal = Calendar.getInstance();
            String[] reminders = {
                "«أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ» 🌿",
                "«وَاسْتَعِينُوا بِالصَّبْرِ وَالصَّلَاةِ» 🕋",
                "اللهم صلِّ وسلِّم وبارك على نبينا محمد ﷺ",
                "سُبْحَانَ اللَّهِ وَبِحَمْدِهِ ، سُبْحَانَ اللَّهِ الْعَظِيمِ 🕊️",
                "لَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ الْعَلِيِّ الْعَظِيمِ ✨",
                "أَسْتَغْفِرُ اللَّهَ الْعَظِيمَ وَأَتُوبُ إِلَيْهِ 🤍"
            };
            int dhikrIndex = nowCal.get(Calendar.HOUR_OF_DAY) % reminders.length;

            String title = NativeLanguage.text(context, "الصلاة القادمة: " + calc.prayerName + " (" + calc.prayerTime12H + ")");
            String content = NativeLanguage.text(context, calc.countdownText) + " • " + NativeLanguage.reminderBody(context, reminders[dhikrIndex]);

            NotificationCompat.Builder builder = new NotificationCompat.Builder(context, STICKY_CHANNEL_ID)
                    .setSmallIcon(R.drawable.ic_stat_icon)
                    .setContentTitle(title)
                    .setContentText(content)
                    .setStyle(new NotificationCompat.BigTextStyle().bigText(content))
                    .setPriority(NotificationCompat.PRIORITY_LOW)
                    .setOngoing(true)
                    .setAutoCancel(false)
                    .setContentIntent(pendingApp);

            notificationManager.notify(STICKY_NOTIF_ID, builder.build());
            Log.d(TAG, "Sticky notification updated: " + title);
        } catch (Exception e) {
            Log.w(TAG, "Failed to update sticky notification: ", e);
        }
    }

    public static void cancelStickyNotificationInternal(Context context) {
        try {
            NotificationManager notificationManager = (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
            if (notificationManager != null) {
                notificationManager.cancel(STICKY_NOTIF_ID);
            }
        } catch (Exception e) {
            Log.w(TAG, "Failed to cancel sticky notification: ", e);
        }
    }

    private void cancelLegacyBroadcastPolling(Context context, AlarmManager alarmManager) {
        try {
            AdhanAlarmReceiver.cancelLegacyBroadcastCheck(context);
        } catch (Exception e) {
            Log.w(TAG, "Failed to schedule periodic broadcast check", e);
        }
    }

    public static void rescheduleAlarmsFromPrefs(Context context) {
        if (PrayerRenewalReceiver.renew(context)) return;
        try {
            SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
            String prepared=prefs.getString("prepared_alarms",null);
            if(prepared!=null) { restorePrepared(context,new org.json.JSONArray(prepared)); return; }
            String today = new java.text.SimpleDateFormat("yyyy-MM-dd", java.util.Locale.US).format(new java.util.Date());
            if (!today.equals(prefs.getString("timings_date", ""))) return;
            String jsonStr = prefs.getString("last_timings_json", null);
            String muazzin = prefs.getString("selected_muazzin", "qatami");
            int preAlertInterval = prefs.getInt("pre_alert_interval", 5);
            boolean preAlertEnabled = prefs.getBoolean("pre_alert_enabled", true);
            boolean adhanEnabled = prefs.getBoolean("adhan_enabled", true);
            if (jsonStr == null || jsonStr.isEmpty()) return;

            org.json.JSONObject timingsObj = new org.json.JSONObject(jsonStr);
            AlarmManager alarmManager = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
            if (alarmManager == null) return;

            String enabledPrayersJson = prefs.getString("enabled_prayers_json", null);
            org.json.JSONObject enabledPrayers = (enabledPrayersJson != null && !enabledPrayersJson.isEmpty()) ? new org.json.JSONObject(enabledPrayersJson) : null;

            cancelExistingAlarmsStatic(context, alarmManager);

            String[] prayerKeys = {"fajr", "dhuhr", "asr", "maghrib", "isha"};
            String[] prayerNames = {"صلاة الفجر", "صلاة الظهر", "صلاة العصر", "صلاة المغرب", "صلاة العشاء"};
            String[] timingKeys = {"Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"};

            long now = System.currentTimeMillis();
            for (int dayOffset = 0; dayOffset <= 0; dayOffset++) {
                Calendar calendar = Calendar.getInstance();
                calendar.add(Calendar.DAY_OF_YEAR, dayOffset);

                for (int i = 0; i < prayerKeys.length; i++) {
                    if (enabledPrayers != null && !enabledPrayers.optBoolean(prayerKeys[i], true)) {
                        continue;
                    }

                    String rawTime = timingsObj.optString(timingKeys[i], null);
                    if (rawTime == null) continue;

                    String clean = rawTime.split(" ")[0];
                    String[] parts = clean.split(":");
                    if (parts.length < 2) continue;

                    int hour = Integer.parseInt(parts[0]);
                    int minute = Integer.parseInt(parts[1]);

                    Calendar prayerCal = (Calendar) calendar.clone();
                    prayerCal.set(Calendar.HOUR_OF_DAY, hour);
                    prayerCal.set(Calendar.MINUTE, minute);
                    prayerCal.set(Calendar.SECOND, 0);
                    prayerCal.set(Calendar.MILLISECOND, 0);

                    long prayerMillis = prayerCal.getTimeInMillis();

                    // Pre-alert (configured minutes before)
                    if (preAlertEnabled) {
                        long preAlertMillis = prayerMillis - (preAlertInterval * 60 * 1000L);
                        if (preAlertMillis > now + 2000L) {
                            int reqCode = 50000 + (dayOffset * 100) + (i * 2);
                            Intent preIntent = new Intent(context, AdhanAlarmReceiver.class);
                            preIntent.setAction(AdhanAlarmReceiver.ACTION_PRAYER_ALARM);
                            preIntent.putExtra(AdhanAlarmReceiver.EXTRA_IS_PRE_ALERT, true);
                            preIntent.putExtra(AdhanAlarmReceiver.EXTRA_PRAYER_NAME, prayerNames[i]);
                            preIntent.putExtra(AdhanAlarmReceiver.EXTRA_PRAYER_KEY, prayerKeys[i]);
                            preIntent.putExtra(AdhanAlarmReceiver.EXTRA_PRE_ALERT_INTERVAL, preAlertInterval);
                            preIntent.putExtra("scheduled_time", preAlertMillis);

                            PendingIntent pendingPre = PendingIntent.getBroadcast(
                                    context, reqCode, preIntent,
                                    PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M ? PendingIntent.FLAG_IMMUTABLE : 0)
                            );
                            scheduleExactAlarmStatic(context, alarmManager, preAlertMillis, pendingPre);
                        }
                    }

                    // Adhan alarm
                    if (adhanEnabled && prayerMillis > now + 2000L) {
                        int reqCode = 50000 + (dayOffset * 100) + (i * 2) + 1;
                        Intent adhanIntent = new Intent(context, AdhanAlarmReceiver.class);
                        adhanIntent.setAction(AdhanAlarmReceiver.ACTION_PRAYER_ALARM);
                        adhanIntent.putExtra(AdhanAlarmReceiver.EXTRA_IS_PRE_ALERT, false);
                        adhanIntent.putExtra(AdhanAlarmReceiver.EXTRA_PRAYER_NAME, prayerNames[i]);
                        adhanIntent.putExtra(AdhanAlarmReceiver.EXTRA_PRAYER_KEY, prayerKeys[i]);
                        adhanIntent.putExtra(AdhanAlarmReceiver.EXTRA_MUAZZIN, muazzin);
                        adhanIntent.putExtra("scheduled_time", prayerMillis);

                        PendingIntent pendingAdhan = PendingIntent.getBroadcast(
                            context, reqCode, adhanIntent,
                            PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M ? PendingIntent.FLAG_IMMUTABLE : 0)
                        );
                        scheduleExactAlarmStatic(context, alarmManager, prayerMillis, pendingAdhan);
                    }
                }
            }
            Log.d(TAG, "Alarms successfully rescheduled on device reboot / sync");
        } catch (Exception e) {
            Log.w(TAG, "Failed to reschedule alarms from prefs", e);
        }
    }

    private void scheduleExactAlarm(AlarmManager alarmManager, long triggerAtMillis, PendingIntent pendingIntent) {
        scheduleExactAlarmStatic(getContext(), alarmManager, triggerAtMillis, pendingIntent);
    }

    public static void scheduleExactAlarmStatic(Context context, AlarmManager alarmManager, long triggerAtMillis, PendingIntent pendingIntent) {
        Intent showIntent = new Intent(context, MainActivity.class);
        showIntent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        PendingIntent pendingShow = PendingIntent.getActivity(
                context, (int) (triggerAtMillis % 100000), showIntent,
                PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M ? PendingIntent.FLAG_IMMUTABLE : 0)
        );

        // محاولة استخدام AlarmClock أولاً (لأنه يوقظ الجهاز ويتجاوز Doze Mode تماماً)
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.LOLLIPOP) {
                AlarmManager.AlarmClockInfo clockInfo = new AlarmManager.AlarmClockInfo(triggerAtMillis, pendingShow);
                alarmManager.setAlarmClock(clockInfo, pendingIntent);
                return;
            }
        } catch (SecurityException se) {
            Log.w(TAG, "AlarmClock permission restricted, trying setExactAndAllowWhileIdle", se);
        } catch (Exception e) {
            Log.w(TAG, "AlarmClock failed, falling back", e);
        }

        // البديل الثاني: setExactAndAllowWhileIdle
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                alarmManager.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAtMillis, pendingIntent);
                return;
            } else {
                alarmManager.setExact(AlarmManager.RTC_WAKEUP, triggerAtMillis, pendingIntent);
                return;
            }
        } catch (SecurityException se2) {
            Log.w(TAG, "Exact alarm permission restricted, trying setAndAllowWhileIdle fallback", se2);
        } catch (Exception e2) {
            Log.w(TAG, "Exact alarm failed", e2);
        }

        // البديل الثالث الآمن غير المقيد: setAndAllowWhileIdle
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                alarmManager.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAtMillis, pendingIntent);
            } else {
                alarmManager.set(AlarmManager.RTC_WAKEUP, triggerAtMillis, pendingIntent);
            }
        } catch (Exception e3) {
            Log.e(TAG, "All alarm scheduling methods failed", e3);
            throw new IllegalStateException("Could not schedule alarm",e3);
        }
    }

    private void cancelExistingAlarms(Context context, AlarmManager alarmManager) {
        cancelExistingAlarmsStatic(context, alarmManager);
    }

    public static void cancelExistingAlarmsStatic(Context context, AlarmManager alarmManager) {
        for(int i=0;i<300;i++) {
            Intent intent=new Intent(context,AdhanAlarmReceiver.class).setAction(AdhanAlarmReceiver.ACTION_PRAYER_ALARM);
            PendingIntent pending=PendingIntent.getBroadcast(context,60000+i,intent,PendingIntent.FLAG_NO_CREATE|PendingIntent.FLAG_IMMUTABLE);
            if(pending!=null) { alarmManager.cancel(pending); pending.cancel(); }
        }
        for (int dayOffset = 0; dayOffset <= 4; dayOffset++) {
            for (int i = 0; i < 5; i++) {
                // إلغاء Pre-alert
                int preCode = 50000 + (dayOffset * 100) + (i * 2);
                Intent preIntent = new Intent(context, AdhanAlarmReceiver.class);
                preIntent.setAction(AdhanAlarmReceiver.ACTION_PRAYER_ALARM);
                PendingIntent pendingPre = PendingIntent.getBroadcast(
                        context, preCode, preIntent,
                        PendingIntent.FLAG_NO_CREATE | (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M ? PendingIntent.FLAG_IMMUTABLE : 0)
                );
                if (pendingPre != null) {
                    alarmManager.cancel(pendingPre);
                    pendingPre.cancel();
                }

                // إلغاء Adhan
                int adhanCode = 50000 + (dayOffset * 100) + (i * 2) + 1;
                Intent adhanIntent = new Intent(context, AdhanAlarmReceiver.class);
                adhanIntent.setAction(AdhanAlarmReceiver.ACTION_PRAYER_ALARM);
                PendingIntent pendingAdhan = PendingIntent.getBroadcast(
                        context, adhanCode, adhanIntent,
                        PendingIntent.FLAG_NO_CREATE | (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M ? PendingIntent.FLAG_IMMUTABLE : 0)
                );
                if (pendingAdhan != null) {
                    alarmManager.cancel(pendingAdhan);
                    pendingAdhan.cancel();
                }
            }
        }
    }

    @PluginMethod
    public void stopAdhan(PluginCall call) {
        AdhanPlayer.stop();

        Context context = getContext();
        Intent stopIntent = new Intent(context, AdhanService.class);
        stopIntent.setAction(AdhanService.ACTION_STOP_ADHAN);
        try {
            context.startService(stopIntent);
        } catch (Exception ignored) {}

        JSObject ret = new JSObject();
        ret.put("success", true);
        ret.put("stopped", true);
        call.resolve(ret);
    }

    @PluginMethod
    public void isAdhanPlaying(PluginCall call) {
        JSObject ret = new JSObject();
        ret.put("isPlaying", AdhanPlayer.isPlaying() || AdhanService.isPlaying);
        call.resolve(ret);
    }

    @PluginMethod
    public void cancelAllAlarms(PluginCall call) {
        PrayerRenewalReceiver.cancel(getContext());
        getContext().getSharedPreferences(PREFS_NAME,0).edit().remove("local_calculation").remove("prepared_alarms").remove("last_timings_json").putBoolean("adhan_enabled",false).putBoolean("pre_alert_enabled",false).apply();
        Context context = getContext();
        AlarmManager alarmManager = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        if (alarmManager != null) {
            cancelExistingAlarms(context, alarmManager);
        }
        stopAdhan(call);
    }

    @PluginMethod
    public void testAdhanAudio(PluginCall call) {
        Context context = getContext();
        String muazzin = call.getString("muazzin", "qatami");
        if (AdhanPlayer.isPlaying() || AdhanService.isPlaying) {
            stopAdhan(call);
            return;
        }
        AdhanPlayer.play(context, "تجربة صوت الأذان", "dhuhr", muazzin);
        JSObject ret = new JSObject();
        ret.put("success", true);
        ret.put("playing", true);
        call.resolve(ret);
    }

    @PluginMethod
    public void testAdhanNotification(PluginCall call) {
        Context context = getContext();
        String prayerName = call.getString("prayerName", "صلاة العصر");
        String prayerKey = call.getString("prayerKey", "asr");
        String muazzin = call.getString("muazzin", "qatami");

        Intent testIntent = new Intent(context, AdhanAlarmReceiver.class);
        testIntent.setAction(AdhanAlarmReceiver.ACTION_PRAYER_ALARM);
        testIntent.putExtra(AdhanAlarmReceiver.EXTRA_IS_PRE_ALERT, false);
        testIntent.putExtra(AdhanAlarmReceiver.EXTRA_PRAYER_NAME, prayerName + " (اختبار)");
        testIntent.putExtra(AdhanAlarmReceiver.EXTRA_PRAYER_KEY, prayerKey);
        testIntent.putExtra(AdhanAlarmReceiver.EXTRA_MUAZZIN, muazzin);
        testIntent.putExtra(AdhanAlarmReceiver.EXTRA_SHOW_PRAYER_IMAGES, true);
        testIntent.putExtra("is_test", true);
        testIntent.putExtra("scheduled_time", System.currentTimeMillis());
        context.sendBroadcast(testIntent);

        JSObject ret = new JSObject();
        ret.put("success", true);
        call.resolve(ret);
    }

    @PluginMethod
    public void scheduleDiagnosticTestAlarm(PluginCall call) {
        Context context = getContext();
        AlarmManager alarmManager = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        if (alarmManager == null) {
            call.reject("AlarmManager not available");
            return;
        }

        String type = call.getString("type", "adhan"); // "pre_prayer" or "adhan"
        int delaySeconds = call.getInt("delaySeconds", type.equals("pre_prayer") ? 60 : 120);
        String prayerName = call.getString("prayerName", "صلاة العصر");
        String prayerKey = call.getString("prayerKey", "asr");
        String muazzin = call.getString("muazzin", "qatami");

        long triggerMillis = System.currentTimeMillis() + (delaySeconds * 1000L);
        boolean isPreAlert = "pre_prayer".equalsIgnoreCase(type);

        Intent intent = new Intent(context, AdhanAlarmReceiver.class);
        intent.setAction(AdhanAlarmReceiver.ACTION_PRAYER_ALARM);
        intent.putExtra(AdhanAlarmReceiver.EXTRA_IS_PRE_ALERT, isPreAlert);
        intent.putExtra(AdhanAlarmReceiver.EXTRA_PRAYER_NAME, prayerName + " (اختبار التشخيص)");
        intent.putExtra(AdhanAlarmReceiver.EXTRA_PRAYER_KEY, prayerKey);
        intent.putExtra(AdhanAlarmReceiver.EXTRA_MUAZZIN, muazzin);
        intent.putExtra(AdhanAlarmReceiver.EXTRA_SHOW_PRAYER_IMAGES, true);
        intent.putExtra(AdhanAlarmReceiver.EXTRA_PRE_ALERT_INTERVAL, 1);
        intent.putExtra("is_test", true);
        intent.putExtra("scheduled_time", triggerMillis);

        int reqCode = isPreAlert ? 99981 : 99982;
        PendingIntent pi = PendingIntent.getBroadcast(
                context, reqCode, intent,
                PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M ? PendingIntent.FLAG_IMMUTABLE : 0)
        );

        scheduleExactAlarm(alarmManager, triggerMillis, pi);

        JSObject ret = new JSObject();
        ret.put("success", true);
        ret.put("type", type);
        ret.put("delaySeconds", delaySeconds);
        ret.put("scheduledTime", triggerMillis);
        ret.put("message", "تمت جدولة اختبار " + (isPreAlert ? "التنبيه المسبق" : "الأذان") + " بعد " + delaySeconds + " ثانية بنجاح");
        call.resolve(ret);
    }

    @PluginMethod
    public void checkAlarmPermissions(PluginCall call) {
        Context context = getContext();
        JSObject ret = new JSObject();

        boolean notifsGranted = true;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            notifsGranted = androidx.core.content.ContextCompat.checkSelfPermission(
                    context, android.Manifest.permission.POST_NOTIFICATIONS
            ) == android.content.pm.PackageManager.PERMISSION_GRANTED;
        } else {
            NotificationManager nm = (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
            if (nm != null) notifsGranted = nm.areNotificationsEnabled();
        }
        ret.put("notificationsGranted", notifsGranted);

        boolean exactAlarmsGranted = true;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            AlarmManager am = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
            if (am != null) exactAlarmsGranted = am.canScheduleExactAlarms();
        }
        ret.put("exactAlarmsGranted", exactAlarmsGranted);

        boolean batteryIgnored = true;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            android.os.PowerManager pm = (android.os.PowerManager) context.getSystemService(Context.POWER_SERVICE);
            if (pm != null) batteryIgnored = pm.isIgnoringBatteryOptimizations(context.getPackageName());
        }
        ret.put("batteryOptimizationsIgnored", batteryIgnored);

        boolean fullScreenIntentGranted = true;
        if (Build.VERSION.SDK_INT >= 34) { // Android 14+ (UPSIDE_DOWN_CAKE)
            NotificationManager nm = (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
            if (nm != null) {
                fullScreenIntentGranted = nm.canUseFullScreenIntent();
            }
        }
        ret.put("fullScreenIntentGranted", fullScreenIntentGranted);

        call.resolve(ret);
    }

    @PluginMethod
    public void requestFullScreenIntentPermission(PluginCall call) {
        Context context = getContext();
        JSObject ret = new JSObject();
        try {
            if (Build.VERSION.SDK_INT >= 34) {
                Intent intent = new Intent(Settings.ACTION_MANAGE_APP_USE_FULL_SCREEN_INTENT);
                intent.setData(Uri.parse("package:" + context.getPackageName()));
                intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                context.startActivity(intent);
                ret.put("opened", true);
            } else {
                ret.put("opened", false);
            }
        } catch (Exception e) {
            ret.put("opened", false);
            ret.put("error", e.getMessage());
        }
        call.resolve(ret);
    }

    @PluginMethod
    public void openNotificationSettings(PluginCall call) {
        Context context = getContext();
        try {
            Intent intent = new Intent();
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                intent.setAction(Settings.ACTION_APP_NOTIFICATION_SETTINGS);
                intent.putExtra(Settings.EXTRA_APP_PACKAGE, context.getPackageName());
            } else {
                intent.setAction(Settings.ACTION_APPLICATION_DETAILS_SETTINGS);
                intent.setData(Uri.fromParts("package", context.getPackageName(), null));
            }
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            context.startActivity(intent);
            JSObject ret = new JSObject();
            ret.put("success", true);
            call.resolve(ret);
        } catch (Exception e) {
            call.reject("Could not open notification settings", e);
        }
    }

    @PluginMethod
    public void openBatteryOptimizationSettings(PluginCall call) {
        Context context = getContext();
        try {
            Intent intent = new Intent();
            intent.setAction(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS);
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            context.startActivity(intent);
            JSObject ret = new JSObject();
            ret.put("success", true);
            call.resolve(ret);
        } catch (Exception e) {
            try {
                Intent fallback = new Intent(Settings.ACTION_SETTINGS);
                fallback.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                context.startActivity(fallback);
                JSObject ret = new JSObject();
                ret.put("success", true);
                call.resolve(ret);
            } catch (Exception ex) {
                call.reject("Could not open battery settings", ex);
            }
        }
    }

    @PluginMethod
    public void checkExactAlarmPermission(PluginCall call) {
        Context context = getContext();
        boolean canSchedule = true;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            AlarmManager alarmManager = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
            if (alarmManager != null) {
                canSchedule = alarmManager.canScheduleExactAlarms();
            }
        }
        JSObject ret = new JSObject();
        ret.put("canSchedule", canSchedule);
        call.resolve(ret);
    }

    @PluginMethod
    public void requestExactAlarmPermission(PluginCall call) {
        Context context = getContext();
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                Intent intent = new Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM);
                intent.setData(Uri.fromParts("package", context.getPackageName(), null));
                intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                context.startActivity(intent);
            }
            JSObject ret = new JSObject();
            ret.put("success", true);
            call.resolve(ret);
        } catch (Exception e) {
            call.reject("Could not request exact alarm permission", e);
        }
    }
}
