/* ==========================================================================
   اتصال سایت به پنل مدیریت
   پیش از main.js اجرا می‌شود و تغییرهای ثبت‌شده در پنل (قیمت، موجودی، محصول تازه،
   مشخصات فروشگاه و …) را روی صفحه می‌نشاند. منبع داده: store-data.js
   ========================================================================== */
(function () {
  'use strict';
  var S = window.StoreData;
  if (!S) return;
  var data = S.read();
  var script = document.querySelector('script[src*="js/store-sync.js"]');
  var ASSETS = script ? script.getAttribute('src').split('js/store-sync.js')[0] : 'assets/';
  var LTR = document.documentElement.dir === 'ltr';
  var FA = '۰۱۲۳۴۵۶۷۸۹';
  var fa = function (v) { return LTR ? String(v) : String(v).replace(/\d/g, function (d) { return FA[d]; }); };
  var en = function (v) { return String(v).replace(/[۰-۹]/g, function (d) { return FA.indexOf(d); }); };
  var fmt = function (n) { return new Intl.NumberFormat(LTR ? 'en-US' : 'fa-IR').format(n); };
  var money = function (n) { return '<span class="num">' + fmt(n).split('٬').join('<span class="num-sep">٬</span>') + '</span>'; };
  var esc = function (t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };
  var setText = function (el, t) { if (el && t) el.textContent = t; };
  var icon = function (n) { return '<svg class="icon" aria-hidden="true"><use href="#i-' + n + '"/></svg>'; };
  var UNIT = ' <span class="currency">تومان</span>';
  var added = data.added.filter(function (p) { return !p.hidden; });

  // نشانی صفحه‌ی محصول از روی شناسه؛ محصول تازه‌ی پنل صفحه‌ی مشترک product.html را پر می‌کند
  function url(id) {
    var base = String(id).split('::')[0];
    return base.indexOf('new-') === 0 ? 'product.html?id=' + encodeURIComponent(base) : 'product-' + base.replace(/^sr-/, '') + '.html';
  }
  var final = function (p) { return p.salePrice || p.price; };
  var offText = function (p) { return '٪' + fa(Math.round((1 - p.salePrice / p.price) * 100)); };
  function priceHtml(p) {
    return (p.salePrice ? '<del><span class="sr-only">قیمت قبلی: </span>' + money(p.price) + '</del>' : '') + '<span><span class="price-now">' + money(final(p)) + '</span>' + UNIT + '</span>';
  }

  /* ---------- محصول روی صفحه ---------- */
  function applyTo(el, o) {
    if (o.hidden) {
      if (el.classList.contains('pd-info')) {
        $('main').innerHTML = '<div class="container-site cart-page-empty"><p class="cart-empty-title">این محصول در حال حاضر عرضه نمی‌شود</p><p class="cart-empty-text">محصولات مشابه را در فروشگاه ببینید.</p><a class="btn btn-primary" href="shop.html">رفتن به فروشگاه</a></div>';
      } else {
        (el.closest('.dl-slide, .hs') || el).remove();
      }
      return;
    }
    if (o.name) {
      el.dataset.productName = o.name;
      $$('.p-title a, .c-am-name, .pd-title, .look-name, .dl-title a', el).forEach(function (x) { x.textContent = o.name; });
      $$('[data-wish]', el).forEach(function (b) { b.setAttribute('aria-label', 'افزودن ' + o.name + ' به علاقه‌مندی‌ها'); });
      $$('[data-compare]', el).forEach(function (b) { b.setAttribute('aria-label', 'افزودن ' + o.name + ' به مقایسه'); });
    }
    if (o.image) {
      el.dataset.productImage = o.image;
      $$('.p-media img, .c-am-media img, .dl-arch img, img', el).forEach(function (im, i) { if (i === 0) im.src = o.image; else if (im.classList.contains('p-img-alt')) im.remove(); });
    }
    if (o.price) {
      el.dataset.productPrice = final(o);
      if (el.dataset.priceSort) el.dataset.priceSort = final(o);
      var box = $('.pd-price', el) || $('.price', el);
      if (box) {
        var label = $('.p-price-label', box);
        box.innerHTML = (label ? label.outerHTML : '') + priceHtml(o) + (box.classList.contains('pd-price') && o.salePrice ? '<span class="badge badge-sale">' + offText(o) + ' تخفیف</span>' : '');
      }
      var am = $('.c-am-now', el);
      if (am) {
        am.innerHTML = money(final(o)) + ' <small>تومان</small>';
        $('.c-am-old', el).innerHTML = o.salePrice ? money(o.price) : '';
        $('.c-am-off', el).hidden = !o.salePrice;
        if (o.salePrice) $('.c-am-off', el).textContent = offText(o);
      }
      var look = $('.look-price', el);
      if (look) look.innerHTML = money(final(o)) + UNIT;
      var dl = $('.dl-price', el);
      if (dl) {
        dl.innerHTML = '<p><strong>' + money(final(o)) + '</strong> <span>تومان</span></p>' + (o.salePrice ? '<del>' + money(o.price) + '</del>' : '');
        var off = $('.dl-off', el);
        if (off) { off.hidden = !o.salePrice; if (o.salePrice) off.innerHTML = '<small>تخفیف</small>' + offText(o); }
      }
      var inst = $('[data-installments]', el);
      if (inst) inst.dataset.amount = final(o);
      // نشان تخفیف روی کارت
      if (el.classList.contains('p-card')) {
        var badges = (el.dataset.badges || '').split('|').filter(function (b) { return b && b !== 'sale'; });
        if (o.salePrice) badges.unshift('sale');
        el.dataset.badges = badges.join('|');
        var ul = $('.p-badges', el);
        var sale = ul && $('.badge-sale', ul);
        if (sale && !o.salePrice) sale.remove();
        else if (o.salePrice) {
          if (!ul) { $('.p-media', el).insertAdjacentHTML('beforeend', '<ul role="list" class="p-badges" aria-label="ویژگی‌ها"></ul>'); ul = $('.p-badges', el); }
          if (!sale) { ul.insertAdjacentHTML('afterbegin', '<li class="badge badge-sale"></li>'); sale = $('.badge-sale', ul); }
          sale.textContent = offText(o) + ' تخفیف';
        }
      }
    }
    if (o.short) setText($('.pd-short', el), o.short);
    if (o.outOfStock === true) el.dataset.out = '1';
    if (o.outOfStock === false && el.dataset.out) {
      delete el.dataset.out;
      el.classList.remove('is-out');
      $$('.p-out', el).forEach(function (x) { x.remove(); });
      $$('[data-add-to-cart]', el).forEach(function (b) { b.disabled = false; b.removeAttribute('aria-disabled'); });
    }
  }

  $$('[data-product]').forEach(function (el) {
    var o = data.products[el.dataset.productId];
    if (o) applyTo(el, o);
  });
  // لینک‌های کوچک محصول (مگامنو، اسلایدر و نقطه‌های روی عکس)
  Object.keys(data.products).forEach(function (id) {
    var o = data.products[id];
    $$('a[href="' + url(id) + '"]').forEach(function (a) {
      if (a.closest('[data-product]') && !a.closest('.hs-card')) return;
      var box = a.closest('.hs-card') || a;
      if (o.hidden) { (a.closest('.hs') || a.closest('li') || a).remove(); return; }
      setText($('strong', box), o.name);
      if (o.price && $('em', box)) $('em', box).innerHTML = money(final(o)) + ' <small>تومان</small>';
      if (o.image && $('img', box)) $('img', box).src = o.image;
    });
  });
  // قیمت کل روتین در صفحه‌ی اصلی
  var look = $('.look-total strong');
  if (look && $('.look-list [data-product]')) {
    look.innerHTML = money($$('.look-list [data-product]').reduce(function (s, e) { return s + Number(e.dataset.productPrice); }, 0)) + UNIT;
  }

  /* ---------- محصولات تازه‌ی پنل در فروشگاه ---------- */
  var grid = $('[data-shop-grid]');
  if (grid) {
    var tpl = $('.p-card:not([data-colors])', grid);
    if (tpl) added.slice().reverse().forEach(function (p) {
      var c = tpl.cloneNode(true);
      c.dataset.productId = p.id;
      c.dataset.cat = p.category;
      c.dataset.brand = p.brand || '';
      c.dataset.tags = (p.tags || []).join('|');
      c.dataset.badges = 'new';
      c.dataset.ratingSort = '0';
      c.dataset.priceSort = final(p);
      delete c.dataset.out;
      $$('.p-img-alt, .p-out, .rating, .p-chips', c).forEach(function (x) { x.remove(); });
      var ul = $('.p-badges', c);
      if (ul) ul.innerHTML = '<li class="badge badge-new">جدید</li>';
      $('.p-cat', c).textContent = [p.brand, p.category].filter(Boolean).join(' · ');
      $$('a[href^="product-"]', c).forEach(function (a) { a.href = url(p.id); });
      applyTo(c, p);
      grid.insertBefore(c, grid.firstChild);
      var brands = $('[data-filter="brand"]');
      if (p.brand && brands && !$$('input', brands).some(function (i) { return i.value === p.brand; })) {
        brands.insertAdjacentHTML('beforeend', '<li><label class="filter-check"><input type="checkbox" value="' + esc(p.brand) + '"><span>' + esc(p.brand) + '</span></label></li>');
      }
    });
    var prices = $$('.p-card', grid).map(function (c) { return Number(c.dataset.priceSort); });
    var pf = $('[data-price-filter]');
    if (pf && prices.length) {
      pf.dataset.min = Math.min.apply(null, prices);
      pf.dataset.max = Math.max.apply(null, prices);
      $$('.price-slider', pf).forEach(function (r) { r.min = pf.dataset.min; r.max = pf.dataset.max; });
    }
  }

  /* ---------- داده‌ی جاسازی‌شده (علاقه‌مندی، مقایسه، روتین‌یاب) ---------- */
  function catalog(list) {
    return list.map(function (p) {
      var o = data.products[p.id];
      if (!o) return p;
      var m = Object.assign({}, p, o, { image: p.image });
      if (o.image) m.imageData = o.image;
      if (o.price) { m.finalPrice = final(o); m.displayPrice = o.price; m.displaySale = o.salePrice; }
      return m;
    }).concat(added.map(function (p) { return Object.assign({}, p, { imageData: p.image, finalPrice: final(p), badges: ['new'] }); }))
      .filter(function (p) { return !p.hidden; });
  }
  var embedded = document.getElementById('product-data') || document.getElementById('routine-data');
  if (embedded) {
    try { embedded.textContent = JSON.stringify(catalog(JSON.parse(embedded.textContent))); } catch (e) { /* داده‌ی صفحه خواندنی نیست */ }
  }

  /* ---------- صفحه‌ی محصول تازه ---------- */
  var wanted = new URLSearchParams(location.search).get('id');
  var info = $('.pd-info[data-product]');
  if (info && wanted && wanted.indexOf('new-') === 0) {
    var np = added.find(function (p) { return p.id === wanted; });
    if (!np) applyTo(info, { hidden: true });
    else {
      info.dataset.productId = np.id;
      ['colors', 'hexes', 'sizes', 'soldout', 'out'].forEach(function (k) { delete info.dataset[k]; });
      $$('.pd-option', info).forEach(function (x) { x.remove(); });
      $('.pd-cat', info).textContent = [np.brand, np.category].filter(Boolean).join(' · ');
      $$('.pd-rating', info).forEach(function (x) { x.remove(); });
      applyTo(info, Object.assign({ outOfStock: false }, np, { image: null }));
      if (np.outOfStock) info.dataset.out = '1';
      info.dataset.productImage = np.image;
      $('#pd-main-image').src = np.image;
      $('#pd-main-image').alt = np.name;
      $('.pd-thumbs').remove();
      $('.pd-desc-main p').textContent = np.description || np.short || '';
      var specs = [['دسته', np.category], ['برند', np.brand], ['حجم یا مقدار', np.volume]].filter(function (r) { return r[1]; });
      var hi = $('.pd-highlights');
      if (hi) hi.innerHTML = specs.map(function (r) { return '<li><span>' + r[0] + '</span><strong>' + esc(r[1]) + '</strong></li>'; }).join('');
      $('.pd-specs tbody').innerHTML = specs.map(function (r) { return '<tr><th scope="row">' + r[0] + '</th><td>' + esc(r[1]) + '</td></tr>'; }).join('');
      ['tab-howto', 'panel-howto'].forEach(function (id) { var x = document.getElementById(id); if (x) x.remove(); });
      $$('.pd-rsum, .pd-review, .pd-reviews-more').forEach(function (x) { x.remove(); });
      $('#tab-reviews').innerHTML = icon('star') + ' نظرات';
      document.title = np.name + ' | ' + document.title.split('|').slice(1).join('|').trim();
      setText($('.breadcrumb [aria-current], nav[aria-label] li:last-child [aria-current]'), np.name);
    }
  }
  if (info) {
    // نظرهای تأییدشده در پنل
    var pid = info.dataset.productId;
    var o1 = data.products[pid];
    if (o1 && o1.description) $('.pd-desc-main p').textContent = o1.description;
    var list = $('.pd-reviews');
    data.reviews.filter(function (r) { return r.productId === pid && r.status === 'approved'; }).forEach(function (r) {
      var stars = [1, 2, 3, 4, 5].map(function (n) { return '<svg class="icon' + (n <= r.rate ? '' : ' is-off') + '" aria-hidden="true"><use href="#i-star"/></svg>'; }).join('');
      list.insertAdjacentHTML('afterbegin', '<article class="pd-review"><span class="pd-review-avatar av-tone-1" aria-hidden="true">' + icon('av1') + '</span><div class="pd-review-body"><div class="pd-review-head"><strong>' + esc(r.name) + '</strong><time>' + date(r.date) + '</time></div><span class="pd-stars" aria-hidden="true">' + stars + '</span><p class="pd-review-text">' + esc(r.text) + '</p>' + (r.reply ? '<p class="sv-reply"><strong>پاسخ فروشگاه:</strong> ' + esc(r.reply) + '</p>' : '') + '</div></article>');
    });
    document.addEventListener('mahtab:review', function (e) {
      S.update(function (d) {
        d.reviews.unshift({ id: 'r' + Date.now(), productId: pid, product: info.dataset.productName, name: e.detail.name, rate: e.detail.rate, text: e.detail.text, status: 'pending', date: Date.now() });
      });
    });
    document.addEventListener('mahtab:notify', function (e) {
      S.update(function (d) {
        d.messages.unshift({ id: 'm' + Date.now(), type: 'notify', name: 'درخواست موجود شدن', phone: e.detail.phone, subject: info.dataset.productName, text: 'مشتری می‌خواهد با موجود شدن این محصول خبردار شود.', date: Date.now(), read: false });
      });
    });
  }

  function date(t) { return new Date(t).toLocaleDateString(LTR ? 'en-US' : 'fa-IR', { year: 'numeric', month: 'long', day: 'numeric' }); }

  /* ---------- مشخصات فروشگاه ---------- */
  var st = data.settings;
  var swapText = function (from, to) {
    var walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      var n = walker.currentNode;
      if (n.nodeValue.indexOf(from) >= 0 && !/^(SCRIPT|STYLE)$/.test(n.parentNode.nodeName)) n.nodeValue = n.nodeValue.split(from).join(to);
    }
  };
  var logo = $('.logo-name');
  var oldBrand = logo && logo.textContent.trim();
  if (st.brand && oldBrand && st.brand !== oldBrand) {
    swapText(oldBrand, st.brand);
    document.title = document.title.split(oldBrand).join(st.brand);
    $$('.logo').forEach(function (x) { x.setAttribute('aria-label', x.getAttribute('aria-label').split(oldBrand).join(st.brand)); });
  }
  if (st.phone) $$('a[href^="tel:"]').forEach(function (a) { a.textContent = fa(st.phone); a.href = 'tel:' + en(st.phone).replace(/[^\d+]/g, ''); });
  if (st.email) $$('a[href^="mailto:"]').forEach(function (a) { a.href = 'mailto:' + st.email; if (a.textContent.indexOf('@') > 0) a.textContent = st.email; });
  if (st.address) setText($('.footer-contact li:nth-child(3) span'), st.address);
  if (st.topbar) $$('.topbar-group').forEach(function (g) { setText($('li', g).lastChild.nodeType === 3 ? { set textContent(t) { $('li', g).lastChild.nodeValue = t; } } : $('li', g), st.topbar); });
  if (st.freeShipping !== 2000000 && !LTR) {
    var short = st.freeShipping % 1e6 === 0 ? fa(st.freeShipping / 1e6) + ' میلیون' : fmt(st.freeShipping);
    swapText('۲ میلیون', short);
  }

  /* ---------- پیام‌های فرم تماس ---------- */
  var contact = $('[data-contact-form]');
  if (contact) contact.addEventListener('mahtab:valid-submit', function () {
    var f = new FormData(contact);
    S.update(function (d) {
      d.messages.unshift({ id: 'm' + Date.now(), type: 'contact', name: f.get('name'), phone: f.get('phone'), email: f.get('email'), subject: f.get('subject'), text: f.get('message'), date: Date.now(), read: false });
    });
  });

  /* ---------- سفارش‌های مشتری ---------- */
  var CLS = { new: 'is-shipping', packing: 'is-shipping', shipping: 'is-shipping', done: 'is-done', cancelled: 'is-cancelled' };
  var mine = data.orders.filter(function (o) { return !o.sample || o.phone === '09120000001'; });
  var status = function (o) { return '<span class="order-status ' + CLS[o.status] + '">' + S.STATUS[o.status] + '</span>'; };
  var link = function (o) { return 'account-order.html?id=' + o.id; };
  var table = $('.order-table tbody');
  if (table) {
    var wide = $$('.order-table thead th').length === 6;
    table.innerHTML = mine.slice(0, wide ? 50 : 3).map(function (o) {
      var count = o.items.reduce(function (s, i) { return s + i.qty; }, 0);
      return '<tr><td><a href="' + link(o) + '">#' + fa(o.id) + '</a></td><td>' + date(o.date) + '</td>' + (wide ? '<td>' + fa(count) + ' کالا</td>' : '') + '<td>' + status(o) + '</td><td>' + money(o.total) + UNIT + '</td><td><a href="' + link(o) + '">جزئیات ' + icon('arrow') + '</a></td></tr>';
    }).join('');
    setText($('.account-stat--clay .account-stat-num'), fa(mine.length));
  }
  var head = $('.order-head');
  if (head) {
    var id = new URLSearchParams(location.search).get('id') || '10482';
    var ord = mine.find(function (o) { return o.id === id; });
    if (!ord) {
      $('.account-content').innerHTML = '<h1 class="section-title">سفارش پیدا نشد</h1><p class="account-lead">این شماره در سفارش‌های شما نیست.</p><a class="btn btn-primary" href="account-orders.html">سفارش‌های من</a>';
    } else {
      document.title = document.title.replace(/#[\d۰-۹]+/, '#' + fa(ord.id));
      $$('.breadcrumb li:last-child span, .breadcrumb [aria-current]').forEach(function (x) { x.textContent = 'سفارش #' + fa(ord.id); });
      $('.section-title', head).textContent = 'سفارش #' + fa(ord.id);
      $('.account-lead', head).textContent = 'ثبت‌شده در ' + date(ord.date);
      $('.order-status', head).outerHTML = status(ord);
      var step = { new: 1, packing: 2, shipping: 3, done: 4, cancelled: 1 }[ord.status];
      $$('.order-timeline li').forEach(function (li, i) { li.classList.toggle('is-done', i < step); var t = $('time', li); if (t) t.textContent = i === 0 ? date(ord.date) : ''; });
      $('.order-items').innerHTML = ord.items.map(function (i) {
        var known = data.added.concat((window.STORE_PRODUCTS || []).map(function (p) { return S.merge(p, data); })).find(function (p) { return p.id === i.id; });
        var img = known ? known.image : ASSETS + 'images/favicon-rokhara.svg';
        return '<li class="order-item"><img src="' + esc(img) + '" alt="" width="80" height="80"><div class="order-item-info"><a href="' + url(i.id) + '">' + esc(i.name) + '</a><p>' + (i.variant ? 'رنگ: ' + esc(i.variant) + ' · ' : '') + 'تعداد: ' + fa(i.qty) + '</p></div><p class="order-item-price">' + money(i.price * i.qty) + UNIT + '</p></li>';
      }).join('');
      $('.order-address').innerHTML = esc(ord.name) + '<br>' + esc(ord.city) + '، ' + esc(ord.address) + '<br>کد پستی ' + fa(ord.postal || '') + '<br><span dir="ltr">' + fa(ord.phone) + '</span>';
      var pay = $('.order-pay-method');
      if (pay) pay.lastChild.nodeValue = ' ' + ({ online: 'پرداخت با کارت بانکی', cod: 'پرداخت در محل', installments: 'پرداخت اقساطی' }[ord.payment] || '');
      var sum = $('.order-aside .order-summary');
      if (sum) sum.innerHTML = '<div><dt>جمع کالاها</dt><dd>' + money(ord.subtotal) + UNIT + '</dd></div>' + (ord.discount ? '<div><dt>تخفیف</dt><dd>' + money(ord.discount) + UNIT + '</dd></div>' : '') + '<div><dt>هزینه‌ی ارسال</dt><dd>' + (ord.shipping ? money(ord.shipping) + UNIT : 'رایگان') + '</dd></div><div class="order-summary-total"><dt>مبلغ نهایی</dt><dd>' + money(ord.total) + UNIT + '</dd></div>';
    }
  }
  var track = document.getElementById('tr-num');
  if (track) track.form.addEventListener('mahtab:valid-submit', function (e) {
    e.stopImmediatePropagation();
    var phone = en($('[data-phone]', track.form).value).replace(/[\s-]/g, '');
    var found = S.read().orders.find(function (o) { return o.id === en(track.value).replace(/\D/g, '') && o.phone === phone; });
    var out = $('.sv-track') || document.createElement('div');
    out.className = 'sv-track';
    out.setAttribute('role', 'status');
    out.innerHTML = found ? '<p>سفارش <strong>#' + fa(found.id) + '</strong> ' + status(found) + '</p><p>ثبت‌شده در ' + date(found.date) + ' · ' + money(found.total) + UNIT + '</p>' : '<p>سفارشی با این شماره و موبایل پیدا نشد. هر دو را دوباره بررسی کنید.</p>';
    track.form.after(out);
  });

  /* ---------- ابزارهایی که main.js صدا می‌زند ---------- */
  window.StoreSync = {
    url: url,
    catalog: catalog,
    search: function (list) {
      return list.map(function (i) {
        var o = data.products['sr-' + i.u.replace(/^product-|\.html$/g, '')];
        if (!o) return i;
        if (o.hidden) return null;
        return Object.assign({}, i, o.name ? { n: o.name } : {}, o.price ? { p: final(o), o: o.salePrice ? o.price : 0 } : {}, o.image ? { img: o.image } : {});
      }).filter(Boolean).concat(added.map(function (p) { return { n: p.name, c: p.category, b: p.brand || '', k: '', p: final(p), o: p.salePrice ? p.price : 0, img: p.image, u: url(p.id) }; }));
    },
    // ثبت سفارش؛ شماره‌ی سفارش را برمی‌گرداند
    order: function (o) {
      var d = S.read();
      var number = String(d.orders.reduce(function (m, x) { return Math.max(m, Number(x.id)); }, 10482) + 1);
      d.orders.unshift(Object.assign({ id: number, date: Date.now(), status: 'new' }, o));
      // کم کردن موجودی محصول‌هایی که تعداد دارند
      o.items.forEach(function (i) {
        var p = d.added.find(function (x) { return x.id === i.id; }) || d.products[i.id];
        if (p && p.stock) { p.stock = Math.max(0, p.stock - i.qty); p.outOfStock = p.stock === 0; }
      });
      if (o.coupon) d.coupons.forEach(function (c) { if (c.code === o.coupon) c.used = (c.used || 0) + 1; });
      S.write(d);
      return number;
    }
  };

  /* ---------- روتین‌یاب ---------- */
  var STEPS = {
    am: [['cleanser', 'پاک‌سازی'], ['serum', 'سرم'], ['cream', 'مرطوب‌کننده'], ['sunscreen', 'محافظت']],
    pm: [['cleanser', 'پاک‌سازی'], ['serum', 'سرم'], ['cream', 'مرطوب‌کننده'], ['mask', 'مراقبت هفتگی']]
  };
  function pickRoutine(items, skin, time, max) {
    return STEPS[time].map(function (s) {
      var pool = items.filter(function (p) { return (p.tags || []).indexOf(s[0]) >= 0 && !p.outOfStock; });
      // اول هماهنگی با نوع پوست، بعد بودجه، بعد اختصاصی‌بودن برای همان پوست و امتیاز؛ محصول شب و لایه‌بردار برای صبح پیشنهاد نمی‌شود
      var score = function (p) {
        var skins = p.tags.filter(function (t) { return t.indexOf('skin-') === 0; });
        var night = time === 'pm' && /شب/.test(p.name) ? 1 : time === 'am' && /شب|لایه‌بردار/.test(p.name) ? -2 : 0;
        return (skins.indexOf(skin) >= 0 ? 100 : 0) + (!max || p.finalPrice <= max ? 40 : 0) + (skins.length === 1 ? 5 : 0) + night * 6 + (p.rating || 0);
      };
      var best = pool.sort(function (a, b) { return score(b) - score(a); })[0];
      return best && { p: best, step: s[1] };
    }).filter(Boolean);
  }
  var routineItems = function () { try { return JSON.parse(embedded.textContent); } catch (e) { return []; } };
  var routineImage = function (p) { return p.imageData || ASSETS + 'images/rokhara/products/' + p.image + '.' + p.imageExt; };

  var form = $('[data-routine-form]');
  if (form) {
    var items = routineItems();
    // انتخاب‌هایی که از کادر صفحه‌ی اصلی آمده‌اند: ?skin=skin-oily&time=pm
    var asked = new URLSearchParams(location.search);
    [['q1', 'skin'], ['q2', 'time']].forEach(function (x) {
      $$('input[name="' + x[0] + '"]', form).forEach(function (r) { if (r.value === asked.get(x[1])) r.checked = true; });
    });
    var result = $('[data-routine-result]');
    var show = function () {
      var f = new FormData(form), skin = f.get('q1'), max = Number(f.get('q3'));
      var picks = pickRoutine(items, skin, f.get('q2'), max);
      result.innerHTML = picks.map(function (x, i) {
        var p = x.p, img = routineImage(p);
        var color = p.colors && p.colors.length ? p.colors[0].name : '';
        return '<li class="look-item" data-product data-product-id="' + p.id + '" data-product-name="' + esc(p.name) + '" data-product-price="' + p.finalPrice + '" data-product-image="' + esc(img) + '"' + (color ? ' data-product-variant="' + esc(color) + '"' : '') + '><span class="look-num" aria-hidden="true">' + fa(i + 1) + '</span><img src="' + esc(img) + '" alt="" width="72" height="96"><span class="look-info"><small>' + x.step + '</small><a class="look-name" href="' + url(p.id) + '">' + esc(p.name) + '</a><span class="look-price">' + money(p.finalPrice) + UNIT + '</span></span><button type="button" class="icon-btn look-add" data-add-to-cart aria-label="افزودن ' + esc(p.name) + ' به سبد">' + icon('plus') + '</button></li>';
      }).join('');
      $('[data-routine-total]').innerHTML = money(picks.reduce(function (s, x) { return s + x.p.finalPrice; }, 0)) + UNIT;
      if (window.Mahtab) window.Mahtab.bindAddToCart(result);
    };
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      show();
      var t = document.getElementById('sv-result-title');
      t.focus({ preventScroll: true });
      t.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    });
    $('[data-routine-add]').addEventListener('click', function () { $$('[data-add-to-cart]', result).forEach(function (b) { b.click(); }); });
    show();
  }

  /* ---------- کادر روتین‌یاب در صفحه‌ی اصلی ---------- */
  var mini = $('[data-routine-mini]');
  if (mini && embedded) {
    var pool = routineItems(), shelf = $('[data-rq-list]', mini), page = $('[data-rq-go]', mini), pageUrl = page.getAttribute('href');
    var fill = function () {
      var skin = $('input[name="rq-skin"]:checked', mini).value, time = $('input[name="rq-time"]:checked', mini).value;
      var picks = pickRoutine(pool, skin, time, 0);
      mini.dataset.time = time;
      picks.forEach(function (x, i) {
        var old = shelf.children[i];
        if (old && old.dataset.id === x.p.id) return; // محصولی که عوض نشده سر جایش می‌ماند
        var li = document.createElement('li');
        li.dataset.id = x.p.id;
        li.style.setProperty('--i', i);
        li.innerHTML = '<a href="' + url(x.p.id) + '"><span class="rq-pic"><img src="' + esc(routineImage(x.p)) + '" alt="" width="720" height="960"></span><small>' + fa(i + 1) + '. ' + x.step + '</small><strong>' + esc(x.p.name) + '</strong></a>';
        if (old) shelf.replaceChild(li, old); else shelf.appendChild(li);
      });
      $('[data-rq-total]', mini).innerHTML = money(picks.reduce(function (n, x) { return n + x.p.finalPrice; }, 0)) + UNIT;
      page.href = pageUrl + '?skin=' + skin + '&time=' + time;
    };
    mini.addEventListener('change', fill);
    mini.addEventListener('submit', function (e) { e.preventDefault(); location.href = page.href; });
    fill();
  }
})();
