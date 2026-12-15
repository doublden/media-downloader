import { createHash, randomUUID } from 'node:crypto';
import { mkdir, readFile, readdir, rename, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { createServer } from 'node:http';
import { fork } from 'node:child_process';
import { once } from 'node:events';
import { pathToFileURL } from 'node:url';
import { setTimeout as delay } from 'node:timers/promises';

const upstream = 'https://raw.githubusercontent.com/doublden/media-downloader/';
const channel = 'refs/heads/deploy/preview/preview-release.json';
const sha = /^[a-f0-9]{40}$/;
const digest = /^[a-f0-9]{64}$/;
export const paths = Object.freeze([
  'package.json', 'docs/index.html', 'docs/style.css', 'docs/manifest.webmanifest',
  ...['app','cobalt','storage','strings','media','sw','export','batch','links','sources','extra-media'].map(x=>'docs/'+x+'.js'),
  ...['192','512','apple'].map(x=>'docs/icons/'+x+'.png'),
  ...['main','lan','http','gateway','cobalt'].map(x=>'server/'+x+'.mjs')
]);

function manifestOK(m) {
  return m?.schema === 1 && typeof m.commit === 'string' && sha.test(m.commit) &&
    m.files && Object.keys(m.files).length === paths.length &&
    paths.every(p => typeof m.files[p] === 'string' && digest.test(m.files[p]));
}

async function bounded(url, request, limit) {
  const r = await request(url, {redirect:'error',cache:'no-store',signal:AbortSignal.timeout(12_000)});
  if (!r.ok || !r.body) throw Error('github');
  if (Number(r.headers.get('content-length')) > limit) {
    await r.body.cancel();
    throw Error('size');
  }
  const chunks=[];
  let n=0;
  const reader=r.body.getReader();
  try {
    for (;;) {
      const {done,value}=await reader.read();
      if (done) break;
      n+=value.byteLength;
      if (n>limit) { await reader.cancel(); throw Error('size'); }
      chunks.push(value);
    }
  } finally { reader.releaseLock(); }
  return Buffer.concat(chunks);
}

export async function readChannel(request=fetch) {
  let m;
  try { m=JSON.parse(await bounded(upstream+channel,request,16_384)); } catch { throw Error('channel'); }
  if (!manifestOK(m)) throw Error('manifest');
  return m;
}

async function validateFiles(path,m) {
  if (!manifestOK(m)) throw Error('manifest');
  for (const p of paths) {
    const data=await readFile(join(path,p));
    if (data.length>500_000 || createHash('sha256').update(data).digest('hex')!==m.files[p]) throw Error('digest');
  }
}

export async function stage(root,m,request=fetch) {
  if (!manifestOK(m)) throw Error('manifest');
  const release=join(root,m.commit);
  const scratch=join(root,'.incoming-'+randomUUID());
  if (await validateFiles(release,m).then(()=>true,()=>false)) return release;
  try {
    await mkdir(scratch,{mode:0o700});
    for (const p of paths) {
      const bytes=await bounded(upstream+m.commit+'/'+p,request,500_000);
      if (createHash('sha256').update(bytes).digest('hex')!==m.files[p]) throw Error('digest');
      await mkdir(join(scratch,p,'..'),{recursive:true});
      await writeFile(join(scratch,p),bytes,{flag:'wx',mode:0o600});
    }
    const pkg=JSON.parse(await readFile(join(scratch,'package.json'),'utf8'));
    if (pkg.name!=='cloudload' || pkg.type!=='module') throw Error('release');
    // A release directory is immutable once in use. A conflicting path needs inspection.
    await rename(scratch,release);
    return release;
  } finally { await rm(scratch,{force:true,recursive:true}); }
}

export async function switchRelease(current,next,{stop,start,activate}) {
  await stop();
  try {
    await start(next);
    await activate(next);
    return {active:next,state:'ready'};
  } catch {
    await stop();
    if (!current) return {active:null,state:'failed'};
    try {
      await start(current);
      return {active:current,state:'rolled-back'};
    } catch {
      await stop();
      return {active:null,state:'failed'};
    }
  }
}

async function runner() {
  const base='/preview/data', releases=join(base,'releases'), statePath=join(base,'active.json');
  const origin='http://127.0.0.1:18765';
  let status={state:'starting',commit:null};
  let worker, active=null, previous=null, attempted=null, closing=false;
  await mkdir(releases,{recursive:true,mode:0o700});
  const statusServer=createServer((req,res)=>{
    if (req.url!=='/status' || (req.method!=='GET' && req.method!=='HEAD')) return res.writeHead(404).end();
    res.writeHead(200,{'content-type':'application/json','cache-control':'no-store'}).end(JSON.stringify(status));
  });
  await new Promise((resolve,reject)=>statusServer.once('error',reject).listen(18766,'127.0.0.1',resolve));
  const report=(state,m,failed)=>{status={state,commit:m?.commit??null,failed:failed??null,checkedAt:new Date().toISOString()};console.log('Preview '+state+' '+(m?.commit??'-'));};
  async function stop() {
    const p=worker; worker=null;
    if (p && p.exitCode===null && p.signalCode===null) {
      const done=once(p,'exit');
      p.kill('SIGKILL');
      await done;
    }
  }
  async function start(m) {
    const dir=join(releases,m.commit);
    await validateFiles(dir,m);
    worker=fork('/preview/start.mjs',[dir],{stdio:['ignore','ignore','ignore','ipc'],
      execArgv:['--max-old-space-size=72','--permission','--allow-fs-read=/preview/start.mjs','--allow-fs-read='+dir],
      env:{PATH:'/usr/local/bin:/usr/bin:/bin',NODE_ENV:'production',COBALT_API_URL:'http://127.0.0.1:9000/'}});
    worker.on('error',()=>{});
    for(let i=0;i<16;i++) {
      if(worker.exitCode!==null || worker.signalCode!==null) break;
      try {
        const opts={redirect:'error',signal:AbortSignal.timeout(800)};
        const home=await fetch(origin+'/',opts);
        const module=await fetch(origin+'/app.js',opts);
        const api=await fetch(origin+'/api/file/'+'0'.repeat(36),{...opts,headers:{'X-Cloudload':'1'}});
        if(home.ok && (await home.text()).includes('Cloudload') && module.ok && api.status===410) {
          await module.body?.cancel(); await api.body?.cancel();
          return;
        }
      } catch {}
      await delay(250);
    }
    throw Error('healthy startup check failed');
  }
  async function activate(m) {
    const temp=join(base,'.active-'+randomUUID());
    await writeFile(temp,JSON.stringify({active:m,previous:active}),{mode:0o600});
    await rename(temp,statePath);
  }
  try {
    const saved=JSON.parse(await readFile(statePath,'utf8'));
    if(manifestOK(saved.active)) {
      try { await start(saved.active); active=saved.active; } catch { await stop(); }
    }
    if(manifestOK(saved.previous)) {
      if(active) previous=saved.previous;
      else { await start(saved.previous); active=saved.previous; }
    }
  } catch { if(!active) await stop(); }
  report(active?'ready':'waiting',active);
  for(const signal of ['SIGINT','SIGTERM'])process.on(signal,async()=>{closing=true;statusServer.close();await stop();process.exit(0);});
  while(!closing) {
    if(active && (!worker || worker.exitCode!==null || worker.signalCode!==null)) {
      const recovery = active;
      const result=await switchRelease(previous,recovery,{stop,start,activate});
      active=result.active;
      report(result.state,active,result.state==='ready'?null:recovery.commit);
    }
    try {
      const m=await readChannel();
      if(m.commit!==active?.commit && m.commit!==attempted) {
        await stage(releases,m);
        attempted=m.commit;
        const old=active;
        const result=await switchRelease(active,m,{stop,start,activate});
        active=result.active;
        if(result.state==='ready') previous=old;
        report(result.state,active,result.state==='ready'?null:m.commit);
        for(const entry of await readdir(releases)) {
          if(sha.test(entry) && entry!==active?.commit && entry!==previous?.commit &&
            !(result.state!=='ready' && entry===old?.commit)) {
            await rm(join(releases,entry),{recursive:true,force:true});
          }
        }
      }
    } catch(e) {
      report(active?'update-error':'waiting',active);
    }
    await delay(60_000);
  }
}

if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  runner().catch(()=>{ console.error('Preview service failed'); process.exit(1); });
}
