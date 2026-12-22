/* Non-blocking top progress bar, instant tab feedback, and smart document prefetch. */
(() => {
    if (window.ZadRouteLoading) return;
    let loader, watchdog, pendingNavState, revision = 0;
    const root = document.documentElement;
    const excerpts = location.hash.split('?')[0] === '#islamic-media';
    const INTERNAL_PAGE_RE = /\/(?:index|services|settings|privacy|admin|embed|app)\.html$/;
    const prefetchedUrls = new Set();
    const onDemandServices = () => Boolean(window.Capacitor?.isNativePlatform?.() ||
        window.matchMedia?.('(pointer: coarse)').matches ||
        /Android|iPhone|iPad|iPod/.test(navigator.userAgent));

    function prefetchDoc(urlStr) {
        try {
            if (navigator.connection && navigator.connection.saveData) return;
            const url = new URL(urlStr, location.href);
            if (url.origin !== location.origin || !INTERNAL_PAGE_RE.test(url.pathname)) return;
            if (url.pathname === location.pathname && url.search === location.search) return;
            const key = url.origin + url.pathname + url.search;
            if (prefetchedUrls.has(key) || !document.head) return;
            prefetchedUrls.add(key);
            const link = document.createElement('link');
            link.rel = 'prefetch';
            link.as = 'document';
            link.href = url.pathname + url.search;
            document.head.appendChild(link);
        } catch (_) {}
    }

    function hide() {
        revision++;
        clearTimeout(watchdog);
        loader?.remove();
        loader = null;
        if (pendingNavState) {
            for (const { link, active, current } of pendingNavState) {
                link.classList.toggle('active', active);
                if (current === null) link.removeAttribute('aria-current');
                else link.setAttribute('aria-current', current);
            }
            pendingNavState = null;
        }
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
        requestAnimationFrame(() => {
            if (revision === current) hide();
        });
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
    window.ZadRouteLoading = { show, hide, ready, prefetch: prefetchDoc, onDemandServices };
    if (document.readyState === 'loading') {
        if (excerpts) root.classList.add('zad-excerpts-pending');
        show();
        document.addEventListener('DOMContentLoaded', () => {
            ready();
            if (typeof window.requestIdleCallback === 'function') {
                window.requestIdleCallback(warmPrimarySiblings, { timeout: 800 });
            } else {
                setTimeout(warmPrimarySiblings, 350);
            }
        }, { once: true });
    }
    window.addEventListener('pageshow', event => { if (event.persisted) hide(); });
    window.addEventListener('pagehide', hide);

    function triggerNavHaptic() {
        try {
            if (window.ZadNativeUI && typeof window.ZadNativeUI.hapticTap === 'function') {
                window.ZadNativeUI.hapticTap();
            }
        } catch (_) {}
    }

    function highlightNavLink(link) {
        const navContainer = link?.closest?.('.mobilebar, header.top .links');
        if (!navContainer) return;
        const alreadyActive = link.classList.contains('active');
        navContainer.querySelectorAll('a.active').forEach(a => {
            a.classList.remove('active');
            a.removeAttribute('aria-current');
        });
        link.classList.add('active');
        link.setAttribute('aria-current', 'page');
        if (!alreadyActive && navContainer.classList.contains('mobilebar')) {
            triggerNavHaptic();
        }
    }

    // Warm on intent, but never select a tab for a cancelled touch or a scroll.
    let lastIntentAt = 0;
    function handleIntent(event) {
        const now = Date.now();
        if (now - lastIntentAt < 80) return;
        const link = event.target?.closest?.('a[href]');
        if (!link) return;
        lastIntentAt = now;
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
        if (url.pathname === location.pathname && url.search === location.search) {
            const nav = link.closest('.mobilebar');
            if (!nav) return;
            // Re-selecting the current tab must not reload the WebView.
            if (url.hash === location.hash || (!location.hash && url.hash === '#home')) {
                event.preventDefault();
                highlightNavLink(link);
                window.scrollTo({ top: 0, behavior: 'instant' });
            }
            return;
        }

        // Restore the source tab before it enters the back/forward cache, or if
        // navigation fails. Otherwise iOS Back can show the destination highlighted.
        if (!pendingNavState) {
            pendingNavState = [...document.querySelectorAll('.mobilebar a, header.top .links a')].map(link => ({
                link, active: link.classList.contains('active'), current: link.getAttribute('aria-current')
            }));
        }
        highlightNavLink(link);
        show();
    });
})();
