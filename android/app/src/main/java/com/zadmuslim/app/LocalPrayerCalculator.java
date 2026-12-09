package com.zadmuslim.app;

import com.batoulapps.adhan.*;
import com.batoulapps.adhan.data.DateComponents;
import org.json.*;
import java.util.*;
import java.util.regex.*;

/** Pure calculation: UTC instants, never copies yesterday's clock times. */
public final class LocalPrayerCalculator {
    public static final String[] KEYS = {"Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"};
    private static final Pattern INTERVAL_PATTERN = Pattern.compile("^\\s*(\\d{1,3})\\s*min\\s*$", Pattern.CASE_INSENSITIVE);

    interface RamadanDetector {
        boolean isRamadan(Calendar date);
    }

    static RamadanDetector ramadanDetector = date -> {
        android.icu.util.IslamicCalendar hijri = new android.icu.util.IslamicCalendar(
            android.icu.util.TimeZone.getTimeZone(date.getTimeZone().getID()));
        hijri.setCalculationType(android.icu.util.IslamicCalendar.CalculationType.ISLAMIC_UMALQURA);
        hijri.setTimeInMillis(date.getTimeInMillis());
        return hijri.get(android.icu.util.Calendar.MONTH) == 8;
    };

    private static PrayerTimes calculate(JSONObject config, Calendar date) throws JSONException {
        double lat = config.getDouble("latitude"), lon = config.getDouble("longitude");
        if (!Double.isFinite(lat) || !Double.isFinite(lon) || Math.abs(lat)>90 || Math.abs(lon)>180)
            throw new IllegalArgumentException("Invalid coordinates");
        JSONObject angles = config.getJSONObject("params");
        if (angles.has("Maghrib")) throw new IllegalArgumentException("Maghrib angle method requires online calendar");
        double fajr = angles.getDouble("Fajr");
        Object isha = angles.get("Isha");
        CalculationParameters params;
        if (config.optInt("methodId") == 4) {
            // The date supplied here is the city's Gregorian calendar day.
            params = new CalculationParameters(fajr, ramadanDetector.isRamadan(date) ? 120 : 90);
        } else if (isha instanceof Number) {
            params = new CalculationParameters(fajr, ((Number)isha).doubleValue());
        } else if (isha instanceof String) {
            Matcher matcher = INTERVAL_PATTERN.matcher((String) isha);
            if (!matcher.matches()) throw new IllegalArgumentException("Unsupported Isha interval");
            int minutes = Integer.parseInt(matcher.group(1));
            if (minutes <= 0 || minutes > 180) throw new IllegalArgumentException("Invalid prayer angles");
            params = new CalculationParameters(fajr, minutes);
        } else {
            throw new IllegalArgumentException("Unsupported Isha interval");
        }
        if (fajr<=0 || fajr>30 || params.ishaAngle<0 || params.ishaAngle>30 || params.ishaInterval<0 || params.ishaInterval>180)
            throw new IllegalArgumentException("Invalid prayer angles");
        // AlAdhan's method 15 uses seasonal twilight rules, not just angles.
        if (config.optInt("methodId") == 15) params = CalculationMethod.MOON_SIGHTING_COMMITTEE.getParameters();
        params.madhab = config.optInt("school") == 1 ? Madhab.HANAFI : Madhab.SHAFI;
        String rule = config.optString("latitudeAdjustmentMethod", "ANGLE_BASED");
        if ("MIDDLE_OF_THE_NIGHT".equals(rule)) params.highLatitudeRule=HighLatitudeRule.MIDDLE_OF_THE_NIGHT;
        else if ("ONE_SEVENTH".equals(rule)) params.highLatitudeRule=HighLatitudeRule.SEVENTH_OF_THE_NIGHT;
        else if ("ANGLE_BASED".equals(rule)) params.highLatitudeRule=HighLatitudeRule.TWILIGHT_ANGLE;
        else throw new IllegalArgumentException("Unsupported high-latitude rule");
        JSONObject offsets=config.optJSONObject("offset");
        if(offsets!=null) {
            params.adjustments.fajr=offsets.optInt("Fajr");params.adjustments.dhuhr=offsets.optInt("Dhuhr");
            params.adjustments.asr=offsets.optInt("Asr");params.adjustments.maghrib=offsets.optInt("Maghrib");params.adjustments.isha=offsets.optInt("Isha");
        }
        PrayerTimes times=new PrayerTimes(new Coordinates(lat,lon),new DateComponents(date.get(Calendar.YEAR),date.get(Calendar.MONTH)+1,date.get(Calendar.DAY_OF_MONTH)),params);
        Date[] result={times.fajr,times.dhuhr,times.asr,times.maghrib,times.isha};
        for(Date time:result) if(time==null) throw new IllegalArgumentException("No valid solar times at this location");
        return times;
    }
    public static Date[] day(JSONObject config, Calendar date) throws JSONException {
        PrayerTimes times=calculate(config,date);
        return new Date[]{times.fajr,times.dhuhr,times.asr,times.maghrib,times.isha};
    }
    public static JSONObject clockTimes(JSONObject config, Calendar date) throws JSONException {
        return formattedTimes(config,date,"HH:mm");
    }
    public static JSONObject instants(JSONObject config, Calendar date) throws JSONException {
        return formattedTimes(config,date,"yyyy-MM-dd'T'HH:mm:ssXXX");
    }
    public static JSONObject widgetTimings(JSONObject config, Calendar date) throws JSONException {
        Calendar noon = (Calendar) date.clone();
        noon.set(Calendar.HOUR_OF_DAY, 12);
        noon.set(Calendar.MINUTE, 0);
        noon.set(Calendar.SECOND, 0);
        noon.set(Calendar.MILLISECOND, 0);
        PrayerTimes todayTimes = calculate(config, noon);
        Calendar tomorrow = (Calendar) noon.clone();
        tomorrow.add(Calendar.DATE, 1);
        PrayerTimes tomorrowTimes = calculate(config, tomorrow);
        java.text.SimpleDateFormat clock = new java.text.SimpleDateFormat("HH:mm", Locale.US);
        clock.setTimeZone(noon.getTimeZone());
        Date[] values = {todayTimes.fajr, todayTimes.dhuhr, todayTimes.asr, todayTimes.maghrib, todayTimes.isha, todayTimes.sunrise};
        String[] keys = {"Fajr", "Dhuhr", "Asr", "Maghrib", "Isha", "Sunrise"};
        JSONObject result = new JSONObject();
        JSONObject instants = new JSONObject();
        for (int i = 0; i < keys.length; i++) {
            if (values[i] != null) {
                result.put(keys[i], clock.format(values[i]));
                instants.put(keys[i], values[i].getTime());
            }
        }
        if (tomorrowTimes.fajr != null) {
            instants.put("TomorrowFajr", tomorrowTimes.fajr.getTime());
            result.put("tomorrowFajrTime", clock.format(tomorrowTimes.fajr));
        }
        result.put("instants", instants);
        return result;
    }
    private static JSONObject formattedTimes(JSONObject config, Calendar date, String pattern) throws JSONException {
        PrayerTimes times=calculate(config,date);
        Date[] values={times.fajr,times.dhuhr,times.asr,times.maghrib,times.isha,times.sunrise};
        String[] keys={"Fajr","Dhuhr","Asr","Maghrib","Isha","Sunrise"};
        java.text.SimpleDateFormat clock=new java.text.SimpleDateFormat(pattern,Locale.US);
        clock.setTimeZone(date.getTimeZone());
        JSONObject result=new JSONObject();
        for(int i=0;i<keys.length;i++)if(values[i]!=null)result.put(keys[i],clock.format(values[i]));
        return result;
    }
    public static void validateReference(JSONObject config, JSONObject reference, Calendar date) throws JSONException {
        Date[] calculated = day(config,date);
        for (int i=0;i<KEYS.length;i++) {
            String[] parts=reference.getString(KEYS[i]).split(" ")[0].split(":");
            Calendar expected=(Calendar)date.clone();
            expected.set(Calendar.HOUR_OF_DAY,Integer.parseInt(parts[0]));
            expected.set(Calendar.MINUTE,Integer.parseInt(parts[1]));
            expected.set(Calendar.SECOND,0);expected.set(Calendar.MILLISECOND,0);
            if(Math.abs(expected.getTimeInMillis()-calculated[i].getTime())>2*60000L)
                throw new IllegalArgumentException("Local calculation differs from verified timings: "+KEYS[i]);
        }
    }
    public static JSONArray calendar(JSONObject config, int days) throws JSONException {
        JSONArray result=new JSONArray();
        Calendar date=cityDate(config);date.set(Calendar.HOUR_OF_DAY,12);
        for(int d=0;d<days;d++,date.add(Calendar.DATE,1)) {
            Date[] times=day(config,date);JSONObject entry=new JSONObject();
            entry.put("date",formatDate(date));
            JSONObject timings=new JSONObject();
            for(int i=0;i<KEYS.length;i++) timings.put(KEYS[i],times[i].getTime());
            entry.put("timings",timings);result.put(entry);
        }
        return result;
    }

    static String formatDate(Calendar date) {
        return String.format(Locale.US, "%04d-%02d-%02d",
            date.get(Calendar.YEAR), date.get(Calendar.MONTH) + 1, date.get(Calendar.DAY_OF_MONTH));
    }

    static Calendar cityDate(JSONObject config) {
        String zone = config.optString("timeZone");
        return zone.isEmpty() ? Calendar.getInstance() : Calendar.getInstance(TimeZone.getTimeZone(zone));
    }
}
