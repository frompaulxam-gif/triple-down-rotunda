import { connect } from 'cloudflare:sockets';

const ALLOWED_ORIGINS = new Set([
  'https://www.tripledown.group',
  'https://frompaulxam-gif.github.io',
  'http://127.0.0.1:4173',
  'http://localhost:4173',
]);
const SENDER = 'tripledown@morecro.com';
const RECIPIENT = 'nico@tripledown.group';
const MAX_BODY_BYTES = 16 * 1024;
const NONCE_TTL_MS = 10 * 60 * 1000;
const usedNonces = new Map(); // Best-effort replay protection in this isolate only.
const encoder = new TextEncoder();

class FormError extends Error {
  constructor(status, code, message, fields) {
    super(message);
    Object.assign(this, { status, code, fields });
  }
}

function response(origin, status, payload, extra = {}) {
  const headers = {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    Vary: 'Origin',
    ...extra,
  };
  if (ALLOWED_ORIGINS.has(origin)) headers['Access-Control-Allow-Origin'] = origin;
  return new Response(payload === null ? null : JSON.stringify(payload), { status, headers });
}

function within(promise, deadline, stepMs = 5000) {
  const ms = Math.min(stepMs, deadline - Date.now());
  if (ms <= 0) return Promise.reject(new Error('Operation timed out'));
  let timer;
  return Promise.race([
    promise,
    new Promise((_, reject) => { timer = setTimeout(() => reject(new Error('Operation timed out')), ms); }),
  ]).finally(() => clearTimeout(timer));
}

async function readJson(request) {
  if (!/^application\/json(?:\s*;\s*charset=utf-8)?\s*$/i.test(request.headers.get('content-type') || '')) {
    throw new FormError(415, 'content_type', 'Send the enquiry as JSON.');
  }
  const length = request.headers.get('content-length');
  if (length && (!/^\d+$/.test(length) || Number(length) > MAX_BODY_BYTES)) {
    throw new FormError(413, 'body_too_large', 'The enquiry is too long.');
  }
  if (!request.body) throw new FormError(400, 'invalid_json', 'The enquiry is empty.');
  const reader = request.body.getReader();
  const chunks = [];
  let bytes = 0;
  const deadline = Date.now() + 5000;
  try {
    for (;;) {
      const { done, value } = await within(reader.read(), deadline);
      if (done) break;
      bytes += value.byteLength;
      if (bytes > MAX_BODY_BYTES) throw new FormError(413, 'body_too_large', 'The enquiry is too long.');
      chunks.push(value);
    }
    const joined = new Uint8Array(bytes);
    let offset = 0;
    for (const chunk of chunks) { joined.set(chunk, offset); offset += chunk.byteLength; }
    return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(joined));
  } catch (error) {
    void reader.cancel().catch(() => {});
    if (error instanceof FormError) throw error;
    throw new FormError(400, 'invalid_json', 'The enquiry could not be read. Please check it and try again.');
  } finally {
    try { reader.releaseLock(); } catch {}
  }
}

export function validateEnquiry(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    throw new FormError(400, 'invalid_fields', 'Check the enquiry details.');
  }
  const allowed = new Set(['name', 'email', 'message', 'formVersion', 'phone', 'businessType', 'stage', 'business', 'profile', 'services', 'timing', 'budget', 'referral', 'website', 'nonce', 'test']);
  if (Object.keys(input).some(key => !allowed.has(key))) {
    throw new FormError(400, 'invalid_fields', 'The enquiry contains an unsupported field.');
  }
  if (input.website !== undefined && (typeof input.website !== 'string' || input.website.trim())) {
    throw new FormError(400, 'invalid_fields', 'The enquiry could not be accepted.');
  }
  const fields = {};
  const out = {};
  function text(key, max, required = false, multiline = false) {
    const raw = input[key];
    if (raw !== undefined && typeof raw !== 'string') { fields[key] = 'Check this field.'; return ''; }
    const value = (raw || '').trim();
    const badControl = multiline ? /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/ : /[\u0000-\u001f\u007f]/;
    if ((required && !value) || value.length > max || badControl.test(raw || '')) {
      fields[key] = required && !value ? 'Complete this field.' : `Use no more than ${max} characters.`;
    }
    return value.replace(/\r\n?/g, '\n');
  }
  out.name = text('name', 100, true);
  out.email = text('email', 254, true);
  out.message = text('message', 8000, true, true);
  const founderForm = input.formVersion === 2;
  if (input.formVersion !== undefined && !founderForm) fields.formVersion = 'Unsupported form version.';
  out.business = text('business', 160, founderForm);
  out.phone = text('phone', 50);
  out.businessType = text('businessType', 100, founderForm);
  out.stage = text('stage', 100, founderForm);
  out.profile = text('profile', 160);
  out.timing = text('timing', 120);
  out.budget = text('budget', 120);
  out.referral = text('referral', 100);
  const referralChoices = ['Google search','ChatGPT, Claude or another AI','Instagram or TikTok','Recommended by someone','Saw our work at a venue','Other'];
  if (out.referral && !referralChoices.includes(out.referral)) fields.referral = 'Choose a listed referral source.';
  out.nonce = text('nonce', 256, true);
  const email = out.email;
  const local = email.slice(0, email.indexOf('@'));
  const domain = email.slice(email.indexOf('@') + 1);
  if (!/^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Za-z0-9.-]+$/.test(email)
    || local.length > 64 || local.startsWith('.') || local.endsWith('.') || local.includes('..')
    || !domain.includes('.') || domain.split('.').some(label => !/^[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?$/.test(label))
    || !/^[A-Za-z]{2,63}$/.test(domain.split('.').at(-1))) {
    fields.email = 'Enter a valid email address.';
  }
  if (input.services !== undefined && (!Array.isArray(input.services) || input.services.length > 10
    || input.services.some(value => typeof value !== 'string' || !value.trim() || value.length > 100 || /[\u0000-\u001f\u007f]/.test(value)))) {
    fields.services = 'Check the selected services.';
  }
  out.services = Array.isArray(input.services) ? [...new Set(input.services.map(value => typeof value === 'string' ? value.trim() : ''))] : [];
  if (input.test !== undefined && typeof input.test !== 'boolean') fields.test = 'Check this field.';
  out.test = input.test === true;
  if (Object.keys(fields).length) throw new FormError(400, 'invalid_fields', 'Check the highlighted enquiry details.', fields);
  return out;
}

function base64(bytes) {
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}

async function nonceSignature(token, origin, secret) {
  const key = await crypto.subtle.importKey('raw', encoder.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const bytes = new Uint8Array(await crypto.subtle.sign('HMAC', key, encoder.encode(`tripledown-orbit-enquiries-v1\n${token}\n${origin}`)));
  return base64(bytes).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

async function issueNonce(origin, secret) {
  const issued = Date.now();
  const token = `${issued}.${crypto.randomUUID()}`;
  return { nonce: `${token}.${await nonceSignature(token, origin, secret)}`, expiresAt: new Date(issued + NONCE_TTL_MS).toISOString() };
}

async function consumeNonce(nonce, origin, secret) {
  const match = /^(\d{13})\.([0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12})\.([A-Za-z0-9_-]{43})$/.exec(nonce);
  if (!match) throw new FormError(400, 'nonce_invalid', 'Refresh the enquiry form and try again.');
  const issued = Number(match[1]);
  const now = Date.now();
  if (issued > now + 30000 || now - issued >= NONCE_TTL_MS) {
    throw new FormError(400, 'nonce_expired', 'The enquiry form has expired. Refresh it and try again.');
  }
  const expected = await nonceSignature(`${match[1]}.${match[2]}`, origin, secret);
  let different = 0;
  for (let i = 0; i < expected.length; i++) different |= expected.charCodeAt(i) ^ match[3].charCodeAt(i);
  if (different) throw new FormError(400, 'nonce_invalid', 'Refresh the enquiry form and try again.');
  for (const [key, expires] of usedNonces) if (expires <= now) usedNonces.delete(key);
  if (usedNonces.has(nonce)) throw new FormError(409, 'nonce_used', 'This enquiry has already been attempted. Check its result before trying again.');
  if (usedNonces.size >= 2048) throw new FormError(503, 'temporarily_unavailable', 'The enquiry service is busy. Please try later.');
  usedNonces.set(nonce, issued + NONCE_TTL_MS);
}

async function applyLimits(request, env, operation) {
  if (!env.ENQUIRY_LIMITER?.limit || !env.GLOBAL_LIMITER?.limit) {
    throw new FormError(503, 'not_configured', 'The enquiry service is not ready. Please email nico@tripledown.group.');
  }
  const address = request.headers.get('cf-connecting-ip') || 'local-development';
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', encoder.encode(address)));
  const key = base64(digest);
  const [perVisitor, global] = await Promise.all([
    env.ENQUIRY_LIMITER.limit({ key: `${operation}:${key}` }),
    env.GLOBAL_LIMITER.limit({ key: operation }),
  ]);
  if (!perVisitor.success || !global.success) throw new FormError(429, 'rate_limited', 'Please wait a minute before trying again.');
}

export function createMessage(enquiry, id) {
  const body = [
    enquiry.test ? 'LABELLED TEST: Triple Down website form delivery.' : 'New enquiry from the Triple Down website.',
    '', `Reference: ${id}`, `Name: ${enquiry.name}`, `Email: ${enquiry.email}`,
    `Business: ${enquiry.business || 'Not supplied'}`, `Business profile: ${enquiry.profile || 'Not supplied'}`,
    `Phone: ${enquiry.phone || 'Not supplied'}`, `Business type: ${enquiry.businessType}`, `Business stage: ${enquiry.stage}`,
    `Services: ${enquiry.services.join(', ') || 'Not supplied'}`, `Timing: ${enquiry.timing || 'Not supplied'}`,
    `Budget: ${enquiry.budget || 'Not supplied'}`, `How did you hear about us? ${enquiry.referral || 'Not supplied'}`, '', 'Message:', enquiry.message,
    '', 'The submitted email is set as Reply-To. No marketing subscription was created.',
  ].join('\r\n').replace(/\r?\n/g, '\r\n');
  const encoded = base64(encoder.encode(body)).match(/.{1,76}/g)?.join('\r\n') || '';
  return [
    `From: Triple Down website <${SENDER}>`, `To: ${RECIPIENT}`, `Reply-To: ${enquiry.email}`,
    `Subject: ${enquiry.test ? '[TEST] Triple Down website form delivery test' : 'Triple Down website enquiry'}`,
    `Date: ${new Date().toUTCString()}`, `Message-ID: <${id}@morecro.com>`,
    'MIME-Version: 1.0', 'Content-Type: text/plain; charset=utf-8', 'Content-Transfer-Encoding: base64',
    '', encoded,
  ].join('\r\n');
}

export async function sendEnquiry(enquiry, env, id = crypto.randomUUID()) {
  const socket = connect({ hostname: 'mail-eu.smtp2go.com', port: 465 }, { secureTransport: 'on', allowHalfOpen: false });
  const reader = socket.readable.getReader();
  const writer = socket.writable.getWriter();
  const decoder = new TextDecoder('utf-8', { fatal: true });
  const deadline = Date.now() + 25000;
  let buffer = '';
  // A rejected closed promise must not become an unhandled rejection.
  void socket.closed.catch(() => {});
  async function line() {
    for (;;) {
      const end = buffer.indexOf('\r\n');
      if (end !== -1) { const value = buffer.slice(0, end); buffer = buffer.slice(end + 2); return value; }
      if (buffer.length > 8192) throw new Error('SMTP response too long');
      const chunk = await within(reader.read(), deadline);
      if (chunk.done) throw new Error('SMTP connection closed');
      buffer += decoder.decode(chunk.value, { stream: true });
    }
  }
  async function reply(expected) {
    let code;
    let total = 0;
    const lines = [];
    for (let i = 0; i < 40; i++) {
      const value = await line();
      total += value.length;
      if (total > 16384 || value.length > 8192) throw new Error('SMTP response too long');
      const match = /^(\d{3})([ -])(.*)$/.exec(value);
      if (!match || (code && code !== Number(match[1]))) throw new Error('Invalid SMTP response');
      code = Number(match[1]);
      lines.push(match[3]);
      if (match[2] === ' ') {
        if (!expected.includes(code)) throw new Error('SMTP command rejected');
        return lines;
      }
    }
    throw new Error('SMTP response too long');
  }
  async function command(value, expected) {
    await within(writer.write(encoder.encode(value + '\r\n')), deadline);
    return reply(expected);
  }
  try {
    await within(socket.opened, deadline);
    await reply([220]);
    const capabilities = await command('EHLO enquiries.morecro.com', [250]);
    const auth = capabilities.filter(value => /^AUTH(?:[ =]|$)/i.test(value)).join(' ').toUpperCase();
    if (/\bLOGIN\b/.test(auth)) {
      await command('AUTH LOGIN', [334]);
      await command(base64(encoder.encode(env.SMTP_USERNAME)), [334]);
      await command(base64(encoder.encode(env.SMTP_PASSWORD)), [235]);
    } else if (/\bPLAIN\b/.test(auth)) {
      await command(`AUTH PLAIN ${base64(encoder.encode(`\0${env.SMTP_USERNAME}\0${env.SMTP_PASSWORD}`))}`, [235]);
    } else {
      throw new Error('SMTP authentication unavailable');
    }
    await command(`MAIL FROM:<${SENDER}>`, [250]);
    await command(`RCPT TO:<${RECIPIENT}>`, [250, 251]);
    await command('DATA', [354]);
    // Dot-stuff the complete MIME message even though its body is base64 encoded.
    const data = createMessage(enquiry, id).replace(/^\./gm, '..');
    await within(writer.write(encoder.encode(data + '\r\n.\r\n')), deadline);
    await reply([250]); // Relay acceptance is the only success boundary.
    try { await within(writer.write(encoder.encode('QUIT\r\n')), deadline, 500); } catch {}
    return id;
  } finally {
    try { await within(socket.close(), Date.now() + 1000, 1000); } catch {}
    try { reader.releaseLock(); } catch {}
    try { writer.releaseLock(); } catch {}
  }
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get('origin') || '';
    try {
      if (!ALLOWED_ORIGINS.has(origin)) throw new FormError(403, 'origin_denied', 'This website is not allowed to use the enquiry service.');
      const url = new URL(request.url);
      if (url.protocol !== 'https:' && !['localhost', '127.0.0.1'].includes(url.hostname)) {
        throw new FormError(400, 'https_required', 'Use the secure enquiry service.');
      }
      if (!['/nonce', '/enquiry'].includes(url.pathname)) throw new FormError(404, 'not_found', 'Not found.');
      if (request.method === 'OPTIONS') {
        const requested = request.headers.get('access-control-request-method');
        const expected = url.pathname === '/nonce' ? 'GET' : 'POST';
        const headers = (request.headers.get('access-control-request-headers') || '').toLowerCase().split(',').map(value => value.trim()).filter(Boolean);
        if (requested !== expected || headers.some(value => value !== 'content-type')) {
          throw new FormError(403, 'preflight_denied', 'This request is not allowed.');
        }
        return response(origin, 204, null, { 'Access-Control-Allow-Methods': expected, 'Access-Control-Allow-Headers': 'Content-Type', 'Access-Control-Max-Age': '600' });
      }
      const expected = url.pathname === '/nonce' ? 'GET' : 'POST';
      if (request.method !== expected) return response(origin, 405, { ok: false, error: 'method_not_allowed', message: 'This request method is not allowed.' }, { Allow: `${expected}, OPTIONS` });
      if (!env.SMTP_USERNAME || !env.SMTP_PASSWORD || /[\r\n\0]/.test(env.SMTP_USERNAME + env.SMTP_PASSWORD)) {
        throw new FormError(503, 'not_configured', 'The enquiry service is not ready. Please email nico@tripledown.group.');
      }
      await applyLimits(request, env, url.pathname);
      if (url.pathname === '/nonce') return response(origin, 200, { ok: true, ...await issueNonce(origin, env.SMTP_PASSWORD) });
      const enquiry = validateEnquiry(await readJson(request));
      await consumeNonce(enquiry.nonce, origin, env.SMTP_PASSWORD);
      const attemptId = enquiry.nonce.split('.')[1];
      let id;
      try { id = await sendEnquiry(enquiry, env, attemptId); }
      catch { const error = new FormError(502, 'delivery_not_confirmed', 'We could not confirm sending. Please email nico@tripledown.group and mention that you tried the form.');error.id=attemptId;throw error; }
      return response(origin, 200, { ok: true, id });
    } catch (error) {
      if (!(error instanceof FormError)) error = new FormError(503, 'temporarily_unavailable', 'The enquiry service is temporarily unavailable. Please email nico@tripledown.group.');
      return response(origin, error.status, { ok: false, error: error.code, message: error.message, ...(error.fields ? { fields: error.fields } : {}), ...(error.id ? { id: error.id } : {}) }, error.status === 429 ? { 'Retry-After': '60' } : {});
    }
  },
};
