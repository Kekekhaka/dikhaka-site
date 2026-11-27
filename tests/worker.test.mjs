import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHmac, createHash } from 'node:crypto';
import worker, { validate, verifyTurnstile, signAcsRequest, handleContact } from '../worker/index.js';

const KEY = Buffer.from('a-test-key-that-is-not-real').toString('base64');
const env = {
  ACS_ENDPOINT: 'https://example.communication.azure.com', ACS_ACCESS_KEY: KEY,
  TURNSTILE_SECRET: 'secret', MAIL_TO: 'hello@dikhaka.co.za', MAIL_FROM: 'DoNotReply@x.azurecomm.net',
  ALLOWED_ORIGINS: 'https://dikhaka.co.za,https://www.dikhaka.co.za', TURNSTILE_HOSTNAMES: 'dikhaka.co.za',
};
const form = (o) => { const f = new FormData(); for (const [k, v] of Object.entries(o)) f.append(k, v); return f; };
const good = { name: 'Thandi M', email: 'thandi@example.co.za', message: 'Please help with our Power BI reports.', consent: 'on', 'cf-turnstile-response': 'tok' };
const req = (fields, origin = 'https://dikhaka.co.za') => new Request('https://dikhaka.co.za/api/contact', { method: 'POST', headers: { origin, 'cf-connecting-ip': '203.0.113.5' }, body: form(fields) });

test('validation rejects bad input and silently accepts the honeypot', () => {
  assert.equal(validate(form(good)).ok, true);
  assert.equal(validate(form({ ...good, name: 'A' })).error, 'name');
  assert.equal(validate(form({ ...good, email: 'not-an-email' })).error, 'email');
  assert.equal(validate(form({ ...good, message: 'short' })).error, 'message');
  assert.equal(validate(form({ ...good, consent: '' })).error, 'consent');
  assert.equal(validate(form({ ...good, name: 'Eve\r\nBcc: x@y.z' })).error, 'characters');
  assert.equal(validate(form({ ...good, dk_trap: 'bot' })).silent, true);
});

test('ACS request is signed the way Azure expects', async () => {
  const body = '{"a":1}';
  const date = 'Fri, 27 Nov 2026 10:00:00 GMT';
  const s = await signAcsRequest(env.ACS_ENDPOINT, KEY, body, date);
  const hash = createHash('sha256').update(body).digest('base64');
  const expected = createHmac('sha256', Buffer.from(KEY, 'base64'))
    .update(`POST\n/emails:send?api-version=2023-03-31\n${date};example.communication.azure.com;${hash}`).digest('base64');
  assert.equal(s.url, 'https://example.communication.azure.com/emails:send?api-version=2023-03-31');
  assert.equal(s.headers['x-ms-content-sha256'], hash);
  assert.equal(s.headers.authorization, `HMAC-SHA256 SignedHeaders=x-ms-date;host;x-ms-content-sha256&Signature=${expected}`);
});

test('Turnstile must succeed for our hostname', async () => {
  const ok = async () => new Response(JSON.stringify({ success: true, hostname: 'dikhaka.co.za' }));
  const other = async () => new Response(JSON.stringify({ success: true, hostname: 'evil.example' }));
  assert.equal(await verifyTurnstile('tok', '1.2.3.4', env, ok), true);
  assert.equal(await verifyTurnstile('tok', '1.2.3.4', env, other), false);
  assert.equal(await verifyTurnstile('', '1.2.3.4', env, ok), false);
});

test('contact endpoint: origin, spam check, then one email to our mailbox with Reply-To', async () => {
  const calls = [];
  const fake = async (url, init) => {
    calls.push({ url: String(url), init });
    if (String(url).includes('siteverify')) return new Response(JSON.stringify({ success: true, hostname: 'dikhaka.co.za' }));
    return new Response(null, { status: 202 });
  };
  assert.equal((await handleContact(req(good, 'https://evil.example'), env, fake)).status, 403);
  const res = await handleContact(req(good), env, fake);
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { ok: true });
  const mail = calls.find((c) => c.url.includes('emails:send'));
  const sent = JSON.parse(mail.init.body);
  assert.deepEqual(sent.recipients.to, [{ address: 'hello@dikhaka.co.za' }]);
  assert.deepEqual(sent.replyTo, [{ address: 'thandi@example.co.za', displayName: 'Thandi M' }]);
  assert.match(sent.content.plainText, /Please help with our Power BI reports\./);
});

test('contact endpoint refuses a failed spam check and missing configuration', async () => {
  const no = async (url) => String(url).includes('siteverify') ? new Response(JSON.stringify({ success: false })) : new Response(null, { status: 202 });
  assert.equal((await handleContact(req(good), env, no)).status, 400);
  const yes = async (url) => String(url).includes('siteverify') ? new Response(JSON.stringify({ success: true, hostname: 'dikhaka.co.za' })) : new Response(null, { status: 202 });
  assert.equal((await handleContact(req(good), { ...env, ACS_ACCESS_KEY: '' }, yes)).status, 503);
});

test('only /api/contact runs code; everything else is the static site', async () => {
  let served = '';
  const assets = { fetch: async (r) => { served = new URL(r.url).pathname; return new Response('ok'); } };
  await worker.fetch(new Request('https://dikhaka.co.za/privacy'), { ...env, ASSETS: assets });
  assert.equal(served, '/privacy');
  const get = await worker.fetch(new Request('https://dikhaka.co.za/api/contact'), { ...env, ASSETS: assets });
  assert.equal(get.status, 405);
});
