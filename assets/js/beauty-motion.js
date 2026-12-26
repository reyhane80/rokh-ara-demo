/* =========================================================================
   موشن‌های مخصوص رخ آرا
   ۱) آینه‌ی بخارگرفته   ۲) روتین با اسکرول   ۳) رد رنگ محصول   ۴) پرواز به سبد   ۵) کارت زمستان   ۶) حرکت خودکار ردیف‌ها
   برای خاموش کردن هر کدام، مقدارش را false کنید. اگر MAHTAB_MOTION در motion.js خاموش باشد
   یا کاربر «کاهش حرکت» را روشن کرده باشد، حالت بدون حرکت نمایش داده می‌شود.
   ========================================================================= */
var ROKH_MOTION = {
  mirror: true, // بخار روی آینه‌ی صفحه‌ی اصلی
  fogBack: true, // بخار آرام‌آرام برگردد
  routine: true, // چسبیدن بخش روتین هنگام اسکرول
  smear: true, // رد رنگ پشت عکس محصول
  fly: true, // پرواز عکس به سبد
  rows: true, // حرکت خودکار ردیف دسته‌ها و محصول‌ها
  rowSpeed: 34, // سرعت ردیف دسته‌ها (پیکسل در ثانیه)
  snow: true, // برف و آب شدن یخ در کارت زمستان
};

(function () {
  'use strict';
  var root = document.documentElement;
  var still = (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) || window.MAHTAB_MOTION === false;
  var DPR = Math.min(2, window.devicePixelRatio || 1);
  var OUT = 'cubic-bezier(.22,1,.36,1)';
  var $ = function (s, el) { return (el || document).querySelector(s); };
  var $$ = function (s, el) { return [].slice.call((el || document).querySelectorAll(s)); };
  var clamp = function (v, a, b) { return Math.min(b, Math.max(a, v)); };

  /* ---------- ۱) آینه‌ی بخارگرفته ---------- */
  function initMirror() {
    var box = $('[data-mirror]');
    if (!box || !ROKH_MOTION.mirror) return;
    var photo = $('.rm-glass img', box);
    var hint = $('.rm-hint', box);
    var fog = document.createElement('canvas');
    var ctx = fog.getContext('2d');
    var mask = document.createElement('canvas');
    var steam = document.createElement('canvas');
    var m = mask.getContext('2d');
    var last = null, drips = [], used = false, seen = true, auto = null, tick = 0;
    fog.setAttribute('aria-hidden', 'true');
    $('.rm-glass', box).appendChild(fog);

    var build = function () {
      var w = Math.round(fog.clientWidth * DPR), h = Math.round(fog.clientHeight * DPR);
      if (!w || !h) return;
      [fog, mask, steam].forEach(function (c) { c.width = w; c.height = h; });
      // بخار: نسخه‌ی خیلی کوچک عکس که بزرگ شده، با لایه‌ی روشن و قطره‌های ریز
      var small = document.createElement('canvas');
      small.width = 14; small.height = 18;
      var k = Math.max(14 / photo.naturalWidth, 18 / photo.naturalHeight);
      small.getContext('2d').drawImage(photo, 0, 0, photo.naturalWidth * k, photo.naturalHeight * k);
      var s = steam.getContext('2d');
      s.imageSmoothingQuality = 'high';
      s.drawImage(small, 0, 0, w, h);
      s.fillStyle = 'rgba(230,236,232,.72)';
      s.fillRect(0, 0, w, h);
      for (var i = 0; i < 2200; i++) {
        s.fillStyle = i % 3 ? 'rgba(255,255,255,.2)' : 'rgba(74,95,85,.15)';
        s.beginPath();
        s.arc(Math.random() * w, Math.random() * h, (Math.pow(Math.random(), 6) * 2.2 + 0.35) * DPR, 0, 7);
        s.fill();
      }
    };
    var wipe = function (x0, y0, x1, y1, r) {
      var n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / (r * 0.22)) || 1;
      for (var i = 0; i <= n; i++) {
        var x = x0 + (x1 - x0) * i / n, y = y0 + (y1 - y0) * i / n;
        var g = m.createRadialGradient(x, y, r * 0.45, x, y, r);
        g.addColorStop(0, '#000');
        g.addColorStop(1, 'rgba(0,0,0,0)');
        m.fillStyle = g;
        m.beginPath(); m.arc(x, y, r, 0, 7); m.fill();
      }
      if (!still && Math.random() < 0.09 && drips.length < 9) {
        drips.push({ x: x1 + (Math.random() - 0.5) * r, y: y1 + r * 0.7, l: (40 + Math.random() * 90) * DPR, v: (0.4 + Math.random()) * DPR, r: (1.6 + Math.random() * 1.8) * DPR });
      }
    };
    var paint = function () {
      ctx.globalCompositeOperation = 'source-over';
      ctx.clearRect(0, 0, fog.width, fog.height);
      ctx.drawImage(steam, 0, 0);
      ctx.globalCompositeOperation = 'destination-out';
      ctx.drawImage(mask, 0, 0);
    };
    var loop = function (now) {
      if (!seen) return;
      if (auto && fog.width) {
        var p = clamp((now - auto.t) / 1500, 0, 1), w = fog.width, h = fog.height;
        var e = p < 0.5 ? 2 * p * p : 1 - Math.pow(2 - 2 * p, 2) / 2;
        var x = w * (0.2 + 0.6 * e), y = h * (0.5 - 0.2 * Math.sin(e * Math.PI) + 0.03 * Math.sin(e * 9));
        if (auto.x) wipe(auto.x, auto.y, x, y, w * 0.17);
        auto.x = x; auto.y = y;
        if (p === 1) auto = null;
      }
      drips = drips.filter(function (d) {
        d.y += d.v; d.l -= d.v;
        m.fillStyle = 'rgba(0,0,0,.8)';
        m.beginPath(); m.arc(d.x, d.y, d.r, 0, 7); m.fill();
        return d.l > 0;
      });
      if (ROKH_MOTION.fogBack && ++tick % 12 === 0 && !still) {
        m.globalCompositeOperation = 'destination-out';
        m.fillStyle = 'rgba(0,0,0,.016)';
        m.fillRect(0, 0, mask.width, mask.height);
        m.globalCompositeOperation = 'source-over';
      }
      if (fog.width) paint();
      requestAnimationFrame(loop);
    };
    var at = function (e) {
      var r = fog.getBoundingClientRect();
      return [(e.clientX - r.left) * fog.width / r.width, (e.clientY - r.top) * fog.height / r.height];
    };
    fog.addEventListener('pointerdown', function (e) { last = at(e); });
    fog.addEventListener('pointermove', function (e) {
      var p = at(e);
      if (last) {
        wipe(last[0], last[1], p[0], p[1], fog.width * (e.pointerType === 'touch' ? 0.13 : 0.1));
        if (!used) { used = true; if (hint) hint.classList.add('is-off'); }
      }
      last = p;
    });
    ['pointerleave', 'pointercancel'].forEach(function (n) { fog.addEventListener(n, function () { last = null; }); });

    var start = function () {
      build();
      if (still) {
        wipe(fog.width * 0.25, fog.height * 0.36, fog.width * 0.75, fog.height * 0.36, fog.width * 0.24);
      } else {
        var play = function (el, frames, o) { if (el && el.animate) el.animate(frames, Object.assign({ fill: 'backwards', easing: OUT }, o)); };
        play($('.rm-ring', box), [{ strokeDasharray: '1 1', strokeDashoffset: 1 }, { strokeDasharray: '1 1', strokeDashoffset: 0 }], { duration: 1100, easing: 'cubic-bezier(.65,0,.35,1)' });
        play($('.rm-handle', box), [{ transform: 'translateY(-110px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 700, delay: 850 });
        play($('.rm-glass', box), [{ clipPath: 'circle(0% at 50% 50%)' }, { clipPath: 'circle(75% at 50% 50%)' }], { duration: 1100, delay: 750 });
        play(hint, [{ opacity: 0 }, { opacity: 1 }], { duration: 500, delay: 3500 });
        setTimeout(function () { if (!used) auto = { t: performance.now() }; }, 1750);
      }
      requestAnimationFrame(loop);
      if (window.IntersectionObserver) {
        new IntersectionObserver(function (en) {
          var was = seen;
          seen = en[en.length - 1].isIntersecting;
          if (seen && !was) requestAnimationFrame(loop);
        }).observe(fog);
      }
      var W = window.innerWidth;
      window.addEventListener('resize', function () { if (window.innerWidth !== W) { W = window.innerWidth; build(); } });
    };
    if (photo.complete && photo.naturalWidth) start();
    else photo.addEventListener('load', start, { once: true });
  }

  /* ---------- ۲) روتین با اسکرول ---------- */
  // مرکز هر محصول روی عکس routine-set، به درصد از چپ و بالا؛ با عوض کردن عکس این چهار نقطه را هم عوض کنید
  var SPOTS = [[28, 57], [41, 60], [55.5, 64], [79, 57]];
  function initRoutine() {
    var sec = $('#lookbook');
    if (!sec || still || !ROKH_MOTION.routine) return;
    var grid = $('.lookbook-grid', sec), media = $('.lookbook-media', sec), body = $('.lookbook-body', sec);
    var rows = $$('.look-item', sec), base = $('img', media), header = $('.site-header');
    if (rows.length !== SPOTS.length || !base) return;

    var shelf = document.createElement('div');
    shelf.className = 'rt-shelf';
    media.insertBefore(shelf, base);
    shelf.appendChild(base);
    var lens = document.createElement('div');
    lens.className = 'rt-lens';
    shelf.appendChild(lens);
    var close = document.createElement('div');
    close.className = 'rt-close';
    close.setAttribute('aria-hidden', 'true');
    rows.forEach(function (row) {
      var im = document.createElement('img');
      im.src = $('img', row).getAttribute('src'); im.alt = '';
      close.appendChild(im);
    });
    media.appendChild(close);
    var shots = $$('img', close);
    var on = false, top = 0, cur = -1, goal = 0, running = false;

    var place = function (p) {
      var i = Math.min(3, Math.floor(p)), f = p - i, t = i < 3 ? clamp((f - 0.68) / 0.32, 0, 1) : 0;
      t = t * t * (3 - 2 * t);
      var a = SPOTS[i], b = SPOTS[Math.min(3, i + 1)], now = t > 0.5 ? i + 1 : i;
      var w = shelf.clientWidth, h = shelf.clientHeight, iw = base.naturalWidth || 756, ih = base.naturalHeight || 945;
      var k = Math.max(w / iw, h / ih), py = w / h > 1 ? 0.35 : 0.5; // قاب پهن گوشی: کمی از بالای عکس بیشتر دیده شود
      base.style.objectPosition = '50% ' + py * 100 + '%';
      var x = (a[0] + (b[0] - a[0]) * t) / 100, y = (a[1] + (b[1] - a[1]) * t - Math.sin(t * Math.PI) * 9) / 100;
      lens.style.left = w / 2 + (x - 0.5) * iw * k + 'px';
      lens.style.top = (h - ih * k) * py + y * ih * k + 'px';
      lens.style.width = k * iw * 0.238 + 'px';
      shots.forEach(function (s, n) {
        var o = n <= i ? 1 : n === i + 1 ? t : 0;
        s.style.clipPath = 'circle(' + o * 160 + '% at 50% 100%)';
        s.style.transform = 'scale(' + (1.16 - 0.16 * o) + ')';
      });
      rows.forEach(function (r, n) {
        r.classList.toggle('is-on', n === now);
        r.style.setProperty('--fill', clamp(p - n, 0, 1));
      });
      sec.dataset.step = now + 1;
    };
    var step = function () {
      if (!on) { running = false; return; }
      var d = goal - cur;
      if (Math.abs(d) < 0.001) { cur = goal; place(cur); running = false; return; }
      cur += d * 0.14;
      place(cur);
      requestAnimationFrame(step);
    };
    var read = function () {
      if (!on) return;
      var r = sec.getBoundingClientRect(), len = r.height - grid.offsetHeight;
      goal = clamp((top - r.top) / len, 0, 1) * 4;
      if (cur < 0) cur = goal;
      if (!running) { running = true; requestAnimationFrame(step); }
    };
    var fit = function () {
      top = header && getComputedStyle(header).position === 'sticky' ? header.offsetHeight : 0;
      sec.style.setProperty('--rt-top', top + 'px');
      sec.classList.add('is-pinned');
      // جا نمی‌شود (گوشی خیلی کوتاه یا گوشی خوابیده): همان چیدمان ساده می‌ماند
      var wide = window.innerWidth >= 1024, room = window.innerHeight - top;
      on = wide ? body.scrollHeight + 32 <= room : body.scrollHeight + 270 <= room;
      sec.classList.toggle('is-pinned', on);
      if (on) { place(Math.max(cur, 0)); read(); }
    };
    fit();
    window.addEventListener('scroll', read, { passive: true });
    var W = window.innerWidth;
    window.addEventListener('resize', function () { if (window.innerWidth !== W || window.innerWidth >= 1024) { W = window.innerWidth; fit(); } });
    window.addEventListener('load', fit);
  }

  /* ---------- ۳) رد رنگ در صفحه‌ی محصول ---------- */
  function initSmear() {
    var gallery = $('.pd-gallery'), main = gallery && $('.pd-gallery-main', gallery);
    if (!main || !ROKH_MOTION.smear || !$('input[name="pd-color"]')) return;
    var cv = document.createElement('canvas'), c = cv.getContext('2d'), job = 0, hex = '';
    cv.className = 'pd-smear';
    cv.setAttribute('aria-hidden', 'true');
    gallery.classList.add('has-smear');
    gallery.insertBefore(cv, gallery.firstChild);

    var layout = function () {
      var g = gallery.getBoundingClientRect(), a = main.getBoundingClientRect(), vw = root.clientWidth;
      var gap = g.width < vw * 0.7 ? 18 : vw; // کنار متن کمی بیرون می‌زند، در گوشی تا لبه‌ی صفحه
      var left = Math.max(0, g.left < vw - g.right ? 0 : g.left - gap), right = Math.min(vw, g.left < vw - g.right ? g.right + gap : vw);
      cv.style.left = left - g.left + 'px';
      cv.style.top = a.top - g.top + a.height * 0.16 + 'px';
      cv.style.width = right - left + 'px';
      cv.style.height = a.height * 0.66 + 'px';
      cv.width = Math.round((right - left) * DPR);
      cv.height = Math.round(a.height * 0.66 * DPR);
    };
    var draw = function (color, instant) {
      var w = cv.width, h = cv.height, id = ++job, rows = [], step = 1.7 * DPR, D = 430, done = [0, 0, 0], t0 = performance.now();
      var rgb = [1, 3, 5].map(function (i) { return parseInt(color.slice(i, i + 2), 16); });
      for (var p = 0; p < 3; p++) {
        var bh = h * 0.4, n = Math.floor(bh / step), v = 0, hair = [];
        for (var k = 0; k < n; k++) {
          var u = k / n, edge = 1 - Math.min(u, 1 - u) * 2;
          v = v * 0.8 + (Math.random() - 0.5) * 20;
          var ridge = Math.sin(u * 31 + p * 2) * 7 + v + (Math.random() < 0.05 ? 26 : 0) - Math.pow(edge, 6) * 26;
          hair.push({
            y: h * (0.04 + p * 0.27) + k * step,
            c: 'rgb(' + rgb.map(function (q) { return Math.round(clamp(q + ridge, 0, 255)); }) + ')',
            a: Math.pow(Math.random(), 2) * 0.1 * (0.4 + edge),
            z: 1 - Math.pow(Math.random(), 2) * 0.13 * (0.3 + edge),
          });
        }
        rows.push(hair);
      }
      var wave = function (x, q) { return Math.sin(x / w * 4.4 + q * 1.7) * h * 0.022 + x / w * h * 0.05 * (q % 2 ? -1 : 1); };
      c.lineCap = 'round';
      c.lineWidth = step * 1.5;
      var frame = function () {
        if (id !== job) return;
        var more = false;
        rows.forEach(function (hair, q) {
          var s = instant ? 1 : clamp((performance.now() - t0 - q * D * 0.82) / D, 0, 1);
          var e = s < 0.5 ? 2 * s * s : 1 - Math.pow(2 - 2 * s, 2) / 2, from = done[q];
          if (e < 1) more = true;
          if (e <= from) return;
          hair.forEach(function (b) {
            var x0 = Math.max(from - 0.004, b.a), x1 = Math.min(e, b.z);
            if (x1 <= x0) return;
            c.strokeStyle = b.c;
            c.beginPath();
            for (var j = 0, m = Math.max(2, Math.floor((x1 - x0) * 26)); j <= m; j++) {
              var r = x0 + (x1 - x0) * j / m, x = (q % 2 ? r : 1 - r) * w, y = b.y + wave(x, q);
              if (j) c.lineTo(x, y); else c.moveTo(x, y);
            }
            c.stroke();
          });
          done[q] = e;
        });
        if (more) requestAnimationFrame(frame);
      };
      frame();
    };
    // رنگ نوشته‌ی دکمه: هر کدام از سفید یا تیره که روی این رنگ خواناتر است
    var ink = function (color) {
      var l = [1, 3, 5].map(function (i) {
        var q = parseInt(color.slice(i, i + 2), 16) / 255;
        return q <= 0.03928 ? q / 12.92 : Math.pow((q + 0.055) / 1.055, 2.4);
      });
      var L = 0.2126 * l[0] + 0.7152 * l[1] + 0.0722 * l[2];
      return 1.05 / (L + 0.05) >= 4.5 ? '#fff' : '#120402';
    };
    var use = function (instant) {
      var input = $('input[name="pd-color"]:checked') || $('input[name="pd-color"]');
      var sw = input && input.closest('.pd-color');
      var color = sw && getComputedStyle(sw).getPropertyValue('--sw').trim();
      if (!/^#[0-9a-f]{6}$/i.test(color || '')) return;
      hex = color;
      var add = $('[data-pd-add]');
      if (add) {
        add.classList.add('is-shade');
        add.style.setProperty('--shade', color);
        add.style.setProperty('--shade-ink', ink(color));
      }
      draw(color, instant || still);
    };
    var begin = function () { layout(); use(false); };
    var img = $('img', main);
    if (img.complete) begin(); else img.addEventListener('load', begin, { once: true });
    document.addEventListener('change', function (e) {
      if (!e.target.matches('input[name="pd-color"]')) return;
      use(false);
      if (!still) main.animate([{ transform: 'none' }, { transform: 'rotate(-1.4deg) translateX(-6px)' }, { transform: 'rotate(1deg) translateX(5px)' }, { transform: 'none' }], { duration: 1100, easing: 'ease-in-out' });
    });
    var W = window.innerWidth;
    window.addEventListener('resize', function () { if (window.innerWidth !== W) { W = window.innerWidth; layout(); if (hex) use(true); } });
  }

  /* ---------- ۴) پرواز به سبد ---------- */
  function initFly() {
    if (still || !ROKH_MOTION.fly) return;
    document.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-add-to-cart]');
      var cart = $('.site-header [data-drawer-open="mini-cart"]');
      var holder = btn && btn.closest('[data-product]');
      if (!holder || !cart) return;
      var b = cart.getBoundingClientRect();
      var src = $('.p-media img, .c-am-media img, img', holder) || $('.pd-gallery-main img');
      if (btn.hasAttribute('data-pd-add')) src = $('.pd-gallery-main img');
      if (!src || !b.width) return;
      var a = src.getBoundingClientRect();
      if (!a.width) return;
      // دکمه‌ی چسبان گوشی: عکس اصلی بالای صفحه است، پس پرواز از پایین صفحه شروع می‌شود
      var y0 = a.bottom < 0 || a.top > window.innerHeight ? window.innerHeight - a.height * 0.6 : a.top;
      var box = document.createElement('div'), im = document.createElement('img');
      box.className = 'rf'; im.alt = ''; im.src = src.currentSrc || src.src;
      box.appendChild(im);
      box.style.cssText = 'left:' + a.left + 'px;top:' + y0 + 'px;width:' + a.width + 'px;height:' + a.height + 'px';
      document.body.appendChild(box);
      var dx = b.left + b.width / 2 - a.left - a.width / 2, dy = b.top + b.height / 2 - y0 - a.height / 2;
      var end = 26 / a.width, mid = Math.max(end, Math.min(0.5, 130 / a.width)), cut = Math.max(0, (1 - a.width / a.height) / 2 * 100);
      im.animate([
        { clipPath: 'inset(0% 0% round 24px)', transform: 'scale(1)' },
        { clipPath: 'inset(' + cut + '% 0% round 50%)', transform: 'scale(' + mid + ')', offset: 0.38 },
        { clipPath: 'inset(' + cut + '% 0% round 50%)', transform: 'scale(' + end + ')' },
      ], { duration: 850, fill: 'forwards', easing: 'ease-in-out' });
      box.animate([
        { transform: 'none' },
        { transform: 'translate(' + dx * 0.3 + 'px,' + (dy * 0.55 - 70) + 'px)', offset: 0.45, easing: 'ease-in' },
        { transform: 'translate(' + dx + 'px,' + dy + 'px)' },
      ], { duration: 850, fill: 'forwards', easing: 'ease-out' }).onfinish = function () {
        box.remove();
        cart.animate([{ transform: 'none' }, { transform: 'scale(1.16,.84) translateY(3px)' }, { transform: 'scale(.94,1.1) rotate(-6deg)' }, { transform: 'rotate(4deg)' }, { transform: 'none' }], { duration: 560, easing: 'ease-out' });
      };
    });
  }

  /* ---------- عکس دوم کارت از زیر موس باز می‌شود ---------- */
  document.addEventListener('pointerover', function (e) {
    var media = e.target.closest && e.target.closest('.p-card .p-media');
    if (!media || media.contains(e.relatedTarget)) return;
    var r = media.getBoundingClientRect();
    media.style.setProperty('--ix', (e.clientX - r.left) / r.width * 100 + '%');
    media.style.setProperty('--iy', (e.clientY - r.top) / r.height * 100 + '%');
  });

  /* ---------- ۵) کارت زمستان: برف فقط وقتی کارت دیده می‌شود می‌بارد؛ در موبایل یخ خودش آب می‌شود ---------- */
  function initWinter() {
    var card = $('[data-winter]');
    if (!card || !ROKH_MOTION.snow || still || !window.IntersectionObserver) return;
    var touch = window.matchMedia && matchMedia('(hover: none)').matches;
    new IntersectionObserver(function (list) {
      var e = list[list.length - 1];
      card.classList.toggle('is-snowing', e.isIntersecting);
      if (touch) card.classList.toggle('is-warm', e.intersectionRatio > .6);
    }, { threshold: [0, .6, .7] }).observe(card);
  }

  /* ---------- ۶) حرکت خودکار ردیف‌ها ---------- */
  // ماوس، لمس، چرخ ماوس و فوکوس صفحه‌کلید حرکت را نگه می‌دارند؛ کمی بعد از رها کردن ادامه پیدا می‌کند
  function holdable(row) {
    var s = { over: false, focus: false, until: 0, seen: false };
    s.free = function (now) { return s.seen && !s.over && !s.focus && now > s.until; };
    var later = function () { s.until = performance.now() + 1800; };
    row.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') s.over = true; });
    row.addEventListener('pointerleave', function () { s.over = false; });
    ['touchstart', 'touchmove', 'touchend', 'wheel'].forEach(function (n) { row.addEventListener(n, later, { passive: true }); });
    row.addEventListener('focusin', function (e) { s.focus = e.target.matches(':focus-visible'); });
    row.addEventListener('focusout', function () { s.focus = false; });
    new IntersectionObserver(function (l) { s.seen = l[l.length - 1].isIntersecting; }).observe(row);
    return s;
  }

  // ردیف دسته‌ها: پیوسته و بی‌پایان؛ نسخه‌های تکراری از دید صفحه‌خوان و صفحه‌کلید پنهان‌اند
  function initDrift() {
    if (!ROKH_MOTION.rows || still || !window.IntersectionObserver) return;
    $$('.cat-bubbles, .sh-cats').forEach(function (row) {
      var own = [].slice.call(row.children);
      if (own.length < 4 || (row.matches('.sh-cats') && row.scrollWidth <= row.clientWidth + 4)) return;
      row.classList.add('is-drifting');
      var clones = [];
      var copy = function () {
        own.forEach(function (li) {
          var c = li.cloneNode(true);
          c.classList.remove('mt-reveal', 'reveal'); // نسخه‌ی تکراری بدون انیمیشن ورود
          c.setAttribute('aria-hidden', 'true');
          [].forEach.call(c.querySelectorAll('a'), function (a) { a.tabIndex = -1; });
          [].forEach.call(c.querySelectorAll('img'), function (i) { i.loading = 'eager'; });
          row.appendChild(c);
          clones.push(c);
        });
      };
      copy();
      var lap = 0;
      var measure = function () {
        lap = Math.abs(clones[0].getBoundingClientRect().left - own[0].getBoundingClientRect().left);
        while (lap && row.scrollWidth < lap + row.clientWidth + 40 && clones.length < own.length * 6) copy();
      };
      measure();
      window.addEventListener('resize', measure);
      var sign = getComputedStyle(row).direction === 'rtl' ? -1 : 1;
      var hold = holdable(row), at = 0, prev = 0;
      var tick = function (now) {
        var dt = Math.min(50, now - prev);
        prev = now;
        if (lap && hold.free(now)) {
          var real = Math.abs(row.scrollLeft);
          if (Math.abs(real - at) > 2) at = real; // کاربر خودش ردیف را جابه‌جا کرده است
          at = (at + ROKH_MOTION.rowSpeed * dt / 1000) % lap;
          row.scrollLeft = sign * at;
        }
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
  }

  // ردیف کارت محصول: کارت به کارت جلو می‌رود و بعد از آخرین کارت از اول شروع می‌کند
  function initSteps() {
    if (!ROKH_MOTION.rows || still || !window.IntersectionObserver) return;
    $$('.b-rail').forEach(function (row) {
      var hold = holdable(row);
      var sign = getComputedStyle(row).direction === 'rtl' ? -1 : 1;
      setInterval(function () {
        var a = row.children[0], b = row.children[1];
        if (!b || document.hidden || !hold.free(performance.now())) return;
        var step = Math.abs(b.getBoundingClientRect().left - a.getBoundingClientRect().left);
        var end = Math.abs(row.scrollLeft) >= row.scrollWidth - row.clientWidth - 4;
        row.scrollTo({ left: end ? 0 : row.scrollLeft + sign * step, behavior: 'smooth' });
      }, 4500);
    });
  }

  initMirror();
  initDrift();
  initSteps();
  initWinter();
  initRoutine();
  initSmear();
  initFly();
})();
