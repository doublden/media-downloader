// Contract tests for the actual app handlers. No browser, OS share sheet or
// physical phone is exercised here. A minimal DOM and two v1 stores model I/O.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { strings } from '../docs/strings.js';

const source = await readFile(new URL('../docs/index.html',import.meta.url),'utf8');
const png = await readFile(new URL('../docs/icons/192.png',import.meta.url));
const mp4 = await readFile(new URL('./fixtures/blue.mp4',import.meta.url));
const root = 'https://example.test';
let seq=0;
function historyDB() {
  const files = new Map(), metadata = new Map();
  const name='Cloudload-123456789.png';
  files.set(name,new Blob([png],{type:'image/png'}));
  metadata.set(name,{name,size:png.length,type:'image/png',date:1700000000000});
  const db = {
    close(){},
    transaction(scope, mode) {
      const draft = { files:new Map(files),metadata:new Map(metadata) };
      const tx = {
        objectStore(key) {
          const map = draft[key];
          return {
            getAll:()=>({result:[...map.values()]}),
            getKey:({lower,upper})=>({result:[...map.keys()].find(k=>k>=lower && k<=upper)}),
            get:id=>({result:map.get(id)}),
            delete:id=>map.delete(id),
            add(value,id=value.name) {
              if (map.has(id)) tx.error = new DOMException('duplicate','ConstraintError');
              else map.set(id,value);
            }
          };
        }
      };
      queueMicrotask(()=>{
        if(tx.error) return tx.onabort();
        if(mode==='readwrite') {
          for(const [key,map] of Object.entries({files,metadata})) {
            map.clear();
            for (const [id,file] of draft[key]) map.set(id,file);
          }
        }
        tx.oncomplete();
      });
      return tx;
    }
  };
  return {name,files,metadata,open(id,version) {
    assert.equal(id,'cloudload-downloads');assert.equal(version,1);
    const request = {result:db};
    queueMicrotask(()=>request.onsuccess());
    return request;
  }};
}

async function app(t, {ios=true, active=true, db=historyDB(), rejectShare, allow=true, count=1}={}) {
  const calls=[], sheets=[], downloads=[], events={}, elements={};
  function node(tag='div') {
    const classes=new Set();
    const out={ dataset:{}, children:[], attributes:{}, open:false, options:[], hidden:false,
      classList:{add:k=>classes.add(k),remove:k=>classes.delete(k),contains:k=>classes.has(k),
        toggle:(k,on)=>on ? classes.add(k) : classes.delete(k)},
      setAttribute:(k,v)=>{out.attributes[k]=v},removeAttribute:k=>{delete out.attributes[k]},
      append:(...items)=>out.children.push(...items),replaceChildren:(...items)=>{out.children=items},
      querySelector:()=>out.closeButton??=node('button'),
      showModal(){out.open=true},close(){out.open=false;out.onclose?.()},
      focus(){out.focused=true},blur(){out.focused=false}, load(){},remove(){},
      click(){if (tag==='a') downloads.push({name:out.download,url:out.href,target:out.target})},
      naturalWidth:192,naturalHeight:192,videoWidth:144,videoHeight:256,duration:1
    };
    Object.defineProperty(out,'src',{set(){queueMicrotask(()=>tag==='video'?out.onloadedmetadata():out.onload())}});
    return out;
  }
  for (const m of source.matchAll(/\bid="([^"]+)"/g)) elements[m[1]]=node();
  const labels = [...source.matchAll(/data-i="(\w+)"/g)].map(m=>({dataset:{i:m[1]}}));
  const doc={documentElement:node(),body:node(),baseURI:root+'/',
    getElementById:id=>elements[id],createElement:node,querySelectorAll:()=>labels,
    addEventListener:(name,fn)=>{events[name]=fn}};
  const nav={
    platform:ios?'iPhone':'MacIntel',maxTouchPoints:ios?5:0,userAgent:ios?'iPhone':'Mac',
    language:'ru',userActivation:{isActive:active},
    clipboard:{readText:async()=>{calls.push('paste');if(!allow)throw Error();return 'https://www.instagram.com/p/12345/'}},
    canShare:({files})=>files.length>0,share:async({files})=>{
      sheets.push(files);
      if(rejectShare) throw new DOMException('share rejected',rejectShare);
    }
  };
  const fetch=async(url,options)=>{
    calls.push(url.pathname);
    if(options.method==='POST') return Response.json({files:Array.from({length:count},(_,i)=>({
      id:String(i).padStart(36,'0'),type:i===1?'video':'photo'
    }))});
    const data = url.pathname.endsWith('1')?mp4:png;
    return new Response(data,{headers:{'Content-Length':data.length}});
  };
  for(const [key,value] of Object.entries({navigator:nav,document:doc,location:{origin:root},fetch,
    matchMedia:()=>({matches:false,addEventListener(){}}),indexedDB:db,
    IDBKeyRange:{bound:(lower,upper)=>({lower,upper})},confirm:()=>true})){
    const desc=Object.getOwnPropertyDescriptor(globalThis,key);
    Object.defineProperty(globalThis,key,{value,configurable:true});
    t.after(()=>{if(desc)Object.defineProperty(globalThis,key,desc);else delete globalThis[key]});
  }
  // Shorten the delayed Blob URL cleanup without affecting timers used by media checks.
  const timer=globalThis.setTimeout;
  t.mock.method(globalThis,'setTimeout',(fn,ms,...args)=>timer(fn,ms===30000?5:ms,...args));
  await import('../docs/app.js?test='+ ++seq);
  return {e:elements,events,doc,calls,sheets,downloads,db,nav};
}

test('one clipboard read, one three-file share in order, no in-app confirmation or Photos success',async t=>{
  const {e,calls,sheets,downloads,db}=await app(t,{count:3});
  assert.equal(calls.length,0);
  await e.bubble.onclick();
  assert.deepEqual(calls.slice(0,2),['paste','/api/resolve']);
  assert.equal(calls.length,5);assert.equal(downloads.length,0);
  assert.equal(sheets.length,1);assert.equal(db.files.size,4);
  assert.deepEqual(sheets[0].map(f=>f.type),['image/png','video/mp4','image/png']);
  assert.equal(e.export.textContent,'Скачать файлы');
  assert.equal(e.message.textContent,strings.ru.batchReady);
  assert.match(e.summary.textContent,/3\/3/);
  assert.equal(sheets[0][1].name,'post-unknown-cloudload-12345-02.mp4');
  for (const [i,f] of sheets[0].entries()) db.metadata.get(f.name).date=Date.now()+i;
  await e.folder.onclick({detail:1});
  assert.deepEqual(e.files.children.map(row=>row.children[0].textContent),
    [...sheets[0].map(f=>f.name),db.name]);
});
test('no active gesture waits for a single tap, dismissing the sheet does not force another export',async t=>{
  const {e,sheets,downloads}=await app(t,{active:false,rejectShare:'AbortError'});
  await e.bubble.onclick();
  assert.equal(sheets.length,0);
  assert.equal(e.export.textContent,'Скачать файл');
  await e.export.onclick();
  assert.equal(sheets.length,1);assert.equal(downloads.length,0);
  assert.equal(e.fallback.hidden,true);
});
test('denied clipboard shows manual input without making a request',async t=>{
  const {e,calls}=await app(t,{allow:false});
  await e.bubble.onclick();
  assert.equal(e.manual.hidden,false);assert.equal(e.url.focused,true);
  assert.deepEqual(calls,['paste']);
});
test('v1 entry is shared by name, stays selected in open history and can be deleted',async t=>{
  const {db,e,sheets,calls}=await app(t);
  await e.folder.onclick({detail:1});
  const row=e.files.children[0];
  await row.children[0].onclick();
  assert.equal(e.downloads.open,true);assert.equal(row.classList.contains('selected'),true);
  assert.equal(row.children[0].attributes['aria-pressed'],'true');
  assert.equal(sheets[0][0].name,db.name);
  assert.deepEqual(Buffer.from(await sheets[0][0].arrayBuffer()),png);
  await row.children[0].onclick();
  assert.equal(sheets[1][0].name,db.name);assert.equal(calls.length,0);
  await row.children[1].onclick();
  assert.equal(db.metadata.size+db.files.size,0);
  assert.equal(e.downloads.open,true);
});
test('late local share rejection keeps history open with direct file fallback',async t=>{
  const {e,db,downloads}=await app(t,{rejectShare:'NotAllowedError'});
  await e.folder.onclick({detail:1});
  await e.files.children[0].children[0].onclick();
  assert.equal(e.historyCopy.hidden,false);
  e.historyCopy.onclick();
  assert.equal(downloads[0].name,db.name);
  assert.equal(downloads[0].target,undefined);
  assert.equal(e.downloads.open,true);
});
test('Mac requests an ordinary download and can export the same file from history offline',async t=>{
  const {e,downloads,sheets,calls,db}=await app(t,{ios:false});
  await e.bubble.onclick();
  assert.equal(downloads.length,1);assert.equal(sheets.length,0);
  assert.equal(downloads[0].name,'post-unknown-cloudload-12345.png');
  assert.ok(db.files.has(downloads[0].name));
  const before=calls.length;
  await e.folder.onclick({detail:1});
  await e.files.children[0].children[0].onclick();
  assert.equal(downloads[1].name,downloads[0].name);assert.equal(calls.length,before);
  assert.equal(e.downloads.open,true);
});
test('Mac requests one ZIP for the entire carousel, retry preserves both history groups',async t=>{
  const {e,downloads,db}=await app(t,{ios:false,count:3});
  await e.bubble.onclick();await e.bubble.onclick();
  assert.equal(downloads.length,2);
  assert.equal(db.files.size,7);
  assert.equal(downloads[0].name,'post-unknown-cloudload-12345.zip');
  assert.notEqual(downloads[0].name,downloads[1].name);
});
test('a previously saved slide 02 cannot split a new carousel across two IDs',async t=>{
  const {db,e,sheets}=await app(t,{count:3});
  const name='post-unknown-cloudload-12345-02.mp4';
  const original=new Blob([mp4],{type:'video/mp4'});
  db.metadata.set(name,{name,size:mp4.length,type:original.type,date:1700000000000});
  db.files.set(name,original);
  await e.bubble.onclick();
  const names=sheets[0].map(file=>file.name);
  const base=names[0].replace(/-01\.png$/,'');
  assert.notEqual(base,'post-unknown-cloudload-12345');
  assert.deepEqual(names,[base+'-01.png',base+'-02.mp4',base+'-03.png']);
  assert.equal(db.files.get(name),original);
  assert.equal(db.files.size,5);
});
test('pointer and keyboard focus states in both dialogs, both themes and languages',async t=>{
  const {e,doc,events}=await app(t);
  for (const language of ['ru','en']) for (const theme of ['light','dark']) {
    e.language.value=language;e.language.onchange();e.theme.value=theme;e.theme.onchange();
    assert.equal(doc.documentElement.dataset.mode,theme);
    assert.equal(e.folder.attributes['aria-label'],strings[language].downloads);
    for (const [open,dialog] of [[e.preferences,e.settings],[e.folder,e.downloads]]){
      events.pointerdown();await open.onclick({detail:1});
      assert.ok(dialog.classList.contains('pointer-open'));
      events.keydown();assert.ok(!dialog.classList.contains('pointer-open'));
      dialog.closeButton.onclick();assert.equal(dialog.open,false);
      await open.onclick({detail:0});assert.ok(!dialog.classList.contains('pointer-open'));
      dialog.closeButton.onclick();
    }
  }
});
test('iPhone with no file sharing only starts a browser copy after explicit fallback',async t=>{
  const {e,nav,downloads,sheets}=await app(t);
  nav.canShare=()=>false;
  await e.bubble.onclick();
  assert.equal(e.export.hidden,true);
  assert.equal(e.fallback.hidden,false);
  assert.equal(downloads.length+sheets.length,0);
  await e.folder.onclick({detail:1});
  await e.files.children[0].children[0].onclick();
  assert.equal(downloads.length,0);
  assert.equal(e.historyCopy.hidden,false);
  e.historyCopy.onclick();
  assert.equal(downloads.length,1);
  assert.equal(e.downloads.open,true);
});
test('iPhone can share an archive if it declines a batch, without a browser navigation',async t=>{
  const {e,nav,downloads,sheets}=await app(t,{count:3});
  nav.canShare=({files})=>files.length===1;
  await e.bubble.onclick();
  assert.equal(sheets.length,0);
  await e.export.onclick();
  assert.equal(downloads.length,0);
  assert.equal(sheets.length,1);
  assert.equal(sheets[0][0].type,'application/zip');
});
test('WebKit without canShare still receives one file, never opens a preview window',async t=>{
  const {e,nav,downloads,sheets}=await app(t);
  delete nav.canShare;
  await e.bubble.onclick();
  assert.equal(sheets[0][0].type,'image/png');
  assert.equal(downloads.length,0);
});
