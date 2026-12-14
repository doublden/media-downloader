// The caller must be able to invoke share() synchronously in the tap handler.
export function sharePayload(entries, host = navigator) {
  if (typeof host.share !== 'function' || !entries.length || entries.some(item => !item.blob)) return null;
  try {
    const files = entries.map(({ name, blob }) => new File([blob], name, { type: blob.type }));
    // Older WebKit may implement share without canShare. Request a file
    // share on the tap and surface failures rather than navigating to a blob.
    return !host.canShare || host.canShare({ files }) ? { files } : null;
  } catch { return null; }
}

export function touchApple(host = navigator) {
  return /iPhone|iPad|iPod/i.test(host.userAgent + ' ' + host.platform) ||
    (/Macintosh|MacIntel/.test(host.userAgent + ' ' + host.platform) && host.maxTouchPoints > 1) ||
    (host.standalone === true && host.maxTouchPoints > 0);
}

// No navigation or preview tabs. Keep the URL alive until the browser picks it up.
export function downloadCopy({ name, blob }, parent = document.body) {
  const anchor = document.createElement('a');
  const href = URL.createObjectURL(blob);
  anchor.href = href;
  anchor.download = name;
  anchor.hidden = true;
  parent.append(anchor);
  try { anchor.click(); }
  finally {
    anchor.remove();
    setTimeout(() => URL.revokeObjectURL(href), 30000);
  }
}

// One ordinary download on desktop, even if the browser blocks repeated downloads.
// ZIP STORE preserves already-compressed originals. CRC reads at most one block
// at a time. 20 files × 100 MB fits within classic ZIP limits.
const table = Uint32Array.from({ length: 256 }, (_, i) => {
  for (let b = 0; b < 8; b++) i = (i >>> 1) ^ ((i & 1) ? 0xedb88320 : 0);
  return i;
});

async function crc32(blob) {
  let crc = 0xffffffff;
  for (let offset = 0; offset < blob.size; offset += 262144) {
    const data = new Uint8Array(await blob.slice(offset, offset + 262144).arrayBuffer());
    for (const byte of data) crc = (crc >>> 8) ^ table[(crc ^ byte) & 255];
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function record(fields) {
  const out = new DataView(new ArrayBuffer(fields.reduce((n, item) => n + item[0], 0)));
  let pos = 0;
  for (const [width, value] of fields) {
    if (width === 2) out.setUint16(pos, value, true);
    else out.setUint32(pos, value, true);
    pos += width;
  }
  return out.buffer;
}

export async function bundle(entries, load) {
  if (!entries.length || entries.length > 20) throw new Error('Invalid selection');
  const parts = [], directory = [];
  let offset = 0, size = 0;
  const date = new Date();
  const time = (date.getHours() << 11) | (date.getMinutes() << 5) | (date.getSeconds() >> 1);
  const day = ((date.getFullYear() - 1980) << 9) | ((date.getMonth()+1) << 5) | date.getDate();
  for (const item of entries) {
    if (!/^[A-Za-z0-9_-][A-Za-z0-9_.-]{0,120}$/.test(item.name)) throw new Error('Invalid entry');
    const { name, blob } = item.blob ? item : await load(item.name);
    if (name !== item.name || blob.size > 100000000) throw new Error('Unexpected entry');
    const path = new TextEncoder().encode(name);
    const common = [[2,20],[2,2048],[2,0],[2,time],[2,day],[4,await crc32(blob)],
      [4,blob.size],[4,blob.size],[2,path.length],[2,0]];
    const header = record([[4,0x04034b50],...common]);
    const index = record([[4,0x02014b50],[2,20],...common,[2,0],[2,0],[2,0],[4,0],[4,offset]]);
    parts.push(header, path, blob);
    directory.push(index, path);
    offset += header.byteLength + path.length + blob.size;
    size += index.byteLength + path.length;
  }
  const end = record([[4,0x06054b50],[2,0],[2,0],[2,entries.length],[2,entries.length],[4,size],[4,offset],[2,0]]);
  const base = entries[0].name.replace(/(?:-\d{2})?\.[a-z0-9]+$/i, '');
  return { name: base + '.zip', blob: new Blob([...parts,...directory,end], { type:'application/zip' }) };
}
