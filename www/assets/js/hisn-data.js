(() => {
    const groups = {
        home: ['البيت', 'Home', 'گھر'],
        travel: ['السفر', 'Travel', 'سفر'],
        mosque: ['المسجد', 'Mosque', 'مسجد'],
        food: ['الطعام', 'Food', 'کھانا'],
        hardship: ['الشدّة والمرض', 'Hardship and illness', 'مشکل اور بیماری']
    };
    const defaults = {
        waking_up: ['home', 'عند الاستيقاظ', 'When waking up', 'جاگنے کے وقت', 'الحمد لله الذي أحيانا بعدما أماتنا وإليه النشور.', 'Praise be to Allah who gave us life after causing us to die, and to Him is the resurrection.', 'سب تعریف اللہ کے لیے ہے جس نے ہمیں موت کے بعد زندگی دی، اور اسی کی طرف دوبارہ اٹھ کر جانا ہے۔', 'البخاري 6312'],
        leaving_home: ['home', 'الخروج من البيت', 'Leaving home', 'گھر سے نکلتے وقت', 'بسم الله، توكلت على الله، ولا حول ولا قوة إلا بالله.', 'In the name of Allah. I put my trust in Allah, and there is no power or strength except through Allah.', 'اللہ کے نام سے، میں نے اللہ پر بھروسا کیا، اور اللہ کے سوا کوئی قوت اور طاقت نہیں۔', 'أبو داود 5095'],
        travel: ['travel', 'عند ركوب وسيلة السفر', 'When boarding for travel', 'سفر کی سواری پر بیٹھتے وقت', 'سبحان الذي سخّر لنا هذا وما كنا له مقرنين، وإنا إلى ربنا لمنقلبون.', 'Glory be to Him who made this available to us, for we could not have mastered it ourselves. And to our Lord we will surely return.', 'پاک ہے وہ ذات جس نے اسے ہمارے لیے تابع کر دیا، ورنہ ہم اسے قابو میں نہ لا سکتے تھے، اور ہم اپنے رب کی طرف ضرور لوٹیں گے۔', 'الزخرف 13–14'],
        entering_mosque: ['mosque', 'دخول المسجد', 'Entering the mosque', 'مسجد میں داخل ہوتے وقت', 'اللهم افتح لي أبواب رحمتك.', 'O Allah, open for me the gates of Your mercy.', 'اے اللہ، میرے لیے اپنی رحمت کے دروازے کھول دے۔', 'مسلم 713'],
        leaving_mosque: ['mosque', 'الخروج من المسجد', 'Leaving the mosque', 'مسجد سے نکلتے وقت', 'اللهم إني أسألك من فضلك.', 'O Allah, I ask You for Your bounty.', 'اے اللہ، میں تجھ سے تیرا فضل مانگتا ہوں۔', 'مسلم 713'],
        eating: ['food', 'قبل الأكل', 'Before eating', 'کھانے سے پہلے', 'بسم الله.', 'In the name of Allah.', 'اللہ کے نام سے۔', 'البخاري 5376'],
        forgot_bismillah: ['food', 'عند نسيان التسمية', 'If you forget to say Bismillah', 'اگر بسم اللہ کہنا بھول جائیں', 'بسم الله في أوله وآخره.', 'In the name of Allah at its beginning and its end.', 'شروع اور آخر میں اللہ کے نام سے۔', 'أبو داود 3767'],
        illness: ['hardship', 'الدعاء للمريض', 'Dua for someone who is ill', 'مریض کے لیے دعا', 'اللهم رب الناس، أذهب البأس، اشف أنت الشافي، لا شفاء إلا شفاؤك، شفاء لا يغادر سقما.', 'O Allah, Lord of all people, take away the suffering and grant healing. You are the Healer. There is no healing except Yours, a healing that leaves no illness.', 'اے اللہ، لوگوں کے رب، تکلیف دور کر، شفا عطا فرما۔ تو ہی شفا دینے والا ہے، تیری شفا کے سوا کوئی شفا نہیں۔ ایسی شفا دے جو کوئی بیماری باقی نہ چھوڑے۔', 'البخاري 5743']
    };
    const fields = ['group', 'titleAr', 'titleEn', 'titleUr', 'textAr', 'textEn', 'textUr', 'source'];
    const builtIn = Object.fromEntries(Object.entries(defaults).map(([id, values]) =>
        [id, Object.fromEntries(fields.map((field, index) => [field, values[index]]))]));
    function merge(remote) {
        const entries = { ...builtIn };
        for (const [id, entry] of Object.entries(remote || {})) {
            if (entry?.removed === true) delete entries[id];
            else if (Object.hasOwn(groups, entry?.group) && fields.every(field => typeof entry[field] === 'string' && entry[field].trim())) {
                entries[id] = entry;
            }
        }
        return entries;
    }
    window.ZadHisn = { groups, fields, builtIn, merge };
})();
