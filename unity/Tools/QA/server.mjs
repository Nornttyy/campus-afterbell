// Optional service smoke test. The server only listens on an ephemeral loopback port.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {once} from 'node:events';
import {spawn} from 'node:child_process';
const base=resolve(process.argv[2]||'Builds/Web');
process.env.CAMPUS_WEB_ROOT=base;
process.env.CAMPUS_COMPRESS='1';
process.env.PORT='0';
const {createCampusServer}=await import(process.argv[3]?pathToFileURL(resolve(process.argv[3],'rooms.mjs')).href:'../Server/rooms.mjs');
const local=createCampusServer();
const wasm=readFileSync(join(base,'Build/Web.wasm'));
const clip=readFileSync(join(base,'StreamingAssets/Campus/replay.mp4'));
async function check(url,room){
 const raw=async(path,opts={})=>fetch(url+path,{signal:AbortSignal.timeout(9000),...opts});
 if(room){
  const res=await raw('/api/health');
  assert.deepEqual(await res.json(),{ok:true,protocol:1,rooms:0});
  assert.equal((await raw('/api/health',{headers:{Origin:'https://unrelated.invalid'}})).status,403);
  assert.equal((await raw('/api/events')).status,401);
 }
 const homepage=await raw('/');
 assert.equal(homepage.status,200);
 assert.match(await homepage.text(),/createUnityInstance/);
 const res=await raw('/Build/Web.wasm',{method:'HEAD',headers:{'Accept-Encoding':'identity'}});
 assert.equal(res.status,200);
 assert.equal(res.headers.get('Content-Type'),'application/wasm');
 assert.equal(+res.headers.get('Content-Length'),wasm.length);
 assert.equal((await res.arrayBuffer()).byteLength,0);
 const unchanged=await raw('/Build/Web.wasm',{headers:{'Accept-Encoding':'identity','If-None-Match':res.headers.get('ETag')}});
 assert.equal(unchanged.status,304);
 if(room){
  let network=0,full=0;
  for(const file of ['Web.wasm','Web.data','Web.framework.js']){
   const source=file==='Web.wasm'?wasm:readFileSync(join(base,'Build',file));
   const path='/Build/'+file;
   const headers={'Accept-Encoding':'gzip, br'};
   const [a,b]=await Promise.all([raw(path,{headers}),raw(path,{headers,method:'HEAD'})]);
   assert.equal(a.headers.get('content-encoding'),'gzip');
   assert.equal(a.headers.get('vary'),'Accept-Encoding');
   assert.ok(+a.headers.get('content-length')<source.length);
   network+=+a.headers.get('content-length');full+=source.length;
   assert.equal(a.headers.get('content-length'),b.headers.get('content-length'));
   assert.equal(a.headers.get('etag'),b.headers.get('etag'));
   assert.deepEqual(Buffer.from(await a.arrayBuffer()),source);
   const etag=b.headers.get('etag');
   const hit=await raw(path,{headers:{...headers,'If-None-Match':etag}});
   assert.equal(hit.status,304);
   for(const coding of ['gzip;q=0, *;q=1','gzip;q=0.2, identity;q=0.5']){
    const plain=await raw(path,{method:'HEAD',headers:{'Accept-Encoding':coding,'If-None-Match':etag}});
    assert.equal(plain.status,200);
    assert.equal(plain.headers.get('content-encoding'),null);
    assert.equal(+plain.headers.get('content-length'),source.length);
    assert.notEqual(plain.headers.get('etag'),etag);
   }
   const part=await raw(path,{headers:{...headers,Range:'bytes=0-25'}});
   assert.equal(part.status,206);
   assert.equal(part.headers.get('content-encoding'),null);
   assert.deepEqual(Buffer.from(await part.arrayBuffer()),source.subarray(0,26));
  }
  console.log('PASS gzip / encoding negotiation / parallel HEAD / ranges',full,'->',network,'bytes');
 }
 for(const [value,start,end] of [['15-27',15,27],['-83',clip.length-83,clip.length-1],[(clip.length-7)+'-',clip.length-7,clip.length-1]]){
  const res=await raw('/StreamingAssets/Campus/replay.mp4',{headers:{Range:'bytes='+value}});
  assert.equal(res.status,206);
  assert.equal(res.headers.get('Content-Range'),'bytes '+start+'-'+end+'/'+clip.length);
  assert.deepEqual(Buffer.from(await res.arrayBuffer()),clip.subarray(start,end+1));
 }
 assert.equal((await raw('/Build/Web.wasm',{headers:{Range:'bytes='+wasm.length+'-'}})).status,416);
 assert.equal((await raw('/Build/Web.wasm',{headers:{Range:'bytes=-0'}})).status,416);
 assert.equal((await raw('/Build/')).status,404);
 assert.equal((await raw('/%2e%2e%2fServer%2frooms.mjs')).status,403);
 console.log('PASS',room?'Node / API':'Python',wasm.length,'wasm bytes, ranges, ETag, host directory isolation');
}
try{
 local.server.listen(0,'127.0.0.1');await once(local.server,'listening');
 await check('http://127.0.0.1:'+local.server.address().port,true);
}finally{local.server.closeAllConnections();await local.close();}
if(!process.argv.includes('--no-python')){
 const file=process.argv[3]?resolve(process.argv[3],'local.py'):new URL('../Server/local.py',import.meta.url);
 const python=spawn(process.env.PYTHON||'python3',[typeof file==='string'?file:(await import('node:url')).fileURLToPath(file)],{stdio:['ignore','pipe','inherit']});
 try{
  const [line]=await once(python.stdout,'data',{signal:AbortSignal.timeout(6000)});
  const addr=line.toString().match(/http:\/\/127\.0\.0\.1:\d+/);
  assert.ok(addr);await check(addr[0],false);
 }finally{if(python.exitCode===null){python.kill();await once(python,'exit');}}
}

