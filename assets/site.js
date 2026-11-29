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
