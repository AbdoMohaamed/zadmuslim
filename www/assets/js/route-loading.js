/* Non-blocking top progress bar, instant tab feedback, and smart document prefetch. */
(() => {
    if (window.ZadRouteLoading) return;
    let loader, watchdog, revision = 0;
    const root = document.documentElement;
    const excerpts = location.hash.split('?')[0] === '#islamic-media';
    const INTERNAL_PAGE_RE = /\/(?:index|services|settings|privacy|admin|embed|app)\.html$/;
    const prefetchedUrls = new Set();

    function prefetchDoc(urlStr) {
        try {
            if (navigator.connection && navigator.connection.saveData) return;
            const url = new URL(urlStr, location.href);
            if (url.origin !== location.origin || !INTERNAL_PAGE_RE.test(url.pathname)) return;
            if (url.pathname === location.pathname && url.search === location.search) return;
            const key = url.origin + url.pathname;
            if (prefetchedUrls.has(key) || !document.head) return;
            prefetchedUrls.add(key);
            const link = document.createElement('link');
            link.rel = 'prefetch';
            link.as = 'document';
            link.href = url.pathname;
            document.head.appendChild(link);
        } catch (_) {}
    }

    function hide() {
        revision++;
        clearTimeout(watchdog);
        loader?.remove();
        loader = null;
        root.classList.remove('zad-excerpts-pending');
    }
    function show() {
        revision++;
        clearTimeout(watchdog);
        if (!loader) {
            let language = root.lang;
            try { language = localStorage.getItem('zad_language') || language; } catch (_) {}
            const labels = {
                ar: excerpts ? 'جارٍ تحميل المقتطفات…' : 'جارٍ تحميل المحتوى…',
                en: excerpts ? 'Loading excerpts…' : 'Loading content…',
                ur: excerpts ? 'اقتباسات لوڈ ہو رہے ہیں…' : 'مواد لوڈ ہو رہا ہے…'
            };
            language = ['ar', 'en', 'ur'].includes(language) ? language : 'ar';
            loader = document.createElement('div');
            loader.id = 'zad-route-loader';
            loader.lang = language;
            loader.dir = language === 'en' ? 'ltr' : 'rtl';
            loader.setAttribute('role', 'status');
            loader.setAttribute('data-i18n-skip', '');
            const ring = document.createElement('span');
            ring.className = 'zad-loading-ring';
            ring.setAttribute('aria-hidden', 'true');
            const srText = document.createElement('span');
            srText.className = 'zad-route-sr-label';
            srText.textContent = labels[language];
            loader.append(ring, srText);
            // Outside body: language and persistent-radio visibility rules must not hide it.
            root.appendChild(loader);
        }
        // A failed/cancelled navigation must never permanently cover usable content.
        watchdog = setTimeout(hide, 12000);
    }
    function ready() {
        const current = revision;
        requestAnimationFrame(() => requestAnimationFrame(() => {
            if (revision === current) hide();
        }));
    }
    function warmPrimarySiblings() {
        const page = location.pathname.split('/').pop() || 'index.html';
        if (page === 'index.html' || page === '') prefetchDoc('services.html');
        else if (page === 'services.html') prefetchDoc('index.html');
        else {
            prefetchDoc('index.html');
            prefetchDoc('services.html');
        }
    }
    window.ZadRouteLoading = { show, hide, ready, prefetch: prefetchDoc };
    if (document.readyState === 'loading') {
        if (excerpts) root.classList.add('zad-excerpts-pending');
        show();
        document.addEventListener('DOMContentLoaded', () => {
            ready();
            if (typeof window.requestIdleCallback === 'function') {
                window.requestIdleCallback(warmPrimarySiblings, { timeout: 1500 });
            } else {
                setTimeout(warmPrimarySiblings, 800);
            }
        }, { once: true });
    }
    window.addEventListener('pageshow', event => { if (event.persisted) hide(); });
    window.addEventListener('pagehide', hide);

    // Prefetch internal pages on touch/pointer intent before click completes
    function handleIntent(event) {
        const link = event.target?.closest?.('a[href]');
        if (!link) return;
        prefetchDoc(link.href);
    }
    document.addEventListener('pointerdown', handleIntent, { passive: true, capture: true });
    document.addEventListener('touchstart', handleIntent, { passive: true, capture: true });

    // Do not intercept navigation; give instant optimistic highlight on nav tabs + show non-blocking bar.
    document.addEventListener('click', event => {
        const link = event.target.closest?.('a[href]');
        if (!link || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey || link.hasAttribute('download') || (link.target && link.target !== '_self')) return;
        let url;
        try { url = new URL(link.href, location.href); } catch (_) { return; }
        if (url.origin !== location.origin || !INTERNAL_PAGE_RE.test(url.pathname)) return;
        if (url.pathname === location.pathname && url.search === location.search) return;

        // Optimistic instant active state on mobilebar / top nav for zero-latency feel
        const navContainer = link.closest?.('.mobilebar, header.top .links');
        if (navContainer) {
            navContainer.querySelectorAll('a.active').forEach(a => a.classList.remove('active'));
            link.classList.add('active');
        }
        show();
    });
})();
