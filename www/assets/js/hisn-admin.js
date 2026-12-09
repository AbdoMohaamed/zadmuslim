(() => {
    const form = document.getElementById('hisn-admin-form');
    const heading = document.getElementById('hisn-admin-form-title');
    const cancel = document.getElementById('hisn-admin-cancel');
    const list = document.getElementById('hisn-admin-list');
    const status = document.getElementById('hisn-admin-status');
    const { groups, fields, builtIn, merge } = window.ZadHisn;
    let ref;
    let editing;
    let remote;
    let busy = false;
    for (const [key, labels] of Object.entries(groups)) {
        form.elements.group.add(new Option(labels[0], key));
    }

    function reset() {
        editing = undefined;
        heading.textContent = 'إضافة ذكر';
        cancel.hidden = true;
        form.reset();
    }

    function render() {
        list.replaceChildren(...Object.entries(merge(remote)).map(([id, entry]) => {
            const row = document.createElement('li');
            const title = document.createElement('strong');
            title.textContent = entry.titleAr + ' · ' + groups[entry.group][0];
            const edit = document.createElement('button');
            edit.className = 'btn';
            edit.type = 'button';
            edit.textContent = 'تعديل';
            edit.onclick = () => {
                if (busy) return;
                editing = id;
                heading.textContent = 'تعديل الذكر';
                cancel.hidden = false;
                for (const field of fields) form.elements[field].value = entry[field];
                form.elements.titleAr.focus();
            };
            const remove = document.createElement('button');
            remove.className = 'btn';
            remove.type = 'button';
            remove.textContent = 'حذف';
            remove.onclick = () => {
                if (!confirm('حذف هذا الذكر؟')) return;
                mutate(async () => {
                    const item = ref.child(id);
                    if (Object.hasOwn(builtIn, id)) await item.set({ removed: true });
                    else await item.remove();
                    if (editing === id) reset();
                });
            };
            row.append(title, edit, remove);
            return row;
        }));
    }

    async function mutate(operation) {
        if (busy || !ref) return;
        busy = true;
        try {
            await operation();
            await load();
            status.textContent = 'تم الحفظ.';
        } catch {
            status.textContent = 'تعذّر الحفظ. تحقق من صلاحيات الأدمن والاتصال.';
        } finally {
            busy = false;
        }
    }

    async function load() {
        if (!ref) return;
        remote = (await ref.once('value')).val();
        render();
    }

    document.querySelector('[data-tab="tab-hisn"]').addEventListener('click', async () => {
        if (!window.firebase?.apps?.length) {
            status.textContent = 'اتصال Firebase غير متاح.';
            return;
        }
        ref = window.firebase.database().ref('hisn_situations');
        try { await load(); status.textContent = ''; }
        catch { status.textContent = 'تعذّر تحميل الأذكار.'; }
    });

    cancel.onclick = reset;
    reset();
    form.onsubmit = event => {
        event.preventDefault();
        const entry = Object.fromEntries(fields.map(field => [field, form.elements[field].value.trim()]));
        if (fields.some(field => !entry[field])) {
            status.textContent = 'أكمل النص والعنوان باللغات الثلاث والمصدر.';
            return;
        }
        mutate(async () => {
            await (editing ? ref.child(editing) : ref.push()).set(entry);
            reset();
        });
    };
})();
