/* Di-Khaka home page: hero flock, value icons, reveals, walking guinea fowl, contact form. No libraries. */
(function () {
  var NS = 'http://www.w3.org/2000/svg';
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var root = document.documentElement;
  root.classList.add('home-ready'); // switches off the CSS reveal fail-safe
  // "Pause motion" button in the footer (set before paint by js-flag.js, kept in localStorage).
  function paused() { return root.classList.contains('motion-paused'); }

  // Small seeded random so the layout is the same on every load.
  var seed = 7;
  function rnd() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }
  function el(tag, attrs, parent) {
    var n = document.createElementNS(NS, tag);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  }
  function px(n) { return Math.round(n) + 'px'; }

  /* ---------- Hero: spots drift, flock across, settle into pipeline ---------- */
  var heroSvg = document.getElementById('hero-art');
  var narrowQuery = window.matchMedia('(max-width: 720px)');
  var colours = ['#F4F1EA', '#E8D9A8', '#2F6FB5', '#D6453D', '#E8D9A8'];
  var LABELS = ['Source', 'Transform', 'Dashboard'];

  function buildHero() {
    if (!heroSvg) return;
    var narrow = narrowQuery.matches;
    var W = narrow ? 420 : 1200, H = 800;
    seed = 7;
    heroSvg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    while (heroSvg.firstChild) heroSvg.removeChild(heroSvg.firstChild);

    var late = el('g', { class: 'late' }, heroSvg);
    var layer = el('g', { class: 'layer' }, heroSvg);

    // Three boxes: side by side on wide screens, stacked on phones.
    var bw = narrow ? 270 : 300, bh = narrow ? 100 : 150;
    var boxes = LABELS.map(function (label, i) {
      return narrow
        ? { x: (W - bw) / 2, y: 430 + i * 128 }
        : { x: 70 + i * 380, y: 580 };
    });
    var finals = [];
    boxes.forEach(function (b, i) {
      el('rect', { class: 'box', x: b.x, y: b.y, width: bw, height: bh, rx: 20 }, late);
      var t = el('text', { class: 'label', x: b.x + bw / 2, y: b.y + (narrow ? 32 : 40) }, late);
      t.textContent = LABELS[i];
      var count = narrow ? 9 : 12;
      for (var d = 0; d < count; d++) {
        finals.push([b.x + 24 + rnd() * (bw - 48), b.y + (narrow ? 50 : 66) + rnd() * (bh - (narrow ? 66 : 86))]);
      }
    });
    for (var i = 0; i < 2; i++) {
      var a = boxes[i], b = boxes[i + 1];
      if (narrow) {
        var x = W / 2, y1 = a.y + bh + 3, y2 = b.y - 3;
        el('path', { class: 'arrow', d: 'M' + x + ' ' + y1 + ' V' + (y2 - 6) }, late);
        el('path', { class: 'arrowhead', d: 'M' + x + ' ' + y2 + ' l-6 -9 h12z' }, late);
        finals.push([x, y1 + 8], [x, y2 - 12]);
      } else {
        var y = a.y + bh * 0.62, x1 = a.x + bw + 4, x2 = b.x - 4;
        el('path', { class: 'arrow', d: 'M' + x1 + ' ' + y + ' H' + (x2 - 8) }, late);
        el('path', { class: 'arrowhead', d: 'M' + x2 + ' ' + y + ' l-12 -7 v14z' }, late);
        for (var k = 1; k <= 5; k++) finals.push([x1 + (x2 - x1) * k / 6, y]);
      }
    }

    var flockY = narrow ? 330 : 470;
    finals.forEach(function (f, n) {
      var x0 = rnd() * W, y0 = 40 + rnd() * (H - 80);
      var k = Math.floor(n / 2), side = n % 2 ? 1 : -1;
      var xa = W * 0.1 - k * 9 + rnd() * 8, ya = flockY + side * k * 6 + rnd() * 8;
      var c = el('circle', { r: (narrow ? 3.2 : 4) + rnd() * 2.8, fill: colours[n % colours.length], class: 'dot' }, layer);
      var s = c.style;
      s.setProperty('--x0', px(x0)); s.setProperty('--y0', px(y0));
      s.setProperty('--x0b', px(x0 + (rnd() - .5) * 120)); s.setProperty('--y0b', px(y0 + (rnd() - .5) * 120));
      s.setProperty('--xa', px(xa)); s.setProperty('--ya', px(ya));
      s.setProperty('--xb', px(xa + W * 0.7)); s.setProperty('--yb', px(ya + 34));
      s.setProperty('--x2', px(f[0])); s.setProperty('--y2', px(f[1]));
      s.setProperty('--d', (n * 0.07).toFixed(2) + 's');
    });
  }
  buildHero();
  var lastNarrow = narrowQuery.matches;
  window.addEventListener('resize', function () {
    if (narrowQuery.matches !== lastNarrow) { lastNarrow = narrowQuery.matches; buildHero(); }
  });

  // Gentle parallax: the flock leans toward the pointer.
  var hero = document.getElementById('top');
  if (hero && !reduced) {
    hero.addEventListener('pointermove', function (e) {
      if (paused()) return;
      var r = hero.getBoundingClientRect();
      hero.style.setProperty('--px', (((e.clientX - r.left) / r.width) - .5).toFixed(3));
      hero.style.setProperty('--py', (((e.clientY - r.top) / r.height) - .5).toFixed(3));
    }, { passive: true });
    hero.addEventListener('pointerleave', function () { hero.style.setProperty('--px', 0); hero.style.setProperty('--py', 0); });
  }

  /* ---------- Guinea fowl call: only plays when asked ---------- */
  var call = document.getElementById('fowl-call');
  var soundButtons = document.querySelectorAll('[data-sound]');
  if (call && soundButtons.length) {
    var setPlaying = function (on) {
      soundButtons.forEach(function (b) {
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
        b.querySelector('.sound-label').textContent = on ? 'Stop the call' : 'Hear the call';
      });
    };
    // Kept soft: about 15% volume with a gentle fade in and out. A Web Audio gain
    // node is used because phones ignore audio.volume; volume is the fallback.
    var SOFT = 0.15, FADE = 0.6, ctx = null, gain = null, fadeOut;
    call.volume = SOFT;
    var ensureGain = function () {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (ctx || !AC) return;
      try {
        ctx = new AC();
        gain = ctx.createGain();
        gain.gain.value = 0;
        ctx.createMediaElementSource(call).connect(gain).connect(ctx.destination);
        call.volume = 1; // the gain node now sets the level
      } catch (e) { ctx = null; gain = null; call.volume = SOFT; }
    };
    var ramp = function (to, secs) {
      if (!gain) return;
      var t = ctx.currentTime;
      gain.gain.cancelScheduledValues(t);
      gain.gain.setValueAtTime(gain.gain.value, t);
      gain.gain.linearRampToValueAtTime(to, t + secs);
    };
    var stop = function () {
      clearTimeout(fadeOut);
      if (gain) { ramp(0, 0.3); setTimeout(function () { call.pause(); }, 320); } else { call.pause(); }
      setPlaying(false);
    };
    soundButtons.forEach(function (b) {
      b.addEventListener('click', function () {
        if (!call.paused) { stop(); return; }
        ensureGain();
        if (ctx && ctx.state === 'suspended') ctx.resume();
        call.currentTime = 0;
        var p = call.play();
        if (p && p.catch) p.catch(function () { setPlaying(false); });
        ramp(SOFT, FADE);
        setPlaying(true);
        clearTimeout(fadeOut);
        var fadeAt = ((call.duration || 9.6) - FADE) * 1000;
        fadeOut = setTimeout(function () { ramp(0, FADE); }, Math.max(0, fadeAt));
      });
    });
    call.addEventListener('ended', function () { clearTimeout(fadeOut); setPlaying(false); });
  }

  /* ---------- Value cards: pearl spots gather into a ring, then the real bird appears ---------- */
  var RING = ['#2F6FB5', '#D6453D', '#2B2F36', '#E8D9A8'];
  document.querySelectorAll('.vphoto').forEach(function (box) {
    var ring = el('svg', { class: 'ring', viewBox: '-64 -64 128 128', 'aria-hidden': 'true', focusable: 'false' });
    box.insertBefore(ring, box.firstChild);
    for (var i = 0; i < 18; i++) {
      var a = i / 18 * Math.PI * 2;
      var c = el('circle', { cx: (Math.cos(a) * 60).toFixed(1), cy: (Math.sin(a) * 60).toFixed(1), r: 3.2, fill: RING[i % RING.length], class: 'spot' }, ring);
      c.style.transform = 'translate(' + px((rnd() - .5) * 180) + ',' + px((rnd() - .5) * 150) + ')';
      c.style.setProperty('--sd', (i * 0.035).toFixed(2) + 's');
    }
  });

  /* ---------- Reveal on scroll ---------- */
  var targets = document.querySelectorAll('.reveal');
  if (!('IntersectionObserver' in window) || reduced) {
    targets.forEach(function (t) { t.classList.add('in'); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
      });
    }, { threshold: 0.15 });
    targets.forEach(function (t) { io.observe(t); });
  }

  // Endless loops (tools strip, flow dots) pause while off-screen to save battery.
  if ('IntersectionObserver' in window && !reduced) {
    var loopWatch = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { e.target.classList.toggle('offscreen', !e.isIntersecting); });
    });
    document.querySelectorAll('.marquee, .process').forEach(function (s) { loopWatch.observe(s); });
  }

  // Footer wordmark fill for browsers without CSS scroll timelines: fill when in view, empty when scrolled away.
  var wordmark = document.querySelector('.wordmark');
  var scrollTimelines = window.CSS && CSS.supports && CSS.supports('animation-timeline: view()');
  if (wordmark && !scrollTimelines && 'IntersectionObserver' in window && !reduced) {
    new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { wordmark.classList.toggle('wm-on', e.isIntersecting); });
    }, { threshold: 0.35 }).observe(wordmark);
  }

  /* ---------- Header state, scroll progress, mobile menu ---------- */
  var header = document.getElementById('site-header');
  var bar = document.getElementById('progress');
  var onScroll = function () {
    var y = window.scrollY, max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    if (header) header.classList.toggle('scrolled', y > 40);
    if (bar && !reduced) bar.style.setProperty('--p', Math.min(1, y / max).toFixed(4));
  };
  var scrollTick = false;
  window.addEventListener('scroll', function () {
    if (scrollTick) return;
    scrollTick = true;
    requestAnimationFrame(function () { onScroll(); scrollTick = false; });
  }, { passive: true });
  onScroll();

  var menu = document.getElementById('menu');
  var toggle = document.getElementById('nav-toggle');
  if (menu && toggle) {
    var setMenu = function (open) {
      menu.setAttribute('data-open', String(open));
      toggle.setAttribute('aria-expanded', String(open));
    };
    toggle.addEventListener('click', function () { setMenu(menu.getAttribute('data-open') !== 'true'); });
    menu.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && menu.getAttribute('data-open') === 'true') { setMenu(false); toggle.focus(); }
    });
    // Close on a click anywhere else, or when keyboard focus moves out of the menu.
    document.addEventListener('click', function (e) {
      if (menu.getAttribute('data-open') === 'true' && !menu.contains(e.target) && !toggle.contains(e.target)) setMenu(false);
    });
    menu.addEventListener('focusout', function (e) {
      var next = e.relatedTarget;
      if (next && !menu.contains(next) && next !== toggle) setMenu(false);
    });
  }

  var year = document.getElementById('year');
  if (year) year.textContent = new Date().getFullYear();

  /* ---------- Guinea fowl walking across the footer ---------- */
  var walkway = document.querySelector('.walkway');
  var walker = document.querySelector('.walker');
  var sprite = walker && walker.querySelector('.walker-img');
  if (walkway && walker && sprite) {
    // Frames are cut from real footage (Kirstenbosch clip, see README) into one strip of 19 cells:
    // 0-13 one walking stride (0.93 s), 14-16 head up / half / at the grass, 17 three-quarter, 18 front.
    var CELLS = 19, STAND = 14, MID = 15, DOWN = 16, THREE = 17, FRONT = 18;
    // How far the body moves between walk cells, as a share of the cell width. Measured from the planted
    // foot sliding back in the footage, so the frame always matches the distance walked: no foot sliding.
    var ADVANCE = [0.0211, 0.0726, 0.0279, 0.0307, 0.0279, 0.0196, 0.0084, 0.0223, 0.0084, 0.0112, 0.0084, 0.014, 0.0168, 0.0056];
    // Where the planted feet are in each cell (share of the cell width), for the shadow.
    var FEET = [0.479, 0.779, 0.707, 0.679, 0.648, 0.62, 0.601, 0.592, 0.57, 0.561, 0.55, 0.542, 0.528, 0.511, 0.517, 0.522, 0.522, 0.406, 0.486];
    var CELL_MS = 1000 / 15;   // footage is 29.97 fps and every second frame was kept
    var STRIDE = ADVANCE.reduce(function (a, b) { return a + b; }, 0);
    var shadow = walker.querySelector('.shadow');
    var travel = function () { return Math.max(0, walkway.clientWidth - walker.clientWidth - 8); };
    var show = function (c) {
      sprite.style.transform = 'translateX(' + (-c * 100 / CELLS).toFixed(4) + '%)';
      // Shadow sits under the body and leans half-way towards the planted feet (mirrored when facing left).
      var foot = facing > 0 ? FEET[c] : 1 - FEET[c];
      if (shadow) shadow.style.transform = 'translateX(' + px((foot - 0.47) * walker.clientWidth * 0.5) + ')';
    };
    var facing = 1;   // 1 = facing right (as drawn), -1 = mirrored
    var setFacing = function (f) { facing = f; walker.classList.toggle('back', f < 0); };

    if (reduced) {
      // Still bird, standing in the middle of the strip.
      walker.style.setProperty('--walk-x', px(travel() * 0.5));
      show(STAND);
    } else {
      var target = function () {
        var max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
        return travel() * Math.min(1, Math.max(0, 1 - (max - window.scrollY) / 1500));
      };
      var x = target(), cell = 0, walked = 0, seq = [], seqT = 0, raf = 0, lastT = 0, visible = true, idleT;
      walker.style.setProperty('--walk-x', px(x));
      show(STAND);

      // Idle: short bouts of quick head-only pecks (about 0.25 s each), then a pause. Never while walking.
      var PECK = [MID, DOWN, DOWN, MID];
      var planIdle = function () {
        clearTimeout(idleT);
        idleT = setTimeout(function () {
          if (!visible || paused() || seq.length || Math.abs(target() - x) > 1) return;
          var n = 1 + Math.floor(Math.random() * 3);
          for (var i = 0; i < n; i++) seq = seq.concat(PECK);
          seq.push(STAND);
          kick();
        }, 1200 + Math.random() * 3200);
      };

      var tick = function (t) {
        var dt = Math.min(64, lastT ? t - lastT : 16);
        lastT = t;
        raf = 0;
        if (!visible) return;
        var goal = target(), dx = goal - x, dir = dx > 0 ? 1 : -1;

        if (seq.length) {
          // Playing a turn or a peck: one cell per footage frame, no travel.
          seqT += dt;
          if (seqT >= CELL_MS) {
            seqT = 0;
            var next = seq.shift();
            if (next === 'flip') { setFacing(-facing); next = seq.shift(); }
            show(next);
          }
          // A new scroll interrupts pecking (not a turn): the bird looks up and walks.
          if (Math.abs(dx) > 1 && seq.indexOf('flip') < 0 && seq.indexOf(THREE) < 0) seq = [];
        } else if (Math.abs(dx) > 1) {
          if (dir !== facing) {
            // Turn around with a short pause facing the viewer (about 0.8 s, as in the footage but quicker).
            seq = [THREE, THREE, FRONT, FRONT, FRONT, FRONT, 'flip', FRONT, FRONT, THREE, THREE];
          } else if (walker.clientWidth > 0) {
            // Walk. Speed grows with how far behind the scroll it is, from 1x to 1.6x the real pace.
            var rate = 1 + 0.6 * Math.min(1, Math.abs(dx) / 300);
            var w = walker.clientWidth, speed = STRIDE * w / (ADVANCE.length * CELL_MS) * rate;
            var step = Math.min(Math.abs(dx), speed * dt);
            x += dir * step;
            walked += step;
            while (walked >= ADVANCE[cell] * w) { walked -= ADVANCE[cell] * w; cell = (cell + 1) % ADVANCE.length; }
            // Draw the body where this cell starts (like the footage, it moves once per frame), so the
            // planted foot stays exactly still between cells.
            walker.style.setProperty('--walk-x', px(x - dir * walked));
            show(cell);
            if (Math.abs(goal - x) <= 1) {
              // Arrived: settle into the standing pose on the spot.
              walked = 0;
              walker.style.setProperty('--walk-x', px(x));
              seq = [STAND];
              planIdle();
            }
          } else {
            return;
          }
        } else {
          planIdle();
          return;   // nothing to do: the loop sleeps until the next scroll or idle bout
        }
        raf = requestAnimationFrame(tick);
      };
      var kick = function () { if (!raf && visible && !paused()) { lastT = 0; raf = requestAnimationFrame(tick); } };
      // Coming into view far from its spot (after a jump to the footer, or after a pause):
      // start at most 200 px away so it arrives in a few seconds instead of a long walk.
      var snapNear = function () {
        var g = target();
        if (Math.abs(g - x) > 200) { x = g - (g > x ? 200 : -200); walked = 0; walker.style.setProperty('--walk-x', px(x)); }
      };
      var stop = function () { clearTimeout(idleT); seq = []; if (raf) { cancelAnimationFrame(raf); raf = 0; } };

      window.addEventListener('scroll', kick, { passive: true });
      window.addEventListener('resize', function () { x = Math.min(x, travel()); walker.style.setProperty('--walk-x', px(x)); kick(); });
      if ('IntersectionObserver' in window) {
        new IntersectionObserver(function (entries) {
          visible = entries[0].isIntersecting;
          if (visible) { snapNear(); kick(); } else { stop(); }
        }).observe(walkway);
      }
      document.addEventListener('dk:motion', function () {
        if (paused()) { stop(); show(STAND); } else { snapNear(); kick(); planIdle(); }
      });
      planIdle();
    }
    // Pointer-only extra: tapping the bird plays the same soft call. Keyboard users use "Hear the call".
    if (soundButtons.length) walker.addEventListener('click', function () { soundButtons[0].click(); });
  }

  /* ---------- Pause motion button (WCAG 2.2.2 Pause, Stop, Hide) ---------- */
  var motionBtn = document.querySelector('.motion-toggle');
  if (motionBtn) {
    motionBtn.setAttribute('aria-pressed', String(paused()));
    motionBtn.addEventListener('click', function () {
      var on = !paused();
      root.classList.toggle('motion-paused', on);
      motionBtn.setAttribute('aria-pressed', String(on));
      try { if (on) { localStorage.setItem('dk-motion', 'paused'); } else { localStorage.removeItem('dk-motion'); } } catch (e) { /* storage blocked */ }
      if (on) document.querySelectorAll('.reveal').forEach(function (t) { t.classList.add('in'); });
      document.dispatchEvent(new Event('dk:motion'));
    });
  }

  /* ---------- Privacy policy opens over the page (you stay on the home page) ---------- */
  /* pure:sanitizePolicy */
  // Allowlist: only plain text elements and harmless attributes from privacy.html reach the page.
  function sanitizePolicy(main, baseHref) {
    var TAGS = /^(P|H2|H3|STRONG|EM|B|I|CODE|A|SPAN|DIV|UL|OL|LI|BR)$/;
    var ATTR = /^(class|hidden|href|data-cfg|data-cfg-[a-z-]+|data-privacy-draft)$/;
    Array.prototype.slice.call(main.querySelectorAll('*')).reverse().forEach(function (n) {
      if (!TAGS.test(n.tagName)) { n.remove(); return; }
      Array.prototype.slice.call(n.attributes).forEach(function (at) {
        var keep = ATTR.test(at.name);
        if (keep && at.name === 'href') {
          var u;
          try { u = new URL(at.value, baseHref); } catch (e) { u = null; }
          keep = !!u && (u.protocol === 'https:' || u.protocol === 'mailto:' || u.origin === new URL(baseHref).origin);
        }
        if (!keep) n.removeAttribute(at.name);
      });
    });
    return main;
  }
  /* end:sanitizePolicy */
  var policyDlg = document.getElementById('policy-dialog');
  if (policyDlg && typeof policyDlg.showModal === 'function' && window.fetch && window.DOMParser) {
    var policyBody = policyDlg.querySelector('.policy-dialog-body');
    var policyLoaded = null;
    var loadPolicy = function () {
      if (!policyLoaded) {
        policyLoaded = fetch('privacy.html').then(function (r) { if (!r.ok) throw new Error(r.status); return r.text(); })
          .then(function (html) {
            var main = new DOMParser().parseFromString(html, 'text/html').querySelector('main.policy');
            if (!main) throw new Error('no policy');
            sanitizePolicy(main, location.href);
            policyBody.textContent = '';
            Array.prototype.forEach.call(main.children, function (el) {
              if (el.tagName !== 'H1') policyBody.appendChild(document.importNode(el, true));
            });
            return Promise.resolve(window.siteConfigReady);
          })
          .then(function (cfg) { if (cfg && window.siteConfigHelpers) window.siteConfigHelpers.apply(cfg); });
        policyLoaded.catch(function () { policyLoaded = null; });
      }
      return policyLoaded;
    };
    var closePolicy = function () { if (policyDlg.open) policyDlg.close(); };
    policyDlg.addEventListener('close', function () { root.classList.remove('dialog-open'); });
    policyDlg.querySelector('.policy-close').addEventListener('click', closePolicy);
    // Close on a click on the dimmed backdrop, but not when a text selection is dragged out of the panel.
    var downOnBackdrop = false;
    policyDlg.addEventListener('pointerdown', function (e) { downOnBackdrop = e.target === policyDlg; });
    policyDlg.addEventListener('click', function (e) { if (e.target === policyDlg && downOnBackdrop) closePolicy(); downOnBackdrop = false; });
    document.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a[href="privacy.html"]');
      if (!a || policyDlg.contains(a) || e.ctrlKey || e.metaKey || e.shiftKey || e.button !== 0) return;
      e.preventDefault();
      loadPolicy().then(function () {
        if (!policyDlg.open) {
          policyDlg.showModal();
          root.classList.add('dialog-open');
        }
        policyBody.scrollTop = 0;
      }, function () { window.location.href = 'privacy.html'; });
    });
  }

  /* ---------- Contact form ---------- */
  /* pure:buildMailto */
  // Builds the mailto link. Keeps the encoded link short enough for Outlook and Windows (about 2,000
  // characters), never cuts an emoji in half, and returns '' if the recipient is not a plain address.
  function buildMailto(to, name, email, message, followup) {
    if (!/^[^@\s?&#%]+@[^@\s?&#%]+\.[^@\s?&#%]+$/.test(to)) return '';
    var head = 'Name: ' + name + '\nEmail: ' + email + '\n\n';
    var tail = '\n\nConsent to reply: yes\nFollow-up about services: ' + (followup ? 'yes' : 'no');
    var note = '\n\n[Shortened: please paste the rest of your message here.]';
    var subject = encodeURIComponent('Enquiry from ' + name);
    var safe = function (s) { return s.replace(/[\uD800-\uDBFF]$/, ''); };
    var make = function (msg, cut) {
      return 'mailto:' + to + '?subject=' + subject + '&body=' + encodeURIComponent(head + safe(msg) + (cut ? note : '') + tail);
    };
    var LIMIT = 1900;
    var link = make(message, false);
    var n = message.length;
    while (link.length > LIMIT && n > 0) {
      n = Math.floor(n * 0.85);
      link = make(message.slice(0, n), true);
    }
    return link;
  }
  /* end:buildMailto */
  var form = document.getElementById('contact-form');
  if (form) {
    var status = document.getElementById('form-status');
    var say = function (msg, isError) {
      status.textContent = msg;
      status.classList.toggle('error', !!isError);
    };
    var LIMITS = { name: 100, email: 254, message: 5000 };
    var CONTROL_CHARS = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/;
    var button = form.querySelector('button[type="submit"]');
    var messageField = form.elements.message;
    var nameField = form.elements.namedItem('name');
    // "required" and "minlength" accept text made of spaces, so check the trimmed values ourselves.
    var checkMessage = function () {
      messageField.setCustomValidity(messageField.value.trim() === '' ? 'Please write a message.' : '');
    };
    var checkName = function () {
      nameField.setCustomValidity(nameField.value.trim().length < 2 ? 'Please enter your name (at least 2 letters).' : '');
    };
    messageField.addEventListener('input', checkMessage);
    nameField.addEventListener('input', checkName);
    // Errors stay on screen under each field (not only as browser bubbles) and are linked with aria-describedby.
    var FIELDS = ['name', 'email', 'message', 'consent'];
    var showError = function (field) {
      var box = document.getElementById(field.id + '-err');
      if (!box) return;
      var bad = !field.validity.valid;
      box.textContent = bad ? field.validationMessage : '';
      box.hidden = !bad;
      if (bad) { field.setAttribute('aria-invalid', 'true'); field.setAttribute('aria-describedby', box.id); }
      else { field.removeAttribute('aria-invalid'); field.removeAttribute('aria-describedby'); }
    };
    FIELDS.forEach(function (id) {
      var f = document.getElementById(id);
      if (f) f.addEventListener(f.type === 'checkbox' ? 'change' : 'input', function () { if (f.hasAttribute('aria-invalid')) showError(f); });
    });
    // Spam check (Cloudflare Turnstile). The script loads when the form comes into view; the check itself
    // only appears once "What do you need help with?" has text, starts fresh each time it appears, and is
    // removed again if the message is emptied. Send stays locked until the check shows Success.
    var tsWidget = null, tsLoading = null, tsSiteKey = '', apiOn = false;
    var tsBox = document.getElementById('ts-box');
    var tsHint = document.getElementById('ts-hint');
    var setSendLock = function (locked) {
      button.disabled = locked;
      if (tsHint) tsHint.hidden = !locked;
    };
    var loadTurnstile = function () {
      if (tsLoading) return tsLoading;
      tsLoading = new Promise(function (resolve, reject) {
        window.dkTurnstileLoaded = function () { resolve(); };
        var s = document.createElement('script');
        s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit&onload=dkTurnstileLoaded';
        s.async = true;
        s.onerror = function () { tsLoading = null; reject(new Error('turnstile')); };
        document.head.appendChild(s);
      });
      return tsLoading;
    };
    var removeCheck = function () {
      if (window.turnstile && tsWidget !== null) { try { window.turnstile.remove(tsWidget); } catch (e) { /* already gone */ } }
      tsWidget = null;
      if (tsBox) { tsBox.textContent = ''; tsBox.hidden = true; }
    };
    var showCheck = function () {
      loadTurnstile().then(function () {
        if (tsWidget !== null || messageField.value.trim() === '') return;
        tsBox.hidden = false;
        tsWidget = window.turnstile.render(tsBox, {
          sitekey: tsSiteKey, action: 'contact', theme: 'dark', size: 'flexible', appearance: 'always',
          callback: function () { setSendLock(false); },
          'expired-callback': function () { setSendLock(true); },
          'timeout-callback': function () { setSendLock(true); },
          'error-callback': function () { setSendLock(true); }
        });
      }).catch(function () {
        setSendLock(false); // check unavailable: let the visitor try; the server still refuses without a valid check
      });
    };
    // Show the check while the message has text; remove it (and lock Send) when the message is empty.
    var syncCheck = function () {
      if (!apiOn) return;
      if (messageField.value.trim() === '') { removeCheck(); setSendLock(true); }
      else if (tsWidget === null) { setSendLock(true); showCheck(); }
    };
    var apiReady = function (cfg) {
      var filled = window.siteConfigHelpers && window.siteConfigHelpers.filled;
      var contact = (cfg && cfg.contact) || {};
      return !!(filled && filled(contact.formEndpoint) && filled(contact.turnstileSiteKey)) && contact;
    };
    var startCheck = function () {
      Promise.resolve(window.siteConfigReady).then(function (cfg) {
        var contact = apiReady(cfg);
        if (!contact || apiOn) return;
        apiOn = true;
        tsSiteKey = contact.turnstileSiteKey;
        if (tsBox) tsBox.hidden = true;
        setSendLock(true);
        loadTurnstile().catch(function () {});
        syncCheck();
      });
    };
    messageField.addEventListener('input', syncCheck);
    form.addEventListener('focusin', startCheck, { once: true });
    if ('IntersectionObserver' in window) {
      var formWatch = new IntersectionObserver(function (entries) {
        if (entries.some(function (e) { return e.isIntersecting; })) { formWatch.disconnect(); startCheck(); }
      }, { rootMargin: '200px' });
      formWatch.observe(form);
    }

    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      say('');
      checkName();
      checkMessage();
      if (!form.checkValidity()) {
        var first = null;
        FIELDS.forEach(function (id) {
          var f = document.getElementById(id);
          if (!f) return;
          showError(f);
          if (!first && !f.validity.valid) first = f;
        });
        say('Please fix the highlighted fields.', true);
        if (first) first.focus();
        return;
      }
      var d = new FormData(form);
      // Honeypot: real visitors never see this field, so a value means a bot. Do nothing.
      if (d.get('dk_trap')) { say('Thank you.'); return; }
      var name = String(d.get('name')).trim();
      var email = String(d.get('email')).trim();
      var message = String(d.get('message')).trim();
      if (!name || !message || name.length > LIMITS.name || email.length > LIMITS.email || message.length > LIMITS.message) {
        say('Please check your name, email and message.', true);
        return;
      }
      // No line breaks in name or email and no control characters anywhere, to keep the mail header clean.
      if (/[\r\n]/.test(name + email) || CONTROL_CHARS.test(name + email + message)) {
        say('Please remove special characters from your details and try again.', true);
        return;
      }
      Promise.resolve(window.siteConfigReady).then(function (cfg) {
        if (!window.siteConfigHelpers) throw new Error('config.js missing');
        var filled = window.siteConfigHelpers.filled;
        var contact = (cfg && cfg.contact) || {};
        var to = contact.email, endpoint = contact.formEndpoint;

        // Our own endpoint (/api/contact on the Worker) is set up: send from the page, no email app needed.
        if (apiReady(cfg)) {
          if (!d.get('cf-turnstile-response')) {
            say('One moment: the spam check is still running. Press Send again when it shows a tick.', true);
            loadTurnstile().catch(function () {
              say('The spam check could not load. Please email ' + to + ' directly.', true);
            });
            return;
          }
          button.disabled = true;
          say('Sending...');
          // After any attempt the check starts again from the beginning (or disappears if the form was cleared).
          var resetCheck = function () { removeCheck(); syncCheck(); };
          fetch(endpoint, { method: 'POST', body: d, headers: { Accept: 'application/json' } })
            .then(function (res) {
              return res.json().catch(function () { return {}; }).then(function (out) {
                if (res.ok && out.ok) {
                  form.reset();
                  say('Thank you. Your message has been sent and we will reply to you.');
                  return;
                }
                var why = out.error;
                if (res.status === 429) say('Too many messages in a short time. Please wait a minute and try again.', true);
                else if (why === 'turnstile') say('The spam check expired. Please press Send again.', true);
                else say('Sorry, that did not send. Please try again' + (filled(to) ? ' or email ' + to : '') + '.', true);
              });
            })
            .catch(function () {
              say('Sorry, that did not send. Please try again' + (filled(to) ? ' or email ' + to : '') + '.', true);
            })
            .then(function () { setSendLock(true); resetCheck(); });
          return;
        }
        if (!filled(to)) {
          say('The contact form is not switched on yet. Please check back soon.', true);
          return;
        }
        var link = buildMailto(to, name, email, message, !!d.get('followup'));
        if (!link) { say('Sorry, your email app could not be opened. Please email ' + to + ' directly.', true); return; }
        window.location.href = link;
        say('Your email app should open with your message ready. Nothing is sent until you press send there.');
      }).catch(function () {
        say('Sorry, something went wrong. Please email us directly.', true);
      });
    });
  }
})();
