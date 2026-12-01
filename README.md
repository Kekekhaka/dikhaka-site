# Di-Khaka website

Static site: `index.html`, `privacy.html`, `404.html`, `site-config.json`, `assets/` (styles, scripts, fonts, media, PNG favicons), `_headers` (security headers), `robots.txt`, `sitemap.xml` and `tests/`. No build step, no libraries.

## What to replace

Open `site-config.json` and replace every value in `[SQUARE BRACKETS]` with the real one. Keep the quotes and commas.

| Key | Placeholder |
| --- | --- |
| company.legalName | [COMPANY LEGAL NAME] |
| company.registrationNumber | [CIPC REGISTRATION NUMBER] |
| company.address | [BUSINESS ADDRESS OR "Gauteng, South Africa"] |
| company.phone | [PHONE] |
| company.vatNumber | [VAT NUMBER IF APPLICABLE] |
| company.bbbee | [LEVEL OR "EME affidavit available on request"] |
| company.csdNumber | [CSD NUMBER] |
| contact.email | [CONTACT EMAIL] |
| contact.formEndpoint | [FORM ENDPOINT URL] (optional) |
| contact.replyTime | [1-2 business days] (optional) |
| privacy.informationOfficer | [INFORMATION OFFICER NAME] |
| privacy.serviceProvider | [FORM OR EMAIL SERVICE PROVIDER NAME] |
| privacy.hostingLocation | [HOSTING LOCATION] |
| privacy.retentionPeriod | [RETENTION PERIOD, e.g. 12 months] |
| privacy.cookies | [STATE "We do not use cookies or analytics" OR describe what is used] |
| privacy.regulatorContact | [INFORMATION REGULATOR CONTACT DETAILS, ...] (check the regulator's website) |
| privacy.lastUpdated | [DATE] |

Quotes inside a value must be written as `\"` in JSON.

## How the placeholders behave

- Footer lines with a value still in square brackets are hidden.
- The privacy policy links are always shown in the HTML (the policy has been approved). If a privacy value is ever unfilled, the policy page shows its draft note and the browser console prints a warning listing the missing values.
- `privacy.html` can still be opened directly while in draft; unfilled values are highlighted and a draft note is shown.
- A "Contact details coming soon" card replaces the form until `contact.email` or `contact.formEndpoint` is filled.

## Contact form

The form checks name (2+ characters), email and message (10+ characters, not just spaces) in the browser, plus a consent box and a hidden spam trap. It then sends in one of two ways, depending on `site-config.json`:

1. **`contact.formEndpoint` is `/api/contact` and `contact.turnstileSiteKey` is filled (the live setup):** when the visitor first clicks into the form, the page loads Cloudflare Turnstile (a spam check, usually invisible). On Send, the form posts to `/api/contact` on our own Worker (`worker/index.js`). The Worker checks the origin, a rate limit (5 per minute per IP), the fields again and the Turnstile token, then sends one plain-text email to `MAIL_TO` (hello@) through Azure Communication Services, with the visitor's address as Reply-To. Nothing is stored and nothing about the visitor is logged.
2. **Otherwise (no site key yet):** the form opens the visitor's email app with the message ready, addressed to `contact.email`.

If `contact.email` is also empty, a "Contact details coming soon" card replaces the form. `contact.replyTime` (for example "2 business days") shows "We reply within ..." under the contact heading once filled.

### Setting up the contact API (once)

1. **Azure Communication Services (email):** in the Azure portal create a *Communication Services* resource and an *Email Communication Services* resource (pick the data location closest to South Africa that is offered). In the email resource add an **Azure managed domain** (sender `DoNotReply@<random>.azurecomm.net`) and connect it to the Communication Services resource. In the Communication Services resource open **Keys** and note the **Endpoint** and **Primary key**.
2. **Cloudflare Turnstile:** Cloudflare dashboard → Turnstile → Add widget; hostnames `dikhaka.co.za` and `www.dikhaka.co.za`; mode *Managed*. Put the **site key** (public) in `site-config.json` → `contact.turnstileSiteKey`; keep the **secret key** for step 3.
3. **Secrets on the Worker** (Cloudflare → Workers & Pages → dikhaka → Settings → Variables and Secrets → Add, type *Secret*): `ACS_ENDPOINT`, `ACS_ACCESS_KEY`, `TURNSTILE_SECRET`. Never put these in the repository.
4. **Sender:** `MAIL_FROM` in `wrangler.jsonc` is the Azure managed address `DoNotReply@0359bac2-0734-4516-8352-65a38e080c70.azurecomm.net`. The custom domain `dikhaka.co.za` is also verified in Azure (SPF include, DKIM CNAMEs), but Absolute's mail server refuses incoming mail with an @dikhaka.co.za sender that has not logged in (`550 Authentication is required for relay`), so form messages to hello@ must come from the azurecomm.net address. The visitor's address is the Reply-To, so Reply still answers the visitor.
5. Deploy (below), then send a test message from the live site.

**Azure Communication Services Email is being retired.** Microsoft announced on 23 September 2026 that ACS (including ACS Email) retires on **30 September 2028**; until then it is in maintenance mode, verified domains keep working, and Microsoft recommends migrating within the two years (alternatives named: Microsoft 365 High Volume Email or Exchange Online). Only `sendEmail()` in `worker/index.js` talks to Azure, so a later switch changes that one function and the secrets. Plan the move before mid-2028. Source: https://aka.ms/acs-retirement

The API changes who handles visitors' messages, so `site-config.json` names Cloudflare and Microsoft Azure as service providers. **Have the privacy policy re-checked** before turning the site key on, then update `privacy.lastUpdated`.

## Test locally

The page reads `site-config.json` with `fetch`, so open it through a web server, not by double-clicking:

```
python -m http.server 8000 --bind 127.0.0.1
```

then visit http://localhost:8000. `--bind 127.0.0.1` keeps it on your own computer: without it, anyone on the same Wi-Fi could browse the folder, including `.git`. This local server ignores `_headers`, so check the security headers on a Cloudflare Pages preview, not here.

To preview exactly what will be published:

```
sh scripts/build.sh
python -m http.server 8000 --bind 127.0.0.1 --directory dist
```

## Deploy

Publish only the site files, never the whole repository (it holds `README.md`, `brief.md`, `tests/` and git history). `scripts/build.sh` copies the public files into `dist/`:

- **Live now: https://dikhaka.co.za** (and www), served by the Cloudflare Worker `dikhaka` (only on dikhaka.co.za and www). `wrangler.jsonc` serves the static files from `dist/` and runs `worker/index.js` only for `/api/contact`. DNS is on Cloudflare; email stays at Absolute Hosting (MX, SPF, DKIM, DMARC and the mail CNAMEs are DNS only, grey cloud). To update:

  ```
  node --test tests/
  sh scripts/build.sh
  npx wrangler deploy
  PROD_URL=https://dikhaka.co.za node --test tests/
  ```

  **Automatic deploys:** the Worker is connected to the private GitHub repository `Kekekhaka/dikhaka-site` (Cloudflare Workers Builds). Every push to `main` runs the build command `sh scripts/build.sh` and the deploy command `npx wrangler deploy`. So only push to `main` what is ready to go live, and run `node --test tests/` first. Manual deploys below still work.

  The first time you deploy by hand, `npx wrangler login` opens the browser to sign in to Cloudflare. On this laptop the installed npm is broken, so use the portable Node in `C:/Users/keke.khaka/tools/node-v26.13.1-win-x64` (put it first on PATH).
- **Cloudflare Pages (alternative, or once the code is on GitHub):** build command `sh scripts/build.sh`, build output directory `dist`.
- **Other hosts:** run `sh scripts/build.sh` and upload the contents of `dist/`.

Serve the site over HTTPS, as the privacy policy says. After every deploy, check the headers: `PROD_URL=https://dikhaka.co.za node --test tests/` runs an extra test that fetches the live site and fails if any security header is missing.

The hidden `dk_trap` field in the contact form is only a light spam deterrent, not a security control.

## 404 page

`404.html` (with `assets/404.css`) shows when someone opens a missing address. Netlify, Cloudflare Pages and GitHub Pages pick it up automatically from the site root. On Apache, add `ErrorDocument 404 /404.html` to `.htaccess`. Its links and styles use root paths (`/assets/...`) so it works at any depth. If the site is hosted in a subfolder (for example a GitHub Pages project site), add that folder to those paths. After deploying, check in DevTools (Network tab) that a missing page returns status 404, not 200. The local `python -m http.server` does not use it; open `/404.html` directly to preview.

## Before you publish

- The privacy policy was checked by a qualified person on 27 November 2026. Have it checked again after any change to how personal information is handled. It is a plain-language summary, not legal advice.
- Confirm current Information Regulator contact details on the regulator's website.
- Animations switch off for visitors who have "reduce motion" set in their system.

## Photos and sound

`assets/media/` holds three guinea fowl photos and one call recording from Wikimedia Commons. All allow commercial use:

- Head close-up: Charles J. Sharp, CC BY-SA 4.0 (cropped, resized)
- Flock at a waterhole: Axel Tschentscher, CC BY-SA 4.0 (resized)
- Pearl-spotted plumage: Hobbyfotowiki, CC0 (cropped, resized)
- Evening call, Skeerpoort: JMK, CC BY-SA 4.0 (unmodified)

The CC BY-SA licences require the credits, so keep the "Photo and sound credits" list in the footer and the photo captions. The call never autoplays. It plays only when a visitor presses "Hear the call", at about 15% volume with a fade in and out.

## Share card

`assets/og-card.png` (1200x630) is the preview image for links shared on WhatsApp, LinkedIn and similar. Social sites need a full address, so once you know the domain, change `og:image` in `index.html` to `https://<your-domain>/assets/og-card.png`.

## Light and dark

The page follows the visitor's light or dark setting. Colours live as tokens at the top of `assets/styles.css` (`--bg`, `--surface`, `--ink`, `--link`), with a dark set under `prefers-color-scheme: dark`. Headings use `clamp()` with a maximum no more than 2.5 times the minimum, so text still scales when visitors zoom to 200%.

## Footer bird movement

The walking guinea fowl in the footer are frames cut from real footage of a helmeted guineafowl at Kirstenbosch ([Wikimedia Commons, Spasimir Pilev, CC BY-SA 4.0](https://commons.wikimedia.org/wiki/File:Numida_meleagris_inKirstenbosch_National_Botanical_Garden.webm)). `assets/media/fowl-sprite.webp` (137 KB) is one strip of 19 cells: one walking stride (14 cells, 0.93 s), three pecking poses, a three-quarter view and a front view. In some walking frames the top of the back was outside the video, so it was rebuilt from a complete frame. The strip is shared under CC BY-SA 4.0, like the video.

How it moves (`assets/home.js`):

- The bird walks towards a spot set by how far down the page you are. The walking cell is chosen from the distance walked, using the measured foot travel per frame, so its feet stay planted.
- Further behind means faster, up to 1.6 times its real foraging pace. The clip has no running, so there is no run.
- When it has to go the other way it turns through a three-quarter and a front view, with a short pause.
- Standing still, it does random short bouts of quick pecks.
- The shadow follows the planted feet. Everything moves with `transform` only, from one animation loop that stops when the footer is off screen.
- With reduced motion turned on, or after a visitor presses "Pause motion" in the footer, it stands still.
- If the footer comes into view with the bird far from its spot, it starts at most 200 px away. On phones (600 px wide or less) it is shown at 128 px.

## Pause motion

The "Pause motion" button in the footer stops every animation on the page (tools strip, hero, reveals, footer bird), as WCAG 2.2.2 asks for motion that runs longer than five seconds. The choice is kept in the browser's `localStorage` under `dk-motion` (no personal information) and is applied before the page paints by `assets/js-flag.js`.

Reference notes and the source clips are kept outside the site in `../reference/` and are not deployed.

## Fonts

Bricolage Grotesque and Instrument Serif (SIL Open Font License) are self-hosted in `assets/fonts/`, so visitors' browsers never contact a third party to load them.

## Security headers

`_headers` sets HTTPS-only (HSTS), a strict Content-Security-Policy, and short HTML caching. Netlify and Cloudflare Pages read this file as is. On other hosts, copy the same headers into the host's settings. The pages also carry the CSP in a `<meta>` tag as a fallback, but `frame-ancestors` only works as a real header.

## Owner security checklist (from the Lekgotla audit)

The website stores no personal information; enquiries live only in the email mailbox. These account settings protect that mailbox, the domain and the deploy path. Tick them off and keep this list current.

**Email (Absolute Hosting)**
- [ ] **Mailbox 2FA on** for `kekeletso.khaka@dikhaka.co.za` (webmail → Settings → Security → two-step authentication, authenticator app). Use an app password in Outlook if it stops logging in. Long unique password in a password manager.
- [ ] **DMARC reports:** `_dmarc` TXT = `v=DMARC1; p=none; rua=mailto:hello@dikhaka.co.za`. After 2–4 weeks of clean reports: `p=quarantine`, later `p=reject; adkim=s; aspf=s`.
- [ ] **SPF without `a`:** `@` TXT = `v=spf1 mx include:_spf.absolutehosting.joburg ~all` (the `a` would authorise the web host, which never sends mail). Change `~all` to `-all` once DMARC reports show no other senders.
- [ ] **DKIM key at least 2048-bit** (check the length in the DKIM tab or with MXToolbox DKIM Lookup).
- [ ] **Encryption confirmed in writing:** ask Absolute to confirm that IMAP/SMTP require TLS and that mailboxes are encrypted at rest. Record the reply here: _date, reference_. Use only IMAPS 993 and SMTPS 465 / 587 STARTTLS in mail apps.

**Retention: delete enquiries after 12 months** (the privacy policy promises this)
- Owner: Kekeletso Khaka. When: the first working day of every month.
- In webmail, search the inbox and the Sent folder for enquiry emails (subject starts "Enquiry from") older than 12 months, delete them, then empty Deleted Items. If webmail offers an automatic clean-up rule for a folder, file enquiries in an "Enquiries" folder and set it to delete items older than 365 days.
- Log each run in one line (date, how many deleted) in a private note.

**Domain and DNS (Absolute Hosting client area)**
- [ ] Domain **transfer lock** on (`clientTransferProhibited`), and a registry lock if offered.
- [ ] **Expiry and DNS-change notifications** on; auto-renew stays on.
- [ ] Client-area 2FA covers domain and DNS management (not only billing).
- [ ] Monthly: check that NS is `ns1`–`ns4.mydnscloud.com` and MX is `s1.ahmail.co.za` (mxtoolbox.com).

**Deploy path (GitHub and Cloudflare)**
- [ ] 2FA on the GitHub and Cloudflare accounts.
- [ ] Private repository; protect the default branch (no force-push; review before merging changes to `_headers`, `assets/*.js`, `site-config.json`).
- [ ] Run `node --test tests/` before every deploy, and `PROD_URL=https://dikhaka.co.za node --test tests/` after it.
- [ ] Cloudflare Pages build command `sh scripts/build.sh`, output `dist`.

## Tests

```
node --test tests/site.test.mjs
```

Checks that every brief placeholder is in the config, every key the pages use exists, footer lines start hidden, there are no inline scripts or styles (needed for the CSP), required copy and the 11 privacy sections are present, and the text colours meet AA contrast.

## Built from the Lekgotla design, with changes

Lekgotla's approved design proposed an Astro build plus an AWS contact API (Lambda, DynamoDB, an email provider). That is more than the brief asks for, so it is **not built**. What was taken from the design:

- Strict CSP and security headers, no inline scripts or styles.
- Contact form safeguards: consent box, hidden honeypot field, length limits, rejection of line breaks and control characters.
- A "Contact details coming soon" card instead of the form until the contact email is filled in.
- `schemaVersion` in the config, the design's microcopy, and tests.

Known differences: the page reads `site-config.json` at load time (as the brief asks), so that file is publicly readable. It only holds business details you chose to publish, but keep secrets out of it. The form opens the visitor's email app rather than posting to an API. If you add the API later, add rate limits, an idempotency key and a signed data processing agreement with the provider, and update the privacy policy values.

## Updating CSS or JavaScript

Browsers keep `assets/` files for a day (see `_headers`). The pages load them with a version tag, for example `assets/styles.css?v=20261201b`. The bird image `fowl-sprite.webp` carries the same tag, because the walking distances in `home.js` only fit that exact image. After changing any CSS, JS or the bird image, change the tag everywhere in `index.html`, `privacy.html` and `404.html` so visitors get the new files straight away. The home page itself (`/`) and other pages are cached for only 60 seconds.
