// Use the calendar provider's parameters. Return ISO times in the prayer
// location's zone, including its actual UTC offset on each prayer date.
window.calculateOfflinePrayers = function (config, today, dayCount = 14) {
    if (!Number.isInteger(dayCount) || dayCount < 1 || dayCount > 31) return null;
    const a = window.adhan;
    const { latitude, longitude, timeZone, params, methodId, offset, school } = config;
    if (!a || !timeZone || !Number.isFinite(latitude) || !Number.isFinite(longitude) ||
        Math.abs(latitude) > 90 || Math.abs(longitude) > 180 || !params || params.Maghrib != null) return null;
    const fajr = Number(params.Fajr);
    const interval = String(params.Isha).match(/^(\d{1,3})\s*min$/i);
    const isha = Number(params.Isha);
    if (!(fajr > 0 && fajr <= 30) || !(interval ? +interval[1] > 0 && +interval[1] <= 180 : isha > 0 && isha <= 30)) return null;
    const coordinates = new a.Coordinates(latitude, longitude);
    const format = new Intl.DateTimeFormat('en-GB', {timeZone, hourCycle:'h23',
        year:'numeric', month:'2-digit', day:'2-digit', hour:'2-digit', minute:'2-digit'});
    const pad = n => String(n).padStart(2,'0');
    function stamp(date) {
        const p = Object.fromEntries(format.formatToParts(date).map(x => [x.type,x.value]));
        const minutes = Math.round((Date.UTC(+p.year,+p.month-1,+p.day,+p.hour,+p.minute) - date.getTime()) / 60000);
        const zone = (minutes < 0 ? '-' : '+') + pad(Math.floor(Math.abs(minutes)/60)) + ':' + pad(Math.abs(minutes)%60);
        return p.year+'-'+p.month+'-'+p.day+'T'+p.hour+':'+p.minute+':00'+zone;
    }
    const hijri = +methodId === 4 && new Intl.DateTimeFormat('en-u-ca-islamic-umalqura',{month:'numeric'});
    if (hijri && hijri.resolvedOptions().calendar !== 'islamic-umalqura') return null;
    const days = [];
    for (let i=0; i<dayCount; i++) {
        const day = new Date(today.getFullYear(),today.getMonth(),today.getDate()+i,12);
        const minutes = hijri ? (+hijri.format(day) === 9 ? 120 : 90) : Number(interval?.[1] || 0);
        const rules = +methodId === 15 ? a.CalculationMethod.MoonsightingCommittee()
            : new a.CalculationParameters('Other',fajr,minutes ? 0 : isha,minutes);
        rules.madhab = +school === 1 ? a.Madhab.Hanafi : a.Madhab.Shafi;
        rules.highLatitudeRule = {ANGLE_BASED:a.HighLatitudeRule.TwilightAngle,
            ONE_SEVENTH:a.HighLatitudeRule.SeventhOfTheNight,
            MIDDLE_OF_THE_NIGHT:a.HighLatitudeRule.MiddleOfTheNight}[config.latitudeAdjustmentMethod || 'ANGLE_BASED'];
        if (!rules.highLatitudeRule) return null;
        const keys = ['Fajr','Sunrise','Dhuhr','Asr','Maghrib','Isha'];
        for (const key of keys) rules.adjustments[key.toLowerCase()] = Number(offset?.[key] || 0);
        const times = new a.PrayerTimes(coordinates,day,rules);
        const row = {};
        let last = -Infinity;
        for (const key of keys) {
            const date = times[key.toLowerCase()];
            if (!(date?.getTime() > last)) return null;
            last = date.getTime();
            row[key] = stamp(date);
        }
        if (!row.Fajr.startsWith(day.getFullYear()+'-'+pad(day.getMonth()+1)+'-'+pad(day.getDate())+'T')) return null;
        days.push(row);
    }
    const instants = days.shift();
    return {instants, future:days, timings:Object.fromEntries(Object.entries(instants).map(([k,v])=>[k,v.slice(11,16)]))};
};
