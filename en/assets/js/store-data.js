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
      { code: 'ROUTINE', type: 'fixed', value: 8, min: 75, active: true, used: 0 }
    ],
    reviews: [
      { id: 'r1', productId: 'sr-serum-1', product: 'Hyaluronic Acid Hydrating Serum', name: 'Lily Parker', rate: 5, text: 'Light, and it doesn’t pill under cream. The packaging was intact too.', status: 'pending', daysAgo: 1 },
      { id: 'r2', productId: 'sr-lipstick-1', product: 'Long-Wear Matte Lipstick', name: 'Sophie Turner', rate: 4, text: 'The shade matches the photo, it just arrived a little late.', status: 'pending', daysAgo: 2 }
    ],
    messages: [
      { id: 'm1', type: 'contact', name: 'Claire Hughes', phone: '+15550000006', email: 'negin@example.com', subject: 'Choosing a foundation shade', text: 'Hi, which shade is best for medium skin?', daysAgo: 1, read: false }
    ],
    settings: { brand: '', phone: '', email: '', address: '', topbar: '', freeShipping: 100, shippingCost: 12, expressCost: 9 }
  };
  var SAMPLE_ORDERS = [
    { id: '10482', name: 'Maryam Rezaei', phone: '+15550000001', city: 'Springfield', address: '12 Maple Street, Apt 3', postal: '1456789012', items: [{ id: 'sr-serum-1', name: 'Hyaluronic Acid Hydrating Serum', price: 28, qty: 1 }, { id: 'sr-lipstick-1', name: 'Long-Wear Matte Lipstick', variant: 'Dusty rose', price: 14, qty: 2 }], subtotal: 56, discount: 0, shipping: 0, total: 56, payment: 'online', status: 'done', daysAgo: 9, sample: true },
    { id: '10481', name: 'Nora Adams', phone: '+15550000002', city: 'Greenville', address: '21 Park Avenue', postal: '7134567890', items: [{ id: 'sr-sunscreen-1', name: 'Invisible Sunscreen SPF50', price: 28, qty: 2 }], subtotal: 56, discount: 6, coupon: 'ROKH10', shipping: 0, total: 50, payment: 'online', status: 'shipping', daysAgo: 4, sample: true },
    { id: '10480', name: 'Sara Bennett', phone: '+15550000003', city: 'Riverside', address: '5 Orchard Lane', postal: '8134567890', items: [{ id: 'sr-eyeshadow-1', name: 'Nude Eyeshadow Palette, 9 Shades', price: 36, qty: 1 }, { id: 'sr-mascara-1', name: 'Volumizing Mascara', price: 21, qty: 1 }], subtotal: 57, discount: 0, shipping: 9, total: 66, payment: 'installments', status: 'packing', daysAgo: 2, sample: true },
    { id: '10479', name: 'Emma Collins', phone: '+15550000004', city: 'Fairview', address: '12 Garden Boulevard', postal: '9184567890', items: [{ id: 'sr-hair-4', name: 'Seven Herb Hair Oil', price: 28, qty: 1 }], subtotal: 28, discount: 0, shipping: 0, total: 28, payment: 'cod', status: 'new', daysAgo: 1, sample: true },
    { id: '10478', name: 'Paige Morgan', phone: '+15550000005', city: 'Lakewood', address: '40 Liberty Street', postal: '5134567890', items: [{ id: 'sr-cream-3', name: 'Shea Nourishing Night Cream', price: 34, qty: 1 }], subtotal: 34, discount: 0, shipping: 0, total: 34, payment: 'online', status: 'cancelled', daysAgo: 12, sample: true },
    { id: '10477', name: 'Zoe Carter', phone: '+15550000010', city: 'Oakland', address: '1 Sample Street', postal: '1234567890', items: [{ id: 'sr-serum-3', name: 'Niacinamide and Zinc Serum', price: 31, qty: 1 }], subtotal: 31, discount: 0, shipping: 0, total: 31, payment: 'online', status: 'done', daysAgo: 3, sample: true },
    { id: '10476', name: 'Mia Cooper', phone: '+15550000011', city: 'Bayview', address: '2 Sample Street', postal: '1234567890', items: [{ id: 'sr-body-1', name: 'Almond Body Lotion', price: 19, qty: 2 }], subtotal: 38, discount: 0, shipping: 0, total: 38, payment: 'online', status: 'done', daysAgo: 5, sample: true },
    { id: '10475', name: 'Grace Miller', phone: '+15550000012', city: 'Springfield', address: '3 Sample Street', postal: '1234567890', items: [{ id: 'sr-serum-2', name: 'Vitamin C Brightening Serum', price: 42, qty: 3 }], subtotal: 126, discount: 0, shipping: 0, total: 126, payment: 'online', status: 'done', daysAgo: 6, sample: true },
    { id: '10474', name: 'Jasmine Brooks', phone: '+15550000013', city: 'Milton', address: '4 Sample Street', postal: '1234567890', items: [{ id: 'sr-hair-1', name: 'Strengthening Citrus Shampoo', price: 20, qty: 1 }], subtotal: 20, discount: 0, shipping: 0, total: 20, payment: 'online', status: 'done', daysAgo: 7, sample: true },
    { id: '10473', name: 'Ella Hayes', phone: '+15550000014', city: 'Hillcrest', address: '5 Sample Street', postal: '1234567890', items: [{ id: 'sr-sunscreen-2', name: 'Tinted Sunscreen SPF50', price: 25, qty: 2 }], subtotal: 50, discount: 0, shipping: 0, total: 50, payment: 'online', status: 'done', daysAgo: 10, sample: true },
    { id: '10472', name: 'Amy Foster', phone: '+15550000015', city: 'Ashland', address: '6 Sample Street', postal: '1234567890', items: [{ id: 'sr-cream-1', name: 'Ceramide Moisturizer', price: 39, qty: 3 }], subtotal: 117, discount: 0, shipping: 0, total: 117, payment: 'online', status: 'done', daysAgo: 11, sample: true },
    { id: '10471', name: 'Hannah Reed', phone: '+15550000016', city: 'Springfield', address: '7 Sample Street', postal: '1234567890', items: [{ id: 'sr-mask-1', name: 'Green Clay Mask', price: 23, qty: 1 }], subtotal: 23, discount: 0, shipping: 0, total: 23, payment: 'online', status: 'done', daysAgo: 13, sample: true }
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
    STATUS: { new: 'Placed', packing: 'Packing', shipping: 'Shipped', done: 'Delivered', cancelled: 'Cancelled' }
  };
})();
