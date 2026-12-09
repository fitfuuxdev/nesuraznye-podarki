(function () {
  'use strict';
  const $ = (s, c) => (c || document).querySelector(s);
  const $$ = (s, c) => Array.from((c || document).querySelectorAll(s));
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = window.matchMedia('(pointer: fine)').matches;
  const desktop = () => window.innerWidth > 900;

  /* ---------- loader ---------- */
  const loader = $('#loader');
  const loaderNum = $('#loaderNum');
  const loaderBar = $('#loaderBar');
  if (loader) {
    document.body.classList.add('is-loading');
    const started = performance.now();
    let progress = 0;
    let finished = false;
    const setProgress = (v) => {
      progress = Math.max(progress, Math.min(100, v));
      if (loaderNum) loaderNum.textContent = String(Math.round(progress));
      if (loaderBar) loaderBar.style.width = progress + '%';
    };
    const tick = setInterval(() => {
      if (finished) return;
      setProgress(progress + Math.random() * 12 + 2);
      if (progress > 88) setProgress(88);
    }, 130);
    const finish = () => {
      if (finished) return;
      finished = true;
      clearInterval(tick);
      setProgress(100);
      const wait = Math.max(0, 520 - (performance.now() - started));
      setTimeout(() => {
        loader.classList.add('is-done');
        document.body.classList.remove('is-loading');
        setTimeout(() => { loader.style.display = 'none'; }, 1000);
      }, wait);
    };
    if (document.readyState === 'complete') finish();
    else window.addEventListener('load', finish);
    setTimeout(finish, 3500);
  }

  /* ---------- image loading (never hide photos) ---------- */
  $$('img[src*="assets/img/web/"]').forEach((img) => {
    img.classList.add('lazy-img');
    const done = () => img.classList.add('is-loaded');
    if (img.complete) done();
    else {
      img.addEventListener('load', done, { once: true });
      img.addEventListener('error', () => {
        if (img.dataset.fallback) return;
        const src = img.getAttribute('src') || '';
        if (src.indexOf('.webp') > -1) {
          img.dataset.fallback = '1';
          img.setAttribute('src', src.replace('/web/', '/fallback/').replace('.webp', '.jpg'));
        }
        done();
      }, { once: true });
    }
  });
  window.addEventListener('load', () => { $$('.lazy-img').forEach((i) => i.classList.add('is-loaded')); });
  setTimeout(() => { $$('.lazy-img').forEach((i) => i.classList.add('is-loaded')); }, 2000);

  /* ---------- custom cursor ---------- */
  if (fine && !reduce) {
    const cursor = $('#cursor');
    if (cursor) {
      document.body.classList.add('has-cursor');
      const dot = $('.cursor__dot', cursor);
      const ring = $('.cursor__ring', cursor);
      let tx = window.innerWidth / 2, ty = window.innerHeight / 2;
      let rx = tx, ry = ty;
      let visible = false;
      window.addEventListener('pointermove', (e) => {
        tx = e.clientX; ty = e.clientY;
        if (!visible) { visible = true; cursor.style.opacity = '1'; }
      }, { passive: true });
      const loop = () => {
        rx += (tx - rx) * 0.18;
        ry += (ty - ry) * 0.18;
        dot.style.transform = 'translate3d(' + tx + 'px,' + ty + 'px,0) translate(-50%,-50%)';
        ring.style.transform = 'translate3d(' + rx + 'px,' + ry + 'px,0) translate(-50%,-50%)';
        requestAnimationFrame(loop);
      };
      requestAnimationFrame(loop);
      document.addEventListener('pointerover', (e) => {
        const t = e.target.closest('a,button,.shot,.product,.tab');
        cursor.classList.toggle('is-link', !!t);
        cursor.classList.toggle('is-view', !!(e.target.closest('.shot')));
      });
      document.addEventListener('pointerout', (e) => {
        if (!e.relatedTarget) cursor.classList.remove('is-link', 'is-view');
      });
    }
  }

  /* ---------- title word reveal ---------- */
  if (!reduce) {
    $$('.section-title').forEach((title) => {
      const words = [];
      const walk = (node) => {
        Array.from(node.childNodes).forEach((child) => {
          if (child.nodeType === 3) {
            const parts = child.nodeValue.split(/(\s+)/);
            const frag = document.createDocumentFragment();
            parts.forEach((part) => {
              if (!part) return;
              if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
              const w = document.createElement('span');
              w.className = 'w';
              const inner = document.createElement('i');
              inner.textContent = part;
              w.appendChild(inner);
              frag.appendChild(w);
              words.push(inner);
            });
            node.replaceChild(frag, child);
          } else if (child.nodeType === 1 && child.tagName !== 'BR') {
            walk(child);
          }
        });
      };
      walk(title);
      words.forEach((w, i) => { w.style.transitionDelay = Math.min(i * 45, 300) + 'ms'; });
      title.classList.add('title-split');
    });
  }

  /* ---------- section observer: dots, nav, header ---------- */
  const sectionIds = ['about', 'catalog', 'wrapping', 'gallery', 'reviews', 'faq', 'contact'];
  const dots = new Map();
  $$('.section-dots a').forEach((a) => dots.set(a.dataset.dot, a));
  const navLinks = $$('.nav a');
  const setActive = (id) => {
    dots.forEach((a, key) => a.classList.toggle('is-active', key === id));
    navLinks.forEach((a) => a.classList.toggle('is-active', a.getAttribute('href') === '#' + id));
  };
  navLinks.forEach((a) => a.addEventListener('click', () => {
    const href = a.getAttribute('href') || '';
    if (href.charAt(0) === '#') setActive(href.slice(1));
  }));
  if ('IntersectionObserver' in window) {
    const so = new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.isIntersecting) setActive(e.target.id); });
    }, { rootMargin: '-45% 0px -45% 0px' });
    sectionIds.forEach((id) => { const el = document.getElementById(id); if (el) so.observe(el); });
  }

  /* ---------- header hide on scroll down, back to top ---------- */
  const header = $('#header');
  const toTop = $('#toTop');
  let lastY = window.scrollY;
  window.addEventListener('scroll', () => {
    const y = window.scrollY;
    if (header) {
      if (y > lastY + 6 && y > 480) header.classList.add('is-hidden');
      else if (y < lastY - 6 || y < 200) header.classList.remove('is-hidden');
    }
    if (toTop) toTop.classList.toggle('is-visible', y > 1000);
    if (y < 520) setActive('top');
    lastY = y;
  }, { passive: true });
  if (toTop) toTop.addEventListener('click', () => window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' }));

  /* ---------- product tilt + spotlight ---------- */
  if (fine && !reduce) {
    $$('.product').forEach((card) => {
      card.addEventListener('pointermove', (e) => {
        if (!desktop()) return;
        const r = card.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width;
        const py = (e.clientY - r.top) / r.height;
        card.style.setProperty('--mx', (px * 100).toFixed(1) + '%');
        card.style.setProperty('--my', (py * 100).toFixed(1) + '%');
        card.style.transform = 'perspective(900px) rotateX(' + ((0.5 - py) * 7).toFixed(2) + 'deg) rotateY(' + ((px - 0.5) * 7).toFixed(2) + 'deg) translateY(-5px)';
      });
      card.addEventListener('pointerleave', () => { card.style.transform = ''; });
    });

    const heroVisual = $('.hero__visual');
    if (heroVisual) {
      heroVisual.addEventListener('pointermove', (e) => {
        if (!desktop()) return;
        const r = heroVisual.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width - 0.5;
        const py = (e.clientY - r.top) / r.height - 0.5;
        heroVisual.style.transform = 'perspective(1100px) rotateX(' + (-py * 4).toFixed(2) + 'deg) rotateY(' + (px * 4).toFixed(2) + 'deg)';
      });
      heroVisual.addEventListener('pointerleave', () => { heroVisual.style.transform = ''; });
    }

    /* magnetic buttons */
    $$('.btn').forEach((btn) => {
      btn.addEventListener('pointermove', (e) => {
        if (!desktop()) return;
        const r = btn.getBoundingClientRect();
        const x = (e.clientX - r.left - r.width / 2) * 0.09;
        const y = (e.clientY - r.top - r.height / 2) * 0.14;
        btn.style.transform = 'translate(' + x.toFixed(1) + 'px,' + (y - 2).toFixed(1) + 'px)';
      });
      btn.addEventListener('pointerleave', () => { btn.style.transform = ''; });
    });
  }

  /* ---------- FAQ smooth height ---------- */
  $$('.accordion details').forEach((det) => {
    const body = $('.accordion__body', det);
    if (!body) return;
    const summary = $('summary', det);
    let animating = false;
    summary.addEventListener('click', (e) => {
      e.preventDefault();
      if (animating) return;
      animating = true;
      if (det.open) {
        body.style.height = body.scrollHeight + 'px';
        body.style.paddingBottom = '1.4rem';
        requestAnimationFrame(() => {
          body.style.height = '0px';
          body.style.paddingBottom = '0px';
        });
        setTimeout(() => { det.open = false; body.style.height = ''; body.style.paddingBottom = ''; animating = false; }, 430);
      } else {
        det.open = true;
        const target = body.scrollHeight;
        body.style.height = '0px';
        body.style.paddingBottom = '0px';
        requestAnimationFrame(() => {
          body.style.height = target + 'px';
          body.style.paddingBottom = '1.4rem';
        });
        setTimeout(() => { body.style.height = ''; body.style.paddingBottom = ''; animating = false; }, 440);
      }
    });
  });

  /* ---------- reviews progress ---------- */
  const track = $('#reviewsTrack');
  const revBar = $('#revBar');
  if (track && revBar) {
    const upd = () => {
      const max = track.scrollWidth - track.clientWidth;
      const p = max > 0 ? track.scrollLeft / max : 0;
      revBar.style.width = (12 + p * 88) + '%';
    };
    track.addEventListener('scroll', upd, { passive: true });
    upd();
  }

  /* ---------- fly to cart ---------- */
  const fab = $('#cartFab');
  $$('[data-add]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (reduce || !fab) return;
      const from = btn.getBoundingClientRect();
      const to = fab.getBoundingClientRect();
      const b = document.createElement('span');
      b.className = 'fly-balloon';
      b.style.left = (from.left + from.width / 2 - 13) + 'px';
      b.style.top = (from.top + from.height / 2 - 16) + 'px';
      document.body.appendChild(b);
      const dx = (to.left + to.width / 2) - (from.left + from.width / 2);
      const dy = (to.top + to.height / 2) - (from.top + from.height / 2);
      const anim = b.animate([
        { transform: 'translate(0,0) scale(1)', opacity: 1 },
        { transform: 'translate(' + dx * 0.45 + 'px,' + (dy * 0.35 - 70) + 'px) scale(1.15)', opacity: 1, offset: 0.55 },
        { transform: 'translate(' + dx + 'px,' + dy + 'px) scale(.25)', opacity: 0 }
      ], { duration: 780, easing: 'cubic-bezier(.3,.7,.3,1)' });
      anim.onfinish = () => { b.remove(); fab.classList.add('is-bump'); setTimeout(() => fab.classList.remove('is-bump'), 550); };
    });
  });

  /* ---------- smooth in-page nav (dots) ---------- */
  $$('.section-dots a').forEach((a) => {
    a.addEventListener('click', (e) => {
      const id = a.getAttribute('href');
      const t = id === '#top' ? document.body : document.querySelector(id);
      if (!t) return;
      e.preventDefault();
      const y = id === '#top' ? 0 : t.getBoundingClientRect().top + window.scrollY - 80;
      setActive(id === '#top' ? 'top' : id.slice(1));
      window.scrollTo({ top: y, behavior: reduce ? 'auto' : 'smooth' });
    });
  });
})();
