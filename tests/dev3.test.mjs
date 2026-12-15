import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { numericId, mediaName, instagramLink, MediaError, MAX_BYTES } from '../docs/media.js';
import { instagramClient } from '../docs/cobalt.js';
import { gateway } from '../server/gateway.mjs';
import { createCobalt } from '../server/cobalt.mjs';
import { receive, meter } from '../docs/batch.js';
import { bundle, sharePayload, touchApple } from '../docs/export.js';
import { strings } from '../docs/strings.js';

const origin = 'https://example.test';
const signal = () => new AbortController().signal;
const photo = await readFile(new URL('../docs/icons/192.png',import.meta.url));
const video = await readFile(new URL('./fixtures/blue.mp4', import.meta.url));
function simulate(list, meta={}, single=false) {
  const calls = [];
  const items = list.map((type,i) => ({type,url:'http://127.0.0.1:9000/tunnel?id=' + i}));
  const cobalt = createCobalt({request:async (url,opts) => {
    if (opts.method === 'POST') return Response.json(single ?
      {status:'tunnel',url:items[0].url,...meta} : {status:'picker',picker:items,...meta});
    const i = Number(url.searchParams.get('id'));
    calls.push(i);
    const bytes = list[i] === 'video' ? video : photo;
    return new Response(bytes,{headers:{'Content-Length':bytes.length}});
  }});
  const handle = gateway({origin,cobalt});
  const resolve = instagramClient({origin,request:async (url,init)=>{
    init.headers.set('Origin',origin);
    return handle(new Request(url,init));
  }});
  return { resolve,calls };
}

test('safe names reserve future source types and preserve large decimal identifiers',()=>{
  for(const kind of ['shorts','reels','stories','video','post']) {
    assert.equal(mediaName({kind,author:'user.test_2',id:'9876543210123456789',ext:'mp4'}),
      kind+'-user.test_2-cloudload-9876543210123456789.mp4');
  }
  for (const author of ['../root','x\\x','💡','user/name','x..xx','bad user','@wrong',{},undefined]) {
    assert.match(mediaName({kind:'post',author,id:'abc123',ext:'jpg'}),/^post-unknown-cloudload-\d+\.jpg$/);
  }
  assert.throws(()=>mediaName({kind:'bad/path',ext:'mp4'}));
  assert.throws(()=>mediaName({kind:'video',ext:'html'}));
  assert.equal(new Set(Array.from({length:500},()=>numericId())).size,500);
});

test('mixed carousel keeps order, author from server metadata, real MIME, ID and original slide',async()=>{
  const {resolve,calls}=simulate(['photo','video','photo'],{metadata:{
    author:{username:'u.test'}, mediaId:'9876543210987654321'
  }});
  const link='https://www.instagram.com/not_the_author/p/aBcd/';
  const readers = await resolve(instagramLink(link),signal());
  const result = await receive(readers,{signal:signal(),save:async()=>{}});
  assert.deepEqual(result.files.map(f=>f.name),[
    'post-u.test-cloudload-9876543210987654321-01.png',
    'post-u.test-cloudload-9876543210987654321-02.mp4',
    'post-u.test-cloudload-9876543210987654321-03.png'
  ]);
  const [slide] = await resolve(instagramLink(link+'?img_index=2'),signal());
  assert.equal((await slide()).name,result.files[1].name);
  assert.deepEqual(calls,[0,1,2,1]);
  const host = {canShare:({files})=>files.length===3,share(){}};
  const {files} = sharePayload(result.files,host);
  assert.deepEqual(files.map(f=>f.type),['image/png','video/mp4','image/png']);
  assert.deepEqual(files.map(f=>f.name),result.files.map(f=>f.name));
  assert.deepEqual(Buffer.from(await files[1].arrayBuffer()),video);
  assert.equal(sharePayload(result.files,{...host,canShare:()=>false}),null);
  assert.equal(sharePayload(result.files,{...host,canShare:()=>{throw Error()}}),null);
});

test('no nick inference, stable decimal group ID, 15 photos including slide 10',async()=>{
  const {resolve}=simulate(Array(15).fill('photo'),{filename:'instagram_fake.jpg'});
  const readers=await resolve(instagramLink('https://www.instagram.com/FakeName/p/ABC/'),signal());
  const out=await receive(readers,{signal:signal(),save:async()=>{}});
  assert.equal(out.saved,15);
  const base=out.files[0].name.match(/^(post-unknown-cloudload-\d+)-01.png$/)[1];
  assert.deepEqual(out.files.map(f=>f.name),Array.from({length:15},(_,i)=>base+'-'+String(i+1).padStart(2,'0')+'.png'));
});

test('single photo, Reel and regular video post use verified bytes and correct type',async()=>{
  for(const [route,type,expect] of [['reel','video','reels'],['p','video','post'],['p','photo','post']]) {
    const {resolve}=simulate([type],{},true);
    const [load]=await resolve(instagramLink('https://instagram.com/'+route+'/123456/'),signal());
    const result=await load();
    assert.equal(result.name,expect+'-unknown-cloudload-123456.'+(type==='video'?'mp4':'png'));
  }
});

const item = i => ({ name:'post-unknown-cloudload-9876-0'+i+'.png',blob:new Blob([photo],{type:'image/png'}) });
test('partial failure preserves successes, exact count, progress and cancellation',async()=>{
  const actions = [],updates=[];
  const out=await receive([()=>item(1),()=>{throw new MediaError('decode')},progress=>{
    progress(25,100);return item(3);
  }],{signal:signal(),save:async f=>actions.push(f.name),update:v=>updates.push(v)});
  assert.equal(out.saved,2);
  assert.equal(out.count,3);
  assert.equal(out.failure.error.code,'decode');
  assert.deepEqual(actions,[item(1).name,item(3).name]);
  assert.equal(meter(updates.at(-1)),75);
  assert.equal(meter(updates[0]),null);
  const ctrl=new AbortController();
  const stopped=await receive([()=>item(1),()=>{ctrl.abort();return item(2)},()=>assert.fail()],
    {signal:ctrl.signal,save:async()=>{}});
  assert.equal(stopped.cancelled,true);
  assert.equal(stopped.saved,1);
  assert.equal(stopped.files.length,1);
});

test('quota failure exposes current temporary file, collision retries keep one group ID',async()=>{
  let attempts=0;
  const result=await receive([()=>item(1),()=>item(2),()=>item(3)],{signal:signal(),save:async f=>{
    attempts++;
    if(attempts===1) throw new DOMException('duplicate','ConstraintError');
    if(attempts===3) throw new DOMException('full','QuotaExceededError');
  }});
  assert.equal(attempts,3);assert.equal(result.saved,1);
  assert.equal(result.files.length,2);
  assert.equal(result.files[1].temporary,true);
  assert.notEqual(result.files[0].name,item(1).name);
  assert.equal(result.files[0].name.replace('-01.', '-02.'),result.files[1].name);
});

test('large batches let go of saved blobs, desktop zip fallback reads originals from history',async()=>{
  const result=await receive([1,2].map(i=>()=>({...item(i),blob:{size:MAX_BYTES,type:'image/png'}})),
    {signal:signal(),save:async()=>{}});
  assert.ok(result.files.every(f=>f.blob===null));
  assert.equal(sharePayload(result.files,{share(){},canShare(){return true}}),null);
  let count=0;
  const zip=await bundle(result.files,async()=>item(++count));
  assert.equal(zip.name,'post-unknown-cloudload-9876.zip');
  assert.equal(count,2);
  const bytes=Buffer.from(await zip.blob.arrayBuffer());
  let pos=0;
  for(let i=1;i<=2;i++){
    assert.equal(bytes.readUInt32LE(pos),0x04034b50);
    const length=bytes.readUInt16LE(pos+26), size=bytes.readUInt32LE(pos+18);
    assert.equal(bytes.subarray(pos+30,pos+30+length).toString(),item(i).name);
    const body=bytes.subarray(pos+30+length,pos+30+length+size);
    assert.deepEqual(body,photo);
    pos+=30+length+size;
  }
  assert.equal(bytes.readUInt32LE(pos),0x02014b50);
  assert.equal(bytes.readUInt32LE(bytes.length-22),0x06054b50);
  assert.equal(bytes.readUInt16LE(bytes.length-12),2);
  assert.equal(touchApple({platform:'MacIntel',maxTouchPoints:5,userAgent:'Mac'}),true);
  assert.equal(touchApple({platform:'MacIntel',maxTouchPoints:0,userAgent:'Mac'}),false);
  await assert.rejects(bundle([{name:'../../a.png'}]));
});

test('no engine name in either locale or settings, download labels, unchanged database v1',async()=>{
  const asset = name=>readFile(new URL('../docs/'+name,import.meta.url),'utf8');
  const html=await asset('index.html');
  assert.doesNotMatch(html+await asset('manifest.webmanifest')+JSON.stringify(strings),/cobalt|кобальт/i);
  assert.doesNotMatch(await asset('app.js'),/error\.status|statusCode/);
  for(const match of html.matchAll(/data-i="(\w+)"/g))for(const t of Object.values(strings))assert.ok(t[match[1]]);
  assert.deepEqual([strings.ru.downloads,strings.en.downloads],['История загрузок','Download history']);
  assert.deepEqual([strings.ru.save,strings.ru.saveMany,strings.en.save,strings.en.saveMany],
    ['Скачать файл','Скачать файлы','Download file','Download files']);
  const storage=await asset('storage.js');
  assert.match(storage,/indexedDB.open\('cloudload-downloads', 1\)/);
  assert.doesNotMatch(storage,/deleteDatabase|\.clear\(/);
});
