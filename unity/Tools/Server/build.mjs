// Optional standalone room service. Bundles the same server as the user's existing web project.
import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
import {dirname,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
const here=dirname(fileURLToPath(import.meta.url));
const dir=resolve(process.env.CAMPUS_WEB||resolve(here,'../WebSources/dist'),'../server');
const entry=resolve(dir,'server.js');
const {build}=createRequire(import.meta.url)(process.env.ESBUILD||'esbuild');
const js=readFileSync(entry,'utf8');
const before=js.indexOf('const types='),after=js.indexOf('const object=');
const first=js.indexOf('   let relative;'),last=js.indexOf('  }catch(error){if(!res.headersSent'),end=js.indexOf('if(process.argv[1]&&');
if(![before,after,first,last,end].every((n,i,a)=>n>0&&(!i||n>a[i-1])))throw Error('Recheck server routing before updating');
let patched=js.slice(0,before)+js.slice(after,first)+'   await serveWeb(req,res,url);\n'+js.slice(last,end);
patched=patched.replace("import {readFile,stat} from 'node:fs/promises';",'');
patched=patched.replace('   const url=new URL(req.url,','   verifyHost(req);\n   const url=new URL(req.url,');
if(!patched.includes('verifyHost(req)'))throw Error('Host guard missing');
const code=patched+readFileSync(resolve(here,'web.inc'),'utf8');
await build({stdin:{contents:code,sourcefile:"campus-room.mjs",loader:'js',resolveDir:dir},platform:'node',format:'esm',target:'node18',bundle:true,
  legalComments:'inline',minify:true,outfile:resolve(here,'rooms.mjs'),plugins:[{name:'web-revs',setup(p){
    p.onResolve({filter:/^\..*[?]/},a=>({path:resolve(a.resolveDir,a.path.split('?')[0])}));
  }}]});
