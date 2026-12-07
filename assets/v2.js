(function () {
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Smooth (eased) scrolling for mouse wheel and anchor links; touch keeps native scrolling
  var lenis = null;
  if (!reduce && window.Lenis) {
    lenis = new window.Lenis({ duration: 1.15, easing: function (t) { return Math.min(1, 1.001 - Math.pow(2, -10 * t)); }, smoothWheel: true, anchors: { offset: window.matchMedia('(max-width: 734px)').matches ? -128 : window.matchMedia('(max-width: 1024px)').matches ? -140 : -96 } });
    window.lenis = lenis;
    (function raf(t) { lenis.raf(t); requestAnimationFrame(raf); })(performance.now());
  }
  // Loading screen: hold scrolling and the hero's reveals until the curtain lifts (see loader_body in the generator)
  function whenShown(fn) {
    if (document.documentElement.classList.contains('ifx-hold')) document.addEventListener('ifx:reveal', fn, { once: true });
    else fn();
  }
  if (lenis && document.documentElement.classList.contains('ifx-hold')) { lenis.stop(); whenShown(function () { lenis.start(); }); }
  var hdr = document.getElementById('hdr');
  var burger = hdr.querySelector('.burger');

  // Header: full-width white bar with the links in a centred capsule; it gains a soft shadow once the page scrolls
  function onScroll() { hdr.classList.toggle('scrolled', window.scrollY > 24); }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // Mobile menu
  function setMenu(open) {
    hdr.classList.toggle('menu-open', open);
    burger.setAttribute('aria-expanded', open);
    burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    document.body.style.overflow = open ? 'hidden' : '';
    if (lenis) { if (open) lenis.stop(); else lenis.start(); }
  }
  burger.addEventListener('click', function () { setMenu(!hdr.classList.contains('menu-open')); });
  hdr.querySelectorAll('.nav a').forEach(function (a) { a.addEventListener('click', function () { setMenu(false); closeAll(); }); });

  // Dropdowns: hover on desktop, click/tap anywhere, Escape/outside closes
  var dds = [].slice.call(hdr.querySelectorAll('.dd'));
  var hoverable = window.matchMedia('(hover: hover) and (min-width: 1025px)');
  // On tablets and phones an open menu sits over a dimmed page; tapping the dim closes it (outside click)
  var dim = document.createElement('div'); dim.className = 'hdr-dim'; dim.setAttribute('aria-hidden', 'true'); document.body.appendChild(dim);
  function setDD(dd, open) { dd.classList.toggle('open', open); dd.querySelector('button').setAttribute('aria-expanded', open); dim.classList.toggle('on', !!hdr.querySelector('.dd.open')); }
  function closeAll(except) { dds.forEach(function (d) { if (d !== except) setDD(d, false); }); }
  dds.forEach(function (dd) {
    var btn = dd.querySelector('button'), t, hoverAt = 0;
    btn.addEventListener('click', function (e) {
      e.stopPropagation();
      if (hoverable.matches && Date.now() - hoverAt < 600) { setDD(dd, true); return; }
      closeAll(dd); setDD(dd, !dd.classList.contains('open'));
    });
    dd.addEventListener('mouseenter', function () { if (!hoverable.matches) return; clearTimeout(t); if (!dd.classList.contains('open')) hoverAt = Date.now(); closeAll(dd); setDD(dd, true); });
    dd.addEventListener('mouseleave', function () { if (!hoverable.matches) return; t = setTimeout(function () { setDD(dd, false); }, 160); });
  });
  document.addEventListener('click', function (e) { if (!e.target.closest('.dd')) closeAll(); });
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    var open = hdr.querySelector('.dd.open'); closeAll();
    if (open) open.querySelector('button').focus(); else if (hdr.classList.contains('menu-open')) { setMenu(false); burger.focus(); }
  });

  var hasIO = 'IntersectionObserver' in window;

  // Reveal on scroll
  var rv = [].slice.call(document.querySelectorAll('.rv'));
  whenShown(function () {
    if (reduce || !hasIO) rv.forEach(function (el) { el.classList.add('in'); });
    else {
      var rio = new IntersectionObserver(function (es) {
        es.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('in'); rio.unobserve(en.target); } });
      }, { rootMargin: '0px 0px -8% 0px' });
      rv.forEach(function (el) { rio.observe(el); });
    }
  });

  // Count-up numbers
  var nums = [].slice.call(document.querySelectorAll('[data-count]'));
  function countUp(el) {
    var end = +el.getAttribute('data-count'), t0 = null, dur = 1400;
    function step(ts) {
      if (!t0) t0 = ts;
      var p = Math.min((ts - t0) / dur, 1), e = 1 - Math.pow(1 - p, 3);
      el.textContent = Math.round(end * e).toLocaleString('en-US');
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }
  if (!reduce && hasIO) {
    nums.forEach(function (el) { el.textContent = '0'; });
    whenShown(function () {
      var cio = new IntersectionObserver(function (es) {
        es.forEach(function (en) { if (en.isIntersecting) { countUp(en.target); cio.unobserve(en.target); } });
      }, { threshold: .4 });
      nums.forEach(function (el) { cio.observe(el); });
    });
  }

  // Platform: sticky list scrollspy
  var pnav = [].slice.call(document.querySelectorAll('.plat-nav a'));
  if (hasIO) {
    var pio = new IntersectionObserver(function (es) {
      es.forEach(function (en) {
        if (!en.isIntersecting) return;
        pnav.forEach(function (a) {
          var on = a.getAttribute('href') === '#' + en.target.id;
          a.classList.toggle('on', on);
          if (on && a.parentNode.scrollWidth > a.parentNode.clientWidth) a.parentNode.scrollTo({ left: a.offsetLeft - 16, behavior: reduce ? 'auto' : 'smooth' });
        });
      });
    }, { rootMargin: '-40% 0px -55% 0px' });
    document.querySelectorAll('.pcard').forEach(function (c) { pio.observe(c); });
  }

  // Industries: auto-advancing tabs with progress, pause on hover/focus
  var tabs = [].slice.call(document.querySelectorAll('.uc-tab'));
  var ucWrap = document.getElementById('industries');
  var cur = 0, prog = 0, paused = false, visible = false, last = null, DUR = 5000;
  var ucStage = document.querySelector('.uc-stage');
  function selectTab(i, focus, dir) {
    var next = (i + tabs.length) % tabs.length;
    if (next === cur && tabs[cur].getAttribute('aria-selected') === 'true') { prog = 0; return; }
    // forward (auto-advance, or a tab to the right) slides right-to-left; a tab to the left slides back
    var back = dir === -1 || (dir === undefined && next < cur);
    var prevPanel = document.getElementById(tabs[cur].getAttribute('aria-controls'));
    var nextPanel = document.getElementById(tabs[next].getAttribute('aria-controls'));
    cur = next; prog = 0;
    if (ucStage) {
      // park the incoming panel on the correct side without animating, then slide both
      [].forEach.call(ucStage.children, function (p) {
        if (p !== prevPanel) { p.classList.add('no-anim'); p.classList.remove('is-out'); }
      });
      ucStage.classList.toggle('rev', back);
      void ucStage.offsetWidth;
      [].forEach.call(ucStage.children, function (p) { p.classList.remove('no-anim'); });
      if (prevPanel !== nextPanel) prevPanel.classList.add('is-out');
    }
    tabs.forEach(function (t, j) {
      var on = j === cur, p = document.getElementById(t.getAttribute('aria-controls'));
      t.setAttribute('aria-selected', on); t.tabIndex = on ? 0 : -1; t.style.setProperty('--p', '0%');
      p.setAttribute('data-on', on);
      if (on) { p.removeAttribute('aria-hidden'); p.removeAttribute('inert'); } else { p.setAttribute('aria-hidden', 'true'); p.setAttribute('inert', ''); }
    });
    if (focus) tabs[cur].focus();
    var row = tabs[cur].parentNode;
    if (row.scrollWidth > row.clientWidth) row.scrollTo({ left: tabs[cur].offsetLeft - 16, behavior: reduce ? 'auto' : 'smooth' });
  }
  tabs.forEach(function (t, i) {
    t.addEventListener('click', function () { selectTab(i); });
    t.addEventListener('keydown', function (e) {
      var d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (d) { e.preventDefault(); selectTab(cur + d, true, d); }
    });
  });
  // Keeps sliding under the mouse; only pauses while a keyboard user is on a tab
  if (ucWrap) {
    ucWrap.addEventListener('focusin', function (e) { paused = e.target.matches(':focus-visible'); });
    ucWrap.addEventListener('focusout', function () { paused = false; });
  }

  // Testimonials: one big quote at a time; the people row picks and shows the timer
  var cards = [].slice.call(document.querySelectorAll('.tq'));
  var tdots = [].slice.call(document.querySelectorAll('#tdots button'));
  var tWrap = document.getElementById('testimonials');
  var ti = 0, tprog = 0, tpaused = false, tvisible = false, TDUR = 6000;
  function goT(n) {
    ti = (n + cards.length) % cards.length; tprog = 0;
    cards.forEach(function (c, j) { var on = j === ti; c.classList.toggle('on', on); if (on) c.removeAttribute('aria-hidden'); else c.setAttribute('aria-hidden', 'true'); });
    tdots.forEach(function (d, j) {
      d.style.setProperty('--p', '0%');
      if (j === ti) { d.setAttribute('aria-current', 'true'); var row = d.parentNode; if (row.scrollWidth > row.clientWidth) row.scrollLeft = d.offsetLeft - 16; }
      else d.removeAttribute('aria-current');
    });
  }
  tdots.forEach(function (d, i) { d.addEventListener('click', function () { goT(i); }); });
  var tPrev = document.getElementById('tprev'), tNext = document.getElementById('tnext');
  if (tPrev) tPrev.addEventListener('click', function () { goT(ti - 1); });
  if (tNext) tNext.addEventListener('click', function () { goT(ti + 1); });
  if (tWrap) {
    // keeps sliding under the mouse; only pauses while a keyboard user is on the controls
    tWrap.addEventListener('focusin', function (e) { tpaused = e.target.matches(':focus-visible'); });
    tWrap.addEventListener('focusout', function () { tpaused = false; });
  }

  // Only run timers while the section is on screen
  if (hasIO) {
    var vio = new IntersectionObserver(function (es) {
      es.forEach(function (en) { if (en.target === ucWrap) visible = en.isIntersecting; else tvisible = en.isIntersecting; });
    });
    if (ucWrap) vio.observe(ucWrap);
    if (tWrap) vio.observe(tWrap);
  } else { visible = tvisible = true; }

  if (!reduce) {
    (function loop(ts) {
      if (last === null) last = ts;
      var dt = ts - last; last = ts;
      if (tabs.length && visible && !paused && !document.hidden) {
        prog += dt / DUR;
        if (prog >= 1) selectTab(cur + 1, false, 1);
        else tabs[cur].style.setProperty('--p', (prog * 100).toFixed(1) + '%');
      }
      if (cards.length && tvisible && !tpaused && !document.hidden) {
        tprog += dt / TDUR;
        if (tprog >= 1) goT(ti + 1);
        else tdots[ti].style.setProperty('--p', (tprog * 100).toFixed(1) + '%');
      }
      requestAnimationFrame(loop);
    })(performance.now());
  }

  // FAQ: single-open accordion
  var fqs = [].slice.call(document.querySelectorAll('.fq'));
  fqs.forEach(function (f) {
    f.querySelector('button').addEventListener('click', function () {
      var open = !f.classList.contains('open');
      fqs.forEach(function (g) { g.classList.remove('open'); g.querySelector('button').setAttribute('aria-expanded', 'false'); });
      if (open) { f.classList.add('open'); this.setAttribute('aria-expanded', 'true'); }
    });
  });

  // Results background video: load only when near the screen, pause when off it
  var rv2 = document.querySelector('.res-video');
  var saveData = navigator.connection && navigator.connection.saveData;
  if (rv2 && !reduce && !saveData && hasIO) {
    var rvio = new IntersectionObserver(function (es) {
      es.forEach(function (en) {
        if (en.isIntersecting) {
          if (!rv2.src) { rv2.src = rv2.getAttribute('data-src'); rv2.addEventListener('playing', function () { rv2.classList.add('ready'); }, { once: true }); }
          var pp = rv2.play(); if (pp && pp.catch) pp.catch(function () {});
        } else if (rv2.src) rv2.pause();
      });
    }, { rootMargin: '300px 0px' });
    rvio.observe(rv2);
  }

  // Results map: reveal the region cards once it scrolls into view
  var rmap = document.querySelector('.rmap');
  if (rmap) {
    if (reduce || !hasIO) rmap.classList.add('in');
    else whenShown(function () { new IntersectionObserver(function (es, o) { if (es[0].isIntersecting) { rmap.classList.add('in'); o.disconnect(); } }, { threshold: .35 }).observe(rmap); });
  }
})();

/* Services menu: hover or focus a category (SEO / AEO / GEO / Lead generation) to slide out its services;
   on touch and small screens the categories open and close like an accordion. */
(function () {
  var desk = window.matchMedia('(hover: hover) and (min-width: 1025px)');
  [].forEach.call(document.querySelectorAll('.dd-panel.svc'), function (panel) {
    var groups = [].slice.call(panel.querySelectorAll('.svc-g'));
    function set(g, on) { g.classList.toggle('on', on); g.querySelector('.svc-cat').setAttribute('aria-expanded', on ? 'true' : 'false'); }
    function only(g) { groups.forEach(function (x) { set(x, x === g); }); }
    function ensureOne() { if (desk.matches && !groups.some(function (g) { return g.classList.contains('on'); })) only(groups[0]); }
    ensureOne();
    if (desk.addEventListener) desk.addEventListener('change', ensureOne);
    groups.forEach(function (g) {
      var b = g.querySelector('.svc-cat');
      b.addEventListener('mouseenter', function () { if (desk.matches) only(g); });
      b.addEventListener('focus', function () { if (desk.matches) only(g); });
      b.addEventListener('click', function () {
        if (desk.matches) only(g);
        else set(g, !g.classList.contains('on'));
      });
    });
  });
})();

/* CTA hover setup: wrap each button's label so it can roll up, double the arrow so it can slide through,
   and mark buttons that sit on dark backgrounds (their label turns white when the fill clears). */
(function () {
  function isDark(el) {
    for (var n = el.parentElement; n && n !== document.documentElement; n = n.parentElement) {
      var s = getComputedStyle(n);
      if (s.backgroundImage && s.backgroundImage !== 'none' && /gradient/.test(s.backgroundImage)) {
        var m = s.backgroundImage.match(/rgba?\(([^)]+)\)/);
        if (m) { var c = m[1].split(',').map(parseFloat); return (0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]) < 140; }
      }
      var b = s.backgroundColor.match(/rgba?\(([^)]+)\)/);
      if (b) {
        var v = b[1].split(',').map(parseFloat);
        if (v.length < 4 || v[3] > 0.5) return (0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]) < 140;
      }
    }
    return false;
  }
  [].forEach.call(document.querySelectorAll('.btn'), function (btn) {
    if (btn.dataset.fx) return;
    btn.dataset.fx = '1';
    [].slice.call(btn.childNodes).forEach(function (node) {
      if (node.nodeType !== 3 || !node.textContent.trim()) return;
      var text = node.textContent.trim();
      var roll = document.createElement('span');
      roll.className = 'btn-roll';
      var a = document.createElement('span'); a.textContent = text;
      var b = document.createElement('span'); b.textContent = text; b.setAttribute('aria-hidden', 'true');
      roll.appendChild(a); roll.appendChild(b);
      btn.replaceChild(roll, node);
    });
    var svg = btn.querySelector('.tile > svg');
    if (svg) {
      var track = document.createElement('span');
      track.className = 'tile-track';
      svg.parentNode.replaceChild(track, svg);
      track.appendChild(svg);
      var copy = svg.cloneNode(true); copy.setAttribute('aria-hidden', 'true');
      track.appendChild(copy);
    }
    if (btn.classList.contains('btn-cream') && isDark(btn)) btn.classList.add('on-dark');
  });
})();
