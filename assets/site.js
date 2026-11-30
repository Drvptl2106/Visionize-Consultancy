// Visionize: tiny script. Footer year + contact form handling.
(function () {
  var year = String(new Date().getFullYear());
  document.querySelectorAll('[data-year]').forEach(function (el) { el.textContent = year; });

  var form = document.getElementById('contact-form');
  if (!form) return;
  var status = document.getElementById('form-status');

  function show(msg, ok) {
    status.textContent = msg;
    status.className = 'form-status ' + (ok ? 'ok' : 'err');
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (form.website && form.website.value) return; // spam trap

    if (!form.checkValidity()) {
      var bad = form.querySelector(':invalid');
      show('Please fill in your name, business name, a valid email and what is slowing you down.', false);
      if (bad) bad.focus();
      return;
    }

    var endpoint = form.getAttribute('data-endpoint') || '';
    var data = new FormData(form);

    // No form service set up yet: open the visitor's email app instead.
    if (!endpoint || endpoint.indexOf('FORM-ENDPOINT') !== -1) {
      var to = form.getAttribute('data-email');
      var body = 'Name: ' + data.get('name') +
        '\nBusiness: ' + data.get('business') +
        '\nEmail: ' + data.get('email') +
        '\nPhone/WhatsApp: ' + (data.get('phone') || '-') +
        '\n\nWhat is slowing my business down:\n' + data.get('message');
      window.location.href = 'mailto:' + to +
        '?subject=' + encodeURIComponent('Free Health Check: ' + data.get('business')) +
        '&body=' + encodeURIComponent(body);
      show('Your email app should open with your message ready to send.', true);
      return;
    }

    var btn = form.querySelector('button[type="submit"]');
    btn.disabled = true;
    fetch(endpoint, { method: 'POST', body: data, headers: { Accept: 'application/json' } })
      .then(function (res) {
        if (!res.ok) throw new Error('bad status');
        form.reset();
        show("Thanks! We've got your message and will reply within two working days.", true);
      })
      .catch(function () {
        show('Sorry, that didn\'t send. Please email us at ' + form.getAttribute('data-email') + '.', false);
      })
      .then(function () { btn.disabled = false; });
  });
})();

// ===== Home page extras: before/after demo, chart, calculator, scroll reveal =====
(function () {
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // --- Sales chart (sample data for a made-up cafe) ---
  var chartEl = document.getElementById('sales-chart');
  if (chartEl) {
    var data = [['Mon', 520], ['Tue', 310], ['Wed', 610], ['Thu', 680], ['Fri', 890], ['Sat', 1120], ['Sun', 730]];
    var W = 320, H = 150, top = 22, base = 122, max = 1200, band = W / data.length, bw = 24, r = 4;
    var ns = 'http://www.w3.org/2000/svg';
    var svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    svg.setAttribute('aria-hidden', 'true');
    function el(name, attrs, text) {
      var e = document.createElementNS(ns, name);
      for (var k in attrs) e.setAttribute(k, attrs[k]);
      if (text) e.textContent = text;
      svg.appendChild(e);
      return e;
    }
    el('line', { x1: 0, x2: W, y1: base, y2: base, 'class': 'baseline' });
    var tip = document.getElementById('chart-tip');
    data.forEach(function (d, i) {
      var h = (d[1] / max) * (base - top);
      var x = i * band + (band - bw) / 2, y = base - h;
      var path = 'M' + x + ',' + base + 'V' + (y + r) + 'Q' + x + ',' + y + ' ' + (x + r) + ',' + y +
        'H' + (x + bw - r) + 'Q' + (x + bw) + ',' + y + ' ' + (x + bw) + ',' + (y + r) + 'V' + base + 'Z';
      var bar = el('path', { d: path, 'class': 'bar' });
      bar.style.transitionDelay = (i * 60) + 'ms';
      el('text', { x: x + bw / 2, y: base + 16, 'text-anchor': 'middle', 'class': 'axis-label' }, d[0]);
      if (d[0] === 'Tue') el('text', { x: x + bw / 2, y: y - 6, 'text-anchor': 'middle', 'class': 'annot' }, 'Quietest');
      if (d[0] === 'Sat') el('text', { x: x + bw / 2, y: y - 6, 'text-anchor': 'middle', 'class': 'annot' }, 'Best');
      var hit = el('rect', { x: i * band, y: 0, width: band, height: base, 'class': 'hit' });
      function show() {
        bar.classList.add('hover');
        var box = svg.getBoundingClientRect(), k = box.width / W;
        tip.textContent = d[0] + ': £' + d[1].toLocaleString('en-GB');
        tip.style.left = ((x + bw / 2) * k) + 'px';
        tip.style.top = (y * k + chartEl.offsetTop) + 'px';
        tip.hidden = false;
      }
      function hide() { bar.classList.remove('hover'); tip.hidden = true; }
      hit.addEventListener('pointerenter', show);
      hit.addEventListener('pointerleave', hide);
      hit.addEventListener('click', show);
    });
    chartEl.appendChild(svg);
  }

  // --- Before / after toggle, auto-plays once when the demo is on screen ---
  var demo = document.getElementById('demo');
  if (demo) {
    var tabs = demo.querySelectorAll('[data-view]');
    var touched = false;
    function setView(v) {
      tabs.forEach(function (t) {
        var on = t.getAttribute('data-view') === v;
        t.setAttribute('aria-selected', on ? 'true' : 'false');
        document.getElementById('panel-' + t.getAttribute('data-view')).classList.toggle('is-active', on);
      });
    }
    tabs.forEach(function (t) {
      t.addEventListener('click', function () { touched = true; setView(t.getAttribute('data-view')); });
    });
    function autoplay() { setTimeout(function () { if (!touched) setView('after'); }, reduce ? 1500 : 2800); }
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (es) {
        if (es[0].isIntersecting) { io.disconnect(); autoplay(); }
      }, { threshold: 0.4 });
      io.observe(demo);
    } else { autoplay(); }
  }

  // --- Admin cost calculator ---
  var calc = document.getElementById('calc');
  if (calc) {
    var sliders = calc.querySelectorAll('input[type=range]');
    var rate = document.getElementById('rate');
    var curBtns = calc.querySelectorAll('[data-cur]');
    var cur = 'GBP', defaults = { GBP: 15, INR: 300 };
    function money(n) {
      return new Intl.NumberFormat(cur === 'INR' ? 'en-IN' : 'en-GB',
        { style: 'currency', currency: cur, maximumFractionDigits: 0 }).format(n);
    }
    function fmtH(v) { return (v % 1 ? v.toFixed(1) : v) + ' h'; }
    function update() {
      var weekly = 0;
      sliders.forEach(function (s) {
        var v = parseFloat(s.value) || 0; weekly += v;
        calc.querySelector('[data-out="' + s.id + '"]').textContent = fmtH(v);
      });
      var hours = weekly * 52, r = Math.max(0, parseFloat(rate.value) || 0);
      document.getElementById('r-hours').textContent = Math.round(hours).toLocaleString('en-GB');
      document.getElementById('r-days').textContent = Math.round(hours / 8).toLocaleString('en-GB');
      document.getElementById('r-money').textContent = money(hours * r);
    }
    sliders.forEach(function (s) { s.addEventListener('input', update); });
    rate.addEventListener('input', update);
    curBtns.forEach(function (b) {
      b.addEventListener('click', function () {
        var next = b.getAttribute('data-cur');
        if (next === cur) return;
        if (parseFloat(rate.value) === defaults[cur]) rate.value = defaults[next];
        cur = next;
        curBtns.forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
        update();
      });
    });
    update();
  }

  // --- Gentle reveal on scroll ---
  if ('IntersectionObserver' in window && !reduce) {
    var items = document.querySelectorAll('main section:not(.hero) .section-head, main section:not(.hero) .card, .pillar, .split > div');
    var ro = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); ro.unobserve(e.target); } });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    items.forEach(function (it) { it.classList.add('reveal'); ro.observe(it); });
  } else {
    document.documentElement.classList.remove('js');
  }
})();

// ===== Motion layer: smooth scroll, progress bar, stacking cards, spring glow, magnetic buttons =====
// Effects inspired by Skiper UI (Skiper 16 sticky card stack, Skiper 61 spring mouse follow),
// rebuilt here in plain JavaScript. Smooth scroll by Lenis (MIT).
(function () {
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  // --- Lenis smooth scroll ---
  var lenis = null;
  if (!reduce && window.Lenis) {
    lenis = new window.Lenis({ lerp: 0.1, smoothWheel: true });
    (function raf(t) { lenis.raf(t); requestAnimationFrame(raf); })(0);
    document.querySelectorAll('a[href^="#"]').forEach(function (a) {
      a.addEventListener('click', function (e) {
        var id = a.getAttribute('href');
        var target = id.length > 1 && document.querySelector(id);
        if (!target) return;
        e.preventDefault();
        lenis.scrollTo(target, { offset: -72 });
        history.replaceState(null, '', id);
      });
    });
  }

  // --- Scroll progress bar + stacking cards (both driven by scroll position) ---
  var bar = document.querySelector('.progress');
  var items = Array.prototype.slice.call(document.querySelectorAll('.stack-item'));
  var cards = items.map(function (it) { return it.querySelector('.stack-card'); });
  var ticking = false;

  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () {
      ticking = false;
      var max = document.documentElement.scrollHeight - innerHeight;
      if (bar) bar.style.transform = 'scaleX(' + (max > 0 ? Math.min(1, scrollY / max) : 0) + ')';
      if (reduce || !items.length) return;
      // p[j] = how far card j has slid up onto the cards before it (0..1)
      var p = items.map(function (it, j) {
        if (j === 0) return 0;
        var prev = items[j - 1];
        var stickTop = parseFloat(getComputedStyle(it).top) || 0;
        var range = prev.offsetHeight + parseFloat(getComputedStyle(prev).marginBottom);
        var d = it.getBoundingClientRect().top - stickTop;
        return Math.max(0, Math.min(1, 1 - d / range));
      });
      cards.forEach(function (c, i) {
        var s = 0;
        for (var j = i + 1; j < p.length; j++) s += p[j];
        c.style.transform = 'scale(' + (1 - 0.06 * s).toFixed(4) + ')';
        c.style.filter = s > 0 ? 'brightness(' + (1 - 0.12 * s).toFixed(3) + ')' : '';
      });
    });
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  onScroll();

  if (reduce || !finePointer) return;

  // --- Spring physics (same idea as framer-motion's useSpring) ---
  function Spring(stiffness, damping, mass) {
    this.k = stiffness; this.c = damping; this.m = mass;
    this.x = 0; this.v = 0; this.to = 0;
  }
  Spring.prototype.step = function (dt) {
    var a = (this.k * (this.to - this.x) - this.c * this.v) / this.m;
    this.v += a * dt; this.x += this.v * dt;
  };
  Spring.prototype.jump = function (v) { this.x = this.to = v; this.v = 0; };

  var followers = [];
  document.querySelectorAll('[data-glow]').forEach(function (sec) {
    var glow = document.createElement('div'); glow.className = 'glow'; sec.prepend(glow);
    var f = {
      sec: sec, el: glow, inside: false,
      x: new Spring(60, 14, 1), y: new Spring(60, 14, 1), o: new Spring(60, 14, 1)
    };
    followers.push(f);
    if (sec.classList.contains('dark')) {
      var dot = document.createElement('div'); dot.className = 'glow-dot'; sec.appendChild(dot);
      // Snappy spring, the values from Skiper 61: mass .1, damping 10, stiffness 131
      followers.push({ sec: sec, el: dot, dot: true, x: new Spring(131, 10, 0.1), y: new Spring(131, 10, 0.1), o: new Spring(131, 10, 0.1), s: new Spring(131, 10, 0.1) });
    }
  });

  followers.forEach(function (f) {
    f.sec.addEventListener('pointerenter', function (e) {
      var r = f.sec.getBoundingClientRect();
      if (!f.o.x) { f.x.jump(e.clientX - r.left); f.y.jump(e.clientY - r.top); }
      f.o.to = 1; if (f.s) f.s.to = 1;
    });
    f.sec.addEventListener('pointermove', function (e) {
      var r = f.sec.getBoundingClientRect();
      f.x.to = e.clientX - r.left; f.y.to = e.clientY - r.top;
    });
    f.sec.addEventListener('pointerleave', function () { f.o.to = 0; if (f.s) f.s.to = 0; });
  });

  var last = performance.now();
  (function loop(now) {
    var dt = Math.min(0.033, (now - last) / 1000); last = now;
    var sub = 4, h = dt / sub;
    followers.forEach(function (f) {
      for (var i = 0; i < sub; i++) { f.x.step(h); f.y.step(h); f.o.step(h); if (f.s) f.s.step(h); }
      var sc = f.s ? Math.max(0, f.s.x) : 1;
      f.el.style.opacity = Math.max(0, Math.min(1, f.o.x)).toFixed(3);
      f.el.style.transform = 'translate3d(' + f.x.x.toFixed(1) + 'px,' + f.y.x.toFixed(1) + 'px,0) scale(' + sc.toFixed(3) + ')';
    });
    requestAnimationFrame(loop);
  })(last);

  // --- Magnetic buttons ---
  document.querySelectorAll('.btn').forEach(function (b) {
    b.addEventListener('pointermove', function (e) {
      var r = b.getBoundingClientRect();
      var dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
      b.classList.add('magnet-active');
      b.style.transform = 'translate(' + (dx * 0.22).toFixed(1) + 'px,' + (dy * 0.35).toFixed(1) + 'px)';
    });
    b.addEventListener('pointerleave', function () {
      b.classList.remove('magnet-active');
      b.style.transform = '';
    });
  });
})();
