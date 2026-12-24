/* Shared, mosque-specific estimates. An explicitly empty saved plan stays off. */
(() => {
    const defaults = {Fajr:25, Dhuhr:20, Asr:20, Maghrib:5, Isha:20};
    const key = 'zad_iqama_minutes_v1', alertsKey = 'zad_iqama_alerts_v1';
    function read(id) {
        try { return JSON.parse(localStorage.getItem(id)); } catch { return null; }
    }
    function minutes() {
        const saved = read(key) ?? defaults;
        return Object.fromEntries(Object.keys(defaults).filter(k =>
            Number.isInteger(saved[k]) && saved[k] >= 1 && saved[k] <= 120
        ).map(k => [k,saved[k]]));
    }
    function alerts() {
        const a = read(alertsKey);
        return {before:a?.before === true, at:a?.at === true, vibrate:a?.vibrate === true};
    }
    function allowed(prayer, date, zone) {
        if (prayer !== 'Dhuhr') return true;
        if (zone) {
            try { return new Intl.DateTimeFormat('en',{timeZone:zone,weekday:'short'}).format(date) !== 'Fri'; } catch {}
        }
        return date.getDay() !== 5;
    }
    const prayers = Object.keys(defaults);
    function overlaps(prayer, start, duration, timings, instants) {
        const next = prayers[prayers.indexOf(prayer) + 1];
        if (!next) return false;
        const nextStamp = Date.parse(instants?.[next]);
        if (Number.isFinite(nextStamp) && Number.isFinite(Date.parse(instants?.[prayer]))) {
            return start + duration * 60000 >= nextStamp;
        }
        const clock = key => {
            const [hour, minute] = String(timings?.[key]).split(' ')[0].split(':').map(Number);
            return hour * 60 + minute;
        };
        const gap = clock(next) - clock(prayer);
        return gap > 0 && duration >= gap;
    }
    function active(timings, instants, now, zone, plan = minutes()) {
        let result;
        for (const prayer of Object.keys(defaults)) {
            const [h,m] = String(timings?.[prayer] || '').split(' ')[0].split(':').map(Number);
            if (!Number.isInteger(h) || !Number.isInteger(m)) continue;
            let start = Date.parse(instants?.[prayer]);
            if (!Number.isFinite(start)) {
                if (zone && zone !== Intl.DateTimeFormat().resolvedOptions().timeZone) continue;
                start = new Date(now.getFullYear(),now.getMonth(),now.getDate(),h,m).getTime();
            }
            if (start > now.getTime()) break;
            result = null;
            const duration = plan[prayer];
            const end = start + duration * 60000;
            if (!(now.getTime() < end) || !allowed(prayer,new Date(start),zone)) continue;
            if (overlaps(prayer,start,duration,timings,instants)) continue;
            const clock = (h*60+m+duration)%1440;
            const left = Math.ceil((end-now.getTime())/1000);
            const pad = n => String(n).padStart(2,'0');
            result = {prayer, start, end, time:pad(Math.floor(clock/60))+':'+pad(clock%60),
                countdown:[Math.floor(left/3600),Math.floor(left/60)%60,left%60].map(pad).join(':')};
        }
        return result;
    }
    function reminders(prayer, name, adhan, day, settings, plan, now, zone, timings, instants) {
        const duration = plan[prayer];
        if (!duration || !allowed(prayer, adhan, zone)) return [];
        if (overlaps(prayer,adhan.getTime(),duration,timings,instants)) return [];
        const lang = document.documentElement?.lang;
        const index = Object.keys(defaults).indexOf(prayer);
        const title = lang === 'en' ? prayer + ' · Iqama' : lang === 'ur'
            ? ['فجر','ظہر','عصر','مغرب','عشاء'][index] + ' · اقامت' : 'إقامة ' + name;
        const list = [];
        for (const before of [true,false]) {
            if (before ? !settings.before || duration < 5 : !settings.at) continue;
            const at = new Date(adhan.getTime() + (duration - (before ? 5 : 0))*60000);
            if (at <= now) continue;
            const body = lang === 'en' ? (before ? 'Iqama in 5 minutes' : 'Iqama time')
                : lang === 'ur' ? (before ? 'اقامت میں ۵ منٹ باقی ہیں' : 'اقامت کا وقت')
                : before ? 'متبقي ٥ دقائق على الإقامة' : 'حان وقت الإقامة';
            list.push({id:60000+day*10+index*2+Number(before), title, body,
                schedule:{at,allowWhileIdle:true}, channelId:settings.vibrate ? 'iqama_vibrate' : 'iqama_silent',
                extra:{type:'iqama',prayerKey:prayer.toLowerCase(),before}});
        }
        return list;
    }
    window.ZadIqama = {key,alertsKey,defaults,minutes,alerts,active,reminders};
})();
