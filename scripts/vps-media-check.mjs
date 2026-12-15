// VPS smoke test: pass approved links as argv; print no URLs, titles or tickets.
// Read every item to EOF and hash it without writing media to disk.
import { request as https } from 'node:https';
import { request as http } from 'node:http';
import { checkServerIdentity } from 'node:tls';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { isIPv4 } from 'node:net';

const [mode, ...samples] = process.argv.slice(2);
if (!['public', 'preview'].includes(mode) || !samples.length || samples.length > 8) process.exit(2);
const preview = mode === 'preview';
const host = preview ? '127.0.0.1:18765' : readFileSync('/run/cloudload/ipv4', 'utf8').trim();
if (!preview && !isIPv4(host)) process.exit(2);
const origin = (preview ? 'http://' : 'https://') + host;

function call(path, body) {
  const headers = { Host:host, Origin:origin, 'X-Cloudload':'1', Connection:'close' };
  if (body) Object.assign(headers, { 'Content-Type':'application/json', 'Content-Length':Buffer.byteLength(body) });
  return new Promise((resolve, reject) => {
    const req = (preview ? http : https)({
      host:'127.0.0.1', port:preview?18765:8443, path, headers,
      method:body?'POST':'GET', signal:AbortSignal.timeout(120_000),
      ...(preview?{}:{checkServerIdentity:(_,cert)=>checkServerIdentity(host,cert)})
    }, resolve);
    req.on('error', reject);
    req.end(body);
  });
}
async function jsonOf(stream) {
  let data = '';
  for await (const chunk of stream) {
    if (data.length + chunk.length > 16384) throw Error('oversize-response');
    data += chunk;
  }
  return JSON.parse(data);
}
function shape(header, tail) {
  if (header.toString('ascii',4,8)==='ftyp') return 'MP4';
  if (header.subarray(0,4).toString('hex')==='1a45dfa3') return 'WEBM';
  if (header[0]===255 && header[1]===216 && tail[0]===255 && tail[1]===217) return 'JPEG';
  if (header.subarray(0,8).toString('hex')==='89504e470d0a1a0a') return 'PNG';
  if (header.toString('ascii',0,4)==='RIFF' && header.toString('ascii',8,12)==='WEBP') return 'WEBP';
  return null;
}
const clean = s => typeof s==='string' && /^(?:[a-zA-Z][\w.-]{0,89}|HTTP \d{3})$/.test(s) ? s : '-';
for (const [i, url] of samples.entries()) {
  const n = i + 1;
  try {
    const response = await call('/api/resolve', JSON.stringify({url}));
    const data = await jsonOf(response);
    if (response.statusCode !== 200) {
      console.log('SAMPLE', n, response.statusCode, clean(data.error), clean(data.detail));
      process.exitCode = 1;
      continue;
    }
    const items = data.files;
    if (!Array.isArray(items) || !items.length || items.length > 20) throw Error('invalid-list');
    const digest = createHash('sha256'), formats = new Set();
    let complete = 0, total = 0;
    for (const { id } of items) {
      if (!/^[a-f0-9]{36}$/.test(id)) throw Error('invalid-ticket');
      const file = await call('/api/file/'+id);
      if (file.statusCode !== 200) {
        const fail = await jsonOf(file);
        console.log('FILE', n, complete+1, file.statusCode, clean(fail.error), clean(fail.detail));
        break;
      }
      let head = Buffer.alloc(0), tail = Buffer.alloc(0), bytes = 0;
      const item = createHash('sha256');
      for await (const chunk of file) {
        if (head.length < 32) head = Buffer.concat([head, chunk.subarray(0,32-head.length)]);
        tail = chunk.length > 1 ? chunk.subarray(-2) : Buffer.concat([tail.subarray(-1),chunk]);
        item.update(chunk);
        bytes += chunk.length;
        if (bytes > 100_000_000) throw Error('oversize-media');
      }
      const type = shape(head,tail);
      const expected = file.headers['content-length'];
      if (!type || bytes < 1000 || !file.complete || (expected && Number(expected)!==bytes)) throw Error('incomplete-media');
      digest.update(item.digest());
      total += bytes;
      complete++;
      formats.add(type);
    }
    console.log('SAMPLE', n, 'files='+complete+'/'+items.length, 'bytes='+total, 'format='+[...formats].join(','), 'set-sha256='+digest.digest('hex'));
    if (complete !== items.length) process.exitCode=1;
  } catch (e) {
    console.log('SAMPLE', n, 'failed', clean(e.code || e.message));
    process.exitCode=1;
  }
}
