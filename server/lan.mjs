import { networkInterfaces } from 'node:os';
import { isIPv4 } from 'node:net';
import { execFileSync } from 'node:child_process';
import { X509Certificate, randomBytes } from 'node:crypto';
import { readFileSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

export function isPrivate(ip) {
  return isIPv4(ip) && /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(ip);
}

export function localIP(name) {
  const interfaces = networkInterfaces();
  const ip = name === 'auto' ? interfaces.en0?.find(a => isPrivate(a.address))?.address : name;
  if (!isPrivate(ip) || !Object.values(interfaces).flat().some(a => a.address === ip && !a.internal)) {
    throw new Error('Укажи локальный IPv4 Mac / Specify the Mac private Wi-Fi IPv4 address');
  }
  return ip;
}

export function tlsFiles(ip) {
  const key = readFileSync('.local/tls/server.key');
  const cert = readFileSync('.local/tls/server.crt');
  const leaf = new X509Certificate(cert);
  if (leaf.subject === leaf.issuer || !leaf.checkIP(ip) || Date.parse(leaf.validTo) < Date.now() + 86400000) throw new Error('Renew certificate');
  return { key, cert };
}

// A short-lived root for one IP. Destroy its signing key immediately. Never change system trust.
export function prepare(ip) {
  if (!isPrivate(ip)) throw new Error('Expected private IPv4');
  const cwd = '.local/tls';
  mkdirSync(cwd, { recursive: true, mode: 0o700 });
  const openssl = (...args) => execFileSync('openssl', args, { cwd, stdio: ['ignore', 'pipe', 'pipe'] });
  try {
    tlsFiles(ip);
    openssl('verify', '-CAfile', 'Cloudload.crt', 'server.crt');
    return;
  } catch { /* first launch, renewal or a different Wi-Fi address */ }
  const serial = () => '0x' + randomBytes(16).toString('hex');
  const config = `[req]
prompt=no
distinguished_name=dn
[dn]
CN=Cloudload WiFi ${ip}
[root]
basicConstraints=critical,CA:TRUE,pathlen:0
keyUsage=critical,keyCertSign,cRLSign
subjectKeyIdentifier=hash
[leaf]
basicConstraints=critical,CA:FALSE
keyUsage=critical,digitalSignature,keyEncipherment
extendedKeyUsage=serverAuth
subjectAltName=IP:${ip}
authorityKeyIdentifier=keyid
`;
  writeFileSync(cwd + '/openssl.cnf', config);
  try {
    openssl('req','-x509','-newkey','rsa:2048','-nodes','-sha256','-days','31','-set_serial',serial(),
      '-config','openssl.cnf','-extensions','root','-keyout','ca.key','-out','Cloudload.crt');
    writeFileSync(cwd + '/server.cnf', config.replace('CN=Cloudload WiFi ' + ip, 'CN=' + ip));
    openssl('req','-new','-newkey','rsa:2048','-nodes','-sha256','-config','server.cnf',
      '-keyout','server.key','-out','server.csr');
    openssl('x509','-req','-in','server.csr','-CA','Cloudload.crt','-CAkey','ca.key','-set_serial',serial(),
      '-days','30','-sha256','-extfile','openssl.cnf','-extensions','leaf','-out','server.crt');
    openssl('verify','-CAfile','Cloudload.crt','server.crt');
    tlsFiles(ip);
  } finally {
    rmSync(cwd + '/ca.key', { force: true });
    rmSync(cwd + '/server.csr', { force: true });
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.umask(0o077);
  const ip = localIP(process.argv[2]);
  prepare(ip);
  const ca = new X509Certificate(readFileSync('.local/tls/Cloudload.crt'));
  writeFileSync('Cloudload-WiFi.crt', ca.raw, { mode: 0o600 });
  console.log('AirDrop: Cloudload-WiFi.crt · SHA-256', ca.fingerprint256);
}
