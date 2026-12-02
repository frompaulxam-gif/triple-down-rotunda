import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
import { webcrypto } from 'node:crypto';

const ORIGIN = 'https://frompaulxam-gif.github.io';
const URL_BASE = 'https://enquiries.example.workers.dev';
const env = () => ({
  SMTP_USERNAME: 'mock-relay-user', SMTP_PASSWORD: 'mock-relay-password',
  ENQUIRY_LIMITER: { limit: async () => ({ success: true }) },
  GLOBAL_LIMITER: { limit: async () => ({ success: true }) },
});

function smtpMock({ finalReply = '250 Message accepted\r\n', authFailure = false, malformed = false, hang = false } = {}) {
  const state = { connections: [], writes: [], closeCount: 0 };
  state.connect = (address, options) => {
    state.connections.push({ address, options });
    let controller;
    const encode = new TextEncoder();
    function enqueue(text) {
      // Deliberately split reply lines and code prefixes across TCP chunks.
      const bytes = encode.encode(text);
      for (let i = 0; i < bytes.length; i += 7) controller.enqueue(bytes.slice(i, i + 7));
    }
    const readable = new ReadableStream({ start(value) { controller = value; } });
    if (!hang) enqueue(malformed ? 'not smtp\r\n' : '220-mock relay\r\n220 Ready\r\n');
    let authentication = 0;
    let data = false;
    const writable = new WritableStream({
      write(chunk) {
        const text = new TextDecoder().decode(chunk);
        state.writes.push(text);
        if (text.startsWith('EHLO ')) enqueue('250-mock.example\r\n250-AUTH LOGIN PLAIN\r\n250 SIZE 52428800\r\n');
        else if (text === 'AUTH LOGIN\r\n') { authentication = 1; enqueue('334 VXNlcm5hbWU6\r\n'); }
        else if (authentication === 1) { authentication = 2; enqueue('334 UGFzc3dvcmQ6\r\n'); }
        else if (authentication === 2) { authentication = 0; enqueue(authFailure ? '535 Authentication rejected\r\n' : '235 Authentication successful\r\n'); }
        else if (text.startsWith('MAIL FROM:')) enqueue('250 Sender accepted\r\n');
        else if (text.startsWith('RCPT TO:')) enqueue('250 Recipient accepted\r\n');
        else if (text === 'DATA\r\n') { data = true; enqueue('354 End with CRLF dot CRLF\r\n'); }
        else if (data) { data = false; assert.ok(text.endsWith('\r\n.\r\n')); enqueue(finalReply); }
        else if (text !== 'QUIT\r\n') throw new Error('Unexpected mock SMTP command');
      },
    });
    let closed;
    return {
      readable, writable,
      opened: hang ? new Promise(() => {}) : Promise.resolve({}),
      closed: new Promise(resolve => { closed = resolve; }),
      close: async () => { state.closeCount++; controller.close(); closed(); },
    };
  };
  return state;
}

async function loadWorker(mock, fastTimeout = false) {
  const context = vm.createContext({
    Request, Response, Headers, ReadableStream, WritableStream, TextEncoder, TextDecoder, URL,
    crypto: webcrypto, btoa, atob, clearTimeout,
    setTimeout: fastTimeout ? (fn, ms) => setTimeout(fn, Math.min(ms, 10)) : setTimeout,
  });
  const sockets = new vm.SyntheticModule(['connect'], function () { this.setExport('connect', mock.connect); }, { context });
  const source = await readFile(new URL('./enquiry-worker.mjs', import.meta.url), 'utf8');
  const module = new vm.SourceTextModule(source, { context });
  await module.link(specifier => {
    assert.equal(specifier, 'cloudflare:sockets');
    return sockets;
  });
  await module.evaluate();
  return module.namespace;
}

function request(path, options = {}) {
  const { body, origin = ORIGIN, method = body === undefined ? 'GET' : 'POST', headers = {} } = options;
  return new Request(URL_BASE + path, {
    method,
    headers: { Origin: origin, 'CF-Connecting-IP': '192.0.2.10', ...(body === undefined ? {} : { 'Content-Type': 'application/json' }), ...headers },
    ...(body === undefined ? {} : { body: typeof body === 'string' ? body : JSON.stringify(body) }),
  });
}

async function freshEnquiry(worker, bindings = env(), changes = {}) {
  const nonceResponse = await worker.fetch(request('/nonce'), bindings);
  assert.equal(nonceResponse.status, 200);
  const { nonce } = await nonceResponse.json();
  return { name: 'Test visitor', formVersion:2, business:'Demo venue',businessType:'Bar or restaurant',stage:'Open and want to grow', email: 'visitor@example.com', message: 'A genuine enquiry in UTF-8: café and £500.', website: '', nonce, ...changes };
}

test('fragmented multiline SMTP dialogue sends UTF-8 text only to the fixed recipient and succeeds after final 250', async () => {
  const mock = smtpMock();
  const worker = (await loadWorker(mock)).default;
  const bindings = env();
  const body = await freshEnquiry(worker, bindings, { services: ['Websites', 'Copywriting'], test: true, message: 'First line\n.\nRCPT TO:<attacker@example.com>\nCafé £500' });
  const result = await worker.fetch(request('/enquiry', { body }), bindings);
  assert.equal(result.status, 200);
  assert.match((await result.json()).id, /^[0-9a-f-]{36}$/);
  assert.equal(result.headers.get('access-control-allow-origin'), ORIGIN);
  assert.equal(mock.connections[0].address.hostname, 'mail-eu.smtp2go.com');
  assert.equal(mock.connections[0].address.port, 465);
  assert.equal(mock.connections[0].options.secureTransport, 'on');
  assert.ok(mock.writes.includes('MAIL FROM:<tripledown@morecro.com>\r\n'));
  assert.deepEqual(mock.writes.filter(value => value.startsWith('RCPT TO:')), ['RCPT TO:<nico@tripledown.group>\r\n']);
  const mime = mock.writes.find(value => value.startsWith('From:'));
  assert.match(mime, /Reply-To: visitor@example.com\r\n/);
  assert.match(mime, /Subject: \[TEST\] Triple Down website form delivery test\r\n/);
  assert.doesNotMatch(mime, /\r\nRCPT TO:<attacker/);
  const encodedBody = mime.split('\r\n\r\n')[1].replace(/\r\n\.\r\n$/, '');
  const decoded = Buffer.from(encodedBody.replace(/\r\n/g, ''), 'base64').toString('utf8');
  assert.match(decoded, /Café £500/);
  assert.match(decoded, /\r\n\.\r\nRCPT TO:<attacker@example.com>/);
  assert.equal(mock.closeCount, 1);
});

test('rejects foreign or missing Origin and denies unsupported preflight without opening SMTP', async () => {
  const mock = smtpMock();
  const worker = (await loadWorker(mock)).default;
  for (const origin of ['https://example.com', '']) {
    const result = await worker.fetch(request('/nonce', { origin }), env());
    assert.equal(result.status, 403);
    assert.equal(result.headers.get('access-control-allow-origin'), null);
  }
  const result = await worker.fetch(request('/enquiry', { method: 'OPTIONS', headers: { 'Access-Control-Request-Method': 'POST', 'Access-Control-Request-Headers': 'authorization' } }), env());
  assert.equal(result.status, 403);
  assert.equal(mock.connections.length, 0);
});

test('permits only exact local origins and the required JSON preflight', async () => {
  const worker = (await loadWorker(smtpMock())).default;
  for (const origin of ['http://localhost:4173', 'http://127.0.0.1:4173']) {
    assert.equal((await worker.fetch(request('/nonce', { origin }), env())).status, 200);
  }
  assert.equal((await worker.fetch(request('/nonce', { origin: 'http://localhost:41730' }), env())).status, 403);
  const result = await worker.fetch(request('/enquiry', { method: 'OPTIONS', headers: { 'Access-Control-Request-Method': 'POST', 'Access-Control-Request-Headers': 'content-type' } }), env());
  assert.equal(result.status, 204);
  assert.equal(result.headers.get('access-control-allow-methods'), 'POST');
});

test('rejects header injection, extra recipients, honeypot and malformed fields before connecting', async () => {
  const mock = smtpMock();
  const worker = (await loadWorker(mock)).default;
  const bindings = env();
  const invalid = [
    { name: 'Visitor\r\nBcc: attacker@example.com' },
    { email: 'visitor@example.com\r\nBcc: attacker@example.com' },
    { email: 'visitor..name@example.com' },
    { email: 'visitor@example..com' },
    { recipient: 'attacker@example.com' },
    { website: 'https://spam.example' },
    { services: ['x\r\nBcc: bad'] },
    { services: Array(11).fill('Service') },
    { message: '' }, { business: 'a'.repeat(161) }, { test: 'true' },
  ];
  for (const changes of invalid) {
    const body = await freshEnquiry(worker, bindings, changes);
    const result = await worker.fetch(request('/enquiry', { body }), bindings);
    assert.equal(result.status, 400, JSON.stringify(changes));
    assert.equal((await result.json()).ok, false);
  }
  assert.equal(mock.connections.length, 0);
});

test('enforces 16 KiB by streamed byte count even without Content-Length and requires JSON', async () => {
  const mock = smtpMock();
  const worker = (await loadWorker(mock)).default;
  let result = await worker.fetch(request('/enquiry', { body: 'a'.repeat(16385) }), env());
  assert.equal(result.status, 413);
  result = await worker.fetch(request('/enquiry', { body: '{}', headers: { 'Content-Type': 'text/plain' } }), env());
  assert.equal(result.status, 415);
  result = await worker.fetch(request('/enquiry', { body: '{' }), env());
  assert.equal(result.status, 400);
  assert.equal(mock.connections.length, 0);
});

test('nonce is signed, bound to origin and rejected on replay in the same isolate', async () => {
  const mock = smtpMock();
  const worker = (await loadWorker(mock)).default;
  const bindings = env();
  const body = await freshEnquiry(worker, bindings);
  const tampered = { ...body, nonce: body.nonce.slice(0, -1) + (body.nonce.endsWith('a') ? 'b' : 'a') };
  assert.equal((await worker.fetch(request('/enquiry', { body: tampered }), bindings)).status, 400);
  assert.equal((await worker.fetch(request('/enquiry', { body, origin: 'http://localhost:4173' }), bindings)).status, 400);
  assert.equal((await worker.fetch(request('/enquiry', { body }), bindings)).status, 200);
  assert.equal((await worker.fetch(request('/enquiry', { body }), bindings)).status, 409);
  assert.equal(mock.connections.length, 1);
});

test('rate limits, missing secrets and missing bindings fail closed', async () => {
  const mock = smtpMock();
  const worker = (await loadWorker(mock)).default;
  let bindings = env();
  bindings.SMTP_PASSWORD = '';
  assert.equal((await worker.fetch(request('/nonce'), bindings)).status, 503);
  bindings = env(); delete bindings.ENQUIRY_LIMITER;
  assert.equal((await worker.fetch(request('/nonce'), bindings)).status, 503);
  bindings = env(); bindings.GLOBAL_LIMITER.limit = async () => ({ success: false });
  const result = await worker.fetch(request('/nonce'), bindings);
  assert.equal(result.status, 429);
  assert.equal(result.headers.get('retry-after'), '60');
  assert.equal(mock.connections.length, 0);
});

test('SMTP rejection, malformed greeting and timeout never report success and always close the socket', async () => {
  for (const options of [{ finalReply: '550 Message rejected\r\n' }, { authFailure: true }, { malformed: true }, { hang: true }]) {
    const mock = smtpMock(options);
    const worker = (await loadWorker(mock, options.hang)).default;
    const bindings = env();
    const body = await freshEnquiry(worker, bindings);
    const result = await worker.fetch(request('/enquiry', { body }), bindings);
    assert.equal(result.status, 502, JSON.stringify(options));
    const payload = await result.json();
    assert.equal(payload.ok, false);
    assert.equal(payload.error, 'delivery_not_confirmed');
    assert.doesNotMatch(JSON.stringify(payload), /mock-relay-password|535|550|Authentication rejected/);
    assert.equal(mock.closeCount, 1);
  }
});

test('a rejected final acknowledgement returns the same attempt reference used in Message-ID', async () => {
  const mock=smtpMock({finalReply:'451 Please try later\r\n'});
  const worker=(await loadWorker(mock)).default;
  const bindings=env();const body=await freshEnquiry(worker,bindings,{test:true});
  const expected=body.nonce.split('.')[1];
  const result=await worker.fetch(request('/enquiry',{body}),bindings);const json=await result.json();
  assert.equal(result.status,502);assert.equal(json.error,'delivery_not_confirmed');assert.equal(json.id,expected);
  const mime=mock.writes.find(value=>value.startsWith('From:'));
  assert.ok(mime.includes(`Message-ID: <${expected}@morecro.com>`));
});

test('lost final SMTP acknowledgement after DATA retains the client-known reference without success', async () => {
  const mock=smtpMock({finalReply:''});const worker=(await loadWorker(mock,true)).default;
  const bindings=env();const body=await freshEnquiry(worker,bindings,{test:true});const expected=body.nonce.split('.')[1];
  const result=await worker.fetch(request('/enquiry',{body}),bindings);const json=await result.json();
  assert.equal(result.status,502);assert.equal(json.ok,false);assert.equal(json.id,expected);
  assert.ok(mock.writes.some(v=>v.startsWith('From:')&&v.includes(`Message-ID: <${expected}@morecro.com>`)));
  assert.equal(mock.closeCount,1);
});

test('successful response and SMTP Message-ID use the signed nonce attempt reference', async () => {
  const mock=smtpMock();const worker=(await loadWorker(mock)).default;const bindings=env();
  const body=await freshEnquiry(worker,bindings);const expected=body.nonce.split('.')[1];
  const result=await worker.fetch(request('/enquiry',{body}),bindings);const json=await result.json();
  assert.equal(result.status,200);assert.equal(json.id,expected);
  assert.ok(mock.writes.some(v=>v.startsWith('From:')&&v.includes(`Message-ID: <${expected}@morecro.com>`)));
});
