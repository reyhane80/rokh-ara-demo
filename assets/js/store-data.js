/* ==========================================================================
   داده‌ی مشترک سایت و پنل مدیریت
   --------------------------------------------------------------------------
   هر تغییری که در پنل (admin/index.html) ثبت شود اینجا ذخیره می‌شود و سایت آن را
   از همین‌جا می‌خواند. داده در حافظه‌ی همین مرورگر (localStorage) می‌ماند.

   اتصال به سرور خودتان: کافی است دو تابع read و write را طوری عوض کنید که به‌جای
   localStorage با API شما کار کنند؛ بقیه‌ی سایت و پنل تغییری لازم ندارند.
   ========================================================================== */
window.StoreData = (function () {
  'use strict';
  var KEY = 'mahtab-rokhara-admin';
  var DEFAULTS = {
    products: {},     // تغییرهای محصولات قالب:  { "sr-serum-1": { price: 500000, salePrice: null, … } }
    added: [],        // محصولات تازه‌ای که در پنل ساخته شده‌اند
    orders: null,     // null یعنی سفارش‌های نمونه
    coupons: [
      { code: 'ROKH10', type: 'percent', value: 10, min: 0, active: true, used: 0 },
      { code: 'ROUTINE', type: 'fixed', value: 150000, min: 1500000, active: true, used: 0 }
    ],
    reviews: [
      { id: 'r1', productId: 'sr-serum-1', product: 'سرم آبرسان هیالورونیک اسید', name: 'الناز صادقی', rate: 5, text: 'سبک است و زیر کرم نمی‌ماند. بسته‌بندی هم کامل بود.', status: 'pending', daysAgo: 1 },
      { id: 'r2', productId: 'sr-lipstick-1', product: 'رژ لب مات ماندگار', name: 'شیما یوسفی', rate: 4, text: 'رنگش همان عکس بود، فقط کمی دیرتر رسید.', status: 'pending', daysAgo: 2 }
    ],
    messages: [
      { id: 'm1', type: 'contact', name: 'نگین فرهادی', phone: '09120000006', email: 'negin@example.com', subject: 'انتخاب رنگ کرم‌پودر', text: 'سلام، برای پوست گندمی کدام رنگ مناسب‌تر است؟', daysAgo: 1, read: false }
    ],
    settings: { brand: '', phone: '', email: '', address: '', topbar: '', freeShipping: 2000000, shippingCost: 250000, expressCost: 180000 }
  };
  var SAMPLE_ORDERS = [
    { id: '10482', name: 'مریم رضایی', phone: '09120000001', city: 'تهران', address: 'خیابان ولیعصر، کوچه‌ی بهار، پلاک ۸', postal: '1456789012', items: [{ id: 'sr-serum-1', name: 'سرم آبرسان هیالورونیک اسید', price: 552000, qty: 1 }, { id: 'sr-lipstick-1', name: 'رژ لب مات ماندگار', variant: 'رز خاکی', price: 280000, qty: 2 }], subtotal: 1112000, discount: 0, shipping: 0, total: 1112000, payment: 'online', status: 'done', daysAgo: 9, sample: true },
    { id: '10481', name: 'نرگس احمدی', phone: '09120000002', city: 'شیراز', address: 'بلوار چمران، خیابان نمونه، پلاک ۲۱', postal: '7134567890', items: [{ id: 'sr-sunscreen-1', name: 'ضدآفتاب بی‌رنگ SPF50', price: 560000, qty: 2 }], subtotal: 1120000, discount: 112000, coupon: 'ROKH10', shipping: 0, total: 1008000, payment: 'online', status: 'shipping', daysAgo: 4, sample: true },
    { id: '10480', name: 'سارا موسوی', phone: '09120000003', city: 'اصفهان', address: 'خیابان چهارباغ، کوچه‌ی نمونه، پلاک ۵', postal: '8134567890', items: [{ id: 'sr-eyeshadow-1', name: 'پالت سایه نود ۹ رنگ', price: 712000, qty: 1 }, { id: 'sr-mascara-1', name: 'ریمل حجم‌دهنده', price: 420000, qty: 1 }], subtotal: 1132000, discount: 0, shipping: 180000, total: 1312000, payment: 'installments', status: 'packing', daysAgo: 2, sample: true },
    { id: '10479', name: 'الهام کریمی', phone: '09120000004', city: 'مشهد', address: 'بلوار سجاد، پلاک ۱۲', postal: '9184567890', items: [{ id: 'sr-hair-4', name: 'روغن موی هفت‌گیاه', price: 560000, qty: 1 }], subtotal: 560000, discount: 0, shipping: 0, total: 560000, payment: 'cod', status: 'new', daysAgo: 1, sample: true },
    { id: '10478', name: 'پریسا نوری', phone: '09120000005', city: 'تبریز', address: 'خیابان آزادی، پلاک ۴۰', postal: '5134567890', items: [{ id: 'sr-cream-3', name: 'کرم شب مغذی شی‌باتر', price: 688000, qty: 1 }], subtotal: 688000, discount: 0, shipping: 0, total: 688000, payment: 'online', status: 'cancelled', daysAgo: 12, sample: true },
    { id: '10477', name: 'زهرا کاظمی', phone: '09120000010', city: 'کرج', address: 'خیابان نمونه، پلاک ۱', postal: '1234567890', items: [{ id: 'sr-serum-3', name: 'سرم نیاسینامید و زینک', price: 620000, qty: 1 }], subtotal: 620000, discount: 0, shipping: 0, total: 620000, payment: 'online', status: 'done', daysAgo: 3, sample: true },
    { id: '10476', name: 'مهسا قاسمی', phone: '09120000011', city: 'رشت', address: 'خیابان نمونه، پلاک ۲', postal: '1234567890', items: [{ id: 'sr-body-1', name: 'لوسیون بدن بادام', price: 380000, qty: 2 }], subtotal: 760000, discount: 0, shipping: 0, total: 760000, payment: 'online', status: 'done', daysAgo: 5, sample: true },
    { id: '10475', name: 'فاطمه جعفری', phone: '09120000012', city: 'تهران', address: 'خیابان نمونه، پلاک ۳', postal: '1234567890', items: [{ id: 'sr-serum-2', name: 'سرم روشن‌کننده ویتامین C', price: 840000, qty: 3 }], subtotal: 2520000, discount: 0, shipping: 0, total: 2520000, payment: 'online', status: 'done', daysAgo: 6, sample: true },
    { id: '10474', name: 'یاسمن اکبری', phone: '09120000013', city: 'قم', address: 'خیابان نمونه، پلاک ۴', postal: '1234567890', items: [{ id: 'sr-hair-1', name: 'شامپوی تقویتی مرکبات', price: 390000, qty: 1 }], subtotal: 390000, discount: 0, shipping: 0, total: 390000, payment: 'online', status: 'done', daysAgo: 7, sample: true },
    { id: '10473', name: 'نیلوفر حیدری', phone: '09120000014', city: 'اهواز', address: 'خیابان نمونه، پلاک ۵', postal: '1234567890', items: [{ id: 'sr-sunscreen-2', name: 'ضدآفتاب رنگی SPF50', price: 496000, qty: 2 }], subtotal: 992000, discount: 0, shipping: 0, total: 992000, payment: 'online', status: 'done', daysAgo: 10, sample: true },
    { id: '10472', name: 'سمیرا عباسی', phone: '09120000015', city: 'یزد', address: 'خیابان نمونه، پلاک ۶', postal: '1234567890', items: [{ id: 'sr-cream-1', name: 'کرم مرطوب‌کننده سرامید', price: 780000, qty: 3 }], subtotal: 2340000, discount: 0, shipping: 0, total: 2340000, payment: 'online', status: 'done', daysAgo: 11, sample: true },
    { id: '10471', name: 'هانیه رستمی', phone: '09120000016', city: 'تهران', address: 'خیابان نمونه، پلاک ۷', postal: '1234567890', items: [{ id: 'sr-mask-1', name: 'ماسک خاک رس سبز', price: 460000, qty: 1 }], subtotal: 460000, discount: 0, shipping: 0, total: 460000, payment: 'online', status: 'done', daysAgo: 13, sample: true }
  ];

  function clone(x) { return JSON.parse(JSON.stringify(x)); }

  function read() {
    var saved = {};
    try { saved = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { saved = {}; }
    var d = Object.assign(clone(DEFAULTS), saved);
    d.settings = Object.assign(clone(DEFAULTS.settings), saved.settings || {});
    if (!d.orders) d.orders = clone(SAMPLE_ORDERS);
    // تاریخ داده‌ی نمونه همیشه نسبت به امروز حساب می‌شود
    [d.orders, d.reviews, d.messages].forEach(function (list) {
      list.forEach(function (x) { if (x.daysAgo) { x.date = Date.now() - x.daysAgo * 864e5; delete x.daysAgo; } });
    });
    return d;
  }

  // برمی‌گرداند: true اگر ذخیره شد، false اگر حافظه‌ی مرورگر پر یا بسته باشد
  function write(data) {
    try { localStorage.setItem(KEY, JSON.stringify(data)); return true; } catch (e) { return false; }
  }

  function update(change) {
    var d = read();
    change(d);
    return write(d);
  }

  // محصول قالب به‌اضافه‌ی تغییرهای پنل
  function merge(p, d) {
    var o = (d || read()).products[p.id];
    return o ? Object.assign({}, p, o) : p;
  }

  // نتیجه‌ی کد تخفیف: { ok, amount, message }
  function coupon(code, subtotal) {
    var c = read().coupons.find(function (x) { return x.code === String(code || '').trim().toUpperCase(); });
    if (!c || !c.active) return { ok: false, reason: 'invalid' };
    if (subtotal < (c.min || 0)) return { ok: false, reason: 'min', min: c.min };
    var amount = c.type === 'percent' ? Math.round(subtotal * c.value / 100) : c.value;
    return { ok: true, code: c.code, amount: Math.min(subtotal, amount) };
  }

  return {
    KEY: KEY, read: read, write: write, update: update, merge: merge, coupon: coupon,
    reset: function () { try { localStorage.removeItem(KEY); } catch (e) { /* حافظه در دسترس نیست */ } },
    STATUS: { new: 'ثبت‌شده', packing: 'در حال بسته‌بندی', shipping: 'در حال ارسال', done: 'تحویل داده‌شده', cancelled: 'لغوشده' }
  };
})();
