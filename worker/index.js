/**
 * Di-Khaka Worker: serves the static site from dist/ and handles one API route,
 * POST /api/contact, which checks the visitor with Cloudflare Turnstile and sends
 * the message to our mailbox through Azure Communication Services (ACS) Email.
 *
 * Secrets (set in Cloudflare, never in this repo):
 *   ACS_ENDPOINT      e.g. https://<resource>.communication.azure.com
 *   ACS_ACCESS_KEY    the ACS resource access key (base64)
 *   TURNSTILE_SECRET  the Turnstile widget secret key
 * Plain variables (wrangler.jsonc): MAIL_TO, MAIL_FROM, ALLOWED_ORIGINS, TURNSTILE_HOSTNAMES
 *
 * Nothing about the visitor is stored or logged here. Logs (Cloudflare Workers Logs) contain error codes only.
 */

const LIMITS = { name: 100, email: 254, message: 5000 };
const CONTROL = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/;
const EMAIL = /^[^\s@<>"',;]+@[^\s@<>"',;]+\.[^\s@<>"',;]+$/;
const ACS_API = '2023-03-31';

const json = (status, body, extra = {}) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...extra },
  });

const list = (v) => String(v || '').split(',').map((s) => s.trim()).filter(Boolean);

/** Validate and normalise the submitted fields. Returns { ok, fields } or { ok: false, error }. */
export function validate(form) {
  const get = (k) => String(form.get(k) ?? '');
  if (get('dk_trap')) return { ok: false, error: 'spam', silent: true };
  const name = get('name').trim();
  const email = get('email').trim();
  const message = get('message').trim();
  const consent = get('consent');
  const followup = get('followup');
  if (name.length < 2 || name.length > LIMITS.name) return { ok: false, error: 'name' };
  if (!EMAIL.test(email) || email.length > LIMITS.email) return { ok: false, error: 'email' };
  if (message.length < 10 || message.length > LIMITS.message) return { ok: false, error: 'message' };
  if (!consent) return { ok: false, error: 'consent' };
  if (/[\r\n]/.test(name + email) || CONTROL.test(name + email + message)) return { ok: false, error: 'characters' };
  return { ok: true, fields: { name, email, message, followup: !!followup } };
}

/** Ask Cloudflare whether the Turnstile token is genuine, unused and for our site. */
export async function verifyTurnstile(token, ip, env, fetchImpl = fetch) {
  if (!token || token.length > 2048) return false;
  const body = new FormData();
  body.append('secret', env.TURNSTILE_SECRET);
  body.append('response', token);
  if (ip) body.append('remoteip', ip);
  const res = await fetchImpl('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body });
  if (!res.ok) { console.error('contact: turnstile http ' + res.status); return false; }
  const out = await res.json();
  const hosts = list(env.TURNSTILE_HOSTNAMES);
  const ok = out.success === true && (!hosts.length || hosts.includes(out.hostname));
  // Error codes only (for example invalid-input-secret, timeout-or-duplicate); never the token or visitor data.
  if (!ok) console.error('contact: turnstile failed ' + JSON.stringify({ codes: out['error-codes'] || [], hostname: out.hostname || '' }));
  return ok;
}

const b64 = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf)));
const fromB64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

/** Build the signed request ACS expects (HMAC-SHA256 over method, path+query, date, host, body hash). */
export async function signAcsRequest(endpoint, accessKey, bodyText, date = new Date().toUTCString()) {
  const url = new URL('/emails:send?api-version=' + ACS_API, endpoint);
  const contentHash = b64(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(bodyText)));
  const toSign = `POST\n${url.pathname}${url.search}\n${date};${url.host};${contentHash}`;
  const key = await crypto.subtle.importKey('raw', fromB64(accessKey), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const signature = b64(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(toSign)));
  return {
    url: url.toString(),
    headers: {
      'content-type': 'application/json',
      'x-ms-date': date,
      'x-ms-content-sha256': contentHash,
      authorization: `HMAC-SHA256 SignedHeaders=x-ms-date;host;x-ms-content-sha256&Signature=${signature}`,
    },
  };
}

/** Send the enquiry to our mailbox; the visitor's address is set as Reply-To. */
export async function sendEmail(fields, env, fetchImpl = fetch) {
  const text = [
    'New enquiry from the website (dikhaka.co.za)',
    '',
    'Name: ' + fields.name,
    'Email: ' + fields.email,
    '',
    fields.message,
    '',
    'Consent to reply: yes',
    'Follow-up about services: ' + (fields.followup ? 'yes' : 'no'),
  ].join('\n');
  const body = JSON.stringify({
    senderAddress: env.MAIL_FROM,
    recipients: { to: [{ address: env.MAIL_TO }] },
    replyTo: [{ address: fields.email, displayName: fields.name }],
    content: { subject: 'Enquiry from ' + fields.name, plainText: text },
  });
  const req = await signAcsRequest(env.ACS_ENDPOINT, env.ACS_ACCESS_KEY, body);
  const res = await fetchImpl(req.url, { method: 'POST', headers: req.headers, body });
  if (res.status === 202 || res.ok) return true;
  // Azure's status and error code only (for example 401 Denied, 404 DomainNotLinked); no message content.
  let code = '';
  try { const e = await res.json(); code = (e.error && e.error.code) || ''; } catch { /* no JSON body */ }
  console.error('contact: azure send failed ' + JSON.stringify({ status: res.status, code }));
  return false;
}

export async function handleContact(request, env, fetchImpl = fetch) {
  const origin = request.headers.get('origin') || '';
  if (!list(env.ALLOWED_ORIGINS).includes(origin)) return json(403, { ok: false, error: 'origin' });
  if (Number(request.headers.get('content-length') || 0) > 20000) return json(413, { ok: false, error: 'size' });

  const ip = request.headers.get('cf-connecting-ip') || '';
  if (env.CONTACT_LIMIT) {
    const { success } = await env.CONTACT_LIMIT.limit({ key: ip || 'unknown' });
    if (!success) return json(429, { ok: false, error: 'rate' }, { 'retry-after': '60' });
  }

  let form;
  try { form = await request.formData(); } catch { return json(400, { ok: false, error: 'form' }); }

  const v = validate(form);
  if (!v.ok) return v.silent ? json(200, { ok: true }) : json(400, { ok: false, error: v.error });

  const human = await verifyTurnstile(String(form.get('cf-turnstile-response') || ''), ip, env, fetchImpl).catch(() => false);
  if (!human) return json(400, { ok: false, error: 'turnstile' });

  if (!env.ACS_ENDPOINT || !env.ACS_ACCESS_KEY || !env.MAIL_FROM || !env.MAIL_TO) {
    console.error('contact: email not configured');
    return json(503, { ok: false, error: 'unavailable' });
  }
  const sent = await sendEmail(v.fields, env, fetchImpl).catch((e) => { console.error('contact: azure request error ' + (e && e.name)); return false; });
  if (!sent) { console.error('contact: send failed'); return json(502, { ok: false, error: 'send' }); }
  return json(200, { ok: true });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/api/contact') {
      if (request.method !== 'POST') return json(405, { ok: false, error: 'method' }, { allow: 'POST' });
      return handleContact(request, env);
    }
    return env.ASSETS.fetch(request);
  },
};
