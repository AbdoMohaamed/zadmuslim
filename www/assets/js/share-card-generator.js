/**
 * share-card-generator.js
 * محرك توليد بطاقات "شارك الأجر" لقصص الواتساب وإنستغرام (Viral Story Cards)
 * يتيح للمستخدم تحويل أي آية أو ذكر أو دعاء لبطاقة ستوري احترافية عالية الدقة 1080x1920 بضغطة زر
 * لتطبيق زاد المسلم
 */

(function(window, document) {
    "use strict";
    const label = text => window.ZadI18n?.t(text) ?? text;

    let logoRequest;

    function loadBrandLogo() {
        if (!logoRequest) {
            logoRequest = new Promise(resolve => {
                const logo = new window.Image();
                const finish = image => {
                    window.clearTimeout(timeout);
                    resolve(image);
                };
                const timeout = window.setTimeout(() => finish(null), 1800);
                logo.onload = () => finish(logo);
                logo.onerror = () => finish(null);
                logo.src = 'assets/branding/app-logo.png';
            }).then(logo => {
                if (!logo) logoRequest = null;
                return logo;
            });
        }
        return logoRequest;
    }

    const STYLES = {
        "mihrab_noor": {
            id: "mihrab_noor",
            name: "محراب النور",
            icon: "fa-mosque"
        },
        "twilight_mosque": {
            id: "twilight_mosque",
            name: "سحر الفجر",
            icon: "fa-moon"
        },
        "royal_minimal": {
            id: "royal_minimal",
            name: "مينيمال ملكي",
            icon: "fa-wand-magic-sparkles"
        }
    };

    const THEMES = {
        "royal_dark": {
            id: "royal_dark",
            name: "داكن ملكي 🌌",
            isLight: false,
            swatch: "linear-gradient(135deg, #072219, #0f3a2c)",
            swatchBorder: "#D4AF37",
            bgGradient: ["#04130E", "#0B291F", "#051711"],
            glowCenter: "rgba(212, 175, 55, 0.16)",
            glowTop: "rgba(244, 206, 102, 0.30)",
            vignette: "rgba(0, 0, 0, 0.45)",
            archFill: ["rgba(18, 62, 46, 0.42)", "rgba(5, 22, 16, 0.66)", "rgba(4, 15, 11, 0.85)"],
            mashrabiya: "rgba(224, 189, 86, 0.55)",
            skyGradient: ["#071321", "#0C2930", "#16423C", "#4A4329", "#091713"],
            dawnGlow: "rgba(246, 198, 92, 0.44)",
            mosqueBack: "rgba(8, 28, 22, 0.72)",
            mosqueFront: "#04110D",
            mosqueFooterPrimary: "#FBF3DC",
            mosqueFooterSecondary: "#9AB9AC",
            minimalBg: ["#12241D", "#08120E", "#040806"],
            primaryText: "#FFF7DF",
            textShadow: "rgba(0, 0, 0, 0.50)",
            secondaryText: "#A9C8BA",
            accentGold: "#E8C667",
            brightGold: "#F6D97E",
            borderColor: "rgba(232, 195, 92, 0.65)",
            subtleBorder: "rgba(232, 195, 92, 0.24)",
            badgeBg: "rgba(212, 175, 55, 0.15)",
            badgeText: "#F2D77E",
            refBg: "rgba(212, 175, 55, 0.12)"
        },
        "parchment_gold": {
            id: "parchment_gold",
            name: "ورقي مذهّب 📜",
            isLight: true,
            swatch: "linear-gradient(135deg, #FBF8F1, #EAE0CD)",
            swatchBorder: "#A37A1E",
            bgGradient: ["#FCF9F2", "#F4EDE0", "#EAE0CD"],
            glowCenter: "rgba(196, 152, 54, 0.14)",
            glowTop: "rgba(255, 245, 214, 0.72)",
            vignette: "rgba(120, 92, 34, 0.14)",
            archFill: ["rgba(255, 253, 247, 0.72)", "rgba(248, 241, 226, 0.78)", "rgba(239, 228, 206, 0.88)"],
            mashrabiya: "rgba(158, 116, 22, 0.36)",
            skyGradient: ["#FDF8EB", "#F9EED4", "#F2DDB0", "#E4C484", "#13342A"],
            dawnGlow: "rgba(255, 248, 220, 0.65)",
            mosqueBack: "rgba(24, 68, 54, 0.42)",
            mosqueFront: "#0E2F25",
            mosqueFooterPrimary: "#FBF3DC",
            mosqueFooterSecondary: "#B8D2C6",
            minimalBg: ["#FFFDF7", "#F6EFE0", "#EBE0CA"],
            primaryText: "#163028",
            textShadow: "rgba(255, 255, 255, 0.55)",
            secondaryText: "#4D665D",
            accentGold: "#9E7416",
            brightGold: "#B5851A",
            borderColor: "rgba(158, 116, 22, 0.58)",
            subtleBorder: "rgba(158, 116, 22, 0.24)",
            badgeBg: "rgba(158, 116, 22, 0.11)",
            badgeText: "#7F5B0D",
            refBg: "rgba(158, 116, 22, 0.10)"
        },
        "emerald_luminous": {
            id: "emerald_luminous",
            name: "أخضر زمردي 🌿",
            isLight: false,
            swatch: "linear-gradient(135deg, #093527, #135A43)",
            swatchBorder: "#E5C35A",
            bgGradient: ["#06261B", "#0F4A37", "#072B1F"],
            glowCenter: "rgba(52, 211, 153, 0.16)",
            glowTop: "rgba(232, 199, 94, 0.30)",
            vignette: "rgba(2, 16, 11, 0.42)",
            archFill: ["rgba(19, 86, 64, 0.44)", "rgba(8, 42, 31, 0.64)", "rgba(5, 28, 20, 0.84)"],
            mashrabiya: "rgba(232, 199, 94, 0.50)",
            skyGradient: ["#052017", "#0B3D2D", "#155D45", "#435933", "#072118"],
            dawnGlow: "rgba(236, 206, 108, 0.40)",
            mosqueBack: "rgba(9, 44, 33, 0.72)",
            mosqueFront: "#041B14",
            mosqueFooterPrimary: "#FFFFFF",
            mosqueFooterSecondary: "#BBE7D7",
            minimalBg: ["#0F4332", "#08291E", "#041610"],
            primaryText: "#FFFFFF",
            textShadow: "rgba(0, 0, 0, 0.42)",
            secondaryText: "#BBE7D7",
            accentGold: "#E8C75E",
            brightGold: "#F7DF8D",
            borderColor: "rgba(232, 199, 94, 0.64)",
            subtleBorder: "rgba(232, 199, 94, 0.24)",
            badgeBg: "rgba(232, 199, 94, 0.16)",
            badgeText: "#F7DF8D",
            refBg: "rgba(232, 199, 94, 0.14)"
        },
        "makkah_night": {
            id: "makkah_night",
            name: "ليل مكي 🕋",
            isLight: false,
            swatch: "linear-gradient(135deg, #0D0E12, #1D1A14)",
            swatchBorder: "#E0BA4E",
            bgGradient: ["#0A0B0E", "#17140F", "#090A0D"],
            glowCenter: "rgba(218, 178, 66, 0.18)",
            glowTop: "rgba(238, 198, 84, 0.30)",
            vignette: "rgba(0, 0, 0, 0.55)",
            archFill: ["rgba(38, 32, 20, 0.48)", "rgba(18, 15, 11, 0.72)", "rgba(8, 8, 9, 0.90)"],
            mashrabiya: "rgba(229, 190, 78, 0.52)",
            skyGradient: ["#07080B", "#14120F", "#251E13", "#4A3A1E", "#08080A"],
            dawnGlow: "rgba(238, 194, 82, 0.42)",
            mosqueBack: "rgba(24, 20, 14, 0.74)",
            mosqueFront: "#070709",
            mosqueFooterPrimary: "#FFF5D6",
            mosqueFooterSecondary: "#C7B894",
            minimalBg: ["#191610", "#0D0C0A", "#050506"],
            primaryText: "#FFF5D6",
            textShadow: "rgba(0, 0, 0, 0.58)",
            secondaryText: "#C7B894",
            accentGold: "#E5BE4E",
            brightGold: "#F6DA81",
            borderColor: "rgba(229, 190, 78, 0.66)",
            subtleBorder: "rgba(229, 190, 78, 0.24)",
            badgeBg: "rgba(229, 190, 78, 0.15)",
            badgeText: "#F6DA81",
            refBg: "rgba(229, 190, 78, 0.12)"
        }
    };

    function getSavedPref(key, allowed, fallback) {
        try {
            const val = window.localStorage?.getItem(key);
            if (val && allowed[val]) return val;
        } catch (_) {}
        return fallback;
    }

    function savePref(key, val) {
        try {
            window.localStorage?.setItem(key, val);
        } catch (_) {}
    }

    let currentCardState = {
        text: "﴿فَإِنَّ مَعَ الْعُسْرِ يُسْرًا ۝ إِنَّ مَعَ الْعُسْرِ يُسْرًا﴾",
        title: "آية كريمة",
        ref: "سورة الشرح: 5-6",
        subtitle: "بشارة ربانية بالفرج واليسر",
        theme: "royal_dark",
        style: "mihrab_noor"
    };

    const ShareCardGenerator = {
        init() {
            window.addEventListener('zad:language-change', () => {
                const modal = document.getElementById('zad-share-card-modal');
                if (!modal) return;
                const customInput = modal.querySelector('#share-custom-dhikr-text');
                if (customInput && !customInput.value.trim()) {
                    customInput.dir = document.documentElement.dir || 'rtl';
                }
                this.renderCanvas();
            });
            // الاستماع لأي أزرار مشاركة تحمل الصنف .btn-share-as-card
            document.addEventListener("click", (e) => {
                const btn = e.target.closest(".btn-share-as-card");
                if (btn) {
                    e.preventDefault();
                    e.stopPropagation();
                    const text = btn.getAttribute("data-card-text") || "";
                    const title = btn.getAttribute("data-card-title") || "زاد المسلم";
                    const ref = btn.getAttribute("data-card-ref") || "";
                    const subtitle = btn.getAttribute("data-card-sub") || "";
                    this.openModal({ text, title, ref, subtitle });
                }
            });
        },

        openShareModal(params) {
            return this.openModal(params);
        },

        openModal(params) {
            this.closeModal();
            this.returnFocus = document.activeElement;
            const savedTheme = getSavedPref('zad_share_theme', THEMES, 'royal_dark');
            const savedStyle = getSavedPref('zad_share_style', STYLES, 'mihrab_noor');
            currentCardState = {
                text: params.text || currentCardState.text,
                title: params.title || "آية مباركة",
                ref: params.ref || "زاد المسلم",
                subtitle: params.subtitle || "",
                theme: THEMES[params.theme] ? params.theme : savedTheme,
                style: STYLES[params.style] ? params.style : savedStyle,
                format: params.format === "square" ? "square" : "story",
                dailyVerse: !!params.dailyVerse
            };

            let modal = document.getElementById("zad-share-card-modal");
            if (modal) modal.remove();

            const modalHtml = `
                <div class="modal-overlay active" id="zad-share-card-modal" onclick="if(event.target===this)ShareCardGenerator.closeModal();" style="z-index: 100000;">
                    <div class="modal-card modal-box share-card-modal-box" role="dialog" aria-modal="true" aria-labelledby="share-card-heading">
                        <div class="modal-head">
                            <div class="modal-head-title">
                                <i class="fa-solid fa-camera-retro text-gold"></i>
                                <span id="share-card-heading">مشاركة البطاقة كصورة</span>
                            </div>
                            <button type="button" class="btn-close-modal" aria-label="إغلاق" onclick="ShareCardGenerator.closeModal();">&times;</button>
                        </div>
                        <div class="modal-body-content share-modal-layout">
                            <div class="share-card-preview-area">
                                <div class="canvas-aspect-wrapper">
                                    <canvas id="zad-story-canvas" width="1080" height="1920" role="img"></canvas>
                                </div>
                            </div>
                            <div class="share-card-controls">
                                <details class="share-custom-dhikr">
                                    <summary class="share-custom-dhikr-trigger">
                                        <span class="share-custom-dhikr-title">
                                            <i class="fa-solid fa-pen-nib" aria-hidden="true"></i>
                                            <span>اكتب ذكرك</span>
                                        </span>
                                        <i class="fa-solid fa-chevron-down share-custom-dhikr-chevron" aria-hidden="true"></i>
                                    </summary>
                                    <div class="share-custom-dhikr-body">
                                        <div class="share-custom-dhikr-meta">
                                            <label class="control-label" for="share-custom-dhikr-text">نص الذكر</label>
                                            <span class="share-custom-dhikr-count" aria-hidden="true">0 / 240</span>
                                        </div>
                                        <textarea id="share-custom-dhikr-text" class="share-custom-dhikr-textarea" dir="${document.documentElement.dir || 'rtl'}" rows="3" maxlength="240" placeholder="اكتب الذكر أو الدعاء الذي ترغب في مشاركته..."></textarea>
                                    </div>
                                </details>
                                <div class="share-format-options" role="group" aria-label="مقاس الصورة">
                                    <button type="button" class="theme-pill-btn" data-format="story" onclick="ShareCardGenerator.switchFormat('story')">ستوري / ريلز · 9:16</button>
                                    <button type="button" class="theme-pill-btn" data-format="square" onclick="ShareCardGenerator.switchFormat('square')">منشور مربع · 1:1</button>
                                </div>

                                <label class="control-label">اختر نمط التصميم:</label>
                                <div class="style-selection-row" role="group" aria-label="نمط التصميم">
                                    <button type="button" class="style-pill-btn ${currentCardState.style === 'mihrab_noor' ? 'active' : ''}" data-style="mihrab_noor" aria-pressed="${currentCardState.style === 'mihrab_noor'}" onclick="ShareCardGenerator.switchStyle('mihrab_noor')">
                                        <i class="fa-solid fa-mosque" aria-hidden="true"></i>
                                        <span>محراب النور</span>
                                    </button>
                                    <button type="button" class="style-pill-btn ${currentCardState.style === 'twilight_mosque' ? 'active' : ''}" data-style="twilight_mosque" aria-pressed="${currentCardState.style === 'twilight_mosque'}" onclick="ShareCardGenerator.switchStyle('twilight_mosque')">
                                        <i class="fa-solid fa-moon" aria-hidden="true"></i>
                                        <span>سحر الفجر</span>
                                    </button>
                                    <button type="button" class="style-pill-btn ${currentCardState.style === 'royal_minimal' ? 'active' : ''}" data-style="royal_minimal" aria-pressed="${currentCardState.style === 'royal_minimal'}" onclick="ShareCardGenerator.switchStyle('royal_minimal')">
                                        <i class="fa-solid fa-wand-magic-sparkles" aria-hidden="true"></i>
                                        <span>مينيمال ملكي</span>
                                    </button>
                                </div>

                                <label class="control-label">اختر مظهر وألوان البطاقة:</label>
                                <div class="theme-selection-row">
                                    <button type="button" class="theme-pill-btn ${currentCardState.theme === 'royal_dark' ? 'active' : ''}" data-theme-id="royal_dark" onclick="ShareCardGenerator.switchTheme('royal_dark', this)">
                                        <span class="theme-swatch-dot" style="background:${THEMES.royal_dark.swatch};border-color:${THEMES.royal_dark.swatchBorder};" aria-hidden="true"></span>
                                        <span>داكن ملكي</span>
                                    </button>
                                    <button type="button" class="theme-pill-btn ${currentCardState.theme === 'parchment_gold' ? 'active' : ''}" data-theme-id="parchment_gold" onclick="ShareCardGenerator.switchTheme('parchment_gold', this)">
                                        <span class="theme-swatch-dot" style="background:${THEMES.parchment_gold.swatch};border-color:${THEMES.parchment_gold.swatchBorder};" aria-hidden="true"></span>
                                        <span>ورقي مذهّب</span>
                                    </button>
                                    <button type="button" class="theme-pill-btn ${currentCardState.theme === 'emerald_luminous' ? 'active' : ''}" data-theme-id="emerald_luminous" onclick="ShareCardGenerator.switchTheme('emerald_luminous', this)">
                                        <span class="theme-swatch-dot" style="background:${THEMES.emerald_luminous.swatch};border-color:${THEMES.emerald_luminous.swatchBorder};" aria-hidden="true"></span>
                                        <span>أخضر زمردي</span>
                                    </button>
                                    <button type="button" class="theme-pill-btn ${currentCardState.theme === 'makkah_night' ? 'active' : ''}" data-theme-id="makkah_night" onclick="ShareCardGenerator.switchTheme('makkah_night', this)">
                                        <span class="theme-swatch-dot" style="background:${THEMES.makkah_night.swatch};border-color:${THEMES.makkah_night.swatchBorder};" aria-hidden="true"></span>
                                        <span>ليل مكي</span>
                                    </button>
                                </div>

                                <div class="share-primary-actions">
                                    <button type="button" class="btn btn-share-story" onclick="ShareCardGenerator.shareDirectlyToStory();">
                                        <i class="fa-solid fa-share-nodes"></i> <span>مشاركة الصورة</span>
                                    </button>
                                    <button type="button" class="btn btn-solid btn-download-story" onclick="ShareCardGenerator.downloadCardImage();">
                                        <i class="fa-solid fa-download"></i> <span>حفظ الصورة</span>
                                    </button>
                                    <button type="button" class="btn btn-outline btn-copy-story-text" ${currentCardState.dailyVerse ? 'hidden' : ''} onclick="ShareCardGenerator.copyCardText();">
                                        <i class="fa-solid fa-copy"></i> <span>نسخ النص</span>
                                    </button>
                                </div>
                                <p class="share-hint-txt">اختر التطبيق من قائمة المشاركة وأكمل النشر بنفسك، أو احفظ الصورة لاستخدامها لاحقًا.</p>
                                <p id="share-card-status" role="status" aria-live="polite"></p>
                            </div>
                        </div>
                    </div>
                </div>
            `;

            document.body.insertAdjacentHTML("beforeend", modalHtml);

            const dialog = document.getElementById('zad-share-card-modal');
            const editor = dialog.querySelector('.share-custom-dhikr');
            const input = editor.querySelector('textarea');
            const counter = editor.querySelector('.share-custom-dhikr-count');
            const copy = dialog.querySelector('.btn-copy-story-text');
            const original = { ...currentCardState };
            const syncInputDir = () => {
                input.dir = input.value.trim() ? 'auto' : (document.documentElement.dir || 'rtl');
            };
            const updateDhikr = () => {
                syncInputDir();
                if (counter) counter.textContent = `${input.value.length} / 240`;
                const { text, title, ref, subtitle } = original;
                Object.assign(currentCardState, editor.open
                    ? { text: input.value.trim(), title: 'ذكر مخصص', ref: '', subtitle: '' }
                    : { text, title, ref, subtitle });
                copy.hidden = !editor.open && original.dailyVerse;
                copy.disabled = !currentCardState.text;
                this.renderCanvas();
            };
            syncInputDir();
            editor.addEventListener('toggle', () => {
                updateDhikr();
                if (editor.open) setTimeout(() => input.focus(), 40);
            });
            input.addEventListener('input', updateDhikr);
            dialog.querySelector('.btn-close-modal').focus();
            dialog.onkeydown = e => {
                if (e.key === 'Escape') { e.preventDefault(); this.closeModal(); }
                if (e.key === 'Tab') {
                    const buttons = [...dialog.querySelectorAll('button:not([hidden]):not(:disabled), summary, details[open] textarea')];
                    const first = buttons[0], last = buttons[buttons.length - 1];
                    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
                    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
                }
            };
            this.switchFormat(currentCardState.format);
        },

        closeModal() {
            this.renderVersion = (this.renderVersion || 0) + 1;
            this.prepared = null;
            document.getElementById('zad-share-card-modal')?.remove();
            this.returnFocus?.focus();
        },
        status(text) { const el = document.getElementById('share-card-status'); if (el) el.textContent = text; },
        switchFormat(format) {
            currentCardState.format = format === 'square' ? 'square' : 'story';
            document.querySelectorAll('#zad-share-card-modal [data-format]').forEach(button => {
                const selected = button.dataset.format === currentCardState.format;
                button.classList.toggle('active', selected); button.setAttribute('aria-pressed', String(selected));
            });
            this.renderCanvas();
        },

        switchStyle(styleId) {
            currentCardState.style = STYLES[styleId] ? styleId : 'mihrab_noor';
            savePref('zad_share_style', currentCardState.style);
            document.querySelectorAll('#zad-share-card-modal [data-style]').forEach(button => {
                const selected = button.dataset.style === currentCardState.style;
                button.classList.toggle('active', selected);
                button.setAttribute('aria-pressed', String(selected));
            });
            this.renderCanvas();
        },

        switchTheme(themeId, btn) {
            currentCardState.theme = THEMES[themeId] ? themeId : 'royal_dark';
            savePref('zad_share_theme', currentCardState.theme);
            document.querySelectorAll(".theme-selection-row .theme-pill-btn").forEach(b => {
                const active = btn ? b === btn : b.dataset.themeId === currentCardState.theme;
                b.classList.toggle("active", active);
            });
            this.renderCanvas();
        },

        async renderCanvas() {
            const canvas = document.getElementById("zad-story-canvas");
            if (!canvas) return;
            canvas.setAttribute('aria-label', label('معاينة صورة المشاركة'));
            const version = this.renderVersion = (this.renderVersion || 0) + 1;
            this.prepared = null;
            const buttons = document.querySelectorAll('#zad-share-card-modal .btn-share-story, #zad-share-card-modal .btn-download-story');
            buttons.forEach(button => button.disabled = true);
            if (!currentCardState.text) {
                canvas.getContext('2d')?.clearRect(0, 0, canvas.width, canvas.height);
                this.status(label('اكتب نص الذكر أولًا.'));
                return;
            }
            this.status('جارٍ تجهيز الصورة…');
            try {
            const [logo] = await Promise.all([
                loadBrandLogo(),
                ...(document.fonts ? [
                    document.fonts.load("bold 62px Amiri", currentCardState.text),
                    document.fonts.load("bold 34px Cairo", currentCardState.ref)
                ] : [])
            ]);
            if (version !== this.renderVersion || !canvas.isConnected) return;
            canvas.height = currentCardState.format === 'square' ? 1080 : 1920;
            canvas.parentElement.style.aspectRatio = `1080 / ${canvas.height}`;
            const ctx = canvas.getContext("2d");
            if (!ctx) throw new Error('Canvas unavailable');
            ctx.direction = document.documentElement.dir || 'rtl';
            const w = canvas.width;
            const h = canvas.height;
            const t = THEMES[currentCardState.theme] || THEMES.royal_dark;
            const style = STYLES[currentCardState.style] ? currentCardState.style : 'mihrab_noor';

            if (style === 'twilight_mosque') {
                this.renderTwilightMosqueStyle(ctx, w, h, t, logo);
            } else if (style === 'royal_minimal') {
                this.renderRoyalMinimalStyle(ctx, w, h, t, logo);
            } else {
                this.renderMihrabNoorStyle(ctx, w, h, t, logo);
            }

            const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
            if (version !== this.renderVersion || !canvas.isConnected) return;
            if (!blob) throw new Error('Image export failed');
            this.prepared = { file: new File([blob], `zadmuslim-${currentCardState.format}.png`, {type:'image/png'}), base64: canvas.toDataURL('image/png').split(',')[1] };
            buttons.forEach(button => button.disabled = false);
            this.status('الصورة جاهزة للمشاركة أو الحفظ');
            } catch (error) { if (version === this.renderVersion) this.status('تعذّر تجهيز الصورة. جرّب اختيار المقاس مرة أخرى.'); }
        },

        drawRadialGlow(ctx, x0, y0, r0, x1, y1, r1, stops, rect) {
            if (typeof ctx.createRadialGradient !== 'function') return;
            const g = ctx.createRadialGradient(x0, y0, r0, x1, y1, r1);
            if (!g) return;
            for (const [offset, color] of stops) g.addColorStop(offset, color);
            ctx.fillStyle = g;
            if (rect) ctx.fillRect(rect[0], rect[1], rect[2], rect[3]);
            else {
                ctx.beginPath();
                ctx.arc(x1, y1, r1, 0, Math.PI * 2);
                ctx.fill();
            }
        },

        drawDiamond(ctx, cx, cy, r) {
            ctx.beginPath();
            ctx.moveTo(cx, cy - r);
            ctx.lineTo(cx + r, cy);
            ctx.lineTo(cx, cy + r);
            ctx.lineTo(cx - r, cy);
            ctx.closePath();
            ctx.fill();
        },

        drawStar(ctx, x, y, r, alpha, color) {
            ctx.save();
            ctx.globalAlpha = alpha;
            ctx.fillStyle = color;
            ctx.beginPath();
            ctx.moveTo(x, y - r);
            ctx.quadraticCurveTo(x, y, x + r, y);
            ctx.quadraticCurveTo(x, y, x, y + r);
            ctx.quadraticCurveTo(x, y, x - r, y);
            ctx.quadraticCurveTo(x, y, x, y - r);
            ctx.closePath();
            ctx.fill();
            ctx.restore();
        },

        drawCrescent(ctx, cx, cy, r, color) {
            ctx.save();
            ctx.translate(cx, cy);
            ctx.rotate(-0.35);
            ctx.fillStyle = color;
            ctx.beginPath();
            ctx.arc(0, 0, r, 0.22 * Math.PI, 1.78 * Math.PI, false);
            ctx.arc(r * 0.44, 0, r * 0.82, 1.68 * Math.PI, 0.32 * Math.PI, true);
            ctx.closePath();
            ctx.fill();
            ctx.restore();
        },

        drawMashrabiyaPattern(ctx, w, h, strokeColor) {
            ctx.save();
            ctx.strokeStyle = strokeColor;
            ctx.lineWidth = 1;
            const step = 128;
            for (let y = -step; y < h + step; y += step) {
                for (let x = -step; x < w + step; x += step) {
                    const cx = x + ((Math.floor(y / step) % 2) * step) / 2;
                    const cy = y;
                    const dist = Math.hypot(cx - w / 2, cy - h / 2) / (Math.max(w, h) * 0.65);
                    ctx.globalAlpha = Math.max(0.02, Math.min(0.14, 0.16 * (1 - Math.abs(dist - 0.55))));
                    ctx.beginPath();
                    for (let i = 0; i < 8; i++) {
                        const ang = (i * Math.PI) / 4;
                        const r = i % 2 === 0 ? 44 : 24;
                        const px = cx + Math.cos(ang) * r;
                        const py = cy + Math.sin(ang) * r;
                        if (i === 0) ctx.moveTo(px, py);
                        else ctx.lineTo(px, py);
                    }
                    ctx.closePath();
                    ctx.stroke();
                }
            }
            ctx.restore();
        },

        drawOrnamentalDivider(ctx, cx, y, halfWidth, t) {
            ctx.save();
            const lineGrad = ctx.createLinearGradient(cx - halfWidth, y, cx + halfWidth, y);
            lineGrad.addColorStop(0, 'rgba(212, 175, 55, 0)');
            lineGrad.addColorStop(0.25, t.borderColor);
            lineGrad.addColorStop(0.5, t.accentGold);
            lineGrad.addColorStop(0.75, t.borderColor);
            lineGrad.addColorStop(1, 'rgba(212, 175, 55, 0)');
            ctx.strokeStyle = lineGrad;
            ctx.lineWidth = 2.2;
            ctx.beginPath();
            ctx.moveTo(cx - halfWidth, y);
            ctx.lineTo(cx - 22, y);
            ctx.moveTo(cx + 22, y);
            ctx.lineTo(cx + halfWidth, y);
            ctx.stroke();

            ctx.fillStyle = t.accentGold;
            this.drawDiamond(ctx, cx, y, 7.5);
            ctx.fillStyle = t.borderColor;
            this.drawDiamond(ctx, cx - 17, y, 3.8);
            this.drawDiamond(ctx, cx + 17, y, 3.8);
            ctx.restore();
        },

        drawBrandRow(ctx, w, h, centerY, logo, opts) {
            ctx.save();
            const name = label("زاد المسلم");
            const tagline = label("زادٌ لقلبك، ونورٌ ليومك • صدقة جارية");
            const logoSize = h === 1080 ? 78 : 92;
            const gap = 22;
            const rtl = ctx.direction !== 'ltr';

            ctx.textAlign = "center";
            ctx.textBaseline = 'middle';
            ctx.font = "24px 'Cairo', Tahoma, sans-serif";
            const textWidth = Math.min(560, ctx.measureText(tagline).width);
            const groupWidth = logo ? logoSize + gap + textWidth : textWidth;
            const left = (w - groupWidth) / 2;
            const textCenter = left + textWidth / 2 + (logo && !rtl ? logoSize + gap : 0);

            if (logo) {
                const logoX = rtl ? left + textWidth + gap : left;
                const logoY = centerY - logoSize / 2;
                ctx.drawImage(logo, logoX, logoY, logoSize, logoSize);
            }

            const isStoryReel = h === 1920;
            ctx.font = "bold 35px 'Cairo', Tahoma, sans-serif";
            ctx.fillStyle = opts.titleColor;
            ctx.fillText(name, textCenter, centerY - (isStoryReel ? 26 : 18));

            ctx.font = "24px 'Cairo', Tahoma, sans-serif";
            ctx.fillStyle = opts.subColor;
            ctx.fillText(tagline, textCenter, centerY + (isStoryReel ? 12 : 22), 560);

            if (isStoryReel) {
                ctx.save();
                ctx.direction = "ltr";
                ctx.font = "600 22px 'Cairo', Tahoma, sans-serif";
                ctx.fillStyle = opts.ringColor || opts.titleColor;
                ctx.globalAlpha = 0.92;
                ctx.fillText("@zadmuslimapp", textCenter, centerY + 46, 560);
                ctx.restore();
            }
            ctx.restore();
        },

        drawFloatingTextBlock(ctx, w, top, bottom, t, options = {}) {
            ctx.save();
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            const rawText = String(currentCardState.text || '').trim();
            let textDir = document.documentElement.dir || 'rtl';
            for (const ch of rawText) {
                if (/[\u0591-\u07FF\uFB1D-\uFDFD\uFE70-\uFEFC]/.test(ch)) { textDir = 'rtl'; break; }
                if (/[A-Za-z]/.test(ch)) { textDir = 'ltr'; break; }
            }
            ctx.direction = textDir;
            const maxWidth = options.maxWidth || (w - 230);
            const maxSize = options.maxSize || 76;
            const subtitleHeight = currentCardState.subtitle ? Math.min(160, (bottom - top) * 0.26) : 0;
            const textAreaHeight = bottom - top - subtitleHeight;
            const fitted = this.fitText(ctx, currentCardState.text.trim(), maxWidth, textAreaHeight, maxSize);
            const textBlockH = fitted.lines.length * fitted.lineHeight;
            const centerY = top + textAreaHeight / 2;

            if (options.softAura) {
                this.drawRadialGlow(ctx, w / 2, centerY, 20, w / 2, centerY, 360, [
                    [0, t.glowCenter],
                    [1, 'rgba(0,0,0,0)']
                ], [90, centerY - 260, w - 180, 520]);
            }

            ctx.fillStyle = t.primaryText;
            ctx.font = `bold ${fitted.size}px 'Amiri', 'Traditional Arabic', serif`;
            ctx.shadowColor = options.shadowColor || t.textShadow;
            ctx.shadowBlur = options.shadowBlur != null ? options.shadowBlur : 18;
            ctx.shadowOffsetY = options.shadowOffsetY != null ? options.shadowOffsetY : 4;
            let y = centerY - textBlockH / 2 + fitted.lineHeight / 2;
            fitted.lines.forEach(line => {
                ctx.fillText(line, w / 2, y);
                y += fitted.lineHeight;
            });
            ctx.shadowBlur = 0;
            ctx.shadowOffsetY = 0;

            let blockBottom = centerY + textBlockH / 2;
            if (currentCardState.subtitle) {
                const subtitle = label(currentCardState.subtitle);
                ctx.direction = /\p{Script=Arabic}/u.test(subtitle) ? 'rtl' : 'ltr';
                const sub = this.fitText(ctx, subtitle, maxWidth - 20, subtitleHeight, 30);
                ctx.fillStyle = t.secondaryText;
                let sy = bottom - subtitleHeight + sub.lineHeight / 2;
                sub.lines.forEach(line => {
                    ctx.fillText(line, w / 2, sy);
                    sy += sub.lineHeight;
                });
                blockBottom = sy;
            }
            ctx.restore();
            return { centerY, blockBottom, fitted };
        },

        /* ==============================================================
           النمط 1: محراب النور (Mihrab Sanctuary)
           ============================================================== */
        renderMihrabNoorStyle(ctx, w, h, t, logo) {
            const sq = h === 1080;
            const grad = ctx.createLinearGradient(0, 0, w * 0.3, h);
            grad.addColorStop(0, t.bgGradient[0]);
            grad.addColorStop(0.5, t.bgGradient[1]);
            grad.addColorStop(1, t.bgGradient[2]);
            ctx.fillStyle = grad;
            ctx.fillRect(0, 0, w, h);

            this.drawMashrabiyaPattern(ctx, w, h, t.mashrabiya);

            // شعاع نور دافئ منسدِل من قمة المحراب
            this.drawRadialGlow(ctx, w / 2, sq ? 175 : 310, 20, w / 2, sq ? 410 : 750, sq ? 640 : 960, [
                [0, t.glowTop],
                [0.42, t.glowCenter],
                [1, 'rgba(0,0,0,0)']
            ], [0, 0, w, h]);

            this.drawRadialGlow(ctx, w / 2, h / 2, w * 0.35, w / 2, h / 2, Math.max(w, h) * 0.74, [
                [0, 'rgba(0,0,0,0)'],
                [1, t.vignette]
            ], [0, 0, w, h]);

            // قوس المحراب المعماري الأندلسي
            const padX = sq ? 68 : 80;
            const archTop = sq ? 70 : 124;
            const archSpring = sq ? 295 : 480;
            const archBottom = h - (sq ? 54 : 96);

            const traceArch = (inset) => {
                const l = padX + inset;
                const r = w - padX - inset;
                const topY = archTop + inset;
                const s = archSpring + inset * 0.4;
                const b = archBottom - inset;
                ctx.beginPath();
                ctx.moveTo(l, b);
                ctx.lineTo(l, s);
                ctx.bezierCurveTo(l, s - (s - topY) * 0.62, w / 2 - (w / 2 - l) * 0.25, topY + (s - topY) * 0.16, w / 2, topY);
                ctx.bezierCurveTo(w / 2 + (r - w / 2) * 0.25, topY + (s - topY) * 0.16, r, s - (s - topY) * 0.62, r, s);
                ctx.lineTo(r, b);
                ctx.closePath();
            };

            ctx.save();
            traceArch(0);
            const innerGrad = ctx.createLinearGradient(0, archTop, 0, archBottom);
            innerGrad.addColorStop(0, t.archFill[0]);
            innerGrad.addColorStop(0.5, t.archFill[1]);
            innerGrad.addColorStop(1, t.archFill[2]);
            ctx.fillStyle = innerGrad;
            ctx.fill();
            ctx.strokeStyle = t.borderColor;
            ctx.lineWidth = 3.5;
            ctx.stroke();

            traceArch(18);
            ctx.strokeStyle = t.subtleBorder;
            ctx.lineWidth = 1.6;
            ctx.stroke();
            ctx.restore();

            // خيط ذهبي يتدلى منه هلال مضيء ونجمة
            const cordEnd = sq ? 154 : 262;
            ctx.save();
            ctx.strokeStyle = t.borderColor;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(w / 2, archTop + 18);
            ctx.lineTo(w / 2, cordEnd - 28);
            ctx.stroke();

            this.drawRadialGlow(ctx, w / 2, cordEnd, 4, w / 2, cordEnd, 82, [
                [0, t.isLight ? 'rgba(181, 133, 26, 0.26)' : 'rgba(248, 219, 128, 0.45)'],
                [1, 'rgba(248, 219, 128, 0)']
            ]);
            this.drawCrescent(ctx, w / 2 - 4, cordEnd, sq ? 22 : 28, t.brightGold);
            this.drawStar(ctx, w / 2 + (sq ? 18 : 22), cordEnd - 7, sq ? 7 : 9, 0.95, t.isLight ? t.accentGold : '#FFF4CE');
            ctx.restore();

            // الترويسة: التصنيف + البسملة + الفاصل
            ctx.save();
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            const categoryText = `✦ ${label(currentCardState.title)} ✦`;
            const titleY = sq ? 214 : 368;
            ctx.font = `bold ${sq ? 25 : 29}px 'Cairo', 'Amiri', Tahoma, sans-serif`;
            ctx.fillStyle = t.accentGold;
            ctx.fillText(categoryText, w / 2, titleY, w - 260);

            const basmalaY = sq ? 270 : 448;
            ctx.direction = 'rtl';
            ctx.font = `bold ${sq ? 36 : 46}px 'Amiri', 'Traditional Arabic', serif`;
            ctx.fillStyle = t.isLight ? t.accentGold : t.brightGold;
            ctx.fillText("بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ", w / 2, basmalaY);
            ctx.restore();

            this.drawOrnamentalDivider(ctx, w / 2, basmalaY + (sq ? 40 : 56), 170, t);

            // النص الرئيسي حرًا ومضيئًا داخل المحراب بدون صندوق جامد
            const textTop = sq ? 330 : 535;
            const textBottom = sq ? 726 : 1320;
            this.drawFloatingTextBlock(ctx, w, textTop, textBottom, t, {
                maxWidth: w - 250,
                maxSize: sq ? 60 : 76,
                softAura: true
            });

            // المرجع
            if (currentCardState.ref) {
                const refText = `— ${label(currentCardState.ref)} —`;
                const refY = sq ? 772 : 1388;
                ctx.save();
                ctx.textAlign = "center";
                ctx.textBaseline = "middle";
                ctx.font = `bold ${sq ? 28 : 34}px 'Cairo', Tahoma, sans-serif`;
                ctx.fillStyle = t.accentGold;
                ctx.fillText(refText, w / 2, refY, w - 240);
                ctx.restore();
            }

            this.drawOrnamentalDivider(ctx, w / 2, sq ? 824 : 1466, 210, t);
            this.drawBrandRow(ctx, w, h, sq ? 918 : 1620, logo, {
                titleColor: t.primaryText,
                subColor: t.secondaryText,
                ringColor: t.borderColor
            });
        },

        /* ==============================================================
           النمط 4: سحر الفجر وقباب المسجد (Twilight Mosque)
           ============================================================== */
        renderTwilightMosqueStyle(ctx, w, h, t, logo) {
            const sq = h === 1080;
            const sky = ctx.createLinearGradient(0, 0, 0, h);
            sky.addColorStop(0, t.skyGradient[0]);
            sky.addColorStop(0.38, t.skyGradient[1]);
            sky.addColorStop(0.7, t.skyGradient[2]);
            sky.addColorStop(0.88, t.skyGradient[3]);
            sky.addColorStop(1, t.skyGradient[4]);
            ctx.fillStyle = sky;
            ctx.fillRect(0, 0, w, h);

            // توهج أفق الفجر خلف القباب
            const horizonY = h - (sq ? 205 : 345);
            this.drawRadialGlow(ctx, w / 2, horizonY, 20, w / 2, horizonY, w * 0.72, [
                [0, t.dawnGlow],
                [0.45, t.glowCenter],
                [1, 'rgba(0,0,0,0)']
            ], [0, 0, w, h]);

            // نجوم السماء
            const starColor = t.isLight ? t.accentGold : '#FFF2C8';
            const stars = [
                [150, 130, 8], [280, 250, 5], [890, 160, 9], [770, 280, 5],
                [405, 110, 4], [675, 145, 6], [125, 375, 5], [955, 385, 6],
                [215, 515, 4], [845, 505, 5]
            ];
            for (const [sx, sy, sr] of stars) {
                this.drawStar(ctx, sx, sy, sr, t.isLight ? 0.45 : 0.75, starColor);
            }

            // هلال مضيء في أعلى السماء
            const moonY = sq ? 116 : 215;
            this.drawRadialGlow(ctx, w / 2, moonY, 8, w / 2, moonY, 125, [
                [0, t.isLight ? 'rgba(181, 133, 26, 0.25)' : 'rgba(255, 232, 154, 0.45)'],
                [1, 'rgba(255, 232, 154, 0)']
            ]);
            this.drawCrescent(ctx, w / 2 - 4, moonY, sq ? 30 : 42, t.isLight ? t.accentGold : '#FCE49B');

            // إطار خارجي نحيف راقٍ
            ctx.save();
            ctx.strokeStyle = t.subtleBorder;
            ctx.lineWidth = 2;
            if (typeof ctx.roundRect === 'function') {
                ctx.beginPath();
                ctx.roundRect(42, 42, w - 84, h - 84, 30);
                ctx.stroke();
            } else {
                ctx.strokeRect(42, 42, w - 84, h - 84);
            }
            ctx.restore();

            // الترويسة
            ctx.save();
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            const categoryText = `✦ ${label(currentCardState.title)} ✦`;
            const titleY = moonY + (sq ? 74 : 114);
            ctx.font = `bold ${sq ? 25 : 29}px 'Cairo', Tahoma, sans-serif`;
            ctx.fillStyle = t.accentGold;
            ctx.fillText(categoryText, w / 2, titleY, w - 220);

            const basmalaY = titleY + (sq ? 50 : 74);
            ctx.direction = 'rtl';
            ctx.font = `bold ${sq ? 36 : 46}px 'Amiri', 'Traditional Arabic', serif`;
            ctx.fillStyle = t.isLight ? t.primaryText : '#FFF4D4';
            ctx.fillText("بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ", w / 2, basmalaY);
            ctx.restore();

            // الآية تطفو في سماء التصميم
            const textTop = basmalaY + (sq ? 36 : 64);
            const textBottom = sq ? 655 : 1200;
            this.drawFloatingTextBlock(ctx, w, textTop, textBottom, t, {
                maxWidth: w - 200,
                maxSize: sq ? 62 : 78,
                shadowColor: t.isLight ? 'rgba(255, 255, 255, 0.55)' : 'rgba(3, 12, 16, 0.65)',
                shadowBlur: 22
            });

            // المرجع فوق القباب
            if (currentCardState.ref) {
                const refText = `— ${label(currentCardState.ref)} —`;
                const refY = sq ? 698 : 1268;
                ctx.save();
                ctx.textAlign = "center";
                ctx.textBaseline = "middle";
                ctx.font = `bold ${sq ? 27 : 34}px 'Cairo', Tahoma, sans-serif`;
                ctx.fillStyle = t.isLight ? t.primaryText : t.brightGold;
                ctx.fillText(refText, w / 2, refY, w - 220);
                ctx.restore();
            }

            // سيلويت قباب ومآذن المسجد المعماري
            const baseY = h - (sq ? 176 : 265);
            ctx.save();
            ctx.fillStyle = t.mosqueBack;
            ctx.beginPath();
            ctx.moveTo(0, h);
            ctx.lineTo(0, baseY + 18);
            ctx.quadraticCurveTo(180, baseY - 45, 340, baseY + 12);
            ctx.quadraticCurveTo(540, baseY - 95, 740, baseY + 12);
            ctx.quadraticCurveTo(900, baseY - 45, w, baseY + 18);
            ctx.lineTo(w, h);
            ctx.closePath();
            ctx.fill();

            ctx.fillStyle = t.mosqueFront;
            ctx.beginPath();
            ctx.moveTo(0, h);
            ctx.lineTo(0, baseY + 34);
            ctx.lineTo(140, baseY + 34);
            // مئذنة يسار
            ctx.lineTo(155, baseY - 120);
            ctx.lineTo(170, baseY - 158);
            ctx.lineTo(185, baseY - 120);
            ctx.lineTo(200, baseY + 34);
            // قبة صغرى يسار
            ctx.lineTo(260, baseY + 34);
            ctx.quadraticCurveTo(335, baseY - 56, 410, baseY + 34);
            // القبة الكبرى المركزية
            ctx.quadraticCurveTo(440, baseY - 104, 540, baseY - 138);
            ctx.quadraticCurveTo(640, baseY - 104, 670, baseY + 34);
            // قبة صغرى يمين
            ctx.quadraticCurveTo(745, baseY - 56, 820, baseY + 34);
            // مئذنة يمين
            ctx.lineTo(880, baseY + 34);
            ctx.lineTo(895, baseY - 120);
            ctx.lineTo(910, baseY - 158);
            ctx.lineTo(925, baseY - 120);
            ctx.lineTo(940, baseY + 34);
            ctx.lineTo(w, baseY + 34);
            ctx.lineTo(w, h);
            ctx.closePath();
            ctx.fill();

            // هلاليات/أهلة ذهبية رقيقة فوق القبة والمئذنتين
            ctx.strokeStyle = t.borderColor;
            ctx.lineWidth = 2.5;
            for (const [fx, fy, fh] of [[540, baseY - 138, 24], [170, baseY - 158, 16], [910, baseY - 158, 16]]) {
                ctx.beginPath();
                ctx.moveTo(fx, fy);
                ctx.lineTo(fx, fy - fh);
                ctx.stroke();
                ctx.fillStyle = t.brightGold;
                ctx.beginPath();
                ctx.arc(fx, fy - fh - 4, 4, 0, Math.PI * 2);
                ctx.fill();
            }
            ctx.restore();

            // شعار زاد المسلم داخل قاعدة السيلويت
            this.drawBrandRow(ctx, w, h, h - (sq ? 74 : 114), logo, {
                titleColor: t.mosqueFooterPrimary,
                subColor: t.mosqueFooterSecondary,
                ringColor: t.borderColor
            });
        },

        /* ==============================================================
           النمط 5: مينيمال ملكي — خط ونور (Royal Minimal)
           ============================================================== */
        renderRoyalMinimalStyle(ctx, w, h, t, logo) {
            const sq = h === 1080;
            const bgGrad = ctx.createLinearGradient(0, 0, 0, h);
            bgGrad.addColorStop(0, t.minimalBg[0]);
            bgGrad.addColorStop(0.55, t.minimalBg[1]);
            bgGrad.addColorStop(1, t.minimalBg[2]);
            ctx.fillStyle = bgGrad;
            ctx.fillRect(0, 0, w, h);

            this.drawRadialGlow(ctx, w / 2, 0, 10, w / 2, 0, 520, [
                [0, t.glowTop],
                [1, 'rgba(0,0,0,0)']
            ], [0, 0, w, h]);

            // خيط نور ذهبي عمودي ينسدل من الحافة العليا
            const lineTopEnd = sq ? 115 : 235;
            const topLineGrad = ctx.createLinearGradient(w / 2, 0, w / 2, lineTopEnd);
            topLineGrad.addColorStop(0, 'rgba(229, 193, 88, 0)');
            topLineGrad.addColorStop(0.5, t.borderColor);
            topLineGrad.addColorStop(1, t.accentGold);
            ctx.save();
            ctx.strokeStyle = topLineGrad;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(w / 2, 0);
            ctx.lineTo(w / 2, lineTopEnd);
            ctx.stroke();
            ctx.fillStyle = t.accentGold;
            this.drawDiamond(ctx, w / 2, lineTopEnd, 7.5);
            ctx.restore();

            // الترويسة المينيمال
            ctx.save();
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            const categoryText = `✦ ${label(currentCardState.title)} ✦`;
            const titleY = lineTopEnd + (sq ? 50 : 72);
            ctx.font = `bold ${sq ? 24 : 28}px 'Cairo', Tahoma, sans-serif`;
            ctx.fillStyle = t.accentGold;
            ctx.fillText(categoryText, w / 2, titleY, w - 200);

            const basmalaY = titleY + (sq ? 54 : 84);
            ctx.direction = 'rtl';
            ctx.font = `normal ${sq ? 35 : 44}px 'Amiri', 'Traditional Arabic', serif`;
            ctx.fillStyle = t.secondaryText;
            ctx.fillText("بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ", w / 2, basmalaY);
            ctx.restore();

            // الخط القرآني المهيب في مركز التصميم
            const footY = h - (sq ? 88 : 148);
            const textTop = basmalaY + (sq ? 38 : 74);
            const textBottom = footY - (sq ? 195 : 320);
            const { blockBottom } = this.drawFloatingTextBlock(ctx, w, textTop, textBottom, t, {
                maxWidth: w - 180,
                maxSize: sq ? 68 : 86,
                shadowColor: t.isLight ? 'rgba(158, 116, 22, 0.14)' : 'rgba(229, 193, 88, 0.18)',
                shadowBlur: 28,
                shadowOffsetY: 0
            });

            // علامة الآية الذهبية ۝ واسم السورة
            const ornamentY = Math.min(blockBottom + (sq ? 40 : 66), footY - (sq ? 156 : 246));
            ctx.save();
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.fillStyle = t.accentGold;
            ctx.font = `bold ${sq ? 42 : 54}px 'Amiri', 'Traditional Arabic', serif`;
            ctx.fillText("۝", w / 2, ornamentY);

            const refY = ornamentY + (sq ? 48 : 72);
            if (currentCardState.ref) {
                ctx.fillStyle = t.secondaryText;
                ctx.font = `bold ${sq ? 26 : 32}px 'Cairo', Tahoma, sans-serif`;
                ctx.fillText(`— ${label(currentCardState.ref)} —`, w / 2, refY, w - 200);
            }

            // خيط ذهبي سفلي نحيف يقود للتوقيع
            const bLineTop = refY + (sq ? 28 : 44);
            const bLineBot = footY - (sq ? 56 : 74);
            if (bLineBot > bLineTop + 14) {
                const bGrad = ctx.createLinearGradient(w / 2, bLineTop, w / 2, bLineBot);
                bGrad.addColorStop(0, t.borderColor);
                bGrad.addColorStop(1, 'rgba(229, 193, 88, 0.08)');
                ctx.strokeStyle = bGrad;
                ctx.lineWidth = 1.6;
                ctx.beginPath();
                ctx.moveTo(w / 2, bLineTop);
                ctx.lineTo(w / 2, bLineBot);
                ctx.stroke();
            }
            ctx.restore();

            this.drawBrandRow(ctx, w, h, footY, logo, {
                titleColor: t.primaryText,
                subColor: t.secondaryText,
                ringColor: t.borderColor
            });
        },

        fitText(ctx, text, width, height, maxSize = 72) {
            for (let size = maxSize; size >= 12; size--) {
                ctx.font = `bold ${size}px 'Amiri', 'Traditional Arabic', serif`;
                const lines = this.wrapText(ctx, text, width);
                if (lines.length * size * 1.85 <= height && lines.every(line => ctx.measureText(line).width <= width)) return {lines, size, lineHeight: size * 1.85};
            }
            throw new Error('Text exceeds image bounds');
        },

        wrapText(ctx, text, maxWidth) {
            const words = text.trim().split(/\s+/);
            const lines = [];
            let currentLine = words[0];

            for (let i = 1; i < words.length; i++) {
                const word = words[i];
                const width = ctx.measureText(currentLine + " " + word).width;
                if (width < maxWidth) {
                    currentLine += " " + word;
                } else {
                    lines.push(currentLine);
                    currentLine = word;
                }
            }
            lines.push(currentLine);
            return lines;
        },

        async shareDirectlyToStory() {
            const image = this.prepared;
            if (!image || this.sharing) return;
            this.sharing = true;
            try {
                const native = window.Capacitor?.isPluginAvailable?.('ImageShare') ? window.Capacitor.Plugins.ImageShare : null;
                if (native) await native.share({base64:image.base64, text:window.ZAD_APP_SHARE_URL});
                else if (navigator.share && navigator.canShare?.({files:[image.file]})) {
                    // The file is ready before this click, preserving Safari's user activation.
                    await navigator.share({files:[image.file], title:label('زاد المسلم'), text:window.ZAD_APP_SHARE_URL});
                } else { this.status('المشاركة المباشرة غير متاحة هنا؛ استخدم حفظ الصورة ثم شاركها من جهازك.'); return; }
            } catch (error) {
                if (error.name !== 'AbortError') this.status('تعذّرت المشاركة. يمكنك حفظ الصورة ومشاركتها من جهازك.');
            } finally { this.sharing = false; }
        },
        async downloadCardImage() {
            const image = this.prepared;
            if (!image) return;
            try {
                const native = window.Capacitor?.isPluginAvailable?.('ImageShare') ? window.Capacitor.Plugins.ImageShare : null;
                if (native) {
                    const result = await native.save({base64:image.base64});
                    if (result.saved) this.status('تم حفظ الصورة');
                    return;
                }
                const url = URL.createObjectURL(image.file), link = document.createElement('a');
                link.href = url; link.download = image.file.name; document.body.append(link); link.click(); link.remove();
                setTimeout(() => URL.revokeObjectURL(url), 60000);
                this.status('تم طلب تنزيل الصورة. إذا ظهرت في صفحة جديدة، اضغط مطولًا عليها للحفظ.');
            } catch (error) { if (error.name !== 'AbortError') this.status('تعذّر حفظ الصورة. حاول مرة أخرى.'); }
        },

        copyCardText() {
            const textToCopy = `${currentCardState.text}\n${currentCardState.ref ? '— ' + label(currentCardState.ref) : ''}\n\n${label('زاد المسلم')} 🌿 (@zadmuslimapp): ${window.ZAD_APP_SHARE_URL}`;
            if (navigator.clipboard && navigator.clipboard.writeText) {
                navigator.clipboard.writeText(textToCopy).then(() => {
                    if (typeof window.showToast === "function") {
                        window.showToast("تم نسخ النص بنجاح 📋");
                    }
                });
            }
        }
    };

    window.ShareCardGenerator = ShareCardGenerator;

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", () => ShareCardGenerator.init());
    } else {
        ShareCardGenerator.init();
    }

})(window, document);
