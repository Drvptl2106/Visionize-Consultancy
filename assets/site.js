// Visionize: tiny script. Footer year + contact form handling.
(function () {
  var year = String(new Date().getFullYear());
  document.querySelectorAll('[data-year]').forEach(function (el) { el.textContent = year; });

  var form = document.getElementById('contact-form');
  if (!form) return;
  var pre = { social: 'Social media', admin: 'Everyday tasks', numbers: 'Numbers' }[new URLSearchParams(location.search).get('for')];
  if (pre) form.querySelector('[name=topic][value="' + pre + '"]').checked = true;
  var status = document.getElementById('form-status');

  function show(msg, ok) {
    status.textContent = msg;
    status.className = 'form-status ' + (ok ? 'ok' : 'err');
  }

  // Automatic thank-you email to the visitor, sent by EmailJS from inquiry@.
  // The wording lives in the EmailJS template; we only pass the name, business and topic.
  // The enquiry itself has already been delivered, so a failure here is ignored.
  function thankByEmail(data) {
    var id = form.getAttribute('data-thanks-template');
    if (!id) return;
    var flag = { 'Social media': 'social', 'Everyday tasks': 'admin', 'Numbers': 'numbers' }[data.get('topic')] || 'general';
    var params = {
      name: String(data.get('name')).trim().split(/\s+/)[0].slice(0, 24),
      business: String(data.get('business')).trim().slice(0, 60) || 'Your request',
      email: String(data.get('email')).trim()
    };
    params[flag] = true;
    fetch('https://api.emailjs.com/api/v1.0/email/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        service_id: form.getAttribute('data-thanks-service'),
        template_id: id,
        user_id: form.getAttribute('data-thanks-key'),
        template_params: params
      })
    }).catch(function () {});
  }

  // Full-screen moment after the enquiry has been delivered: a line to remember,
  // then one tap to say "call me" or "email me", which is sent to us as a follow-up.
  var hooks = {
    'Social media': 'Your page should work while you sleep.',
    'Everyday tasks': 'You didn\'t start this to do paperwork.',
    'Numbers': 'The answer is already in your numbers.',
    'Not sure yet': 'You bring the problem. We\'ll find the cause.'
  };
  function celebrate(data, from) {
    var sent = document.getElementById('sent');
    if (!sent) return;
    var $ = function (id) { return document.getElementById(id); };
    var first = String(data.get('name') || '').trim().split(/\s+/)[0].slice(0, 24);
    var title = $('sent-title'), chosen = false;
    title.textContent = 'Best decision you\'ll make today' + (first ? ', ' + first : '') + '.';
    $('sent-hook').textContent = hooks[data.get('topic')] || '';
    var r = from.getBoundingClientRect();
    sent.style.setProperty('--x', (r.left + r.width / 2) + 'px');
    sent.style.setProperty('--y', (r.top + r.height / 2) + 'px');
    sent.hidden = false;
    document.documentElement.classList.add('sent-open');
    title.focus({ preventScroll: true });

    function finish(how, phone, when) {
      if (chosen) return;
      chosen = true;
      var call = how === 'call', project = String(data.get('business') || '').trim();
      var zone = ''; try { zone = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) {}
      var msg = new FormData();
      msg.append('access_key', data.get('access_key'));
      msg.append('from_name', 'Visionize website');
      msg.append('subject', first + (call ? ' wants a CALL: ' + when : ' wants an EMAIL') + (project ? ' (' + project + ')' : ''));
      msg.append('name', data.get('name'));
      msg.append('project', project || '-');
      msg.append('email', data.get('email'));
      msg.append('phone', phone || '-');
      msg.append('help_with', data.get('topic'));
      msg.append('wants', call ? 'A phone call' : 'An email');
      if (call) msg.append('when', when + ' (their local time, ' + (zone || 'time zone unknown') + ')');
      // keepalive: still sent if they close the page straight away.
      fetch(endpointOf(form), { method: 'POST', body: msg, headers: { Accept: 'application/json' }, keepalive: true }).catch(function () {});
      sent.classList.add('settled');
      sent.classList.remove('picking');
      title.textContent = 'We\'ll get back to you' + (first ? ', ' + first : '') + '.';
      $('sent-hook').textContent = call ? when + '. We\'ll confirm it with you.' : 'Our team will be in touch shortly.';
      $('sent-ask').hidden = true;
      $('sent-done').hidden = false;
      title.focus({ preventScroll: true });
    }

    function pick(box, name, value, top, main) {
      var label = document.createElement('label'), input = document.createElement('input'), span = document.createElement('span'), b = document.createElement('b');
      input.type = 'radio'; input.name = name; input.value = value; input.setAttribute('aria-label', value);
      if (top) { var small = document.createElement('small'); small.textContent = top; span.append(small); }
      b.textContent = main; span.append(b); label.append(input, span); box.append(label);
    }
    $('sent-days').textContent = ''; $('sent-times').textContent = '';
    for (var i = 1; i <= 8; i++) { // the next 8 days, starting tomorrow
      var d = new Date(); d.setDate(d.getDate() + i);
      pick($('sent-days'), 'day', d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' }),
        d.toLocaleDateString('en-GB', { weekday: 'short' }), d.getDate());
    }
    ['10am', '12pm', '2pm', '4pm', '6pm', '8pm'].forEach(function (t) { pick($('sent-times'), 'time', t, '', t); });

    var phone = String(data.get('phone') || '').trim();
    sent.querySelector('[data-choice=email]').onclick = function () { finish('email', phone); };
    sent.querySelector('[data-choice=call]').onclick = function () {
      sent.classList.add('picking', 'settled');
      title.textContent = 'When suits you?';
      sent.querySelector('.sent-choices').hidden = true;
      $('sent-q').hidden = true;
      $('sent-phone').hidden = !!phone; // only ask if the form didn't have it
      $('sent-when').hidden = false;
      sent.scrollTop = 0;
      title.focus({ preventScroll: true });
    };
    $('sent-when').onchange = function () { $('sent-err').textContent = ''; };
    $('sent-when').onsubmit = function (e) {
      e.preventDefault();
      var f = new FormData(e.target), tel = phone || $('sent-tel').value.trim(), err = $('sent-err');
      if (!f.get('day')) { err.textContent = 'Please tap a day.'; return; }
      if (!f.get('time')) { err.textContent = 'Please tap a time.'; return; }
      if (tel.replace(/\D/g, '').length < 7) { err.textContent = 'Please add a number we can call.'; $('sent-tel').focus(); return; }
      finish('call', tel, f.get('day') + ' at ' + f.get('time'));
    };

    sent.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        sent.hidden = true;
        document.documentElement.classList.remove('sent-open');
        from.focus();
      } else if (e.key === 'Tab') { // keep focus inside the screen
        var f = Array.prototype.filter.call(sent.querySelectorAll('button, input, a'), function (x) { return x.offsetParent !== null || x.getClientRects().length; });
        var a = document.activeElement, n = f.indexOf(a);
        if (e.shiftKey ? n <= 0 : n === f.length - 1) { e.preventDefault(); f[e.shiftKey ? f.length - 1 : 0].focus(); }
      }
    });
  }
  function endpointOf(f) { return f.getAttribute('data-endpoint'); }

  // ---- Phones: one question per screen. On wider screens the whole form shows at once.
  var phoneSize = window.matchMedia('(max-width: 719px)');
  var steps = form.querySelectorAll('.step'), at = 1;
  function go(n, fromHistory) {
    at = n;
    steps.forEach(function (s) { s.classList.toggle('on', +s.getAttribute('data-step') === n); });
    form.setAttribute('data-at', n);
    document.body.classList.toggle('in-steps', n > 1);
    document.getElementById('back').hidden = n === 1;
    document.getElementById('count').textContent = 'Step ' + n + ' of 3';
    status.textContent = ''; status.className = 'form-status';
    if (!phoneSize.matches) return;
    window.scrollTo(0, 0);
    if (!fromHistory) history.pushState({ step: n }, '');
    var first = n > 1 && steps[n - 1].querySelector('textarea, input');
    if (first) first.focus({ preventScroll: true });
  }
  form.setAttribute('data-at', 1);
  history.replaceState({ step: 1 }, '');
  // The phone's own back button goes to the previous question.
  window.addEventListener('popstate', function (e) {
    if (document.getElementById('sent').hidden) go((e.state && e.state.step) || 1, true);
  });
  form.querySelectorAll('.topic-cards label').forEach(function (l) {
    l.addEventListener('click', function (e) {
      if (phoneSize.matches && e.target.tagName === 'INPUT') setTimeout(function () { if (at === 1) go(2); }, 220);
    });
  });
  document.getElementById('back').addEventListener('click', function () { history.back(); });
  function next() {
    var m = form.message;
    if (!m.value.trim()) { m.setAttribute('aria-invalid', 'true'); m.focus(); return; }
    go(3);
  }
  document.getElementById('next').addEventListener('click', next);
  form.message.addEventListener('input', function () { this.removeAttribute('aria-invalid'); });
  if (pre && phoneSize.matches) go(2); // already chosen on the home page

  form.addEventListener('input', function () { if (status.classList.contains('err')) { status.textContent = ''; status.className = 'form-status'; } });

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (phoneSize.matches && at < 3) { if (at === 2) next(); return; } // Enter key on an earlier step
    if (form.website && form.website.value) return; // spam trap

    if (!form.checkValidity()) {
      var bad = form.querySelector('input:invalid, textarea:invalid');
      show(bad && bad.name === 'topic' ? 'Please pick what you need help with.' : bad && bad.name === 'message' ? 'Please tell us a bit more.' : 'Please add your name and a valid email.', false);
      if (bad) bad.focus();
      return;
    }

    var endpoint = form.getAttribute('data-endpoint') || '';
    var data = new FormData(form);

    // No form service set up yet: open the visitor's email app instead.
    if (!endpoint || endpoint.indexOf('FORM-ENDPOINT') !== -1) {
      var to = form.getAttribute('data-email');
      var body = 'Name: ' + data.get('name') +
        '\nProject: ' + (data.get('business') || '-') +
        '\nEmail: ' + data.get('email') +
        '\nPhone/WhatsApp: ' + (data.get('phone') || '-') +
        '\nHelp with: ' + (data.get('topic') || '-') +
        '\n\nMore details:\n' + data.get('message');
      window.location.href = 'mailto:' + to +
        '?subject=' + encodeURIComponent('Free Health Check: ' + data.get('name')) +
        '&body=' + encodeURIComponent(body);
      show('Your email app should open with your message ready to send.', true);
      return;
    }

    var btn = form.querySelector('button[type="submit"]');
    btn.disabled = true;
    fetch(endpoint, { method: 'POST', body: data, headers: { Accept: 'application/json' } })
      .then(function (res) {
        if (!res.ok) throw new Error('bad status');
        return res.json().catch(function () { return {}; });
      })
      .then(function (json) {
        if (json && (json.success === false || json.success === 'false')) throw new Error('not sent');
        form.reset();
        show("Thanks! We've got your message and will be in touch shortly.", true);
        celebrate(data, btn);
        thankByEmail(data);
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

  // --- Bar charts (sample data, not real clients) ---
  function drawChart(chartEl, data, max, fmt, best, worst) {
    var W = 320, H = 150, top = 22, base = 122, band = W / data.length, bw = 24, r = 4;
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
    var tip = chartEl.parentNode.querySelector('.chart-tip');
    data.forEach(function (d, i) {
      var h = (d[1] / max) * (base - top);
      var x = i * band + (band - bw) / 2, y = base - h;
      var path = 'M' + x + ',' + base + 'V' + (y + r) + 'Q' + x + ',' + y + ' ' + (x + r) + ',' + y +
        'H' + (x + bw - r) + 'Q' + (x + bw) + ',' + y + ' ' + (x + bw) + ',' + (y + r) + 'V' + base + 'Z';
      var bar = el('path', { d: path, 'class': 'bar' });
      bar.style.transitionDelay = (i * 60) + 'ms';
      el('text', { x: x + bw / 2, y: base + 16, 'text-anchor': 'middle', 'class': 'axis-label' }, d[0]);
      if (d[0] === worst) el('text', { x: x + bw / 2, y: y - 6, 'text-anchor': 'middle', 'class': 'annot' }, 'Lowest');
      if (d[0] === best) el('text', { x: x + bw / 2, y: y - 6, 'text-anchor': 'middle', 'class': 'annot' }, 'Best');
      var hit = el('rect', { x: i * band, y: 0, width: band, height: base, 'class': 'hit' });
      function show() {
        bar.classList.add('hover');
        var box = svg.getBoundingClientRect(), k = box.width / W;
        tip.textContent = d[0] + ': ' + fmt(d[1]);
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
  var salesEl = document.getElementById('sales-chart');
  if (salesEl) drawChart(salesEl,
    [['Mon', 520], ['Tue', 310], ['Wed', 610], ['Thu', 680], ['Fri', 890], ['Sat', 1120], ['Sun', 730]],
    1200, function (v) { return '£' + v.toLocaleString('en-GB'); }, 'Sat', 'Tue');
  var socialEl = document.getElementById('social-chart');
  if (socialEl) drawChart(socialEl,
    [['Tips', 310], ['Memes', 120], ['Polls', 240], ['News', 170], ['Giveaways', 340]],
    380, function (v) { return v + ' clicks'; }, 'Giveaways', 'Memes');

  // --- Before / after toggles, each auto-plays once when it comes on screen ---
  document.querySelectorAll('.demo').forEach(function (demo) {
    var tabs = demo.querySelectorAll('[data-view]');
    var touched = false;
    function setView(v) {
      tabs.forEach(function (t) {
        var on = t.getAttribute('data-view') === v;
        t.setAttribute('aria-selected', on ? 'true' : 'false');
        document.getElementById(t.getAttribute('aria-controls')).classList.toggle('is-active', on);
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
  });

  // --- "What do you need help with?" picker ---
  // Each answer has its own link (?for=social) so a version can be shared directly.
  var chips = document.querySelectorAll('[data-pick]');
  if (chips.length) {
    var paths = { social: 'social media', admin: 'everyday tasks', numbers: 'your numbers', general: '' };
    var note = document.querySelector('.picker-note');
    function apply(path, animate) {
      if (!paths.hasOwnProperty(path)) path = '';
      if (path) document.documentElement.setAttribute('data-path', path);
      else document.documentElement.removeAttribute('data-path');
      chips.forEach(function (c) { c.setAttribute('aria-pressed', c.getAttribute('data-pick') === path ? 'true' : 'false'); });
      if (note) note.textContent = path && path !== 'general' ? 'Showing how we help with ' + paths[path] + '. Scroll down to see it.' : (path ? 'Showing everything we do.' : '');
      document.querySelectorAll('a[href^="contact"]').forEach(function (a) {
        a.setAttribute('href', 'contact' + (path && path !== 'general' ? '?for=' + path : ''));
      });
      if (animate && !reduce) {
        document.querySelectorAll('[data-v], .svc').forEach(function (e) {
          if (e.offsetParent === null) return;
          e.classList.remove('path-swap'); void e.offsetWidth; e.classList.add('path-swap');
        });
      }
    }
    chips.forEach(function (c) {
      c.addEventListener('click', function () {
        var path = c.getAttribute('data-pick');
        apply(path, true);
        var url = new URL(location.href);
        if (path === 'general') url.searchParams.delete('for'); else url.searchParams.set('for', path);
        history.replaceState(null, '', url);
      });
    });
    apply(new URLSearchParams(location.search).get('for') || '', false);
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
    var items = document.querySelectorAll('main section:not(.hero) .section-head, main section:not(.hero) .card, .pillar, .split > div, .why-title');
    var ro = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); ro.unobserve(e.target); } });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    items.forEach(function (it) { it.classList.add('reveal'); ro.observe(it); });
  } else {
    document.documentElement.classList.remove('js');
  }
})();

// ===== Phones: app-style sections. One section on screen at a time, cards open on tap. =====
(function () {
  var bar = document.querySelector('.tabbar'), root = document.documentElement;
  if (!bar || !window.tabFor) return;
  var phone = window.matchMedia('(max-width: 719px)');
  function show(tab) {
    root.setAttribute('data-now', tab);
    bar.querySelectorAll('a').forEach(function (a) {
      if (a.getAttribute('data-go') === tab) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
  }
  show(tabFor(location.hash));
  if (location.hash && phone.matches) window.addEventListener('load', function () {
    requestAnimationFrame(function () { window.scrollTo({ top: 0, behavior: 'instant' }); });
  });
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href^="#"]');
    if (!a || !phone.matches || a.classList.contains('skip')) return;
    e.preventDefault(); e.stopPropagation();
    var hash = a.getAttribute('href');
    if (tabFor(hash) !== root.getAttribute('data-now')) history.pushState(null, '', hash === '#home' ? location.pathname + location.search : hash);
    show(tabFor(hash));
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, true);
  window.addEventListener('popstate', function () {
    show(tabFor(location.hash));
    if (phone.matches) window.scrollTo({ top: 0, behavior: 'instant' });
  });

  // Service and step cards: short line first, tap for the detail.
  document.querySelectorAll('.svc, .stack-card').forEach(function (card) {
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'more';
    b.setAttribute('aria-expanded', 'false');
    b.setAttribute('aria-label', 'More about ' + card.querySelector('h3').textContent.trim().replace(/\s+/g, ' '));
    b.addEventListener('click', function () {
      b.setAttribute('aria-expanded', card.classList.toggle('open') ? 'true' : 'false');
    });
    card.appendChild(b);
  });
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

// ===== Clients: show the section once real clients are added; loop the logos; rotate quotes =====
(function () {
  var sec = document.getElementById('clients');
  if (!sec) return;
  var track = sec.querySelector('.logo-track');
  var quotes = sec.querySelectorAll('.quote');
  var logos = track ? track.querySelectorAll('li') : [];
  if (!logos.length && !quotes.length) return; // nothing real yet: keep it hidden
  sec.hidden = false;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!logos.length) sec.querySelector('.logo-strip').hidden = true;
  else if (!reduce) {
    // Duplicate the logos so the strip loops without a gap
    Array.prototype.forEach.call(logos, function (li) {
      var c = li.cloneNode(true); c.setAttribute('aria-hidden', 'true'); track.appendChild(c);
    });
  }
  if (quotes.length < 2) return;
  var qt = sec.querySelector('.quote-track'), dots = sec.querySelector('.quote-dots'), i = 0, timer;
  function go(n) {
    i = (n + quotes.length) % quotes.length;
    qt.style.transform = 'translateX(' + (-100 * i) + '%)';
    dots.querySelectorAll('button').forEach(function (b, k) { b.setAttribute('aria-selected', k === i ? 'true' : 'false'); });
  }
  quotes.forEach(function (q, k) {
    var b = document.createElement('button');
    b.type = 'button'; b.setAttribute('role', 'tab'); b.setAttribute('aria-label', 'Quote ' + (k + 1));
    b.addEventListener('click', function () { clearInterval(timer); go(k); });
    dots.appendChild(b);
  });
  go(0);
  if (!reduce) timer = setInterval(function () { go(i + 1); }, 6000);
})();
