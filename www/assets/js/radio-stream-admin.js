(() => {
    const form = document.getElementById('radio-stream-admin-form');
    const status = document.getElementById('radio-stream-admin-status');
    const { station, url, backupUrl } = form.elements;
    const restore = document.getElementById('radio-stream-restore');
    const stations = window.RADIO_STATIONS_LIST;
    const { isStreamUrl } = window.ZadRadioStreamUrls;
    let ref;
    let overrides = {};
    let busy = false;

    for (const item of stations) station.add(new Option(item.name, item.id));

    function show() {
        const item = stations.find(candidate => candidate.id === station.value);
        if (!item) return;
        url.value = overrides[item.id]?.url || item.url;
        backupUrl.value = overrides[item.id]?.backupUrl || item.backupUrl || '';
        updateRestoreButton();
    }

    function updateRestoreButton() {
        restore.disabled = !ref || busy || !Object.hasOwn(overrides, station.value);
    }

    async function run(operation, success) {
        if (busy) return;
        busy = true;
        form.querySelector('fieldset').disabled = true;
        status.textContent = 'جارٍ الاتصال…';
        try {
            await operation();
            show();
            status.textContent = success;
        } catch {
            status.textContent = 'تعذّر تنفيذ العملية. تحقق من الاتصال وصلاحيات الأدمن وقواعد Firebase.';
        } finally {
            busy = false;
            form.querySelector('fieldset').disabled = !ref;
            updateRestoreButton();
        }
    }

    document.querySelector('[data-tab="tab-radio-streams"]').addEventListener('click', () => run(async () => {
        const database = window.firebase?.apps?.length && window.firebase.database();
        if (!database) throw new Error('Firebase unavailable');
        const streams = database.ref('radio_streams');
        overrides = (await streams.once('value')).val() || {};
        ref = streams;
    }, ''));

    station.addEventListener('change', show);
    form.addEventListener('submit', event => {
        event.preventDefault();
        if (!ref || busy) return;
        const primary = url.value.trim();
        const backup = backupUrl.value.trim();
        if (!isStreamUrl(primary) || (backup && !isStreamUrl(backup))) {
            status.textContent = 'اكتب رابط HTTPS صالحًا للبث الأساسي والاحتياطي.';
            return;
        }
        const key = station.value;
        const entry = backup ? { url: primary, backupUrl: backup } : { url: primary };
        run(async () => {
            await ref.child(key).set(entry);
            overrides[key] = entry;
        }, 'تم حفظ روابط البث.');
    });

    restore.addEventListener('click', () => {
        if (!ref || busy) return;
        const key = station.value;
        run(async () => {
            await ref.child(key).remove();
            delete overrides[key];
        }, 'تمت استعادة الروابط الأصلية.');
    });
    show();
})();
