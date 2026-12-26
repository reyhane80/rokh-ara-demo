/* ==========================================================================
   پنل مدیریت فروشگاه
   داده از store-data.js خوانده و همان‌جا نوشته می‌شود؛ سایت همان داده را نشان می‌دهد.
   فهرست محصولات قالب در store-products.js است.

   توجه: این پنل در مرورگر کار می‌کند و ورود با رمز ندارد. پیش از استفاده‌ی واقعی،
   store-data.js را به سرور وصل کنید و پوشه‌ی admin را پشت ورود سرور بگذارید.
   ========================================================================== */
(function () {
  'use strict';
  var S = window.StoreData;
  var BASE = window.STORE_PRODUCTS || [];
  var LTR = document.documentElement.dir === 'ltr';
  var main = document.getElementById('ad-main');
  var dialog = document.getElementById('ad-dialog');
  var side = document.getElementById('ad-side');
  var veil = document.querySelector('.ad-veil');
  var state = { products: { q: '', cat: '', status: '', page: 1 }, orders: { q: '', status: '' }, reviews: 'pending' };
  var PER_PAGE = 12;
  var CATS = [['skincare', 'Skincare'], ['makeup', 'Makeup'], ['haircare', 'Hair care'], ['body', 'Body care']];
  var SKINS = [['skin-dry', 'Dry'], ['skin-oily', 'Oily'], ['skin-combo', 'Combination'], ['skin-sensitive', 'Sensitive'], ['skin-normal', 'Regular']];
  var PAY = { online: 'Online payment', cod: 'Cash on delivery', card: 'Bank transfer', installments: 'Pay in installments' };
  var TAG = { new: 'is-new', packing: 'is-go', shipping: 'is-go', done: 'is-ok', cancelled: 'is-off' };

  /* ---------- ابزار ---------- */
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var num = function (n) { return new Intl.NumberFormat(LTR ? 'en-US' : 'fa-IR').format(n || 0); };
  var fa = function (t) { return LTR ? String(t) : String(t).replace(/\d/g, function (d) { return '۰۱۲۳۴۵۶۷۸۹'[d]; }); };
  var en = function (t) { return String(t || '').replace(/[۰-۹]/g, function (d) { return '۰۱۲۳۴۵۶۷۸۹'.indexOf(d); }).replace(/[٠-٩]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(d); }); };
  var digits = function (t) { var d = en(t).replace(/[^\d]/g, ''); return d ? Number(d) : null; };
  var money = function (n) { return '$' + num(n); };
  var short = function (n) { return '$' + num(n); };
  var esc = function (t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var icon = function (n) { return '<svg class="icon" aria-hidden="true"><use href="#i-' + n + '"/></svg>'; };
  var date = function (t, o) { return new Date(t).toLocaleDateString(LTR ? 'en-US' : 'fa-IR', o || { year: 'numeric', month: 'long', day: 'numeric' }); };
  var norm = function (t) { return en(t).toLowerCase().replace(/ي/g, 'ی').replace(/ك/g, 'ک').replace(/\u200c/g, ' ').trim(); };
  var tag = function (cls, text) { return '<span class="ad-tag ' + cls + '">' + text + '</span>'; };
  var status = function (s) { return tag(TAG[s], S.STATUS[s]); };
  var empty = function (ic, text) { return '<div class="ad-empty">' + icon(ic) + '<p>' + text + '</p></div>'; };
  var options = function (list, sel) { return list.map(function (o) { return '<option value="' + esc(o[0]) + '"' + (o[0] === sel ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join(''); };
  var src = function (img) { return !img || /^(data:|\.\.\/)/.test(img) ? img || '' : '../' + img; };

  var toastTimer;
  function toast(text) {
    var t = $('#ad-toast');
    t.textContent = text;
    t.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove('is-on'); }, 2800);
  }
  // ذخیره؛ اگر حافظه‌ی مرورگر پر باشد به کاربر گفته می‌شود و false برمی‌گردد
  function save(change, message) {
    if (S.update(change)) { toast(message || 'Saved'); counts(); return true; }
    toast('Not saved. The browser storage is full. Use smaller photos.');
    return false;
  }

  function products() {
    var d = S.read();
    return d.added.map(function (p) { return Object.assign({ isNew: true }, p); }).concat(BASE.map(function (p) { return S.merge(p, d); }));
  }
  var find = function (id) { return products().find(function (p) { return p.id === id; }); };
  function patchProduct(d, id, values) {
    var own = d.added.find(function (p) { return p.id === id; });
    if (own) Object.assign(own, values);
    else d.products[id] = Object.assign({}, d.products[id], values);
  }

  function openDialog(title, body, small) {
    dialog.className = 'ad-dialog' + (small ? ' ad-dialog--sm' : '');
    dialog.innerHTML = '<header><h2 id="ad-dialog-title">' + title + '</h2><button type="button" class="ad-icon-btn" data-close aria-label="Close">' + icon('close') + '</button></header>' + body;
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
  }
  function confirmBox(title, text, label, done) {
    openDialog(title, '<p>' + text + '</p><p class="ad-tools"><button type="button" class="ad-btn ad-btn--danger" data-yes>' + label + '</button><button type="button" class="ad-btn ad-btn--line" data-close>Cancel</button></p>', true);
    $('[data-yes]', dialog).addEventListener('click', function () { dialog.close(); done(); });
  }

  /* ---------- پیشخوان ---------- */
  function dashboard() {
    var d = S.read(), all = products();
    var paid = d.orders.filter(function (o) { return o.status !== 'cancelled'; });
    var today = new Date(); today.setHours(0, 0, 0, 0);
    var days = [];
    for (var i = 13; i >= 0; i--) {
      var from = new Date(today); from.setDate(from.getDate() - i);
      var to = new Date(from); to.setDate(to.getDate() + 1);
      var list = paid.filter(function (o) { return o.date >= from.getTime() && o.date < to.getTime(); });
      days.push({ t: from.getTime(), total: list.reduce(function (s, o) { return s + o.total; }, 0), n: list.length });
    }
    var sum = days.reduce(function (s, x) { return s + x.total; }, 0);
    var max = Math.max.apply(null, days.map(function (x) { return x.total; }));
    var unit = Math.pow(10, Math.floor(Math.log10(max || 1)));
    var top = [1, 2, 4, 5, 10].map(function (k) { return k * unit; }).find(function (k) { return k >= max; }) || 1;
    var out = all.filter(function (p) { return p.outOfStock && !p.hidden; });
    var kpi = function (href, label, value, note) { return '<a class="ad-kpi" href="' + href + '"><small>' + label + '</small><strong>' + value + '</strong><small>' + note + '</small></a>'; };
    var fresh = d.orders.filter(function (o) { return o.status === 'new'; }).length;
    var waiting = d.reviews.filter(function (r) { return r.status === 'pending'; }).length;
    main.innerHTML = '<section class="ad-kpis" aria-label="Summary">' +
      kpi('#orders', 'Sales, last 14 days', short(sum), 'cancelled orders excluded') +
      kpi('#orders', 'New orders', num(fresh), 'Waiting to be packed') +
      kpi('#products', 'Out of stock products', num(out.length), 'of ' + num(all.length) + ' products') +
      kpi('#reviews', 'Reviews to approve', num(waiting), 'Not shown on site') + '</section>' +
      '<div class="ad-grid2"><section class="ad-card ad-chart"><header><h2>Daily sales</h2><span class="ad-muted">$, cancelled orders excluded</span></header>' +
      '<div class="ad-plot">' + [1, .5].map(function (k) { return '<div class="ad-gl" style="top:' + (1 - k) * 100 + '%"><span>' + short(top * k) + '</span></div>'; }).join('') +
      days.map(function (x) { var text = date(x.t, { month: 'long', day: 'numeric' }) + ': ' + money(x.total) + ', ' + num(x.n) + ' orders'; return '<button type="button" class="ad-bar" aria-label="' + text + '"><i style="height:' + x.total / top * 100 + '%"></i><span class="ad-tip" aria-hidden="true">' + text + '</span></button>'; }).join('') +
      '</div><div class="ad-x" aria-hidden="true">' + days.map(function (x) { return '<span>' + date(x.t, { day: 'numeric' }) + '</span>'; }).join('') + '</div>' +
      '<details><summary>View the numbers in a table</summary><table class="ad-table"><thead><tr><th scope="col">Day</th><th scope="col">Order</th><th scope="col">Sales</th></tr></thead><tbody>' + days.map(function (x) { return '<tr><td>' + date(x.t) + '</td><td>' + num(x.n) + '</td><td>' + money(x.total) + '</td></tr>'; }).join('') + '</tbody></table></details></section>' +
      '<section class="ad-card"><header><h2>Order status</h2></header><ul class="ad-rows">' + Object.keys(S.STATUS).map(function (k) {
        var n = d.orders.filter(function (o) { return o.status === k; }).length;
        return '<li><a href="#orders" data-go-status="' + k + '"><span>' + S.STATUS[k] + '</span><strong>' + num(n) + '</strong><span class="ad-meter"><i style="width:' + (d.orders.length ? n / d.orders.length * 100 : 0) + '%"></i></span></a></li>';
      }).join('') + '</ul></section></div>' +
      '<section class="ad-card"><header><h2>Latest orders</h2><a class="ad-more" href="#orders">All orders</a></header>' + orderTable(d.orders.slice().sort(function (a, b) { return b.date - a.date; }).slice(0, 5)) + '</section>';
  }

  /* ---------- سفارش‌ها ---------- */
  function orderTable(list) {
    if (!list.length) return empty('bag', 'No orders match this search.');
    return '<table class="ad-table ad-table--cards"><thead><tr><th scope="col">Number</th><th scope="col">Customer</th><th scope="col">Date</th><th scope="col">Amount</th><th scope="col">Status</th></tr></thead><tbody>' + list.map(function (o) {
      return '<tr><td data-l="Number"><button type="button" class="ad-link" data-order="' + esc(o.id) + '">#' + fa(esc(o.id)) + '</button></td><td data-l="Customer">' + esc(o.name) + '</td><td data-l="Date" class="ad-nw">' + date(o.date) + '</td><td data-l="Amount" class="ad-nw">' + money(o.total) + '</td><td class="ad-full">' + status(o.status) + '</td></tr>';
    }).join('') + '</tbody></table>';
  }
  function orders() {
    var f = state.orders;
    main.innerHTML = '<section class="ad-card"><div class="ad-tools"><input class="ad-input" type="search" data-q placeholder="Order number, name or phone" aria-label="Search orders" value="' + esc(f.q) + '"><select class="ad-input" data-status aria-label="Order status">' + options([['', 'All statuses']].concat(Object.keys(S.STATUS).map(function (k) { return [k, S.STATUS[k]]; })), f.status) + '</select></div></section><section class="ad-card" data-list></section>';
    var draw = function () {
      var q = norm(f.q).replace('#', '');
      $('[data-list]').innerHTML = orderTable(S.read().orders.filter(function (o) {
        return (!f.status || o.status === f.status) && (!q || norm(o.id + ' ' + o.name + ' ' + o.phone).indexOf(q) >= 0);
      }).sort(function (a, b) { return b.date - a.date; }));
    };
    $('[data-q]').addEventListener('input', function () { f.q = this.value; draw(); });
    $('[data-status]').addEventListener('change', function () { f.status = this.value; draw(); });
    draw();
  }
  function orderBox(id) {
    var o = S.read().orders.find(function (x) { return x.id === id; });
    if (!o) return;
    openDialog('Order #' + fa(esc(o.id)), '<div class="ad-form"><div class="ad-field"><label for="o-status">Status</label><select class="ad-input" id="o-status">' + options(Object.keys(S.STATUS).map(function (k) { return [k, S.STATUS[k]]; }), o.status) + '</select></div><div class="ad-field"><span>Payment</span><p>' + (PAY[o.payment] || esc(o.payment)) + '</p></div><div class="ad-field"><span>Recipient</span><p>' + esc(o.name) + '<br><bdi>' + fa(esc(o.phone)) + '</bdi></p></div><div class="ad-field"><span>Address</span><p>' + esc(o.city) + ', ' + esc(o.address) + '<br>ZIP ' + fa(esc(o.postal || '—')) + '</p></div></div>' +
      '<table class="ad-table"><thead><tr><th scope="col">Item</th><th scope="col">Quantity</th><th scope="col">Amount</th></tr></thead><tbody>' + o.items.map(function (i) { return '<tr><td>' + esc(i.name) + (i.variant ? '<br><small class="ad-muted">' + esc(i.variant) + '</small>' : '') + '</td><td>' + num(i.qty) + '</td><td class="ad-nw">' + money(i.price * i.qty) + '</td></tr>'; }).join('') + '</tbody></table>' +
      '<dl class="ad-sum"><div><dt>Subtotal</dt><dd>' + money(o.subtotal) + '</dd></div>' + (o.discount ? '<div><dt>Discount ' + esc(o.coupon || '') + '</dt><dd>' + money(o.discount) + '</dd></div>' : '') + '<div><dt>Shipping</dt><dd>' + (o.shipping ? money(o.shipping) : 'Free') + '</dd></div><div><dt>Total</dt><dd>' + money(o.total) + '</dd></div></dl><p class="ad-tools"><button type="button" class="ad-btn ad-btn--line" data-print>Print invoice</button></p>');
    $('#o-status').addEventListener('change', function () {
      var v = this.value;
      save(function (d) { d.orders.find(function (x) { return x.id === id; }).status = v; }, 'Order status updated');
      render();
    });
    $('[data-print]', dialog).addEventListener('click', function () { window.print(); });
  }

  /* ---------- محصولات ---------- */
  function productList() {
    var f = state.products;
    main.innerHTML = '<section class="ad-card"><div class="ad-tools"><input class="ad-input" type="search" data-q placeholder="Product name or brand" aria-label="Search products" value="' + esc(f.q) + '"><select class="ad-input" data-cat aria-label="Category">' + options([['', 'All categories']].concat(CATS), f.cat) + '</select><select class="ad-input" data-status aria-label="Status">' + options([['', 'All'], ['out', 'Out of stock'], ['sale', 'On sale'], ['hidden', 'Hidden'], ['new', 'Created in the panel']], f.status) + '</select><button type="button" class="ad-btn" data-edit="">' + icon('plus') + 'New product</button></div></section><section class="ad-card" data-list></section>';
    $('[data-q]').addEventListener('input', function () { f.q = this.value; f.page = 1; drawProducts(); });
    $('[data-cat]').addEventListener('change', function () { f.cat = this.value; f.page = 1; drawProducts(); });
    $('[data-status]').addEventListener('change', function () { f.status = this.value; f.page = 1; drawProducts(); });
    drawProducts();
  }
  function drawProducts() {
    var f = state.products, q = norm(f.q);
    var list = products().filter(function (p) {
      if (q && norm(p.name + ' ' + (p.brand || '') + ' ' + p.category).indexOf(q) < 0) return false;
      if (f.cat && (p.tags || []).indexOf(f.cat) < 0) return false;
      return f.status === 'out' ? p.outOfStock : f.status === 'sale' ? p.salePrice : f.status === 'hidden' ? p.hidden : f.status === 'new' ? p.isNew : true;
    });
    var pages = Math.max(1, Math.ceil(list.length / PER_PAGE));
    f.page = Math.min(f.page, pages);
    $('[data-list]').innerHTML = !list.length ? empty('box', 'No products match this search.') : '<table class="ad-table ad-table--cards"><thead><tr><th scope="col">Product</th><th scope="col">Price</th><th scope="col">In stock</th><th scope="col">Status</th><th scope="col"><span class="sr-only">Actions</span></th></tr></thead><tbody>' + list.slice((f.page - 1) * PER_PAGE, f.page * PER_PAGE).map(function (p) {
      return '<tr><td class="ad-full"><div class="ad-prod"><img src="' + esc(src(p.image)) + '" alt="" loading="lazy" width="48" height="60"><span><strong>' + esc(p.name) + '</strong><small>' + esc([p.brand, p.category].filter(Boolean).join(', ')) + '</small></span></div></td>' +
        '<td data-l="Price" class="ad-nw">' + (p.salePrice ? '<del>' + money(p.price) + '</del> ' : '') + money(p.salePrice || p.price) + '</td>' +
        '<td><label class="ad-switch"><input type="checkbox" role="switch" data-stock="' + esc(p.id) + '"' + (p.outOfStock ? '' : ' checked') + ' aria-label="In stock: ' + esc(p.name) + '"><span>' + (p.outOfStock ? 'Out of stock' : p.stock ? num(p.stock) + ' in stock' : 'In stock') + '</span></label></td>' +
        '<td>' + (p.hidden ? tag('is-off', 'Hidden') : tag('is-ok', 'On site')) + '</td>' +
        '<td><div class="ad-actions"><button type="button" class="ad-btn ad-btn--line ad-btn--sm" data-edit="' + esc(p.id) + '" aria-label="Edit ' + esc(p.name) + '">Edit</button></div></td></tr>';
    }).join('') + '</tbody></table>' + (pages > 1 ? '<nav class="ad-pager" aria-label="Pages"><button type="button" class="ad-btn ad-btn--line ad-btn--sm" data-page="-1"' + (f.page === 1 ? ' disabled' : '') + '>Previous</button><span>Page ' + num(f.page) + ' of ' + num(pages) + '</span><button type="button" class="ad-btn ad-btn--line ad-btn--sm" data-page="1"' + (f.page === pages ? ' disabled' : '') + '>Next</button></nav>' : '');
  }

  // عکس انتخاب‌شده کوچک و سبک می‌شود تا در حافظه‌ی مرورگر جا بگیرد
  function readPhoto(file, done) {
    var img = new Image(), link = URL.createObjectURL(file);
    img.onload = function () {
      var W = 600, H = 800, k = Math.max(W / img.width, H / img.height);
      var c = document.createElement('canvas'); c.width = W; c.height = H;
      var x = c.getContext('2d');
      x.fillStyle = '#fff'; x.fillRect(0, 0, W, H);
      x.drawImage(img, (W - img.width * k) / 2, (H - img.height * k) / 2, img.width * k, img.height * k);
      URL.revokeObjectURL(link);
      done(c.toDataURL('image/jpeg', .8));
    };
    img.onerror = function () { URL.revokeObjectURL(link); done(null); };
    img.src = link;
  }

  function productBox(id) {
    var p = id ? find(id) : { price: '', tags: ['skincare'], category: '', image: '' };
    if (!p) return;
    var own = !id || p.isNew, photo = null;
    var cats = BASE.map(function (x) { return x.category; }).filter(function (c, i, a) { return a.indexOf(c) === i; });
    var brands = BASE.map(function (x) { return x.brand; }).filter(function (c, i, a) { return c && a.indexOf(c) === i; });
    var field = function (name, label, value, extra, note) { return '<div class="ad-field"><label for="p-' + name + '">' + label + '</label><input class="ad-input" id="p-' + name + '" name="' + name + '" value="' + esc(value) + '" ' + (extra || '') + '>' + (note ? '<small>' + note + '</small>' : '') + '</div>'; };
    var cash = 'inputmode="numeric" data-money';
    openDialog(id ? 'Edit product' : 'New product', '<form class="ad-form" novalidate>' +
      '<div class="ad-field ad-wide"><span>Photo</span><div class="ad-photo"><img src="' + esc(src(p.image)) + '" alt="" data-photo' + (p.image ? '' : ' hidden') + '><div class="ad-field"><label class="ad-btn ad-btn--line ad-btn--sm ad-file">Choose photo<input type="file" id="p-photo" accept="image/*"></label><small>Portrait, 3:4. It is compressed automatically.</small></div></div></div>' +
      '<div class="ad-wide">' + field('name', 'Product name', p.name || '') + '</div>' +
      (own ? '<div class="ad-field"><label for="p-main">Section</label><select class="ad-input" id="p-main" name="main">' + options(CATS, CATS.map(function (c) { return c[0]; }).find(function (c) { return p.tags.indexOf(c) >= 0; })) + '</select></div><div class="ad-field"><label for="p-category">Category</label><select class="ad-input" id="p-category" name="category">' + options(cats.map(function (c) { return [c, c]; }), p.category) + '</select></div>' + field('brand', 'Brand', p.brand || '', 'list="p-brands"') + '<datalist id="p-brands">' + brands.map(function (b) { return '<option value="' + esc(b) + '">'; }).join('') + '</datalist>' + field('volume', 'Size or amount', p.volume || '') : '') +
      field('price', 'Price ($)', p.price ? num(p.price) : '', cash) + field('salePrice', 'Sale price ($)', p.salePrice ? num(p.salePrice) : '', cash, 'Leave empty if there is no discount.') +
      field('stock', 'Stock quantity', p.outOfStock ? num(0) : p.stock ? num(p.stock) : '', cash, 'Leave empty for always in stock. It goes down with every order.') +
      '<div class="ad-field"><span>Visibility</span><label class="ad-switch"><input type="checkbox" role="switch" name="visible"' + (p.hidden ? '' : ' checked') + '><span>Show on site</span></label></div>' +
      (own ? '<div class="ad-field ad-wide"><span>Skin type</span><div class="ad-checks">' + SKINS.map(function (s) { return '<label><input type="checkbox" name="skin" value="' + s[0] + '"' + (p.tags.indexOf(s[0]) >= 0 ? ' checked' : '') + '>' + s[1] + '</label>'; }).join('') + '</div></div>' : '') +
      '<div class="ad-field ad-wide"><label for="p-short">Short description</label><input class="ad-input" id="p-short" name="short" value="' + esc(p.short || '') + '"></div>' +
      '<div class="ad-field ad-wide"><label for="p-description">Full description</label><textarea class="ad-input" id="p-description" name="description">' + esc(p.description || '') + '</textarea></div>' +
      '<p class="ad-err ad-wide" role="alert" hidden></p><footer><button class="ad-btn">Save</button>' + (id && p.isNew ? '<button type="button" class="ad-btn ad-btn--line" data-del>Delete product</button>' : '') + (id && !p.isNew && S.read().products[id] ? '<button type="button" class="ad-btn ad-btn--line" data-undo>Restore original</button>' : '') + '</footer></form>');
    var form = $('form', dialog), err = $('.ad-err', form);
    $('#p-photo').addEventListener('change', function () {
      if (!this.files[0]) return;
      readPhoto(this.files[0], function (data) {
        if (!data) { err.textContent = 'This file is not an image or can’t be opened.'; err.hidden = false; return; }
        photo = data;
        $('[data-photo]', form).src = data;
        $('[data-photo]', form).hidden = false;
      });
    });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var f = form.elements, stock = digits(f.stock.value);
      var v = { name: f.name.value.trim(), price: digits(f.price.value), salePrice: digits(f.salePrice.value), stock: stock, outOfStock: stock === 0, hidden: !f.visible.checked, short: f.short.value.trim(), description: f.description.value.trim() };
      var bad = !v.name ? ['name', 'Enter the product name.'] : !v.price ? ['price', 'Enter the price as a number.'] : v.salePrice && v.salePrice >= v.price ? ['salePrice', 'The sale price must be lower than the regular price.'] : !p.image && !photo ? ['photo', 'Choose a photo for the product.'] : null;
      if (bad) { err.textContent = bad[1]; err.hidden = false; $('#p-' + bad[0]).focus(); return; }
      if (photo) v.image = photo;
      if (own) {
        v.category = f.category.value; v.brand = f.brand.value.trim(); v.volume = f.volume.value.trim();
        var skins = $$('[name="skin"]:checked', form);
        v.tags = ['beauty', f.main.value].concat(skins.map(function (s) { return s.value; }));
        v.skin = skins.map(function (s) { return s.parentNode.textContent; }).join(', ');
      }
      if (save(function (d) {
        if (id) patchProduct(d, id, v);
        else d.added.unshift(Object.assign({ id: 'new-' + Date.now().toString(36), rating: 0, reviews: 0 }, v));
      }, id ? 'Product saved' : 'Product added to the store')) { dialog.close(); render(); }
    });
    var del = $('[data-del]', form), undo = $('[data-undo]', form);
    if (del) del.addEventListener('click', function () { confirmBox('Delete product', '«' + esc(p.name) + '” will be deleted for good.', 'Delete', function () { save(function (d) { d.added = d.added.filter(function (x) { return x.id !== id; }); }, 'Product deleted'); render(); }); });
    if (undo) undo.addEventListener('click', function () { save(function (d) { delete d.products[id]; }, 'Product restored to its original state'); dialog.close(); render(); });
  }

  /* ---------- کدهای تخفیف ---------- */
  function coupons() {
    var list = S.read().coupons;
    main.innerHTML = '<div class="ad-tools"><p class="ad-muted">These codes work on the cart page.</p><button type="button" class="ad-btn" data-coupon="-1">' + icon('plus') + 'New code</button></div><section class="ad-card">' + (!list.length ? empty('gift', 'You haven’t created any discount codes yet.') : '<table class="ad-table ad-table--cards"><thead><tr><th scope="col">Code</th><th scope="col">Value</th><th scope="col">Minimum order</th><th scope="col">Used</th><th scope="col">Active</th><th scope="col"><span class="sr-only">Actions</span></th></tr></thead><tbody>' + list.map(function (c, i) {
      return '<tr><td data-l="Code"><strong><bdi>' + esc(c.code) + '</bdi></strong></td><td data-l="Value">' + (c.type === 'percent' ? num(c.value) + '%' : money(c.value)) + '</td><td data-l="Minimum order">' + (c.min ? money(c.min) : 'None') + '</td><td data-l="Used">' + num(c.used) + ' times</td><td><label class="ad-switch"><input type="checkbox" role="switch" data-coupon-on="' + i + '"' + (c.active ? ' checked' : '') + ' aria-label="Turn on ' + esc(c.code) + '"></label></td><td><div class="ad-actions"><button type="button" class="ad-btn ad-btn--line ad-btn--sm" data-coupon="' + i + '">Edit</button><button type="button" class="ad-icon-btn is-danger" data-coupon-del="' + i + '" aria-label="Delete ' + esc(c.code) + '">' + icon('close') + '</button></div></td></tr>';
    }).join('') + '</tbody></table>') + '</section>';
  }
  function couponBox(i) {
    var c = i >= 0 ? S.read().coupons[i] : { code: '', type: 'percent', value: '', min: 0 };
    openDialog(i >= 0 ? 'Edit discount code' : 'New discount code', '<form class="ad-form" novalidate><div class="ad-field"><label for="c-code">Code</label><input class="ad-input" id="c-code" dir="ltr" value="' + esc(c.code) + '"><small>English letters and numbers</small></div><div class="ad-field"><label for="c-type">Type</label><select class="ad-input" id="c-type">' + options([['percent', 'Percentage'], ['fixed', 'Fixed amount ($)']], c.type) + '</select></div><div class="ad-field"><label for="c-value">Value</label><input class="ad-input" id="c-value" inputmode="numeric" data-money value="' + (c.value ? num(c.value) : '') + '"></div><div class="ad-field"><label for="c-min">Minimum order ($)</label><input class="ad-input" id="c-min" inputmode="numeric" data-money value="' + (c.min ? num(c.min) : '') + '"></div><p class="ad-err ad-wide" role="alert" hidden></p><footer><button class="ad-btn">Save</button></footer></form>');
    $('form', dialog).addEventListener('submit', function (e) {
      e.preventDefault();
      var v = { code: en($('#c-code').value).trim().toUpperCase(), type: $('#c-type').value, value: digits($('#c-value').value), min: digits($('#c-min').value) || 0 };
      var same = S.read().coupons.some(function (x, k) { return x.code === v.code && k !== i; });
      var bad = !/^[A-Z0-9_-]{3,20}$/.test(v.code) ? 'The code must be 3 to 20 English letters or numbers.' : same ? 'This code already exists.' : !v.value ? 'Enter the discount amount.' : v.type === 'percent' && v.value > 100 ? 'A percentage discount can’t be over 100.' : '';
      if (bad) { var er = $('.ad-err', dialog); er.textContent = bad; er.hidden = false; return; }
      save(function (d) { if (i >= 0) Object.assign(d.coupons[i], v); else d.coupons.unshift(Object.assign({ active: true, used: 0 }, v)); }, 'Discount code saved');
      dialog.close(); render();
    });
  }

  /* ---------- نظرات ---------- */
  var RSTATUS = { pending: ['is-new', 'Pending'], approved: ['is-ok', 'On site'], rejected: ['is-off', 'Rejected'] };
  function reviews() {
    var list = S.read().reviews.filter(function (r) { return !state.reviews || r.status === state.reviews; });
    main.innerHTML = '<div class="ad-tools"><select class="ad-input" data-rstatus aria-label="Review status">' + options([['pending', 'Pending'], ['approved', 'Approved'], ['rejected', 'Rejected'], ['', 'All reviews']], state.reviews) + '</select></div>' + (!list.length ? '<section class="ad-card">' + empty('star', 'No reviews here.') + '</section>' : '<div class="ad-list">' + list.map(function (r) {
      var b = function (s, label, line) { return r.status === s ? '' : '<button type="button" class="ad-btn ad-btn--sm' + (line ? ' ad-btn--line' : '') + '" data-review="' + esc(r.id) + '" data-to="' + s + '">' + label + '</button>'; };
      return '<article class="ad-card ad-item"><header><strong>' + esc(r.name) + '</strong><span class="ad-stars" role="img" aria-label="' + num(r.rate) + ' of ' + num(5) + '">' + [1, 2, 3, 4, 5].map(function (n) { return n <= r.rate ? icon('star') : icon('star').replace('class="icon"', 'class="icon is-off"'); }).join('') + '</span>' + tag.apply(null, RSTATUS[r.status]) + '<time>' + date(r.date) + '</time></header><small class="ad-muted">' + esc(r.product) + '</small><p>' + esc(r.text) + '</p>' + (r.reply ? '<p class="ad-reply"><strong>Your reply:</strong> ' + esc(r.reply) + '</p>' : '') + '<footer>' + b('approved', 'Approve and show') + b('rejected', 'Reject', 1) + '<button type="button" class="ad-btn ad-btn--line ad-btn--sm" data-reply="' + esc(r.id) + '">' + (r.reply ? 'Edit reply' : 'Reply') + '</button></footer></article>';
    }).join('') + '</div>');
    $('[data-rstatus]').addEventListener('change', function () { state.reviews = this.value; render(); });
  }
  function replyBox(id) {
    var r = S.read().reviews.find(function (x) { return x.id === id; });
    openDialog('Reply to ' + esc(r.name), '<form class="ad-form"><div class="ad-field ad-wide"><label for="r-text">Store reply</label><textarea class="ad-input" id="r-text">' + esc(r.reply || '') + '</textarea><small>Shown under the customer’s review on the product page.</small></div><footer><button class="ad-btn">Save</button></footer></form>');
    $('form', dialog).addEventListener('submit', function (e) {
      e.preventDefault();
      var t = $('#r-text').value.trim();
      save(function (d) { d.reviews.find(function (x) { return x.id === id; }).reply = t; }, 'Reply saved');
      dialog.close(); render();
    });
  }

  /* ---------- پیام‌ها ---------- */
  function messages() {
    var list = S.read().messages;
    main.innerHTML = '<p class="ad-muted">Contact form messages and “Notify me” requests.</p>' + (!list.length ? '<section class="ad-card">' + empty('mail', 'You have no messages.') + '</section>' : '<div class="ad-list">' + list.map(function (m) {
      return '<article class="ad-card ad-item' + (m.read ? '' : ' is-unread') + '"><header><strong>' + esc(m.name) + '</strong>' + tag(m.type === 'notify' ? 'is-go' : '', m.type === 'notify' ? 'Notify me when it’s back' : 'Contact form') + '<time>' + date(m.date) + '</time></header><strong>' + esc(m.subject) + '</strong><p>' + esc(m.text) + '</p><p class="ad-muted"><bdi>' + fa(esc(m.phone)) + '</bdi>' + (m.email ? ' · <bdi>' + esc(m.email) + '</bdi>' : '') + '</p><footer><button type="button" class="ad-btn ad-btn--line ad-btn--sm" data-msg="' + esc(m.id) + '">' + (m.read ? 'Mark as unread' : 'Mark as read') + '</button><button type="button" class="ad-btn ad-btn--line ad-btn--sm" data-msg-del="' + esc(m.id) + '">Delete</button></footer></article>';
    }).join('') + '</div>');
  }

  /* ---------- تنظیمات ---------- */
  function settings() {
    var s = S.read().settings;
    var text = function (n, label, ph, extra) { return '<div class="ad-field"><label for="s-' + n + '">' + label + '</label><input class="ad-input" id="s-' + n + '" name="' + n + '" value="' + esc(s[n]) + '" placeholder="' + ph + '" ' + (extra || '') + '></div>'; };
    var cash = function (n, label) { return '<div class="ad-field"><label for="s-' + n + '">' + label + '</label><input class="ad-input" id="s-' + n + '" name="' + n + '" inputmode="numeric" data-money value="' + num(s[n]) + '"></div>'; };
    main.innerHTML = '<section class="ad-card"><header><h2>Store details</h2><span class="ad-muted">Leave empty to keep the template text</span></header><form class="ad-form" data-settings>' +
      text('brand', 'Store name', 'Rokh Ara') + text('phone', 'Phone', '+1 555 000 0000', 'inputmode="tel"') + text('email', 'Email', 'info@example.com', 'dir="ltr" type="email"') + text('address', 'Address', 'Springfield, …') +
      '<div class="ad-wide">' + text('topbar', 'First message of the top bar', 'Free shipping on orders over $100') + '</div>' +
      cash('freeShipping', 'Free shipping from ($)') + cash('shippingCost', 'Standard shipping cost ($)') + cash('expressCost', 'Express shipping cost ($)') +
      '<footer><button class="ad-btn">Save settings</button></footer></form></section>' +
      '<section class="ad-card"><header><h2>Backup</h2></header><p>All panel changes are saved in this browser. Download a backup to open them in another browser.</p><p class="ad-tools"><button type="button" class="ad-btn ad-btn--line" data-export>Download backup</button><label class="ad-btn ad-btn--line ad-file">Restore from file<input type="file" accept="application/json,.json" data-import></label><button type="button" class="ad-btn ad-btn--line" data-reset>Erase all changes</button></p></section>';
    $('[data-settings]').addEventListener('submit', function (e) {
      e.preventDefault();
      var f = e.target.elements;
      save(function (d) {
        ['brand', 'phone', 'email', 'address', 'topbar'].forEach(function (k) { d.settings[k] = f[k].value.trim(); });
        ['freeShipping', 'shippingCost', 'expressCost'].forEach(function (k) { d.settings[k] = digits(f[k].value) || 0; });
      }, 'Settings saved');
      brand();
    });
    $('[data-export]').addEventListener('click', function () {
      var a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([JSON.stringify(S.read(), null, 2)], { type: 'application/json' }));
      a.download = 'store-backup.json';
      a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
    });
    $('[data-import]').addEventListener('change', function () {
      var file = this.files[0];
      if (!file) return;
      file.text().then(function (t) {
        var d = JSON.parse(t);
        if (!d || !Array.isArray(d.added) || !Array.isArray(d.coupons) || !Array.isArray(d.orders) || !Array.isArray(d.reviews) || !Array.isArray(d.messages) || !d.products || !d.settings) throw new Error('format');
        confirmBox('Restore a backup', 'The current panel data will be replaced with this file.', 'Restore', function () { toast(S.write(d) ? 'Backup restored' : 'Not saved. The browser storage is full.'); render(); });
      }).catch(function () { toast('This is not a panel backup file.'); });
      this.value = '';
    });
    $('[data-reset]').addEventListener('click', function () {
      confirmBox('Erase all changes', 'New products, orders, codes and settings will be erased and the template goes back to its original state.', 'Erase', function () { S.reset(); toast('The panel is back to its original state'); render(); });
    });
  }

  /* ---------- مسیرها ---------- */
  var VIEWS = { dashboard: ['Dashboard', dashboard], orders: ['Orders', orders], products: ['Products', productList], coupons: ['Discount codes', coupons], reviews: ['Reviews', reviews], messages: ['Messages', messages], settings: ['Settings', settings] };
  var current = function () { var h = location.hash.slice(1); return VIEWS[h] ? h : 'dashboard'; };
  function counts() {
    var d = S.read();
    var n = { orders: d.orders.filter(function (o) { return o.status === 'new'; }).length, reviews: d.reviews.filter(function (r) { return r.status === 'pending'; }).length, messages: d.messages.filter(function (m) { return !m.read; }).length };
    $$('[data-count]').forEach(function (b) { var v = n[b.dataset.count]; b.hidden = !v; b.textContent = num(v); });
  }
  function brand() { var b = S.read().settings.brand; if (b) $('[data-brand]').textContent = b; }
  function render() {
    var v = VIEWS[current()];
    $('#ad-title').textContent = v[0];
    $$('.ad-side nav a').forEach(function (a) { if (a.hash.slice(1) === current()) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    v[1]();
    counts();
    brand();
  }
  function menu(open) {
    side.classList.toggle('is-open', open);
    veil.hidden = !open;
    $('[data-menu-open]').setAttribute('aria-expanded', String(open));
    if (open) $('nav a', side).focus();
  }

  document.addEventListener('click', function (e) {
    var t = e.target.closest('button, a, .ad-veil');
    if (e.target === dialog) { dialog.close(); return; }
    if (!t) return;
    var a = t.dataset;
    if ('close' in a) dialog.close();
    else if ('menuOpen' in a) menu(true);
    else if ('menuClose' in a) menu(false);
    else if ('adTheme' in a) {
      var dark = document.documentElement.getAttribute('data-theme') !== 'dark';
      if (dark) document.documentElement.setAttribute('data-theme', 'dark'); else document.documentElement.removeAttribute('data-theme');
      try { localStorage.setItem('mahtab-theme', dark ? 'dark' : 'light'); } catch (x) { /* ذخیره در دسترس نیست */ }
    } else if (a.goStatus) state.orders.status = a.goStatus;
    else if (a.order) orderBox(a.order);
    else if ('edit' in a) productBox(a.edit);
    else if (a.page) { state.products.page += Number(a.page); drawProducts(); window.scrollTo(0, 0); }
    else if (a.coupon) couponBox(Number(a.coupon));
    else if (a.couponDel) confirmBox('Delete discount code', 'This code will stop working in the cart.', 'Delete', function () { save(function (d) { d.coupons.splice(Number(a.couponDel), 1); }, 'Code deleted'); render(); });
    else if (a.review) { save(function (d) { d.reviews.find(function (r) { return r.id === a.review; }).status = a.to; }, a.to === 'approved' ? 'The review is now visible on the site' : 'Review rejected'); render(); }
    else if (a.reply) replyBox(a.reply);
    else if (a.msg) { save(function (d) { var m = d.messages.find(function (x) { return x.id === a.msg; }); m.read = !m.read; }); render(); }
    else if (a.msgDel) confirmBox('Delete message', 'This message will be deleted for good.', 'Delete', function () { save(function (d) { d.messages = d.messages.filter(function (x) { return x.id !== a.msgDel; }); }, 'Message deleted'); render(); });
  });
  document.addEventListener('change', function (e) {
    var a = e.target.dataset, on = e.target.checked;
    if (a.stock) {
      save(function (d) { patchProduct(d, a.stock, { outOfStock: !on, stock: on ? null : 0 }); }, on ? 'Product is in stock' : 'Product is out of stock');
      e.target.nextElementSibling.textContent = on ? 'In stock' : 'Out of stock';
    } else if (a.couponOn) save(function (d) { d.coupons[Number(a.couponOn)].active = on; }, on ? 'Code turned on' : 'Code turned off');
  });
  // عددها هنگام نوشتن سه‌رقم سه‌رقم جدا می‌شوند
  document.addEventListener('input', function (e) {
    if (e.target.dataset && 'money' in e.target.dataset) { var n = digits(e.target.value); e.target.value = n === null ? '' : num(n); }
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && side.classList.contains('is-open')) { menu(false); $('[data-menu-open]').focus(); } });
  window.addEventListener('hashchange', function () { menu(false); render(); window.scrollTo(0, 0); $('#ad-title').focus({ preventScroll: true }); });
  // سفارش یا پیام تازه‌ای که در زبانه‌ی دیگر سایت ثبت شود، شمارنده‌ها را به‌روز می‌کند
  window.addEventListener('storage', function (e) { if (e.key === S.KEY) { counts(); if (!dialog.open && current() !== 'settings') render(); } });
  render();
})();
