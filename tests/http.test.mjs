import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { Duplex } from 'node:stream';
import { once } from 'node:events';
import { createApp } from '../server/main.mjs';
import { createCobalt, endpoint } from '../server/cobalt.mjs';

const host = '127.0.0.1:8765';
const origin = 'http://' + host;

// Exercise Node's actual HTTP parser, request adapter and streaming response without network sockets.
async function exchange(server, method, path, headers = {}, body = '') {
  const outgoing = [];
  const socket = new Duplex({
    read() {},
    write(chunk, encoding, cb) { outgoing.push(Buffer.from(chunk)); cb(); }
  });
  const done = once(socket,'finish');
  server.emit('connection',socket);
  const entries = { Host:host, Connection:'close','Content-Length':Buffer.byteLength(body),...headers };
  const lines = Object.entries(entries).map(([k,v]) => k+': '+v);
  socket.push([method+' '+path+' HTTP/1.1',...lines,'',body].join('\r\n'));
  await done;
  socket.destroy();
  const bytes = Buffer.concat(outgoing);
  const end = bytes.indexOf('\r\n\r\n');
  const head = bytes.subarray(0,end).toString();
  let data = bytes.subarray(end+4);
  if (/transfer-encoding: chunked/i.test(head)) {
    const chunks = [];
    while (data.length) {
      const start = data.indexOf('\r\n')+2;
      const size = parseInt(data.subarray(0,start-2).toString(),16);
      if (!size) break;
      chunks.push(data.subarray(start,start+size));
      data = data.subarray(start+size+2);
    }
    data = Buffer.concat(chunks);
  }
  return { head, data };
}

test('HTTP adapter streams a complete MP4 from a Cobalt-shaped fixture', async () => {
  // One second of solid blue, 144×256, 12 MJPEG frames, generated locally with FFmpeg.
  const mp4 = await readFile(new URL('./fixtures/blue.mp4',import.meta.url));
  const api = endpoint('http://127.0.0.1:9000/');
  const cobalt = createCobalt({ api, request: async (url, opts) =>
    opts.method === 'POST' ? Response.json({status:'tunnel',url:api.href+'tunnel?id=private'}) :
      new Response(mp4,{headers:{'Content-Type':'video/mp4','Content-Length':mp4.length,'Set-Cookie':'no=1'}})
  });
  const {server} = createApp('127.0.0.1',8765,null,cobalt);
  const headers = {Origin:origin,'X-Cloudload':'1','Content-Type':'application/json'};
  const response = await exchange(server,'POST','/api/resolve',headers,JSON.stringify({url:'https://instagram.com/reel/example/'}));
  assert.match(response.head,/^HTTP\/1.1 200/);
  const {files} = JSON.parse(response.data);
  assert.equal(files.length,1);
  assert.equal(files[0].type,'video');
  const file = await exchange(server,'GET','/api/file/'+files[0].id,headers);
  assert.match(file.head,/^HTTP\/1.1 200/);
  assert.match(file.head,/cache-control: no-store/i);
  assert.doesNotMatch(file.head,/set-cookie|private|access-control-allow/i);
  assert.deepEqual(file.data,mp4);
});

test('HTTP rejects foreign hosts, cross-site requests and oversized input before resolving', async () => {
  const {server} = createApp('127.0.0.1',8765,null,{});
  const badHost = await exchange(server,'GET','/',{ Host:'bad.test' });
  assert.match(badHost.head,/^HTTP\/1.1 403/);
  const cross = await exchange(server,'POST','/api/resolve',{ Origin:'https://evil.test' },'{}');
  assert.match(cross.head,/^HTTP\/1.1 403/);
  const huge = await exchange(server,'POST','/api/resolve',{ Origin:origin },'x'.repeat(2049));
  assert.match(huge.head,/^HTTP\/1.1 413/);
});
