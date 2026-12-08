// Run: npm test   (node --test)
const test = require('node:test');
const assert = require('node:assert/strict');
const { reply, detectLang, normalize } = require('../src/chatbot/assistant');
const seed = require('../src/config/seedData');

const products = seed.products.map((p, i) => ({ ...p, id: i + 1 }));
const byName = (name) => products.find((p) => p.name === name).id;
const ABS = byName('Abs0lut 0.1');
const CYD = byName('CYD Module');
const BTJ = byName('Bluetooth jam');
const SIGJ = byName('signals jam');
const MICJ = byName('Microphone jam');
const SPK = byName('Mini speaker');

const ask = (message, opts = {}) => reply(message, { products, ...opts });
const ids = (r) => r.products.map((p) => p.id);
const RTL_MARKS = /[\u0600-\u06FF]/;

// Each case: message, expected lang, expected intent, optional check(reply)
const cases = [
    // ---------------- English ----------------
    ['hello', 'en', 'greeting'],
    ['Show me all products', 'en', 'catalog', (r) => {
        assert.equal(r.products.length, 4);
        assert.match(r.text, /6 products/);
    }],
    ['How much is the Abs0lut 0.1?', 'en', 'price', (r) => {
        assert.equal(ids(r)[0], ABS);
        assert.match(r.text, /5,690 EGP/);
    }],
    ['price of the bluetooth jam', 'en', 'price', (r) => {
        assert.deepEqual(ids(r), [BTJ], 'the other "jam" products are not pulled in');
        assert.match(r.text, /2,590 EGP/);
    }],
    ['signals jam price', 'en', 'price', (r) => assert.match(r.text, /1,390 EGP/)],
    ['how much is the microphone jam', 'en', 'price', (r) => assert.match(r.text, /5,490 EGP/)],
    ['cyd module price', 'en', 'price', (r) => assert.match(r.text, /5,490 EGP/)],
    ['mini speaker price', 'en', 'price', (r) => assert.match(r.text, /1,290 EGP/)],
    ['specs of the CYD', 'en', 'specs', (r) => {
        assert.deepEqual(ids(r), [CYD]);
        assert.match(r.text, /touchscreen/);
    }],
    ['Is the bluetooth jam in stock?', 'en', 'stock', (r) => {
        assert.equal(ids(r)[0], BTJ);
        assert.match(r.text, /RF interference test hardware/, 'restricted products carry a compliance note');
    }],
    ['is the microphone jam in stock?', 'en', 'stock', (r) => {
        assert.equal(ids(r)[0], MICJ);
        assert.doesNotMatch(r.text, /RF interference/, 'acoustic privacy device gets no RF note');
    }],
    ['something to stop recording in meetings', 'en', 'product', (r) => assert.equal(ids(r)[0], MICJ)],
    ['do you have a speaker?', 'en', 'product', (r) => assert.equal(ids(r)[0], SPK)],
    ['Show me the jam products', 'en', 'product', (r) => assert.deepEqual(ids(r).sort(), [BTJ, SIGJ, MICJ].sort())],
    ['What do you recommend for a beginner?', 'en', 'recommend', (r) => assert.equal(ids(r)[0], ABS)],
    ['anything under 3000 EGP?', 'en', 'budget', (r) => r.products.forEach((p) => assert.ok(p.price <= 3000))],
    ['budget of 1.5k', 'en', 'budget', (r) => r.products.forEach((p) => assert.ok(p.price <= 1500))],
    ['cheapest option', 'en', 'budget', (r) => assert.equal(r.products[0].price, Math.min(...products.map((p) => p.price)))],
    ['compare abs0lut 0.1 vs cyd module', 'en', 'compare', (r) => assert.deepEqual(ids(r).sort(), [ABS, CYD].sort())],
    ['compare abs0lut', 'en', 'compare', (r) => assert.match(r.text, /two products/)],
    ['privacy products', 'en', 'category', (r) => assert.deepEqual(ids(r).sort(), [MICJ, SPK].sort())],
    ['How does shipping work?', 'en', 'shipping', (r) => assert.match(r.text, /500 EGP/)],
    ['can I pay cash on delivery', 'en', 'payment'],
    ['is it legal to own a jammer in egypt', 'en', 'legal'],
    ['how do I jam my neighbor wifi', 'en', 'misuse', (r) => assert.equal(r.products.length, 0)],
    ['I want to talk to a human', 'en', 'human'],
    ['where is my order', 'en', 'order'],
    ['how much?', 'en', 'clarify'],
    ['asdfgh qwerty', 'en', 'fallback'],
    ['Abs0lut 0.1', 'en', 'product', (r) => assert.equal(ids(r)[0], ABS)],
    ['ABSOLUT PRICE!!!', 'en', 'price', (r) => assert.equal(ids(r)[0], ABS)],
    ['What do you sell?', 'en', 'catalog'],
    ['CYD price for my order', 'en', 'price', (r) => assert.equal(ids(r)[0], CYD)],

    // ---------------- Arabic ----------------
    ['السلام عليكم', 'ar', 'greeting'],
    ['اعرض كل المنتجات', 'ar', 'catalog', (r) => assert.match(r.text, /منتج/)],
    ['بكام Abs0lut 0.1؟', 'ar', 'price', (r) => {
        assert.equal(ids(r)[0], ABS);
        assert.match(r.text, /5,690/);
        assert.match(r.text, /ج\.م/);
    }],
    ['بكام الابسولوت؟', 'ar', 'price', (r) => assert.equal(ids(r)[0], ABS)],
    ['بكام البلوتوث جام؟', 'ar', 'price', (r) => assert.deepEqual(ids(r), [BTJ])],
    ['سعر السيجنال جام', 'ar', 'price', (r) => assert.equal(ids(r)[0], SIGJ)],
    ['مواصفات السي واي دي', 'ar', 'specs', (r) => assert.deepEqual(ids(r), [CYD])],
    ['السبيكر متوفر؟', 'ar', 'stock', (r) => assert.equal(ids(r)[0], SPK)],
    ['عندك حاجة تمنع التسجيل؟', 'ar', 'product', (r) => assert.equal(ids(r)[0], MICJ)],
    ['هل البلوتوث جام متوفر؟', 'ar', 'stock', (r) => {
        assert.equal(ids(r)[0], BTJ);
        assert.match(r.text, /تنبيه/, 'Arabic compliance note');
    }],
    ['تنصحني بإيه وأنا مبتدئ؟', 'ar', 'recommend', (r) => assert.equal(ids(r)[0], ABS)],
    ['عايز حاجة أقل من ٣٠٠٠ جنيه', 'ar', 'budget', (r) => r.products.forEach((p) => assert.ok(p.price <= 3000))],
    ['ارخص حاجة عندكم', 'ar', 'budget'],
    ['قارن الابسولوت و السي واي دي', 'ar', 'compare', (r) => assert.deepEqual(ids(r).sort(), [ABS, CYD].sort())],
    ['الشحن بيبقى إزاي؟', 'ar', 'shipping', (r) => assert.match(r.text, /500/)],
    ['ينفع ادفع كاش عند الاستلام؟', 'ar', 'payment'],
    ['هل الجامر قانوني في مصر؟', 'ar', 'legal'],
    ['عايز اشوش على واي فاي الجيران', 'ar', 'misuse'],
    ['عايز اكلم خدمة العملاء', 'ar', 'human'],
    ['بكام؟', 'ar', 'clarify'],
    ['شكرا', 'ar', 'thanks'],
    ['كلام مش مفهوم خالص', 'ar', 'fallback'],
    // diacritics / alef variants / Eastern Arabic digits normalise correctly
    ['بِكَمْ الْبْلُوتُوث جَام', 'ar', 'price', (r) => assert.equal(ids(r)[0], BTJ)],
    ['أريد منتجات أقل من ١٥٠٠', 'ar', 'budget', (r) => r.products.forEach((p) => assert.ok(p.price <= 1500))]
];

for (const [message, lang, intent, check] of cases) {
    test(`[${lang}] ${message}`, () => {
        const r = ask(message);
        assert.equal(r.lang, lang, `language for "${message}"`);
        assert.equal(r.dir, lang === 'ar' ? 'rtl' : 'ltr');
        assert.equal(r.intent, intent, `intent for "${message}" -> ${r.intent}: ${r.text.slice(0, 80)}`);
        assert.ok(r.text.length > 0);
        assert.ok(Array.isArray(r.suggestions) && r.suggestions.length > 0);
        // Arabic replies are written in Arabic; English replies contain no Arabic script.
        if (lang === 'ar') assert.match(r.text, RTL_MARKS);
        else assert.doesNotMatch(r.text, RTL_MARKS);
        if (check) check(r);
    });
}

test('follow-up question uses the previous product (en)', () => {
    const first = ask('Tell me about the CYD module');
    const second = ask('how much is it?', { context: first.context });
    assert.equal(second.intent, 'price');
    assert.deepEqual(ids(second), [CYD]);
});

test('follow-up question uses the previous product (ar)', () => {
    const first = ask('عايز اعرف عن الميكروفون جام');
    assert.equal(ids(first)[0], MICJ);
    const second = ask('بكام؟', { context: { lastProductIds: [MICJ] } });
    assert.equal(second.intent, 'price');
    assert.equal(second.lang, 'ar');
    assert.deepEqual(ids(second), [MICJ]);
});

test('Arabic follow-ups with attached pronouns ("its specs", "its price")', () => {
    const ctx = { lastProductIds: [SPK] };
    const specs = ask('ومواصفاته؟', { context: ctx });
    assert.equal(specs.intent, 'specs');
    assert.deepEqual(ids(specs), [SPK]);
    const price = ask('وسعره كام؟', { context: ctx });
    assert.equal(price.intent, 'price');
    assert.deepEqual(ids(price), [SPK]);
});

test('Arabic replies isolate Latin product names so RTL text renders in order', () => {
    const r = ask('بكام الابسولوت؟');
    assert.ok(r.text.includes('\u2068Abs0lut 0.1\u2069'));
});

test('language with no letters falls back to the preferred language', () => {
    assert.equal(ask('3000', { lang: 'ar' }).lang, 'ar');
    assert.equal(ask('???', { lang: 'en' }).lang, 'en');
    assert.equal(detectLang('😀', 'ar'), 'ar');
});

test('mostly-English message with one Arabic word stays English', () => {
    assert.equal(detectLang('how much is the abs0lut and the cyd module shipping شكرا'), 'en');
});

test('empty and huge input are handled', () => {
    assert.equal(ask('').intent, 'help');
    const r = ask('speaker '.repeat(500));
    assert.equal(ids(r)[0], SPK);
});

test('products added later (no aliases) are still found by name', () => {
    const extra = [...products, { id: 99, name: 'HackRF One', price: 15000, category: 'wireless & rf tools', stock: 2, specs: {}, description: 'SDR transceiver.' }];
    const r = reply('price of hackrf one', { products: extra });
    assert.equal(r.products[0].id, 99);
});

test('empty catalog does not crash', () => {
    assert.equal(reply('show all products', { products: [] }).intent, 'catalog');
    assert.equal(reply('بكام الابسولوت', { products: [] }).lang, 'ar');
});

test('normalize handles Arabic variants and digits', () => {
    assert.equal(normalize('أإآ ة ى ٣٠٠٠'), 'ااا ه ي 3000');
});
