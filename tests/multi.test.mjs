import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { sourceClient } from '../docs/cobalt.js';
import { publicationLink, sharedLink } from '../docs/links.js';
import { gateway } from '../server/gateway.mjs';
import { createCobalt } from '../server/cobalt.mjs';
import { receive } from '../docs/batch.js';

const origin='https://app.test';
const mp4=await readFile(new URL('fixtures/blue.mp4',import.meta.url));
const webm=Buffer.from('1a45dfa3874282847765626d18538067a91654ae6b97ae95d781018381018685565f565039e086b08110ba81101f43b67588a386810000800102','hex');
const png=await readFile(new URL('../docs/icons/192.png',import.meta.url));
const tunnel='http://127.0.0.1:9000/tunnel?id=signed-test';
const single={status:'tunnel',url:tunnel};
const ctrl=()=>new AbortController().signal;
const yt='https://www.youtube.com/watch?v=A-BC_D12345';
const tt='https://www.tiktok.com/@input_name/video/1234567890123456789';
const fixtures = (data, type='video/mp4', bytes=mp4) => {
  const requests=[], files=[];
  const cobalt = createCobalt({request: async (url,init)=>{
    if (init.method==='POST') { requests.push(JSON.parse(init.body)); return Response.json(data); }
    files.push(url.href);
    return new Response(bytes,{headers:{'Content-Length':bytes.length,'Content-Type':type}});
  }});
  const handle=gateway({origin,cobalt});
  const client=sourceClient({origin,request:(url,options)=>{
    options.headers.set('Origin',origin);
    return handle(new Request(url,options));
  }});
  const read=async url=>(await client(publicationLink(url),ctrl()))[0]();
  return {read,client,cobalt,requests,files};
};

test('single clipboard link in a caption works, arbitrary hidden URLs and two links do not',()=>{
  assert.equal(sharedLink('Look at this '+tt+' #caption'),tt);
  assert.equal(sharedLink('Short ('+yt+').'),yt);
  assert.equal(sharedLink('a https://example.org/path'), '');
  assert.equal(sharedLink(yt+' '+tt),'');
  assert.equal(sharedLink(' https://example.org/movie.mp4  '),'https://example.org/movie.mp4');
  assert.equal(sharedLink(null),'');
  assert.equal(publicationLink('https://example.org/clip.mp4'),null);
});

test('watch, youtu.be and Shorts resolve only an exact publisher-approved original',async()=>{
  const {read,requests,files}=fixtures(single,'video/webm',webm);
  const oceans='https://www.youtube.com/watch?v=v3dO7PhYas4';
  for(const link of [oceans,'https://youtu.be/v3dO7PhYas4?si=omit']) {
    const f=await read(link);
    assert.match(f.name,/^video-nasagoddard-cloudload-\d+\.webm$/);
    assert.deepEqual(Buffer.from(await f.blob.arrayBuffer()),webm);
    assert.equal(files.at(-1),'https://svs.gsfc.nasa.gov/vis/a010000/a014500/a014567/Earth_Day_FINAL_CUT_041124.webm');
  }
  await assert.rejects(read(yt),{code:'youtubeOriginalUnavailable'});
  assert.equal(requests.length,0);
  assert.equal(files.length,2);
  await assert.rejects(fixtures(single,'image/png',png).read(oceans),{code:'format'});
  const nasa='https://www.youtube.com/shorts/POXABc-baq8';
  const clip = fixtures(single,'video/webm',webm);
  for(const link of [nasa+'?feature=share','https://youtu.be/POXABc-baq8']) {
    const f = await clip.read(link);
    assert.match(f.name,/^shorts-nasagoddard-cloudload-\d+\.webm$/);
    assert.equal(clip.files.at(-1),'https://svs.gsfc.nasa.gov/vis/a010000/a014200/a014278/Walllops_1970_Final_YouTube.webm');
  }
  assert.equal(clip.requests.length,0);
  const b=fixtures(single);
  await b.read('https://www.bilibili.com/video/av123?p=2&t=34');
  assert.match(b.requests[0].url,/\?p=2$/);
});

test('the publisher route rejects redirects and oversized responses without another request',async()=>{
  for (const [response, error] of [
    [()=>Response.redirect('https://different.example/video.webm'), 'protocol'],
    [()=>new Response(webm,{headers:{'Content-Type':'video/webm','Content-Length':'100000001'}}), 'tooLarge']
  ]) {
    let calls=0;
    const resolver=createCobalt({request:async()=>{calls++;return response();}});
    const [ticket]=await resolver.resolve('https://www.youtube.com/shorts/POXABc-baq8',ctrl());
    await assert.rejects(resolver.open(ticket.id,ctrl()),{message:error});
    assert.equal(calls,1);
  }
});

test('TikTok short links, trusted adapter metadata, mismatch and photo mode',async()=>{
  const id='1234567890123456789';
  const {read,requests}=fixtures({...single,filename:'tiktok_author_2_'+id+'.mp4'});
  for(const link of [tt,'https://vm.tiktok.com/ZAbcd123/?_t=tracking']){
    const file=await read(link);
    assert.equal(file.name,'video-author_2-cloudload-'+id+'.mp4');
  }
  assert.equal(requests[1].url,'https://vt.tiktok.com/ZAbcd123');
  const mismatch=await fixtures({...single,filename:'tiktok_other_1234.mp4'}).read(tt);
  assert.equal(mismatch.name,'video-unknown-cloudload-'+id+'.mp4');
  const picker={status:'picker',picker:[{type:'photo',url:tunnel},{type:'photo',url:tunnel+'&p=2'}],
    audio:'https://example.test/not-downloaded',audioFilename:'tiktok_creator_'+id+'_audio.mp3'};
  const image=fixtures(picker,'image/png',png);
  const readers=await image.client(publicationLink(tt.replace('/video/','/photo/')),ctrl());
  const saved=[];
  const batch=await receive(readers,{signal:ctrl(),save:f=>saved.push(f.name)});
  assert.equal(batch.saved,2);
  assert.deepEqual(saved,['01','02'].map(n=>'post-creator-cloudload-'+id+'-'+n+'.png'));
  assert.equal(image.files.length,2);
});

test('audio is restricted to audio routes, verified by bytes and named by actual format',async()=>{
  const frame=Buffer.concat([Buffer.from([255,251,144,0]),Buffer.alloc(413)]);
  const bytes=Buffer.concat([frame,frame,frame]);
  const fixture=fixtures(single,'audio/mpeg',bytes);
  for(const url of ['https://soundcloud.com/someone/track','https://newgrounds.com/audio/listen/111']){
    const file=await fixture.read(url);
    assert.match(file.name,/^audio-unknown-cloudload-\d+\.mp3$/);
    assert.equal(file.blob.type,'audio/mpeg');
    assert.equal(fixture.requests.at(-1).audioFormat,'mp3');
  }
  await assert.rejects(fixture.read('https://www.youtube.com/watch?v=v3dO7PhYas4'),{code:'format'});
  await assert.rejects(fixtures(single,'application/octet-stream',bytes).read(tt),{code:'wrongMedia'});
  await assert.rejects(fixtures(single,'application/octet-stream',png).read('https://soundcloud.com/a/b'),{code:'wrongMedia'});
});

test('new sites cannot use a return URL as a proxy and never retry restricted sources',async()=>{
  for(const url of ['https://other.test/media','https://s.cdninstagram.com/video.mp4','http://127.0.0.1:9000/private']){
    const result=fixtures({status:'redirect',url});
    await assert.rejects(result.read(tt),{code:'protocol'});
    assert.equal(result.files.length,0);
  }
  for(const [suffix,code] of [['youtube.drm','restricted'],['youtube.login','restricted'],['content.video.region','restricted'],
    ['youtube.no_session_tokens','sourceUnavailable'],['service.disabled','disabled'],['link.invalid','source']]){
    const result=fixtures({status:'error',error:{code:'error.api.'+suffix}});
    await assert.rejects(result.read(tt),{code});
    assert.equal(result.requests.length,1);
    assert.equal(result.files.length,0);
  }
  const result=fixtures(single);
  for(const url of ['https://youtube.com/playlist?list=test','https://vimeo.com/1234/private','https://tiktok.com/@user/']){
    await assert.rejects(result.cobalt.resolve(url,ctrl()),{message:'source'});
  }
  assert.equal(result.requests.length,0);
});
