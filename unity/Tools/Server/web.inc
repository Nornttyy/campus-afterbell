
import {gzip} from 'node:zlib';
import {promisify} from 'node:util';
import {stat,realpath,readFile} from 'node:fs/promises';
import {createReadStream,existsSync} from 'node:fs';
import {pipeline} from 'node:stream/promises';
import {networkInterfaces} from 'node:os';
import {spawn} from 'node:child_process';
const self=fileURLToPath(import.meta.url),here=path.dirname(self);
const WEB=path.resolve(process.env.CAMPUS_WEB_ROOT||path.join(here,'../Web'));
const lan=process.argv.includes('--lan');
// Share one in-flight operation when a class joins at once. Cache only
// the three large unencoded Unity startup resources. The game streams
// under StreamingAssets already have their own internal compression.
const compress=lan||process.env.CAMPUS_COMPRESS==='1';
const payloads=new Map();
const deflateResource=promisify(gzip);
function prefersGzip(header){
 let gzipQ,wildcardQ,plainQ;
 for(const raw of (header||'').toLowerCase().split(',')){
  const [name,weight]=raw.trim().split(/\s*;\s*/);
  const q=weight===undefined?1:/^q\s*=\s*(?:0(?:\.\d{0,3})?|1(?:\.0{0,3})?)$/.test(weight)?Number(weight.split('=')[1]):0;
  if(name==='gzip')gzipQ=q;
  else if(name==='*')wildcardQ=q;
  else if(name==='identity')plainQ=q;
 }
 const q=gzipQ??wildcardQ??0;
 return q>0&&q>=(plainQ??0);
}
function encodedUnity(key,filename,etag){
 const hit=payloads.get(key);
 if(hit&&hit.etag===etag)return hit.data;
 const data=readFile(filename).then(bytes=>deflateResource(bytes,{level:4}));
 const entry={etag,data};
 payloads.set(key,entry);
 data.catch(()=>{if(payloads.get(key)===entry)payloads.delete(key);});
 return data;
}
const hosts=new Set(['localhost','127.0.0.1','[::1]']);
if(lan)for(const iface of Object.values(networkInterfaces()))for(const addr of iface||[])if(addr.family==='IPv4'&&!addr.internal)hosts.add(addr.address);
function verifyHost(req){
 const host=(req.headers.host||'').toLowerCase().replace(/:\d{1,5}$/,'');
 if(!hosts.has(host))throw new RoomError(403,'请使用本机或服务启动时显示的地址');
}
const contentTypes={'.wasm':'application/wasm','.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.ico':'image/x-icon','.gif':'image/gif','.svg':'image/svg+xml','.mp4':'video/mp4','.wav':'audio/wav','.txt':'text/plain; charset=utf-8'};
async function serveWeb(req,res,url){
 let rel;
 try{rel=decodeURIComponent(url.pathname).replace(/^\/+/,'')||'index.html';}
 catch{throw new RoomError(400,'路径格式错误');}
 if(rel.includes('\\')||/[\x00-\x1f:]/.test(rel)||rel.split('/').some(s=>s.startsWith('.')))throw new RoomError(403,'路径不可访问');
 const root=await realpath(WEB);
 let filename,meta;
 try{filename=await realpath(path.resolve(root,rel));meta=await stat(filename);}
 catch{throw new RoomError(404,'文件不存在');}
 if(!filename.startsWith(root+path.sep)||!meta.isFile())throw new RoomError(404,'文件不存在');
 const len=meta.size;
 const negotiable=compress&&/^Build\/Web\.(?:wasm|data|framework\.js)$/.test(rel)&&len<64*1024*1024;
 const zip=negotiable&&!req.headers.range&&prefersGzip(req.headers['accept-encoding']);
 const etag='"'+(zip?'gz-':'')+len.toString(16)+'-'+Math.round(meta.mtimeMs).toString(16)+'"';
 const headers={'Content-Type':contentTypes[path.extname(filename)]||'application/octet-stream',
  'Cache-Control':'no-cache','ETag':etag,'Accept-Ranges':'bytes'};
 if(negotiable)headers.Vary='Accept-Encoding';
 if(zip)headers['Content-Encoding']='gzip';
 if(req.headers['if-none-match']===etag){res.writeHead(304,headers);res.end();return;}
 if(zip){
  const bytes=await encodedUnity(rel,filename,etag);
  if(res.destroyed)return;
  res.writeHead(200,{...headers,'Content-Length':bytes.length});
  res.end(req.method==='HEAD'?undefined:bytes);
  return;
 }
 let start=0,end=len-1,status=200;
 const range=req.headers.range;
 if(range&&(!req.headers['if-range']||req.headers['if-range']===etag)){
  const m=/^bytes=(\d*)-(\d*)$/.exec(range);
  if(m){if(m[1]){start=Number(m[1]);if(m[2])end=Math.min(end,Number(m[2]));}
        else start=Math.max(0,len-Number(m[2]));}
  if(!m||(!m[1]&&!m[2])||!len||start>=len||start>end){res.writeHead(416,{...headers,'Content-Range':'bytes */'+len});res.end();return;}
  status=206;headers['Content-Range']=`bytes ${start}-${end}/${len}`;
 }
 res.writeHead(status,{...headers,'Content-Length':end-start+1});
 if(req.method==='HEAD'||!len){res.end();return;}
 try{await pipeline(createReadStream(filename,{start,end}),res);}
 catch(error){if(!req.destroyed&&error.code!=='ERR_STREAM_PREMATURE_CLOSE')throw error;}
}
if(process.argv[1]&&path.resolve(process.argv[1])===self){
 const port=Number(process.env.PORT??8931);
 if(!Number.isInteger(port)||port<0||port>65535)throw Error('端口无效');
 const runtime=createCampusServer({allowedOrigins:['https://campus-afterbell.example']});
 runtime.server.on('error',err=>{console.error(err.code==='EADDRINUSE'?'当前端口已占用，可设置 PORT 后重试。':err.message);process.exitCode=1;});
 runtime.server.listen(port,lan?'0.0.0.0':'127.0.0.1',()=>{
  const port=runtime.server.address().port;
  const url='http://127.0.0.1:'+port;
  console.log('校园课堂  '+url);
  if(lan)for(const host of hosts)if(!['localhost','127.0.0.1','[::1]'].includes(host))console.log('局域网  http://'+host+':'+port);
  const web=existsSync(path.join(WEB,'Build/Web.wasm'));
  if(web&&process.argv.includes('--open')){
   const [bin,...args]=process.platform==='darwin'?['open',url]:process.platform==='win32'?['rundll32','url.dll,FileProtocolHandler',url]:['xdg-open',url];
   const child=spawn(bin,args,{stdio:'ignore',detached:true});
   child.on('error',()=>console.log('请手动打开 '+url));child.unref();
  }
  console.log((web?'游戏与房间服务已启动。':'仅启动房间服务。')+'按 Ctrl+C 停止。');
 });
 for(const sig of ['SIGINT','SIGTERM'])process.once(sig,()=>{runtime.close().then(()=>process.exit(0));runtime.server.closeIdleConnections?.();});
}

