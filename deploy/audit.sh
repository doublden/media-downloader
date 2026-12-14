#!/bin/bash
# Run on the Docker host only after approval. Compares two in-memory snapshots.
set -eu
exec python3 -IB - "$@" <<'PY'
import hashlib
import json
import os
import re
import subprocess
import sys
import time

if len(sys.argv) != 2 or not re.fullmatch('[0-9]{1,4}',sys.argv[1]) or not 10 <= int(sys.argv[1]) <= 1800:
    print('Usage: bash deploy/audit.sh <seconds: 10..1800>', file=sys.stderr)
    sys.exit(2)
window = int(sys.argv[1])
services = ('web', 'cobalt')
# Only the local daemon, even on hosts with a remote Docker context configured.
env = {k: v for k,v in os.environ.items() if not k.startswith('DOCKER_')}
def docker(*args, logs=False):
    return subprocess.run(
        ['docker', '--host', 'unix:///var/run/docker.sock', 'container', *args],
        env=env, stdin=subprocess.DEVNULL, stdout=subprocess.PIPE,
        stderr=subprocess.STDOUT if logs else subprocess.DEVNULL, timeout=30, check=True
    ).stdout

# No filenames, file contents, environment values or paths leave the container.
scanner = r"""
const fs = require('node:fs'), os = require('node:os'), path = require('node:path');
const crypto = require('node:crypto');
const hash = crypto.createHash('sha256');
let files = 0, bytes = 0, entries = 0;
const visited = new Set();
function scan(dir) {
  if (visited.has(dir)) return;
  visited.add(dir);
  let stat;
  try { stat = fs.lstatSync(dir); }
  catch(e) { if (e.code === 'ENOENT') return; throw e; }
  if (!stat.isDirectory()) return;
  for (const name of fs.readdirSync(dir).sort()) {
    if (++entries > 20000) throw new Error('scan limit');
    const file = path.join(dir, name), s = fs.lstatSync(file);
    if (s.isDirectory()) scan(file);
    if (s.isFile()) {
      files++;
      bytes += s.size;
      hash.update(JSON.stringify([file,s.size,s.mtimeMs,s.ino]));
    }
  }
}
for (const root of ['/tmp','/var/tmp','/dev/shm','/var/cache',os.tmpdir(),
                    path.join(os.homedir(),'.cache'),process.env.XDG_CACHE_HOME]) {
  if (root && path.isAbsolute(root) && path.normalize(root) !== '/') scan(path.normalize(root));
}
process.stdout.write(JSON.stringify([files,bytes,hash.digest('hex')]));
"""
fmt = ('{{.Id}}|{{.State.StartedAt}}|{{.HostConfig.ReadonlyRootfs}}|'
       '{{range .Mounts}}{{if .RW}}W{{end}}{{end}}|{{.SizeRw}}|'
       '{{.HostConfig.LogConfig.Type}}|{{index .HostConfig.LogConfig.Config "max-size"}}|'
       '{{index .HostConfig.LogConfig.Config "max-file"}}')

def snapshot(service, phase):
    ids = docker('ls', '-q', '--filter', 'label=com.docker.compose.project=cloudload',
                 '--filter', 'label=com.docker.compose.service=' + service).split()
    if len(ids) != 1:
        raise ValueError()
    cid, started, ro, rw, size, driver, limit, count = docker(
        'inspect', '--size', '--format', fmt, ids[0].decode()).decode().strip().split('|')
    if not re.fullmatch('[a-f0-9]{64}',cid):
        raise ValueError()
    changes = docker('diff', cid).splitlines()
    files, total, signature = json.loads(docker(
        'exec', '-e', 'NODE_DISABLE_COMPILE_CACHE=1', '-e', 'NODE_OPTIONS=',
        cid, 'node', '--max-old-space-size=24', '-e', scanner))
    size = int(size)
    if not all(type(i) is int and i >= 0 for i in (files,total,size)):
        raise ValueError()
    if not re.fullmatch('[0-9a-f]{64}',signature):
        raise ValueError()
    policy = ro == 'true' and not rw and (driver,limit,count) == ('local','4m','2')
    print(f'{phase} {service} compose_policy={int(policy)} layer_bytes={size} '
          f'diff_entries={len(changes)} temp_cache_files={files} temp_cache_bytes={total}',flush=True)
    return (cid,started,policy,size,hashlib.sha256(b'\n'.join(sorted(changes))).digest(),signature)

markers = re.compile(rb'https?://|(?:instagram|cdninstagram|fbcdn)\.|/api/file/|/tunnel\?|'
                     rb'username|cookie|authorization|token|\b(?:reels|post|stories)-|'
                     rb'\.(?:jpe?g|mp4|mov|png|webp|gif)\b|data:(?:image|video)|[A-Za-z0-9+/]{128}', re.I)
try:
    before = {s: snapshot(s, 'BEFORE') for s in services}
    since = str(int(time.time()))
    print(f'WINDOW {window}s - run the approved transfers now', flush=True)
    time.sleep(window)
    after = {s: snapshot(s, 'AFTER') for s in services}
    review = False
    for service, old in before.items():
        new = after[service]
        if old[:2] != new[:2]:
            raise ValueError()
        lines = docker('logs','--since',since,new[0],logs=True).splitlines()
        hits = sum(bool(markers.search(line)) for line in lines)
        changed = old[3:] != new[3:]
        print(f'RESULT {service} changed={int(changed)} log_lines={len(lines)} markers={hits}')
        review |= bool(lines or changed or not old[2] or not new[2])
    sys.exit(1 if review else 0)
except (OSError,subprocess.SubprocessError,ValueError,TypeError):
    print('INCOMPLETE: check local Docker access, container continuity and Node availability', file=sys.stderr)
    sys.exit(2)
PY
