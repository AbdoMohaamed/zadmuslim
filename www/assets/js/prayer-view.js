/* Browsing dates never changes today's clock, alarms or widget. */
(() => {
    'use strict';
    const $ = id => document.getElementById(id);
    const root = $('prayer-times');
    if (!root) return;
    const keys = ['Fajr','Sunrise','Dhuhr','Asr','Maghrib','Isha'];
    const prayers = keys.filter(k => k !== 'Sunrise');
    const lang = () => window.ZadI18n?.language || document.documentElement.lang || 'ar';
    const t = (ar,en,ur) => ({en,ur}[lang()] || ar);
    const label = key => $('prayer-' + key.toLowerCase()).querySelector('.prayer-name').textContent.trim();
    const sheet = $('pt-sheet'), content = $('pt-content'), feedback = $('pt-feedback');
    const pad = n => String(n).padStart(2,'0');
    const stamp = d => [d.getFullYear(),pad(d.getMonth()+1),pad(d.getDate())].join('-');
    const shift = (d,n) => new Date(d.getFullYear(),d.getMonth(),d.getDate()+n,12);
    const monthStart = (d,n=0) => new Date(d.getFullYear(),d.getMonth()+n,1,12);
    const today = () => window.zadPrayerCalendarDate(new Date(),window.zadPrayerCalendarZone);
    const format = (date,options) => new Intl.DateTimeFormat(lang(),{calendar:'gregory',...options}).format(date);
    const fullDate = date => format(date,{weekday:'long',day:'numeric',month:'long',year:'numeric'});
    const city = () => $('prayer-city-trigger-label').textContent.trim();
    const get = key => { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } };
    const empty = () => t('المواقيت غير متاحة لهذا التاريخ. جرّب الاتصال بالإنترنت.','Times unavailable for this date. Try connecting to the internet.','اس تاریخ کے اوقات دستیاب نہیں۔ انٹرنیٹ سے جڑیں۔');
    const localNote = () => t('تشمل مواقيت محسوبة محليًا','Includes locally calculated times','مقامی حساب کے اوقات بھی شامل ہیں');
    const loading = () => t('جارٍ تحميل المواقيت…','Loading times…','اوقات لوڈ ہو رہے ہیں…');
    const make = (tag,text,cls) => {
        const el = document.createElement(tag);
        if (text != null) el.textContent = text;
        if (cls) el.className = cls;
        return el;
    };
    const button = (text,action) => {
        const b = make('button',text);
        b.type = 'button';
        b.addEventListener('click',action);
        return b;
    };
    let revision = 0, dayRevision = 0, browse = null, iqama = {}, interval;
    const months = new Map();
    const clock = text => String(text || '').match(/^(?:\d{4}-\d\d-\d\dT)?((?:[01]\d|2[0-3]):[0-5]\d)(?:$|[:\s])/)?.[1];
    function rowFrom(times) {
        if (!times) return null;
        const values = keys.map(k => clock(times[k]));
        return values.every(Boolean) ? values : null;
    }
    function validToday() {
        if (!window.zadPrayerVerified || !window.prayerTimings) return false;
        const v = window.zadVolatileVerification ? JSON.parse(window.zadVolatileVerification) : get('zad_prayer_verified');
        return v?.calendarDate === today().toDateString() && (!v.city || v.city === localStorage.getItem('selected_prayer_city'));
    }
    function fillMonth(date,entries,config) {
        const days = new Date(date.getFullYear(),date.getMonth()+1,0).getDate();
        const rows = Array(days).fill(null);
        const now = today(), todayKey = stamp(now), tomorrowKey = stamp(shift(now,1));
        for (let i=0; i<days; i++) {
            const d = shift(date,i), iso = stamp(d), entry = entries?.[i];
            if (entry?.date?.gregorian?.date === iso.split('-').reverse().join('-')) rows[i] = rowFrom(entry.timings);
            const native = window.zadLocalPrayerDays?.find(day => day.Fajr?.startsWith(iso+'T'));
            if (native) rows[i] = rowFrom(native);
            if (todayKey === iso) rows[i] = rowFrom(window.prayerTimings);
            if (tomorrowKey === iso && window.zadTomorrowPrayer?.Fajr?.startsWith(iso+'T')) {
                rows[i] = rowFrom(window.zadTomorrowPrayer) || rows[i];
            }
        }
        let local = Boolean(window.zadLocalPrayerDays);
        if (rows.includes(null) && config) {
            try {
                const calculated = window.calculateOfflinePrayers(config,date,days);
                if (calculated) {
                    [calculated.instants,...calculated.future].forEach((day,i) => { rows[i] ||= rowFrom(day); });
                    local = true;
                }
            } catch { /* Some high-latitude dates lack valid solar events. */ }
        }
        return {rows,local};
    }
    async function readMonth(date,url) {
        const version = localStorage.getItem('zad_prayer_config_version');
        const saved = get('zad_alarm_calendar_v3:'+url);
        const latest = window.zadLatestPrayerCalendar;
        const calendar = latest?.url === url ? latest : saved;
        let entries = !version || calendar?.configVersion === version ? calendar?.data || calendar?.entries : null;
        let policy = calendar?.zadPolicy;
        const context = window.zadPrayerContext;
        if (!entries?.length && navigator.onLine !== false) {
            const controller = new AbortController();
            const timer = setTimeout(()=>controller.abort(),9000);
            try {
                const response = await window.zadFetchPrayerCalendar(url,{signal:controller.signal});
                const result = response.ok && await response.json();
                if (result?.code === 200 && Array.isArray(result.data) &&
                    (!response.calendarSavedAt || !version || version === result.zadPolicy?.configVersion)) {
                    entries = result.data;
                    policy = result.zadPolicy;
                }
            } catch { /* Use the verified city's local configuration below. */ }
            finally { clearTimeout(timer); }
        }
        const config = get('zad_local_prayer_calculation');
        const canCalculate = context && config?.context === context && policy?.allowLocalRenewal !== false &&
            localStorage.getItem('zad_local_disabled_context') !== context;
        return fillMonth(date,entries,canCalculate ? config : null);
    }
    function calendarFor(date) {
        if (!validToday() || !window.zadPrayerApiSource) return Promise.resolve({rows:[]});
        const url = window.zadPrayerCalendarUrl(window.zadPrayerApiSource,date);
        if (!months.has(url)) {
            const task = readMonth(monthStart(date),url).then(result => {
                if (result.rows.includes(null) && months.get(url) === task) months.delete(url);
                return result;
            });
            months.set(url,task);
        }
        return months.get(url);
    }
    function showSheet(title) {
        ++revision;
        feedback.textContent = '';
        content.replaceChildren();
        $('pt-heading').textContent = title;
        if (!sheet.open) sheet.showModal();
        content.scrollTop = 0;
        return revision;
    }
    $('pt-close').onclick = () => sheet.close();
    sheet.addEventListener('close',()=>{ ++revision; content.replaceChildren(); });
    function drawOther(values) {
        const grid = $('pt-other-grid');
        grid.replaceChildren();
        keys.forEach((key,i) => {
            const row = $('prayer-'+key.toLowerCase()).cloneNode(true);
            row.removeAttribute('id');
            row.classList.remove('is-next','is-passed');
            row.querySelector('.prayer-status-label').textContent = '';
            const time = row.querySelector('.prayer-time');
            time.removeAttribute('id');
            window.renderPrayerClock(time,values[i]);
            grid.append(row);
        });
    }
    async function selectDate(date) {
        const id = ++dayRevision;
        const now = today();
        browse = stamp(date) === stamp(now) ? null : date;
        root.classList.toggle('pt-browsing',Boolean(browse));
        $('pt-other').hidden = !browse;
        for (const b of $('pt-days').children) {
            b.setAttribute('aria-pressed',String(stamp(shift(now,+b.dataset.day)) === stamp(date)));
        }
        if (!browse) return;
        $('pt-date').textContent = fullDate(date);
        $('pt-other-grid').replaceChildren();
        $('pt-day-status').textContent = loading();
        const {rows,local} = await calendarFor(date);
        if (id !== dayRevision) return;
        const values = rows[date.getDate()-1];
        $('pt-day-status').textContent = !values ? empty() : local ? localNote() : '';
        if (values) drawOther(values);
    }
    for (const b of $('pt-days').children) b.onclick = () => selectDate(shift(today(),+b.dataset.day));
    async function openMonth(date) {
        const id = showSheet(city());
        const nav = make('div',null,'pt-month-nav');
        const prev = button('‹',()=>openMonth(monthStart(date,-1)));
        const next = button('›',()=>openMonth(monthStart(date,1)));
        prev.setAttribute('aria-label',t('الشهر السابق','Previous month','پچھلا مہینہ'));
        next.setAttribute('aria-label',t('الشهر التالي','Next month','اگلا مہینہ'));
        nav.append(prev,make('strong',format(date,{year:'numeric',month:'long'})),next);
        content.append(nav);
        feedback.textContent = loading();
        const {rows,local} = await calendarFor(date);
        if (id !== revision || !sheet.open) return;
        if (!rows.some(Boolean)) { feedback.textContent = empty(); return; }
        const table = make('table',null,'pt-table');
        const header = table.createTHead().insertRow();
        for (const name of [t('يوم','Day','دن'),...keys.map(label)]) header.append(make('th',name));
        const body = table.createTBody(), now = stamp(today());
        rows.forEach((values,i) => {
            const day = shift(date,i), tr = body.insertRow();
            const choose = button(i+1,()=>{
                sheet.addEventListener('close',()=>{
                    selectDate(day);
                    window.scrollTo({top:0,behavior:'instant'});
                },{once:true});
                sheet.close();
            });
            choose.disabled = !values;
            choose.setAttribute('aria-label',fullDate(day));
            if (stamp(day) === now) tr.setAttribute('aria-current','date');
            if (day.getDay() === 5) tr.classList.add('pt-friday');
            tr.insertCell().append(choose);
            for (const time of values || keys.map(()=>'—')) tr.insertCell().textContent = time;
        });
        content.append(table);
        feedback.textContent = [t('بنظام 24 ساعة · اضغط رقم اليوم لعرضه','24-hour times · Tap a day number','24 گھنٹے · دن منتخب کریں'),local && localNote(),rows.includes(null) && empty()].filter(Boolean).join(' · ');
    }
    $('pt-month').onclick = () => openMonth(monthStart(browse || today()));
    const {key:iqamaKey, alertsKey} = window.ZadIqama;
    const counter = $('pt-iqama-count');
    function updateIqama() {
        const current = !browse && validToday() && window.ZadIqama.active(window.prayerTimings,
            window.zadPrayerInstants, new Date(), window.zadPrayerCalendarZone, iqama);
        counter.hidden = !current;
        if (!current) return;
        const name = t('الإقامة · ','Iqama · ','اقامت · ')+label(current.prayer)+' · '+current.time;
        if (counter.firstElementChild.textContent !== name) counter.firstElementChild.textContent = name;
        counter.lastElementChild.textContent = current.countdown;
    }
    function refreshIqama() {
        clearInterval(interval);
        iqama = window.ZadIqama.minutes();
        counter.hidden = true;
        if (!root.classList.contains('active-service-view') || !Object.keys(iqama).length || document.hidden) return;
        updateIqama();
        interval = setInterval(updateIqama,1000);
    }
    function openIqama() {
        showSheet(t('مواعيد الإقامة','Iqama times','اقامت کے اوقات'));
        const form = make('form',null,'pt-iqama-form');
        form.append(make('p',t('اضبط عدد الدقائق بعد الأذان حسب مسجدك، واترك الخانة فارغة لإيقافها. يُستثنى ظهر الجمعة.',
            'Set the minutes after adhan for your mosque. Leave blank to disable. Friday Dhuhr is excluded.',
            'اپنی مسجد کے مطابق اذان کے بعد کے منٹ مقرر کریں۔ بند کرنے کے لیے خالی چھوڑیں۔ جمعہ کا ظہر شامل نہیں۔')));
        for (const key of prayers) {
            const row = make('label'), field = make('input');
            field.type = 'number';
            field.inputMode = 'numeric';
            field.min = '1';
            field.max = '120';
            field.name = key;
            field.value = iqama[key] ?? '';
            field.placeholder = '—';
            row.append(make('strong',label(key)),field,make('span',t('دقيقة','min','منٹ')));
            form.append(row);
        }
        const reset = button(t('استعادة الدقائق الافتراضية','Restore default minutes','اصل منٹ بحال کریں'), () => {
            for (const key of prayers) form.elements.namedItem(key).value = window.ZadIqama.defaults[key];
        });
        reset.className = 'iqama-reset';
        form.append(reset);
        form.append(make('small',t(
            'إذا وافقت الإقامة أذان الصلاة التالية أو تأخرت عنه، فلن يظهر العدّاد ولن يصلك تنبيه لتلك الإقامة.',
            'If iqama falls at or after the next adhan, its countdown and reminders are skipped.',
            'اگر اقامت اگلی اذان کے وقت یا اس کے بعد ہو تو اس کا کاؤنٹ ڈاؤن اور یاد دہانیاں بند رہیں گی۔'
        )));
        const native = window.Capacitor?.isNativePlatform?.() && window.Capacitor?.Plugins?.LocalNotifications;
        const android = window.Capacitor?.getPlatform?.() === 'android';
        const prefs = window.ZadIqama.alerts();
        const controls = {};
        if (native) {
            const fieldset = make('fieldset',null,'iqama-alerts');
            fieldset.append(make('legend',t('تنبيهات اختيارية','Optional reminders','اختیاری یاد دہانیاں')));
            function option(key, text) {
                const row = make('label'), input = make('input');
                input.type = 'checkbox';
                input.checked = prefs[key];
                controls[key] = input;
                row.append(input,make('span',text));
                fieldset.append(row);
            }
            option('before',t('قبل الإقامة بخمس دقائق','5 minutes before iqama','اقامت سے ۵ منٹ پہلے'));
            option('at',t('عند الإقامة','At iqama','اقامت کے وقت'));
            if (android) option('vibrate',t('اهتزاز بدل التنبيه الصامت','Vibrate instead of silent','خاموشی کے بجائے وائبریشن'));
            fieldset.append(make('small',t('التنبيه المسبق متاح للمدد من ٥ دقائق. عند ٥ دقائق يصلك مع الأذان.',
                'Advance reminders require at least 5 minutes. At 5 minutes they coincide with adhan.',
                'پیشگی یاد دہانی کم از کم ۵ منٹ کے لیے ہے۔ ۵ منٹ پر یہ اذان کے ساتھ آتی ہے۔')));
            form.append(fieldset);
        }
        const save = make('button',t('حفظ','Save','محفوظ کریں'),'pt-primary');
        const status = make('p');
        status.setAttribute('role','status');
        form.append(save,status);
        form.onsubmit = async event => {
            event.preventDefault();
            const values = {};
            for (const [key,value] of new FormData(form)) if (value) values[key] = Number(value);
            save.disabled = true;
            try {
                localStorage.setItem(iqamaKey,JSON.stringify(values));
                refreshIqama();
                window.NativeAdhanService?.updateWidget?.(window.prayerTimings);
                if (native) {
                    const requested = Object.fromEntries(Object.entries(controls).map(([key,input])=>[key,input.checked]));
                    localStorage.setItem(alertsKey, JSON.stringify(requested));
                    if (prefs.before || prefs.at || requested.before || requested.at) {
                        const ok = await window.NativeAdhanService.syncIqamaAlerts();
                        if (!ok) {
                            status.textContent = t('حُفظت الدقائق. تعذّرت جدولة التنبيهات، راجع الإذن والمواقيت.',
                                'Minutes saved. Check notification permissions and prayer times.',
                                'منٹ محفوظ ہوئے۔ اجازت اور نماز کے اوقات دیکھیں۔');
                            return;
                        }
                    }
                }
                if (form.isConnected) sheet.close();
            } catch {
                status.textContent = t('تعذّر حفظ الإعدادات أو جدولة التنبيهات','Could not save or schedule alerts','محفوظ نہیں ہوا');
            } finally { save.disabled = false; }
        };
        content.append(form);
    }
    $('pt-iqama').onclick = counter.onclick = openIqama;
    function openLinkedIqama() {
        if (!root.classList.contains('active-service-view') || location.hash !== '#prayer-times?iqama=1') return;
        history.replaceState(history.state, '', '#prayer-times');
        openIqama();
    }

    function imageCard(values,date,place) {
        const canvas = make('canvas');
        canvas.width = 1080; canvas.height = 1350;
        const ctx = canvas.getContext('2d');
        const rtl = lang() !== 'en';
        const bg = ctx.createLinearGradient(0,0,900,1350);
        bg.addColorStop(0,'#0d5448'); bg.addColorStop(1,'#051e1d');
        ctx.fillStyle = bg; ctx.fillRect(0,0,1080,1350);
        function text(value,x,y,size,color,align='center',limit=940) {
            ctx.fillStyle = color;
            ctx.font = 'bold '+size+'px Tahoma, Arial, sans-serif';
            ctx.textAlign = align;
            ctx.fillText(value,x,y,limit);
        }
        ctx.direction = rtl ? 'rtl' : 'ltr';
        text(t('مواقيت الصلاة','Prayer times','اوقات نماز'),540,110,50,'#ffe19c');
        text(place,540,215,76,'#fff');
        text(fullDate(date),540,296,43,'#e1f3eb');
        keys.forEach((key,i)=>{
            const y = 361+i*137;
            ctx.fillStyle = i%2 ? '#ffffff0c' : '#ffffff19';
            ctx.fillRect(64,y,952,128);
            text(label(key),rtl?947:133,y+83,48,'#fff',rtl?'right':'left',460);
            const [h,m] = values[i].split(':');
            // Keep the card's base direction so ص/م follow the time in Arabic reading order.
            const suffix = +h<12 ? t('ص','AM','صبح') : t('م','PM','شام');
            text((+h%12||12)+':'+m+' '+suffix,rtl?133:947,y+83,52,'#ffdf92',rtl?'left':'right',355);
        });
        text(t('زاد المسلم','Zad Al Muslim','زاد المسلم'),540,1281,44,'#ffdf92');
        return canvas;
    }
    async function preview() {
        const id = showSheet(t('مشاركة مواقيت اليوم','Share today’s times','آج کے اوقات شیئر کریں'));
        const times = validToday() && rowFrom(window.prayerTimings);
        if (!times) { feedback.textContent = empty(); return; }
        const date = today(), place = city();
        try {
            await document.fonts?.ready;
            if (id !== revision) return;
            const canvas = imageCard(times,date,place);
            canvas.className = 'pt-preview';
            canvas.setAttribute('aria-label',place+' · '+fullDate(date));
            content.append(canvas);
            const blob = await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
            if (id !== revision) return;
            if (!blob) throw new Error('PNG unavailable');
            const file = new File([blob],'prayers-'+stamp(date)+'.png',{type:'image/png'});
            const native = window.Capacitor?.isPluginAvailable?.('ImageShare') && window.Capacitor.Plugins.ImageShare;
            const actions = make('div',null,'pt-image-actions');
            const output = async share => {
                if (!validToday() || stamp(date)!==stamp(today()) || city()!==place) { sheet.close(); return; }
                try {
                    if (native) {
                        const options = {base64:canvas.toDataURL('image/png').split(',')[1]};
                        if (share) await native.share(options);
                        else if ((await native.save(options)).saved) feedback.textContent = t('تم حفظ الصورة','Image saved','تصویر محفوظ ہوگئی');
                    } else if (share) await navigator.share({files:[file],title:place});
                    else {
                        const link = make('a');
                        link.download = file.name;
                        link.href = URL.createObjectURL(file);
                        document.body.append(link); link.click(); link.remove();
                        setTimeout(()=>URL.revokeObjectURL(link.href),30000);
                    }
                } catch (err) {
                    if (err.name !== 'AbortError') feedback.textContent = t('تعذّر إتمام العملية','Action failed','عمل مکمل نہیں ہوا');
                }
            };
            if (native || (navigator.share && navigator.canShare?.({files:[file]}))) {
                actions.append(button(t('مشاركة الصورة','Share image','تصویر شیئر کریں'),()=>output(true)));
            }
            actions.append(button(t('حفظ الصورة','Save image','تصویر محفوظ کریں'),()=>output(false)));
            content.append(actions);
        } catch { feedback.textContent = t('تعذّر تجهيز الصورة','Cannot create image','تصویر تیار نہیں ہوئی'); }
    }
    $('pt-share').onclick = preview;
    function translate() {
        const labels = [
            t('أمس','Yesterday','گزشتہ کل'),t('اليوم','Today','آج'),t('غدًا','Tomorrow','آنے والا کل'),
            t('تقويم الشهر','Month','مہینہ'),t('الإقامة','Iqama','اقامت'),t('مشاركة اليوم','Share today','شیئر کریں')
        ];
        root.querySelectorAll('#pt-days button,.pt-actions span').forEach((el,i)=>{el.textContent=labels[i];});
    }
    function refresh() {
        months.clear();
        if (sheet.open && !content.querySelector('form')) sheet.close();
        if (browse) selectDate(browse);
        refreshIqama();
    }
    function init() {
        const overrides = $('zad-prayer-overrides');
        if (overrides) {
            $('prayer-alert-options').append(overrides);
            overrides.addEventListener('toggle',()=>{
                if (overrides.open) overrides.scrollIntoView({block:'start',behavior:'instant'});
            });
        }
        translate();
        refreshIqama();
        openLinkedIqama();
    }
    document.addEventListener('zad:prayer-loading',refresh);
    document.addEventListener('zad:prayer-updated',refresh);
    document.addEventListener('zad:service-view-change',()=>{
        if (!root.classList.contains('active-service-view')) {
            if (sheet.open) sheet.close();
            if (browse) selectDate(today());
        }
        refreshIqama();
        openLinkedIqama();
    });
    document.addEventListener('visibilitychange',refreshIqama);
    window.addEventListener('zad:language-change',()=>{translate();refresh();});
    window.addEventListener('online',refresh);
    window.addEventListener('storage',event=>{if(event.key===iqamaKey)refreshIqama();});
    if (document.readyState !== 'complete') document.addEventListener('DOMContentLoaded',init);
    else init();
})();
