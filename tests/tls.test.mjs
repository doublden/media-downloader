import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, existsSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createServer, connect } from 'node:tls';
import { Duplex } from 'node:stream';
import { once } from 'node:events';
import { X509Certificate } from 'node:crypto';
import { prepare, tlsFiles } from '../server/lan.mjs';

// Pair two in-memory streams. Certificate and IP verification stay enabled throughout.
class Wire extends Duplex {
  _read() {}
  _write(data, encoding, done) {
    const copy = Buffer.from(data);
    setImmediate(() => { this.peer.push(copy); done(); });
  }
}

test('LAN certificate authenticates the correct IP in a TLS handshake and keeps no signing key',
  { timeout: 12000 }, async t => {
    const folder = mkdtempSync(join(tmpdir(), 'cloudload-tls-'));
    const home = process.cwd();
    t.after(() => {
      process.chdir(home);
      rmSync(folder, { recursive: true, force: true });
    });
    process.chdir(folder);
    const host = '192.168.5.7';
    prepare(host);
    const files = tlsFiles(host);
    assert.ok(!existsSync('.local/tls/ca.key'));
    assert.throws(() => tlsFiles('192.168.5.8'));
    const ca = new X509Certificate(readFileSync('.local/tls/Cloudload.crt'));
    const cert = new X509Certificate(files.cert);
    assert.notEqual(cert.subject, cert.issuer);
    assert.ok(cert.verify(ca.publicKey));
    prepare(host);
    assert.deepEqual(tlsFiles(host).cert,files.cert);
    const left = new Wire(), right = new Wire();
    left.peer = right;
    right.peer = left;
    const server = createServer(files, socket => socket.write('Cloudload'));
    server.emit('connection', left);
    const client = connect({ socket:right, host, ca:ca.toString(), rejectUnauthorized:true });
    t.after(() => { client.destroy(); left.destroy(); right.destroy(); });
    const [chunk] = await once(client, 'data');
    assert.equal(client.authorized,true);
    assert.equal(chunk.toString(),'Cloudload');
  });
