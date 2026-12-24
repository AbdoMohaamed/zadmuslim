(() => {
    const panel = document.getElementById('hisn-situations');
    const tab = document.getElementById('tab-hisn-situations');
    const standard = document.getElementById('azkar-standard-content');
    const label = tab.querySelector('span');
    const titles = ['أذكار حسب الموقف', 'Adhkar by situation', 'موقع کے مطابق اذکار'];
    const { groups, merge } = window.ZadHisn;
    const cacheKey = 'zad_hisn_situations_v1';
    let remote;
    let selected;
    let selectedEntry;
    let requested = false;
    let visible = false;
    try { remote = JSON.parse(localStorage.getItem(cacheKey)); } catch {}

    function render() {
        const language = document.documentElement.lang;
        const index = { ar: 0, en: 1, ur: 2 }[language] ?? 0;
        const suffix = ['Ar', 'En', 'Ur'][index];
        const entries = Object.entries(merge(remote));
        const categories = Object.keys(groups).filter(group => entries.some(([, entry]) => entry.group === group));
        if (!categories.includes(selected)) selected = categories[0];
        document.getElementById('hisn-situations-title').textContent = titles[index];
        const buttons = document.getElementById('hisn-situation-groups');
        const list = document.getElementById('hisn-situation-list');
        buttons.replaceChildren(...categories.map(group => {
            const button = document.createElement('button');
            button.type = 'button';
            button.className = 'btn outline';
            button.dataset.group = group;
            button.textContent = groups[group][index];
            button.setAttribute('aria-pressed', String(selected === group));
            button.onclick = () => { selected = group; render(); buttons.children[categories.indexOf(group)]?.focus(); };
            return button;
        }));
        const matching = entries.filter(([, entry]) => entry.group === selected);
        if (!matching.some(([id]) => id === selectedEntry)) selectedEntry = matching[0]?.[0];
        const choices = document.getElementById('hisn-situation-choices');
        choices.replaceChildren(...matching.map(([id, entry]) => {
            const button = document.createElement('button');
            button.type = 'button';
            button.className = 'btn outline';
            button.textContent = entry['title' + suffix];
            button.setAttribute('aria-pressed', String(id === selectedEntry));
            button.onclick = () => {
                selectedEntry = id;
                render();
                choices.querySelector('[aria-pressed="true"]')?.focus();
            };
            return button;
        }));
        choices.hidden = matching.length < 2;
        list.replaceChildren(...matching.filter(([id]) => id === selectedEntry).map(([, entry]) => {
            const article = document.createElement('article');
            const title = document.createElement('h3');
            title.textContent = entry['title' + suffix];
            const arabic = document.createElement('p');
            arabic.lang = 'ar';
            arabic.dir = 'rtl';
            arabic.textContent = entry.textAr;
            article.append(title, arabic);
            if (index !== 0) {
                const meaning = document.createElement('p');
                meaning.textContent = entry['text' + suffix];
                article.append(meaning);
            }
            const source = document.createElement('small');
            source.lang = 'ar';
            source.dir = 'rtl';
            source.textContent = entry.source;
            article.append(source);
            return article;
        }));
        panel.hidden = !categories.length;
    }

    tab.addEventListener('click', () => {
        visible = true;
        standard.hidden = true;
        document.querySelectorAll('#azkar-tab-controls [data-mode]').forEach(button => button.classList.remove('active'));
        tab.classList.add('active');
        tab.setAttribute('aria-pressed', 'true');
        render();
        if (requested) return;
        const database = window.getFirebaseDb?.();
        if (!database) return;
        requested = true;
        database.ref('hisn_situations').on('value', snapshot => {
            remote = snapshot.val();
            try { localStorage.setItem(cacheKey, JSON.stringify(remote)); } catch {}
            if (visible && panel.closest('.active-service-view')) render();
        }, () => { requested = false; });
    });

    document.getElementById('azkar-tab-controls').addEventListener('click', event => {
        if (!event.target.closest('[data-mode]')) return;
        visible = false;
        panel.hidden = true;
        standard.hidden = false;
        tab.classList.remove('active');
        tab.setAttribute('aria-pressed', 'false');
    });

    function updateLabel() {
        label.textContent = titles[{ ar: 0, en: 1, ur: 2 }[document.documentElement.lang] ?? 0];
    }
    updateLabel();
    window.addEventListener('zad:language-change', () => {
        updateLabel();
        if (visible && panel.closest('.active-service-view')) render();
    });
})();
