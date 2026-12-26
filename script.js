/* نمد ۵: اسکریپت مشترک همه‌ی صفحه‌ها */
(function () {
  'use strict';

  var D = window.NAMAD || { products: [], cats: {}, ship: { free: 5000000, cost: 350000 } };
  var bySlug = {};
  D.products.forEach(function (p) { bySlug[p.slug] = p; });

  var root = document.documentElement;
  var body = document.body;
  var page = body.getAttribute('data-page') || '';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var fa = function (n) { return Math.round(n).toLocaleString('fa-IR'); };
  var faD = function (s) { return String(s).replace(/[0-9]/g, function (d) { return '۰۱۲۳۴۵۶۷۸۹'.charAt(+d); }); };
  var sizeTxt = function (s) { return s === 'FREE' ? 'تک‌اندازه' : (/^[0-9]+$/.test(s) ? faD(s) : s); };
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  /* ---------- نوار بالا هنگام اسکرول ---------- */
  var nav = $('#nav');
  function onScroll() { if (nav) nav.classList.toggle('solid', window.scrollY > 60); }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- منوی همبرگری ---------- */
  var burger = $('.burger'), menu = $('#menu');
  function setMenu(open) {
    if (!menu || !burger) return;
    menu.classList.toggle('open', open);
    burger.setAttribute('aria-expanded', open ? 'true' : 'false');
  }
  if (burger && menu) {
    burger.addEventListener('click', function (e) { e.stopPropagation(); setMenu(!menu.classList.contains('open')); });
    document.addEventListener('click', function (e) { if (!menu.contains(e.target) || e.target.closest('a')) setMenu(false); });
    window.addEventListener('resize', function () { if (window.innerWidth > 800) setMenu(false); });
  }

  /* ---------- تغییر حالت تیره و روشن ---------- */
  var themeBtn = $('.theme');
  function themeLabel() {
    if (!themeBtn) return;
    var light = root.classList.contains('light');
    themeBtn.setAttribute('aria-pressed', light ? 'true' : 'false');
    themeBtn.setAttribute('aria-label', light ? 'تغییر به حالت تیره' : 'تغییر به حالت روشن');
  }
  themeLabel();
  if (themeBtn) {
    themeBtn.addEventListener('click', function () {
      var swap = function () {
        var light = root.classList.toggle('light');
        try { localStorage.theme = light ? 'light' : 'dark'; } catch (e) {}
        themeLabel();
      };
      if (!document.startViewTransition || matchMedia('(prefers-reduced-motion:reduce)').matches) { swap(); return; }
      var r = themeBtn.getBoundingClientRect();
      var x = r.left + r.width / 2, y = r.top + r.height / 2;
      var end = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
      document.startViewTransition(swap).ready.then(function () {
        root.animate(
          { clipPath: ['circle(0 at ' + x + 'px ' + y + 'px)', 'circle(' + end + 'px at ' + x + 'px ' + y + 'px)'] },
          { duration: 700, easing: 'ease-in-out', pseudoElement: '::view-transition-new(root)' }
        );
      });
    });
  }

  /* ---------- جایگزین تصویر خراب ---------- */
  $$('img').forEach(function (img) {
    var mark = function () {
      var f = img.closest('figure, .card__fig, .gallery__thumbs button');
      if (f) f.classList.add('empty');
    };
    img.addEventListener('error', mark);
    if (img.complete && !img.naturalWidth) mark();
  });

  /* ---------- پیام کوتاه ---------- */
  var toastEl = $('#toast'), toastT;
  function toast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add('on');
    clearTimeout(toastT);
    toastT = setTimeout(function () { toastEl.classList.remove('on'); }, 2800);
  }

  /* ---------- سبد خرید ---------- */
  var KEY = 'namad5.cart';
  var cart = [];
  try { cart = JSON.parse(localStorage.getItem(KEY) || '[]') || []; } catch (e) { cart = []; }
  if (!Array.isArray(cart)) cart = [];
  cart = cart.filter(function (it) { return it && bySlug[it.slug] && +it.qty > 0 && it.size; })
    .map(function (it) {
      return { slug: it.slug, size: String(it.size), qty: Math.min(20, Math.max(1, Math.floor(+it.qty))) };
    });

  var drawer = $('#cart'), scrim = $('#scrim'), itemsEl = $('#cartItems'), emptyEl = $('#cartEmpty'), footEl = $('#cartFoot');
  var searchEl = $('#search'), searchInput = $('#searchInput');
  var lastFocus = null;

  function syncLock() {
    var open = body.classList.contains('cart-open') || !!(searchEl && searchEl.classList.contains('open'));
    body.classList.toggle('lock', open);
  }
  function saveCart() { try { localStorage.setItem(KEY, JSON.stringify(cart)); } catch (e) {} }
  function cartCount() { return cart.reduce(function (a, it) { return a + it.qty; }, 0); }
  function subtotal() { return cart.reduce(function (a, it) { return a + it.qty * bySlug[it.slug].price; }, 0); }
  function updateBadge(pop) {
    $$('.bag b').forEach(function (b) { b.textContent = faD(cartCount()); });
    if (pop) {
      $$('.bag').forEach(function (b) {
        b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop');
      });
    }
  }

  function renderCart() {
    if (!itemsEl) return;
    updateBadge(false);
    var n = cartCount(), sub = subtotal();
    var cntEl = $('#cartCount');
    if (cntEl) cntEl.textContent = n ? fa(n) + ' کالا' : '';
    if (!cart.length) {
      itemsEl.innerHTML = '';
      if (emptyEl) emptyEl.hidden = false;
      if (footEl) footEl.style.display = 'none';
      return;
    }
    if (emptyEl) emptyEl.hidden = true;
    if (footEl) footEl.style.display = '';
    var html = '';
    cart.forEach(function (it, i) {
      var p = bySlug[it.slug];
      var sizeHtml = (p.sizes.length === 1 && p.sizes[0] === 'FREE')
        ? 'تک‌اندازه'
        : 'سایز ' + (/^[0-9]+$/.test(it.size) ? faD(it.size) : '<span dir="ltr">' + esc(it.size) + '</span>');
      html += '<li class="citem" data-i="' + i + '">' +
        '<figure><img src="' + esc(p.img) + '" alt="' + esc(p.name) + '" width="78" height="98"></figure>' +
        '<div class="citem__info">' +
          '<a href="product-' + p.slug + '.html">' + esc(p.name) + '</a>' +
          '<p class="citem__meta">' + sizeHtml + ' · ' + fa(p.price) + ' تومان</p>' +
          '<div class="qty qty--sm" role="group" aria-label="تعداد">' +
            '<button type="button" data-act="dec" aria-label="کاهش تعداد">−</button>' +
            '<b>' + fa(it.qty) + '</b>' +
            '<button type="button" data-act="inc" aria-label="افزایش تعداد">+</button>' +
          '</div>' +
        '</div>' +
        '<div class="citem__end"><b>' + fa(p.price * it.qty) + '</b>' +
          '<button type="button" class="citem__del" data-act="del">حذف</button></div>' +
      '</li>';
    });
    itemsEl.innerHTML = html;
    var free = sub >= D.ship.free;
    var ship = free ? 0 : D.ship.cost;
    var sSub = $('#sumSub'), sShip = $('#sumShip'), sTot = $('#sumTot'), note = $('#shipNote');
    if (sSub) sSub.textContent = fa(sub) + ' تومان';
    if (sShip) sShip.textContent = free ? 'رایگان' : fa(ship) + ' تومان';
    if (sTot) sTot.textContent = fa(sub + ship) + ' تومان';
    if (note) note.textContent = free
      ? 'ارسال این سفارش رایگان است.'
      : 'با ' + fa(D.ship.free - sub) + ' تومان خرید بیشتر، ارسال رایگان می‌شود.';
  }

  function addToCart(slug, size, qty, open) {
    var p = bySlug[slug];
    if (!p) return;
    size = size || p.def;
    qty = Math.max(1, Math.floor(qty || 1));
    var found = null, i;
    for (i = 0; i < cart.length; i++) if (cart[i].slug === slug && cart[i].size === size) { found = cart[i]; break; }
    if (found) found.qty = Math.min(20, found.qty + qty);
    else cart.push({ slug: slug, size: size, qty: qty });
    saveCart(); renderCart(); updateBadge(true);
    if (open) openCart();
    else toast('به سبد اضافه شد: ' + p.name + (sizeTxt(size) === 'تک‌اندازه' ? '' : '، سایز ' + sizeTxt(size)));
  }

  function openCart() {
    if (!drawer) return;
    lastFocus = document.activeElement;
    drawer.classList.remove('paid');
    renderCart();
    body.classList.add('cart-open');
    drawer.setAttribute('aria-hidden', 'false');
    var bag = $('.bag'); if (bag) bag.setAttribute('aria-expanded', 'true');
    syncLock();
    var c = $('#cartClose');
    if (c) setTimeout(function () { c.focus(); }, 80);
  }
  function closeCart() {
    if (!drawer || !body.classList.contains('cart-open')) return;
    body.classList.remove('cart-open');
    drawer.setAttribute('aria-hidden', 'true');
    var bag = $('.bag'); if (bag) bag.setAttribute('aria-expanded', 'false');
    syncLock();
    if (drawer.classList.contains('paid')) {
      setTimeout(function () { drawer.classList.remove('paid'); renderCart(); }, 560);
    }
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  function openSearch() {
    if (!searchEl) return;
    lastFocus = document.activeElement;
    searchEl.classList.add('open');
    searchEl.setAttribute('aria-hidden', 'false');
    syncLock();
    if (searchInput) setTimeout(function () { searchInput.focus(); searchInput.select(); }, 90);
  }
  function closeSearch() {
    if (!searchEl || !searchEl.classList.contains('open')) return;
    searchEl.classList.remove('open');
    searchEl.setAttribute('aria-hidden', 'true');
    syncLock();
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }

  $$('.bag').forEach(function (b) {
    b.addEventListener('click', function () {
      if (body.classList.contains('cart-open')) closeCart(); else openCart();
    });
  });
  if (scrim) scrim.addEventListener('click', closeCart);
  var cartCloseBtn = $('#cartClose');
  if (cartCloseBtn) cartCloseBtn.addEventListener('click', closeCart);
  var doneShop = $('#doneShop');
  if (doneShop) doneShop.addEventListener('click', function () { closeCart(); });

  if (itemsEl) {
    itemsEl.addEventListener('click', function (e) {
      var b = e.target.closest('button[data-act]');
      if (!b) return;
      var li = b.closest('.citem');
      var i = +li.getAttribute('data-i');
      var it = cart[i];
      if (!it) return;
      var act = b.getAttribute('data-act');
      var name = bySlug[it.slug].name;
      if (act === 'inc') it.qty = Math.min(20, it.qty + 1);
      else if (act === 'dec') {
        it.qty -= 1;
        if (it.qty < 1) { cart.splice(i, 1); toast('«' + name + '» از سبد حذف شد.'); }
      } else if (act === 'del') { cart.splice(i, 1); toast('«' + name + '» از سبد حذف شد.'); }
      saveCart(); renderCart(); updateBadge(true);
      var next = itemsEl.querySelector('.citem[data-i="' + Math.min(i, cart.length - 1) + '"] button[data-act="' + (act === 'del' ? 'inc' : act) + '"]');
      if (next) next.focus();
      else { var c = $('#cartClose'); if (c) c.focus(); }
    });
  }

  var checkout = $('#checkout');
  if (checkout) {
    checkout.addEventListener('click', function () {
      if (!cart.length) return;
      var code = 'NM-' + String(Math.floor(10000 + Math.random() * 89999));
      var oc = $('#orderCode');
      if (oc) oc.textContent = code;
      cart = [];
      saveCart(); updateBadge(false);
      if (drawer) drawer.classList.add('paid');
      var cd = $('#cartClose');
      if (cd) setTimeout(function () { cd.focus(); }, 100);
    });
  }

  var openSearchBtn = $('#openSearch');
  if (openSearchBtn) openSearchBtn.addEventListener('click', openSearch);
  var searchClose = $('#searchClose');
  if (searchClose) searchClose.addEventListener('click', closeSearch);
  if (searchEl) {
    searchEl.addEventListener('click', function (e) { if (e.target === searchEl) closeSearch(); });
    $$('.search__hints button', searchEl).forEach(function (b) {
      b.addEventListener('click', function () {
        if (!searchInput) return;
        searchInput.value = b.getAttribute('data-q') || '';
        var f = searchEl.querySelector('form');
        if (f && f.requestSubmit) f.requestSubmit(); else if (f) f.submit();
      });
    });
  }

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      if (searchEl && searchEl.classList.contains('open')) closeSearch();
      else if (body.classList.contains('cart-open')) closeCart();
      setMenu(false);
      return;
    }
    if (e.key === 'Tab') {
      var box = body.classList.contains('cart-open') ? drawer : ((searchEl && searchEl.classList.contains('open')) ? searchEl : null);
      if (!box) return;
      var f = $$('a[href],button:not([disabled]),input,select,textarea,[tabindex]:not([tabindex="-1"])', box).filter(function (el) {
        return el.offsetParent !== null && !el.hidden;
      });
      if (!f.length) return;
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });

  /* ---------- افزودن سریع از کارت‌ها ---------- */
  document.addEventListener('click', function (e) {
    var b = e.target.closest('.card__add');
    if (!b) return;
    e.preventDefault();
    var slug = b.getAttribute('data-slug');
    var p = bySlug[slug];
    if (!p) return;
    addToCart(slug, p.def, 1, false);
  });

  /* ---------- صفحه‌ی اصلی ---------- */
  var word = $('.brand span');
  if (word) {
    var fit = function () {
      word.style.fontSize = '100px';
      var byWidth = 100 * word.parentElement.clientWidth * 0.96 / word.offsetWidth;
      word.style.fontSize = Math.min(byWidth, window.innerHeight * 0.7) + 'px';
    };
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit); else fit();
    window.addEventListener('resize', fit);
  }

  /* ---------- فروشگاه ---------- */
  if (page === 'shop') (function () {
    var grid = $('#pgrid');
    if (!grid) return;
    var cards = $$('.card', grid);
    var data = cards.map(function (c, idx) {
      return {
        el: c, idx: idx,
        cat: c.getAttribute('data-cat'),
        price: +c.getAttribute('data-price'),
        old: +c.getAttribute('data-old') || 0,
        added: +c.getAttribute('data-added') || 0,
        name: (c.getAttribute('data-name') || '').toLowerCase()
      };
    });
    var chips = $$('.chip');
    var q = $('#q'), sort = $('#sort'), countEl = $('#shopCount'), emptyEl = $('#shopEmpty');
    var state = { cat: 'all', q: '', sort: 'new' };

    var sp = new URLSearchParams(window.location.search);
    var c0 = sp.get('cat');
    if (c0 && chips.some(function (ch) { return ch.getAttribute('data-cat') === c0; })) state.cat = c0;
    state.q = (sp.get('q') || '').trim();
    var s0 = sp.get('sort');
    if (s0 && ['new', 'cheap', 'expensive', 'off'].indexOf(s0) >= 0) state.sort = s0;
    if (q) q.value = state.q;
    if (sort) sort.value = state.sort;

    function syncChips() {
      chips.forEach(function (ch) {
        var on = ch.getAttribute('data-cat') === state.cat;
        ch.classList.toggle('on', on);
        ch.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
    }
    function syncURL() {
      var p = new URLSearchParams();
      if (state.cat !== 'all') p.set('cat', state.cat);
      if (state.q) p.set('q', state.q);
      if (state.sort !== 'new') p.set('sort', state.sort);
      var s = p.toString();
      try { history.replaceState(null, '', 'shop.html' + (s ? '?' + s : '')); } catch (e) {}
    }
    function apply() {
      var terms = state.q.toLowerCase().split(/\s+/).filter(Boolean);
      var vis = data.filter(function (d) {
        if (state.cat !== 'all' && d.cat !== state.cat) return false;
        for (var i = 0; i < terms.length; i++) if (d.name.indexOf(terms[i]) < 0) return false;
        return true;
      });
      vis.sort(function (a, b) {
        if (state.sort === 'cheap') return a.price - b.price;
        if (state.sort === 'expensive') return b.price - a.price;
        if (state.sort === 'off') {
          var oa = a.old ? (a.old - a.price) / a.old : 0;
          var ob = b.old ? (b.old - b.price) / b.old : 0;
          return ob - oa || b.added - a.added;
        }
        return b.added - a.added;
      });
      var keep = {};
      vis.forEach(function (d) { keep[d.idx] = 1; });
      data.forEach(function (d) { d.el.hidden = !keep[d.idx]; });
      vis.forEach(function (d) { grid.appendChild(d.el); });
      if (countEl) countEl.innerHTML = '<b>' + fa(vis.length) + '</b> کالا' + (state.q ? ' برای «' + esc(state.q) + '»' : '');
      grid.hidden = vis.length === 0;
      if (emptyEl) emptyEl.hidden = vis.length > 0;
      syncChips();
      syncURL();
    }
    chips.forEach(function (ch) {
      ch.addEventListener('click', function () { state.cat = ch.getAttribute('data-cat'); apply(); });
    });
    var deb;
    if (q) q.addEventListener('input', function () {
      clearTimeout(deb);
      deb = setTimeout(function () { state.q = q.value.trim(); apply(); }, 160);
    });
    if (sort) sort.addEventListener('change', function () { state.sort = sort.value; apply(); });
    var shopForm = $('#shopForm');
    if (shopForm) shopForm.addEventListener('submit', function (e) {
      e.preventDefault();
      state.q = q ? q.value.trim() : '';
      apply();
    });
    var reset = $('#shopReset');
    if (reset) reset.addEventListener('click', function () {
      state = { cat: 'all', q: '', sort: 'new' };
      if (q) q.value = '';
      if (sort) sort.value = 'new';
      apply();
    });
    apply();
  })();

  /* ---------- صفحه‌ی کالا ---------- */
  if (page === 'product') (function () {
    var main = $('.pdp');
    if (!main) return;
    var slug = main.getAttribute('data-slug');
    var p = bySlug[slug];
    if (!p) return;

    var gmain = $('#gmain');
    var thumbs = $$('.gallery__thumbs button');
    thumbs.forEach(function (b) {
      b.addEventListener('click', function () {
        thumbs.forEach(function (x) {
          var on = x === b;
          x.classList.toggle('on', on);
          x.setAttribute('aria-current', on ? 'true' : 'false');
        });
        if (gmain) {
          gmain.src = b.getAttribute('data-src');
          gmain.alt = b.getAttribute('data-alt') || p.name;
        }
      });
    });

    var needSize = p.sizes.length > 1;
    var chosen = needSize ? null : p.sizes[0];
    var sizeBtns = $$('.sizes button');
    var err = $('#sizeErr');
    var group = $('.sizes');
    sizeBtns.forEach(function (b) {
      b.addEventListener('click', function () {
        chosen = b.getAttribute('data-size');
        sizeBtns.forEach(function (x) {
          var on = x === b;
          x.setAttribute('aria-checked', on ? 'true' : 'false');
          x.tabIndex = on ? 0 : -1;
        });
        if (err) err.hidden = true;
      });
    });
    $$('.sizes').forEach(function (grp) {
      grp.addEventListener('keydown', function (e) {
        var k = e.key;
        if (k !== 'ArrowRight' && k !== 'ArrowLeft' && k !== 'ArrowUp' && k !== 'ArrowDown') return;
        var bs = $$('button', grp);
        var i = bs.indexOf(document.activeElement);
        if (i < 0) return;
        e.preventDefault();
        var n = (k === 'ArrowLeft' || k === 'ArrowDown') ? (i + 1) % bs.length : (i - 1 + bs.length) % bs.length;
        bs[n].focus();
        bs[n].click();
      });
    });

    var qty = 1, qVal = $('#qVal');
    function showQty() { if (qVal) qVal.textContent = faD(qty); }
    var qInc = $('#qInc'), qDec = $('#qDec');
    if (qInc) qInc.addEventListener('click', function () { qty = Math.min(9, qty + 1); showQty(); });
    if (qDec) qDec.addEventListener('click', function () { qty = Math.max(1, qty - 1); showQty(); });

    var addBtn = $('#addCart');
    if (addBtn) addBtn.addEventListener('click', function () {
      if (needSize && !chosen) {
        if (err) err.hidden = false;
        if (group) {
          group.classList.remove('shake'); void group.offsetWidth; group.classList.add('shake');
          var f = group.querySelector('button');
          if (f) f.focus();
        }
        return;
      }
      addToCart(slug, chosen || p.def, qty, true);
      qty = 1; showQty();
    });
  })();

  /* ---------- تماس ---------- */
  if (page === 'contact') (function () {
    var form = $('#cform');
    if (!form) return;
    var done = $('#cdone');
    var fields = {
      name: { el: $('#fname'), test: function (v) { return v.trim().length >= 2; } },
      email: { el: $('#femail'), test: function (v) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()); } },
      msg: { el: $('#fmsg'), test: function (v) { return v.trim().length >= 10; } }
    };
    function check(k) {
      var f = fields[k];
      var ok = f.test(f.el.value);
      var wrap = f.el.closest('.field');
      if (wrap) wrap.classList.toggle('err', !ok);
      return ok;
    }
    Object.keys(fields).forEach(function (k) {
      fields[k].el.addEventListener('input', function () {
        var wrap = fields[k].el.closest('.field');
        if (wrap && wrap.classList.contains('err')) check(k);
      });
    });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var ok = true, firstBad = null;
      Object.keys(fields).forEach(function (k) {
        var good = check(k);
        if (!good) { ok = false; if (!firstBad) firstBad = fields[k].el; }
      });
      if (!ok) { if (firstBad) firstBad.focus(); return; }
      form.hidden = true;
      if (done) {
        done.hidden = false;
        var h = done.querySelector('h3');
        if (h) h.focus();
      }
    });
    var again = $('#cagain');
    if (again) again.addEventListener('click', function () {
      form.reset();
      Object.keys(fields).forEach(function (k) {
        var wrap = fields[k].el.closest('.field');
        if (wrap) wrap.classList.remove('err');
      });
      form.hidden = false;
      if (done) done.hidden = true;
      fields.name.el.focus();
    });
  })();

  /* ---------- شروع ---------- */
  renderCart();
})();
