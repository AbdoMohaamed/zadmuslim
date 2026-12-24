/**
 * الوحدات الإضافية الشاملة لتطبيق زاد المسلم
 * 1. روابط الصدقة الجارية المخصصة (Custom Memorial Links)
 * 2. أسماء الله الحسنى الـ 99 (99 Names of Allah)
 * 4. مواسم الطاعات والتقويم الهجري والعد التنازلي (Seasons of Worship)
 * 5. دليل وفتاوى أحكام الجنائز والصدقة الجارية (Islamic FAQ)
 * 6. نظام التنبيهات والإشعارات الذكية (Smart Notifications)
 */


function scheduleExtendedInit(sectionIds, fn, idleDelay = 120) {
    const isServicesPage = !!document.getElementById('services-directory');
    if (!isServicesPage) {
        fn();
        return;
    }
    const activeHash = (location.hash || '').replace(/^#/, '').split('?')[0];
    if (!sectionIds || sectionIds.includes(activeHash)) {
        fn();
        return;
    }
    let done = false;
    const run = () => {
        if (done) return;
        done = true;
        document.removeEventListener('zad:service-view-change', onViewChange);
        document.removeEventListener('input', onSectionInteract, true);
        document.removeEventListener('click', onSectionInteract, true);
        fn();
    };
    const onViewChange = event => {
        if (event.detail?.sectionId !== undefined) {
            if (sectionIds.includes(event.detail.sectionId)) run();
            return;
        }
        const activeElId = document.querySelector('.service-view-section.active-service-view')?.id || '';
        const current = activeElId || (location.hash || '').replace(/^#/, '').split('?')[0];
        if (sectionIds.includes(current)) run();
    };
    const onSectionInteract = (e) => {
        const sec = e.target?.closest?.('.service-view-section');
        if (sec && sectionIds.includes(sec.id)) run();
    };
    document.addEventListener('zad:service-view-change', onViewChange);
    document.addEventListener('input', onSectionInteract, true);
    document.addEventListener('click', onSectionInteract, true);
    if (window.ZadRouteLoading?.onDemandServices?.()) return;
    if (typeof window.requestIdleCallback === 'function') {
        window.requestIdleCallback(run, { timeout: 1300 + idleDelay });
    } else {
        setTimeout(run, idleDelay);
    }
}

document.addEventListener("DOMContentLoaded", () => {
    initThemeToggle();
    initMobileNavDrawer();
    initCustomShareLink();
    scheduleExtendedInit(['asmaa-allah'], initAsmaaAllah, 140);
    scheduleExtendedInit(['islamic-guide'], initIslamicGuideFaq, 160);
    initSmartNotifications();
    initHourlySalawatReminder();
    initSmartAzkarLiveWatcher();
    scheduleExtendedInit(['prayers', 'categorized-duas'], initEnhancedCardGenerator, 180);
    scheduleExtendedInit(['categorized-duas'], initEnhancedCategorizedDuas, 200);
    initDailySpiritualMessage();
    scheduleExtendedInit(['islamic-stories'], initIslamicStories, 220);
    scheduleExtendedInit(['challenges', 'islamic-quiz', 'seven-day-challenge'], initIslamicQuiz, 240);
    initLiveRadioWidgetWithSleepTimer();
    initGlobalCommunityCounter();
    scheduleExtendedInit(['spiritual-garden'], initSpiritualGarden, 260);
    initSmartTimelyReminders();
    scheduleExtendedInit(['islamic-media'], initIslamicMediaHub, 120);
    trackSiteTelemetry();
    initAdminDashboard();
    initModernZadDashboard();
    scheduleExtendedInit(['seasons'], initSeasonsOfWorship, 280);
});

/* ==========================================================================
   1. ميزة إنشاء رابط صدقة جارية مخصص لفقيد الزائر (Custom Memorial Links)
   ========================================================================== */
function initCustomShareLink() {
    try {
        const urlParams = new URLSearchParams(window.location.search);
        const customName = urlParams.get("name");
        const customRel = urlParams.get("rel") || "فقيدنا الغالي";

        if (customName && customName.trim()) {
            const formattedName = `${customRel} (${decodeURIComponent(customName.trim())})`;
            if (typeof DECEASED_INFO !== "undefined") {
                DECEASED_INFO.name = formattedName;
            }
            
            document.querySelectorAll(".deceased-name").forEach(el => {
                el.textContent = formattedName;
            });

            const charityBanner = document.querySelector(".charity-memorial-text");
            if (charityBanner) {
                charityBanner.innerHTML = `تطبيق إسلامي متاح مجاناً لوجه الله تعالى • <strong>صدقة جارية على روح ${formattedName} وموتى المسلمين جميعاً</strong> — نسألكم الفاتحة وصالح الدعاء.`;
            }
        }
    } catch(e) {
        console.error("Error parsing URL params:", e);
    }

    const modal = document.getElementById("custom-share-modal");
    const openBtns = document.querySelectorAll("#btn-open-custom-share-nav, #btn-open-custom-share-hero, .btn-open-custom-share");
    const closeBtn = document.getElementById("btn-close-custom-share-modal");
    const nameInput = document.getElementById("custom-deceased-name-input");
    const relSelect = document.getElementById("custom-deceased-relation-select");
    const urlOutput = document.getElementById("generated-share-url");
    const copyBtn = document.getElementById("btn-copy-custom-url");
    const whatsappBtn = document.getElementById("btn-share-custom-whatsapp");

    openBtns.forEach(btn => {
        if (btn) {
            btn.addEventListener("click", () => {
                if (modal) modal.classList.add("open");
                if (urlOutput) urlOutput.value = window.ZAD_APP_SHARE_URL;
            });
        }
    });

    if (closeBtn && modal) {
        closeBtn.addEventListener("click", () => modal.classList.remove("open"));
    }

    if (modal) {
        modal.addEventListener("click", (e) => {
            if (e.target === modal) modal.classList.remove("open");
        });
    }

    if (copyBtn && urlOutput) {
        copyBtn.addEventListener("click", () => {
            const name = nameInput?.value.trim();
            copyTextToClipboard(name ? "🤲 صدقة جارية لروح " + (relSelect?.value || "") + " (" + name + ")\n" + window.ZAD_APP_SHARE_URL : window.ZAD_APP_SHARE_URL);
            showToast("تم نسخ رابط الصدقة المخصص بنجاح 📋");
        });
    }

    if (whatsappBtn && urlOutput) {
        whatsappBtn.addEventListener("click", () => {
            const nameVal = nameInput ? nameInput.value.trim() : "فقيدنا الغالي";
            const relVal = relSelect ? relSelect.value : "فقيدنا الغالي";
            const msg = `🌿 *صدقة جارية ودعاء لروح ${relVal} (${nameVal})*\n\nأهديكم هذا التطبيق الإسلامي الشامل (زاد المسلم): للقرآن الكريم ومواقيت الصلاة والأذكار والسبحة الإلكترونية ليكون صدقة جارية ونوراً على روحه.\n\n📲 ادخل واكسب الأجر وادعُ له:\n${urlOutput.value}`;
            const waUrl = `https://api.whatsapp.com/send?text=${encodeURIComponent(msg)}`;
            window.open(waUrl, "_blank");
        });
    }
}


/* ==========================================================================
   3. قسم ومكتبة أسماء الله الحسنى الـ 99 (Asmaa Allah)
   ========================================================================== */
function initAsmaaAllah() {
    const grid = document.getElementById("asmaa-grid");
    const filterPills = document.querySelectorAll("#asmaa-filter-bar .nawawi-filter-pill");
    const modal = document.getElementById("asmaa-detail-modal");
    const closeBtn = document.getElementById("btn-close-asmaa-modal");
    const searchInput = document.getElementById("asmaa-search-input");
    const clearSearchBtn = document.getElementById("btn-clear-asmaa-search");
    const searchStatus = document.getElementById("asmaa-search-status");

    const modalNum = document.getElementById("modal-asmaa-num");
    const modalName = document.getElementById("modal-asmaa-name");
    const modalCat = document.getElementById("modal-asmaa-cat");
    const modalMeaning = document.getElementById("modal-asmaa-meaning");
    const modalVirtue = document.getElementById("modal-asmaa-virtue");
    const modalDua = document.getElementById("modal-asmaa-dua");
    const copyBtn = document.getElementById("btn-copy-asmaa");
    const shareBtn = document.getElementById("btn-share-asmaa");

    let currentSelectedName = null;
    let activeCat = "all";
    let searchQuery = "";

    if (!grid || typeof ASMAA_ALLAH === "undefined") return;

    function normalizeArabic(text) {
        if (!text) return "";
        return text
            .replace(/[^\p{L}\p{N}]/gu, "")
            .replace(/[أإآ]/g, "ا")
            .replace(/ى/g, "ي")
            .replace(/ة/g, "ه")
            .toLowerCase();
    }

    function getDuaFormula(item, language = 'ar') {
        const cat = item.category || "";
        if (language === 'en' || language === 'ur') {
            const name = window.ZadI18n.t(item.name, language);
            const phrases = {
                رحمة: ['O Lord of Majesty and Honor, have mercy on me with Your vast mercy, care for my affairs with kindness and conceal my faults.', 'اے جلال اور عزت والے، اپنی وسیع رحمت سے مجھ پر رحم فرما، میرے معاملات نرمی سے سنبھال اور میری پردہ پوشی فرما۔'],
                رزق: ['O You of vast bounty, open the doors of lawful provision for me and my family, and bless what You give us.', 'اے وسیع فضل والے، میرے اور میرے گھر والوں کے لیے حلال رزق کے دروازے کھول اور اپنی عطا میں برکت دے۔'],
                مغفرة: ['O Pardoner and All-Forgiving, forgive all my sins, small and great, first and last, and accept my repentance. You are the Accepter of Repentance, the Most Merciful.', 'اے معاف فرمانے والے، اے بہت بخشنے والے، میرے سب گناہ، چھوٹے اور بڑے، پہلے اور پچھلے، معاف فرما اور میری توبہ قبول کر۔ تو ہی توبہ قبول کرنے والا، بہت رحم فرمانے والا ہے۔'],
                قدرة: ['O Strong and Almighty, take care of my needs, protect me from harm and make difficult matters easy for me.', 'اے قوت والے، اے زبردست، میری کفایت فرما، مجھے ہر برائی سے بچا اور میرے لیے ہر مشکل آسان کر۔'],
                علم: ['O All-Hearing and All-Seeing, teach me what benefits me, benefit me through what You teach me and increase me in light and insight.', 'اے سب سننے والے، اے سب دیکھنے والے، مجھے نفع بخش علم سکھا، سکھائے ہوئے علم سے مجھے فائدہ دے اور میرا نور اور بصیرت بڑھا۔'],
                حكمة: ['O Just and All-Wise, guide my heart, set my speech right and grant me contentment with Your decree.', 'اے انصاف کرنے والے، اے کامل حکمت والے، میرے دل کو ہدایت دے، میری بات درست فرما اور مجھے اپنی تقدیر پر راضی کر۔']
            };
            const phrase = phrases[cat];
            if (language === 'en') return phrase
                ? `O Allah, ${name}, ${phrase[0]}`
                : `O Allah, by Your name ${name} and all Your beautiful names, bless my life and work, and grant me the highest place in Paradise.`;
            return phrase
                ? `اے اللہ، اے ${name}، ${phrase[1]}`
                : `اے اللہ، تیرے نام ${name} اور تیرے تمام خوبصورت ناموں کے وسیلے سے دعا ہے کہ میری زندگی اور کام میں برکت دے اور مجھے فردوس اعلیٰ عطا فرما۔`;
        }
        if (cat === "رحمة") return `يا ${item.name} يا ذا الجلال والإكرام، ارحمني برحمتك الواسعة وتولَّ أمري بلطفك وسترك.`;
        if (cat === "رزق") return `يا ${item.name} يا واسع الفضل، افتح لي ولأهلي أبواب رزقك الحلال وبارك لنا فيما أعطيتنا.`;
        if (cat === "مغفرة") return `يا ${item.name} يا عفوّ يا غفار، اغفر لي ذنبي كله دقه وجله وأوله وآخره وتب عليّ إنك أنت التواب الرحيم.`;
        if (cat === "قدرة") return `يا ${item.name} يا قوي يا عزيز، تولَّ كفايتي واصرف عني كل سوء ويسر لي كل عسير.`;
        if (cat === "علم") return `يا ${item.name} يا سميع يا بصير، علمني ما ينفعني وانفعني بما علمتني وزدني نوراً وبصيرة.`;
        if (cat === "حكمة") return `يا ${item.name} يا عدل يا حكيم، اهدِ قلبي وسدد قولي وارضني بقضائك وقدرك.`;
        return `اللهم إني أسألك باسمك ${item.name} وبأسمائك الحسنى كلها، أن تبارك في حياتي وعملي وترزقني الفردوس الأعلى من الجنة.`;
    }

    function renderAsmaa() {
        grid.innerHTML = "";
        const cleanQuery = normalizeArabic(searchQuery);

        const filtered = ASMAA_ALLAH.filter(item => {
            const matchCat = activeCat === "all" || item.category === activeCat;
            if (!matchCat) return false;
            if (!cleanQuery) return true;

            return [item.name,item.meaning,item.virtue,item.category].some(value =>
                normalizeArabic(value).includes(cleanQuery) ||
                normalizeArabic(window.ZadI18n?.t(value)).includes(cleanQuery));
        });

        // تحديث رسالة الحالة
        if (searchStatus) {
            if (cleanQuery) {
                searchStatus.textContent = `تم العثور على ${filtered.length} اسم مطابق لـ "${searchQuery}"`;
            } else if (activeCat !== "all") {
                searchStatus.textContent = `عرض أسماء ${activeCat} (${filtered.length} اسماً)`;
            } else {
                searchStatus.innerHTML = `عرض جميع الأسماء (99 اسماً) • اضغط على أي اسم لعرض معناه وثمرته وصيغة الدعاء به`;
            }
        }

        if (filtered.length === 0) {
            grid.innerHTML = `
                <div class="asmaa-empty-state" style="grid-column: 1 / -1; text-align: center; padding: 2.5rem 1rem; color: var(--text-muted);">
                    <i class="fa-solid fa-magnifying-glass" style="font-size: 2.5rem; color: var(--gold-400); margin-bottom: 0.8rem; opacity: 0.7;"></i>
                    <p style="font-size: 1.05rem; color: var(--text-primary); margin: 0 0 0.5rem 0;">لم يتم العثور على اسم مطابق للبحث</p>
                    <span style="font-size: 0.88rem;">جرب البحث بكلمة أخرى أو مسح حقل البحث</span>
                </div>
            `;
            return;
        }

        filtered.forEach(item => {
            const card = document.createElement("div");
            card.className = "asmaa-card";
            card.setAttribute("title", `اضغط لعرض تفاصيل اسم الله (${item.name})`);
            card.innerHTML = `
                <div class="asmaa-card-num">${item.id}</div>
                <div class="asmaa-card-name">${item.name}</div>
                <div class="asmaa-card-cat">${item.category}</div>
                <div class="asmaa-card-meaning">${item.meaning}</div>
            `;

            card.addEventListener("click", () => {
                openAsmaaDetail(item);
            });

            grid.appendChild(card);
        });
    }

    function openAsmaaDetail(item) {
        currentSelectedName = item;
        const duaFormula = getDuaFormula(item, window.ZadI18n?.language);

        if (modalNum) modalNum.textContent = item.id;
        if (modalName) modalName.textContent = item.name;
        if (modalCat) modalCat.textContent = `أسماء ${item.category}`;
        if (modalMeaning) modalMeaning.textContent = item.meaning;
        if (modalVirtue) modalVirtue.textContent = item.virtue;
        if (modalDua) modalDua.textContent = duaFormula;

        if (modal) {
            modal.classList.add("open");
            modal.classList.add("active");
            document.body.style.overflow = "hidden";
        }
    }

    const closeModal = () => {
        if (modal) {
            modal.classList.remove("open");
            modal.classList.remove("active");
            document.body.style.overflow = "";
        }
    };

    window.addEventListener('zad:language-change', () => {
        if (currentSelectedName && modalDua) {
            modalDua.textContent = getDuaFormula(currentSelectedName, window.ZadI18n.language);
        }
        if (searchQuery) renderAsmaa();
    });

    if (closeBtn && modal) {
        closeBtn.addEventListener("click", closeModal);
    }

    if (modal) {
        modal.addEventListener("click", (e) => {
            if (e.target === modal) closeModal();
        });
    }

    // البحث الفوري
    if (searchInput) {
        searchInput.addEventListener("input", () => {
            searchQuery = searchInput.value.trim();
            if (clearSearchBtn) {
                clearSearchBtn.style.display = searchQuery ? "flex" : "none";
            }
            renderAsmaa();
        });
    }

    if (clearSearchBtn) {
        clearSearchBtn.addEventListener("click", () => {
            if (searchInput) searchInput.value = "";
            searchQuery = "";
            clearSearchBtn.style.display = "none";
            renderAsmaa();
            if (searchInput) searchInput.focus();
        });
    }

    if (copyBtn) {
        copyBtn.addEventListener("click", () => {
            if (!currentSelectedName) return;
            const dua = getDuaFormula(currentSelectedName);
            const textToCopy = `✨ *اسم الله الأعظم:* [ ${currentSelectedName.name} ]\n\n` +
                               `📖 *المعنى:* ${currentSelectedName.meaning}\n\n` +
                               `💡 *الثمرة الإيمانية:* ${currentSelectedName.virtue}\n\n` +
                               `🤲 *الدعاء والتعبد بهذا الاسم:*\n${dua}\n\n` +
                                `🌿 موقع زاد المسلم: ${window.ZAD_APP_SHARE_URL}`;
            if (navigator.clipboard) {
                navigator.clipboard.writeText(textToCopy).then(() => {
                    showToast(`تم نسخ اسم (${currentSelectedName.name}) ومعناه ودعاؤه بنجاح 📋`);
                }).catch(() => {
                    showToast(`تم النسخ 📋`);
                });
            }
        });
    }

    if (shareBtn) {
        shareBtn.addEventListener("click", () => {
            if (!currentSelectedName) return;
            const dua = getDuaFormula(currentSelectedName);
            const msg = `✨ *اسم الله الحسنى:* [ ${currentSelectedName.name} ]\n\n` +
                        `📖 *المعنى:* ${currentSelectedName.meaning}\n\n` +
                        `💡 *الثمرة الإيمانية:* ${currentSelectedName.virtue}\n\n` +
                        `🤲 *الدعاء به:*\n${dua}\n\n` +
                        `🌸 _من تطبيق زاد المسلم (صدقة جارية لوجه الله تعالى)_\n` +
                        `📲 تصفح أسماء الله الحسنى كاملة:\n${window.ZAD_APP_SHARE_URL}`;
            const waUrl = `https://api.whatsapp.com/send?text=${encodeURIComponent(msg)}`;
            window.open(waUrl, "_blank");
        });
    }

    filterPills.forEach(pill => {
        pill.addEventListener("click", () => {
            filterPills.forEach(p => p.classList.remove("active"));
            pill.classList.add("active");
            activeCat = pill.getAttribute("data-cat");
            renderAsmaa();
        });
    });

    renderAsmaa();
}

/* ==========================================================================
   4. مواسم الطاعات والتقويم والعد التنازلي للمناسبات الإسلامية
   ========================================================================== */
function initSeasonsOfWorship() {
    const grid = document.getElementById("seasons-grid");
    const calendarCard = document.getElementById("hijri-calendar-card");
    if (!grid && !calendarCard) return;

    let hijriOffset = parseInt(localStorage.getItem("zad_hijri_offset") || "0", 10);

    const HIJRI_MONTH_NAMES = [
        "محرّم", "صفر", "ربيع الأول", "ربيع الآخر",
        "جمادى الأولى", "جمادى الآخرة", "رجب", "شعبان",
        "رمضان", "شوّال", "ذو القعدة", "ذو الحجة"
    ];

    const WEEKDAY_NAMES = [
        "الأحد", "الإثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"
    ];

    const GREGORIAN_MONTH_NAMES = [
        "يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو",
        "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"
    ];

    function getHijriDateDetails(date, offsetDays = hijriOffset) {
        const adjusted = new Date(date.getTime() + (offsetDays * 86400000));
        try {
            const formatter = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', {
                day: 'numeric',
                month: 'numeric',
                year: 'numeric'
            });
            const parts = formatter.formatToParts(adjusted);
            let day = 1, month = 1, year = 1448;
            for (const p of parts) {
                if (p.type === 'day') day = parseInt(p.value, 10);
                if (p.type === 'month') month = parseInt(p.value, 10);
                if (p.type === 'year') year = parseInt(p.value, 10);
            }
            return { day, month, year, adjustedDate: adjusted };
        } catch (e) {
            const jd = Math.floor(adjusted.getTime() / 86400000) + 2440587.5;
            const l = Math.floor(jd - 1948440 + 10632);
            const n = Math.floor((l - 1) / 10631);
            const l2 = l - 10631 * n + 354;
            const j = (Math.floor((10985 - l2) / 5316)) * (Math.floor((50 * l2) / 17719)) + (Math.floor(l2 / 5670)) * (Math.floor((43 * l2) / 15238));
            const l3 = l2 - (Math.floor((30 - j) / 15)) * (Math.floor((17719 * j) / 50)) - (Math.floor(j / 16)) * (Math.floor((15238 * j) / 43)) + 29;
            const m = Math.floor((24 * l3) / 709);
            const d = l3 - Math.floor((709 * m) / 24);
            const y = 30 * n + j - 30;
            return { day: d, month: m, year: y, adjustedDate: adjusted };
        }
    }

    window.adjustHijriOffset = function(delta) {
        if (delta === 0) {
            hijriOffset = 0;
        } else {
            hijriOffset = Math.max(-2, Math.min(2, hijriOffset + delta));
        }
        localStorage.setItem("zad_hijri_offset", hijriOffset.toString());
        renderHijriCalendar();
        renderSeasons();
        if (typeof window.initHijriDate === "function") window.initHijriDate();
        if (typeof window.showToast === "function") {
            const msg = hijriOffset === 0 
                ? "تمت استعادة تقويم أم القرى الافتراضي 🌙" 
                : `تم ضبط التقويم الهجري: (${hijriOffset > 0 ? '+' : ''}${hijriOffset} يوم) حسب رؤية الهلال`;
            window.showToast(msg);
        }
    };

    function renderHijriCalendar() {
        if (!calendarCard) return;
        const now = new Date();
        const hijri = getHijriDateDetails(now, hijriOffset);
        const dayName = WEEKDAY_NAMES[now.getDay()];
        const hijriMonthName = HIJRI_MONTH_NAMES[(hijri.month - 1) % 12] || "الشهر الهجري";
        const gregMonthName = GREGORIAN_MONTH_NAMES[now.getMonth()];
        const gregDateStr = `${dayName} ${now.getDate()} ${gregMonthName} ${now.getFullYear()} م`;
        const hijriDateStr = `${dayName} ${hijri.day} ${hijriMonthName} ${hijri.year} هـ`;

        // حساب نسبة انقضاء الشهر الهجري (افتراض 30 يوم للشهر)
        const daysInMonth = 30;
        const daysPassed = Math.min(daysInMonth, hijri.day);
        const monthPct = Math.round((daysPassed / daysInMonth) * 100);
        const daysLeftInMonth = Math.max(0, daysInMonth - daysPassed);

        // حساب موعد الأيام البيض القادمة
        let whiteDaysInfo = "";
        if (hijri.day < 13) {
            const diff = 13 - hijri.day;
            whiteDaysInfo = `متبقي <strong>${diff}</strong> ${diff === 1 ? 'يوم' : 'أيام'} على صيام الأيام البيض (13، 14، 15)`;
        } else if (hijri.day >= 13 && hijri.day <= 15) {
            whiteDaysInfo = `✨ <strong>اليوم من الأيام البيض المباركة (${hijri.day} ${hijriMonthName})!</strong> تقبل الله صيامكم`;
        } else {
            const diff = (daysInMonth - hijri.day) + 13;
            whiteDaysInfo = `متبقي <strong>${diff}</strong> يوماً على الأيام البيض للشهر القادم`;
        }

        // حساب موعد الإثنين أو الخميس القادم
        const dayOfWeek = now.getDay(); // 0: Sun, 1: Mon, 2: Tue, 3: Wed, 4: Thu, 5: Fri, 6: Sat
        let nextFastingDayName = "";
        let daysToNextFasting = 0;
        if (dayOfWeek === 1) {
            nextFastingDayName = "اليوم الإثنين (سنة الصيام) 🌿";
            daysToNextFasting = 0;
        } else if (dayOfWeek === 4) {
            nextFastingDayName = "اليوم الخميس (سنة الصيام) 🌿";
            daysToNextFasting = 0;
        } else if (dayOfWeek < 1) {
            daysToNextFasting = 1;
            nextFastingDayName = "صيام الإثنين غداً 🌿";
        } else if (dayOfWeek < 4) {
            daysToNextFasting = 4 - dayOfWeek;
            nextFastingDayName = `صيام الخميس القادم (بعد ${daysToNextFasting} أيام) 🌿`;
        } else {
            daysToNextFasting = (7 - dayOfWeek) + 1;
            nextFastingDayName = `صيام الإثنين القادم (بعد ${daysToNextFasting} أيام) 🌿`;
        }

        calendarCard.innerHTML = `
            <div class="hijri-card-header">
                <div class="hijri-badge-tag"><i class="fa-solid fa-moon text-gold"></i> التقويم الهجري الرسمي • تقويم أم القرى</div>
                <div class="hijri-offset-controls" title="تعديل تاريخ الهلال حسب بلدك">
                    <span class="offset-title">تعديل الهلال:</span>
                    <button type="button" class="btn-offset-adjust" onclick="window.adjustHijriOffset(-1)" title="تأخير يوم">-1</button>
                    <span class="offset-current-val">${hijriOffset > 0 ? '+' : ''}${hijriOffset}</span>
                    <button type="button" class="btn-offset-adjust" onclick="window.adjustHijriOffset(1)" title="تقديم يوم">+1</button>
                    ${hijriOffset !== 0 ? `<button type="button" class="btn-offset-reset" onclick="window.adjustHijriOffset(0)" title="إعادة ضبط">↺</button>` : ''}
                </div>
            </div>

            <div class="hijri-card-hero">
                <div class="hijri-main-date-box">
                    <span class="hijri-weekday-badge">${dayName}</span>
                    <h2 class="hijri-prominent-date">${hijri.day} ${hijriMonthName} ${hijri.year} <span class="hijri-h-letter">هـ</span></h2>
                    <div class="gregorian-sub-date"><i class="fa-regular fa-calendar-check text-gold"></i> ${gregDateStr}</div>
                </div>

                <div class="hijri-month-progress-box">
                    <div class="progress-title-row">
                        <span>انقضاء شهر ${hijriMonthName}:</span>
                        <strong class="text-gold">${monthPct}%</strong>
                    </div>
                    <div class="hijri-progress-track">
                        <div class="hijri-progress-fill" style="width: ${monthPct}%;"></div>
                    </div>
                    <div class="progress-sub-info">
                        <span>مضى: <strong>${daysPassed}</strong> يوم</span>
                        <span>متبقي: <strong>${daysLeftInMonth}</strong> يوم</span>
                    </div>
                </div>
            </div>

            <div class="hijri-fasting-alerts-row">
                <div class="fasting-alert-pill">
                    <i class="fa-solid fa-circle-dot text-gold"></i>
                    <span>${whiteDaysInfo}</span>
                </div>
                <div class="fasting-alert-pill">
                    <i class="fa-solid fa-seedling text-emerald-400"></i>
                    <span>${nextFastingDayName}</span>
                </div>
            </div>
        `;
    }

    function findNextHijriEventDate(targetMonth, targetDay) {
        const now = new Date();
        const testDate = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0);
        for (let i = 0; i <= 400; i++) {
            const h = getHijriDateDetails(testDate, hijriOffset);
            if (h.month === targetMonth && h.day === targetDay) {
                return testDate;
            }
            testDate.setDate(testDate.getDate() + 1);
        }
        return new Date(now.getTime() + 180 * 86400000);
    }

    function getNextWhiteDaysDate() {
        const now = new Date();
        const testDate = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0);
        for (let i = 0; i <= 35; i++) {
            const h = getHijriDateDetails(testDate, hijriOffset);
            if (h.day === 13) {
                return testDate;
            }
            testDate.setDate(testDate.getDate() + 1);
        }
        return new Date(now.getTime() + 14 * 86400000);
    }

    function getNextMondayOrThursday() {
        const now = new Date();
        const testDate = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0);
        testDate.setDate(testDate.getDate() + 1);
        for (let i = 0; i < 7; i++) {
            const day = testDate.getDay();
            if (day === 1 || day === 4) { // 1: الاثنين، 4: الخميس
                return testDate;
            }
            testDate.setDate(testDate.getDate() + 1);
        }
        return testDate;
    }

    function getSeasonsList() {
        const list = [
            {
                title: "صيام الإثنين والخميس القادم 🌿",
                icon: "fa-hands-praying",
                dateStr: "سنة نبوية مؤكدة",
                targetDate: getNextMondayOrThursday(),
                virtue: "تعرض الأعمال على الله تعالى يومي الإثنين والخميس، وأحب أن يعرض عملي وأنا صائم."
            },
            {
                title: "الأيام البيض القادمة 🌕",
                icon: "fa-circle",
                dateStr: "13، 14، 15 من كل شهر هجري",
                targetDate: getNextWhiteDaysDate(),
                virtue: "صيام ثلاثة أيام من كل شهر تعدل صيام الدهر كله كما جاء في الحديث الصحيح."
            },
            {
                title: "شهر رجب المبارك 🌙",
                icon: "fa-moon",
                dateStr: "1 رجب (من الأشهر الحُرُم)",
                targetDate: findNextHijriEventDate(7, 1),
                virtue: "من الأشهر الحُرُم التي عظّمها الله تعالى، وتستحب فيها الطاعات والاستغفار والتمهيد لرمضان."
            },
            {
                title: "ليلة الإسراء والمعراج 🌌",
                icon: "fa-star-and-crescent",
                dateStr: "27 رجب المبارك",
                targetDate: findNextHijriEventDate(7, 27),
                virtue: "معجزة النبي ﷺ الكبرى وفرض الصلوات الخمس رحمةً بأمته وتثبيتاً لقلوب المؤمنين."
            },
            {
                title: "ليلة النصف من شعبان 🌟",
                icon: "fa-sparkles",
                dateStr: "15 شعبان المبارك",
                targetDate: findNextHijriEventDate(8, 15),
                virtue: "ليلة مباركة يطّلع الله فيها إلى خلقه فيغفر لعباده إلا لمشرك أو مشاحن."
            },
            {
                title: "شهر رمضان المبارك 🌙",
                icon: "fa-book-quran",
                dateStr: "1 رمضان المبارك",
                targetDate: findNextHijriEventDate(9, 1),
                virtue: "شهر الصيام والقرآن، فيه ليلة القدر خير من ألف شهر، وتفتح فيه أبواب الجنان وتغلق أبواب النيران."
            },
            {
                title: "ليلة القدر والعشر الأواخر ✨",
                icon: "fa-feather-pointed",
                dateStr: "21 رمضان المبارك",
                targetDate: findNextHijriEventDate(9, 21),
                virtue: "ليلة القدر خير من ألف شهر، العبادة فيها تعدل عبادة أكثر من 83 عاماً."
            },
            {
                title: "عيد الفطر المبارك 🎈",
                icon: "fa-gift",
                dateStr: "1 شوّال المبارك",
                targetDate: findNextHijriEventDate(10, 1),
                virtue: "يوم الجائزة والفرح بطاعة الله وإتمام فريضة الصيام وصلة الأرحام وإخراج زكاة الفطر."
            },
            {
                title: "صيام الست من شوّال 🌸",
                icon: "fa-heart",
                dateStr: "2 إلى 30 شوّال",
                targetDate: findNextHijriEventDate(10, 2),
                virtue: "من صام رمضان ثم أتبعه ستاً من شوال كان كصيام الدهر كله كما صح عن النبي ﷺ."
            },
            {
                title: "عشر ذي الحجة المباركة 🕋",
                icon: "fa-kaaba",
                dateStr: "1 ذو الحجة",
                targetDate: findNextHijriEventDate(12, 1),
                virtue: "ما من أيام العمل الصالح فيها أحب إلى الله من هذه الأيام العشر، فأكثروا فيها من التهليل والتكبير."
            },
            {
                title: "وقفة عرفات المباركة 🤲",
                icon: "fa-hands-holding",
                dateStr: "9 ذو الحجة",
                targetDate: findNextHijriEventDate(12, 9),
                virtue: "أعظم أيام الدهر، وخير الدعاء دعاء يوم عرفة، وصيامه لغير الحاج يكفر ذنوب سنتين."
            },
            {
                title: "عيد الأضحى المبارك 🐑",
                icon: "fa-cow",
                dateStr: "10 ذو الحجة",
                targetDate: findNextHijriEventDate(12, 10),
                virtue: "يوم النحر الأكبر، أعظم الأيام عند الله، يوم تقرب بالأضاحي وفرح وإطعام الطعام."
            },
            {
                title: "رأس السنة الهجرية الجديدة 📅",
                icon: "fa-calendar-day",
                dateStr: "1 محرّم المبارك",
                targetDate: findNextHijriEventDate(1, 1),
                virtue: "ذكرى الهجرة النبوية المباركة وبداية عام هجري جديد ملؤه الخير والبركات."
            },
            {
                title: "يوم عاشوراء وتاسوعاء 🌊",
                icon: "fa-water",
                dateStr: "9 و 10 محرّم",
                targetDate: findNextHijriEventDate(1, 10),
                virtue: "اليوم الذي نجّى الله فيه موسى وقومه، وصيام عاشوراء يكفر ذنوب السنة الماضية."
            },
            {
                title: "المولد النبوي الشريف 🌺",
                icon: "fa-certificate",
                dateStr: "12 ربيع الأول",
                targetDate: findNextHijriEventDate(3, 12),
                virtue: "ذكرى مولد الرحمة المهداة نبينا محمد ﷺ، واستحضار سنته الشريفة ومحبته وإكثار الصلاة عليه."
            }
        ];

        // ترتيب المواسم تصاعدياً بحسب الأقرب تاريخاً
        list.sort((a, b) => a.targetDate.getTime() - b.targetDate.getTime());
        return list;
    }

    function renderSeasons() {
        if (!grid) return;
        grid.innerHTML = "";
        const now = new Date().getTime();
        const seasons = getSeasonsList();

        seasons.forEach((season, index) => {
            const diff = season.targetDate.getTime() - now;
            const isToday = diff <= 0 && diff > -86400000;
            const validDiff = Math.max(0, diff);

            const days = Math.floor(validDiff / (1000 * 60 * 60 * 24));
            const hours = Math.floor((validDiff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
            const minutes = Math.floor((validDiff % (1000 * 60 * 60)) / (1000 * 60));

            const isNext = index === 0;
            const card = document.createElement("article");
            card.className = `season-card${isNext ? " is-next-season" : ""}${isToday ? " is-today-season" : ""}`;
            card.innerHTML = `
                <div class="season-card-head">
                    <div class="season-card-icon"><i class="fa-solid ${season.icon}" aria-hidden="true"></i></div>
                    ${isNext ? `<span class="season-next-badge">${isToday ? "موعد اليوم المبارك ✨" : "أقرب موسم قادم ✨"}</span>` : ""}
                </div>
                <h3 class="season-card-title">${season.title}</h3>
                <div class="season-card-date"><i class="fa-solid fa-calendar-day text-gold" aria-hidden="true"></i> ${season.dateStr}</div>

                <div class="season-countdown-box">
                    ${isToday ? `
                        <div class="season-today-banner">
                            <i class="fa-solid fa-star" aria-hidden="true"></i> اليوم هو الموعد المبارك! تقبل الله طاعتكم ✨
                        </div>
                    ` : `
                        <div class="countdown-unit">
                            <span class="countdown-val">${days}</span>
                            <span class="countdown-label">يوم</span>
                        </div>
                        <div class="countdown-unit">
                            <span class="countdown-val">${hours}</span>
                            <span class="countdown-label">ساعة</span>
                        </div>
                        <div class="countdown-unit">
                            <span class="countdown-val">${minutes}</span>
                            <span class="countdown-label">دقيقة</span>
                        </div>
                    `}
                </div>

                <div class="season-card-virtue">
                    ${season.virtue}
                </div>
            `;
            grid.appendChild(card);
        });
    }

    renderHijriCalendar();
    renderSeasons();
    setInterval(() => {
        renderHijriCalendar();
        renderSeasons();
    }, 60000);
}

window.initSeasonsOfWorship = initSeasonsOfWorship;

/* ==========================================================================
   5. دليل وفتاوى أحكام الجنائز والصدقة الجارية (Islamic FAQ)
   ========================================================================== */
function initIslamicGuideFaq() {
    const list = document.getElementById("islamic-faq-list");
    if (!list || typeof ISLAMIC_DECEASED_GUIDE === "undefined") return;

    list.innerHTML = "";
    ISLAMIC_DECEASED_GUIDE.forEach((item, index) => {
        const faqItem = document.createElement("div");
        faqItem.className = `faq-item ${index === 0 ? 'active' : ''}`;
        faqItem.innerHTML = `
            <div class="faq-header">
                <h4 class="faq-question">
                    <i class="fa-solid fa-circle-question text-gold"></i>
                    <span>${item.title}</span>
                </h4>
                <i class="fa-solid fa-chevron-down faq-icon-arrow"></i>
            </div>
            <div class="faq-body">
                ${item.content}
            </div>
        `;

        const header = faqItem.querySelector(".faq-header");
        if (header) {
            header.tabIndex = 0;
            header.setAttribute('role','button');
            header.setAttribute('aria-expanded', String(faqItem.classList.contains('active')));
            header.onkeydown = e => {
                if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); header.click(); }
            };
            header.addEventListener("click", () => {
                faqItem.classList.toggle("active");
                header.setAttribute('aria-expanded', String(faqItem.classList.contains('active')));
            });
        }

        list.appendChild(faqItem);
    });
}

window.openNotificationsModal = function() {
    const modal = document.getElementById("notifications-modal");
    if (modal) {
        modal.classList.add("open");
    } else {
        console.warn("Notifications modal element not found in DOM");
    }
};

window.closeNotificationsModal = function() {
    const modal = document.getElementById("notifications-modal");
    if (modal) {
        modal.classList.remove("open");
    }
};

/* ==========================================================================
   6. نظام التنبيهات والإشعارات الذكية للطاعات (Smart Notifications)
   ========================================================================== */
function initSmartNotifications() {
    const modal = document.getElementById("notifications-modal");
    const openBtns = document.querySelectorAll("#btn-open-notifications-nav, #btn-open-notifications-hero, .btn-open-notifications, #app-btn-notifications-nav");
    const closeBtn = document.getElementById("btn-close-notifications-modal");
    const requestBtn = document.getElementById("btn-request-notification-perm");
    const selectAllBtn = document.getElementById("btn-select-all-notifs");
    const deselectAllBtn = document.getElementById("btn-deselect-all-notifs");

    const chkMorning = document.getElementById("notify-morning-azkar");
    const timeMorning = document.getElementById("time-morning-azkar");
    const chkEvening = document.getElementById("notify-evening-azkar");
    const timeEvening = document.getElementById("time-evening-azkar");
    const chkSleep = document.getElementById("notify-sleep-azkar");
    const timeSleep = document.getElementById("time-sleep-azkar");
    const chkFriday = document.getElementById("notify-friday-kahf");
    const chkFasting = document.getElementById("notify-fasting-days");
    const chkPrePrayer = document.getElementById("notify-pre-prayer");
    const selectPrePrayerInterval = document.getElementById("select-pre-prayer-interval");
    const btnTestPrePrayerSound = document.getElementById("btn-test-pre-prayer-sound");
    const chkAdhan = document.getElementById("notify-adhan-calls");
    const chkHourlySalawat = document.getElementById("notify-hourly-salawat");
    const selectSalawatInterval = document.getElementById("select-salawat-interval");
    const chkSalawatSound = document.getElementById("notify-salawat-sound");
    const selectSalawatVoice = document.getElementById("select-salawat-voice");
    const btnTestSalawatSound = document.getElementById("btn-test-salawat-sound");

    const allCheckboxes = [chkMorning, chkEvening, chkSleep, chkFriday, chkFasting, chkPrePrayer, chkAdhan, chkHourlySalawat, chkSalawatSound].filter(Boolean);

    // دالة تحديث الحقول واستعادة الإعدادات المحفوظة
    function refreshModalForm() {
        try {
            const rawSettings = localStorage.getItem("smart_notify_settings");
            const savedSettings = rawSettings ? JSON.parse(rawSettings) : null;
            if (savedSettings) {
                if (chkMorning) chkMorning.checked = savedSettings.morning === true;
                if (timeMorning && savedSettings.morningTime) timeMorning.value = savedSettings.morningTime;
                if (chkEvening) chkEvening.checked = savedSettings.evening === true;
                if (timeEvening && savedSettings.eveningTime) timeEvening.value = savedSettings.eveningTime;
                if (chkSleep) chkSleep.checked = savedSettings.sleep === true;
                if (timeSleep && savedSettings.sleepTime) timeSleep.value = savedSettings.sleepTime;
                if (chkFriday) chkFriday.checked = savedSettings.friday === true;
                if (chkFasting) chkFasting.checked = savedSettings.fasting === true;
                if (chkPrePrayer) chkPrePrayer.checked = savedSettings.prePrayer !== false;
                if (selectPrePrayerInterval && savedSettings.prePrayerInterval) selectPrePrayerInterval.value = String(savedSettings.prePrayerInterval);
                if (chkAdhan) chkAdhan.checked = savedSettings.adhan !== false;
                if (chkHourlySalawat) chkHourlySalawat.checked = savedSettings.hourlySalawat !== false;
                if (selectSalawatInterval && savedSettings.salawatInterval) selectSalawatInterval.value = String(savedSettings.salawatInterval);
                if (chkSalawatSound) chkSalawatSound.checked = savedSettings.salawatSound !== false;
                if (selectSalawatVoice) selectSalawatVoice.value = ['voice1','voice2'].includes(savedSettings.salawatVoice) ? savedSettings.salawatVoice : 'default';
            } else {
                // الإعداد الافتراضي الذكي: الأذان والتنبيه المسبق والصلاة على النبي مفعلة تلقائياً
                if (chkPrePrayer) chkPrePrayer.checked = true;
                if (selectPrePrayerInterval) selectPrePrayerInterval.value = "5";
                if (chkAdhan) chkAdhan.checked = true;
                if (chkHourlySalawat) chkHourlySalawat.checked = true;
                if (selectSalawatInterval) selectSalawatInterval.value = "60";
                if (chkSalawatSound) chkSalawatSound.checked = true;
            }
        } catch(e) {
            if (chkPrePrayer) chkPrePrayer.checked = true;
            if (selectPrePrayerInterval) selectPrePrayerInterval.value = "5";
            if (chkAdhan) chkAdhan.checked = true;
            if (chkHourlySalawat) chkHourlySalawat.checked = true;
            if (selectSalawatInterval) selectSalawatInterval.value = "60";
        }
    }

    refreshModalForm();

    // زر تحديد الكل
    if (selectAllBtn) {
        selectAllBtn.addEventListener("click", () => {
            allCheckboxes.forEach(chk => { if (chk) chk.checked = true; });
        });
    }

    // زر إلغاء الكل
    if (deselectAllBtn) {
        deselectAllBtn.addEventListener("click", () => {
            allCheckboxes.forEach(chk => { if (chk) chk.checked = false; });
        });
    }

    openBtns.forEach(btn => {
        if (btn) {
            btn.addEventListener("click", () => {
                refreshModalForm();
                if (modal) modal.classList.add("open");
            });
        }
    });

    if (closeBtn && modal) {
        closeBtn.addEventListener("click", () => modal.classList.remove("open"));
    }

    if (modal) {
        modal.addEventListener("click", (e) => {
            if (e.target === modal) modal.classList.remove("open");
        });
    }

    // استعادة وضبط مفاتيح الصلوات الفردية وأزرار الاختبار وضبط النظام
    const prayerSubToggles = document.querySelectorAll(".prayer-sub-toggle");
    if (window.NativeAdhanService && typeof window.NativeAdhanService.getEnabledPrayers === "function") {
        const enabledPrayers = window.NativeAdhanService.getEnabledPrayers();
        prayerSubToggles.forEach(t => {
            const pKey = t.getAttribute("data-prayer");
            if (pKey && enabledPrayers[pKey] !== undefined) {
                t.checked = enabledPrayers[pKey];
            }
            t.addEventListener("change", () => {
                if (window.NativeAdhanService) {
                    window.NativeAdhanService.setPrayerEnabled(pKey, t.checked);
                }
            });
        });
    }

    const btnTestAdhanAudio = document.getElementById("btn-test-adhan-audio");
    if (btnTestAdhanAudio) {
        btnTestAdhanAudio.addEventListener("click", () => {
            if (window.NativeAdhanService) {
                window.NativeAdhanService.testAdhanAudio();
                if (typeof showToast === "function") showToast("جاري تجربة صوت الأذان 🔊");
            }
        });
    }

    const btnTestAdhanNotif = document.getElementById("btn-test-adhan-notif");
    if (btnTestAdhanNotif) {
        btnTestAdhanNotif.addEventListener("click", async () => {
            if (window.NativeAdhanService) {
                const result = await window.NativeAdhanService.testNotification();
                if (typeof showToast === "function") showToast(result.success ? "تم إرسال طلب الإشعار التجريبي للنظام 🔔" : (result.message || "تعذّر إرسال الإشعار؛ راجع الإذن."));
            }
        });
    }

    if (btnTestPrePrayerSound) {
        btnTestPrePrayerSound.addEventListener("click", () => {
            try {
                const audio = new Audio("assets/audio/pre/pre_asr.mp3?v=" + Date.now());
                audio.volume = window.NativeAdhanService?.getPrePrayerVolume?.() ?? 1;
                audio.play().catch(e => console.warn("Pre-prayer preview error:", e));
                if (typeof showToast === "function") showToast("تجربة صوت التنبيه المسبق 🔊");
            } catch(e) {
                console.warn(e);
            }
        });
    }

    const btnOpenOsNotifSettings = document.getElementById("btn-open-os-notif-settings");
    if (btnOpenOsNotifSettings) {
        btnOpenOsNotifSettings.addEventListener("click", () => {
            if (window.NativeAdhanService) {
                window.NativeAdhanService.openNotificationSettings();
            }
        });
    }

    const btnOpenOsBatterySettings = document.getElementById("btn-open-os-battery-settings");
    if (btnOpenOsBatterySettings) {
        btnOpenOsBatterySettings.addEventListener("click", () => {
            if (window.NativeAdhanService) {
                window.NativeAdhanService.openBatterySettings();
            }
        });
    }

    const btnTestPrePrayer1Min = document.getElementById("btn-test-pre-prayer-1min");
    const btnTestAdhan2Min = document.getElementById("btn-test-adhan-2min");
    const btnTestAdhanBackground = document.getElementById("btn-test-adhan-background");
    const statusBox = document.getElementById("adhan-bg-test-status");

    if (btnTestPrePrayer1Min) {
        btnTestPrePrayer1Min.addEventListener("click", async () => {
            if (btnTestPrePrayer1Min.disabled) return;
            btnTestPrePrayer1Min.disabled = true;
            btnTestPrePrayer1Min.innerHTML = '<i class="fa-solid fa-spinner fa-spin text-gold"></i> <span>جاري الجدولة...</span>';

            if (statusBox) {
                statusBox.style.display = "block";
                statusBox.innerHTML = `
                    <div style="font-weight: 700; color: var(--gold-500); margin-bottom: 4px;">
                        <i class="fa-solid fa-clock"></i> جاري إرسال طلب التنبيه المسبق للنظام...
                    </div>
                `;
            }

            if (window.NativeAdhanService) {
                const res = await window.NativeAdhanService.scheduleBackgroundDiagnosticTest("pre_prayer", 60);
                if (statusBox) {
                    statusBox.textContent = res.message || (res.success ? 'تم إرسال طلب الاختبار لنظام الهاتف. اقفل الشاشة للتحقق.' : 'تعذّرت الجدولة؛ راجع أذونات الهاتف.');
                }
                if (typeof showToast === "function") showToast(res.success ? "تمت جدولة الاختبار بعد دقيقة" : res.message);
            }

            setTimeout(() => {
                btnTestPrePrayer1Min.disabled = false;
                btnTestPrePrayer1Min.innerHTML = '<i class="fa-solid fa-clock-rotate-left text-gold"></i> <span>تنبيه مسبق (بعد دقيقة ⏱️)</span>';
            }, 5000);
        });
    }

    const triggerAdhan2MinTest = async (btn) => {
        if (!btn || btn.disabled) return;
        btn.disabled = true;
        const oldContent = btn.innerHTML;
        btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin text-gold"></i> <span>جاري الجدولة...</span>';

        if (statusBox) {
            statusBox.style.display = "block";
            statusBox.innerHTML = `
                <div style="font-weight: 700; color: var(--gold-500); margin-bottom: 4px;">
                    <i class="fa-solid fa-clock"></i> جاري إرسال طلب المنبه الأصلي للنظام...
                </div>
            `;
        }

        if (window.NativeAdhanService) {
            const res = await window.NativeAdhanService.scheduleBackgroundDiagnosticTest("adhan", 120);
            if (statusBox) {
                statusBox.textContent = res.message || (res.success ? 'تم إرسال طلب الاختبار لنظام الهاتف. اقفل الشاشة للتحقق.' : 'تعذّرت الجدولة؛ راجع أذونات الهاتف.');
            }
            if (typeof showToast === "function") showToast(res.success ? "تمت جدولة الاختبار بعد دقيقتين" : res.message);
        }

        setTimeout(() => {
            btn.disabled = false;
            btn.innerHTML = oldContent;
        }, 5000);
    };

    if (btnTestAdhan2Min) {
        btnTestAdhan2Min.addEventListener("click", () => triggerAdhan2MinTest(btnTestAdhan2Min));
    }
    if (btnTestAdhanBackground) {
        btnTestAdhanBackground.addEventListener("click", () => triggerAdhan2MinTest(btnTestAdhanBackground));
    }

    let salawatPreview = null;
    const stopSalawatPreview = () => {
        salawatPreview?.pause(); salawatPreview=null;
        if (btnTestSalawatSound) btnTestSalawatSound.textContent='سماع';
    };
    selectSalawatVoice?.addEventListener('change', async () => {
        stopSalawatPreview();
        let settings={};try { settings=JSON.parse(localStorage.getItem('smart_notify_settings') || '{}') || {}; } catch {}
        settings.salawatVoice=selectSalawatVoice.value;
        localStorage.setItem('smart_notify_settings',JSON.stringify(settings));
        try { await window.NativeAdhanService?.scheduleLocalNotifications?.(); }
        catch { if (typeof showToast==='function') showToast('تم حفظ الصوت، لكن تعذّر تحديث التنبيهات. حاول مجددًا.'); }
    });
    window.addEventListener('pagehide',stopSalawatPreview);
    if (btnTestSalawatSound) {
        btnTestSalawatSound.textContent='سماع';
        btnTestSalawatSound.addEventListener('click', async () => {
            if (salawatPreview) return stopSalawatPreview();
            const audio = new Audio(window.NativeAdhanService?.getSalawatAudioUrl() || 'assets/audio/salawat.mp3');
            salawatPreview=audio; audio.onended=stopSalawatPreview;
            try { await audio.play(); if (salawatPreview===audio) btnTestSalawatSound.textContent='إيقاف'; }
            catch { if (salawatPreview===audio) stopSalawatPreview(); if (typeof showToast==='function') showToast('تعذّر تشغيل الصوت. حاول مجددًا.'); }
        });
    }

    // الاستماع الدائم للبث السحابي لجميع الزوار لظهور الإشعار المنبثق والصوت
    listenToCloudBroadcastNotifications();
    registerPushSubscriberInFirebase();

    // حفظ التفضيلات
    if (requestBtn) {
        requestBtn.addEventListener("click", async () => {
            const settings = {
                morning: chkMorning ? chkMorning.checked : false,
                morningTime: (timeMorning && timeMorning.value) ? timeMorning.value : "06:30",
                evening: chkEvening ? chkEvening.checked : false,
                eveningTime: (timeEvening && timeEvening.value) ? timeEvening.value : "17:00",
                sleep: chkSleep ? chkSleep.checked : false,
                sleepTime: (timeSleep && timeSleep.value) ? timeSleep.value : "22:30",
                friday: chkFriday ? chkFriday.checked : false,
                fasting: chkFasting ? chkFasting.checked : false,
                prePrayer: chkPrePrayer ? chkPrePrayer.checked : true,
                prePrayerInterval: (selectPrePrayerInterval && selectPrePrayerInterval.value) ? parseInt(selectPrePrayerInterval.value, 10) : 5,
                adhan: chkAdhan ? chkAdhan.checked : true,
                hourlySalawat: chkHourlySalawat ? chkHourlySalawat.checked : true,
                salawatInterval: (selectSalawatInterval && selectSalawatInterval.value) ? parseInt(selectSalawatInterval.value, 10) : 60,
                salawatSound: chkSalawatSound ? chkSalawatSound.checked : true,
                salawatVoice: selectSalawatVoice?.value || window.NativeAdhanService?.getNotificationSettings().salawatVoice || 'default'
            };
            localStorage.setItem("smart_notify_settings", JSON.stringify(settings));
            localStorage.setItem("smart_notify_configured", "true");

            // إعادة ضبط مؤقت الصلاة على النبي بالفاصل الزمني الجديد فوراً
            if (typeof window.restartSalawatReminder === "function") {
                window.restartSalawatReminder();
            }

            // مزامنة مواقيت الأذان والمنبهات مع نظام التشغيل فوراً
            const scheduling = await window.NativeAdhanService?.scheduleLocalNotifications?.();

            const hasAnyActive = Object.values(settings).some(v => v === true);

            if (!hasAnyActive) {
                showToast("تم حفظ التفضيلات (جميع التنبيهات معطلة حالياً 🔕)");
                if (modal) modal.classList.remove("open");
                return;
            }

            // 1. إذا كان التطبيق يعمل داخل الموبايل كـ Native App (Capacitor iOS & Android)
            if (window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform()) {
                try {
                    if (window.NativeAdhanService && typeof window.NativeAdhanService.requestPermissions === "function") {
                        await window.NativeAdhanService.requestPermissions();
                    } else if (window.Capacitor.Plugins && window.Capacitor.Plugins.LocalNotifications) {
                        await window.Capacitor.Plugins.LocalNotifications.requestPermissions();
                    }
                } catch (e) {
                    console.warn("Native notification permission request:", e);
                }
                showToast(scheduling?.success ? "حُفظت التنبيهات في نظام الهاتف. الأذان يحتاج مواقيت اليوم المحدّثة؛ استخدم اختبار الخلفية للتحقق." : (scheduling?.message || "حُفظت التفضيلات، لكن تعذّر تأكيد الجدولة. راجع أذونات الهاتف."));
                registerPushSubscriberInFirebase({ retry: true });
                if (modal) modal.classList.remove("open");
                return;
            }

            // 2. إذا كان متصفح ويب عادي / PWA
            if ("Notification" in window) {
                if (Notification.permission === "granted") {
                    const registration = await registerPushSubscriberInFirebase({ retry: true });
                    showToast(registration.message || "حُفظت التفضيلات. الإشعارات السحابية غير متاحة في هذا المتصفح.");
                    if (modal && registration.status === 'registered') modal.classList.remove("open");
                } else if (Notification.permission !== "denied") {
                    const permission = await Notification.requestPermission();
                    if (permission === "granted") {
                        const registration = await registerPushSubscriberInFirebase({ retry: true });
                        showToast(registration.message || "حُفظ إذن المتصفح. تعذّر تأكيد الاشتراك السحابي.");
                        triggerNativeNotification("زاد المسلم • تنبيهات الطاعات", "تم تفعيل التنبيهات التي اخترتها بنجاح لتصلك في مواعيدها المباركة 🤲✨", "./");
                        if (modal && registration.status === 'registered') modal.classList.remove("open");
                    } else {
                        showToast("يرجى السماح بالإشعارات من إعدادات المتصفح لتصلك التنبيهات في الخلفية.");
                    }
                } else {
                    showToast("تم حفظ التفضيلات! لتصلك خارج المتصفح يرجى تمكين الإشعارات من إعدادات المتصفح 🔔");
                    if (modal) modal.classList.remove("open");
                }
            } else {
                showToast("تم تفعيل وحفظ التنبيهات المختارة بنجاح 🔔✨");
                if (modal) modal.classList.remove("open");
            }
        });
    }

    // اقتراح لطيف للمستخدم الجديد بعد 4 ثوانٍ لفتح نافذة الإشعارات وتخصيصها
    if (!localStorage.getItem("smart_notify_configured") && !sessionStorage.getItem("zad_notif_prompted")) {
        sessionStorage.setItem("zad_notif_prompted", "true");
        setTimeout(() => {
            if (("Notification" in window) && Notification.permission !== "denied") {
                showToast("🔔 يمكنك تخصيص تنبيهات الأذكار والصلوات وتفعيل ما ترغب به من أيقونة الجرس بالأعلى");
            }
        }, 4000);
    }
}

/**
 * تشغيل المقطع الصوتي النقي (صلى الله على محمد ﷺ)
 */
window.playSalawatAudio = function(isUserTest = false) {
    try {
        const audio = new Audio(window.NativeAdhanService?.getSalawatAudioUrl() || "assets/audio/salawat.mp3");
        audio.volume = 1.0;
        const playPromise = audio.play();
        if (playPromise !== undefined) {
            playPromise.then(() => {
                if (isUserTest && typeof showToast === "function") {
                    showToast("ﷺ تم تشغيل صوت الصلاة على النبي بنجاح");
                }
            }).catch(e => {
                console.warn("Audio autoplay blocked or failed:", e);
                if (isUserTest && typeof showToast === "function") {
                    showToast("يرجى النقر على الشاشة للسماح بتشغيل الصوت 🔊");
                }
            });
        }
    } catch(err) {
        console.warn("playSalawatAudio error:", err);
    }
};

/**
 * نظام التذكير الصوتي والتنبيه الدوري بالصلاة على النبي ﷺ حسب الفاصل الزمني المختار
 */
function initHourlySalawatReminder() {
    let salawatTimer = null;
    let salawatIntervalId = null;

    function getSalawatConfig() {
        let isEnabled = true;
        let intervalMins = 60;
        let hasSound = true;
        try {
            const raw = localStorage.getItem("smart_notify_settings");
            if (raw) {
                const s = JSON.parse(raw);
                if (s.hourlySalawat === false) isEnabled = false;
                if (s.salawatInterval) {
                    const parsed = parseInt(s.salawatInterval, 10);
                    if (!isNaN(parsed) && parsed > 0) intervalMins = parsed;
                }
                if (s.salawatSound === false) hasSound = false;
            }
        } catch(e) {}
        return { isEnabled, intervalMins, hasSound };
    }

    function triggerSalawat() {
        const { isEnabled, hasSound } = getSalawatConfig();
        if (!isEnabled) return;

        // 1. تشغيل الصوت النقي فقط إذا كان الصوت مفعلاً
        if (hasSound) {
            window.playSalawatAudio(false);
        }

        // 2. إظهار Toast داخل التطبيق
        if (typeof showToast === "function") {
            showToast("ﷺ صلِّ على النبي • اللهم صلِّ وسلِّم وبارك على نبينا محمد");
        }

        // 3. إشعار النظام المكتبي / إشعار المتصفح عند إتاحته
        if (typeof triggerNativeNotification === "function") {
            triggerNativeNotification("ﷺ صلِّ على النبي", "اللهم صلِّ وسلِّم وبارك على نبينا وحبيبنا محمد ﷺ", "./");
        }
    }

    function scheduleSalawat() {
        if (salawatTimer) clearTimeout(salawatTimer);
        if (salawatIntervalId) clearInterval(salawatIntervalId);
        if (window.Capacitor?.isNativePlatform?.()) return;

        const { isEnabled, intervalMins } = getSalawatConfig();
        if (!isEnabled) return;

        const intervalMs = intervalMins * 60 * 1000;

        // إذا كان التكرار كل ساعة (60 دقيقة)، نضبطه مع رأس الساعة القادمة بدقة
        if (intervalMins === 60) {
            const now = new Date();
            const msUntilNextHour = (60 - now.getMinutes()) * 60000 - (now.getSeconds() * 1000) - now.getMilliseconds();
            salawatTimer = setTimeout(() => {
                triggerSalawat();
                salawatIntervalId = setInterval(triggerSalawat, 3600000);
            }, Math.max(1000, msUntilNextHour));
        } else {
            // للتكرارات المخصصة (15، 30، 45 دقيقة وغيرها)
            salawatIntervalId = setInterval(triggerSalawat, intervalMs);
        }
    }

    window.restartSalawatReminder = scheduleSalawat;
    scheduleSalawat();
}

/**
 * مراقب أذكار الصباح والمساء والنوم التفاعلي المباشر (Smart Azkar Live Watcher)
 * يضمن انطلاق التنبيهات والصوت والإشعار في الدقيقة المحددة بالضبط حتى أثناء تصفح التطبيق
 */
function initSmartAzkarLiveWatcher() {
    if (window.Capacitor?.isNativePlatform?.()) return;
    function checkAzkarMoments() {
        try {
            const raw = localStorage.getItem("smart_notify_settings");
            if (!raw) return;
            const settings = JSON.parse(raw);
            const now = new Date();
            const curH = String(now.getHours()).padStart(2, "0");
            const curM = String(now.getMinutes()).padStart(2, "0");
            const curTimeStr = `${curH}:${curM}`;
            const dateStr = `${now.getFullYear()}_${now.getMonth() + 1}_${now.getDate()}`;

            const checkTask = (type, isEnabled, targetTime, title, body, toastMsg) => {
                if (!isEnabled || !targetTime) return;
                const cleanTarget = targetTime.trim().slice(0, 5);
                if (curTimeStr === cleanTarget) {
                    const firedKey = `zad_azkar_fired_${type}_${dateStr}_${cleanTarget}`;
                    if (!sessionStorage.getItem(firedKey) && !localStorage.getItem(firedKey)) {
                        sessionStorage.setItem(firedKey, "1");
                        localStorage.setItem(firedKey, "1");

                        // 1. تشغيل صوت تنبيه نقي
                        if (typeof window.playSalawatAudio === "function") {
                            window.playSalawatAudio(false);
                        }

                        // 2. إظهار Toast وإشعار داخل التطبيق
                        if (typeof showToast === "function") {
                            showToast(toastMsg);
                        }

                        // 3. إرسال إشعار نظام حقيقي
                        if (typeof triggerNativeNotification === "function") {
                            triggerNativeNotification(title, body, "./index.html#azkar");
                        }
                    }
                }
            };

            if ([0, 3].includes(now.getDay())) checkTask('fasting', settings.fasting === true, '20:00',
                'تذكير بصيام الإثنين والخميس', 'غدًا يوم صيام تطوع لمن ينوي الصيام.', 'تذكير بصيام الغد 🌿');
            if (now.getDay() === 5) checkTask('friday', settings.friday === true, '09:00',
                'يوم الجمعة', 'تذكير بقراءة سورة الكهف والصلاة على النبي ﷺ.', 'تذكير سورة الكهف والصلاة على النبي ﷺ');

            // أذكار الصباح
            checkTask(
                "morning",
                settings.morning !== false,
                settings.morningTime || "06:30",
                "🌅 أذكار الصباح • حصن المسلم",
                "أصبحنا وأصبح الملك لله.. ابدأ يومك بذكر الله وحصّن نفسك وأهلك بنور الأذكار 🌿",
                "🌅 حان وقت أذكار الصباح • حصّن نفسك بذكر الله 🌿"
            );

            // أذكار المساء
            checkTask(
                "evening",
                settings.evening !== false,
                settings.eveningTime || "17:00",
                "🌇 أذكار المساء • طمأنينة القلب",
                "أمسينا وأمسى الملك لله.. حان وقت أذكار المساء لطمأنينة القلب وحفظ الرحمن 🤲",
                "🌇 حان وقت أذكار المساء • طمأنينة لقلبك وحفظ من الرحمن 🤲"
            );

            // أذكار النوم والتحصين
            checkTask(
                "sleep",
                settings.sleep === true,
                settings.sleepTime || "22:30",
                "🌙 أذكار النوم والتحصين • باسمك ربي",
                "باسمك ربي وضعت جنبي وبك أرفعه.. حصّن نفسك بآية الكرسي والمعوذات وخواتيم سورة البقرة 🕊️",
                "🌙 حان وقت أذكار النوم والتحصين • نوم هانئ وحفظ من الرحمن 🕊️"
            );
        } catch(e) {}
    }

    checkAzkarMoments();
    setInterval(checkAzkarMoments, 10000); // فحص كل 10 ثوانٍ لدقة متناهية
}

/**
 * دالة آمنة لجلب قاعدة بيانات Firebase مع التهيئة التلقائية
 */
function getSafeFirebaseDb() {
    try {
        if (typeof firebase === "undefined" || !isFirebaseConfigured()) return null;
        if (!firebase.apps || !firebase.apps.length) {
            firebase.initializeApp(FIREBASE_CONFIG);
        }
        return firebase.database();
    } catch(e) {
        console.warn("Firebase safe init error:", e);
        return null;
    }
}

/**
 * تسجيل المشترك في PushManager وقاعدة بيانات فايربيز لاستقبال الإشعارات حتى والتطبيق مغلق
 */
let pushRegistrationTask = null;
let pushRegistrationBlocked = false;
function setPushRegistrationState(status, message, code = '') {
    const state = { status, message, code };
    window.ZadPushRegistrationState = state;
    const host = document.getElementById('notif-view-alerts') || document.querySelector('#notifications-modal .modal-card');
    if (host) {
        let box = document.getElementById('zad-cloud-push-status');
        if (!box) { box = document.createElement('p'); box.id = 'zad-cloud-push-status'; box.setAttribute('role', 'status'); host.appendChild(box); }
        box.textContent = message;
    }
    return state;
}
function registerPushSubscriberInFirebase({ retry = false } = {}) {
    // Native push belongs to OneSignal. Web registration needs explicit notification permission.
    if (window.Capacitor?.isNativePlatform?.() || typeof Notification === 'undefined' || Notification.permission !== 'granted' ||
        !('serviceWorker' in navigator) || !('PushManager' in window) ||
        typeof ZAD_VAPID_PUBLIC_KEY === 'undefined' || !ZAD_VAPID_PUBLIC_KEY) return Promise.resolve({ status: 'not-applicable' });
    if (pushRegistrationTask) return pushRegistrationTask;
    if (pushRegistrationBlocked && !retry) return Promise.resolve(window.ZadPushRegistrationState);
    if (retry) pushRegistrationBlocked = false;
    pushRegistrationTask = Promise.resolve().then(async () => {
        const db = getSafeFirebaseDb();
        if (!db || !firebase.auth) return setPushRegistrationState('unavailable', 'إعدادات الإشعارات السحابية غير مكتملة.');
        const reg = await navigator.serviceWorker.getRegistration();
        if (!reg?.active || !reg.pushManager) return setPushRegistrationState('unavailable', 'الإشعارات السحابية لم تجهز بعد؛ أعد تفعيلها بعد اكتمال تحميل الصفحة.');
        const auth = firebase.auth();
        const user = auth.currentUser || (await auth.signInAnonymously()).user;
        if (!user?.uid) throw Error('Firebase user unavailable');
        let subscription = await reg.pushManager.getSubscription();
        const expectedKey = urlBase64ToUint8Array(ZAD_VAPID_PUBLIC_KEY);
        const activeKey = subscription?.options?.applicationServerKey;
        if (subscription && (!activeKey || Array.from(new Uint8Array(activeKey)).join(',') !== Array.from(expectedKey).join(','))) {
            await subscription.unsubscribe(); subscription = null;
        }
        if (!subscription) subscription = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: expectedKey });
        const data = subscription?.toJSON();
        if (!data?.endpoint || !data.keys?.auth || !data.keys?.p256dh) throw Error('Invalid push subscription');
        await db.ref('push_subscribers/' + user.uid).set({
            id: user.uid, subscription: data, userAgent: navigator.userAgent || 'Unknown',
            platform: navigator.platform || 'Web', language: navigator.language || 'ar',
            updatedAt: firebase.database.ServerValue.TIMESTAMP
        });
        return setPushRegistrationState('registered', 'تم تسجيل الإشعارات السحابية لهذا المتصفح.');
    }).catch(error => {
        const code = error?.code || '';
        if (['auth/configuration-not-found','auth/operation-not-allowed','auth/invalid-api-key','auth/app-not-authorized'].includes(code)) {
            pushRegistrationBlocked = true;
            return setPushRegistrationState('configuration-required', 'الإشعارات السحابية غير مفعّلة: يحتاج مسؤول التطبيق إلى ضبط Firebase Authentication وتفعيل Anonymous. تنبيهات الهاتف المحلية مستقلة عنها.', code);
        }
        return setPushRegistrationState('failed', 'تعذّر تسجيل الإشعارات السحابية. تحقق من الاتصال وإعدادات الخدمة ثم أعد التفعيل.', code);
    }).finally(() => { pushRegistrationTask = null; });
    return pushRegistrationTask;
}

/**
 * الاستماع اللحظي للبث السحابي للإشعارات الصادرة من لوحة المسؤول لجميع الزوار
 */
function listenToCloudBroadcastNotifications() {
    try {
        const db = getSafeFirebaseDb();
        if (!db) return;

        const broadcastRef = db.ref("push_broadcasts").limitToLast(10);
        let isInitialLoad = true;

        broadcastRef.on("child_added", (snapshot) => {
            const data = snapshot.val();
            const broadcastId = snapshot.key;
            if (!data || data.success === false) return;

            const seenKey = "zad_seen_broadcast_" + broadcastId;
            const hasSeen = localStorage.getItem(seenKey);

            // التأكد من أن الإشعار جديد ولم يمض عليه أكثر من 24 ساعة
            const now = Date.now();
            const broadcastTime = data.timestamp || now;
            const isFresh = (now - broadcastTime) < (24 * 60 * 60 * 1000);

            if (hasSeen || !isFresh) {
                return;
            }

            // صمام أمان حاسم: أثناء التحميل الأولي عند فتح التطبيق، نسجل الإشعارات السابقة كمقروءة دون إطلاق صوت أو إشعار مفاجئ
            if (isInitialLoad) {
                localStorage.setItem(seenKey, "true");
                return;
            }

            localStorage.setItem(seenKey, "true");

            // تشغيل نغمة الإشعار العذبة
            const nativePush = window.Capacitor?.isNativePlatform?.();
            if (!nativePush) playNotificationChime();

            // إظهار البنر المنبثق الأنيق داخل الموقع دائماً
            showInAppPushBanner(data);

            // إظهار إشعار النظام الأصلي للموبايل والمتصفح (بدون صوت الأذان إطلاقاً)
            if (!nativePush) triggerNativeNotification(data.title || "زاد المسلم • تذكير بالطاعة", data.body || "", data.url || "./");
        });

        // بعد انتهاء التحميل الأولي
        setTimeout(() => {
            isInitialLoad = false;
        }, 1500);

    } catch (e) {
        console.warn("Cloud broadcast listener error:", e);
    }
}

/**
 * إطلاق إشعار النظام الأصلي للمتصفح والموبايل عبر Capacitor أو Service Worker
 */
async function triggerNativeNotification(title, body, url = "./") {
    try {
        title = window.ZadI18n?.t(title || "زاد المسلم 🌿") ?? title;
        body = window.ZadI18n?.t(body || "") ?? body;
        const showBrowserNotification = options => {
            const notification = new Notification(title, options);
            if (url === 'services.html#spiritual-garden') notification.onclick = () => {
                notification.close();
                window.focus();
                if (typeof window.zadNavigate === 'function') window.zadNavigate(url);
                else window.location.assign(url);
            };
        };
        // 1. إذا كان التطبيق يعمل على الهاتف (Capacitor Android / iOS)
        if (window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform()) {
            const LocalNotifications = window.Capacitor.Plugins ? window.Capacitor.Plugins.LocalNotifications : null;
            if (LocalNotifications) {
                const notifId = 1000000 + Math.floor(Date.now() % 1000000000);
                await LocalNotifications.schedule({
                    notifications: [{
                        id: notifId,
                        title: title || "زاد المسلم 🌿",
                        body: body || "",
                        channelId: "zad_cloud_broadcast_channel",
                        sound: null, // إشعار عام بدون تشغيل أذان
                        extra: { url: url },
                        schedule: { at: new Date(Date.now() + 500) }
                    }]
                });
                return;
            }
        }

        // 2. إذا كان متصفح ويب عادي / PWA
        if ("Notification" in window && Notification.permission === "granted") {
            if ("serviceWorker" in navigator) {
                navigator.serviceWorker.ready.then(reg => {
                    reg.showNotification(title, {
                        body: body,
                        icon: "assets/icon-192.png",
                        badge: "assets/icon-192.png",
                        vibrate: [120, 80, 120],
                        data: { url: url }
                    });
                }).catch(() => {
                    try {
                        showBrowserNotification({ body: body, icon: "assets/icon-192.png" });
                    } catch(e) {}
                });
            } else {
                showBrowserNotification({ body: body, icon: "assets/icon.svg" });
            }
        }
    } catch(e) {
        console.warn("Native notification error:", e);
    }
}

/**
 * نغمة إشعار إسلامية عذبة مبنية برمجياً عبر Web Audio API
 */
function playNotificationChime() {
    try {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        if (!AudioContext) return;
        const ctx = new AudioContext();
        if (ctx.state === "suspended") ctx.resume();

        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";

        const now = ctx.currentTime;
        osc.frequency.setValueAtTime(587.33, now); // D5
        osc.frequency.exponentialRampToValueAtTime(880.00, now + 0.12); // A5

        gain.gain.setValueAtTime(0, now);
        gain.gain.linearRampToValueAtTime(0.35, now + 0.04);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.85);

        osc.connect(gain);
        gain.connect(ctx.destination);

        osc.start(now);
        osc.stop(now + 0.85);
    } catch(e) {}
}

/**
 * بنر إشعار تفاعلي منبثق يظهر مباشرة أسفل شريط التنقل (Header) لحماية الجزيرة التفاعلية والبار العلوي
 */
function showInAppPushBanner(data) {
    let banner = document.getElementById("zad-cloud-push-banner");
    if (!banner) {
        banner = document.createElement("div");
        banner.id = "zad-cloud-push-banner";
        banner.className = "zad-cloud-push-banner";
        document.body.appendChild(banner);
    }

    // قياس وتحديث ارتفاع الهيدر الفعلي لوضع الإشعار تحته بدقة تامة
    try {
        const navbar = document.querySelector('.navbar');
        if (navbar) {
            const navRect = navbar.getBoundingClientRect();
            const navH = navRect.height || navbar.offsetHeight;
            if (navH > 0) {
                document.documentElement.style.setProperty('--navbar-actual-height', `${Math.round(navH)}px`);
            }
        }
    } catch (e) {}

    const title = data.title || "زاد المسلم • تذكير بالطاعة 🌿";
    const body = data.body || "";
    const targetUrl = data.url || "#";

    banner.innerHTML = `
        <div class="push-banner-inner">
            <div class="push-banner-icon">
                <i class="fa-solid fa-bell fa-shake text-gold"></i>
            </div>
            <div class="push-banner-content">
                <div class="push-banner-title">${escapeHtml(title)}</div>
                <div class="push-banner-body">${escapeHtml(body)}</div>
            </div>
            <div class="push-banner-actions">
                <a href="${targetUrl}" class="btn-banner-action" onclick="document.getElementById('zad-cloud-push-banner').classList.remove('show');">
                    <span>فتح 📖</span>
                </a>
                <button type="button" class="btn-banner-close" onclick="document.getElementById('zad-cloud-push-banner').classList.remove('show');" aria-label="إغلاق">
                    &times;
                </button>
            </div>
        </div>
    `;

    // إظهار البنر مع الأنيميشن أسفل الهيدر
    setTimeout(() => {
        banner.classList.add("show");
    }, 50);

    // إلغاء أي مؤقت إخفاء سابق وإخفاء تلقائي بعد 10 ثوانٍ
    if (window._zadPushBannerTimeout) clearTimeout(window._zadPushBannerTimeout);
    window._zadPushBannerTimeout = setTimeout(() => {
        if (banner) banner.classList.remove("show");
    }, 10000);
}

function escapeHtml(text) {
    const map = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' };
    return String(text).replace(/[&<>"']/g, m => map[m]);
}



/* ==========================================================================
   7. ترقية صانع بطاقات الأدعية والمشاركات الاجتماعية ومقاطع الاستوري (Enhanced Card & Story Studio)
   ========================================================================== */
let currentCardFormat = "story"; // 'story' | 'card' | 'post'
let currentCardTheme = "royal-navy"; // 'royal-navy' | 'emerald' | 'burgundy' | 'parchment'
let currentCardContentType = "dua"; // 'dua' | 'quran' | 'azkar' | 'asmaa'
let currentCardOutputType = "image"; // 'image' | 'video'
let storyAnimationId = null;
let storyParticles = [];

const STORY_PRESETS = {
    dua: [
        { label: "اللهم اغفر له وارحمه وعافه واعف عنه...", text: "اللهم اغفر له وارحمه، وعافه واعف عنه، وأكرم نزله، ووسع مدخله، واغسله بالماء والثلج والبرد، ونقه من الذنوب والخطايا كما ينقى الثوب الأبيض من الدنس." },
        { label: "اللهم اجعل قبره روضة من رياض الجنة...", text: "اللهم اجعل قبره روضة من رياض الجنة، ولا تجعله حفرة من حفر النار، وافسح له في قبره مد بصره، وافرش قبره من فراش الجنة." },
        { label: "اللهم يمن كتابه ويسر حسابه...", text: "اللهم يَمِّن كتابه، ويَسِّر حسابه، وثَقِّل بالحسنات ميزانه، وثَبِّت على الصراط أقدامه، وأسكنه في أعلى الجنات بجوار حبيبك ومصطفاك ﷺ." },
        { label: "اللهم أبدله داراً خيراً من داره...", text: "اللهم أبدله داراً خيراً من داره، وأهلاً خيراً من أهله، وأدخله الجنة، وأعذه من عذاب القبر ومن عذاب النار يا أرحم الراحمين." },
        { label: "اللهم إنه كان يشهد أنك لا إله إلا أنت...", text: "اللهم إنه كان يشهد أنك لا إله إلا أنت، وأن محمداً عبدك ورسولك، وأنت أعلم به، فارحمه برحمتك التي وسعت كل شيء." }
    ],
    quran: [
        { label: "﴿اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ الْحَيُّ الْقَيُّومُ﴾ - آية الكرسي", text: "﴿اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ الْحَيُّ الْقَيُّومُ ۚ لَا تَأْخُذُهُ سِنَةٌ وَلَا نَوْمٌ ۚ لَّهُ مَا فِي السَّمَاوَاتِ وَمَا فِي الْأَرْضِ﴾ [البقرة: 255]" },
        { label: "﴿أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ﴾", text: "﴿الَّذِينَ آمَنُوا وَتَطْمَئِنُّ قُلُوبُهُم بِذِكْرِ اللَّهِ ۗ أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ﴾ [الرعد: 28]" },
        { label: "﴿وَإِذَا سَأَلَكَ عِبَادِي عَنِّي فَإِنِّي قَرِيبٌ﴾", text: "﴿وَإِذَا سَأَلَكَ عِبَادِي عَنِّي فَإِنِّي قَرِيبٌ ۖ أُجِيبُ دَعْوَةَ الدَّاعِ إِذَا دَعَانِ﴾ [البقرة: 186]" },
        { label: "﴿رَبِّ اشْرَحْ لِي صَدْرِي وَيَسِّرْ لِي أَمْرِي﴾", text: "﴿قَالَ رَبِّ اشْرَحْ لِي صَدْرِي * وَيَسِّرْ لِي أَمْرِي * وَاحْلُلْ عُقْدَةً مِّن لِّسَانِي * يَفْقَهُوا قَوْلِي﴾ [طه: 25-28]" },
        { label: "﴿فَإِنَّ مَعَ الْعُسْرِ يُسْرًا * إِنَّ مَعَ الْعُسْرِ يُسْرًا﴾", text: "﴿فَإِنَّ مَعَ الْعُسْرِ يُسْرًا * إِنَّ مَعَ الْعُسْرِ يُسْرًا * فَإِذَا فَرَغْتَ فَانصَبْ * وَإِلَىٰ رَبِّكَ فَارْغَب﴾ [الشرح: 5-8]" }
    ],
    azkar: [
        { label: "سيد الاستغفار", text: "اللهم أنت ربي لا إله إلا أنت، خلقتني وأنا عبدك، وأنا على عهدك ووعدك ما استطعت، أعوذ بك من شر ما صنعت، أبوء لك بنعمتك علي، وأبوء بذنبي فاغفر لي فإنه لا يغفر الذنوب إلا أنت." },
        { label: "دعاء تفريج الهم والكرب", text: "لا إله إلا أنت سبحانك إني كنت من الظالمين.. اللهم فرج هم المهمومين ونفس كرب المكروبين واقض الدين عن المدينين واشف مرضانا ومرضى المسلمين." },
        { label: "حسبنا الله ونعم الوكيل", text: "حَسْبُنَا اللَّهُ وَنِعْمَ الْوَكِيلُ • نِعْمَ الْمَوْلَىٰ وَنِعْمَ النَّصِيرُ • وَأُفَوِّضُ أَمْرِي إِلَى اللَّهِ إِنَّ اللَّهَ بَصِيرٌ بِالْعِبَادِ." },
        { label: "رضيت بالله رباً وبالإسلام ديناً", text: "رضيتُ باللهِ رباً، وبالإسلامِ ديناً، وبمحمدٍ ﷺ نبياً ورسولاً.. أصبحنا وأصبح الملك لله والحمد لله ولا إله إلا الله." }
    ],
    asmaa: [
        { label: "يا حي يا قيوم برحمتك أستغيث", text: "«يَا حَيُّ يَا قَيُّومُ بِرَحْمَتِكَ أَسْتَغِيثُ، أَصْلِحْ لِي شَأْنِي كُلَّهُ، وَلَا تَكِلْنِي إِلَى نَفْسِي طَرْفَةَ عَيْنٍ»." },
        { label: "الرحمن الرحيم - وسعت رحمته كل شيء", text: "يا رَحْمَٰنُ يا رَحِيمُ.. نسألك برحمتك التي وسعت كل شيء أن تغفر لنا ولموتانا وترحمنا في الدنيا والآخرة." },
        { label: "الغفور الشكور - يغفر الذنوب ويجزل الثواب", text: "يا غَفُورُ يا شَكُورُ.. اغفر لنا زلاتنا وتقبل يسير طاعاتنا واجعلنا من عتقائك من النار 🤲" }
    ]
};

function initEnhancedCardGenerator() {
    const formatPills = document.querySelectorAll("#dua-format-pills .theme-pill");
    const themePills = document.querySelectorAll(".dua-theme-pills .theme-pill[data-theme]");
    const contentTypePills = document.querySelectorAll("#dua-content-type-pills .theme-pill");
    const outputTypePills = document.querySelectorAll("#dua-output-type-pills .theme-pill");

    // Init particles
    initStoryParticles();

    // 1. تبديل تصنيف المحتوى (أدعية / قرآن / أذكار / أسماء)
    contentTypePills.forEach(pill => {
        pill.addEventListener("click", () => {
            contentTypePills.forEach(p => p.classList.remove("active"));
            pill.classList.add("active");
            currentCardContentType = pill.getAttribute("data-type") || "dua";
            populateTemplateOptionsForType(currentCardContentType);
            drawEnhancedDuaCard();
        });
    });

    // 2. تبديل الحجم
    formatPills.forEach(pill => {
        pill.addEventListener("click", () => {
            formatPills.forEach(p => p.classList.remove("active"));
            pill.classList.add("active");
            currentCardFormat = pill.getAttribute("data-format") || "story";
            drawEnhancedDuaCard();
        });
    });

    // 3. تبديل السمة
    themePills.forEach(pill => {
        pill.addEventListener("click", () => {
            themePills.forEach(p => p.classList.remove("active"));
            pill.classList.add("active");
            currentCardTheme = pill.getAttribute("data-theme") || "royal-navy";
            drawEnhancedDuaCard();
        });
    });

    // 4. تبديل نوع الإخراج (صورة / فيديو)
    outputTypePills.forEach(pill => {
        pill.addEventListener("click", () => {
            outputTypePills.forEach(p => p.classList.remove("active"));
            pill.classList.add("active");
            currentCardOutputType = pill.getAttribute("data-output") || "image";

            const downloadImgBtn = document.getElementById("btn-download-dua-image");
            const exportVidBtn = document.getElementById("btn-export-story-video");

            if (currentCardOutputType === "video") {
                if (downloadImgBtn) downloadImgBtn.style.display = "none";
                if (exportVidBtn) exportVidBtn.style.display = "inline-flex";
                startStoryAnimationLoop();
            } else {
                if (downloadImgBtn) downloadImgBtn.style.display = "inline-flex";
                if (exportVidBtn) exportVidBtn.style.display = "none";
                stopStoryAnimationLoop();
                drawEnhancedDuaCard();
            }
        });
    });

    // أزرار التحميل والمشاركة والتصدير
    const downloadBtn = document.getElementById("btn-download-dua-image");
    const shareBtn = document.getElementById("btn-share-dua-image");
    const exportVideoBtn = document.getElementById("btn-export-story-video");

    if (downloadBtn) downloadBtn.onclick = downloadEnhancedDuaCard;
    if (shareBtn) shareBtn.onclick = shareEnhancedDuaCard;
    if (exportVideoBtn) exportVideoBtn.onclick = exportStoryVideo;

    // حقول الإدخال
    const recipientInput = document.getElementById("dua-card-recipient-input");
    const templateSelect = document.getElementById("dua-template-select");
    const customInput = document.getElementById("custom-dua-input");

    if (recipientInput) recipientInput.addEventListener("input", () => drawEnhancedDuaCard());
    if (templateSelect) {
        templateSelect.addEventListener("change", (e) => {
            const customGroup = document.getElementById("custom-dua-group");
            if (e.target.value === "custom") {
                if (customGroup) customGroup.style.display = "block";
            } else {
                if (customGroup) customGroup.style.display = "none";
            }
            drawEnhancedDuaCard();
        });
    }
    if (customInput) customInput.addEventListener("input", () => drawEnhancedDuaCard());

    setTimeout(drawEnhancedDuaCard, 300);
}

function populateTemplateOptionsForType(type) {
    const select = document.getElementById("dua-template-select");
    if (!select) return;

    const list = STORY_PRESETS[type] || STORY_PRESETS.dua;
    select.innerHTML = list.map(item => `<option value="${escapeSingleQuotes(item.text)}">${item.label}</option>`).join("") +
        `<option value="custom">✏️ كتابة نص مخصص بقلمك...</option>`;
}

function initStoryParticles() {
    storyParticles = [];
    for (let i = 0; i < 35; i++) {
        storyParticles.push({
            x: Math.random() * 1080,
            y: Math.random() * 1920,
            radius: Math.random() * 3 + 1,
            speedY: Math.random() * 0.8 + 0.3,
            speedX: (Math.random() - 0.5) * 0.4,
            opacity: Math.random() * 0.7 + 0.2,
            pulseSpeed: Math.random() * 0.03 + 0.01
        });
    }
}

function startStoryAnimationLoop() {
    if (storyAnimationId) return;
    function loop() {
        drawEnhancedDuaCard(true);
        storyAnimationId = requestAnimationFrame(loop);
    }
    storyAnimationId = requestAnimationFrame(loop);
}

function stopStoryAnimationLoop() {
    if (storyAnimationId) {
        cancelAnimationFrame(storyAnimationId);
        storyAnimationId = null;
    }
}

function drawEnhancedDuaCard(isAnimated = false) {
    const canvas = document.getElementById("dua-card-canvas");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");

    let width = 1080;
    let height = 1920; // Default: Story 9:16

    if (currentCardFormat === "post") {
        height = 1080; // 1:1
    } else if (currentCardFormat === "card") {
        height = 1350; // 4:5
    }

    if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
    }

    const isSquare = height <= 1080;
    const isMedium = height > 1080 && height <= 1400;

    // 1. لوحة ألوان فاخرة متناغمة مع هوية زاد المسلم
    let palette = {
        bg: ["#061B14", "#0D2F23", "#05140F"],
        glowCenter: "rgba(212, 175, 55, 0.16)",
        glowTop: "rgba(16, 185, 129, 0.12)",
        vignette: "rgba(0, 0, 0, 0.45)",
        panelFill: "rgba(255, 255, 255, 0.036)",
        panelBorder: "rgba(223, 185, 76, 0.22)",
        borderColor: "rgba(223, 185, 76, 0.56)",
        subtleBorder: "rgba(223, 185, 76, 0.2)",
        textColor: "#FBF1D4",
        subTextColor: "#B3CEBF",
        accentGold: "#E5C158",
        pillBg: "rgba(229, 193, 88, 0.14)",
        textShadow: "rgba(0, 0, 0, 0.42)",
        particleRgb: "229, 193, 88"
    };

    if (currentCardTheme === "emerald") {
        palette = {
            bg: ["#04271D", "#0E4A36", "#052218"],
            glowCenter: "rgba(52, 211, 153, 0.16)",
            glowTop: "rgba(229, 193, 88, 0.14)",
            vignette: "rgba(1, 15, 10, 0.44)",
            panelFill: "rgba(255, 255, 255, 0.045)",
            panelBorder: "rgba(229, 193, 88, 0.24)",
            borderColor: "rgba(229, 193, 88, 0.52)",
            subtleBorder: "rgba(110, 231, 183, 0.2)",
            textColor: "#FFFFFF",
            subTextColor: "#BBE7D7",
            accentGold: "#E8C75E",
            pillBg: "rgba(232, 199, 94, 0.16)",
            textShadow: "rgba(0, 0, 0, 0.36)",
            particleRgb: "232, 199, 94"
        };
    } else if (currentCardTheme === "burgundy") {
        palette = {
            bg: ["#320B13", "#4F121E", "#23070D"],
            glowCenter: "rgba(230, 186, 78, 0.15)",
            glowTop: "rgba(244, 114, 182, 0.08)",
            vignette: "rgba(12, 2, 5, 0.48)",
            panelFill: "rgba(255, 255, 255, 0.04)",
            panelBorder: "rgba(235, 194, 88, 0.24)",
            borderColor: "rgba(235, 194, 88, 0.54)",
            subtleBorder: "rgba(235, 194, 88, 0.2)",
            textColor: "#FFF6E5",
            subTextColor: "#E2C3C8",
            accentGold: "#F2C963",
            pillBg: "rgba(242, 201, 99, 0.15)",
            textShadow: "rgba(0, 0, 0, 0.45)",
            particleRgb: "242, 201, 99"
        };
    } else if (currentCardTheme === "parchment") {
        palette = {
            bg: ["#FCF9F2", "#F4EDE0", "#EAE0CD"],
            glowCenter: "rgba(186, 141, 44, 0.12)",
            glowTop: "rgba(255, 255, 255, 0.65)",
            vignette: "rgba(120, 92, 34, 0.12)",
            panelFill: "rgba(255, 255, 255, 0.54)",
            panelBorder: "rgba(158, 116, 22, 0.24)",
            borderColor: "rgba(158, 116, 22, 0.52)",
            subtleBorder: "rgba(158, 116, 22, 0.2)",
            textColor: "#183029",
            subTextColor: "#4D665D",
            accentGold: "#9E7416",
            pillBg: "rgba(158, 116, 22, 0.11)",
            textShadow: "rgba(255, 255, 255, 0.55)",
            particleRgb: "166, 124, 28"
        };
    } else {
        // royal-navy / midnight luxury
        palette = {
            bg: ["#0A1220", "#132036", "#070C16"],
            glowCenter: "rgba(223, 185, 76, 0.15)",
            glowTop: "rgba(56, 189, 248, 0.08)",
            vignette: "rgba(0, 0, 0, 0.5)",
            panelFill: "rgba(255, 255, 255, 0.036)",
            panelBorder: "rgba(223, 185, 76, 0.22)",
            borderColor: "rgba(223, 185, 76, 0.52)",
            subtleBorder: "rgba(223, 185, 76, 0.18)",
            textColor: "#FAF2DA",
            subTextColor: "#B7C6D9",
            accentGold: "#E8C054",
            pillBg: "rgba(232, 192, 84, 0.14)",
            textShadow: "rgba(0, 0, 0, 0.45)",
            particleRgb: "232, 192, 84"
        };
    }

    const bgGradient = ctx.createLinearGradient(0, 0, width * 0.65, height);
    bgGradient.addColorStop(0, palette.bg[0]);
    bgGradient.addColorStop(0.5, palette.bg[1]);
    bgGradient.addColorStop(1, palette.bg[2]);
    ctx.fillStyle = bgGradient;
    ctx.fillRect(0, 0, width, height);

    // إضاءة محيطية ناعمة وتظليل أطراف راقٍ
    if (typeof ctx.createRadialGradient === "function") {
        const centerGlow = ctx.createRadialGradient(width / 2, height * 0.5, 40, width / 2, height * 0.5, width * 0.72);
        centerGlow.addColorStop(0, palette.glowCenter);
        centerGlow.addColorStop(1, "rgba(0, 0, 0, 0)");
        ctx.fillStyle = centerGlow;
        ctx.fillRect(0, 0, width, height);

        const topGlow = ctx.createRadialGradient(width / 2, height * 0.14, 20, width / 2, height * 0.14, width * 0.6);
        topGlow.addColorStop(0, palette.glowTop);
        topGlow.addColorStop(1, "rgba(0, 0, 0, 0)");
        ctx.fillStyle = topGlow;
        ctx.fillRect(0, 0, width, height);

        const vignette = ctx.createRadialGradient(width / 2, height / 2, width * 0.34, width / 2, height / 2, Math.max(width, height) * 0.75);
        vignette.addColorStop(0, "rgba(0, 0, 0, 0)");
        vignette.addColorStop(1, palette.vignette);
        ctx.fillStyle = vignette;
        ctx.fillRect(0, 0, width, height);
    }

    // هندسة إسلامية خفيفة في الخلفية (نجمة ربع الحزب + قوس محراب)
    ctx.save();
    ctx.translate(width / 2, height / 2);
    ctx.strokeStyle = palette.subtleBorder;
    const starSize = isSquare ? 280 : 350;
    ctx.globalAlpha = 0.24;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, 0, starSize * 0.94, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 0.32;
    for (let i = 0; i < 2; i++) {
        ctx.save();
        ctx.rotate((i * Math.PI) / 4);
        ctx.strokeRect(-starSize / 2, -starSize / 2, starSize, starSize);
        ctx.restore();
    }
    ctx.restore();

    // رسم الجزيئات النورانية المتحركة إذا كان في وضع الفيديو / الأنيميشن
    if (isAnimated || currentCardOutputType === "video") {
        ctx.save();
        storyParticles.forEach(p => {
            p.y -= p.speedY;
            p.x += p.speedX;
            if (p.y < 0) p.y = height;
            if (p.x < 0) p.x = width;
            if (p.x > width) p.x = 0;

            ctx.fillStyle = `rgba(${palette.particleRgb}, ${p.opacity})`;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
            ctx.fill();
        });
        ctx.restore();
    }

    // 2. إطار إسلامي مزدوج بحواف ناعمة وزخارف أركان هندسية أنيقة
    const outerPad = 46;
    const innerPad = 62;
    ctx.save();
    ctx.strokeStyle = palette.borderColor;
    ctx.lineWidth = 3;
    if (typeof ctx.roundRect === "function") {
        ctx.beginPath();
        ctx.roundRect(outerPad, outerPad, width - outerPad * 2, height - outerPad * 2, 28);
        ctx.stroke();
        ctx.strokeStyle = palette.subtleBorder;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect(innerPad, innerPad, width - innerPad * 2, height - innerPad * 2, 20);
        ctx.stroke();
    } else {
        ctx.strokeRect(outerPad, outerPad, width - outerPad * 2, height - outerPad * 2);
        ctx.strokeStyle = palette.subtleBorder;
        ctx.lineWidth = 1.5;
        ctx.strokeRect(innerPad, innerPad, width - innerPad * 2, height - innerPad * 2);
    }

    const drawCornerFiligree = (x, y, sx, sy) => {
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(sx, sy);
        ctx.strokeStyle = palette.accentGold;
        ctx.lineWidth = 3.5;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(0, 48);
        ctx.lineTo(0, 0);
        ctx.lineTo(48, 0);
        ctx.stroke();
        ctx.lineWidth = 1.5;
        ctx.globalAlpha = 0.72;
        ctx.beginPath();
        ctx.moveTo(12, 34);
        ctx.lineTo(12, 12);
        ctx.lineTo(34, 12);
        ctx.stroke();
        ctx.globalAlpha = 0.92;
        ctx.fillStyle = palette.accentGold;
        ctx.beginPath();
        ctx.moveTo(22, 17);
        ctx.lineTo(27, 22);
        ctx.lineTo(22, 27);
        ctx.lineTo(17, 22);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
    };
    drawCornerFiligree(outerPad + 16, outerPad + 16, 1, 1);
    drawCornerFiligree(width - outerPad - 16, outerPad + 16, -1, 1);
    drawCornerFiligree(outerPad + 16, height - outerPad - 16, 1, -1);
    drawCornerFiligree(width - outerPad - 16, height - outerPad - 16, -1, -1);
    ctx.restore();

    const drawDivider = (centerY, span) => {
        ctx.save();
        const lineGrad = ctx.createLinearGradient(width / 2 - span, centerY, width / 2 + span, centerY);
        lineGrad.addColorStop(0, "rgba(212, 175, 55, 0)");
        lineGrad.addColorStop(0.25, palette.borderColor);
        lineGrad.addColorStop(0.5, palette.accentGold);
        lineGrad.addColorStop(0.75, palette.borderColor);
        lineGrad.addColorStop(1, "rgba(212, 175, 55, 0)");
        ctx.strokeStyle = lineGrad;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(width / 2 - span, centerY);
        ctx.lineTo(width / 2 + span, centerY);
        ctx.stroke();

        ctx.fillStyle = palette.accentGold;
        ctx.beginPath();
        ctx.moveTo(width / 2, centerY - 7);
        ctx.lineTo(width / 2 + 7, centerY);
        ctx.lineTo(width / 2, centerY + 7);
        ctx.lineTo(width / 2 - 7, centerY);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
    };

    // 3. نصوص البطاقة
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.direction = "rtl";

    // البسملة
    const basmalaY = isSquare ? 128 : (isMedium ? 148 : 210);
    ctx.fillStyle = palette.accentGold;
    ctx.font = `bold ${isSquare ? 34 : 40}px 'Amiri', 'Traditional Arabic', serif`;
    ctx.fillText("بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ", width / 2, basmalaY);

    // شريط الإهداء
    const recipientInput = document.getElementById("dua-card-recipient-input");
    const recipientName = (recipientInput && recipientInput.value.trim()) || ((typeof DECEASED_INFO !== "undefined" && DECEASED_INFO.name) ? DECEASED_INFO.name : "فقيدنا الغالي");

    const subY = basmalaY + (isSquare ? 56 : 74);
    ctx.fillStyle = palette.subTextColor;
    ctx.font = `600 ${isSquare ? 26 : 30}px 'Tajawal', sans-serif`;
    ctx.fillText("صدقة جارية ودعاء لروح", width / 2, subY);

    const nameY = subY + (isSquare ? 54 : 68);
    ctx.font = `bold ${isSquare ? 38 : 44}px 'Tajawal', sans-serif`;
    const nameWidth = Math.min(ctx.measureText(recipientName).width + 76, width - 220);
    const pillH = isSquare ? 62 : 70;
    ctx.save();
    ctx.fillStyle = palette.pillBg;
    ctx.strokeStyle = palette.borderColor;
    ctx.lineWidth = 1.5;
    if (typeof ctx.roundRect === "function") {
        ctx.beginPath();
        ctx.roundRect(width / 2 - nameWidth / 2, nameY - pillH / 2, nameWidth, pillH, pillH / 2);
        ctx.fill();
        ctx.stroke();
    }
    ctx.restore();
    ctx.fillStyle = palette.accentGold;
    ctx.fillText(recipientName, width / 2, nameY + 2);

    const dividerTopY = nameY + (isSquare ? 54 : 74);
    drawDivider(dividerTopY, 210);

    // استخراج النص المحدد
    let mainText = "اللهم اغفر له وارحمه، وعافه واعف عنه، وأكرم نزله، ووسع مدخله، واغسله بالماء والثلج والبرد، ونقه من الذنوب والخطايا كما ينقى الثوب الأبيض من الدنس.";
    const templateSelect = document.getElementById("dua-template-select");
    const customInput = document.getElementById("custom-dua-input");

    if (templateSelect && templateSelect.value === "custom" && customInput && customInput.value.trim()) {
        mainText = customInput.value.trim();
    } else if (templateSelect && templateSelect.value && templateSelect.value !== "custom") {
        mainText = templateSelect.value;
    }

    // قياس وتكييف خط الدعاء تلقائياً لمنع أي تداخل مع التذييل
    const footerY = height - (isSquare ? 112 : 150);
    const contentTop = dividerTopY + (isSquare ? 40 : 62);
    const contentBottom = footerY - (isSquare ? 110 : 145);
    const maxContentHeight = Math.max(220, contentBottom - contentTop);
    const maxTextWidth = width - 228;

    let fontSize = isSquare ? 42 : 50;
    let lineHeight = Math.round(fontSize * 1.65);
    let lines = [];

    const wrapLines = (size) => {
        ctx.font = `bold ${size}px 'Amiri', 'Traditional Arabic', serif`;
        const words = mainText.split(/\s+/);
        const result = [];
        let line = "";
        for (let n = 0; n < words.length; n++) {
            const testLine = line ? `${line} ${words[n]}` : words[n];
            if (ctx.measureText(testLine).width > maxTextWidth && line) {
                result.push(line);
                line = words[n];
            } else {
                line = testLine;
            }
        }
        if (line) result.push(line);
        return result;
    };

    while (fontSize >= 26) {
        lines = wrapLines(fontSize);
        lineHeight = Math.round(fontSize * 1.62);
        if (lines.length * lineHeight <= maxContentHeight - 60) break;
        fontSize -= 2;
    }

    const totalTextHeight = lines.length * lineHeight;
    const centerY = contentTop + (maxContentHeight / 2);
    const panelPadY = isSquare ? 36 : 48;
    const panelH = Math.min(maxContentHeight, totalTextHeight + panelPadY * 2);
    const panelW = width - 168;
    const panelX = (width - panelW) / 2;
    const panelY = centerY - panelH / 2;

    // بطاقة قراءة زجاجية خفيفة خلف الدعاء
    ctx.save();
    ctx.fillStyle = palette.panelFill;
    ctx.strokeStyle = palette.panelBorder;
    ctx.lineWidth = 1.6;
    if (typeof ctx.roundRect === "function") {
        ctx.beginPath();
        ctx.roundRect(panelX, panelY, panelW, panelH, 30);
        ctx.fill();
        ctx.stroke();
    } else {
        ctx.fillRect(panelX, panelY, panelW, panelH);
        ctx.strokeRect(panelX, panelY, panelW, panelH);
    }
    ctx.restore();

    // رسم نص الدعاء مع ظل ناعم لوضوح مثالي
    ctx.save();
    ctx.fillStyle = palette.textColor;
    ctx.font = `bold ${fontSize}px 'Amiri', 'Traditional Arabic', serif`;
    ctx.shadowColor = palette.textShadow;
    ctx.shadowBlur = 14;
    ctx.shadowOffsetY = 3;
    const startY = centerY - (totalTextHeight / 2) + (lineHeight / 2);
    lines.forEach((l, i) => {
        ctx.fillText(l.trim(), width / 2, startY + (i * lineHeight));
    });
    ctx.restore();

    // الختام
    drawDivider(footerY - (isSquare ? 78 : 96), 175);

    ctx.fillStyle = palette.accentGold;
    ctx.font = `bold ${isSquare ? 26 : 31}px 'Tajawal', sans-serif`;
    ctx.fillText("اللهم استجب واجعل ثواب هذا العمل نوراً وضياءً 🤲", width / 2, footerY - (isSquare ? 38 : 48));

    ctx.fillStyle = palette.subTextColor;
    ctx.font = `600 ${isSquare ? 21 : 24}px 'Tajawal', sans-serif`;
    ctx.fillText("زاد المسلم • تطبيق إسلامي شامل", width / 2, footerY + 4);
}

function downloadEnhancedDuaCard() {
    const canvas = document.getElementById("dua-card-canvas");
    if (!canvas) return;
    drawEnhancedDuaCard();
    const link = document.createElement("a");
    link.download = `zad-muslim-card-${Date.now()}.png`;
    link.href = canvas.toDataURL("image/png");
    link.click();
    showToast("تم تنزيل البطاقة بنجاح، تقبل الله منكم 🌿🖼️");
}

/**
 * تصدير وتحميل فيديو واستوري متحرك (Reels 9:16) عبر MediaRecorder
 */
async function exportStoryVideo() {
    const canvas = document.getElementById("dua-card-canvas");
    const exportBtn = document.getElementById("btn-export-story-video");
    const btnText = document.getElementById("btn-video-export-text");

    if (!canvas || !window.MediaRecorder) {
        showToast("عذراً، تصدير الفيديو غير مدعوم في هذا المتصفح. يمكنك تحميل الصورة PNG مباشرة.");
        return;
    }

    startStoryAnimationLoop();

    if (exportBtn) exportBtn.disabled = true;
    if (btnText) btnText.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> جاري إنتاج وتصدير مقطع الفيديو (6 ثوانٍ)...';

    try {
        const stream = canvas.captureStream(30);
        let mimeType = 'video/webm;codecs=vp9';
        if (!MediaRecorder.isTypeSupported(mimeType)) {
            mimeType = 'video/webm';
        }
        if (!MediaRecorder.isTypeSupported(mimeType)) {
            mimeType = 'video/mp4';
        }

        const recorder = new MediaRecorder(stream, { mimeType: MediaRecorder.isTypeSupported(mimeType) ? mimeType : undefined });
        const chunks = [];

        recorder.ondataavailable = (e) => {
            if (e.data && e.data.size > 0) chunks.push(e.data);
        };

        recorder.onstop = () => {
            const blob = new Blob(chunks, { type: chunks[0] ? chunks[0].type : "video/webm" });
            const url = URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = url;
            a.download = `zad-muslim-story-reel-${Date.now()}.mp4`;
            a.click();

            if (exportBtn) exportBtn.disabled = false;
            if (btnText) btnText.innerHTML = 'تصدير فيديو الاستوري (MP4) 🎬';
            showToast("تم إنتاج وتحميل مقطع الفيديو والاستوري بنجاح! 🎬✨ جاهز للنشر على واتساب وإنستغرام");
        };

        recorder.start();

        // تسجيل 6 ثوانٍ
        setTimeout(() => {
            recorder.stop();
        }, 6000);

    } catch (e) {
        console.error("Video export error:", e);
        if (exportBtn) exportBtn.disabled = false;
        if (btnText) btnText.innerHTML = 'تصدير فيديو الاستوري (MP4)';
        showToast("فشل تصدير الفيديو، يمكنك تحميل الصورة PNG كبديل فوري.");
    }
}

async function shareEnhancedDuaCard() {
    const canvas = document.getElementById("dua-card-canvas");
    if (!canvas) return;

    if (navigator.share && navigator.canShare) {
        canvas.toBlob(async (blob) => {
            if (!blob) return;
            const file = new File([blob], "dua-card.png", { type: "image/png" });
            if (navigator.canShare({ files: [file] })) {
                try {
                    await navigator.share({
                        files: [file],
                        title: "زاد المسلم • بطاقة واستوري إسلامي",
                        text: "نسألكم الدعاء لفقيدنا الغالي وجميع موتى المسلمين 🤲\n" + window.ZAD_APP_SHARE_URL
                    });
                    return;
                } catch(e) {}
            }
            fallbackShareWhatsApp();
        });
    } else {
        fallbackShareWhatsApp();
    }
}

function fallbackShareWhatsApp() {
    const recipientInput = document.getElementById("dua-card-recipient-input");
    const nameVal = (recipientInput && recipientInput.value.trim()) || "فقيدنا الغالي";
    const msg = `🌿 *بطاقة واستوري لروح (${nameVal})*\n\nاللهم اغفر له وارحمه وعافه واعف عنه واجعل قبره روضة من رياض الجنة.\n\n📲 صمم بطاقة لفقيدك واكسب الأجر: ${window.ZAD_APP_SHARE_URL}`;
    const waUrl = `https://api.whatsapp.com/send?text=${encodeURIComponent(msg)}`;
    window.open(waUrl, "_blank");
    showToast("جاري فتح واتساب للمشاركة 📲");
}

/* ==========================================================================
   7. القائمة الجانبية للشاشات الصغيرة (Mobile Navigation Drawer)
   ========================================================================== */
function initMobileNavDrawer() {
    const toggleBtn = document.getElementById("btn-mobile-menu-toggle");
    const drawer = document.getElementById("mobile-nav-drawer");
    const overlay = document.getElementById("mobile-nav-overlay");
    const closeBtn = document.getElementById("btn-close-mobile-nav");
    const navLinks = document.querySelectorAll(".mobile-nav-link");
    const customShareBtn = document.getElementById("btn-mobile-custom-share");

    if (!drawer) return;

    function openDrawer() {
        drawer.classList.add("open");
        document.body.style.overflow = "hidden";
    }

    function closeDrawer() {
        drawer.classList.remove("open");
        document.body.style.overflow = "";
    }

    if (toggleBtn) {
        toggleBtn.addEventListener("click", (e) => {
            e.stopPropagation();
            if (drawer.classList.contains("open")) {
                closeDrawer();
            } else {
                openDrawer();
            }
        });
    }

    if (closeBtn) {
        closeBtn.addEventListener("click", closeDrawer);
    }

    if (overlay) {
        overlay.addEventListener("click", closeDrawer);
    }

    navLinks.forEach(link => {
        link.addEventListener("click", () => {
            closeDrawer();
            navLinks.forEach(l => l.classList.remove("active"));
            link.classList.add("active");
        });
    });

    if (customShareBtn) {
        customShareBtn.addEventListener("click", () => {
            closeDrawer();
            const modal = document.getElementById("custom-share-modal");
            if (modal) modal.classList.add("open");
        });
    }

    document.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && drawer.classList.contains("open")) {
            closeDrawer();
        }
    });
}

/* ==========================================================================
   8. ترقية موسوعة الأدعية النبوية لتطابق تصميم وتجربة قسم أذكار اليوم
   ========================================================================== */
function initEnhancedCategorizedDuas() {
    function safeEscape(str) {
        if (typeof escapeHTML === "function") return escapeHTML(str);
        if (typeof escapeHtml === "function") return escapeHtml(str);
        if (!str) return "";
        return String(str)
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#039;");
    }

    // تم نقل رسم بطاقات الأدعية المحدّث إلى app.js (قائمة عمودية + وضع التركيز + المفضلة)
    // نُبقي scrollDuasContainer للتوافق مع التنقل الأفقي والاختبارات
    window.scrollDuasContainer = function(direction) {
        const container = document.getElementById("categorized-duas-grid");
        if (!container) return;
        const card = container.querySelector(".cat-dua-card, .azkar-card");
        const scrollAmount = card ? (card.offsetWidth + 20) : 320;
        const rtl = (getComputedStyle(container).direction || document.documentElement.dir) === "rtl";
    const delta = (direction === "left" ? -scrollAmount : scrollAmount) * (rtl ? 1 : -1);
        container.scrollBy({ left: delta, behavior: "smooth" });
    };


    window.scrollAsmaaContainer = function(direction) {
        const container = document.getElementById("asmaa-grid");
        if (!container) return;
        const card = container.querySelector(".asmaa-card");
        const scrollAmount = card ? (card.offsetWidth + 16) : 260;
        const rtl = (getComputedStyle(container).direction || document.documentElement.dir) === "rtl";
    const delta = (direction === "left" ? -scrollAmount : scrollAmount) * (rtl ? 1 : -1);
        container.scrollBy({ left: delta, behavior: "smooth" });
    };
}

/* ==========================================================================
   7. رسالة وتدبر آية اليوم لقلبك (Daily Spiritual Message & Story Share)
   ========================================================================== */
function initDailySpiritualMessage() {
    const dailyWisdomCard = document.getElementById("daily-wisdom-card");
    const dailyMsgModal = document.getElementById("daily-message-modal");
    const closeBtn = document.getElementById("btn-close-daily-msg-modal");
    const shareStoryBtn = document.getElementById("btn-share-wisdom-story");
    const copyBtn = document.getElementById("btn-copy-daily-msg");
    const shareWaBtn = document.getElementById("btn-share-daily-msg-wa");

    if (typeof getDailyMessageOfTheDay !== "function") return;
    const todayMsg = getDailyMessageOfTheDay();
    if (!todayMsg) return;

    // تحديث المحتوى في البطاقة الرئيسية بالصفحة
    const ayahSurahEl = document.getElementById("wisdom-ayah-surah");
    const ayahTextEl = document.getElementById("wisdom-ayah-text");
    const ayahTadabburEl = document.getElementById("wisdom-ayah-tadabbur");

    if (ayahSurahEl) ayahSurahEl.textContent = todayMsg.surah;
    if (ayahTextEl) ayahTextEl.textContent = todayMsg.verse;
    if (ayahTadabburEl) ayahTadabburEl.textContent = todayMsg.reflection;

    const openModal = () => {
        if (!dailyMsgModal) return;
        const tagEl = document.getElementById("modal-msg-tag");
        const titleEl = document.getElementById("modal-msg-title");
        const verseEl = document.getElementById("modal-msg-verse");
        const surahEl = document.getElementById("modal-msg-surah");
        const reflectionEl = document.getElementById("modal-msg-reflection");
        const duaEl = document.getElementById("modal-msg-dua");

        if (tagEl) tagEl.textContent = todayMsg.tag || "قبس إيماني متجدد";
        if (titleEl) titleEl.textContent = todayMsg.title || "رسالة لقلبك اليوم";
        if (verseEl) verseEl.textContent = todayMsg.verse;
        if (surahEl) surahEl.textContent = todayMsg.surah;
        if (reflectionEl) reflectionEl.textContent = todayMsg.reflection;
        if (duaEl) duaEl.textContent = todayMsg.dua;

        dailyMsgModal.classList.add("open");
        dailyMsgModal.classList.add("active");
        document.body.style.overflow = "hidden";
    };

    const closeModal = () => {
        if (!dailyMsgModal) return;
        dailyMsgModal.classList.remove("open");
        dailyMsgModal.classList.remove("active");
        document.body.style.overflow = "";
    };

    if (dailyWisdomCard) {
        dailyWisdomCard.addEventListener("click", (e) => {
            if (e.target.closest("#btn-share-wisdom-story")) return;
            openModal();
        });
    }

    if (closeBtn) {
        closeBtn.addEventListener("click", closeModal);
    }

    if (dailyMsgModal) {
        dailyMsgModal.addEventListener("click", (e) => {
            if (e.target === dailyMsgModal) closeModal();
        });
    }

    const formatShareText = () => {
        return `✨ *${todayMsg.title}* ✨\n\n` +
               `📖 ${todayMsg.verse}\n` +
               `📌 (${todayMsg.surah})\n\n` +
               `💡 *الخاطرة والتدبر:*\n${todayMsg.reflection}\n\n` +
               `🤲 *دعاء اليوم:*\n${todayMsg.dua}\n\n` +
               `🌸 _من تطبيق زاد المسلم (صدقة جارية لوجه الله تعالى)_\n` +
               `📲 تصفح المزيد وتدبر القرآن كاملاً:\n${window.ZAD_APP_SHARE_URL}`;
    };

    if (copyBtn) {
        copyBtn.addEventListener("click", () => {
            navigator.clipboard.writeText(formatShareText()).then(() => {
                showToast("تم نسخ رسالة اليوم بنجاح 📋");
            }).catch(() => {
                showToast("تعذر النسخ تلقائياً");
            });
        });
    }

    const handleWhatsAppShare = (e) => {
        if (e) e.stopPropagation();
        const text = encodeURIComponent(formatShareText());
        window.open(`https://api.whatsapp.com/send?text=${text}`, "_blank");
    };

    if (shareStoryBtn) shareStoryBtn.addEventListener("click", handleWhatsAppShare);
    if (shareWaBtn) shareWaBtn.addEventListener("click", handleWhatsAppShare);
}

/* ==========================================================================
   8. مكتبة قصص الأنبياء وسير الصحابة الكرام (Islamic Stories)
   ========================================================================== */
function initIslamicStories() {
    const storiesGrid = document.getElementById("stories-grid");
    const filterPills = document.querySelectorAll("#stories-filter-bar .nawawi-filter-pill");
    const storyModal = document.getElementById("story-details-modal");
    const closeBtn = document.getElementById("btn-close-story-modal");
    const copyBtn = document.getElementById("btn-copy-story");
    const shareWaBtn = document.getElementById("btn-share-story-wa");

    if (!storiesGrid || typeof ISLAMIC_STORIES_DATA === "undefined") return;

    let activeStory = null;

    // استخراج كافة القصص في مصفوفة مسطحة مع تصنيفاتها
    const getAllStories = () => {
        if (Array.isArray(ISLAMIC_STORIES_DATA)) {
            return ISLAMIC_STORIES_DATA;
        }
        let list = [];
        if (ISLAMIC_STORIES_DATA.prophets && Array.isArray(ISLAMIC_STORIES_DATA.prophets)) {
            list = list.concat(ISLAMIC_STORIES_DATA.prophets.map(s => ({ ...s, category: "prophets" })));
        }
        if (ISLAMIC_STORIES_DATA.sahaba && Array.isArray(ISLAMIC_STORIES_DATA.sahaba)) {
            list = list.concat(ISLAMIC_STORIES_DATA.sahaba.map(s => ({ ...s, category: "sahaba" })));
        }
        return list;
    };

    const allStories = getAllStories();

    const renderStories = (cat = "all") => {
        storiesGrid.innerHTML = "";
        const filtered = cat === "all" ? allStories : allStories.filter(s => s.category === cat);

        let lastStory;
        try { lastStory=localStorage.getItem('zad_last_story'); } catch {}
        filtered.forEach(story => {
            const card = document.createElement("div");
            card.className = "story-card";
            const storyTitle = story.name || story.title || "قصة مباركة";
            card.dataset.story = storyTitle;
            const storyTag = story.tag || (story.category === 'prophets' ? 'قصص الأنبياء' : 'سير الصحابة');
            const storyVerse = story.keyVerse || story.verse || '';
            const storySummary = story.summary || '';
            const firstLesson = (story.lessons && story.lessons[0]) ? story.lessons[0] : 'عبرة إيمانية ملهمة';

            card.innerHTML = `
                <div class="story-card-header">
                    <div class="story-header-info">
                        <div class="story-icon-badge"><i class="${story.icon || 'fa-solid fa-book-open'}"></i></div>
                        <div class="story-title-group">
                            <h3>${storyTitle}</h3>
                            <span class="story-card-tag">${storyTag}</span>
                        </div>
                    </div>
                </div>

                <div class="story-card-body">
                    ${storyVerse ? `<div class="story-verse-preview">${storyVerse}</div>` : ''}
                    <p class="story-card-summary">${storySummary}</p>
                    <div class="story-lesson-preview">
                        <i class="fa-solid fa-lightbulb"></i>
                        <span>${firstLesson}</span>
                    </div>
                </div>

                <div class="story-card-footer">
                    <button type="button" class="btn btn-gold btn-read-story" data-story-id="${story.id}">
                        <i class="fa-solid fa-book-open-reader"></i>
                        <span>اقرأ القصة كاملة والعِبر</span>
                    </button>
                </div>
            `;

            const readBtn = card.querySelector(".btn-read-story");
            if (readBtn) {
                const mark = document.createElement('small');
                mark.textContent='آخر قصة فتحتها';
                mark.hidden=lastStory!==storyTitle;
                card.classList.toggle('last-story',!mark.hidden);
                card.prepend(mark);
                readBtn.addEventListener("click", () => {
                    try { localStorage.setItem('zad_last_story',storyTitle); } catch {}
                    const old = storiesGrid.querySelector('.last-story');
                    if (old) { old.classList.remove('last-story'); old.firstElementChild.hidden=true; }
                    mark.hidden=false;
                    card.classList.add('last-story');
                    openStoryModal(story);
                });
            }

            storiesGrid.appendChild(card);
        });
    };

    const openStoryModal = (story) => {
        activeStory = story;
        if (!storyModal) return;

        const iconEl = document.getElementById("modal-story-icon");
        const titleEl = document.getElementById("modal-story-title");
        const tagEl = document.getElementById("modal-story-tag");
        const verseEl = document.getElementById("modal-story-verse");
        const textEl = document.getElementById("modal-story-text");
        const lessonsEl = document.getElementById("modal-story-lessons");

        const storyTitle = story.name || story.title || "قصة مباركة";
        const storyTag = story.tag || (story.category === "prophets" ? "قصص الأنبياء عليهم السلام" : "العشرة المبشرون وسير الصحابة");
        const storyVerse = story.keyVerse || story.verse || "";
        const storyFullText = story.fullStory || story.summary || "";

        if (iconEl) iconEl.innerHTML = `<i class="${story.icon || 'fa-solid fa-book-open'}"></i>`;
        if (titleEl) titleEl.textContent = storyTitle;
        if (tagEl) tagEl.textContent = storyTag;
        if (verseEl) verseEl.textContent = storyVerse;
        if (textEl) textEl.textContent = storyFullText;

        if (lessonsEl) {
            lessonsEl.innerHTML = "";
            if (story.lessons && Array.isArray(story.lessons)) {
                story.lessons.forEach(lesson => {
                    const li = document.createElement("li");
                    li.style.marginBottom = "0.4rem";
                    li.textContent = lesson;
                    lessonsEl.appendChild(li);
                });
            }
        }

        storyModal.classList.add("open");
        storyModal.classList.add("active");
        document.body.style.overflow = "hidden";
    };

    const closeStoryModal = () => {
        if (!storyModal) return;
        storyModal.classList.remove("open");
        storyModal.classList.remove("active");
        document.body.style.overflow = "";
    };

    if (closeBtn) closeBtn.addEventListener("click", closeStoryModal);
    if (storyModal) {
        storyModal.addEventListener("click", (e) => {
            if (e.target === storyModal) closeStoryModal();
        });
    }

    if (copyBtn) {
        copyBtn.addEventListener("click", () => {
            if (!activeStory) return;
            const title = activeStory.name || activeStory.title;
            const verse = activeStory.keyVerse || activeStory.verse || '';
            const text = `📜 *${title}*\n\n${verse}\n\n💡 *أهم العبر والدروس:*\n` +
                         (activeStory.lessons ? activeStory.lessons.map(l => `• ${l}`).join('\n') : '') +
                          `\n\n🌿 موقع زاد المسلم: ${window.ZAD_APP_SHARE_URL}`;
            navigator.clipboard.writeText(text).then(() => {
                showToast("تم نسخ قصة وعبر اليوم بنجاح 📋");
            });
        });
    }

    if (shareWaBtn) {
        shareWaBtn.addEventListener("click", () => {
            if (!activeStory) return;
            const title = activeStory.name || activeStory.title;
            const verse = activeStory.keyVerse || activeStory.verse || '';
            const text = encodeURIComponent(
                `📜 *${title}*\n\n` +
                `${verse}\n\n` +
                `💡 *الدروس المستفادة:*\n` +
                (activeStory.lessons ? activeStory.lessons.map(l => `• ${l}`).join('\n') : '') +
                `\n\n🌿 اقرأ المزيد من القصص والسير المباركة:\n${window.ZAD_APP_SHARE_URL}`
            );
            window.open(`https://api.whatsapp.com/send?text=${text}`, "_blank");
        });
    }

    // تبديل التصنيفات
    filterPills.forEach(pill => {
        pill.addEventListener("click", () => {
            filterPills.forEach(p => p.classList.remove("active"));
            pill.classList.add("active");
            const cat = pill.getAttribute("data-cat") || "all";
            renderStories(cat);
        });
    });

    window.scrollStoriesContainer = function(direction) {
        const container = document.getElementById("stories-grid");
        if (!container) return;
        const card = container.querySelector(".story-card");
        const scrollAmount = card ? (card.offsetWidth + 20) : 340;
        const rtl = (getComputedStyle(container).direction || document.documentElement.dir) === "rtl";
    const delta = (direction === "left" ? -scrollAmount : scrollAmount) * (rtl ? 1 : -1);
        container.scrollBy({ left: delta, behavior: "smooth" });
    };

    renderStories("all");
}

/* ==========================================================================
   9. مسابقة واختبر معلوماتك الإسلامية (Islamic Quiz & Trivia)
   ========================================================================== */
function initIslamicQuiz() {
    const quizContainer = document.getElementById("quiz-container-card");
    if (!quizContainer || typeof ISLAMIC_QUIZ_QUESTIONS === "undefined") return;

    const bestScoreBadge = document.getElementById("challenge-best-score");
    const bestScoreValue = document.getElementById("challenge-best-score-value");
    let bestScore = -1;
    try {
        const stored = localStorage.getItem("zad_quiz_best_score");
        if (stored !== null && /^[0-5]$/.test(stored)) bestScore = Number(stored);
    } catch {}

    function showBestScore() {
        if (bestScoreBadge && bestScore >= 0) {
            bestScoreValue.textContent = bestScore + " / 5";
            bestScoreBadge.hidden = false;
        }
    }

    showBestScore();

    let roundQuestions = [];
    let currentIndex = 0;
    let score = 0;
    let isAnswered = false;

    const startQuizRound = () => {
        // خلط واختيار 5 أسئلة عشوائية في كل جولة
        const shuffled = [...ISLAMIC_QUIZ_QUESTIONS].sort(() => 0.5 - Math.random());
        roundQuestions = shuffled.slice(0, 5);
        currentIndex = 0;
        score = 0;
        isAnswered = false;
        renderQuestion();
    };

    const renderQuestion = () => {
        const q = roundQuestions[currentIndex];
        if (!q) {
            renderQuizResult();
            return;
        }

        isAnswered = false;
        const progressPct = ((currentIndex + 1) / roundQuestions.length) * 100;
        const correctIdx = (typeof q.correctIndex !== "undefined") ? q.correctIndex : ((typeof q.correct !== "undefined") ? q.correct : 0);

        quizContainer.innerHTML = `
            <div class="quiz-header-bar">
                <span class="quiz-progress-text">السؤال ${currentIndex + 1} من ${roundQuestions.length}</span>
                <span class="quiz-score-pill"><i class="fa-solid fa-star text-gold"></i> النقاط: ${score}</span>
            </div>

            <div class="quiz-progress-track">
                <div class="quiz-progress-fill" style="width: ${progressPct}%;"></div>
            </div>

            <div class="quiz-question-box">
                <div class="quiz-question-category"><i class="fa-solid fa-tag"></i> ${q.category || 'معلومات إسلامية'}</div>
                <h3 class="quiz-question-title">${q.question}</h3>
            </div>

            <div class="quiz-options-list" id="quiz-options-list">
                ${q.options.map((opt, idx) => `
                    <button type="button" class="quiz-option-btn" data-opt-index="${idx}">
                        <span>${opt}</span>
                        <i class="fa-regular fa-circle-check opt-icon"></i>
                    </button>
                `).join('')}
            </div>

            <div id="quiz-feedback-container"></div>
        `;

        const optionButtons = quizContainer.querySelectorAll(".quiz-option-btn");
        optionButtons.forEach(btn => {
            btn.addEventListener("click", () => {
                if (isAnswered) return;
                isAnswered = true;
                const selectedIdx = parseInt(btn.getAttribute("data-opt-index"), 10);
                const isCorrect = selectedIdx === correctIdx;

                optionButtons.forEach((b, idx) => {
                    b.disabled = true;
                    if (idx === correctIdx) {
                        b.classList.add("correct");
                        const icon = b.querySelector(".opt-icon");
                        if (icon) icon.className = "fa-solid fa-circle-check opt-icon";
                    } else if (idx === selectedIdx && !isCorrect) {
                        b.classList.add("wrong");
                        const icon = b.querySelector(".opt-icon");
                        if (icon) icon.className = "fa-solid fa-circle-xmark opt-icon";
                    }
                });

                if (isCorrect) {
                    score++;
                    const scorePill = quizContainer.querySelector(".quiz-score-pill");
                    if (scorePill) scorePill.innerHTML = `<i class="fa-solid fa-star text-gold"></i> النقاط: ${score}`;
                    if ("vibrate" in navigator) navigator.vibrate(30);
                    if (typeof playCompletionChime === "function") playCompletionChime();
                } else {
                    if ("vibrate" in navigator) navigator.vibrate([60, 40, 60]);
                }

                // إظهار الشرح وزر الانتقال
                const feedbackBox = document.getElementById("quiz-feedback-container");
                if (feedbackBox) {
                    const isLast = currentIndex === roundQuestions.length - 1;
                    feedbackBox.innerHTML = `
                        <div class="quiz-explanation-box">
                            <div style="font-size: 0.95rem; color: ${isCorrect ? 'var(--emerald-400)' : '#f87171'}; font-weight: 700; margin-bottom: 0.4rem;">
                                ${isCorrect ? '🎉 إجابة صحيحة وممتازة!' : '❌ إجابة غير صحيحة، والإجابة الصواب موضحة بالأخضر.'}
                            </div>
                            <p style="font-size: 0.92rem; color: var(--text-primary); line-height: 1.6; margin: 0 0 1rem 0;">${q.explanation || ''}</p>
                            <button type="button" class="btn btn-gold" id="btn-next-question" style="width: 100%;">
                                <span>${isLast ? 'عرض النتيجة النهائية 🏆' : 'السؤال التالي ➡️'}</span>
                            </button>
                        </div>
                    `;

                    const nextBtn = document.getElementById("btn-next-question");
                    if (nextBtn) {
                        nextBtn.addEventListener("click", () => {
                            currentIndex++;
                            renderQuestion();
                        });
                    }
                }
            });
        });
    };

    const renderQuizResult = () => {
        try { localStorage.setItem('zad_quiz_last_date',new Date().toLocaleDateString('en-CA')); } catch {}
        if (score > bestScore) {
            bestScore = score;
            try { localStorage.setItem("zad_quiz_best_score", String(bestScore)); } catch {}
            showBestScore();
        }

        let message = "ما شاء الله! بداية مباركة للعلم النافع 🌿";
        if (score === 5) message = "ما شاء الله تبارك الله! علامة كاملة ومستوى متميز في العلوم الإسلامية 🌟👑";
        else if (score >= 3) message = "أحسنت! إجابات رائعة ومستوى طيب جداً، داوم على الاستزادة 🌸";

        quizContainer.innerHTML = `
            <div class="quiz-result-view">
                <div class="quiz-result-score-circle">
                    <div>${score}/5</div>
                    <span class="quiz-result-score-label">النتيجة النهائية</span>
                </div>
                <h3 class="quiz-result-title">اكتملت الجولة الإيمانية بنجاح!</h3>
                <p class="quiz-result-desc">${message}</p>

                <div class="quiz-result-actions">
                    <button type="button" class="btn btn-outline" id="btn-retry-quiz">
                        <i class="fa-solid fa-rotate-right"></i>
                        <span>جولة جديدة بأسئلة مختلفة</span>
                    </button>
                    <button type="button" class="btn btn-gold" id="btn-share-quiz-score">
                        <i class="fa-brands fa-whatsapp"></i>
                        <span>تحدَّ أصدقاءك بنتيجتك</span>
                    </button>
                </div>
            </div>
        `;

        const retryBtn = document.getElementById("btn-retry-quiz");
        const shareScoreBtn = document.getElementById("btn-share-quiz-score");

        if (retryBtn) retryBtn.addEventListener("click", startQuizRound);
        if (shareScoreBtn) {
            shareScoreBtn.addEventListener("click", () => {
                const text = encodeURIComponent(
                    `🎯 حصلت على (${score} من 5) في مسابقة المعلومات الإسلامية على موقع زاد المسلم!\n` +
                    `اختبر معلوماتك الدينية وتحدَّ أصدقاءك في القرآن والسيرة العطرة:\n` +
                    `${window.ZAD_APP_SHARE_URL}`
                );
                window.open(`https://api.whatsapp.com/send?text=${text}`, "_blank");
            });
        }
    };

    startQuizRound();
}

/* ==========================================================================
   10. ويدجت إذاعة القرآن الكريم ومؤقت النوم الذكي (Live Radio & Sleep Timer)
   ========================================================================== */
function initLiveRadioWidgetWithSleepTimer() {
 if(window.ZadRadioEmbedded)return;
 const $=id=>document.getElementById(id), audio=$('live-radio-audio'),panel=$('radio-panel'),fab=$('radio-fab-btn');
 if(!audio||!panel||!fab||panel.dataset.ready||!window.ZadRadioPlayer)return;
 panel.dataset.ready='true';
 const stations=[...(typeof RADIO_STATIONS_LIST!=='undefined'?RADIO_STATIONS_LIST:[])].sort((a,b)=>(b.id==='cairo')-(a.id==='cairo'));
 if(!stations.length)return;
 const select=$('radio-station-select'), play=$('btn-radio-play'), icon=$('radio-play-icon'),vol=$('radio-volume-slider');
 const read=(key,fallback)=>{try{return localStorage.getItem(key)??fallback;}catch{return fallback;}};
 const save=(key,value)=>{try{localStorage.setItem(key,value);}catch{}};
 const statusText=panel.querySelector('.radio-live-status-text');
 const statusBadge=panel.querySelector('.radio-live-status-badge');
 if(statusBadge){statusBadge.setAttribute('role','status');statusBadge.setAttribute('aria-live','polite');}
 const labels={paused:'متوقف',playing:'مباشر',connecting:'جاري الاتصال',buffering:'جاري التحميل',retrying:'إعادة الاتصال',offline:'الإنترنت غير متاح',failed:'البث غير متاح — أعد المحاولة',blocked:'اضغط تشغيل',interrupted:'متوقف مؤقتًا'};
 let sleepDeadline=0, sleepInterval, previousVolume=.8;
 const iosRadio=window.Capacitor?.getPlatform?.()==='ios' && window.Capacitor?.isPluginAvailable?.('RadioNative');
 const nativeRadio=(window.Capacitor?.getPlatform?.()==='android'||iosRadio) && window.Capacitor?.isPluginAvailable?.('RadioNative');
 const adhkarRadio=nativeRadio ? window.Capacitor.Plugins.RadioNative : null;
 const savedAdhkar=new Set();
 let downloadingAdhkar=null, downloadPercent=null;
 let alternative;
 if(nativeRadio&&!iosRadio){
  alternative=document.createElement('button');alternative.type='button';alternative.className='btn outline';alternative.hidden=true;
  alternative.textContent='تجربة مشغّل بديل';
  alternative.onclick=()=>{alternative.disabled=true;Promise.resolve(player.useWebPlayer()).finally(()=>{alternative.disabled=false;});};
  panel.querySelector('.radio-controls-row').after(alternative);
 }

 let favorites;
 try{favorites=JSON.parse(read('zadmuslim_radio_favorites','[]'));if(!Array.isArray(favorites))favorites=[];}catch{favorites=[];}

 const Player=iosRadio?window.ZadIOSRadioPlayer:(nativeRadio?window.ZadNativeRadioPlayer:window.ZadRadioPlayer);
 const player=new Player(audio,({state,station,wanted,error,fallback,savedAdhkar:playingSavedAdhkar})=>{
  panel.dataset.state=state;
  if($('radio-play-label'))$('radio-play-label').textContent=wanted?'إيقاف':'تشغيل';
  const label=error||(playingSavedAdhkar&&state==='playing'?'أذكار محفوظة':station?.offline&&state==='failed'?'تعذّر تشغيل التلاوة؛ أعد تنزيلها':state==='playing'?(station?.offline?(station.saved===false?'تلاوة':'تلاوة محفوظة'):'مباشر'):(state==='ended'?'اكتمل التشغيل':labels[state]||state));
  document.dispatchEvent(new CustomEvent('zad:radio-state',{detail:{state,station,wanted}}));
  if(statusText)statusText.textContent=label+(fallback?' — مشغّل بديل':'');
  if(alternative)alternative.hidden=!!station?.offline||savedAdhkar.has(station?.id)||!!fallback||!['failed','retrying','blocked'].includes(state);
  if(icon)icon.className=wanted?'fa-solid fa-pause':'fa-solid fa-play';
  if(play){play.title=wanted?'إيقاف':'تشغيل';play.setAttribute('aria-label',play.title);play.setAttribute('aria-pressed',String(wanted));}
  for(const element of [panel,fab,$('btn-toggle-radio-nav')])element?.classList.toggle('is-playing',state==='playing');
  if($('radio-waves'))$('radio-waves').style.display=state==='playing'?'flex':'none';
  if(station){
   $('current-station-name').textContent=station.name;
   $('current-station-desc').textContent=station.desc;
   if(select)select.value=station.id;
  }
  refreshFavoriteUI();
  renderStationsList();
  if(!nativeRadio&&'mediaSession' in navigator){
   navigator.mediaSession.playbackState=state==='playing'?'playing':'paused';
   if(station&&window.MediaMetadata)navigator.mediaSession.metadata=new MediaMetadata({title:station.name,artist:'زاد المسلم',album:station.offline?(station.saved===false?'تلاوة القرآن':'تلاوة محفوظة'):'بث إذاعي مباشر',artwork:[{src:new URL('assets/branding/app-logo.png',document.baseURI).href,sizes:'395x395',type:'image/png'}]});
  }
 },stations);
 window.ZadRadioHost?.attach(player);

 const setStation=(station,autoplay)=>{
  if(!station)return;
  save('zadmuslim_active_radio_station',station.id);
  player.select(station,autoplay);
  renderStationsList();
  refreshFavoriteUI();
 };

 if(select){
  select.replaceChildren();
  for(const station of stations){
   const option=document.createElement('option');
   option.value=station.id;
   option.textContent=station.name;
   select.append(option);
  }
  select.onchange=()=>setStation(stations.find(s=>s.id===select.value),player.wanted);
 }

 const refreshFavoriteUI=()=>{
  const curId=player.station?.id;
  const isFav=favorites.includes(curId);
  const favIcon=$('radio-favorite-icon'), favLabel=$('radio-favorite-label'), favBtn=$('btn-radio-favorite');
  if(favIcon)favIcon.className=isFav?'fa-solid fa-star text-gold':'fa-regular fa-star';
  if(favLabel)favLabel.textContent=isFav?'إزالة من المفضلة':'إضافة للمفضلة';
  if(favBtn){
   favBtn.hidden=!!player.station?.offline;
   favBtn.title=isFav?'إزالة من المفضلة':'إضافة للمفضلة';
   favBtn.setAttribute('aria-pressed',String(isFav));
  }
 };

 const toggleFavorite=stationId=>{
  if(!stationId)return;
  favorites=favorites.includes(stationId)?favorites.filter(v=>v!==stationId):[...favorites,stationId];
  save('zadmuslim_radio_favorites',JSON.stringify(favorites));
  refreshFavoriteUI();
  renderStationsList();
 };

 const favOnlyCheckbox=$('radio-fav-only-checkbox');
 const stationSearch=document.createElement('input');
 stationSearch.type='search';
 stationSearch.id='station-search';
 stationSearch.dir='auto';
 stationSearch.placeholder='ابحث عن محطة';
 stationSearch.setAttribute('aria-label',stationSearch.placeholder);
 const stationFilters=panel.querySelector('.radio-fav-filter-row');
 if(stationFilters)stationFilters.prepend(stationSearch);
 else $('radio-stations-list')?.before(stationSearch);
 stationSearch.oninput=()=>renderStationsList();
 const renderStationsList=()=>{
  const list=$('radio-stations-list');
  if(!list)return;
  list.replaceChildren();
  const filterFav=favOnlyCheckbox?.checked;
  const normalize=value=>value.toLowerCase().replace(/[\u064B-\u065Fـ]/g,'').replace(/[أإآ]/g,'ا').trim();
  const query=normalize(stationSearch.value);
  const filtered=stations.filter(s=>!s.offline&&(!filterFav||favorites.includes(s.id))&&
   (!query||[s.name,window.ZadI18n?.t(s.name),s.desc].some(value=>value&&normalize(value).includes(query))));
  if(filtered.length===0){
   const empty=document.createElement('div');
   empty.className='radio-empty-state';
   empty.textContent=query?'لا توجد محطة مطابقة':'لا توجد محطات في المفضلة حالياً';
   list.append(empty);
   return;
  }
  for(const station of filtered){
   const isCur=player.station?.id===station.id;
   const isFav=favorites.includes(station.id);
   const item=document.createElement('div');
   item.className='radio-station-item'+(isCur?' active':'');
   item.dataset.stationId=station.id;
   item.innerHTML=`<div class="radio-item-info">
    <div class="radio-item-title">${station.name}</div>
    <div class="radio-item-tag">محطة</div>
   </div>
   <button type="button" class="radio-item-fav-btn" title="${isFav?'إزالة من المفضلة':'إضافة للمفضلة'}" aria-label="المفضلة">
    <i class="${isFav?'fa-solid fa-star text-gold':'fa-regular fa-star'}"></i>
   </button>`;
   if(station.downloadUrl && adhkarRadio){
    const isSaved=savedAdhkar.has(station.id),isDownloading=downloadingAdhkar===station.id;
    const button=document.createElement('button');
    button.type='button';button.className='radio-item-fav-btn radio-item-download-btn';
    button.disabled=isSaved||downloadingAdhkar!==null;
    const label=isSaved?'متاح بدون إنترنت':isDownloading?'جارٍ التنزيل':'تنزيل للاستماع بدون إنترنت';
    const text=(window.ZadI18n?.t(label)||label)+(isDownloading&&downloadPercent!==null?' '+downloadPercent+'%':'');
    button.title=text;button.setAttribute('aria-label',text);
    const icon=document.createElement('i');
    icon.className=isSaved?'fa-solid fa-circle-check text-gold':isDownloading?'fa-solid fa-spinner fa-spin':'fa-solid fa-download';
    icon.setAttribute('aria-hidden','true');
    button.append(icon);
    button.onclick=async event=>{
     event.stopPropagation();
     if(downloadingAdhkar!==null)return;
     downloadingAdhkar=station.id;downloadPercent=null;renderStationsList();
     const timer=setInterval(async()=>{
      try{
       const {total,received}=await adhkarRadio.downloadProgress();
       if(downloadingAdhkar===station.id&&total>0){downloadPercent=Math.min(99,Math.floor(100*received/total));renderStationsList();}
      }catch{}
     },700);
     try{
      await adhkarRadio.downloadAudio({id:station.id,url:station.downloadUrl,name:station.name,desc:'مشاري العفاسي'});
      savedAdhkar.add(station.id);
     }catch{window.showToast?.('تعذّر تنزيل الأذكار. أعد المحاولة.');}
     finally{clearInterval(timer);downloadingAdhkar=null;downloadPercent=null;renderStationsList();}
    };
    item.append(button);
   }
   item.onclick=e=>{
    if(e.target.closest('.radio-item-fav-btn')){
     e.stopPropagation();
     toggleFavorite(station.id);
     return;
    }
    setStation(station,true);
   };
   list.append(item);
  }
 };

 if(favOnlyCheckbox)favOnlyCheckbox.onchange=()=>renderStationsList();
 if(adhkarRadio)adhkarRadio.listDownloads().then(({items})=>{
  for(const item of items||[])if(stations.some(s=>s.downloadUrl&&s.id===item.id))savedAdhkar.add(item.id);
  renderStationsList();
 }).catch(()=>{});
 if($('btn-radio-favorite'))$('btn-radio-favorite').onclick=()=>{
  if(player.station?.id)toggleFavorite(player.station.id);
 };

 setStation(stations.find(s=>s.id===read('zadmuslim_active_radio_station','cairo'))||stations[0],false);

 const start=()=>{document.querySelectorAll('audio,video').forEach(other=>{if(other!==audio&&!other.paused)other.pause();});player.play();};
 play.onclick=()=>player.wanted?(player.station?.offline?player.pause():player.stop()):start();
 document.addEventListener('play',event=>{if(event.target!==audio&&['AUDIO','VIDEO'].includes(event.target.tagName)&&player.wanted)player.stop();},true);
 if(!nativeRadio&&'mediaSession' in navigator)for(const [action,handler] of Object.entries({play:start,pause:()=>player.station?.offline?player.pause():player.stop(),stop:()=>player.stop()})){try{navigator.mediaSession.setActionHandler(action,handler);}catch{}}

 const updateVolume=value=>{
  value=Math.max(0,Math.min(1,value));
  audio.volume=value;
  player.setVolume?.(value);
  if(vol)vol.value=value;
  const pct=Math.round(value*100)+'%';
  if($('radio-volume-value'))$('radio-volume-value').textContent=pct;
  panel.style.setProperty('--volume-percent',pct);
  if(vol)vol.style.setProperty('--volume-percent',pct);
  save('zadmuslim_radio_volume',value);
  if(value>0)previousVolume=value;
  const vi=$('radio-volume-icon');
  if(vi)vi.className=value===0?'fa-solid fa-volume-xmark':value<.5?'fa-solid fa-volume-low':'fa-solid fa-volume-high';
 };
 const savedVolume=Number(read('zadmuslim_radio_volume','.8'));updateVolume(Number.isFinite(savedVolume)?savedVolume:.8);
 if(vol)vol.oninput=()=>updateVolume(Number(vol.value));
 if($('btn-radio-mute'))$('btn-radio-mute').onclick=()=>updateVolume(audio.volume?0:previousVolume);

 const closePanel=()=>{if(panel.classList.contains('open')){panel.classList.remove('open');fab.setAttribute('aria-expanded','false');}};
 let lastScrollY=window.pageYOffset||document.documentElement.scrollTop||0;
 const open=()=>{
  const isOpening=!panel.classList.contains('open');
  panel.classList.toggle('open');
  fab.setAttribute('aria-expanded',String(panel.classList.contains('open')));
  if(isOpening){lastScrollY=window.pageYOffset||document.documentElement.scrollTop||0;}
 };
 fab.onclick=event=>{event.stopPropagation();open();};
 if($('btn-toggle-radio-nav'))$('btn-toggle-radio-nav').onclick=event=>{event.stopPropagation();open();};
 const navRadio=$('btn-toggle-radio-nav');
 if(navRadio){
  const syncRadioButton=()=>navRadio.setAttribute('aria-expanded',String(panel.classList.contains('open')));
  syncRadioButton();
  new MutationObserver(syncRadioButton).observe(panel,{attributes:true,attributeFilter:['class']});
 }
 $('btn-close-radio').onclick=()=>{closePanel();(navRadio && navRadio.getClientRects().length ? navRadio : fab).focus({preventScroll:true});};
 panel.addEventListener('click',event=>event.stopPropagation());
 document.addEventListener('click',()=>{closePanel();});
 panel.addEventListener('keydown',event=>{if(event.key==='Escape')$('btn-close-radio').click();});
 const onPageScroll=()=>{
  if(!panel.classList.contains('open')){lastScrollY=window.pageYOffset||document.documentElement.scrollTop||0;return;}
  const currentY=window.pageYOffset||document.documentElement.scrollTop||0;
  if(Math.abs(currentY-lastScrollY)>8){closePanel();lastScrollY=currentY;}
 };
 window.addEventListener('scroll',onPageScroll,{passive:true});
 document.addEventListener('touchmove',event=>{
  if(panel.classList.contains('open')&&!event.target.closest('#radio-panel')&&!event.target.closest('#radio-fab-btn')){
   closePanel();
  }
 },{passive:true});
 if(window.ZadRadioHost){
  window.ZadRadioHost.closePanel=closePanel;
  window.ZadRadioHost.openPanel=()=>{
   lastScrollY=window.pageYOffset||document.documentElement.scrollTop||0;
   panel.classList.add('open');fab.setAttribute('aria-expanded','true');
  };
 }

 // Shared tabs, including the offline library.
 panel.querySelectorAll('.radio-tab-btn').forEach(button=>{
  button.setAttribute('aria-controls','radio-tab-'+button.dataset.tab);
  button.onclick=()=>{
   panel.querySelectorAll('.radio-tab-btn').forEach(tab=>{const active=tab===button;tab.classList.toggle('active',active);tab.setAttribute('aria-selected',String(active));});
   panel.querySelectorAll('.radio-tab-content').forEach(content=>{const active=content.id==='radio-tab-'+button.dataset.tab;content.classList.toggle('active',active);content.style.display=active?'flex':'none';});
  };
 });
 window.ZadOfflineAudio?.mount({player,audio,stations,setStation,start,native:nativeRadio&&!iosRadio});

 // مؤقت النوم (Sleep Timer)
 const timerSelect=$('radio-sleep-timer-select'), countdown=$('radio-timer-countdown');
 const timerChips=panel.querySelectorAll('.radio-timer-chip');
 const updateTimer=()=>{
  if(!sleepDeadline)return;
  const remaining=sleepDeadline-Date.now();
  if(remaining<=0){
   sleepDeadline=0;clearInterval(sleepInterval);
   if(timerSelect)timerSelect.value='0';
   timerChips.forEach(c=>c.classList.toggle('active',c.dataset.minutes==='0'));
   if(countdown)countdown.style.display='none';
   player.stop();
   return;
  }
  const seconds=Math.ceil(remaining/1000);
  if($('radio-timer-rem-time'))$('radio-timer-rem-time').textContent=String(Math.floor(seconds/60)).padStart(2,'0')+':'+String(seconds%60).padStart(2,'0');
 };

 const setSleepMinutes=minutes=>{
  clearInterval(sleepInterval);
  sleepDeadline=minutes>0?Date.now()+minutes*60000:0;
  player.setSleepTimer?.(sleepDeadline);
  if(timerSelect)timerSelect.value=String(minutes);
  timerChips.forEach(c=>c.classList.toggle('active',Number(c.dataset.minutes)===minutes));
  if(countdown)countdown.style.display=sleepDeadline?'flex':'none';
  if(sleepDeadline){updateTimer();sleepInterval=setInterval(updateTimer,1000);}
 };

 timerChips.forEach(chip=>{
  chip.onclick=()=>setSleepMinutes(Number(chip.dataset.minutes||0));
 });

 if(timerSelect){
  timerSelect.onchange=()=>{
   setSleepMinutes(Number(timerSelect.value||0));
  };
 }
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)updateTimer();});
}

/* ==========================================================================
   11. العداد الإيماني التفاعلي الشامل (Global Community Counter)
   ========================================================================== */
function initGlobalCommunityCounter() {
    const statCards = document.querySelectorAll(".stat-card");
    statCards.forEach(card => {
        card.addEventListener("click", () => {
            if ("vibrate" in navigator) navigator.vibrate(20);
            if (typeof playTasbeehClickTone === "function") playTasbeehClickTone();
        });
    });
}

/* ==========================================================================
   12. حديقة الحسنات وشجرة الذكر التفاعلية (Spiritual Garden & Tree)
   ========================================================================== */
const GARDEN_STAGES = [
    {
        id: 1,
        title: "المرحلة الأولى: بذرة الإيمان 🌱",
        desc: "غرس طيب مبارك، ابدأ بالتسبيح والقرآن لتنمو شجرتك",
        minPoints: 0,
        nextTarget: 25,
        emoji: "🌱",
        nextTitle: "غرس مبارك 🌿"
    },
    {
        id: 2,
        title: "المرحلة الثانية: غرس مبارك 🌿",
        desc: "أورقت شجرتك الإيمانية بفضل أذكارك وتلاوتك",
        minPoints: 25,
        nextTarget: 75,
        emoji: "🌿",
        nextTitle: "شجرة الاستغفار 🌳"
    },
    {
        id: 3,
        title: "المرحلة الثالثة: شجرة الاستغفار 🌳",
        desc: "شجرة باسقة مباركة تظلل صاحبها بالأجر والثواب",
        minPoints: 75,
        nextTarget: 150,
        emoji: "🌳",
        nextTitle: "أصلها ثابت وفرعها في السماء 🌳✨"
    },
    {
        id: 4,
        title: "المرحلة الرابعة: أصلها ثابت وفرعها في السماء 🌳✨",
        desc: "تؤتي أُكُلها كل حين بإذن ربها، تقبل الله طاعاتك",
        minPoints: 150,
        nextTarget: 300,
        emoji: "🌳✨",
        nextTitle: "روضة الرضوان والجنة 🌺🌸"
    },
    {
        id: 5,
        title: "المرحلة الخامسة: روضة الرضوان والجنة 🌺🌸",
        desc: "ما شاء الله! حديقة إيمانية متكاملة عامرة بالبركة والحسنات",
        minPoints: 300,
        nextTarget: 300,
        emoji: "🌺🌸",
        nextTitle: "أعلى المراتب 🌟"
    }
];

function gardenDay(offset=0) {
    const d = new Date();
    d.setDate(d.getDate()+offset);
    return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
}
function getGardenStorageKey() {
    return 'spiritual_garden_'+gardenDay();
}

function getGardenData() {
    const today = gardenDay();
    const key = getGardenStorageKey();
    const raw = localStorage.getItem(key);
    let data = null;
    if (raw) {
        try {
            data = JSON.parse(raw);
        } catch(e) {}
    }
    if (!data) {
        data = {
            points: 0,
            tasbeeh: 0,
            quran: 0,
            azkar: 0,
            quiz: 0,
            streak: 1
        };
    }

    // حساب الـ Streak وتتابع الأيام الإيمانية بدقة
    const lastActiveDate = localStorage.getItem("spiritual_garden_last_date");
    let streak = parseInt(localStorage.getItem("spiritual_garden_streak") || "1", 10);
    if (!lastActiveDate) {
        streak = 1;
    } else if (lastActiveDate !== today) {
        const yesterday = gardenDay(-1);
        if (lastActiveDate !== yesterday) {
            // انقطاع أيام سابقة، إعادة البدء بـ 1
            streak = 1;
        }
    }
    data.streak = streak || 1;
    return data;
}

function saveGardenData(data) {
    const today = gardenDay();
    const key = getGardenStorageKey();
    localStorage.setItem(key, JSON.stringify(data));
    localStorage.setItem("spiritual_garden_last_date", today);
    localStorage.setItem("spiritual_garden_streak", String(data.streak || 1));
}

window.addSpiritualGardenDeed = function(type, points = 1, count = 1) {
    const data = getGardenData();
    if (localStorage.getItem('spiritual_garden_last_date')===gardenDay(-1) && !data.points && points>0) data.streak++;
    const prevPoints = data.points;
    data.points += points;

    if (type === "tasbeeh") data.tasbeeh = (data.tasbeeh || 0) + count;
    else if (type === "quran") data.quran = (data.quran || 0) + count;
    else if (type === "azkar") data.azkar = (data.azkar || 0) + count;
    else if (type === "quiz") data.quiz = (data.quiz || 0) + count;

    saveGardenData(data);
    updateGardenUI(data);

    // إرسال إشعار تفاعلي فوري لجميع الأجزاء والصفحات المفتوحة
    try {
        window.dispatchEvent(new CustomEvent("spiritual-garden-updated", { detail: data }));
    } catch(e) {}

    // التحقق من الترقية لمرحلة جديدة
    const prevStage = GARDEN_STAGES.slice().reverse().find(s => prevPoints >= s.minPoints) || GARDEN_STAGES[0];
    const newStage = GARDEN_STAGES.slice().reverse().find(s => data.points >= s.minPoints) || GARDEN_STAGES[0];

    if (newStage.id > prevStage.id) {
        if (typeof playCompletionChime === "function") playCompletionChime();
        if (typeof showToast === "function") {
            showToast(`مبارك! ارتقت شجرة حسناتك إلى «${newStage.title}» 🌳🎉`);
        }
        // A local system notification; tapping it opens this device's garden.
        void triggerNativeNotification(
            '🌱 شجرتك ارتقت!',
            'وصلت إلى «' + newStage.title + '». اضغط وشوف شجرتك وحديقة الحسنات.',
            'services.html#spiritual-garden'
        );
        const emojiEl = document.getElementById("tree-stage-emoji");
        if (emojiEl) {
            emojiEl.style.transform = "scale(1.4) rotate(10deg)";
            setTimeout(() => { emojiEl.style.transform = ""; }, 600);
        }
    }
};

function updateGardenUI(data = null) {
    if (!data) data = getGardenData();

    const pointsEl = document.getElementById("garden-points-count");
    const streakEl = document.getElementById("garden-streak-count");
    const emojiEl = document.getElementById("tree-stage-emoji");
    const titleEl = document.getElementById("tree-stage-title");
    const descEl = document.getElementById("tree-stage-desc");
    const nextLabelEl = document.getElementById("garden-next-level-label");
    const ratioEl = document.getElementById("garden-progress-ratio");
    const barEl = document.getElementById("garden-progress-bar");

    const tasbeehEl = document.getElementById("garden-tasbeeh-deeds");
    const quranEl = document.getElementById("garden-quran-deeds");
    const azkarEl = document.getElementById("garden-azkar-deeds");
    const quizEl = document.getElementById("garden-quiz-deeds");

    if (pointsEl) pointsEl.textContent = data.points;
    if (streakEl) streakEl.textContent = data.streak || 1;
    if (tasbeehEl) tasbeehEl.textContent = data.tasbeeh || 0;
    if (quranEl) quranEl.textContent = data.quran || 0;
    if (azkarEl) azkarEl.textContent = data.azkar || 0;
    if (quizEl) quizEl.textContent = data.quiz || 0;

    const currentStage = GARDEN_STAGES.slice().reverse().find(s => data.points >= s.minPoints) || GARDEN_STAGES[0];

    if (emojiEl) emojiEl.textContent = currentStage.emoji;
    if (titleEl) titleEl.textContent = currentStage.title;
    if (descEl) descEl.textContent = currentStage.desc;

    if (currentStage.id === 5) {
        if (nextLabelEl) nextLabelEl.textContent = "حديقتك في أعلى درجات البركة والازدهار ✨";
        if (ratioEl) ratioEl.textContent = `${data.points} حسنة`;
        if (barEl) barEl.style.width = "100%";
    } else {
        const nextStage = GARDEN_STAGES.find(s => s.id === currentStage.id + 1);
        if (nextStage) {
            const range = nextStage.minPoints - currentStage.minPoints;
            const progress = data.points - currentStage.minPoints;
            const pct = Math.min(100, Math.max(0, Math.round((progress / range) * 100)));
            if (nextLabelEl) nextLabelEl.textContent = `الهدف للترقية إلى «${nextStage.title}»:`;
            if (ratioEl) ratioEl.textContent = `${data.points} / ${nextStage.minPoints}`;
            if (barEl) barEl.style.width = `${pct}%`;
        }
    }
}

function initSpiritualGarden() {
    updateGardenUI();

    // التفاعل المباشر عند النقر على شجرة الذكر التفاعلية
    const treeDisplay = document.getElementById("tree-display-wrapper");
    if (treeDisplay && !treeDisplay.dataset.interactiveBound) {
        treeDisplay.dataset.interactiveBound = "true";
        treeDisplay.style.cursor = "pointer";
        treeDisplay.title = "انقر هنا لتزكية شجرة طاعاتك وتذكير نفسك بالذكر 🌿";
        treeDisplay.addEventListener("click", () => {
            const emojiEl = document.getElementById("tree-stage-emoji");
            if (emojiEl) {
                emojiEl.style.transform = "scale(1.22) rotate(6deg)";
                setTimeout(() => { emojiEl.style.transform = ""; }, 350);
            }
            if ("vibrate" in navigator) {
                try { navigator.vibrate(25); } catch(_) {}
            }
            const quotes = [
                "قال رسول الله ﷺ: «سُبْحَانَ اللهِ، وَالحَمْدُ لِلَّهِ، وَلَا إِلَهَ إِلَّا اللهُ، وَاللهُ أَكْبَرُ - غِراسُ الجَنَّةِ» 🌿",
                "«كَلِمَتَانِ حَبِيبَتَانِ إِلَى الرَّحْمَنِ، خَفِيفَتَانِ عَلَى اللِّسَانِ، ثَقِيلَتَانِ فِي المِيزَانِ: سُبْحَانَ اللَّهِ وَبِحَمْدِهِ، سُبْحَانَ اللَّهِ العَظِيمِ» ✨",
                "«مَنْ قَرَأَ حَرْفًا مِنْ كِتَابِ اللَّهِ فَلَهُ بِهِ حَسَنَةٌ، وَالحَسَنَةُ بِعَشْرِ أَمْثَالِهَا» 📖",
                "«أَحَبُّ الأَعْمَالِ إِلَى اللَّهِ تَعَالَى أَدْوَمُهَا وَإِنْ قَلَّ» 🌺"
            ];
            const quote = quotes[Math.floor(Math.random() * quotes.length)];
            if (typeof showToast === "function") {
                showToast(quote);
            }
        });
    }

    // التزامن التلقائي عبر التبويبات والأحداث
    window.addEventListener("storage", (e) => {
        if (e.key && e.key.startsWith("spiritual_garden")) {
            updateGardenUI();
        }
    });
    window.addEventListener("spiritual-garden-updated", () => {
        updateGardenUI();
    });

    const shareBtn = document.getElementById("btn-share-garden-status");
    if (shareBtn && !shareBtn.dataset.bound) {
        shareBtn.dataset.bound = "true";
        shareBtn.addEventListener("click", () => {
            const data = getGardenData();
            const currentStage = GARDEN_STAGES.slice().reverse().find(s => data.points >= s.minPoints) || GARDEN_STAGES[0];
            
            const msg = `🌳 *شجرة الذكر وحديقة الحسنات في تطبيق زاد المسلم*\n\n🌱 وصلت اليوم إلى: *${currentStage.title}*\n✨ رصيد بركتي: *${data.points} حسنة/نقطة*\n📿 تسبيحات: ${data.tasbeeh || 0} • 📖 صفحات قرآن: ${data.quran || 0}\n\n🌸 صدقة جارية لوجه الله تعالى\n📲 ازرع شجرتك في الجنة الآن: ${window.ZAD_APP_SHARE_URL}`;
            
            const url = `https://api.whatsapp.com/send?text=${encodeURIComponent(msg)}`;
            window.open(url, "_blank");
        });
    }
}

/* ==========================================================================
   13. التذكير السياقي الذكي بحسب الوقت واليوم (Smart Timely Reminders)
   يتغير تلقائياً بحسب وقت اليوم:
   - سورة الكهف يوم الجمعة المباركة
   - صيام الإثنين والخميس
   - قيام الليل والأسحار والوتر
   - أذكار الصباح وحصن المسلم
   - صلاة الضحى صدقة المفاصل
   - وقت الظهيرة وتلاوة القرآن الكريم
   - أذكار المساء وحفظ الرحمن
   - ما بين المغرب والعشاء وروضة الطاعات
   - سكينة الليل وسورة الملك وركعة الوتر
   ========================================================================== */
function getHomePrayerTimings() {
    if (window.readHomePrayerTimings) return window.readHomePrayerTimings();
    let timings = window.prayerTimings || (typeof window.getPrayerTimings === 'function' ? window.getPrayerTimings() : null);
    if (!timings) { try { timings = JSON.parse(localStorage.getItem('last_active_prayer_timings') || 'null'); } catch (_) {} }
    return timings && ['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'].every(key => /^(?:[01]\d|2[0-3]):[0-5]\d(?:\s|$)/.test(timings[key] || '')) ? timings : null;
}

function getHomeReminderSlot(now, timings) {
    if (!timings) return 'noon_quran';
    const minute = key => { const m = /^(\d{2}):(\d{2})/.exec(timings[key] || ''); return m ? Number(m[1]) * 60 + Number(m[2]) : NaN; };
    const t = now.getHours() * 60 + now.getMinutes();
    const fajr = minute('Fajr'), sunrise = minute('Sunrise'), dhuhr = minute('Dhuhr'), asr = minute('Asr'), maghrib = minute('Maghrib'), isha = minute('Isha');
    const nightLength = (fajr - maghrib + 1440) % 1440, sinceSunset = (t - maghrib + 1440) % 1440;
    if (sinceSunset >= nightLength * 2 / 3 && sinceSunset < nightLength) return 'night_qiyam_sahoor';
    const morningEnd = Number.isFinite(sunrise) ? Math.min(sunrise + 60, dhuhr) : Math.min(fajr + 180, dhuhr);
    if (t >= fajr && t < morningEnd) return 'morning_azkar';
    if (Number.isFinite(sunrise) && t >= morningEnd && t < dhuhr - 15) return 'duha_prayer';
    const day = now.getDay();
    const fridayEveningStart = asr + 30;
    if ((day === 4 && t >= maghrib && t < isha) ||
        (day === 5 && ((t >= dhuhr - 15 && t < asr) || (t >= fridayEveningStart && t < maghrib)))) return 'friday_kahf';
    if (t >= asr && t < maghrib) return 'evening_azkar';
    if ((day === 1 || day === 4) && t >= dhuhr - 15 && t < asr) return 'fasting';
    if ((day === 0 || day === 3) && t >= maghrib) return 'eve_fasting';
    if (t >= maghrib && t < isha) return 'maghrib_isha_awabin';
    if (t >= isha || t < fajr) return 'night_mulk';
    return 'noon_quran';
}

function initSmartTimelyReminders() {
    const now = new Date();
    const dayOfWeek = now.getDay(); // 0 = Sunday, 1 = Monday, 4 = Thursday, 5 = Friday

    const banner = document.getElementById("smart-reminder-banner");
    if (!banner) return;

    // Refresh even when the current reminder has already been dismissed.
    if (!window._smartReminderTimerInitialized) {
        window._smartReminderTimerInitialized = true;
        setInterval(initSmartTimelyReminders, 60000);
        document.addEventListener('visibilitychange', () => { if (!document.hidden) initSmartTimelyReminders(); });
        document.addEventListener('zad:prayer-updated', () => setTimeout(initSmartTimelyReminders, 0));
    }
    if (banner.dataset.reminderDisabled === 'true') return;

    const slot = getHomeReminderSlot(now, getHomePrayerTimings());
    let reminderConfig = null;

    if (slot === 'friday_kahf') {
        reminderConfig = {
            id: "friday_kahf",
            icon: "fa-solid fa-star-and-crescent",
            title: "تذكير الجمعة • سورة الكهف والصلاة على النبي ﷺ",
            desc: "خير يوم طلعت عليه الشمس؛ لا تنسَ قراءة سورة الكهف، والإكثار من الصلاة والسلام على النبي ﷺ، والدعاء في ساعة الاستجابة.",
            actionText: "قراءة سورة الكهف 📖",
            actionCallback: () => { (window.zadNavigate || location.assign.bind(location))("services.html#quran-khatma?tab=mushaf&page=293"); }
        };
    }
    else if (slot === 'fasting') {
        const dayName = dayOfWeek === 1 ? "الإثنين" : "الخميس";
        reminderConfig = {
            id: `fasting_${dayName}`,
            icon: "fa-solid fa-hand-holding-heart",
            title: `سنة صيام ${dayName} • ترفع فيه الأعمال 🌿`,
            desc: "قال ﷺ: 'تُعرض الأعمال يوم الاثنين والخميس، فأحب أن يُعرض عملي وأنا صائم'. هنيئاً للصائمين وبشرى بباب الريان.",
            actionText: "مواقيت الصلاة والصيام 🤲",
            actionCallback: () => { (window.zadNavigate || location.assign.bind(location))("services.html#prayer-times"); }
        };
    }
    else if (slot === 'eve_fasting') {
        const targetDay = dayOfWeek === 0 ? "الإثنين" : "الخميس";
        reminderConfig = {
            id: `eve_fasting_${targetDay}`,
            icon: "fa-solid fa-moon text-gold",
            title: `غداً سنة صيام ${targetDay} المبارك 🌙`,
            desc: "بيّت النية لصيام الغد؛ تُعرض الأعمال على الله تعالى ويُباعد الله وجه الصائم عن النار سبعين خريفاً.",
            actionText: "أذكار وطاعات الصيام 🤲",
            actionCallback: () => { (window.zadNavigate || location.assign.bind(location))("services.html#azkar"); }
        };
    }
    else if (slot === 'night_qiyam_sahoor') {
        reminderConfig = {
            id: "night_qiyam_sahoor",
            icon: "fa-solid fa-mosque",
            title: "قيام الليل والأسحار • شرف المؤمن 🌌",
            desc: "ينزل ربنا تبارك وتعالى إلى السماء الدنيا: 'هل من داعٍ فأستجيب له؟'... صلِّ ركعتين خاشعتين واختم ليلتك بالوتر واستغفر بالأسحار.",
            actionText: "تصفح الأدعية 🤲",
            actionCallback: () => { (window.zadNavigate || location.assign.bind(location))("services.html#categorized-duas"); }
        };
    }
    else if (slot === 'morning_azkar') {
        reminderConfig = {
            id: "morning_azkar",
            icon: "fa-solid fa-sun",
            title: "ألا بذكر الله تطمئن القلوب • أذكار الصباح 🌅",
            desc: "ابدأ يومك بحفظ الله ورعايته؛ أذكار الصباح حصن منيع وانشراح للصدر وبركة في الرزق ليومك كله.",
            actionText: "أذكار الصباح 🛡️",
            actionCallback: () => { (window.zadNavigate || location.assign.bind(location))("services.html#azkar?tab=morning"); }
        };
    }
    else if (slot === 'duha_prayer') {
        reminderConfig = {
            id: "duha_prayer",
            icon: "fa-solid fa-cloud-sun",
            title: "صلاة الضحى • صدقة عن كل مفصل ☀️",
            desc: "يصبح على كل سلامى من أحدكم صدقة، وتجزئ عن ذلك ركعتان يركعهما من الضحى صلاة الأوابين لجلب البركة والسكينة.",
            actionText: "دليل الصلاة والسنن 🕌",
            actionCallback: () => { (window.zadNavigate || location.assign.bind(location))("services.html#prayer-guide-section"); }
        };
    }
    else if (slot === 'noon_quran') {
        reminderConfig = {
            id: "noon_quran",
            icon: "fa-solid fa-book-quran",
            title: "وقتٌ مع القرآن",
            desc: "اقرأ صفحة من القرآن وصلِّ على النبي ﷺ.",
            actionText: "ورد القرآن اليومي 📖",
            actionCallback: () => { (window.zadNavigate || location.assign.bind(location))("services.html#quran-khatma?tab=mushaf"); }
        };
    }
    else if (slot === 'evening_azkar') {
        reminderConfig = {
            id: "evening_azkar",
            icon: "fa-solid fa-cloud-sun",
            title: "حصّن نفسك وأهلك • أذكار المساء 🌇",
            desc: "أمسينا وأمسى الملك لله؛ حان وقت أذكار المساء لطمأنينة القلب والوقاية من كل سوء والتحصين الشامل حتى تصبح.",
            actionText: "أذكار المساء 🛡️",
            actionCallback: () => { (window.zadNavigate || location.assign.bind(location))("services.html#azkar?tab=evening"); }
        };
    }
    else if (slot === 'maghrib_isha_awabin') {
        reminderConfig = {
            id: "maghrib_isha_awabin",
            icon: "fa-solid fa-hands-praying",
            title: "ما بين المغرب والعشاء • روضة الطاعات 🕌",
            desc: "وقت مبارك لشهود السنن الرواتب، وتدبر آيات الذكر الحكيم، ومداومة الاستغفار والتسبيح قبل صلاة العشاء.",
            actionText: "السبحة والأذكار 📿",
            actionCallback: () => { (window.zadNavigate || location.assign.bind(location))("services.html#smart-dhikr-panel"); }
        };
    }
    else {
        reminderConfig = {
            id: "night_mulk",
            icon: "fa-solid fa-moon",
            title: "سكينة الليل ونور القبر 🌙",
            desc: "سورة الملك تنجي من عذاب القبر وتشفع لصاحبها، واختم ليلتك بركعة الوتر قبل النوم لتنام على طاعة.",
            actionText: "قراءة سورة الملك 📖",
            actionCallback: () => { (window.zadNavigate || location.assign.bind(location))("services.html#quran-khatma?tab=mushaf&page=562"); }
        };
    }

    if (reminderConfig) {
        const dismissKey = `reminder_dismissed_${reminderConfig.id}_${[now.getFullYear(), now.getMonth() + 1, now.getDate()].join("-")}`;

        let dismissed = false;
        try { dismissed = sessionStorage.getItem(dismissKey) === "1"; } catch (_) {}
        if (dismissed) {
            banner.style.display = "none";
            return;
        }

        banner.style.display = "flex";
        const iconEl = banner.querySelector(".smart-reminder-icon i");
        if (iconEl) iconEl.className = `${reminderConfig.icon} text-gold`;
        const titleEl = banner.querySelector(".smart-reminder-title");
        if (titleEl) titleEl.textContent = reminderConfig.title;
        const descEl = banner.querySelector(".smart-reminder-desc");
        if (descEl) descEl.textContent = reminderConfig.desc;

        const actBtn = banner.querySelector(".btn-reminder-act");
        if (actBtn) {
            const actSpan = actBtn.querySelector("span");
            if (actSpan) actSpan.textContent = reminderConfig.actionText;
            actBtn.onclick = () => reminderConfig.actionCallback();
        }

        const dismissBtn = banner.querySelector(".btn-dismiss-reminder");
        if (dismissBtn) {
            dismissBtn.onclick = () => {
                banner.style.display = "none";
                try { sessionStorage.setItem(dismissKey, "1"); } catch (_) {}
            };
        }
    }


}

/* ==========================================================================
   21. مكتبة المرئيات والبودكاست الإسلامي (Islamic Media & Podcasts Hub)
   ========================================================================== */

// --- مساعدات المفضلة واستئناف المشاهدة المتاحة عاماً ---
const STORAGE_KEY_MEDIA_BOOKMARKS = "zad_media_bookmarks";
const STORAGE_KEY_MEDIA_PROGRESS = "zad_media_progress";

function getMediaBookmarks() {
    try {
        const raw = localStorage.getItem(STORAGE_KEY_MEDIA_BOOKMARKS);
        return raw ? JSON.parse(raw) : [];
    } catch(e) {
        return [];
    }
}

function isMediaBookmarked(id) {
    return getMediaBookmarks().includes(id);
}

function toggleMediaBookmark(id) {
    try {
        let bookmarks = getMediaBookmarks();
        const idx = bookmarks.indexOf(id);
        let isSaved = false;
        if (idx >= 0) {
            bookmarks.splice(idx, 1);
            isSaved = false;
        } else {
            bookmarks.push(id);
            isSaved = true;
        }
        localStorage.setItem(STORAGE_KEY_MEDIA_BOOKMARKS, JSON.stringify(bookmarks));

        // تحديث أيقونات الحفظ في جميع البطاقات الحالية
        document.querySelectorAll(`.media-card-bookmark-btn[data-id="${id}"]`).forEach(btn => {
            btn.classList.toggle("saved", isSaved);
            const icon = btn.querySelector("i");
            if (icon) {
                icon.className = `fa-${isSaved ? 'solid' : 'regular'} fa-bookmark`;
            }
            btn.title = isSaved ? "محفوظ في قائمتك ⭐" : "حفظ لمشاهدته لاحقاً 🔖";
        });

        // تحديث زر الحفظ في المودال إذا كان المقطع المفتوح حالياً هو نفسه
        const modalBookmarkBtn = document.getElementById("btn-modal-bookmark");
        if (modalBookmarkBtn && modalBookmarkBtn.dataset.id === id) {
            modalBookmarkBtn.classList.toggle("saved", isSaved);
            const icon = modalBookmarkBtn.querySelector("i");
            const text = modalBookmarkBtn.querySelector("span");
            if (icon) icon.className = `fa-${isSaved ? 'solid' : 'regular'} fa-bookmark`;
            if (text) text.textContent = isSaved ? "في محفوظاتك ⭐" : "حفظ المقطع 🔖";
        }

        // تحديث كارت موعظة اليوم في الشاشة الرئيسية
        const dailyBookmarkBtn = document.getElementById("btn-bookmark-daily-clip");
        if (dailyBookmarkBtn && dailyBookmarkBtn.dataset.id === id) {
            dailyBookmarkBtn.classList.toggle("saved", isSaved);
            const icon = dailyBookmarkBtn.querySelector("i");
            if (icon) icon.className = `fa-${isSaved ? 'solid' : 'regular'} fa-bookmark`;
        }

        // تحديث عداد تبويب محفوظاتي
        const savedCountBadge = document.getElementById("count-cat-saved");
        if (savedCountBadge) savedCountBadge.textContent = bookmarks.length;

        // إذا كان المستخدم حالياً داخل تبويب محفوظاتي، نُحدّث القائمة
        if (typeof window.refreshIslamicMediaGrid === "function") {
            window.refreshIslamicMediaGrid();
        }

        if (typeof showToast === "function") {
            showToast(isSaved ? "تمت إضافة المقطع إلى محفوظاتك ⭐🔖" : "تمت إزالة المقطع من المحفوظات");
        }
        return isSaved;
    } catch(e) {
        console.error("Error toggling bookmark:", e);
        return false;
    }
}
window.getMediaBookmarks = getMediaBookmarks;
window.isMediaBookmarked = isMediaBookmarked;
window.toggleMediaBookmark = toggleMediaBookmark;

function getMediaProgress(id) {
    try {
        const raw = localStorage.getItem(STORAGE_KEY_MEDIA_PROGRESS);
        const map = raw ? JSON.parse(raw) : {};
        return map[id] || null;
    } catch(e) {
        return null;
    }
}

function saveMediaProgress(id, seconds, durationStr) {
    try {
        if (!id || typeof seconds !== "number" || seconds < 10) return;
        const raw = localStorage.getItem(STORAGE_KEY_MEDIA_PROGRESS);
        const map = raw ? JSON.parse(raw) : {};
        const totalSec = parseMediaDurationToSeconds(durationStr);
        const percent = totalSec > 0 ? Math.min(100, Math.round((seconds / totalSec) * 100)) : 0;

        map[id] = {
            seconds: Math.floor(seconds),
            duration: durationStr || "",
            updatedAt: Date.now(),
            percent: percent
        };
        localStorage.setItem(STORAGE_KEY_MEDIA_PROGRESS, JSON.stringify(map));

        // تحديث شريط التقدم على البطاقة إن كانت معروضة
        const card = document.querySelector(`.media-card[data-id="${id}"]`);
        if (card) {
            let fill = card.querySelector(".media-card-progress-fill");
            if (!fill) {
                const thumb = card.querySelector(".media-thumbnail-container");
                if (thumb) {
                    const bar = document.createElement("div");
                    bar.className = "media-card-progress-bar";
                    bar.innerHTML = `<div class="media-card-progress-fill" style="width: ${percent}%"></div>`;
                    thumb.appendChild(bar);
                }
            } else {
                fill.style.width = `${percent}%`;
            }
        }
    } catch(e) {
        console.error("Error saving media progress:", e);
    }
}

function clearMediaProgress(id) {
    try {
        const raw = localStorage.getItem(STORAGE_KEY_MEDIA_PROGRESS);
        const map = raw ? JSON.parse(raw) : {};
        delete map[id];
        localStorage.setItem(STORAGE_KEY_MEDIA_PROGRESS, JSON.stringify(map));
        const card = document.querySelector(`.media-card[data-id="${id}"] .media-card-progress-bar`);
        if (card) card.remove();
    } catch(e) {}
}

function formatMediaSeconds(totalSec) {
    const sec = Math.floor(Math.max(0, totalSec || 0));
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = sec % 60;
    if (h > 0) {
        return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
    }
    return `${m}:${String(s).padStart(2, '0')}`;
}

function parseMediaDurationToSeconds(durationStr) {
    if (!durationStr || typeof durationStr !== "string") return 0;
    const parts = durationStr.trim().split(":").map(Number);
    if (parts.length === 3) {
        return (parts[0] || 0) * 3600 + (parts[1] || 0) * 60 + (parts[2] || 0);
    } else if (parts.length === 2) {
        return (parts[0] || 0) * 60 + (parts[1] || 0);
    }
    return 0;
}

// دالة جلب قائمة المرئيات المحدثة مع دمج الإضافات والتعديلات السحابية واستبعاد المحذوفات
function getActiveIslamicMediaList() {
    let list = (typeof ISLAMIC_MEDIA_DATA !== "undefined" && Array.isArray(ISLAMIC_MEDIA_DATA))
        ? ISLAMIC_MEDIA_DATA.map(item => ({ ...item }))
        : [];

    let deletedIds = new Set();
    let customMedia = {};

    try {
        const storedDeleted = JSON.parse(localStorage.getItem("zad_deleted_media_ids") || "[]");
        if (Array.isArray(storedDeleted)) {
            storedDeleted.forEach(id => deletedIds.add(id));
        }
        const storedCustom = JSON.parse(localStorage.getItem("zad_custom_media") || "{}");
        if (storedCustom && typeof storedCustom === "object") {
            customMedia = storedCustom;
        }
    } catch(e) {}

    // استبعاد المقاطع المحذوفة
    list = list.filter(item => !deletedIds.has(item.id));

    // دمج المقاطع المعدلة أو الجديدة المرفوعة
    const customItems = Object.values(customMedia);
    customItems.forEach(customItem => {
        if (!customItem || !customItem.id || deletedIds.has(customItem.id)) return;
        const idx = list.findIndex(m => m.id === customItem.id);
        if (idx !== -1) {
            list[idx] = { ...list[idx], ...customItem };
        } else {
            list.unshift(customItem);
        }
    });

    return list;
}
window.getActiveIslamicMediaList = getActiveIslamicMediaList;

function initIslamicMediaHub() {
    const grid = document.getElementById("islamic-media-grid");
    const filterTabs = document.querySelectorAll("#media-filter-tabs .media-filter-btn");
    const searchInput = document.getElementById("media-search-input");
    const searchClear = document.getElementById("media-search-clear");
    const emptyState = document.getElementById("media-empty-state");
    const resetFilterBtn = document.getElementById("btn-reset-media-filter");
    const loadMoreWrapper = document.getElementById("media-load-more-wrapper");
    const loadMoreBtn = document.getElementById("btn-load-more-media");
    const loadMoreRemainingBadge = document.getElementById("load-more-remaining-badge");
    const visibleCountEl = document.getElementById("media-visible-count");
    const totalCountEl = document.getElementById("media-total-count");

    const modal = document.getElementById("media-player-modal");
    const modalCard = modal ? modal.querySelector(".modal-card-media-player") : null;
    const closeBtn = document.getElementById("btn-close-media-modal");
    const iframe = document.getElementById("media-player-iframe");
    const modalBadge = document.getElementById("media-player-badge");
    const modalDuration = document.getElementById("media-player-duration");
    const modalTitle = document.getElementById("media-player-title");
    const modalSpeaker = document.getElementById("media-player-speaker");
    const modalDesc = document.getElementById("media-player-desc");
    const btnShareWhatsapp = document.getElementById("btn-share-media-whatsapp");
    const btnCopyLink = document.getElementById("btn-copy-media-link");

    // عناصر التبديل الصوتي وزر المفضلة في المشغل
    const btnModeVideo = document.getElementById("btn-mode-video");
    const btnModeAudio = document.getElementById("btn-mode-audio");
    const btnModalBookmark = document.getElementById("btn-modal-bookmark");
    const btnModalYoutube = document.getElementById("btn-modal-youtube");
    const audioWrapper = document.getElementById("media-audio-wrapper");
    const audioAvatar = document.getElementById("media-audio-avatar");
    const audioWaveBars = audioWrapper ? audioWrapper.querySelector(".media-audio-wave-bars") : null;
    const btnAudioPlayPause = document.getElementById("btn-audio-play-pause");
    const audioSeekSlider = document.getElementById("audio-seek-slider");
    const audioTimeCurrent = document.getElementById("audio-time-current");
    const audioTimeDuration = document.getElementById("audio-time-duration");
    const speedBtns = document.querySelectorAll(".btn-audio-speed");
    const seekBtns = document.querySelectorAll(".btn-audio-seek[data-seek]");

    // عناصر بنر استئناف المشاهدة
    const resumeBanner = document.getElementById("media-resume-banner");
    const resumeTimeLabel = document.getElementById("media-resume-time-label");
    const btnResumeContinue = document.getElementById("btn-resume-continue");
    const btnResumeRestart = document.getElementById("btn-resume-restart");

    if (typeof ISLAMIC_MEDIA_DATA === "undefined") return;

    let currentActiveMedia = null;
    let currentPlaybackSeconds = 0;
    let audioDurationSeconds = 0;
    let isSeekingAudio = false;
    let progressTimer = null;
    let currentMode = "video"; // 'video' | 'audio'
    let isAudioPaused = false;

    function parseMediaDuration(text) {
        const parts = String(text || "").trim().split(":").map(n => parseInt(n, 10));
        if (parts.some(Number.isNaN) || !parts.length) return 0;
        return parts.reduce((acc, val) => acc * 60 + val, 0);
    }

    function updateAudioPlayBtn() {
        if (audioWaveBars) audioWaveBars.classList.toggle("paused", isAudioPaused);
        if (!btnAudioPlayPause) return;
        const label = isAudioPaused ? "تشغيل" : "إيقاف";
        const translated = window.ZadI18n?.t(label) || label;
        btnAudioPlayPause.innerHTML = `<i class="fa-solid ${isAudioPaused ? "fa-play" : "fa-pause"}"></i> <span>${translated}</span>`;
        btnAudioPlayPause.setAttribute("aria-label", translated);
    }

    function updateAudioTimeline() {
        const max = Math.max(1, Math.floor(audioDurationSeconds || 0));
        const val = Math.max(0, Math.min(max, Math.floor(currentPlaybackSeconds || 0)));
        if (audioSeekSlider && !isSeekingAudio) {
            audioSeekSlider.max = String(max);
            audioSeekSlider.value = String(val);
        }
        if (audioTimeCurrent) audioTimeCurrent.textContent = formatMediaSeconds(val);
        if (audioTimeDuration) audioTimeDuration.textContent = formatMediaSeconds(audioDurationSeconds || 0);
    }

    const PAGE_SIZE = 9;
    let visibleCount = PAGE_SIZE;
    let currentCategory = "all";
    let searchQuery = "";

    const categoryLabels = {
        reels: { label: "ريلز زاد المسلم", icon: "fa-solid fa-clapperboard" },
        podcast: { label: "بودكاست", icon: "fa-solid fa-podcast" },
        reminder: { label: "موعظة وترقيق", icon: "fa-solid fa-heart-pulse" },
        quran: { label: "تأملات وتدبر", icon: "fa-solid fa-book-quran" },
        seerah: { label: "سيرة وقصص", icon: "fa-solid fa-feather-pointed" },
        shorts: { label: "خاطرة قصيرة", icon: "fa-solid fa-bolt" }
    };

    const isReelItem = item => Boolean(item && (item.category === "reels" || item.isReel === true || item.format === "vertical"));
    const safeExternalUrl = url => {
        try {
            const parsed = new URL(String(url || "").trim());
            return ["https:", "http:"].includes(parsed.protocol) ? parsed.href : "";
        } catch (_) { return ""; }
    };

    function sendYTCommand(command, args) {
        if (!iframe || !iframe.contentWindow) return;
        try {
            iframe.contentWindow.postMessage(JSON.stringify({
                event: "command",
                func: command,
                args: args || []
            }), "*");
        } catch(e) {}
    }

    // تحديث أعداد المقاطع في التبويبات
    function updateCategoryCounts() {
        const mediaList = getActiveIslamicMediaList();
        const bookmarks = getMediaBookmarks();
        const counts = {
            all: mediaList.length,
            saved: bookmarks.length
        };
        mediaList.forEach(item => {
            counts[item.category] = (counts[item.category] || 0) + 1;
        });
        document.querySelectorAll("[id^='count-cat-']").forEach(el => {
            const cat = el.id.replace("count-cat-", "");
            el.textContent = counts[cat] || 0;
        });
    }

    function renderMedia() {
        if (!grid) return;
        const bookmarks = getMediaBookmarks();
        const mediaList = getActiveIslamicMediaList();

        let progress = {};
        if (currentCategory === 'resume') {
            try { progress = JSON.parse(localStorage.getItem(STORAGE_KEY_MEDIA_PROGRESS)) || {}; } catch {}
        }
        const filtered = mediaList.filter(item => {
            let matchesCat = false;
            if (currentCategory === 'resume') {
                matchesCat = progress[item.id]?.seconds >= 10 && progress[item.id]?.percent < 100;
            } else if (currentCategory === "all") {
                matchesCat = true;
            } else if (currentCategory === "saved") {
                matchesCat = bookmarks.includes(item.id);
            } else {
                matchesCat = item.category === currentCategory;
            }

            const q = searchQuery.trim().toLowerCase();
            const matchesSearch = !q || [item.title,item.speaker,item.desc].some(text =>
                [text,window.ZadI18n?.t(text,'en'),window.ZadI18n?.t(text,'ur')]
                    .some(value => typeof value==='string' && value.toLowerCase().includes(q)));
            return matchesCat && matchesSearch;
        });

        if (currentCategory === 'resume') filtered.sort((a,b)=>progress[b.id].updatedAt-progress[a.id].updatedAt);
        if (totalCountEl) totalCountEl.textContent = filtered.length;

        if (filtered.length === 0) {
            grid.innerHTML = "";
            grid.style.display = "none";
            if (emptyState) {
                emptyState.style.display = "block";
                if (currentCategory === "saved") {
                    emptyState.innerHTML = `
                        <i class="fa-solid fa-bookmark text-gold"></i>
                        <h3>قائمة محفوظاتك فارغة حالياً</h3>
                        <p>اضغط على علامة (🔖) على أي مقطع أو بودكاست لحفظه هنا والرجوع إليه في أي وقت دون عناء البحث.</p>
                        <button type="button" class="btn btn-outline" id="btn-explore-saved-empty" style="margin-top: 0.5rem;">
                            <i class="fa-solid fa-layer-group"></i> <span>استكشاف جميع المرئيات</span>
                        </button>
                    `;
                    const exploreBtn = document.getElementById("btn-explore-saved-empty");
                    if (exploreBtn) {
                        exploreBtn.addEventListener("click", () => {
                            filterTabs.forEach(t => t.classList.toggle("active", t.dataset.category === "all"));
                            currentCategory = "all";
                            visibleCount = PAGE_SIZE;
                            renderMedia();
                        });
                    }
                } else if (currentCategory === "reels" && !searchQuery.trim()) {
                    emptyState.innerHTML = `
                        <div class="reels-empty-channels-card">
                            <i class="fa-solid fa-clapperboard text-gold"></i>
                            <h3>تابع ريلز زاد المسلم اليومية</h3>
                            <p>مقاطع قصيرة نافعة وتذكيرات إيمانية تُنشر باستمرار على قنواتنا الرسمية — وتُضاف هنا تلقائياً فور نشرها.</p>
                            <div class="reels-channel-links">
                                <a class="reels-channel-btn is-youtube" href="https://www.youtube.com/@zadmuslimapp/shorts" target="_blank" rel="noopener noreferrer">
                                    <i class="fa-brands fa-youtube" aria-hidden="true"></i> <span>يوتيوب Shorts</span>
                                </a>
                                <a class="reels-channel-btn is-tiktok" href="https://www.tiktok.com/@zadmuslimapp" target="_blank" rel="noopener noreferrer">
                                    <i class="fa-brands fa-tiktok" aria-hidden="true"></i> <span>تيك توك</span>
                                </a>
                                <a class="reels-channel-btn is-whatsapp" href="https://whatsapp.com/channel/0029Vb8gMo935fLw5GgVJx1O" target="_blank" rel="noopener noreferrer">
                                    <i class="fa-brands fa-whatsapp" aria-hidden="true"></i> <span>قناة واتساب</span>
                                </a>
                            </div>
                        </div>
                    `;
                } else {
                    emptyState.innerHTML = `
                        <i class="fa-solid fa-magnifying-glass text-gold"></i>
                        <h3>لم نجد نتائج مطابقة لبحثك</h3>
                        <p>جرّب كلمات بحث أخرى أو تصفح الأقسام من الأزرار العرضية أعلاه.</p>
                        <button type="button" class="btn btn-outline" id="btn-reset-media-filter-inline">إعادة ضبط الفلاتر ↺</button>
                    `;
                    const resetBtn = document.getElementById("btn-reset-media-filter-inline");
                    if (resetBtn) {
                        resetBtn.addEventListener("click", () => {
                            if (resetFilterBtn) resetFilterBtn.click();
                        });
                    }
                }
            }
            if (loadMoreWrapper) loadMoreWrapper.style.display = "none";
            if (visibleCountEl) visibleCountEl.textContent = "0";
            return;
        }

        if (emptyState) emptyState.style.display = "none";
        grid.style.display = "grid";

        const itemsToShow = filtered.slice(0, visibleCount);
        if (visibleCountEl) visibleCountEl.textContent = itemsToShow.length;

        const isOfflineNow = (typeof navigator !== "undefined" && navigator.onLine === false);
        grid.innerHTML = itemsToShow.map(item => {
            const catInfo = categoryLabels[item.category] || { label: "مرئي", icon: "fa-solid fa-video" };
            const thumbUrl = `https://img.youtube.com/vi/${item.youtubeId}/hqdefault.jpg`;
            const isSaved = bookmarks.includes(item.id);
            const progress = getMediaProgress(item.id);
            const isReel = isReelItem(item);

            return `
                <article class="media-card${isReel ? ' is-reel-card' : ''}" data-id="${item.id}">
                    <div class="media-thumbnail-container${isOfflineNow ? ' is-thumb-fallback' : ''}${isReel ? ' is-reel-thumb' : ''}" data-action="play">
                        ${isOfflineNow ? '' : `<img src="${thumbUrl}" alt="${item.title}" class="media-thumbnail-img" loading="lazy" onerror="this.style.display='none';this.parentElement.classList.add('is-thumb-fallback');">`}
                        <span class="media-fallback-emblem" aria-hidden="true"><i class="${catInfo.icon}"></i></span>
                        <button type="button" class="media-card-bookmark-btn ${isSaved ? 'saved' : ''}" data-id="${item.id}" data-action="bookmark" aria-label="حفظ المقطع" title="${isSaved ? 'محفوظ في قائمتك ⭐' : 'حفظ لمشاهدته لاحقاً 🔖'}">
                            <i class="fa-${isSaved ? 'solid' : 'regular'} fa-bookmark"></i>
                        </button>
                        <span class="media-duration-pill"><i class="fa-regular fa-clock"></i> ${item.duration}</span>
                        <span class="media-badge-tag">${item.badge || catInfo.label}</span>
                        <div class="media-play-overlay">
                            <button type="button" class="media-play-btn" aria-label="تشغيل ${item.title}">
                                <i class="fa-solid fa-play"></i>
                            </button>
                        </div>
                        ${progress && progress.percent > 0 ? `
                            <div class="media-card-progress-bar" title="تمت مشاهدة ${formatMediaSeconds(progress.seconds)}">
                                <div class="media-card-progress-fill" style="width: ${progress.percent}%"></div>
                            </div>
                        ` : ''}
                    </div>
                    <div class="media-card-content">
                        <div>
                            <div class="media-header-meta">
                                <span class="media-speaker-tag">
                                    <span class="speaker-avatar-icon"><i class="${catInfo.icon}"></i></span>
                                    <span>${item.speaker}</span>
                                    <i class="fa-solid fa-circle-check text-gold" style="font-size: 0.72rem;" title="موثوق"></i>
                                </span>
                                ${item.views ? `<span class="media-views-pill"><i class="fa-solid fa-fire text-gold"></i> ${item.views}</span>` : ''}
                            </div>
                            <h3 class="media-card-title" data-action="play">${item.title}</h3>
                        </div>
                        <p class="media-card-desc">${item.desc}</p>
                        <div class="media-card-footer">
                            <button type="button" class="btn-watch-media" data-action="play">
                                <i class="fa-solid fa-circle-play"></i> <span>مشاهدة الآن</span>
                            </button>
                            <button type="button" class="btn-share-media-card" data-action="share-card" title="مشاركة المقطع عبر واتساب كصدقة جارية">
                                <i class="fa-brands fa-whatsapp"></i> <span>مشاركة</span>
                            </button>
                        </div>
                    </div>
                </article>
            `;
        }).join("");

        // التحكم في زر عرض المزيد
        if (loadMoreWrapper) {
            if (visibleCount < filtered.length) {
                loadMoreWrapper.style.display = "block";
                const remaining = filtered.length - visibleCount;
                const nextBatch = Math.min(PAGE_SIZE, remaining);
                if (loadMoreRemainingBadge) {
                    loadMoreRemainingBadge.textContent = `+${nextBatch} مقاطع`;
                }
            } else {
                loadMoreWrapper.style.display = "none";
            }
        }

        // ربط الأحداث ببطاقات المرئيات
        grid.querySelectorAll(".media-card").forEach(card => {
            const id = card.dataset.id;
            const item = getActiveIslamicMediaList().find(x => x.id === id);
            if (!item) return;

            card.querySelectorAll('[data-action="play"]').forEach(el => {
                el.addEventListener("click", () => openMediaPlayer(item));
            });

            const bookmarkBtn = card.querySelector('[data-action="bookmark"]');
            if (bookmarkBtn) {
                bookmarkBtn.addEventListener("click", (e) => {
                    e.stopPropagation();
                    toggleMediaBookmark(item.id);
                });
            }

            const shareBtn = card.querySelector('[data-action="share-card"]');
            if (shareBtn) {
                shareBtn.addEventListener("click", (e) => {
                    e.stopPropagation();
                    shareMediaItemWhatsApp(item);
                });
            }
        });
    }

    function setAudioMode(enableAudio) {
        currentMode = enableAudio ? "audio" : "video";
        if (modalCard) {
            modalCard.classList.toggle("audio-mode", enableAudio);
        }
        if (btnModeAudio) btnModeAudio.classList.toggle("active", enableAudio);
        if (btnModeVideo) btnModeVideo.classList.toggle("active", !enableAudio);
        if (audioWrapper) {
            audioWrapper.style.display = enableAudio ? "flex" : "none";
        }
    }

    function getYoutubeEmbedUrl(youtubeId, startSeconds = 0) {
        const isNative = typeof window !== "undefined" && window.Capacitor && typeof window.Capacitor.isNativePlatform === "function" && window.Capacitor.isNativePlatform();
        const start = Math.floor(startSeconds || 0);
        const startParam = start > 0 ? `&start=${start}` : "";

        // في تطبيقات الموبايل (Capacitor WebView)، نطاق localhost و capacitor:// محظور بواسطة يوتيوب (Error 153)
        // لذا نوجه الـ iframe إلى صفحة الترحيل embed.html على الدومين العام لتقديم Referer موثوق ومعتمد ليوتيوب
        if (isNative) {
            return `https://zadmuslim-zeta.vercel.app/embed.html?v=${encodeURIComponent(youtubeId)}${startParam}`;
        }

        // في متصفح الويب (Web / PWA)
        const origin = (window.location && window.location.origin && !window.location.origin.includes("localhost"))
            ? window.location.origin
            : "https://zadmuslim-zeta.vercel.app";
        return `https://www.youtube.com/embed/${encodeURIComponent(youtubeId)}?autoplay=1&playsinline=1&rel=0&enablejsapi=1&origin=${encodeURIComponent(origin)}&widget_referrer=${encodeURIComponent(origin)}${startParam}`;
    }

    function openMediaPlayer(item, startAt = null, initialAudioMode = false) {
        currentActiveMedia = item;
        if (!modal) return;

        const catInfo = categoryLabels[item.category] || { label: "مرئي", icon: "fa-solid fa-video" };

        if (modalBadge) modalBadge.textContent = item.badge || catInfo.label;
        if (modalDuration) modalDuration.innerHTML = `<i class="fa-regular fa-clock"></i> ${item.duration}`;
        if (modalTitle) modalTitle.textContent = item.title;
        if (modalSpeaker) modalSpeaker.textContent = item.speaker;
        if (modalDesc) modalDesc.textContent = item.desc;

        if (audioAvatar) {
            audioAvatar.innerHTML = `<i class="${catInfo.icon}"></i>`;
        }

        // ضبط زر المفضلة في المودال
        const isSaved = isMediaBookmarked(item.id);
        if (btnModalBookmark) {
            btnModalBookmark.dataset.id = item.id;
            btnModalBookmark.classList.toggle("saved", isSaved);
            const icon = btnModalBookmark.querySelector("i");
            const text = btnModalBookmark.querySelector(".bookmark-text-compact") || btnModalBookmark.querySelector("span");
            if (icon) icon.className = `fa-${isSaved ? 'solid' : 'regular'} fa-bookmark`;
            if (text) text.textContent = isSaved ? "محفوظ ⭐" : "حفظ";
        }

        // ضبط رابط المشاهدة المباشرة على يوتيوب + وضع المشغل الطولي 9:16 للريلز
        const isReel = isReelItem(item);
        const videoWrap = document.getElementById("media-video-wrapper");
        if (modalCard) modalCard.classList.toggle("is-reel-mode", isReel);
        if (videoWrap) videoWrap.classList.toggle("is-reel-mode", isReel);

        if (btnModalYoutube) {
            btnModalYoutube.href = isReel
                ? `https://www.youtube.com/shorts/${item.youtubeId}`
                : `https://www.youtube.com/watch?v=${item.youtubeId}`;
        }

        const reelLinksEl = document.getElementById("media-reel-social-links");
        if (reelLinksEl) {
            const ytHref = isReel ? `https://www.youtube.com/shorts/${item.youtubeId}` : "";
            const ttHref = safeExternalUrl(item.tiktokUrl) || (isReel ? "https://www.tiktok.com/@zadmuslimapp" : "");
            const fbHref = safeExternalUrl(item.facebookUrl);
            if (isReel || ttHref || fbHref) {
                const linksHtml = [];
                if (ytHref) {
                    linksHtml.push(`<a class="media-social-pill is-youtube" href="${ytHref}" target="_blank" rel="noopener noreferrer"><i class="fa-brands fa-youtube" aria-hidden="true"></i> <span>يوتيوب Shorts</span></a>`);
                }
                if (ttHref) {
                    linksHtml.push(`<a class="media-social-pill is-tiktok" href="${ttHref}" target="_blank" rel="noopener noreferrer"><i class="fa-brands fa-tiktok" aria-hidden="true"></i> <span>تيك توك</span></a>`);
                }
                if (fbHref) {
                    linksHtml.push(`<a class="media-social-pill is-facebook" href="${fbHref}" target="_blank" rel="noopener noreferrer"><i class="fa-brands fa-facebook" aria-hidden="true"></i> <span>فيسبوك ريلز</span></a>`);
                }
                reelLinksEl.innerHTML = linksHtml.join("");
                reelLinksEl.style.display = linksHtml.length ? "flex" : "none";
            } else {
                reelLinksEl.innerHTML = "";
                reelLinksEl.style.display = "none";
            }
        }

        // ضبط وضع الاستماع الصوتي
        setAudioMode(initialAudioMode);

        // التحقق من استئناف المشاهدة (Resume Playback)
        const progress = getMediaProgress(item.id);
        let effectiveStart = 0;

        if (typeof startAt === "number") {
            effectiveStart = Math.floor(startAt);
            if (resumeBanner) resumeBanner.style.display = "none";
        } else if (progress && progress.seconds >= 15) {
            if (resumeBanner && resumeTimeLabel) {
                resumeTimeLabel.textContent = formatMediaSeconds(progress.seconds);
                resumeBanner.style.display = "flex";

                if (btnResumeContinue) {
                    btnResumeContinue.onclick = () => {
                        currentPlaybackSeconds = progress.seconds;
                        if (iframe) {
                            iframe.src = getYoutubeEmbedUrl(item.youtubeId, progress.seconds);
                        }
                        resumeBanner.style.display = "none";
                        if (typeof showToast === "function") {
                            showToast(`تم استئناف المقطع من ${formatMediaSeconds(progress.seconds)} ⏱️`);
                        }
                    };
                }

                if (btnResumeRestart) {
                    btnResumeRestart.onclick = () => {
                        currentPlaybackSeconds = 0;
                        clearMediaProgress(item.id);
                        if (iframe) {
                            iframe.src = getYoutubeEmbedUrl(item.youtubeId, 0);
                        }
                        resumeBanner.style.display = "none";
                        if (typeof showToast === "function") {
                            showToast("تم بدء المقطع من البداية ↺");
                        }
                    };
                }
            }
            effectiveStart = 0;
        } else {
            if (resumeBanner) resumeBanner.style.display = "none";
            effectiveStart = 0;
        }

        currentPlaybackSeconds = effectiveStart;
        audioDurationSeconds = parseMediaDuration(item.duration);
        isAudioPaused = false;
        updateAudioPlayBtn();
        updateAudioTimeline();

        if (iframe) {
            iframe.src = getYoutubeEmbedUrl(item.youtubeId, effectiveStart);
        }

        modal.classList.add("open");
        modal.classList.add("active");
        document.body.style.overflow = "hidden";

        // مؤقت تتبع وحفظ دقيقة المشاهدة تلقائياً في localStorage كل 3 ثوانٍ
        if (progressTimer) clearInterval(progressTimer);
        progressTimer = setInterval(() => {
            if (isAudioPaused) return;
            currentPlaybackSeconds += 3;
            updateAudioTimeline();
            if (currentActiveMedia) {
                saveMediaProgress(currentActiveMedia.id, currentPlaybackSeconds, currentActiveMedia.duration);
            }
        }, 3000);

        // منح 5 حسنات في حديقة الحسنات
        try {
            if (typeof window.addSpiritualGardenDeed === "function") {
                window.addSpiritualGardenDeed("quiz", 5);
            }
        } catch (e) {}
    }

    function closeMediaPlayer() {
        if (progressTimer) {
            clearInterval(progressTimer);
            progressTimer = null;
        }
        if (currentActiveMedia && currentPlaybackSeconds >= 10) {
            saveMediaProgress(currentActiveMedia.id, currentPlaybackSeconds, currentActiveMedia.duration);
        }
        if (!modal) return;
        modal.classList.remove("open");
        modal.classList.remove("active");
        if (modalCard) modalCard.classList.remove("is-reel-mode");
        const videoWrap = document.getElementById("media-video-wrapper");
        if (videoWrap) videoWrap.classList.remove("is-reel-mode");
        document.body.style.overflow = "";
        if (iframe) {
            iframe.src = "";
        }
        if (resumeBanner) resumeBanner.style.display = "none";
        setAudioMode(false);
        currentActiveMedia = null;
        currentPlaybackSeconds = 0;
    }

    function shareMediaItemWhatsApp(item) {
        const videoUrl = `https://www.youtube.com/watch?v=${item.youtubeId}`;

        const text = `🎥 *${item.title}*\n🎙️ *${item.speaker}*\n⏱️ المدة: ${item.duration}\n\n📖 ${item.desc}\n\n▶️ لمشاهدة المقطع على يوتيوب:\n${videoUrl}\n\n🌸 من مكتبة المرئيات والبودكاست في زاد المسلم (صدقة جارية)\n🕌 تصفح المزيد:\n${window.ZAD_APP_SHARE_URL}`;

        window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`, "_blank");
    }

    // Modal Close Triggers
    if (closeBtn) {
        closeBtn.addEventListener("click", closeMediaPlayer);
    }

    if (modal) {
        modal.addEventListener("click", (e) => {
            if (e.target === modal) closeMediaPlayer();
        });
    }

    document.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && modal && modal.classList.contains("open")) {
            closeMediaPlayer();
        }
    });

    // تبديل أوضاع المشغل (فيديو / صوت فقط)
    if (btnModeVideo) {
        btnModeVideo.addEventListener("click", () => setAudioMode(false));
    }
    if (btnModeAudio) {
        btnModeAudio.addEventListener("click", () => setAudioMode(true));
    }

    // زر المفضلة داخل المودال
    if (btnModalBookmark) {
        btnModalBookmark.addEventListener("click", () => {
            if (currentActiveMedia) {
                toggleMediaBookmark(currentActiveMedia.id);
            }
        });
    }

    if (iframe) {
        iframe.addEventListener("load", () => {
            if (!iframe.src) return;
            try {
                iframe.contentWindow.postMessage(JSON.stringify({ event: "listening" }), "*");
            } catch (e) {}
        });
    }

    window.addEventListener("message", (event) => {
        if (!currentActiveMedia) return;
        try {
            const data = typeof event.data === "string" ? JSON.parse(event.data) : event.data;
            if (!data || data.event !== "infoDelivery" || !data.info) return;
            if (typeof data.info.duration === "number" && data.info.duration > 0) {
                audioDurationSeconds = data.info.duration;
            }
            if (typeof data.info.currentTime === "number" && !isSeekingAudio) {
                currentPlaybackSeconds = data.info.currentTime;
            }
            if (typeof data.info.playerState === "number") {
                if (data.info.playerState === 1) { isAudioPaused = false; updateAudioPlayBtn(); }
                else if (data.info.playerState === 2) { isAudioPaused = true; updateAudioPlayBtn(); }
            }
            updateAudioTimeline();
        } catch (e) {}
    });

    if (btnAudioPlayPause) {
        btnAudioPlayPause.addEventListener("click", () => {
            isAudioPaused = !isAudioPaused;
            sendYTCommand(isAudioPaused ? "pauseVideo" : "playVideo", []);
            updateAudioPlayBtn();
        });
    }
    if (audioSeekSlider) {
        audioSeekSlider.addEventListener("input", () => {
            isSeekingAudio = true;
            const target = parseInt(audioSeekSlider.value || "0", 10);
            if (audioTimeCurrent) audioTimeCurrent.textContent = formatMediaSeconds(target);
        });
        audioSeekSlider.addEventListener("change", () => {
            const target = parseInt(audioSeekSlider.value || "0", 10);
            currentPlaybackSeconds = target;
            isSeekingAudio = false;
            sendYTCommand("seekTo", [target, true]);
            updateAudioTimeline();
        });
    }

    // أزرار سرعة الصوت
    speedBtns.forEach(btn => {
        btn.addEventListener("click", () => {
            speedBtns.forEach(b => b.classList.remove("active"));
            btn.classList.add("active");
            const speed = parseFloat(btn.dataset.speed || "1");
            sendYTCommand("setPlaybackRate", [speed]);
            if (typeof showToast === "function") {
                showToast(`تم ضبط سرعة التشغيل إلى ${speed}x ⚡`);
            }
        });
    });

    // أزرار تقديم وتأخير 10 ثوانٍ
    seekBtns.forEach(btn => {
        btn.addEventListener("click", () => {
            const delta = parseInt(btn.dataset.seek || "0", 10);
            currentPlaybackSeconds = Math.max(0, currentPlaybackSeconds + delta);
            sendYTCommand("seekTo", [currentPlaybackSeconds, true]);
            updateAudioTimeline();
            if (typeof showToast === "function") {
                showToast(delta > 0 ? "تقديم 10 ثوانٍ ⏩" : "تأخير 10 ثوانٍ ⏪");
            }
        });
    });

    // أزرار مشاركة ونسخ الرابط
    if (btnShareWhatsapp) {
        btnShareWhatsapp.addEventListener("click", () => {
            if (currentActiveMedia) shareMediaItemWhatsApp(currentActiveMedia);
        });
    }

    if (btnCopyLink) {
        btnCopyLink.addEventListener("click", () => {
            if (!currentActiveMedia) return;
            const videoUrl = `https://www.youtube.com/watch?v=${currentActiveMedia.youtubeId}`;
            if (navigator.clipboard && navigator.clipboard.writeText) {
                navigator.clipboard.writeText(videoUrl).then(() => {
                    showToast("تم نسخ رابط المقطع بنجاح 📋✨");
                }).catch(() => {
                    copyTextToClipboard(videoUrl);
                    showToast("تم نسخ رابط المقطع 📋✨");
                });
            } else {
                copyTextToClipboard(videoUrl);
                showToast("تم نسخ رابط المقطع 📋✨");
            }
        });
    }

    // زر تحميل المزيد
    if (loadMoreBtn) {
        loadMoreBtn.addEventListener("click", () => {
            visibleCount += PAGE_SIZE;
            renderMedia();
        });
    }

    // تبويبات الفلترة
    filterTabs.forEach(tab => {
        tab.addEventListener("click", () => {
            filterTabs.forEach(t => t.classList.remove("active"));
            tab.classList.add("active");
            currentCategory = tab.dataset.category || "all";
            visibleCount = PAGE_SIZE;
            renderMedia();
        });
    });

    // البحث الحي
    if (searchInput) {
        searchInput.addEventListener("input", () => {
            searchQuery = searchInput.value;
            if (searchClear) {
                searchClear.style.display = searchQuery.trim().length > 0 ? "block" : "none";
            }
            visibleCount = PAGE_SIZE;
            renderMedia();
        });
    }

    if (searchClear && searchInput) {
        searchClear.addEventListener("click", () => {
            searchInput.value = "";
            searchQuery = "";
            searchClear.style.display = "none";
            searchInput.focus();
            visibleCount = PAGE_SIZE;
            renderMedia();
        });
    }

    if (resetFilterBtn) {
        resetFilterBtn.addEventListener("click", () => {
            currentCategory = "all";
            searchQuery = "";
            visibleCount = PAGE_SIZE;
            if (searchInput) searchInput.value = "";
            if (searchClear) searchClear.style.display = "none";
            filterTabs.forEach(t => {
                if (t.dataset.category === "all") t.classList.add("active");
                else t.classList.remove("active");
            });
            renderMedia();
        });
    }

    // التمرير الأفقي للهواتف
    window.scrollMediaContainer = function(direction) {
        const container = document.getElementById("islamic-media-grid");
        if (!container) return;
        const card = container.querySelector(".media-card");
        const scrollAmount = card ? (card.offsetWidth + 20) : 320;
        const rtl = (getComputedStyle(container).direction || document.documentElement.dir) === "rtl";
    const delta = (direction === "left" ? -scrollAmount : scrollAmount) * (rtl ? 1 : -1);
        container.scrollBy({ left: delta, behavior: "smooth" });
    };

    // إتاحة الدالة عاماً لفتح المشغل من أي مكان
    window.openIslamicMediaPlayer = openMediaPlayer;
    window.refreshIslamicMediaGrid = renderMedia;

    // مزامنة فورية سحابية لمكتبة المرئيات من Firebase Realtime Database (فوراً أو فور جاهزية Firebase)
    let mediaFirebaseBound = false;
    function bindMediaFirebaseSync() {
        if (mediaFirebaseBound) return;
        try {
            if (typeof firebase !== "undefined" && firebase.database && typeof isFirebaseConfigured === "function" && isFirebaseConfigured()) {
                mediaFirebaseBound = true;
                if (!firebase.apps.length) {
                    firebase.initializeApp(FIREBASE_CONFIG);
                }
                const db = firebase.database();
                db.ref("media_library").on("value", snapshot => {
                    const val = snapshot.val() || {};
                    localStorage.setItem("zad_custom_media", JSON.stringify(val));
                    updateCategoryCounts();
                    renderMedia();
                    initDailyFeaturedMediaClip();
                    if (pendingDirectPlayId && !currentActiveMedia) {
                        checkUrlForDirectMediaPlay();
                    }
                });
                db.ref("deleted_media_ids").on("value", snapshot => {
                    const val = snapshot.val() || {};
                    const list = Array.isArray(val) ? val : Object.keys(val).filter(k => val[k]);
                    localStorage.setItem("zad_deleted_media_ids", JSON.stringify(list));
                    updateCategoryCounts();
                    renderMedia();
                    initDailyFeaturedMediaClip();
                });
            }
        } catch(e) {}
    }
    bindMediaFirebaseSync();
    window.addEventListener("zad:firebase-ready", bindMediaFirebaseSync, { once: true });

    // دعم التشغيل المباشر عبر الرابط أو الإشعار (?play=ID أو ?cat=reels)
    let pendingDirectPlayId = null;
    function checkUrlForDirectMediaPlay() {
        const hash = window.location.hash || "";
        const search = window.location.search || "";
        const combined = hash + "&" + search;
        const catMatch = combined.match(/[?&#]cat=([a-zA-Z0-9_-]+)/);
        if (catMatch && catMatch[1]) {
            const targetCat = catMatch[1];
            const matchingTab = Array.from(filterTabs).find(t => t.dataset.category === targetCat);
            if (matchingTab && currentCategory !== targetCat) {
                filterTabs.forEach(t => t.classList.toggle("active", t === matchingTab));
                currentCategory = targetCat;
                visibleCount = PAGE_SIZE;
                renderMedia();
            }
        }
        const match = combined.match(/[?&#](?:play|media)=([a-zA-Z0-9_-]+)/);
        if (match && match[1]) {
            const mediaId = match[1];
            const item = getActiveIslamicMediaList().find(m => m.id === mediaId || m.youtubeId === mediaId);
            if (item) {
                pendingDirectPlayId = null;
                setTimeout(() => openMediaPlayer(item), 350);
            } else {
                pendingDirectPlayId = mediaId;
            }
        }
    }
    checkUrlForDirectMediaPlay();
    window.addEventListener("hashchange", checkUrlForDirectMediaPlay);

    // تهيئة بطاقة موعظة اليوم المرئية
    initDailyFeaturedMediaClip();

    // تشغيل أولي
    updateCategoryCounts();
    renderMedia();
}

/* ==========================================================================
   21.1 كارت موعظة اليوم المرئية في الشاشة الرئيسية (Daily Featured Clip)
   ========================================================================== */
function initDailyFeaturedMediaClip() {
    const card = document.getElementById("daily-featured-media-card");
    const mediaList = getActiveIslamicMediaList();
    if (!card || mediaList.length === 0) return;

    // اختيار مقطع اليوم بشكل يومي محدد دورياً
    const now = new Date();
    const startOfYear = new Date(now.getFullYear(), 0, 0);
    const diff = now - startOfYear;
    const oneDay = 1000 * 60 * 60 * 24;
    const dayOfYear = Math.floor(diff / oneDay);
    const item = mediaList[dayOfYear % mediaList.length];

    const categoryNames = {
        reels: "ريلز زاد المسلم",
        podcast: "بودكاست إسلامي",
        reminder: "موعظة خاشعة",
        quran: "تأملات قرآنية",
        seerah: "سيرة وقصص",
        shorts: "خاطرة إيمانية"
    };

    const catTag = document.getElementById("daily-clip-cat-tag");
    const thumbImg = document.getElementById("daily-clip-thumb");
    const durationEl = document.getElementById("daily-clip-duration");
    const speakerEl = document.getElementById("daily-clip-speaker");
    const titleEl = document.getElementById("daily-clip-title");
    const descEl = document.getElementById("daily-clip-desc");
    const btnWatch = document.getElementById("btn-watch-daily-clip");
    const btnThumb = document.getElementById("btn-play-daily-clip-thumb");
    const thumbBox = document.getElementById("daily-clip-thumb-box");
    const btnAudio = document.getElementById("btn-audio-daily-clip");
    const btnBookmark = document.getElementById("btn-bookmark-daily-clip");

    if (catTag) catTag.textContent = item.badge || categoryNames[item.category] || "موعظة اليوم";
    if (thumbImg) {
        thumbImg.style.display = '';
        thumbBox?.classList.remove('is-thumb-fallback');
        thumbImg.onerror = () => {
            thumbImg.onerror = null;
            thumbImg.style.display = 'none';
            thumbBox?.classList.add('is-thumb-fallback');
        };
        thumbImg.src = `https://img.youtube.com/vi/${item.youtubeId}/hqdefault.jpg`;
        thumbImg.alt = item.title;
        if (typeof navigator !== "undefined" && navigator.onLine === false) {
            thumbImg.style.display = 'none';
            thumbBox?.classList.add('is-thumb-fallback');
        }
    }
    if (durationEl) durationEl.innerHTML = `<i class="fa-regular fa-clock"></i> ${item.duration}`;
    if (speakerEl) speakerEl.innerHTML = `<i class="fa-solid fa-microphone-lines text-gold"></i> ${item.speaker}`;
    if (titleEl) titleEl.textContent = item.title;
    if (descEl) descEl.textContent = item.desc;

    const handlePlay = (audioOnly = false) => {
        if (typeof window.openIslamicMediaPlayer === "function") {
            window.openIslamicMediaPlayer(item, null, audioOnly);
        } else {
            const modal = document.getElementById("media-player-modal");
            if (modal) {
                initIslamicMediaHub();
                if (typeof window.openIslamicMediaPlayer === "function") {
                    window.openIslamicMediaPlayer(item, null, audioOnly);
                }
            } else {
                (window.zadNavigate || location.assign.bind(location))(`services.html#islamic-media`);
            }
        }
    };

    if (btnWatch) btnWatch.onclick = () => handlePlay(false);
    if (btnThumb) btnThumb.onclick = () => handlePlay(false);
    if (thumbBox) thumbBox.onclick = () => handlePlay(false);
    if (btnAudio) btnAudio.onclick = () => handlePlay(true);

    if (btnBookmark) {
        btnBookmark.dataset.id = item.id;
        const isSaved = isMediaBookmarked(item.id);
        btnBookmark.classList.toggle("saved", isSaved);
        const icon = btnBookmark.querySelector("i");
        if (icon) icon.className = `fa-${isSaved ? 'solid' : 'regular'} fa-bookmark`;

        btnBookmark.onclick = (e) => {
            e.stopPropagation();
            toggleMediaBookmark(item.id);
        };
    }
}
window.initDailyFeaturedMediaClip = initDailyFeaturedMediaClip;

/* ==========================================================================
   22. تتبع الإحصائيات الحية وسحابة Firebase (Site Telemetry)
   ========================================================================== */
function trackSiteTelemetry() {
    if (typeof firebase === "undefined" || typeof isFirebaseConfigured !== "function" || !isFirebaseConfigured()) return;

    try {
        const db = firebase.database();
        const now = new Date();
        const todayKey = now.toISOString().slice(0, 10); // YYYY-MM-DD
        const sessionVisitKey = `visited_${todayKey}`;

        // Track Pageview once per session
        if (!sessionStorage.getItem(sessionVisitKey)) {
            sessionStorage.setItem(sessionVisitKey, "1");
            db.ref("stats/totalVisits").transaction(curr => (curr || 0) + 1);
            db.ref(`stats/dailyVisits/${todayKey}`).transaction(curr => (curr || 0) + 1);

            // Device detection
            const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
            const isTablet = /(ipad|tablet|(android(?!.*mobile))|(windows(?!.*phone)(.*touch))|kindle|playbook|silk|(puffin(?!.*(IP|AP|WP))))/i.test(navigator.userAgent);
            const deviceKey = isTablet ? "tablet" : (isMobile ? "mobile" : "desktop");
            db.ref(`stats/devices/${deviceKey}`).transaction(curr => (curr || 0) + 1);
        }

        // Track Unique Visitor
        if (!localStorage.getItem("sadqah_uid")) {
            const newUid = "uid_" + Math.random().toString(36).substring(2, 12) + Date.now().toString(36);
            localStorage.setItem("sadqah_uid", newUid);
            db.ref("stats/uniqueVisitors").transaction(curr => (curr || 0) + 1);
        }

        // Track App Installs (PWA Download)
        window.addEventListener("appinstalled", () => {
            db.ref("stats/totalDownloads").transaction(curr => (curr || 0) + 1);
        });
    } catch (e) {
        console.warn("Telemetry tracking error:", e);
    }
}

/* ==========================================================================
   23. لوحة الإحصائيات والإدارة الخاصة (Admin & Analytics Dashboard)
   ========================================================================== */
function initAdminDashboard() {
    document.getElementById('footer-admin-trigger')?.addEventListener('click', () => { location.href = 'admin.html'; });
}

function initThemeToggle() {
    if (window.zadTheme && typeof window.zadTheme.init === "function") {
        window.zadTheme.init();
    }
}

/* ==========================================================================
   21. لوحة المتابعة الإيمانية اليومية وشريط التنقل المتجاوب (Modern Faith Dashboard)
   ========================================================================== */
function initModernZadDashboard() {
    try {
        // --- 1. تحديث تاريخ اليوم المعروض في لوحة يومي مع الله ---
        const dateBadge = document.getElementById("daily-current-date-badge");
        if (dateBadge) {
            const today = new Date();
            const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
            try {
                dateBadge.textContent = today.toLocaleDateString('ar-EG', options);
            } catch(e) {
                dateBadge.textContent = "اليوم المبارك 🌿";
            }
        }

        // --- 2. إدارة ومتابعة قائمة المهام اليومية (Daily Faith Checklist) ---
        const todayKey = new Date().toISOString().slice(0, 10); // YYYY-MM-DD
        const storageKey = `zad_daily_tasks_${todayKey}`;
        let savedTasks = {};
        try {
            savedTasks = JSON.parse(localStorage.getItem(storageKey) || "{}");
        } catch(e) {
            savedTasks = {};
        }

        const taskButtons = document.querySelectorAll(".modern-task-btn");
        const pctEl = document.getElementById("zad-daily-pct");
        const fillEl = document.getElementById("zad-daily-fill");

        function updateTasksProgressUI() {
            if (!taskButtons || taskButtons.length === 0) return;
            let completed = 0;
            taskButtons.forEach(btn => {
                const taskName = btn.getAttribute("data-task");
                const isDone = !!savedTasks[taskName];
                const checkIcon = btn.querySelector(".modern-task-check");
                if (isDone) {
                    btn.classList.add("completed");
                    if (checkIcon) checkIcon.textContent = "✓";
                } else {
                    btn.classList.remove("completed");
                    if (checkIcon) checkIcon.textContent = "○";
                }
                if (isDone) completed++;
            });

            const total = taskButtons.length;
            const percent = Math.round((completed / total) * 100);
            if (pctEl) pctEl.textContent = `${percent}%`;
            if (fillEl) fillEl.style.width = `${percent}%`;
        }

        taskButtons.forEach(btn => {
            btn.addEventListener("click", () => {
                const taskName = btn.getAttribute("data-task");
                if (!taskName) return;
                savedTasks[taskName] = !savedTasks[taskName];
                try {
                    localStorage.setItem(storageKey, JSON.stringify(savedTasks));
                } catch(e) {}
                updateTasksProgressUI();

                if (savedTasks[taskName] && typeof showToast === "function") {
                    showToast("تقبل الله طاعتكم وجعلها في ميزان حسناتكم 🤍");
                }
            });
        });

        updateTasksProgressUI();

        // --- 3. مزامنة موعد الصلاة القادمة في شريط يومي مع الله (فوري وأوفلاين بدون إنترنت) ---
        window.updateHomePrayerCard?.();

        // --- 4. عداد التسبيح السريع في بطاقة يومي مع الله ---
        const quickCounterEl = document.getElementById("quick-tasbeeh-counter");
        const btnQuickAdd = document.getElementById("btn-quick-tasbeeh-add");
        const btnQuickReset = document.getElementById("btn-quick-tasbeeh-reset");

        let quickCount = parseInt(localStorage.getItem("zad_quick_tasbeeh_count") || "0", 10);
        if (isNaN(quickCount)) quickCount = 0;
        if (quickCounterEl) quickCounterEl.textContent = quickCount;

        if (btnQuickAdd && quickCounterEl) {
            btnQuickAdd.addEventListener("click", () => {
                quickCount++;
                quickCounterEl.textContent = quickCount;
                try {
                    localStorage.setItem("zad_quick_tasbeeh_count", quickCount);
                } catch(e) {}

                // اهتزاز خفيف للأجهزة الداعمة (Haptic Feedback)
                if ("vibrate" in navigator) {
                    navigator.vibrate(15);
                }
            });
        }

        if (btnQuickReset && quickCounterEl) {
            btnQuickReset.addEventListener("click", () => {
                if (quickCount === 0) return;
                quickCount = 0;
                quickCounterEl.textContent = 0;
                try {
                    localStorage.setItem("zad_quick_tasbeeh_count", "0");
                } catch(e) {}
                if (typeof showToast === "function") {
                    showToast("تمت إعادة ضبط عداد التسبيح السريع ↺");
                }
            });
        }

        // --- 5. نافذة وتحدي الـ 7 أيام الإيماني ---
        init7DaysChallengeModal();

        // --- 6. تمييز التبويب النشط في شريط الجوال السفلي عند التمرير ---
        initModernMobileBarActiveState();

    } catch(err) {
        console.warn("Modern dashboard init error:", err);
    }
}

function init7DaysChallengeModal() {
    const modal = document.getElementById("challenge-modal");
    const openBtn = document.getElementById("btn-open-7days-challenge");
    const closeBtn = document.getElementById("btn-close-challenge-modal");
    const resetBtn = document.getElementById("btn-reset-challenge");
    const listEl = document.getElementById("challenge-days-list");

    if (!modal) return;

    const challengeGoals = [
        { day: 1, title: "اليوم الأول: صفاء النية والاستغفار", task: "استغفر الله 100 مرة واقرأ صفحة من القرآن الكريم." },
        { day: 2, title: "اليوم الثاني: بر الوالدين وصلة الرحم", task: "اتصل بأحد والديك أو قريب لك وادعُ لهما بالخير." },
        { day: 3, title: "اليوم الثالث: ركعتي الضحى وصلاة على النبي", task: "صلّ ركعتي صلاة الضحى وصلّ على النبي ﷺ 50 مرة." },
        { day: 4, title: "اليوم الرابع: الصدقة وإدخال السرور", task: "تصدق ولو بالقليل أو تبسم وأدخل السرور على مسلم." },
        { day: 5, title: "اليوم الخامس: سورة الكهف أو تلاوة متأنية", task: "اقرأ ما تيسر من كتاب الله بتدبر وخشوع." },
        { day: 6, title: "اليوم السادس: أذكار الصباح والمساء كاملة", task: "حافظ على أذكار الصباح والمساء في وقتها بحضور قلب." },
        { day: 7, title: "اليوم السابع: ركعة الوتر ودعاء خاشع", task: "اختم أسبوعك بركعة الوتر وسؤال الله الثبات والقبول." }
    ];

    let savedProgress = {};
    try {
        const stored = JSON.parse(localStorage.getItem("zad_7days_challenge_progress") || "{}");
        if (stored && typeof stored === "object" && !Array.isArray(stored)) savedProgress = stored;
    } catch(e) {
        savedProgress = {};
    }

    const progress = document.getElementById("weekly-challenge-progress");
    const count = document.getElementById("weekly-challenge-count");

    function renderDays() {
        if (progress && count) {
            progress.value = challengeGoals.filter(goal => savedProgress?.[goal.day]).length;
            count.textContent = progress.value + " / " + challengeGoals.length;
        }
        if (!listEl) return;
        listEl.innerHTML = "";

        challengeGoals.forEach(g => {
            const isCompleted = !!savedProgress[g.day];
            const item = document.createElement("div");
            item.className = "modern-challenge-item";
            item.style.cssText = `
                display: flex;
                align-items: center;
                gap: 0.85rem;
                padding: 0.75rem 0.9rem;
                border-radius: 12px;
                background: ${isCompleted ? 'rgba(16, 185, 129, 0.12)' : 'var(--bg-secondary)'};
                border: 1px solid ${isCompleted ? 'rgba(16, 185, 129, 0.35)' : 'var(--border-color)'};
                cursor: pointer;
                transition: all 0.2s ease;
            `;

            item.innerHTML = `
                <div style="
                    width: 28px;
                    height: 28px;
                    border-radius: 50%;
                    background: ${isCompleted ? '#10b981' : 'rgba(255,255,255,0.08)'};
                    color: ${isCompleted ? '#fff' : 'var(--text-muted)'};
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    font-size: 0.85rem;
                    font-weight: bold;
                    flex-shrink: 0;
                ">
                    ${isCompleted ? '✓' : g.day}
                </div>
                <div style="flex: 1; text-align:start;">
                    <div style="font-size: 0.92rem; font-weight: 700; color: ${isCompleted ? '#10b981' : 'var(--text-primary)'};">
                        ${g.title}
                    </div>
                    <div style="font-size: 0.78rem; color: var(--text-muted); margin-top: 2px;">
                        ${g.task}
                    </div>
                </div>
            `;

            item.addEventListener("click", () => {
                savedProgress[g.day] = !savedProgress[g.day];
                try {
                    localStorage.setItem("zad_7days_challenge_progress", JSON.stringify(savedProgress));
                } catch(e) {}
                renderDays();
                if (savedProgress[g.day] && typeof showToast === "function") {
                    showToast(`ما شاء الله! أنجزت خطوة ${g.title} 🎉`);
                }
            });

            listEl.appendChild(item);
        });
    }

    if (progress) renderDays();

    if (openBtn) {
        openBtn.addEventListener("click", () => {
            renderDays();
            modal.classList.add("active");
            document.body.style.overflow = "hidden";
        });
    }

    if (closeBtn) {
        closeBtn.addEventListener("click", () => {
            modal.classList.remove("active");
            document.body.style.overflow = "";
        });
    }

    modal.addEventListener("click", (e) => {
        if (e.target === modal) {
            modal.classList.remove("active");
            document.body.style.overflow = "";
        }
    });

    if (resetBtn) {
        resetBtn.addEventListener("click", () => {
            savedProgress = {};
            try {
                localStorage.removeItem("zad_7days_challenge_progress");
            } catch(e) {}
            renderDays();
            if (typeof showToast === "function") {
                showToast("تمت إعادة ضبط التحدي من جديد 🌿");
            }
        });
    }
}

function initModernMobileBarActiveState() {
    const tabs = document.querySelectorAll(".modern-mobile-tab");
    if (!tabs || tabs.length === 0) return;

    const navTargets = [
        { id: "hero", target: "hero" },
        { id: "daily-faith-journey", target: "hero" },
        { id: "quran-khatma", target: "quran-khatma" },
        { id: "prayer-times", target: "prayer-times" },
        { id: "azkar", target: "azkar" },
        { id: "platform-services", target: "platform-services" }
    ];

    function updateActive() {
        const scrollY = window.scrollY || window.pageYOffset;
        let currentTarget = "hero";

        for (let i = navTargets.length - 1; i >= 0; i--) {
            const el = document.getElementById(navTargets[i].id);
            if (el && scrollY >= (el.offsetTop - 220)) {
                currentTarget = navTargets[i].target;
                break;
            }
        }

        tabs.forEach(tab => {
            const target = tab.getAttribute("data-target");
            if (target === currentTarget) {
                tab.classList.add("active");
            } else {
                tab.classList.remove("active");
            }
        });
    }

    window.addEventListener("scroll", updateActive, { passive: true });
    updateActive();

    tabs.forEach(tab => {
        tab.addEventListener("click", () => {
            if ("vibrate" in navigator) {
                navigator.vibrate(12);
            }
            tabs.forEach(t => t.classList.remove("active"));
            tab.classList.add("active");
        });
    });
}
