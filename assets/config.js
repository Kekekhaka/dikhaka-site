/* Loads site-config.json and fills the page. Anything still in [SQUARE BRACKETS] counts as unfilled. */
(function () {
  var PLACEHOLDER = /\[[^\]]+\]/;

  // The privacy link only goes live when every one of these is filled in.
  var PRIVACY_REQUIRED = [
    'company.legalName', 'company.registrationNumber', 'company.address',
    'contact.email', 'privacy.informationOfficer', 'privacy.serviceProvider',
    'privacy.hostingLocation', 'privacy.retentionPeriod', 'privacy.cookies',
    'privacy.regulatorContact', 'privacy.lastUpdated'
  ];

  function get(obj, path) {
    return path.split('.').reduce(function (a, k) { return a == null ? a : a[k]; }, obj);
  }
  function filled(v) {
    return typeof v === 'string' && v.trim() !== '' && !PLACEHOLDER.test(v);
  }

  function apply(cfg) {
    document.querySelectorAll('[data-cfg]').forEach(function (el) {
      var v = get(cfg, el.getAttribute('data-cfg'));
      if (typeof v !== 'string') return;
      el.textContent = v;
      el.classList.toggle('ph', PLACEHOLDER.test(v));
    });

    // Lines that stay hidden until their value is real.
    document.querySelectorAll('[data-cfg-line]').forEach(function (line) {
      var v = get(cfg, line.getAttribute('data-cfg-line'));
      if (!filled(v)) return;
      var target = line.querySelector('[data-cfg-value]');
      if (target) target.textContent = v;
      var link = line.querySelector('a[data-cfg-mailto]');
      if (link) link.href = 'mailto:' + v;
      line.hidden = false;
    });

    var emailOk = filled(get(cfg, 'contact.email')) || filled(get(cfg, 'contact.formEndpoint'));
    var form = document.querySelector('.form-card');
    var soon = document.getElementById('contact-soon');
    if (form && soon) { form.hidden = !emailOk; soon.hidden = emailOk; }

    var ready = PRIVACY_REQUIRED.every(function (k) { return filled(get(cfg, k)); });
    document.querySelectorAll('[data-privacy-link]').forEach(function (el) { el.hidden = !ready; });
    document.querySelectorAll('[data-privacy-soon]').forEach(function (el) { el.hidden = ready; });
    document.querySelectorAll('[data-privacy-draft]').forEach(function (el) {
      var anyOpen = PRIVACY_REQUIRED.some(function (k) { return !filled(get(cfg, k)); });
      el.hidden = !anyOpen;
    });
  }

  window.siteConfigReady = fetch('site-config.json', { cache: 'no-cache' })
    .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(function (cfg) { window.siteConfig = cfg; apply(cfg); return cfg; })
    .catch(function () {
      console.warn('site-config.json could not be loaded. Serve the site over http(s) rather than opening the file directly.');
      return null;
    });

  window.siteConfigHelpers = { filled: filled, get: get, apply: apply };
})();
