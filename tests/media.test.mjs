// Run with Node 20+: node --test tests/media.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { readFile } from 'node:fs/promises';
import { download, parseLink, MAX_BYTES, instagramLink, clipboardMedia } from '../docs/media.js';

const link = 'https://example.test/private-path.php?token=secret#fragment';
const png = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=', 'base64');
const gif = Buffer.from('R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==', 'base64');
const webp = Buffer.from('UklGRiIAAABXRUJQVlA4IBYAAAAwAQCdASoBAAEADsD+JaQAA3AAAAAA', 'base64');
const jpeg = Buffer.from('ffd8ffdb004300' + '01'.repeat(64) + 'ffc0000b080001000101011100' +
  'ffc400260001' + '00'.repeat(16) + '1001' + '00'.repeat(16) + 'ffda0008010100003f003fffd9', 'hex');

// Minimal ISO BMFF structures for exercising the header parser, not playback fixtures.
function box(type, payload) {
  const head = Buffer.alloc(8);
  head.writeUInt32BE(8 + payload.length);
  head.write(type, 4);
  return Buffer.concat([head, payload]);
}
function container(brand, handler) {
  const hdlr = box('hdlr', Buffer.concat([Buffer.alloc(8), Buffer.from(handler)]));
  return Buffer.concat([
    box('ftyp', Buffer.concat([Buffer.from(brand), Buffer.alloc(4)])),
    box('mdat', Buffer.alloc(1)), box('moov', box('trak', box('mdia', hdlr)))
  ]);
}

test('only accepts one explicit HTTPS URL, except loopback during development', () => {
  assert.equal(parseLink('  ' + link + '\n').href, link.split('#')[0]);
  assert.equal(parseLink('http://localhost:8080/a').port, '8080');
  for (const raw of ['', null, 'photo.jpg', 'file:///tmp/a', 'https:example.org', 'https:///',
    'data:text/html,foo', 'https://ex.test\\a', 'http://example.test/a', link + '\n' + link,
    'https://usr:password@example.test/a', 'https://[invalid]/']) {
    assert.throws(() => parseLink(raw), { code: 'invalid' });
  }
});

test('recognizes platform page links before making any request', async t => {
  const fetch = t.mock.method(globalThis, 'fetch', () => assert.fail('unexpected fetch'));
  for (const path of ['www.instagram.com/p/1', 'Instagram.com./stories/a/1', 'instagr.am/reel/1']) {
    await assert.rejects(download('https://' + path), { code: 'instagram' });
  }
  for (const path of ['youtu.be/id', 'm.youtube.com/shorts/id', 'youtube.com/watch?v=x', 'www.youtube-nocookie.com/embed/id']) {
    await assert.rejects(download('https://' + path), { code: 'youtube' });
  }
  assert.equal(fetch.mock.callCount(), 0);
  assert.equal(parseLink('https://notyoutube.com/photo').hostname, 'notyoutube.com');
});

test('counts real chunks, keeps signed URLs out of file names and does not send credentials', async t => {
  const events = [];
  const fetch = t.mock.method(globalThis, 'fetch', async () => new Response(new ReadableStream({
    start(controller) {
      controller.enqueue(png.subarray(0, 3));
      controller.enqueue(png.subarray(3));
      controller.close();
    }
  }), { headers: { 'Content-Length': png.length, 'Content-Type': 'image/png' } }));
  const { blob, name } = await download(link, { onProgress: (...event) => events.push(event) });
  const [url, options] = fetch.mock.calls[0].arguments;
  assert.equal(url.href, link.split('#')[0]);
  assert.equal(options.credentials, 'omit');
  assert.equal(options.referrerPolicy, 'no-referrer');
  assert.equal(options.mode, 'cors');
  assert.equal(options.cache, 'no-store');
  assert.deepEqual(events, [[0, png.length], [3, png.length], [png.length, png.length]]);
  assert.deepEqual(Buffer.from(await blob.arrayBuffer()), png);
  assert.equal(blob.type, 'image/png');
  assert.match(name, /^post-unknown-cloudload-\d+\.png$/);
});

test('standalone launch and PNG downloads stay under the Pages project path', async t => {
  const root = new URL('https://example.test/media-downloader/');
  const base = new URL('../docs/', import.meta.url);
  const manifest = JSON.parse(await readFile(new URL('manifest.webmanifest', base), 'utf8'));
  for (const field of ['id', 'start_url', 'scope']) {
    assert.equal(new URL(manifest[field], root).href, root.href);
  }
  assert.equal(manifest.display, 'standalone');
  const images = new Map();
  t.mock.method(globalThis, 'fetch', async url => {
    const bytes = images.get(url.href);
    return new Response(bytes, {
      headers: { 'Content-Type': 'image/png', 'Content-Length': bytes.length }
    });
  });
  for (const {src, sizes} of [...manifest.icons, {src: './icons/apple.png', sizes: '180x180'}]) {
    const url = new URL(src, root);
    assert.ok(url.href.startsWith(root.href));
    const bytes = await readFile(new URL(src, base));
    images.set(url.href, bytes);
    assert.equal(bytes.readUInt32BE(16) + 'x' + bytes.readUInt32BE(20), sizes);
    const {blob} = await download(url.href);
    assert.equal(blob.type, 'image/png');
    assert.deepEqual(Buffer.from(await blob.arrayBuffer()), bytes);
  }
});

test('interrupted streams never return a partial file, even after a valid image', async t => {
  let stream;
  t.mock.method(globalThis, 'fetch', async () => new Response(new ReadableStream({
    start(controller) { stream = controller; controller.enqueue(png); }
  })));
  await assert.rejects(download(link, {
    onProgress: n => { if (n) stream.error(new TypeError('Disconnected')); }
  }), { code: 'incomplete' });
});

test('omits totals for unknown or encoded lengths', async t => {
  const headers = [{}, { 'Content-Length': '12', 'Content-Encoding': 'gzip' }];
  t.mock.method(globalThis, 'fetch', async () => new Response(png, { headers: headers.shift() }));
  for (let i = 0; i < 2; i++) {
    const events = [];
    await download(link, { onProgress: (...event) => events.push(event) });
    assert.deepEqual(events, [[0, null], [png.length, null]]);
  }
});

test('detects actual file signatures rather than relying on the MIME or URL extension', async t => {
  let bytes;
  t.mock.method(globalThis, 'fetch', async () => new Response(bytes, {
    headers: { 'Content-Type': 'application/octet-stream' }
  }));
  for (const [data, type] of [[jpeg, 'image/jpeg'], [png, 'image/png'], [gif, 'image/gif'],
    [webp, 'image/webp'], [container('isom', 'vide'), 'video/mp4'], [container('qt  ', 'vide'), 'video/quicktime']]) {
    bytes = data;
    const { blob } = await download(link);
    assert.equal(blob.type, type);
    assert.deepEqual(Buffer.from(await blob.arrayBuffer()), data);
  }
});

test('rejects HTTP errors, empty, oversized, partial, mislabeled and truncated responses', async t => {
  let response;
  t.mock.method(globalThis, 'fetch', async () => response);
  const length = n => ({ headers: { 'Content-Length': n } });
  for (const [code, data, options] of [
    ['http', null, { status: 403 }], ['empty', null, { status: 204 }], ['empty', Buffer.alloc(0)],
    ['tooLarge', png, length(MAX_BYTES + 1)], ['incomplete', png, { status: 206 }],
    ['incomplete', png, length(png.length + 1)], ['incomplete', png, length(png.length - 1)],
    ['format', '<html>Sign in</html>', { headers: { 'Content-Type': 'image/png' } }],
    ['format', png, { headers: { 'Content-Type': 'text/html' } }],
    ['format', container('isom', 'soun')], ['format', container('avif', 'vide')],
    ['incomplete', container('mp42', 'vide').subarray(0, -1)],
    ...[png, jpeg, gif, webp].map(data => ['incomplete', data.subarray(0, -1)])
  ]) {
    response = new Response(data, options);
    await assert.rejects(download(link), { code });
  }
});

test('enforces the limit on streamed data without requiring a declared size', async t => {
  const chunk = new Uint8Array(1_000_000);
  let cancelled = false;
  t.mock.method(globalThis, 'fetch', async () => new Response(new ReadableStream({
    pull(controller) { controller.enqueue(chunk); },
    cancel() { cancelled = true; }
  })));
  await assert.rejects(download(link), { code: 'tooLarge' });
  assert.equal(cancelled, true);
});

test('rejects redirects to platform pages and insecure origins', async t => {
  let finalUrl;
  t.mock.method(globalThis, 'fetch', async () => Object.defineProperty(new Response(png), 'url', { value: finalUrl }));
  for (const [url, code] of [['https://youtu.be/1', 'youtube'], ['https://instagram.com/p/2', 'instagram'],
    ['http://insecure.test/a.jpg', 'invalid']]) {
    finalUrl = url;
    await assert.rejects(download(link), { code });
  }
});

test('distinguishes network failure from user cancellation before and during transfer', async t => {
  const fetch = t.mock.method(globalThis, 'fetch', async () => { throw new TypeError('Failed to fetch'); });
  await assert.rejects(download(link), { code: 'network' });
  await assert.rejects(download(link, { signal: AbortSignal.abort() }), { name: 'AbortError' });
  assert.equal(fetch.mock.callCount(), 1);
  fetch.mock.mockImplementation(async () => new Response(png));
  const controller = new AbortController();
  await assert.rejects(download(link, {
    signal: controller.signal,
    onProgress: n => { if (n) controller.abort(); }
  }), { name: 'AbortError' });
});

test('loopback integration: follows a redirect and downloads a PNG byte for byte', async t => {
  const server = createServer((req, res) => {
    if (req.url === '/start') return res.writeHead(302, { Location: '/image.png' }).end();
    res.writeHead(200, { 'Content-Type': 'image/png', 'Content-Length': png.length }).end(png);
  });
  try {
    server.listen(0, '127.0.0.1');
    await once(server, 'listening');
  } catch (error) {
    if (['EACCES', 'EPERM'].includes(error.code)) return t.skip('Loopback sockets not permitted');
    throw error;
  }
  t.after(() => server.close());
  const { blob } = await download('http://127.0.0.1:' + server.address().port + '/start');
  assert.deepEqual(Buffer.from(await blob.arrayBuffer()), png);
});

test('Instagram share links stay local and lose tracking parameters, but retain slide and story IDs', async t => {
  const fetch = t.mock.method(globalThis, 'fetch', () => assert.fail('unwanted request'));
  const base = 'https://www.instagram.com/';
  for (const [link, kind, target] of [
    ['m.instagram.com/reel/AbCd-34_D9/?lqvp=test#fragment', 'reel', 'reel/AbCd-34_D9/'],
    ['instagram.com/example.2/reels/Bc_P4-5?igsh=foo', 'reel', 'reel/Bc_P4-5/'],
    ['instagr.am/p/1/?img_index=3&utm_source=share', 'post', 'p/1/?img_index=3'],
    ['www.instagram.com/name/p/2/?img_index=javascript%3Aalert', 'post', 'p/2/'],
    ['instagram.com/stories/some.user/1234567890123456789/?igsh=test', 'story', 'stories/some.user/1234567890123456789/']
  ]) {
    assert.deepEqual(instagramLink('https://' + link), {kind, href: base + target});
  }
  for (const path of ['instagram.com/stories/somebody/', 'instagram.com/stories/highlights/123',
    'instagram.com/accounts/login/', 'instagram.com/private/', 'instagram.com/p/abc/other',
    'instagram.com.evil.test/p/AbC', 'evil.test/reel/A1', 'instagram.com:9999/reel/Abc',
    'unrelated.instagram.com/reel/X', 'instagram.com/stories/user/not_an_id']) {
    assert.equal(instagramLink('https://' + path), null);
  }
  for (const path of ['http://instagram.com/p/123', 'https://user@instagram.com/reel/A1', 'javascript:alert(1)']) {
    assert.throws(() => instagramLink(path), {code:'invalid'});
  }
  assert.equal(fetch.mock.callCount(), 0);
});

test('local paste checks actual media bytes and ignores thumbnails accompanying links', async t => {
  t.mock.method(globalThis, 'fetch', () => assert.fail('no network on paste'));
  const item = values => ({types: Object.keys(values), getType: async key => new Blob([values[key]])});
  const video = container('mp42','vide');
  for (const [mime, data] of [['image/png',png],['video/mp4',video]]) {
    const file = await clipboardMedia([item({[mime]:data})]);
    assert.equal(file.blob.type,mime);
    assert.deepEqual(Buffer.from(await file.blob.arrayBuffer()),data);
  }
  for (const values of [{'text/plain':link}, {'text/plain':link,'image/png':png},
    {'text/uri-list':link,'image/png':png}, {'text/html':'<a>photo</a>'}]) {
    await assert.rejects(clipboardMedia([item(values)]), {code:'clipboardEmpty'});
  }
  await assert.rejects(clipboardMedia([item({'image/png':'html'})]), {code:'format'});
  await assert.rejects(clipboardMedia([]), {code:'clipboardEmpty'});
  await assert.rejects(clipboardMedia([{types:['image/png'],getType:async()=>({size:MAX_BYTES+1})}]), {code:'tooLarge'});
});
