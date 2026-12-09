(function () {
  'use strict';
  const $ = (s, c) => (c || document).querySelector(s);
  const $$ = (s, c) => Array.from((c || document).querySelectorAll(s));
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const money = new Intl.NumberFormat('ru-RU');
  const PHONE = '79332004044';

  document.addEventListener('DOMContentLoaded', () => {
    document.body.classList.add('is-loaded');

    /* ---------- header & progress ---------- */
    const header = $('#header');
    const bar = $('#scrollbar');
    const onScroll = () => {
      const y = window.scrollY || 0;
      header.classList.toggle('is-stuck', y > 24);
      const h = document.documentElement.scrollHeight - window.innerHeight;
      bar.style.width = (h > 0 ? Math.min(100, (y / h) * 100) : 0) + '%';
      parallax(y);
    };

    /* ---------- reveal ---------- */
    const reveal = $$('[data-reveal]');
    if ('IntersectionObserver' in window && !reduce) {
      const io = new IntersectionObserver((entries) => {
        entries.forEach((e) => {
          if (!e.isIntersecting) return;
          const el = e.target;
          const siblings = el.parentElement ? Array.from(el.parentElement.children).filter((n) => n.hasAttribute('data-reveal')) : [el];
          const idx = Math.max(0, siblings.indexOf(el));
          el.style.transitionDelay = Math.min(idx * 80, 320) + 'ms';
          el.classList.add('is-in');
          io.unobserve(el);
        });
      }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
      reveal.forEach((el) => io.observe(el));
    } else {
      reveal.forEach((el) => el.classList.add('is-in'));
    }
    setTimeout(() => {
      if (!document.querySelector('[data-reveal].is-in')) reveal.forEach((el) => el.classList.add('is-in'));
    }, 2600);

    /* ---------- counters ---------- */
    const stats = $$('.stat[data-count]');
    const animateCount = (el) => {
      const target = parseFloat(el.dataset.count);
      const dec = parseInt(el.dataset.decimals || '0', 10);
      const out = $('span', el);
      if (!out) return;
      if (reduce) { out.textContent = target.toLocaleString('ru-RU'); return; }
      const start = performance.now();
      const dur = 1400;
      const tick = (now) => {
        const p = Math.min(1, (now - start) / dur);
        const eased = 1 - Math.pow(1 - p, 3);
        const val = target * eased;
        out.textContent = dec ? val.toFixed(dec).replace('.', ',') : Math.round(val).toString();
        if (p < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    };
    if ('IntersectionObserver' in window) {
      const io2 = new IntersectionObserver((es) => {
        es.forEach((e) => { if (e.isIntersecting) { animateCount(e.target); io2.unobserve(e.target); } });
      }, { threshold: 0.5 });
      stats.forEach((s) => io2.observe(s));
    } else stats.forEach(animateCount);

    /* ---------- parallax ---------- */
    const pxEls = $$('[data-parallax]');
    let ticking = false;
    function parallax(y) {
      if (reduce || window.innerWidth < 900) {
        pxEls.forEach((el) => { el.style.transform = ''; });
        return;
      }
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        pxEls.forEach((el) => {
          const rect = el.parentElement.getBoundingClientRect();
          const shift = (rect.top + rect.height / 2 - window.innerHeight / 2) * parseFloat(el.dataset.parallax || '0.05');
          el.style.transform = 'translate3d(0,' + shift.toFixed(1) + 'px,0)';
        });
        ticking = false;
      });
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    /* ---------- opening status (Krasnoyarsk, UTC+7) ---------- */
    const statusEl = $('#status');
    const statusText = $('#statusText');
    const updateStatus = () => {
      try {
        const parts = new Intl.DateTimeFormat('ru-RU', { timeZone: 'Asia/Krasnoyarsk', hour: '2-digit', minute: '2-digit', hour12: false }).formatToParts(new Date());
        const get = (t) => parseInt((parts.find((p) => p.type === t) || {}).value, 10);
        const h = get('hour'), m = get('minute');
        const mins = h * 60 + m;
        const open = mins >= 600 && mins < 1200;
        if (statusEl) {
          statusEl.classList.toggle('is-closed', !open);
          statusEl.innerHTML = '<i></i>' + (open ? 'Открыто до 20:00' : 'Закрыто · откроемся в 10:00');
        }
        if (statusText) statusText.textContent = open ? 'Сейчас открыто · до 20:00' : 'Сейчас закрыто · откроемся в 10:00';
      } catch (e) { /* keep static text */ }
    };
    updateStatus();
    setInterval(updateStatus, 60000);

    /* ---------- mobile menu ---------- */
    const burger = $('#burger');
    const menu = $('#mobilemenu');
    let menuTimer;
    const setMenu = (open) => {
      burger.setAttribute('aria-expanded', String(open));
      burger.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
      document.body.classList.toggle('is-locked', open);
      clearTimeout(menuTimer);
      if (open) {
        menu.hidden = false;
        requestAnimationFrame(() => menu.classList.add('is-open'));
      } else {
        menu.classList.remove('is-open');
        menuTimer = setTimeout(() => { menu.hidden = true; }, 450);
      }
    };
    burger.addEventListener('click', () => setMenu(burger.getAttribute('aria-expanded') !== 'true'));
    $$('a', menu).forEach((a) => a.addEventListener('click', () => setMenu(false)));
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && burger.getAttribute('aria-expanded') === 'true') setMenu(false);
    });

    /* ---------- catalog tabs ---------- */
    const tabs = $$('.tab');
    const products = $$('.product');
    tabs.forEach((tab) => tab.addEventListener('click', () => {
      tabs.forEach((t) => { t.classList.remove('is-active'); t.setAttribute('aria-selected', 'false'); });
      tab.classList.add('is-active');
      tab.setAttribute('aria-selected', 'true');
      const f = tab.dataset.filter;
      products.forEach((p) => {
        const show = f === 'all' || p.dataset.group === f;
        p.classList.toggle('is-hidden', !show);
      });
    }));

    /* ---------- cart ---------- */
    const cart = new Map();
    const fab = $('#cartFab');
    const dialog = $('#cartDialog');
    const cartItems = $('#cartItems');
    const cartEmpty = $('#cartEmpty');
    const cartCount = $('#cartCount');
    const cartTotal = $('#cartTotal');
    const cartSum = $('#cartSum');
    const promoInput = $('#promo');
    const promoMsg = $('#promoMsg');
    const orderLink = $('#cartOrder');
    let discount = 0;

    try {
      const saved = JSON.parse(localStorage.getItem('nr-cart') || '[]');
      saved.forEach((it) => { if (it && it.id) cart.set(it.id, it); });
    } catch (e) { /* storage unavailable */ }

    const persist = () => {
      try { localStorage.setItem('nr-cart', JSON.stringify(Array.from(cart.values()))); } catch (e) { /* ignore */ }
    };
    const subtotal = () => Array.from(cart.values()).reduce((s, i) => s + i.price * i.qty, 0);
    const total = () => Math.round(subtotal() * (1 - discount));

    function renderCart() {
      const items = Array.from(cart.values());
      const count = items.reduce((s, i) => s + i.qty, 0);
      cartItems.innerHTML = '';
      items.forEach((it) => {
        const row = document.createElement('div');
        row.className = 'cart-item';
        row.innerHTML =
          '<div><div class="cart-item__name">' + it.name + '</div>' +
          '<div class="cart-item__price">' + money.format(it.price) + ' ₽ × ' + it.qty + '</div></div>' +
          '<div class="cart-item__controls">' +
          '<button type="button" data-dec="' + it.id + '" aria-label="Убрать одну штуку"><svg><use href="#i-minus"/></svg></button>' +
          '<span class="cart-item__qty">' + it.qty + '</span>' +
          '<button type="button" data-inc="' + it.id + '" aria-label="Добавить одну штуку"><svg><use href="#i-plus"/></svg></button>' +
          '</div>';
        cartItems.appendChild(row);
      });
      cartEmpty.hidden = items.length > 0;
      cartCount.textContent = String(count);
      cartTotal.textContent = money.format(total()) + ' ₽';
      cartSum.textContent = money.format(total()) + ' ₽';
      fab.hidden = count === 0;
      orderLink.href = buildOrder(items);
      orderLink.setAttribute('aria-disabled', count === 0 ? 'true' : 'false');
      orderLink.style.opacity = count === 0 ? '.45' : '1';
      orderLink.style.pointerEvents = count === 0 ? 'none' : '';
    }

    function buildOrder(items) {
      let text = 'Здравствуйте! Хочу заказать в «НесуРазные подарки» (заказ с сайта):\n';
      items.forEach((i) => { text += '• ' + i.name + ' — ' + i.qty + ' шт. × ' + money.format(i.price) + ' ₽\n'; });
      if (discount) text += '\nПромокод «2гис»: −15%\n';
      text += '\nИтого: ' + money.format(total()) + ' ₽';
      if (!items.length) text = 'Здравствуйте! Хочу подобрать шары и подарок в «НесуРазные подарки».';
      return 'https://wa.me/' + PHONE + '?text=' + encodeURIComponent(text);
    }

    function addToCart(id, name, price) {
      const cur = cart.get(id);
      if (cur) cur.qty += 1;
      else cart.set(id, { id: id, name: name, price: price, qty: 1 });
      persist();
      renderCart();
    }

    $$('[data-add]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const card = btn.closest('.product');
        addToCart(card.dataset.id, card.dataset.name, parseInt(card.dataset.price, 10));
        btn.classList.add('is-added');
        btn.innerHTML = '<svg><use href="#i-plus"/></svg>';
        setTimeout(() => btn.classList.remove('is-added'), 800);
      });
    });

    cartItems.addEventListener('click', (e) => {
      const inc = e.target.closest('[data-inc]');
      const dec = e.target.closest('[data-dec]');
      if (inc) { const it = cart.get(inc.dataset.inc); if (it) it.qty += 1; }
      if (dec) {
        const it = cart.get(dec.dataset.dec);
        if (it) { it.qty -= 1; if (it.qty <= 0) cart.delete(it.id); }
      }
      persist(); renderCart();
    });

    fab.addEventListener('click', () => { dialog.showModal(); document.body.classList.add('is-locked'); });
    $('#cartClose').addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); });
    dialog.addEventListener('close', () => document.body.classList.remove('is-locked'));

    const promoBtn = $('#promoBtn');
    const applyPromo = () => {
      const code = promoInput.value.trim().toLowerCase().replace(/\s+/g, '');
      if (code === '2гис' || code === '2gis') {
        discount = 0.15;
        promoMsg.textContent = 'Промокод применён: −15% на заказ шаров.';
        promoMsg.className = 'is-ok';
      } else if (!code) {
        discount = 0;
        promoMsg.textContent = 'Введите промокод или оставьте поле пустым.';
        promoMsg.className = '';
      } else {
        discount = 0;
        promoMsg.textContent = 'Такого промокода нет. Подсказка: он есть в самом верху сайта.';
        promoMsg.className = 'is-error';
      }
      renderCart();
    };
    promoBtn.addEventListener('click', applyPromo);
    promoInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); applyPromo(); } });
    renderCart();

    /* ---------- reviews slider ---------- */
    const track = $('#reviewsTrack');
    const step = () => {
      const card = track.querySelector('.review');
      return card ? card.getBoundingClientRect().width + 14 : 320;
    };
    $('#revNext').addEventListener('click', () => track.scrollBy({ left: step(), behavior: reduce ? 'auto' : 'smooth' }));
    $('#revPrev').addEventListener('click', () => track.scrollBy({ left: -step(), behavior: reduce ? 'auto' : 'smooth' }));
    track.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight') { e.preventDefault(); track.scrollBy({ left: step(), behavior: 'smooth' }); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); track.scrollBy({ left: -step(), behavior: 'smooth' }); }
    });

    /* ---------- gallery lightbox ---------- */
    const shots = $$('.shot');
    const lightbox = $('#lightbox');
    const lbImg = $('#lbImg');
    const lbCap = $('#lbCaption');
    const lbCount = $('#lbCounter');
    let lbIndex = 0;
    const openLb = (i) => {
      lbIndex = (i + shots.length) % shots.length;
      const s = shots[lbIndex];
      lbImg.src = s.dataset.full;
      lbImg.alt = s.querySelector('img') ? s.querySelector('img').alt : '';
      lbCap.textContent = s.dataset.caption || '';
      lbCount.textContent = String(lbIndex + 1).padStart(2, '0') + ' / ' + String(shots.length).padStart(2, '0');
      if (!lightbox.open) { lightbox.showModal(); document.body.classList.add('is-locked'); }
    };
    shots.forEach((s, i) => s.addEventListener('click', () => openLb(i)));
    $('#lbClose').addEventListener('click', () => lightbox.close());
    $('#lbPrev').addEventListener('click', () => openLb(lbIndex - 1));
    $('#lbNext').addEventListener('click', () => openLb(lbIndex + 1));
    lightbox.addEventListener('click', (e) => { if (e.target === lightbox) lightbox.close(); });
    lightbox.addEventListener('close', () => document.body.classList.remove('is-locked'));
    lightbox.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight') { e.preventDefault(); openLb(lbIndex + 1); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); openLb(lbIndex - 1); }
    });
    let touchX = null;
    lightbox.addEventListener('touchstart', (e) => { touchX = e.changedTouches[0].clientX; }, { passive: true });
    lightbox.addEventListener('touchend', (e) => {
      if (touchX === null) return;
      const dx = e.changedTouches[0].clientX - touchX;
      if (Math.abs(dx) > 50) openLb(lbIndex + (dx < 0 ? 1 : -1));
      touchX = null;
    }, { passive: true });

    /* ---------- order form ---------- */
    const form = $('#orderForm');
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = $('#fName');
      const msg = $('#fMsg');
      let ok = true;
      [name, msg].forEach((f) => {
        const bad = !f.value.trim();
        f.classList.toggle('is-invalid', bad);
        if (bad) ok = false;
      });
      if (!ok) { (name.value.trim() ? msg : name).focus(); return; }
      const text = 'Здравствуйте! Меня зовут ' + name.value.trim() + '.\n' + msg.value.trim() + '\n\n(сообщение с сайта)';
      window.open('https://wa.me/' + PHONE + '?text=' + encodeURIComponent(text), '_blank', 'noopener');
    });
    ['fName', 'fMsg'].forEach((id) => {
      const f = document.getElementById(id);
      f.addEventListener('input', () => f.classList.remove('is-invalid'));
    });

    /* ---------- smooth anchors with header offset ---------- */
    $$('a[href^="#"]').forEach((a) => {
      a.addEventListener('click', (e) => {
        const id = a.getAttribute('href');
        if (!id || id === '#') return;
        const target = document.querySelector(id);
        if (!target) return;
        e.preventDefault();
        const top = target.getBoundingClientRect().top + window.scrollY - (window.innerWidth < 900 ? 74 : 84);
        window.scrollTo({ top: top, behavior: reduce ? 'auto' : 'smooth' });
        history.replaceState(null, '', id);
      });
    });
  });
})();
