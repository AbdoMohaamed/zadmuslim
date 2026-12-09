package com.zadmuslim.app;

import android.app.*;
import android.content.*;
import org.json.*;
import java.util.*;

/** Daily offline renewal; survives closing the WebView and reboot via AdhanAlarmReceiver. */
public class PrayerRenewalReceiver extends BroadcastReceiver {
    private enum Status { RENEWED, STILL_VALID, FAILED }

    private static PendingIntent pending(Context c) {
        return PendingIntent.getBroadcast(c,61001,new Intent(c,PrayerRenewalReceiver.class),PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);
    }
    public static void cancel(Context c) {((AlarmManager)c.getSystemService(Context.ALARM_SERVICE)).cancel(pending(c));}
    static void arm(Context c) {
        Calendar next=Calendar.getInstance();next.add(Calendar.DATE,1);next.set(Calendar.HOUR_OF_DAY,3);next.set(Calendar.MINUTE,0);next.set(Calendar.SECOND,0);
        // Renewal is not an audible alarm; an inexact idle-compatible wakeup is sufficient.
        ((AlarmManager)c.getSystemService(Context.ALARM_SERVICE)).setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP,next.getTimeInMillis(),pending(c));
    }
    public static synchronized boolean renew(Context c) {
        return renewStatus(c) == Status.RENEWED;
    }
    static synchronized boolean ensureCoverage(Context c) {
        Status status = renewStatus(c);
        return status == Status.RENEWED || status == Status.STILL_VALID;
    }
    private static synchronized Status renewStatus(Context c) {
        SharedPreferences prefs=c.getSharedPreferences(AdhanNativePlugin.PREFS_NAME,0);
        Object raw = prefs.getAll().get("local_calculation");
        if (!(raw instanceof String)) return Status.FAILED;
        try {
            if(!prefs.getBoolean("adhan_enabled",false)&&!prefs.getBoolean("pre_alert_enabled",false)){cancel(c);return Status.STILL_VALID;}
            JSONObject config=new JSONObject((String) raw);
            // Keep the dated schedule produced by the app until its last covered day.
            JSONArray prepared = new JSONArray(prefs.getString("prepared_alarms","[]"));
            long last = 0;
            for (int i=0;i<prepared.length();i++) last=Math.max(last,prepared.getJSONObject(i).getLong("at"));
            Calendar today=LocalPrayerCalculator.cityDate(config), end=(Calendar)today.clone();
            end.setTimeInMillis(last);
            String todayDate = LocalPrayerCalculator.formatDate(today);
            String endDate = last > 0 ? LocalPrayerCalculator.formatDate(end) : "";
            JSONObject todayWidgetTimings = LocalPrayerCalculator.widgetTimings(config, today);
            if (last>0 && endDate.compareTo(todayDate) > 0) {
                if (!todayDate.equals(prefs.getString("timings_date", ""))) {
                    prefs.edit().putString("last_timings_json", todayWidgetTimings.toString())
                        .putString("timings_date", todayDate).apply();
                }
                PrayerWidgetProvider.updateAllWidgets(c);
                AdhanNativePlugin.updateStickyNotificationInternal(c);
                arm(c);
                return Status.STILL_VALID;
            }
            JSONArray days=LocalPrayerCalculator.calendar(config,14);
            replaceDays(c, prefs, days, todayWidgetTimings, prepared, last > 0 ? endDate : "");
            PrayerWidgetProvider.updateAllWidgets(c);
            AdhanNativePlugin.updateStickyNotificationInternal(c);
            arm(c);
            prefs.edit().putBoolean("local_renewal_ok",true).apply();
            return Status.RENEWED;
        } catch(Exception e) {
            prefs.edit().putBoolean("local_renewal_ok",false).apply();
            android.util.Log.e("ZadPrayerRenewal","Offline renewal failed",e);
            arm(c); // Keep existing alarms and retry tomorrow, rather than erasing coverage.
            return Status.FAILED;
        }
    }
    static synchronized void replaceDays(Context c, SharedPreferences prefs, JSONArray days, JSONObject clockTimes) throws JSONException {
        replaceDays(c,prefs,days,clockTimes,new JSONArray(),"");
    }
    private static void replaceDays(Context c, SharedPreferences prefs, JSONArray days, JSONObject clockTimes,
                                    JSONArray prepared, String lastPreparedDate) throws JSONException {
        JSONArray alarms = new JSONArray();
        long now=System.currentTimeMillis();
        boolean hasRemainingPrepared = false;
        for(int i=0;i<prepared.length();i++) {
            JSONObject alarm=prepared.getJSONObject(i);
            if(alarm.getLong("at")>now+1000) {
                alarms.put(alarm);
                hasRemainingPrepared = true;
            }
        }
        String skipThroughDate = hasRemainingPrepared ? lastPreparedDate : "";
        JSONObject enabled=new JSONObject(prefs.getString("enabled_prayers_json","{}"));
        JSONObject rules=new JSONObject(prefs.getString("prayer_rules_json","{}"));
        String[] names={"صلاة الفجر","صلاة الظهر","صلاة العصر","صلاة المغرب","صلاة العشاء"};
        for(int d=0;d<days.length();d++) {
            String dayDate = days.getJSONObject(d).optString("date", "");
            // Avoid duplicating boundary-day alarms when local math differs slightly from server times.
            if (!skipThroughDate.isEmpty() && !dayDate.isEmpty() && dayDate.compareTo(skipThroughDate) <= 0) continue;
            for(int i=0;i<5;i++) {
                String key=LocalPrayerCalculator.KEYS[i].toLowerCase(Locale.US);
                JSONObject rule=rules.optJSONObject(key);
                if(rule==null && !enabled.optBoolean(key,true))continue;
                int minutes=rule==null ? prefs.getInt("pre_alert_interval",5) : rule.optInt("minutes",0);
                String mode=rule==null ? "adhan" : rule.optString("mode","off");
                long at=days.getJSONObject(d).getJSONObject("timings").getLong(LocalPrayerCalculator.KEYS[i]);
                for(boolean pre:new boolean[]{true,false}) {
                    if(rule==null ? !prefs.getBoolean(pre?"pre_alert_enabled":"adhan_enabled",false) :
                        (pre ? minutes<=0 : "off".equals(mode)))continue;
                    long trigger=at-(pre?minutes*60000L:0);
                    if(trigger<=now+1000)continue;
                    alarms.put(new JSONObject().put("at",trigger).put("prayerKey",key).put("prayerName",names[i]).put("isPreAlert",pre)
                    .put("muazzin",prefs.getString("selected_muazzin","qatami")).put("preAlertInterval",minutes)
                    .put("silent",!pre && "silent".equals(mode)).put("showImages",prefs.getBoolean("show_prayer_images",true)));
                }
            }
        }
        // Compute a full replacement before touching working alarms.
        AdhanNativePlugin.cancelExistingAlarmsStatic(c,(AlarmManager)c.getSystemService(Context.ALARM_SERVICE));
        SharedPreferences.Editor editor=prefs.edit().putString("prepared_alarms",alarms.toString()).putLong("local_renewed_at",now);
        String firstDate = days.length() > 0 ? days.getJSONObject(0).optString("date", "") : "";
        if (!firstDate.isEmpty() && (!hasRemainingPrepared || !firstDate.equals(prefs.getString("timings_date", "")))) {
            editor.putString("last_timings_json",clockTimes.toString()).putString("timings_date",firstDate);
        }
        editor.apply();
        AdhanNativePlugin.restorePrepared(c,alarms);
    }
    @Override public void onReceive(Context context,Intent intent){
        if(renewStatus(context) == Status.FAILED && PrayerTravelPlugin.enabled(context)) PrayerTravelReceiver.schedule(context);
    }
}
