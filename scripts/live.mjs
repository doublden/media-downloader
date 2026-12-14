// Real smoke test only. Does not start a fake upstream or substitute test media.
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import { download, MAX_BYTES } from '../docs/media.js';
import { publicationLink } from '../docs/links.js';
import { sourceClient } from '../docs/cobalt.js';
import { endpoint, inspect } from '../server/cobalt.mjs';

const origin = process.env.CLOUDLOAD_PREVIEW === '1' ? 'http://127.0.0.1:8767' : 'http://127.0.0.1:8765';
const args = process.argv.slice(2);
const samples = args.length ? args : (await readFile('.local/samples.txt', 'utf8').catch(() => '')).trim().split(/\s+/).filter(Boolean);
if (!samples.length) {
  console.error('Usage: ./check.command "https://www.instagram.com/reel/…/"');
  process.exit(2);
}
const run = '.local/checks/' + new Date().toISOString().replaceAll(':', '-');
await mkdir(run, { recursive: true, mode: 0o700 });
const report = { tests: [] };
const version = await inspect(endpoint()).catch(e => {
  report.apiError = e.cause?.code || e.name;
  return null;
});
if (version) report.cobalt = version;
else console.error('Cobalt GET / ·', report.apiError);
const resolve = sourceClient({
  origin, request: (url, init) => {
    init.headers.set('Origin', origin);
    return fetch(url, init);
  }
});

function decode(path, mime) {
  const bundled = '.local/cobalt/api/node_modules/ffmpeg-static/ffmpeg';
  const ffmpeg = existsSync(bundled) ? bundled : 'ffmpeg';
  const maps = mime.startsWith('audio/') ? ['-map','0:a:0'] : ['-map','0:v:0','-map','0:a:0?'];
  const output = spawnSync(ffmpeg, ['-nostdin','-v','error','-xerror','-i',path,...maps,'-f','null','-'],
    { timeout: 120000, stdio: 'ignore' });
  if (output.error?.code === 'ENOENT') {
    if (mime.startsWith('image/') && process.platform === 'darwin') {
      const image = spawnSync('sips', ['-g','pixelWidth','-g','pixelHeight',path], { encoding:'utf8' });
      return image.status === 0 && /pixelWidth: [1-9]/.test(image.stdout) && /pixelHeight: [1-9]/.test(image.stdout);
    }
    return null;
  }
  return output.status === 0;
}

for (const [i, raw] of samples.entries()) {
  const row = { sample: i + 1, files: [] };
  report.tests.push(row);
  try {
    const publication = publicationLink(raw);
    const signal = AbortSignal.timeout(180000);
    // Only allow the explicit, first-party media host for a direct URL test.
    const direct = !publication && new URL(raw).origin === 'https://svs.gsfc.nasa.gov';
    if (!publication && !direct) throw new Error('invalid');
    row.kind = publication?.kind || 'direct';
    row.service = publication?.service || 'nasa';
    const files = direct ? [onProgress => download(raw, {signal, onProgress, request: (url, init) =>
      fetch(url, { ...init, redirect:'error' })})] : await resolve(publication, signal);
    for (const read of files) {
      let progress = 0, size = null;
      const { name, blob } = await read((received, total) => { progress = received; size = total; });
      const bytes = Buffer.from(await blob.arrayBuffer());
      const path = run + '/' + (i + 1) + '-' + name;
      await writeFile(path, bytes, { flag: 'wx', mode: 0o600 });
      const saved = await readFile(path);
      if (saved.length > MAX_BYTES || !saved.equals(bytes) || saved.length !== progress) throw new Error('readback');
      const file = { mime: blob.type, bytes: progress, total: size,
        sha256: createHash('sha256').update(saved).digest('hex'), decoded: decode(path, blob.type) };
      row.files.push(file);
      if (file.decoded === false) throw new Error('decode');
    }
    row.result = row.files.every(f => f.decoded) ? 'decoded' : 'saved, playback unverified';
  } catch (e) {
    row.result = e.code || e.name;
    if (e.status && /^(?:error\.api\.[\w.]{1,80}|(?:HTTP )?\d{3})$/.test(e.status)) row.detail = e.status;
    if (row.result !== 'story') process.exitCode = 1;
  }
  console.log(row.sample, row.kind, row.result, row.detail || '', row.files.map(f => f.bytes));
}
if (!report.tests.some(t => t.files.length) || !version) process.exitCode = 1;
await writeFile(run + '/report.json', JSON.stringify(report, null, 2) + '\n', { mode: 0o600 });
console.log(run);
