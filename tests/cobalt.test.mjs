import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createCobalt, endpoint, inspect } from '../server/cobalt.mjs';
import { gateway } from '../server/gateway.mjs';
import { isPrivate } from '../server/lan.mjs';
import { instagramClient } from '../docs/cobalt.js';
import { instagramLink, MAX_BYTES } from '../docs/media.js';
import { strings } from '../docs/strings.js';

const origin = 'http://127.0.0.1:8765';
const api = endpoint('http://127.0.0.1:9000/');
const png = await readFile(new URL('../docs/icons/192.png', import.meta.url));
const post = instagramLink('https://www.instagram.com/p/Fake123/?igsh=discard');
const reel = instagramLink('https://www.instagram.com/reel/Example/?track=no');
const tunnel = 'http://127.0.0.1:9000/tunnel?id=opaque&sig=confidential';
const cdn = 'https://scontent.cdninstagram.com/example.jpg?private=secret';
const photo = { type: 'photo', url: cdn, thumb: 'https://example.invalid/thumb' };
const video = { type: 'video', url: tunnel };
const picker = { status: 'picker', picker: [photo, video], audio: 'https://example.invalid/song' };
const signal = () => new AbortController().signal;
const json = data => Response.json(data);
const image = () => new Response(png, { headers: { 'Content-Type':'image/png', 'Content-Length':png.length } });

function setup(payload, get = image, { pin, now, askPin } = {}) {
  const calls = [], paths = [];
  const request = async (url, init) => {
    calls.push({ url: url.href, init });
    if (init.method === 'POST') return typeof payload === 'function' ? payload() : json(payload);
    return get(url, init);
  };
  const cobalt = createCobalt({ request, api, now });
  const handle = gateway({ origin, pin, cobalt });
  const client = instagramClient({ origin, askPin, request: async (url, init) => {
    paths.push(url.pathname);
    init.headers.set('Origin', origin);
    return handle(new Request(url, init));
  } });
  return { calls, paths, client, handle, cobalt };
}

test('health check requires own configured Cobalt 11 and Instagram', async () => {
  const cobalt = { url: api.href, version:'11.7.1', services:['instagram'] };
  assert.equal(await inspect(api, () => json({ cobalt })), '11.7.1');
  for (const change of [{ version:'10.4' },{ services:[] },{ url:'https://example.org' }]) {
    await assert.rejects(inspect(api, () => json({ cobalt: { ...cobalt, ...change } })));
  }
  for (const url of ['https://api.cobalt.tools','http://0.0.0.0:9000','http://name:pwd@localhost','http://localhost/foo']) {
    assert.throws(() => endpoint(url));
  }
});

test('real PNG through in-process tunnel fixture, measured chunks, no credentials or upstream URLs in client', async () => {
  const { client, calls, paths } = setup({ status:'tunnel', url:tunnel }, () => new Response(
    new ReadableStream({ start(c) { c.enqueue(png.subarray(0,15)); c.enqueue(png.subarray(15)); c.close(); } }),
    { headers: { 'Content-Length': png.length } }));
  const [read] = await client(post, signal());
  const progress = [];
  const file = await read((...e) => progress.push(e));
  assert.deepEqual(Buffer.from(await file.blob.arrayBuffer()), png);
  assert.deepEqual(progress, [[0,png.length],[15,png.length],[png.length,png.length]]);
  assert.equal(calls[0].url, api.href);
  assert.deepEqual(JSON.parse(calls[0].init.body), {
    url:'https://www.instagram.com/p/Fake123/', downloadMode:'auto', alwaysProxy:true, localProcessing:'disabled'
  });
  assert.deepEqual(calls[0].init.headers, { Accept:'application/json','Content-Type':'application/json' });
  assert.equal(calls[1].url,tunnel);
  assert.deepEqual(calls[1].init.headers, { 'Accept-Encoding':'identity' });
  assert.match(paths[1], /^\/api\/file\/[0-9a-f]{36}$/);
  await assert.rejects(read(), { code:'expired' });
  assert.equal(calls.length,2);
});

test('redirect follows only an allowed CDN and ignores estimated or encoded length', async () => {
  const { client,calls } = setup({ status:'redirect',url:cdn }, url =>
    url.hostname.endsWith('cdninstagram.com') ? Response.redirect('https://media.fbcdn.net/file.png') :
      new Response(png,{ headers:{ 'Estimated-Content-Length':png.length, 'Content-Encoding':'gzip', 'Content-Length':1 } }));
  const [read] = await client(post, signal());
  const events = [];
  await read((...e) => events.push(e));
  assert.deepEqual(events.at(-1),[png.length,null]);
  assert.equal(calls.length,3);
});

test('carousel reads each original in order, never thumb or audio, validates expected video', async () => {
  const { client,calls } = setup(picker);
  const [one,two] = await client(post,signal());
  assert.match((await one()).name, /-01\.png$/);
  await assert.rejects(two(),{ code:'wrongMedia' });
  assert.deepEqual(calls.slice(1).map(x => x.url),[cdn,tunnel]);
});

test('img_index picks exactly one slide while stripping the query from upstream requests', async () => {
  const { client,calls } = setup({ ...picker,picker:[video,photo] });
  const selected = instagramLink(post.href + '?img_index=2&igsh=discard');
  const files = await client(selected,signal());
  assert.equal(files.length,1);
  await files[0]();
  assert.equal(JSON.parse(calls[0].init.body).url, post.href);
  assert.equal(calls[1].url,cdn);
  await assert.rejects(client(instagramLink(post.href + '?img_index=3'),signal()),{ code:'slide' });
});

test('Reel covers, HTML login pages, partial files and oversized bodies never pass', async () => {
  for (const [response,code] of [
    [image(),'wrongMedia'], [new Response('<html>',{ headers:{ 'Content-Type':'text/html' } }),'format'],
    [new Response(png,{status:206}),'incomplete'],
    [new Response(png,{headers:{'Content-Length':MAX_BYTES+1}}),'tooLarge'],
    [new Response(png,{headers:{'Content-Length':png.length+1}}),'incomplete'],
    [new Response(null,{status:403}),'restricted'],[new Response(null,{status:429}),'rate']
  ]) {
    const { client } = setup({status:'tunnel',url:tunnel},()=>response);
    const [read] = await client(reel,signal());
    await assert.rejects(read(),{code});
  }
});

test('Cobalt errors retain diagnostic code, no guessing why a fetch returned empty', async () => {
  for (const [suffix,code] of [['content.post.private','restricted'],['content.post.age','restricted'],
    ['fetch.empty','unavailable'],['link.unsupported','unsupported'],['rate_exceeded','rate']]) {
    const detail = 'error.api.' + suffix;
    const { client } = setup(() => Response.json({ status:'error',error:{code:detail} },{status:400}));
    await assert.rejects(client(post,signal()),{code,status:detail});
  }
  for (const payload of [{status:'picker',picker:[]},{status:'mystery'}, {status:'local-processing',tunnel:[tunnel]}]) {
    await assert.rejects(setup(payload).client(post,signal()),{code:payload.status === 'local-processing' ? 'processing' : 'protocol'});
  }
});

test('only Instagram posts reach Cobalt, Stories stop locally', async () => {
  const { cobalt,calls } = setup({});
  for (const value of ['https://example.org/p/x','http://127.0.0.1','https://instagram.com/accounts/login',null]) {
    await assert.rejects(cobalt.resolve(value,signal()),{message:'instagram'});
  }
  await assert.rejects(cobalt.resolve('https://instagram.com/stories/user/123',signal()),{message:'story'});
  assert.equal(calls.length,0);
  assert.equal(instagramLink('https://instagram.com/share/reel/Example/?utm_source=1').href,
    'https://www.instagram.com/share/Example/');
});

test('unsafe response URLs and redirects fail without a request to their targets', async () => {
  for (const url of ['http://127.0.0.1:9000/itunnel?id=abcd','https://cdninstagram.com.example.org/p',
    'http://192.168.1.2','https://user:pwd@a.fbcdn.net/test','file:///Users/abc','https://example.org/']) {
    const { client,calls } = setup({status:'redirect',url});
    await assert.rejects(client(post,signal()),{code:'protocol'});
    assert.equal(calls.length,1);
  }
  const { client,calls } = setup({status:'redirect',url:cdn},() => Response.redirect('http://localhost/'));
  await assert.rejects((await client(post,signal()))[0](),{code:'protocol'});
  assert.equal(calls.length,2);
});

test('session pairing stays on local requests, prevents unauthorized use and expires tickets', async () => {
  let clock = 0;
  const pin = '12345678';
  const { client,calls } = setup({status:'tunnel',url:tunnel},image,{pin,askPin:()=>pin,now:()=>clock});
  const [read] = await client(post,signal());
  assert.equal(calls.length,1);
  assert.ok(!JSON.stringify(calls).includes(pin));
  clock += 600001;
  await assert.rejects(read(), {code:'expired'});
  assert.equal(calls.length,1);
  const denied = setup({},image,{pin,askPin:()=>'00000000'});
  await assert.rejects(denied.client(post,signal()),{code:'pair'});
  assert.equal(denied.calls.length,0);
});

test('cancellation between resolving and downloading performs no media request', async () => {
  const ctrl = new AbortController();
  const { client,calls } = setup({status:'tunnel',url:tunnel});
  const [read] = await client(post,ctrl.signal);
  ctrl.abort();
  await assert.rejects(read(),{name:'AbortError'});
  assert.equal(calls.length,1);
});

test('gateway accepts only same-origin JSON, exposes shell assets and excludes keys', async () => {
  const { handle,calls } = setup({});
  for (const headers of [{},{Origin:'https://evil.test','X-Cloudload':'1'},{Origin:origin}]) {
    assert.equal((await handle(new Request(origin+'/api/resolve',{method:'POST',headers}))).status,403);
  }
  for (const path of ['/','.local/tls/server.key','/server/main.mjs','/package.json','/docs','/styles']) {
    const r = await handle(new Request(new URL(path,origin)));
    assert.equal(r.status,path === '/' ? 200 : 404);
    assert.equal(r.headers.get('access-control-allow-origin'),null);
  }
  const sw = await (await handle(new Request(origin+'/sw.js'))).text();
  const shell = [...sw.matchAll(/'(\.\/[^']*)'/g)].map(m=>m[1]);
  assert.ok(shell.includes('./cobalt.js'));
  for (const path of shell) assert.equal((await handle(new Request(new URL(path,origin)))).status,200);
  assert.equal(calls.length,0);
  assert.deepEqual(Object.keys(strings.ru).sort(),Object.keys(strings.en).sort());
});

test('LAN is limited to private IPv4 addresses', () => {
  for (const ip of ['192.168.0.1','10.0.0.54','172.16.3.20','172.31.2.1']) assert.ok(isPrivate(ip));
  for (const ip of ['0.0.0.0','127.0.0.1','172.32.1.1','169.254.1.1','8.8.8.8','::','10.1.1.555']) assert.ok(!isPrivate(ip));
});

test('browser policy allows the checked local video blob without allowing embedded external players', async () => {
  const index = await readFile(new URL('../docs/index.html', import.meta.url), 'utf8');
  assert.match(index, /media-src 'self' blob:;/);
  assert.match(index, /img-src 'self' blob:;/);
});

test('invalid pairing attempts are throttled before the next PIN check', async () => {
  const {handle,calls} = setup({},image,{pin:'12345678'});
  const send = code => handle(new Request(origin+'/api/resolve',{method:'POST',headers:{
    'X-Cloudload':'1','X-Cloudload-Pair':code,Origin:origin,'Content-Type':'application/json'
  },body:JSON.stringify({url:post.href})}));
  for (let i=0;i<5;i++) assert.equal((await send('00000000')).status,401);
  assert.equal((await send('12345678')).status,429);
  assert.equal(calls.length,0);
});

test('browser POST preserves Origin under a no-referrer page policy, with no cross-site access', async () => {
  // Fetch §3.2. Unlike a manual Origin override, model how a same-origin POST is serialized.
  const { handle, calls } = setup({ status:'tunnel',url:tunnel });
  const make = policy => instagramClient({ origin, request: (url, init) => {
    const req = new Request(url, init);
    assert.equal(req.mode,'same-origin');
    assert.equal(req.redirect,'error');
    assert.equal(new URL(req.url).origin,origin);
    if (req.method === 'POST') {
      const effectivePolicy = policy || req.referrerPolicy || 'no-referrer';
      req.headers.set('Origin',effectivePolicy === 'no-referrer' ? 'null' : origin);
    }
    req.headers.set('Sec-Fetch-Site','same-origin');
    return handle(req);
  } });
  await assert.rejects(make('no-referrer')(post,signal()),{code:'forbidden'});
  assert.equal(calls.length,0);
  const [read] = await make()(post,signal());
  const file = await read();
  assert.deepEqual(Buffer.from(await file.blob.arrayBuffer()),png);
  assert.equal(calls.length,2);
});

test('403 from Cloudload has a specific bilingual error, distinct from an Instagram rejection', async () => {
  const blocked = instagramClient({origin,request:()=>Response.json({error:'forbidden'},{status:403})});
  await assert.rejects(blocked(post,signal()),{code:'forbidden',status:'HTTP 403'});
  for (const lang of [strings.ru,strings.en]) {
    assert.match(lang.forbidden,/Cloudload/);
    assert.notEqual(lang.forbidden,lang.restricted);
  }
});
