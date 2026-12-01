// Zero-dependency checks. Run: node --test tests/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';

const read = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const cfg = JSON.parse(read('site-config.json'));
const index = read('index.html');
const privacy = read('privacy.html');
const css = read('assets/styles.css');
const brief = read('brief.md');

const get = (o, path) => path.split('.').reduce((a, k) => (a == null ? a : a[k]), o);
const leaves = (o, p = '') =>
  Object.entries(o).flatMap(([k, v]) => (v && typeof v === 'object' ? leaves(v, p + k + '.') : [[p + k, v]]));

test('config has a schema version', () => {
  assert.equal(typeof cfg.schemaVersion, 'number');
});

test('every placeholder in the briefs is in site-config.json exactly as written', () => {
  const wanted = new Set((brief.match(/\[[^\]]+\]/g) || []).filter((v) => v !== '[SQUARE BRACKET]'));
  const have = new Set(leaves(cfg).map(([, v]) => v));
  // Placeholders already replaced with real details (keep this list in step with site-config.json).
  const filled = new Set([
    "[CONTACT EMAIL]",
    "[FORM OR EMAIL SERVICE PROVIDER NAME]",
    "[FORM ENDPOINT URL]",
    "[STATE \"We do not use cookies or analytics\" OR describe what is used]",
    "[COMPANY LEGAL NAME]",
    "[CIPC REGISTRATION NUMBER]",
    "[BUSINESS ADDRESS OR \"Gauteng, South Africa\"]",
    "[INFORMATION OFFICER NAME]",
    "[HOSTING LOCATION]",
    "[RETENTION PERIOD, e.g. 12 months]",
    "[INFORMATION REGULATOR CONTACT DETAILS, check current details on the regulator's website]",
    "[DATE]",
    "[TURNSTILE SITE KEY]"
  ]);
  for (const v of wanted) assert.ok(have.has(v) || filled.has(v), 'missing placeholder: ' + v);
  assert.equal(cfg.contact.email, 'hello@dikhaka.co.za');
  assert.equal(cfg.company.registrationNumber, '2026/950008/07');
});

test('every data-cfg key used in the pages exists in the config', () => {
  for (const html of [index, privacy]) {
    for (const m of html.matchAll(/data-cfg(?:-line)?="([^"]+)"/g)) {
      assert.equal(typeof get(cfg, m[1]), 'string', 'unknown config key: ' + m[1]);
    }
  }
});

test('footer lines are hidden by default', () => {
  for (const m of index.matchAll(/<li data-cfg-line="[^"]+"([^>]*)>/g)) assert.match(m[1], /hidden/);
});

test('pages have no inline scripts, inline styles or inline event handlers (CSP)', () => {
  for (const html of [index, privacy]) {
    assert.doesNotMatch(html, /<script(?![^>]*\b(src=|type="application\/ld\+json"))[^>]*>/i);
    assert.doesNotMatch(html, /\sstyle=/i);
    assert.doesNotMatch(html, /\son[a-z]+=/i);
    assert.match(html, /Content-Security-Policy/);
  }
});

test('required copy from the brief is present', () => {
  const must = [
    'Clean data, moving together.', 'Book a discovery call',
    'To turn messy, scattered data into clear information that organisations can trust and act on.',
    'Many small data points, one clear picture.', 'We work with your people and share what we know.',
    'We watch your data and speak up early.', 'Errors and duplicates removed so reports can be trusted.',
    'Careful, accurate work that stands out.', 'Azure Data Engineer Associate', 'Power BI Data Analyst Associate',
    'MCSA SQL 2016 Database Developer', 'AWS Data Analytics Fundamentals', '7+ years', 'Medallion architecture, Unity Catalog',
    'SAP data extraction'
  ];
  for (const t of must) assert.ok(index.includes(t), 'missing: ' + t);
});

test('privacy page has the eleven sections and the closing line', () => {
  for (let i = 1; i <= 11; i++) assert.match(privacy, new RegExp('<h2>' + i + '\\. '));
  assert.ok(privacy.includes('This policy is a plain-language summary and does not replace legal advice.'));
});

test('contact form has consent, honeypot and length limits', () => {
  assert.match(index, /name="consent"[^>]*required/);
  assert.match(index, /name="dk_trap"/);
  assert.match(index, /maxlength="100"/);
  assert.match(index, /maxlength="254"/);
  assert.match(index, /maxlength="5000"/);
});

test('reduced motion turns animation off', () => {
  assert.match(css, /prefers-reduced-motion: reduce[\s\S]*animation: none !important/);
});

test('every image has alt text and fixed dimensions, and its files exist', () => {
  const imgs = [...index.matchAll(/<img\b[^>]*>/g)].map((m) => m[0]);
  assert.ok(imgs.length >= 3);
  for (const tag of imgs) {
    if (/class="[^"]*\bdeco\b/.test(tag)) assert.match(tag, /\balt=""/, 'decorative image needs empty alt');
    else assert.match(tag, /\balt="[^"]{10,}"/, 'missing alt: ' + tag.slice(0, 80));
    assert.match(tag, /\bwidth="\d+"/);
    assert.match(tag, /\bheight="\d+"/);
    for (const m of tag.matchAll(/assets\/media\/[\w.-]+/g)) assert.ok(read(m[0]).length > 0);
  }
});

test('the guinea fowl call never autoplays and has a labelled control', () => {
  assert.match(index, /<audio[^>]*preload="none"/);
  assert.doesNotMatch(index, /<audio[^>]*autoplay/);
  assert.match(index, /<button[^>]*aria-pressed="false"[^>]*data-sound/);
  assert.match(index, /media-src 'self'/);
});

test('every photo and the sound are credited with their licence', () => {
  for (const who of ['Charles J. Sharp', 'Axel Tschentscher', 'Hobbyfotowiki', 'JMK', 'Spasimir Pilev']) assert.ok(index.includes(who), 'credit missing: ' + who);
  assert.match(index, /creativecommons\.org\/licenses\/by-sa\/4\.0/);
});

test('text colour pairs meet WCAG AA (4.5:1)', () => {
  const lum = (hex) => {
    const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
      .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  };
  const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
  const pairs = [
    ['#2B2F36', '#F4F1EA'], // body text on pearl
    ['#2F6FB5', '#F4F1EA'], // links on pearl
    ['#2F6FB5', '#FBF9F4'], // links on card
    ['#FFFFFF', '#2F6FB5'], // primary button
    ['#2B2F36', '#F4F1EA'], // dark-section button
    ['#F4F1EA', '#2B2F36'], // text on charcoal
    ['#E8D9A8', '#2B2F36'], // ivory on charcoal
    ['#2B2F36', '#E8D9A8'], // placeholder highlight, contact section
    ['#F4F1EA', '#343942'], // dark mode: text on cards
    ['#E8D9A8', '#343942'], // dark mode: links on cards
    ['#E8D9A8', '#2B2F36'], // dark mode: links on page
  ];
  for (const [fg, bg] of pairs) assert.ok(ratio(fg, bg) >= 4.5, `${fg} on ${bg} = ${ratio(fg, bg).toFixed(2)}`);
});

test('the brand is Di-Khaka everywhere, with no old name left', () => {
  assert.match(index, /<h1 id="hero-title">.*Di<span class="dash">-<\/span>Khaka/);
  assert.match(index, /<title>Di-Khaka/);
  assert.match(privacy, /<title>Privacy policy \| Di-Khaka/);
  for (const html of [index, privacy]) assert.doesNotMatch(html, /Khaka Group/);
});

test('fluid headings stay zoom-safe: max no more than 2.5x min (MDN, WCAG 1.4.4)', () => {
  const rules = [...css.matchAll(/font-size:\s*clamp\(\s*([\d.]+)rem\s*,[^,]+,\s*([\d.]+)rem\s*\)/g)];
  assert.ok(rules.length >= 8);
  for (const [whole, min, max] of rules) assert.ok(Number(max) / Number(min) <= 2.5, whole);
  assert.doesNotMatch(css, /font-size:\s*clamp\([^)]*,\s*[\d.]+vw\s*,/, 'preferred value must mix rem and vw');
});

test('mobile menu is a button that reports its state', () => {
  assert.match(index, /<button[^>]*id="nav-toggle"[^>]*aria-expanded="false"[^>]*aria-controls="menu"/);
  assert.match(index, /<ul id="menu">/);
});

test('FAQ answers use only facts already on the site', () => {
  assert.match(index, /<section id="faq"/);
  const faq = index.slice(index.indexOf('<section id="faq"'), index.indexOf('<!-- 7. Contact -->'));
  assert.equal((faq.match(/<details>/g) || []).length, 5);
  assert.doesNotMatch(faq, /(guarantee|award|client|R\d|price)/i);
});

test('form has minimum lengths, posts to our own endpoint, and the reply time is a placeholder', () => {
  assert.match(index, /name="name"[^>]*minlength="2"/);
  assert.match(index, /name="message"[^>]*minlength="10"/);
  assert.equal(cfg.contact.formEndpoint, '/api/contact');
  assert.equal(cfg.contact.replyTime, '[1-2 business days]');
});

test('dark mode tokens exist', () => {
  assert.match(css, /prefers-color-scheme: dark[\s\S]*--bg:/);
});

test('no GitHub links or projects section', () => {
  assert.doesNotMatch(index, /github\.com/i);
  assert.doesNotMatch(index, /id="code"|class="repos?|class="socials?"|class="perch"/);
  assert.doesNotMatch(css, /\.repo|\.social|\.perch|#code/);
});

test('404 page is standalone, safe under the CSP and uses root-absolute assets', () => {
  const nf = read('404.html');
  assert.match(nf, /<meta name="robots" content="noindex">/);
  assert.match(nf, /Content-Security-Policy/);
  assert.doesNotMatch(nf, /<script/i);
  assert.doesNotMatch(nf, /\sstyle=/i);
  for (const m of nf.matchAll(/(?:href|src)="([^"]+)"/g)) {
    if (!m[1].startsWith('http')) assert.ok(m[1].startsWith('/'), 'not root-absolute: ' + m[1]);
  }
  assert.match(nf, /href="\/#what-we-do"/);
  assert.match(nf, /href="\/#contact"/);
  assert.ok(index.includes('id="what-we-do"') && index.includes('id="contact"'));
  assert.match(read('assets/404.css'), /prefers-reduced-motion: no-preference/);
});

test('value cards use the five real guinea fowl photos, each described', () => {
  for (const k of ['clarity', 'teamwork', 'vigilance', 'clean', 'quality']) {
    assert.match(index, new RegExp('<div class="vphoto"><img src="assets/media/value-' + k + '\\.webp"[^>]*alt="[^"]{20,}"'));
  }
  assert.doesNotMatch(index, /data-icon=/);
});

// ---------------- Review follow-up tests ----------------
const nf = read('404.html');
const homeJs = read('assets/home.js');
const headers = read('_headers');
const cspOf = (html) => (html.match(/Content-Security-Policy" content="([^"]+)"/) || [])[1];
const norm = (v) => v.split(';').map((d) => d.trim()).filter((d) => d && !d.startsWith('media-src') && !d.startsWith('frame-ancestors')).sort().join('; ');

test('CSP is the same in _headers and all three pages (media-src only where used)', () => {
  const header = headers.match(/Content-Security-Policy: (.+)/)[1].trim();
  for (const html of [index, privacy, nf]) {
    assert.equal(norm(cspOf(html)), norm(header));
    assert.doesNotMatch(cspOf(html), /frame-ancestors/, 'frame-ancestors only works as a header');
  }
  assert.match(header, /frame-ancestors 'none'/);
  assert.match(cspOf(index), /media-src 'self'/);
});

test('spam trap does not use a name browsers autofill', () => {
  const name = index.match(/<div class="trap"[^>]*>.*?name="([^"]+)"/)[1];
  assert.doesNotMatch(name, /^(website|url|email|e-mail|phone|tel|name|address|company)$/i);
  assert.ok(homeJs.includes("d.get('" + name + "')"), 'JS must read the same trap field');
});

test('every in-page #link points to an id that exists', () => {
  for (const m of index.matchAll(/href="#([^"]+)"/g)) assert.ok(index.includes('id="' + m[1] + '"'), 'missing id: ' + m[1]);
});

test('every image and the share card is 150 KB or less', () => {
  const dir = new URL('../assets/media/', import.meta.url);
  for (const f of readdirSync(dir).filter((f) => /\.(webp|png|jpe?g)$/.test(f))) {
    assert.ok(statSync(new URL(f, dir)).size <= 150_000, f + ' is over 150 KB');
  }
  assert.ok(statSync(new URL('../assets/og-card.png', import.meta.url)).size <= 150_000);
});

test('hero photo hidden on phones is not fetched with high priority', () => {
  const tag = index.match(/<img src="assets\/media\/fowl-head-600\.webp"[^>]*>/)[0];
  assert.doesNotMatch(tag, /fetchpriority="high"/);
  assert.match(tag, /loading="lazy"/);
});

test('approved privacy page can be found by search engines', () => {
  assert.doesNotMatch(privacy, /noindex/);
  assert.match(privacy, /<link rel="canonical" href="https:\/\/dikhaka\.co\.za\/privacy">/);
  assert.match(read('sitemap.xml'), /<loc>https:\/\/dikhaka\.co\.za\/privacy<\/loc>/);
});

test('contact section and dark cards set their own focus colours', () => {
  assert.match(css, /\.contact :focus-visible \{ outline-color: var\(--charcoal\); \}/);
  assert.match(css, /\.form-card :focus-visible, \.soon :focus-visible \{ outline-color: var\(--ivory\); \}/);
});

test('no aria-label on a div or span without a role', () => {
  for (const html of [index, privacy, nf]) assert.doesNotMatch(html, /<(div|span)\b(?![^>]*\brole=)[^>]*\baria-label=/);
});

test('endless animations pause when off-screen', () => {
  assert.match(css, /\.offscreen \.marquee-track, \.offscreen \.flow i \{ animation-play-state: paused; \}/);
  assert.match(homeJs, /classList\.toggle\('offscreen'/);
});

test('mailto link is built by one tested helper', () => {
  assert.match(homeJs, /function buildMailto\(to, name, email, message, followup\)/);
});

test('footer bird stands on a shadow, can turn and peck, and stays decorative', () => {
  assert.match(index, /<span class="walker"><span class="shadow"><\/span><span class="facing"><span class="cel"><img class="walker-img deco" src="assets\/media\/fowl-sprite\.webp\?v=\w+"[^>]*alt=""/);
  assert.match(css, /\.back \.facing \{ transform: scaleX\(-1\); \}/);
  assert.match(homeJs, /var PECK = \[MID, DOWN, DOWN, MID\]/);
});

test('name made only of spaces gets its own clear message (F11)', () => {
  assert.match(homeJs, /nameField\.setCustomValidity\(nameField\.value\.trim\(\)\.length < 2 \?/);
});

test('menu closes on an outside click and when focus leaves it (F12)', () => {
  assert.match(homeJs, /document\.addEventListener\('click'/);
  assert.match(homeJs, /addEventListener\('focusout'/);
});

test('robots.txt, sitemap and real-photo PNG favicons exist (F14)', () => {
  assert.match(read('robots.txt'), /User-agent: \*/);
  assert.match(read('sitemap.xml'), /<urlset xmlns="http:\/\/www\.sitemaps\.org\/schemas\/sitemap\/0\.9">/);
  for (const html of [index, privacy]) {
    assert.match(html, /<link rel="icon" href="assets\/favicon-32\.png" type="image\/png" sizes="32x32">/);
    assert.match(html, /<link rel="apple-touch-icon" href="assets\/apple-touch-icon\.png">/);
  }
  assert.match(nf, /href="\/assets\/favicon-32\.png"/);
  for (const f of ['assets/favicon-32.png', 'assets/apple-touch-icon.png']) assert.ok(statSync(new URL('../' + f, import.meta.url)).size > 0);
  for (const html of [index, privacy, nf]) assert.doesNotMatch(html, /favicon\.svg/);
});

test('footer bird uses frames from real footage, chosen by distance walked (no foot sliding)', () => {
  const sprite = statSync(new URL('../assets/media/fowl-sprite.webp', import.meta.url)).size;
  assert.ok(sprite > 0 && sprite <= 150_000, 'sprite must stay within the image budget');
  const cells = Number(homeJs.match(/var CELLS = (\d+)/)[1]);
  assert.equal(cells, 19);
  // CSS strip width must match the cell count
  assert.match(css, new RegExp('\\.walker-img \\{[^}]*width: ' + cells * 100 + '%'));
  const adv = JSON.parse(homeJs.match(/var ADVANCE = (\[[^\]]+\])/)[1]);
  const feet = JSON.parse(homeJs.match(/var FEET = (\[[^\]]+\])/)[1]);
  assert.equal(adv.length, 14, 'one stride of 14 walking cells');
  assert.equal(feet.length, cells, 'one foot position per cell');
  assert.ok(adv.every((a) => a > 0), 'every walking cell moves the bird forward');
  assert.match(homeJs, /while \(walked >= ADVANCE\[cell\] \* w\)/);
  assert.match(homeJs, /var rate = 1 \+ 0\.6 \*/, 'at most 1.6x the real pace');
});

test('footer bird: one animation loop, paused off-screen, transform only, still with reduced motion', () => {
  const walkerJs = homeJs.slice(homeJs.indexOf('Guinea fowl walking across the footer'), homeJs.indexOf('/* ---------- Contact form'));
  assert.equal((walkerJs.match(/requestAnimationFrame\(tick\)/g) || []).length, 2, 'one tick loop (start + continue)');
  assert.match(walkerJs, /new IntersectionObserver/);
  assert.match(walkerJs, /cancelAnimationFrame\(raf\)/);
  assert.match(walkerJs, /if \(reduced\) \{[\s\S]*?show\(STAND\);/);
  assert.doesNotMatch(walkerJs, /style\.(left|top|width|height|backgroundPosition)\b/);
  assert.doesNotMatch(css, /@keyframes (strut|forage|squash|waddle)/);
});

test('bird images have no light halo rim', () => {
  const rules = css.match(/\.(walker-img|walker \.cel) \{[^}]*\}/g);
  assert.ok(rules.length >= 2);
  for (const r of rules) assert.doesNotMatch(r, /drop-shadow\(0 0 1px/);
});

test('footage credit for the walking bird', () => {
  assert.ok(index.includes('Spasimir Pilev'));
  assert.match(index, /Numida_meleagris_inKirstenbosch_National_Botanical_Garden\.webm/);
});

test('CSS, JS and the bird image share one version tag on every page (Q1)', () => {
  const tags = new Set();
  for (const html of [index, privacy, nf]) {
    const refs = [...html.matchAll(/(?:href|src)="\/?assets\/[^"?]+\.(?:css|js)(\?v=\w+)?"/g)];
    assert.ok(refs.length > 0);
    for (const r of refs) { assert.ok(r[1], 'missing ?v= on ' + r[0]); tags.add(r[1]); }
  }
  const sprites = [...index.matchAll(/fowl-sprite\.webp(\?v=\w+)?"/g)];
  assert.equal(sprites.length, 1);
  for (const s of sprites) { assert.ok(s[1], 'bird image needs the version tag'); tags.add(s[1]); }
  assert.equal(tags.size, 1, 'one tag everywhere: ' + [...tags].join(' '));
});

test('home page "/" is cached briefly and features are locked down (Q2, W3)', () => {
  assert.match(headers, /^\/\n  Cache-Control: public, max-age=60$/m);
  assert.match(headers, /Permissions-Policy: camera=\(\), microphone=\(\), geolocation=\(\), payment=\(\), usb=\(\)/);
});

test('"Pause motion" button stops all animation and is remembered (W1, WCAG 2.2.2)', () => {
  assert.match(index, /<button class="motion-toggle" type="button" aria-pressed="false">Pause motion<\/button>/);
  assert.match(read('assets/js-flag.js'), /localStorage\.getItem\('dk-motion'\) === 'paused'/);
  assert.match(css, /\.motion-paused \*, \.motion-paused \*::before, \.motion-paused \*::after \{ animation: none !important; transition: none !important; \}/);
  assert.match(css, /\.js\.motion-paused \.reveal/);
  assert.match(homeJs, /motionBtn\.setAttribute\('aria-pressed', String\(on\)\)/);
  assert.match(homeJs, /if \(paused\(\)\) \{ stop\(\); show\(STAND\); \}/);
  assert.match(homeJs, /if \(!raf && visible && !paused\(\)\)/);
});

test('footer bird starts near its spot when the footer comes into view (Q3)', () => {
  assert.match(homeJs, /if \(Math\.abs\(g - x\) > 200\)/);
  assert.match(homeJs, /if \(visible\) \{ snapNear\(\); kick\(\); \}/);
});

test('smaller footer bird on phones (W2)', () => {
  assert.match(css, /\.walker \{[^}]*width: var\(--bird-w\)/);
  assert.match(css, /\.walker \.cel \{[^}]*width: var\(--bird-w\)/);
  assert.match(css, /@media \(max-width: 600px\) \{ \.walkway \{ --bird-w: 128px;/);
});

test('dead code removed (Q4)', () => {
  for (const sel of ['.btn-solid', '.fowl-panel', '.big-num', '@keyframes peck']) assert.ok(!css.includes(sel), sel);
  assert.doesNotMatch(homeJs, /'\.marquee, \.process, \.walkway'/);
});

test('site address is dikhaka.co.za everywhere (W4)', () => {
  assert.match(index, /<link rel="canonical" href="https:\/\/dikhaka\.co\.za\/">/);
  assert.match(index, /<meta property="og:url" content="https:\/\/dikhaka\.co\.za\/">/);
  assert.match(index, /<meta property="og:image" content="https:\/\/dikhaka\.co\.za\/assets\/og-card\.png">/);
  assert.match(read('robots.txt'), /^Sitemap: https:\/\/dikhaka\.co\.za\/sitemap\.xml$/m);
  assert.match(read('sitemap.xml'), /<loc>https:\/\/dikhaka\.co\.za\/<\/loc>/);
  for (const f of ['index.html', 'robots.txt', 'sitemap.xml', 'README.md']) assert.ok(!read(f).includes('[SITE DOMAIN]'), f);
});

test('footer wordmark spans the full width and fills on scroll, with fallbacks', () => {
  const wm = index.match(/<div class="wordmark" aria-hidden="true">[\s\S]*?<\/div>/)[0];
  assert.equal((wm.match(/textLength="996"/g) || []).length, 2);
  assert.match(css, /@supports \(animation-timeline: view\(\)\)/);
  assert.match(css, /@keyframes wm-wipe/);
  assert.doesNotMatch(css, /-webkit-text-stroke: 2px rgba\(244, 241, 234, \.22\)/);
});

test('privacy policy opens in a panel over the home page; the link still works without JS', () => {
  assert.match(index, /<dialog class="policy-dialog" id="policy-dialog" aria-labelledby="policy-dialog-title">/);
  assert.match(index, /<a href="privacy\.html">Privacy policy<\/a>/);
  assert.match(homeJs, /policyDlg\.showModal\(\)/);
  assert.match(homeJs, /window\.location\.href = 'privacy\.html'/, 'falls back to the page if loading fails');
  assert.match(read('assets/config.js'), /apply: apply/);
});

test('section headings have a scroll-linked entrance, off when motion is reduced or paused', () => {
  assert.match(css, /\.section-title \{ animation: head-in linear both, head-out linear forwards; animation-timeline: view\(\), view\(\);/);
  assert.match(css, /@keyframes head-in/);
  const block = css.slice(css.indexOf('Section headings: scroll-linked'));
  assert.match(block, /@supports \(animation-timeline: view\(\)\) \{\s*@media \(prefers-reduced-motion: no-preference\)/);
});

test('privacy link is always in the HTML and scripts never hide it (audit finding 8)', () => {
  assert.doesNotMatch(index, /data-privacy-link|data-privacy-soon/);
  assert.ok((index.match(/<a href="privacy\.html">/g) || []).length >= 3);
  assert.doesNotMatch(read('assets/config.js'), /data-privacy-link/);
});

test('privacy panel strips scripts and event handlers before import (audit finding 6)', () => {
  assert.match(homeJs, /function sanitizePolicy\(main, baseHref\)/);
});

test('only site files are published (audit finding 5)', () => {
  const build = read('scripts/build.sh');
  for (const f of ['index.html', 'privacy.html', '404.html', 'site-config.json', 'robots.txt', 'sitemap.xml', '_headers', 'assets']) assert.ok(build.includes(f), f);
  for (const f of ['README', 'brief', 'tests', '.git']) assert.ok(!build.includes(f + '/') && !/cp[^\n]*\b(README|brief)\b/.test(build), f);
  assert.match(read('.gitignore'), /^dist\/$/m);
});

test('live site sends every security header (set PROD_URL to run; audit finding 7)', { skip: !process.env.PROD_URL }, async () => {
  const base = process.env.PROD_URL.replace(/\/$/, '');
  for (const path of ['/', '/privacy']) {
    const res = await fetch(base + path, { redirect: 'follow' });
    assert.equal(res.status, 200, path);
    const h = res.headers;
    assert.match(h.get('strict-transport-security') || '', /max-age=\d+/, path + ' HSTS');
    assert.match(h.get('content-security-policy') || '', /frame-ancestors 'none'/, path + ' CSP');
    assert.equal(h.get('x-content-type-options'), 'nosniff', path);
    assert.equal(h.get('x-frame-options'), 'DENY', path);
    assert.ok(h.get('referrer-policy'), path + ' Referrer-Policy');
    assert.ok(h.get('permissions-policy'), path + ' Permissions-Policy');
  }
  for (const leak of ['/README.md', '/brief.md', '/tests/site.test.mjs', '/.git/HEAD']) {
    const res = await fetch(base + leak);
    assert.ok(res.status === 404 || !(await res.text()).includes('Di-Khaka website'), leak + ' must not be published');
  }
});

// Load a pure helper out of home.js (between /* pure:x */ and /* end:x */) and run it in node.
const pure = (name) => {
  const src = homeJs.slice(homeJs.indexOf('/* pure:' + name + ' */'), homeJs.indexOf('/* end:' + name + ' */'));
  return new Function(src + '\nreturn ' + name + ';')();
};

test('mailto link stays short, never splits an emoji, and encodes everything', () => {
  const build = pure('buildMailto');
  const to = 'hello@dikhaka.co.za';
  const short = build(to, 'Ann & Co?', 'a@b.co', 'Hi', false);
  assert.match(short, /^mailto:hello@dikhaka\.co\.za\?subject=Enquiry%20from%20Ann%20%26%20Co%3F&body=/);
  assert.ok(!short.includes('Shortened'));
  const long = build(to, 'Ann', 'a@b.co', '\u00e9'.repeat(1800) + '\ud83d\ude00'.repeat(500), true);
  assert.ok(long.length <= 1900, 'link length ' + long.length);
  assert.ok(decodeURIComponent(long.split('&body=')[1]).includes('[Shortened'));
  for (let i = 0; i < 40; i++) assert.doesNotThrow(() => build(to, 'A', 'a@b.co', 'x'.repeat(i) + '\ud83d\ude00'.repeat(800), false));
  assert.equal(build('bad?cc=x@y.z', 'A', 'a@b.co', 'hi', false), '', 'recipient must be a plain address');
});

test('privacy sanitiser keeps text and safe links only', async () => {
  const sanitize = pure('sanitizePolicy');
  // tiny DOM stub: elements with tagName, attributes, remove()
  const mk = (tag, attrs = {}) => {
    const el = { tagName: tag, removed: false, attrs: { ...attrs }, remove() { this.removed = true; },
      get attributes() { return Object.keys(this.attrs).map((name) => ({ name, value: this.attrs[name] })); },
      removeAttribute(n) { delete this.attrs[n]; } };
    return el;
  };
  const els = [mk('P', { class: 'x', onclick: 'evil()' }), mk('SCRIPT', { src: 'a.js' }), mk('A', { href: 'java\tscript:alert(1)' }),
    mk('A', { href: 'https://inforegulator.org.za' }), mk('A', { href: 'mailto:hello@dikhaka.co.za' }), mk('IMG', { src: 'x', onerror: 'y' }),
    mk('SPAN', { 'data-cfg': 'contact.email', style: 'color:red' }), mk('A', { href: 'privacy.html' })];
  sanitize({ querySelectorAll: () => els }, 'https://dikhaka.co.za/');
  assert.deepEqual(els[0].attrs, { class: 'x' });
  assert.ok(els[1].removed && els[5].removed);
  assert.equal(els[2].attrs.href, undefined, 'javascript: with a tab is dropped');
  assert.equal(els[3].attrs.href, 'https://inforegulator.org.za');
  assert.equal(els[4].attrs.href, 'mailto:hello@dikhaka.co.za');
  assert.deepEqual(els[6].attrs, { 'data-cfg': 'contact.email' });
  assert.equal(els[7].attrs.href, 'privacy.html');
});

test('without JavaScript the form is hidden and the email address is shown', () => {
  assert.match(index, /<noscript><p class="lede">Email us at <a href="mailto:hello@dikhaka\.co\.za">/);
  assert.match(css, /html:not\(\.js\) \.form-card \{ display: none; \}/);
});

test('a filled form endpoint must be allowed by connect-src everywhere', () => {
  const ep = cfg.contact.formEndpoint;
  if (/\[[^\]]+\]/.test(ep) || !ep || ep.startsWith('/')) return; // same origin: allowed by connect-src 'self'
  const origin = new URL(ep).origin;
  for (const src of [read('_headers'), index, privacy]) assert.ok(src.includes(origin), 'connect-src must include ' + origin);
});

test('Organization JSON-LD is valid JSON and matches the config', () => {
  const m = index.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
  assert.ok(m, 'JSON-LD present');
  const ld = JSON.parse(m[1]);
  assert.equal(ld.legalName, cfg.company.legalName);
  assert.equal(ld.email, cfg.contact.email);
  assert.equal(ld.url, 'https://dikhaka.co.za/');
});

test('section heading entrance is not cancelled by the exit animation', () => {
  assert.match(css, /animation: head-in linear both, head-out linear forwards;/);
  assert.match(css, /\.wordmark \{ animation: wm-rise/);
});

test('form errors stay on screen and are linked to their fields', () => {
  for (const id of ['name', 'email', 'message', 'consent']) assert.match(index, new RegExp('<p class="field-error" id="' + id + '-err" hidden></p>'));
  assert.match(homeJs, /setAttribute\('aria-invalid', 'true'\)/);
  assert.match(homeJs, /setAttribute\('aria-describedby', box\.id\)/);
  assert.doesNotMatch(homeJs, /form\.reportValidity\(\)/);
});

test('content is revealed even if home.js fails to run', () => {
  assert.match(css, /\.js:not\(\.home-ready\) \.reveal \{ animation: reveal-failsafe/);
  assert.match(homeJs, /root\.classList\.add\('home-ready'\)/);
});

test('apple touch icon stays small', () => {
  assert.ok(statSync(new URL('../assets/apple-touch-icon.png', import.meta.url)).size <= 25_000);
});

test('phones show the bird photo and keep the flock art below the buttons', () => {
  const block = css.slice(css.indexOf('Phones and tablets (under 1000px)'));
  assert.match(block, /\.hero-photo \{ display: block;/);
  assert.match(block, /\.hero-art \{ position: relative; inset: auto; order: 2;/);
  assert.match(css, /^\.hero-actions \.sound \{ display: none; \}/m);
});

test('wordmark still fills on browsers without scroll timelines', () => {
  assert.match(css, /@supports not \(animation-timeline: view\(\)\)/);
  assert.match(homeJs, /CSS\.supports\('animation-timeline: view\(\)'\)/);
  assert.match(homeJs, /wordmark\.classList\.toggle\('wm-on', e\.isIntersecting\)/);
});

test('Turnstile is the only other site allowed, and only for scripts and its frame', () => {
  const csp = headers.match(/Content-Security-Policy: (.+)/)[1];
  assert.match(csp, /script-src 'self' https:\/\/challenges\.cloudflare\.com;/);
  assert.match(csp, /frame-src https:\/\/challenges\.cloudflare\.com;/);
  assert.match(csp, /connect-src 'self';/);
  assert.match(homeJs, /form\.addEventListener\('focusin'/, 'Turnstile loads only when the form is used');
  assert.doesNotMatch(index, /challenges\.cloudflare\.com\/turnstile/, 'no Turnstile script tag in the page itself');
});

test('Send stays locked until the Cloudflare check passes', () => {
  assert.match(homeJs, /appearance: 'always'/);
  assert.match(homeJs, /callback: function \(\) \{ setSendLock\(false\); \}/);
  assert.match(homeJs, /'expired-callback': function \(\) \{ setSendLock\(true\); \}/);
  assert.match(index, /<p class="hint ts-hint" id="ts-hint" hidden>/);
});

test('Cloudflare check appears only when the message has text, and starts fresh each time', () => {
  assert.match(homeJs, /messageField\.addEventListener\('input', syncCheck\)/);
  assert.match(homeJs, /if \(messageField\.value\.trim\(\) === ''\) \{ removeCheck\(\); setSendLock\(true\); \}/);
  assert.match(homeJs, /window\.turnstile\.remove\(tsWidget\)/);
  assert.match(homeJs, /var resetCheck = function \(\) \{ removeCheck\(\); syncCheck\(\); \}/);
});
