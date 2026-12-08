// Abs0lut T00ls storefront assistant.
//
// A deterministic, bilingual (English / Arabic) shopping assistant that answers from the
// live product catalog in SQLite. It runs entirely on the server and needs no third-party
// API key, so nothing secret is ever exposed to the browser.
//
// reply(message, { products, lang, context }) -> {
//   lang: 'en' | 'ar', dir: 'ltr' | 'rtl', intent, text, products: [...], suggestions: [...], context
// }

const FREE_SHIPPING_THRESHOLD = 500; // keep in sync with orderController
const SHIPPING_FEE = 50;
const MAX_PRODUCTS_IN_REPLY = 4;

// Unicode isolates keep Latin product names / numbers from scrambling Arabic (RTL) sentences.
const FSI = '⁨';
const PDI = '⁩';

// ---------------------------------------------------------------------------
// Text normalisation
// ---------------------------------------------------------------------------

const ARABIC_RE = /[؀-ۿݐ-ݿࢠ-ࣿﭐ-﷿ﹰ-﻿]/g;
const LATIN_RE = /[A-Za-z]/g;

const toWesternDigits = (s) =>
    s
        .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
        .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06F0));

const normalize = (input) =>
    toWesternDigits(String(input || ''))
        .toLowerCase()
        .replace(/[ً-ٰٟـ]/g, '') // tashkeel + tatweel
        .replace(/[أإآٱ]/g, 'ا')
        .replace(/ة/g, 'ه')
        .replace(/ى/g, 'ي')
        .replace(/ؤ/g, 'و')
        .replace(/ئ/g, 'ي')
        .replace(/٫/g, '.') // Arabic decimal separator
        // Punctuation becomes a space, except "." / "," inside numbers ("1.5k", "3,000", "0.1").
        .replace(/[؟?!،؛;:()\[\]{}"'`~*_|\\/<>]|(?<!\d)[.,]|[.,](?!\d)/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();

const detectLang = (raw, fallback = 'en') => {
    const ar = (String(raw).match(ARABIC_RE) || []).length;
    const en = (String(raw).match(LATIN_RE) || []).length;
    if (ar === 0 && en === 0) return fallback === 'ar' ? 'ar' : 'en';
    // Arabic sentences often contain Latin product names ("بكام Abs0lut 0.1؟"), so a
    // couple of Arabic words win unless the message is overwhelmingly Latin script.
    if (ar >= 2 && en <= ar * 4) return 'ar';
    return ar > en ? 'ar' : 'en';
};

// Match a keyword as a whole word (Latin) or as a word/prefix-stripped word (Arabic).
// Arabic words commonly carry attached prefixes: و (and), ب (with/for), ال (the), ل (for), ف.
const AR_PREFIXES = ['وال', 'بال', 'فال', 'لل', 'ال', 'و', 'ب', 'ل', 'ف'];

const tokenize = (norm) => norm.split(' ').filter(Boolean);

// ...and attached possessive pronouns: ه/ها (its), هم, ك/كم (your), ي (my), نا (our).
const AR_SUFFIXES = ['ها', 'هم', 'كم', 'نا', 'ه', 'ك', 'ي'];

const arabicVariants = (word) => {
    const out = new Set([word]);
    for (const p of AR_PREFIXES) {
        if (word.startsWith(p) && word.length - p.length >= 2) out.add(word.slice(p.length));
    }
    for (const base of [...out]) {
        for (const suf of AR_SUFFIXES) {
            if (base.endsWith(suf) && base.length - suf.length >= 3) out.add(base.slice(0, -suf.length));
        }
    }
    return out;
};

// Definite-article forms only ("the", "and the", "with the"...) - safe to strip inside phrases.
const AR_ARTICLES = ['وال', 'بال', 'فال', 'لل', 'ال'];
const stripArticle = (word) => {
    for (const p of AR_ARTICLES) {
        if (word.startsWith(p) && word.length - p.length >= 2) return word.slice(p.length);
    }
    return word;
};

const hasPhrase = (norm, tokens, phrase) => {
    const p = normalize(phrase);
    if (!p) return false;
    if (p.includes(' ')) {
        // "البلو جام" should match the alias "بلو جام"
        const bare = tokens.map(stripArticle).join(' ');
        return (' ' + norm + ' ').includes(' ' + p + ' ') || (' ' + bare + ' ').includes(' ' + p + ' ');
    }
    for (const t of tokens) {
        if (t === p) return true;
        if (/[؀-ۿ]/.test(t) && arabicVariants(t).has(p)) return true;
    }
    return false;
};

const hasAny = (norm, tokens, phrases) => phrases.some((ph) => hasPhrase(norm, tokens, ph));

// ---------------------------------------------------------------------------
// Vocabulary
// ---------------------------------------------------------------------------

const KW = {
    greeting: ['hi', 'hello', 'hey', 'yo', 'good morning', 'good evening', 'مرحبا', 'اهلا', 'السلام عليكم', 'سلام', 'هاي', 'هلو', 'صباح الخير', 'مساء الخير', 'ازيك'],
    thanks: ['thanks', 'thank you', 'thx', 'شكرا', 'متشكر', 'مشكور', 'تسلم'],
    help: ['help', 'what can you do', 'options', 'menu', 'مساعده', 'ساعدني', 'تقدر تعمل ايه', 'بتعمل ايه'],
    catalog: ['products', 'product list', 'catalog', 'catalogue', 'what do you sell', 'what do you have', 'show me', 'everything', 'all products', 'items', 'منتجات', 'المنتجات', 'كتالوج', 'عندكم ايه', 'بتبيعوا ايه', 'ايه المتاح', 'اعرض', 'وريني', 'كل المنتجات', 'المعروض'],
    price: ['price', 'prices', 'cost', 'how much', 'pricing', 'egp', 'سعر', 'اسعار', 'السعر', 'بكام', 'بكم', 'كام', 'تمن', 'ثمن', 'تكلفه', 'جنيه'],
    specs: ['spec', 'specs', 'specification', 'specifications', 'features', 'details', 'battery', 'frequency', 'processor', 'chip', 'what can it do', 'مواصفات', 'المواصفات', 'تفاصيل', 'مميزات', 'بطاريه', 'تردد', 'معالج', 'بيعمل ايه'],
    stock: ['stock', 'in stock', 'available', 'availability', 'left', 'متوفر', 'متاح', 'مخزون', 'موجود', 'فاضل كام', 'كميه'],
    shipping: ['shipping', 'ship', 'delivery', 'deliver', 'courier', 'how long', 'شحن', 'الشحن', 'توصيل', 'التوصيل', 'هيوصل امتي', 'مده'],
    payment: ['payment', 'pay', 'cash', 'cash on delivery', 'cod', 'visa', 'card', 'instapay', 'دفع', 'الدفع', 'كاش', 'فيزا', 'كارت', 'عند الاستلام'],
    warranty: ['warranty', 'return', 'refund', 'guarantee', 'broken', 'ضمان', 'استرجاع', 'استبدال', 'مرتجع'],
    legal: ['legal', 'illegal', 'law', 'allowed', 'license', 'permit', 'قانوني', 'قانون', 'مسموح', 'ممنوع', 'ترخيص', 'تصريح'],
    recommend: ['recommend', 'recommendation', 'suggest', 'best', 'beginner', 'starter', 'start with', 'which one', 'which should', 'what should i buy', 'student', 'learn', 'انصح', 'تنصحني', 'رشح', 'ترشح', 'افضل', 'احسن', 'مبتدئ', 'مبتدا', 'ابدا', 'طالب', 'اتعلم', 'اشتري ايه'],
    cheap: ['cheap', 'cheapest', 'budget', 'affordable', 'lowest price', 'ارخص', 'رخيص', 'ميزانيه', 'اقل سعر', 'على قدي'],
    expensive: ['most expensive', 'premium', 'top end', 'high end', 'اغلي', 'غالي'],
    compare: ['compare', 'comparison', 'vs', 'versus', 'difference', 'better than', 'قارن', 'مقارنه', 'الفرق', 'احسن من'],
    human: ['human', 'agent', 'support', 'contact', 'talk to someone', 'customer service', 'phone number', 'email', 'تواصل', 'دعم', 'خدمه العملاء', 'حد اكلمه', 'موظف', 'رقم'],
    order: ['order status', 'track', 'tracking', 'my order', 'where is my order', 'طلبي', 'الاوردر', 'اوردر', 'تتبع', 'حاله الطلب'],
    under: ['under', 'below', 'less than', 'cheaper than', 'max', 'up to', 'اقل من', 'تحت', 'لحد', 'في حدود', 'ميزانيتي']
};

// Requests to use RF hardware against people / networks you don't own.
const MISUSE = ['neighbor', 'neighbour', 'neighbors', 'school', 'exam', 'police', 'public wifi', 'jam wifi', 'jam the', 'block signal', 'block my', 'cafe', 'mosque', 'hospital', 'airport', 'without them knowing', 'الجيران', 'جاري', 'جيراني', 'المدرسه', 'امتحان', 'الامتحان', 'الشرطه', 'البوليس', 'القهوه', 'الكافيه', 'المستشفي', 'المطار', 'اقطع النت', 'اقطع الواي فاي', 'اشوش علي'];

// Extra names customers use for the built-in catalog (English + Arabic + Arabizi spellings).
// Keys are normalized product names (lower-case, punctuation removed; dots inside numbers are kept).
const PRODUCT_ALIASES = {
    'abs0lut 0.1': ['abs0lut', 'absolut', 'absolute', 'abs0lut 01', 'abs0lut 0 1', 'absolut 0.1', 'dual rf', 'ابسولوت', 'ابسلوت', 'أبسولوت'],
    'cyd module': ['cyd', 'cheap yellow display', 'touchscreen', 'touch screen', 'gps', 'field kit', 'سي واي دي', 'تاتش', 'شاشه تاتش', 'جي بي اس'],
    'bluetooth jam': ['bluetooth', 'ble', 'blue jam', 'bluejam', 'بلوتوث', 'بلوتوث جام', 'بلو جام', 'بلوجام'],
    'signals jam': ['signal jam', 'signaljam', 'signal generator', 'rf generator', 'generator', 'tester', 'سيجنال', 'سيجنال جام', 'سيجنالز جام', 'سجنال جام', 'مولد اشارات', 'مولد اشاره'],
    'microphone jam': ['mic', 'mic jam', 'microphone', 'mic blocker', 'anti recording', 'recording', 'ultrasonic', 'مايك', 'مايك جام', 'ميكروفون', 'مايكروفون', 'جامر مايك', 'التسجيل', 'تسجيل'],
    'mini speaker': ['speaker', 'mini speaker', 'سبيكر', 'ميني سبيكر', 'سماعه', 'مكبر صوت']
};

const CATEGORY_ALIASES = {
    'multi-tools': ['multi tool', 'multitool', 'multi-tools', 'ملتي تول', 'اداه متعدده'],
    'audio & privacy': ['audio', 'sound', 'privacy', 'صوت', 'خصوصيه'],
    'signal & jamming hardware': ['jammer', 'jammers', 'jamming', 'interference', 'جامر', 'تشويش', 'شوشره'],
    'wireless & rf tools': ['rf', 'radio', 'wireless', 'sdr', 'لاسلكي', 'راديو', 'ترددات']
};

const STOPWORDS = new Set(['the', 'a', 'an', 'and', 'or', 'of', 'for', 'with', 'to', 'is', 'it', 'kit', 'v4', 'module', 'pro', 'mini']);

// ---------------------------------------------------------------------------
// Copy (English / Arabic)
// ---------------------------------------------------------------------------

const money = (value, lang) => {
    const n = Number(value || 0).toLocaleString('en-US', { maximumFractionDigits: 2 });
    return lang === 'ar' ? `${FSI}${n}${PDI} ج.م` : `${n} EGP`;
};

const iso = (text, lang) => (lang === 'ar' ? `${FSI}${text}${PDI}` : text);

const COPY = {
    en: {
        greeting: "Hi! I'm the Abs0lut T00ls assistant. I can help you find hardware, compare tools, check prices, specs and stock, or answer shipping and payment questions.",
        thanks: "You're welcome! Anything else I can look up for you?",
        help: 'Try asking me things like:\n- "Show me all products"\n- "How much is the Abs0lut 0.1?"\n- "Specs of the CYD Module"\n- "What do you recommend for a beginner?"\n- "Anything under 3000 EGP?"\n- "How does shipping work?"',
        catalogIntro: (n) => `We currently carry ${n} product${n === 1 ? '' : 's'}:`,
        catalogEmpty: 'The catalog is empty right now. Please check back soon!',
        priceLine: (p) => `${p.name}: ${money(p.price, 'en')}`,
        stockLine: (p) => (p.stock <= 0 ? `${p.name} is currently out of stock.` : p.stock <= 5 ? `${p.name}: only ${p.stock} left in stock, order soon.` : `${p.name} is in stock (${p.stock} units).`),
        specsIntro: (p) => `Key specs for ${p.name}:`,
        noSpecs: (p) => `I don't have a detailed spec sheet for ${p.name} yet. Here's the summary: ${p.description || 'n/a'}`,
        productSummary: (p) => `${p.name} costs ${money(p.price, 'en')}. ${firstSentence(p.description)}`,
        whichProduct: 'Which product do you mean? Here are a few you can ask about:',
        notFound: (q) => `I couldn't find a product matching "${q}". Here's what we have:`,
        under: (max, n) => (n ? `Here's what we have for ${money(max, 'en')} or less:` : `Nothing in the catalog is ${money(max, 'en')} or less right now. Our most affordable options:`),
        cheapest: 'Our most affordable hardware:',
        expensive: 'Our top-end hardware:',
        recommend: (p) => `For beginners and students I'd start with the ${p.name} (${money(p.price, 'en')}). It's the most versatile tool we sell, so you can learn Sub-GHz, NFC, RFID and infrared on one device. If you're on a tighter budget, the cheaper options below are also good entry points.`,
        recommendGeneric: 'Here are some good places to start:',
        compareIntro: 'Here is a quick side-by-side:',
        compareNeedTwo: 'Tell me the two products you want to compare, for example "Compare Abs0lut 0.1 vs CYD Module".',
        shipping: `We deliver across Egypt. Shipping is free on orders of ${money(FREE_SHIPPING_THRESHOLD, 'en')} or more; below that a flat ${money(SHIPPING_FEE, 'en')} fee applies. Most orders arrive within 2-5 business days.`,
        payment: 'Pay cash on delivery when your order arrives. Prices are calculated on our server at checkout, so you always pay the listed price.',
        warranty: 'Every device is tested before shipping. If something arrives faulty, message us through the Chat page within 14 days and we will arrange a repair or replacement.',
        legal: 'Our RF test hardware (Bluetooth jam, signals jam) is sold for authorized, shielded-lab testing, education and security research only. Using it on networks or devices you do not own is illegal in most countries, including Egypt. The Microphone jam is an acoustic privacy device for protecting your own conversations in spaces you control. Multi-tools like the Abs0lut 0.1 and CYD Module are great for learning on your own equipment.',
        misuse: "I can't help with interfering with networks or devices you don't own. That's illegal in Egypt and most countries and can endanger people. If you're doing authorized lab or coursework testing, I'm happy to explain what each tool is designed for.",
        human: 'To reach a person, sign in and open the Chat page. Your message goes straight to our team.',
        order: 'You can see all your orders and their status on your Profile page after signing in. For anything else, use the Chat page to message our team.',
        compliance: 'Note: this is RF interference test hardware, for authorized, shielded-lab testing and education only.',
        fallback: "I'm not sure I understood that. I can help with products, prices, specs, stock, recommendations, shipping and payment. Here are some popular tools:",
        suggestions: {
            start: ['Show all products', 'Best for beginners?', 'Under 3000 EGP', 'Shipping info'],
            product: (p) => [`Specs of ${p.name}`, `Is ${p.name} in stock?`, 'Compare with another', 'Shipping info'],
            general: ['Show all products', 'Cheapest option', 'Payment methods', 'Talk to a human']
        }
    },
    ar: {
        greeting: 'أهلاً بيك! أنا مساعد Abs0lut T00ls. أقدر أساعدك تلاقي الجهاز المناسب، أقارن بين الأدوات، وأقولك الأسعار والمواصفات والمتوفر، أو أجاوب على أسئلة الشحن والدفع.',
        thanks: 'العفو! تحب أدورلك على حاجة تانية؟',
        help: 'جرّب تسألني:\n- "اعرض كل المنتجات"\n- "بكام Abs0lut 0.1؟"\n- "مواصفات CYD Module"\n- "تنصحني بإيه وأنا مبتدئ؟"\n- "حاجة أقل من 3000 جنيه"\n- "الشحن بيبقى إزاي؟"',
        catalogIntro: (n) => `عندنا حالياً ${iso(String(n), 'ar')} منتج:`,
        catalogEmpty: 'الكتالوج فاضي حالياً، ارجع لنا قريب!',
        priceLine: (p) => `${iso(p.name, 'ar')}: ${money(p.price, 'ar')}`,
        stockLine: (p) => (p.stock <= 0 ? `${iso(p.name, 'ar')} غير متوفر حالياً.` : p.stock <= 5 ? `${iso(p.name, 'ar')}: فاضل ${iso(String(p.stock), 'ar')} بس في المخزون، اطلبه بسرعة.` : `${iso(p.name, 'ar')} متوفر (${iso(String(p.stock), 'ar')} قطعة).`),
        specsIntro: (p) => `أهم مواصفات ${iso(p.name, 'ar')}:`,
        noSpecs: (p) => `مفيش عندي جدول مواصفات تفصيلي لـ ${iso(p.name, 'ar')} لسه. سعره ${money(p.price, 'ar')}.`,
        productSummary: (p) => `سعر ${iso(p.name, 'ar')} هو ${money(p.price, 'ar')}.`,
        whichProduct: 'تقصد أنهي منتج؟ دي شوية منتجات تقدر تسأل عنها:',
        notFound: (q) => `ملقتش منتج اسمه "${iso(q, 'ar')}". دي المنتجات المتاحة:`,
        under: (max, n) => (n ? `دي المنتجات اللي سعرها ${money(max, 'ar')} أو أقل:` : `مفيش منتجات بسعر ${money(max, 'ar')} أو أقل حالياً. دي أرخص الاختيارات عندنا:`),
        cheapest: 'أرخص الأجهزة عندنا:',
        expensive: 'أعلى الأجهزة إمكانيات عندنا:',
        recommend: (p) => `للمبتدئين والطلبة أنصحك تبدأ بـ ${iso(p.name, 'ar')} (${money(p.price, 'ar')}). ده أكتر جهاز متعدد الاستخدامات عندنا، تقدر تتعلم عليه Sub-GHz و NFC و RFID والأشعة تحت الحمراء في جهاز واحد. ولو ميزانيتك أقل، الاختيارات الأرخص تحت كويسة برضه كبداية.`,
        recommendGeneric: 'دي اختيارات كويسة تبدأ بيها:',
        compareIntro: 'مقارنة سريعة:',
        compareNeedTwo: 'قولي اسم المنتجين اللي عايز تقارن بينهم، مثلاً: "قارن Abs0lut 0.1 و CYD Module".',
        shipping: `بنوصّل لكل محافظات مصر. الشحن مجاني للطلبات من ${money(FREE_SHIPPING_THRESHOLD, 'ar')} وأكتر، وأقل من كده مصاريف الشحن ${money(SHIPPING_FEE, 'ar')} ثابتة. أغلب الطلبات بتوصل خلال ٢ لـ ٥ أيام عمل.`,
        payment: 'الدفع كاش عند الاستلام. الأسعار بتتحسب على السيرفر وقت تأكيد الطلب، فهتدفع السعر المعروض بالظبط.',
        warranty: 'كل جهاز بيتختبر قبل الشحن. لو وصلك فيه عيب، ابعتلنا من صفحة الشات خلال ١٤ يوم وهنرتب تصليح أو استبدال.',
        legal: 'أجهزة اختبار الترددات عندنا (Bluetooth jam و signals jam) بتتباع للاختبار المصرّح بيه داخل معامل معزولة، وللتعليم والبحث الأمني بس. استخدامها على شبكات أو أجهزة مش ملكك مخالف للقانون في مصر وأغلب الدول. أما Microphone jam فهو جهاز خصوصية صوتي لحماية محادثاتك إنت في أماكن تحت سيطرتك. والأدوات المتعددة زي Abs0lut 0.1 و CYD Module مناسبة للتعلّم على أجهزتك الشخصية.',
        misuse: 'مقدرش أساعد في التشويش على شبكات أو أجهزة مش ملكك، ده مخالف للقانون في مصر وأغلب الدول وممكن يعرّض ناس للخطر. لو بتعمل اختبار مصرّح بيه في معمل أو لمشروع دراسي، أقدر أشرحلك كل جهاز معمول لإيه.',
        human: 'عشان تكلم حد من الفريق، سجّل دخول وافتح صفحة الشات، ورسالتك هتوصل لفريقنا على طول.',
        order: 'تقدر تشوف كل طلباتك وحالتها من صفحة البروفايل بعد تسجيل الدخول. لأي استفسار تاني ابعتلنا من صفحة الشات.',
        compliance: 'تنبيه: الجهاز ده لاختبار التشويش اللاسلكي داخل معامل معزولة ومصرّح بيها وللتعليم فقط.',
        fallback: 'مش متأكد إني فهمت قصدك. أقدر أساعدك في المنتجات والأسعار والمواصفات والمتوفر والترشيحات والشحن والدفع. دي أكتر الأدوات طلباً:',
        suggestions: {
            start: ['اعرض كل المنتجات', 'أنسب حاجة للمبتدئين؟', 'أقل من 3000 جنيه', 'معلومات الشحن'],
            product: (p) => [`مواصفات ${p.name}`, `هل ${p.name} متوفر؟`, 'قارن بمنتج تاني', 'معلومات الشحن'],
            general: ['اعرض كل المنتجات', 'أرخص اختيار', 'طرق الدفع', 'كلم حد من الفريق']
        }
    }
};

function firstSentence(text) {
    if (!text) return '';
    const m = String(text).match(/^.*?[.!?](\s|$)/);
    return (m ? m[0] : String(text)).trim();
}

// ---------------------------------------------------------------------------
// Product matching
// ---------------------------------------------------------------------------

const isRestricted = (p) => String(p.category || '').includes('jamming');

const productTerms = (p) => {
    const name = normalize(p.name);
    const terms = new Set([name]);
    for (const t of tokenize(name)) if (t.length >= 3 && !STOPWORDS.has(t)) terms.add(t);
    for (const a of PRODUCT_ALIASES[name] || []) terms.add(normalize(a));
    return [...terms].filter(Boolean);
};

// Score every product against the message. Rarer terms (shared by fewer products) score higher,
// and covering more of a product's name wins, so "bluetooth jam" beats the other "jam" products.
const matchProducts = (norm, tokens, products) => {
    const termsByProduct = products.map((p) => ({ p, terms: productTerms(p) }));
    const df = new Map();
    for (const { terms } of termsByProduct) for (const t of terms) df.set(t, (df.get(t) || 0) + 1);

    const scored = [];
    for (const { p, terms } of termsByProduct) {
        let score = 0;
        const hit = new Set();
        for (const t of terms) {
            if (hasPhrase(norm, tokens, t)) {
                score += (t.includes(' ') ? 2 : 1) / (df.get(t) || 1) + 0.5;
                hit.add(t);
            }
        }
        if (score > 0) {
            // Prefer the product whose own name the customer typed most completely.
            const nameTokens = tokenize(normalize(p.name)).filter((t) => t.length >= 3 && !STOPWORDS.has(t));
            const covered = nameTokens.filter((t) => hasPhrase(norm, tokens, t)).length;
            score += nameTokens.length ? covered / nameTokens.length : 0;
            scored.push({ p, score, hit });
        }
    }
    scored.sort((a, b) => b.score - a.score || a.p.name.length - b.p.name.length);
    // Drop products matched only by words a better match already explains
    // ("bluetooth jam" should not also pull in every other "jam" product).
    const kept = [];
    const explained = new Set();
    for (const entry of scored) {
        // ...unless it ties with the best match ("jam products" lists every jam product).
        const tiesTop = kept.length && entry.score >= kept[0].score - 1e-9;
        if (kept.length && !tiesTop && [...entry.hit].every((t) => explained.has(t))) continue;
        kept.push(entry);
        entry.hit.forEach((t) => explained.add(t));
    }
    return kept;
};

const matchCategory = (norm, tokens, products) => {
    const cats = [...new Set(products.map((p) => p.category))];
    for (const c of cats) {
        if ((' ' + norm + ' ').includes(' ' + normalize(c) + ' ')) return c;
        if ((CATEGORY_ALIASES[c] || []).some((a) => hasPhrase(norm, tokens, a))) return c;
    }
    return null;
};

const extractBudget = (norm) => {
    const m = norm.match(/(\d[\d,]*(?:\.\d+)?)\s*(k|الف|ألف)?/);
    if (!m) return null;
    let n = Number(m[1].replace(/,/g, ''));
    if (m[2]) n *= 1000;
    return Number.isFinite(n) && n > 0 ? n : null;
};

const cardFor = (p) => ({
    id: p.id,
    name: p.name,
    price: p.price,
    image: p.image || null,
    stock: Number(p.stock ?? 0),
    category: p.category
});

// ---------------------------------------------------------------------------
// Main entry point
// ---------------------------------------------------------------------------

const reply = (message, { products = [], lang: preferredLang = 'en', context = {} } = {}) => {
    const raw = String(message || '').slice(0, 500);
    const lang = detectLang(raw, preferredLang);
    const T = COPY[lang];
    const norm = normalize(raw);
    const tokens = tokenize(norm);
    const byPrice = [...products].sort((a, b) => a.price - b.price);

    const out = (intent, text, list = [], suggestions = T.suggestions.general, extraContext = {}) => {
        const cards = list.slice(0, MAX_PRODUCTS_IN_REPLY).map(cardFor);
        let body = text;
        if (list.some(isRestricted) && !['legal', 'misuse'].includes(intent)) body += `\n\n${T.compliance}`;
        return {
            lang,
            dir: lang === 'ar' ? 'rtl' : 'ltr',
            intent,
            text: body,
            products: cards,
            suggestions,
            context: { lastProductIds: cards.map((c) => c.id), ...extraContext }
        };
    };

    if (!norm) return out('help', T.help, [], T.suggestions.start);

    const is = (key) => hasAny(norm, tokens, KW[key]);

    // Safety first: refuse operational misuse of RF interference hardware.
    const mentionsJamming = hasAny(norm, tokens, ['jam', 'jammer', 'jamming', 'block', 'disrupt', 'تشويش', 'اشوش', 'جامر', 'اقطع', 'اوقف']);
    if (hasAny(norm, tokens, MISUSE) && (mentionsJamming || /jam|تشويش|اشوش|اقطع/.test(norm))) {
        return out('misuse', T.misuse, [], T.suggestions.general);
    }

    const matches = matchProducts(norm, tokens, products);
    let mentioned = matches.map((m) => m.p);

    // Follow-up questions ("how much is it?", "بكام؟") refer to the last products shown.
    const prevIds = Array.isArray(context.lastProductIds) ? context.lastProductIds.map(Number) : [];
    const previous = prevIds.map((id) => products.find((p) => p.id === id)).filter(Boolean);
    const productIntent = is('price') || is('specs') || is('stock');
    if (!mentioned.length && productIntent && previous.length === 1) mentioned = previous;

    const top = mentioned[0];

    if (is('compare') || (hasPhrase(norm, tokens, 'ولا') && mentioned.length >= 2) || (/(^| )(vs|or)( |$)/.test(norm) && mentioned.length >= 2)) {
        const pair = mentioned.slice(0, 2);
        if (pair.length < 2) return out('compare', T.compareNeedTwo, byPrice.slice(0, 4), T.suggestions.general);
        const lines = pair.map((p) => {
            const specs = Object.entries(p.specs || {}).slice(0, 3).map(([k, v]) => `${k}: ${v}`).join('; ');
            return `- ${T.priceLine(p)}${specs ? ` | ${iso(specs, lang)}` : ''}`;
        });
        return out('compare', `${T.compareIntro}\n${lines.join('\n')}`, pair, T.suggestions.general);
    }

    if (is('legal') || (mentionsJamming && !top && !productIntent)) {
        return out('legal', T.legal, products.filter(isRestricted), T.suggestions.general);
    }

    if (top && is('specs')) {
        const specs = Object.entries(top.specs || {});
        const text = specs.length
            ? `${T.specsIntro(top)}\n${specs.map(([k, v]) => `- ${iso(k, lang)}: ${iso(String(v), lang)}`).join('\n')}`
            : T.noSpecs(top);
        return out('specs', text, [top], T.suggestions.product(top));
    }

    if (top && is('stock')) {
        return out('stock', mentioned.slice(0, 3).map(T.stockLine).join('\n'), mentioned.slice(0, 3), T.suggestions.product(top));
    }

    if (top && is('price')) {
        const list = mentioned.slice(0, 3);
        return out('price', list.map(T.priceLine).join('\n'), list, T.suggestions.product(top));
    }

    // "under 3000", or "budget of 1.5k" / "ميزانيه 2000" (a cheap word plus an amount)
    if (is('under') || is('cheap')) {
        const max = extractBudget(norm);
        if (max) {
            const fits = byPrice.filter((p) => p.price <= max);
            return out('budget', T.under(max, fits.length), fits.length ? fits : byPrice.slice(0, 3), T.suggestions.general);
        }
    }

    if (is('cheap')) return out('budget', T.cheapest, byPrice.slice(0, 3), T.suggestions.general);
    if (is('expensive')) return out('budget', T.expensive, [...byPrice].reverse().slice(0, 3), T.suggestions.general);

    if (is('recommend')) {
        const flagship = products.find((p) => normalize(p.name) === 'abs0lut 0.1') || products.find((p) => !isRestricted(p));
        const cheaper = byPrice.filter((p) => p !== flagship && !isRestricted(p)).slice(0, 2);
        if (flagship) return out('recommend', T.recommend(flagship), [flagship, ...cheaper], T.suggestions.product(flagship));
        return out('recommend', T.recommendGeneric, byPrice.slice(0, 3), T.suggestions.general);
    }

    // Most specific store topics first ("pay cash on delivery" is about payment, not shipping).
    if (is('payment')) return out('payment', T.payment, [], T.suggestions.general);
    if (is('warranty')) return out('warranty', T.warranty, [], T.suggestions.general);
    if (is('order')) return out('order', T.order, [], T.suggestions.general);
    if (is('human')) return out('human', T.human, [], T.suggestions.general);
    if (is('shipping')) return out('shipping', T.shipping, [], T.suggestions.general);

    // A product name on its own -> short summary card.
    if (top) {
        const text = mentioned.length > 1 && matches[0].score === matches[1]?.score
            ? mentioned.slice(0, 3).map(T.priceLine).join('\n')
            : T.productSummary(top);
        return out('product', text, mentioned.slice(0, 3), T.suggestions.product(top));
    }

    // Price / specs / stock question without a product we could identify.
    if (productIntent) {
        return out('clarify', T.whichProduct, byPrice.slice(0, 4), T.suggestions.general);
    }

    const category = matchCategory(norm, tokens, products);
    if (category) {
        const list = products.filter((p) => p.category === category);
        return out('category', `${iso(category, lang)}:\n${list.map(T.priceLine).join('\n')}`, list, T.suggestions.general);
    }

    if (is('catalog')) {
        if (!products.length) return out('catalog', T.catalogEmpty, [], T.suggestions.start);
        return out('catalog', `${T.catalogIntro(products.length)}\n${byPrice.map((p) => `- ${T.priceLine(p)}`).join('\n')}`, byPrice, T.suggestions.general);
    }

    if (is('greeting')) return out('greeting', T.greeting, [], T.suggestions.start);
    if (is('thanks')) return out('thanks', T.thanks, [], T.suggestions.general);
    if (is('help')) return out('help', T.help, [], T.suggestions.start);

    return out('fallback', T.fallback, byPrice.slice(0, 3), T.suggestions.start);
};

const welcome = (lang = 'en') => {
    const l = lang === 'ar' ? 'ar' : 'en';
    return {
        lang: l,
        dir: l === 'ar' ? 'rtl' : 'ltr',
        intent: 'greeting',
        text: COPY[l].greeting,
        products: [],
        suggestions: COPY[l].suggestions.start,
        context: {}
    };
};

module.exports = { reply, welcome, detectLang, normalize };
