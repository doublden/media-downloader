import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { runInNewContext } from 'node:vm';
import { createCobalt, endpoint } from '../server/cobalt.mjs';
import { gateway } from '../server/gateway.mjs';

const api = endpoint('http://127.0.0.1:9000/');
const post = 'https://www.instagram.com/p/Test/';
const ticket = api.href + 'tunnel?id=private-ticket&sig=private-signature';
const signal = () => new AbortController().signal;
const expired = { message: 'expired', status: 410 };
const png = await readFile(new URL('../docs/icons/192.png', import.meta.url));

function adapter(open, now = Date.now) {
  return createCobalt({ api, now, request: async (url, opts) => {
    if (opts.method === 'POST') {
      assert.equal(JSON.parse(opts.body).url, post);
      return Response.json({ status: 'tunnel', url: ticket });
    }
    assert.equal(url.href, ticket);
    return open(opts.signal);
  } });
}

test('repeated transfers deliver the first bytes before the end and never replay a spent ticket', async t => {
  const logs = ['log', 'warn', 'error', 'info', 'debug'].map(key => t.mock.method(console, key, () => {}));
  let source;
  const backend = adapter(() => new Response(new ReadableStream({
    start(controller) {
      source = controller;
      source.enqueue(png.subarray(0, 16));
    }
  }), {headers: {
    'Content-Type': 'image/png', 'Content-Length': png.length, 'Set-Cookie': 'private-cookie=1',
    'Content-Disposition': 'attachment; filename=private-name.png', 'Location': ticket
  }}));
  for (let i = 0; i < 20; i++) {
    const [entry] = await backend.resolve(post + '?igsh=private-tracking', signal());
    assert.doesNotMatch(JSON.stringify(entry), /private-|tunnel/);
    const r = await backend.open(entry.id, signal());
    assert.doesNotMatch(JSON.stringify([...r.headers]), /private-|tunnel/);
    const reader = r.body.getReader();
    assert.deepEqual((await reader.read()).value, png.subarray(0, 16));
    await assert.rejects(backend.open(entry.id, signal()), expired);
    source.enqueue(png.subarray(16));
    source.close();
    assert.deepEqual((await reader.read()).value, png.subarray(16));
    assert.equal((await reader.read()).done, true);
    await assert.rejects(backend.open(entry.id, signal()), expired);
  }
  for (const log of logs) assert.equal(log.mock.callCount(), 0);
});

test('cancellation propagates to the upstream stream and abort signal, failed and unused tickets expire', async () => {
  let now = 0, mode = 'stream', cancelled = 0, opens = 0, upstream;
  const backend = adapter(abort => {
    opens++;
    upstream = abort;
    return new Response(new ReadableStream({
      start(ctrl) { ctrl.enqueue(png.subarray(0, 16)); },
      cancel() { cancelled++; }
    }), {status: mode === 'stream' ? 200 : 403, headers: {'Content-Type': 'image/png'}});
  }, () => now);
  const [first] = await backend.resolve(post, signal());
  const disconnect = new AbortController();
  const response = await backend.open(first.id, disconnect.signal);
  const reader = response.body.getReader();
  await reader.read();
  await reader.cancel();
  disconnect.abort();
  assert.ok(upstream.aborted);
  assert.equal(cancelled, 1);
  await assert.rejects(backend.open(first.id, signal()), expired);
  mode = 'error';
  const [failed] = await backend.resolve(post, signal());
  await assert.rejects(backend.open(failed.id, signal()), {message: 'restricted'});
  assert.equal(cancelled, 2);
  await assert.rejects(backend.open(failed.id, signal()), expired);
  const [unused] = await backend.resolve(post, signal());
  now += 600_001;
  await assert.rejects(backend.open(unused.id, signal()), expired);
  assert.equal(opens, 2);
});

test('upstream exceptions never echo signed URLs or user data in the API response', async () => {
  const origin = 'https://example.org';
  const backend = adapter(() => { throw new Error(ticket + '&user=private-name'); });
  const handle = gateway({origin, cobalt:backend});
  const [entry] = await backend.resolve(post, signal());
  const result = await handle(new Request(origin + '/api/file/' + entry.id, {headers:{'X-Cloudload':'1'}}));
  assert.equal(result.status, 502);
  assert.deepEqual(await result.json(), {error:'offline'});
});

test('the service worker leaves API, blob and external media requests out of Cache Storage', async () => {
  const scope = 'https://example.org/';
  const listeners = {};
  const self = {
    location: new URL('sw.js', scope), registration: {scope},
    addEventListener(key, fn) { listeners[key] = fn; }
  };
  const code = await readFile(new URL('../docs/sw.js', import.meta.url), 'utf8');
  runInNewContext(code, {self, URL});
  const unexpected = () => assert.fail('Service worker intercepted a media request');
  for (const [url,method] of [
    [scope+'api/resolve','POST'], [scope+'api/file/'+'a'.repeat(36),'GET'],
    ['blob:'+scope+'example','GET'], ['https://example.net/asset.mp4','GET']
  ]) {
    listeners.fetch({request: new Request(url,{method}), respondWith:unexpected, waitUntil:unexpected});
  }
});
