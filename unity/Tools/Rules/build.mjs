// Bundle the user's checked-in rules without editing any web modules.
// Controller actions are taken from the web surface so the held/edge behavior
// and numeric constants cannot silently drift when a new build is exported.
import {readFileSync,writeFileSync,mkdirSync,existsSync,copyFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {dirname,join,resolve,relative} from 'node:path';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
const require=createRequire(import.meta.url);
const root=fileURLToPath(new URL('../../',import.meta.url));
const rules=join(root,'Tools/Rules');
const web=resolve(process.env.CAMPUS_WEB||join(root,'Tools/WebSources/dist'));
const {build}=require(process.env.ESBUILD|| (existsSync(join(root,'../nie-sushi-3d/node_modules/esbuild'))?join(root,'../nie-sushi-3d/node_modules/esbuild'):'esbuild'));
const load=name=>readFileSync(join(web,name),'utf8');
const game=load('classroom-game.js');
function span(text,from,to){
 const index=text.indexOf(from),end=text.indexOf(to,index+from.length);
 if(index<0||end<0)throw Error('Review source block: '+from+' ... '+to);
 return text.slice(index,end);
}
const control=[
 span(game,'  let lastVideoReport=','  const clamp=(n,a,b)'),
 span(game,'  function processEvents(){','  function render(s){').replace('function processEvents(){const events=round.drainEvents();','function present(events){'),
 span(game,'  function endInteraction()','  function interactionFailed('),
 span(game,'  function release(){','  function unlock()'),
 span(game,'  let stickDirection=','  let queuedBell=null;'),
 span(game,'  let queuedBell=null;','  const session=sessionFactory('),
 span(game,'  function castWorkshop(','  async function toggleMic('),
 span(game,'  function look(dx,dy)','  function fx('),
 span(game,'  function movement(){','  function frame('),
 span(game,'  function pressLift(','  const heldInput='),
].join('\n');
mkdirSync(join(root,'BuildCache'),{recursive:true});writeFileSync(join(root,'BuildCache/control.js'),control);const eye=load('first-person-view.js');
mkdirSync(join(root,'Assets/Campus/Resources'),{recursive:true});
const tests=process.argv.includes('--tests');
const result=await build({
 absWorkingDir:rules,entryPoints:['game.mjs'],platform:'neutral',format:'iife',target:'es2020',treeShaking:true,
 bundle:true,minify:!tests,write:false,metafile:true,legalComments:'inline',
 plugins:[{name:'current-web-rules',setup(p){
  p.onResolve({filter:/^web\//},a=>({path:join(web,a.path.slice(4).split('?')[0])}));
  p.onResolve({filter:/^\..*[?]/},a=>({path:resolve(a.resolveDir,a.path.split('?')[0])}));
  p.onLoad({filter:/\/classroom\.js$/},a=>({contents:'const THREE={MathUtils:{lerp:(a,b,f)=>a+(b-a)*f,clamp:(v,l,h)=>Math.min(h,Math.max(v,l))}};\n'+span(load('classroom.js'),'export function sampleActorMotion','// A writing pupil holds'),loader:'js'}));
  p.onLoad({filter:/classroom-daylight88\.js$/},a=>{
   const src=load('classroom-daylight88.js');
   const shared=span(src,'import {diningPlanForSeats}', '// The three colour channels');
   const data=span(src,'const flatDesks=', 'function makeDaySky');
   return {loader:'js',contents:shared+
    'const T={DataTexture:class{constructor(data,width,height){this.image={data,width,height}}}, MathUtils:{smoothstep:(x,a,b)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)}}};\n'+data+'\nexport {makeSeatShade}'};
  });
  p.onLoad({filter:/road\.mjs$/},a=>{
   const src=load('excursion-road91.js');
   const palette=span(src,'const PLASTER=', 'const position=');
   const head=span(src,'  const random=sectionRandom(seed,key);','   const batch=slot.batches[kind]');
   const body=span(src,'  const ground=(color,','  for(const [kind,batch] of Object.entries(slot.batches))');
   return {contents:readFileSync(a.path,'utf8').replace('/*SECTION_PALETTE*/',palette)
     .replace('/*SECTION_HEAD*/',head).replace('/*SECTION_BODY*/',body),loader:'js'};
  });
  p.onLoad({filter:/cameras\.mjs$/},a=>{
   const src=load('camera-light-volume272.js');
   return {contents:readFileSync(a.path,'utf8').replace('/*BEAM_SOLVER*/',
    span(src,'const range=CAMERA_TRAP.range','const vertexShader=')+span(src,'  function update(mesh,eye,yaw,pitch,solids,floor,time,alarm){','  function visibleFrom(camera){')),loader:'js'};
  });
  p.onLoad({filter:/game\.mjs$/},a=>({contents:readFileSync(a.path,'utf8').replace('/*TEST_SESSION*/',tests?'globalThis.inspection={game,round,aim};':'').replace('/*IMPORT_EXAM*/',span(load('upper-floor-view85.js'),'const paperWidth=','export function paperQuestion')+span(load('upper-floor-view85.js'),' function penContact(s){',' function targets(s){').replace('T.MathUtils.clamp','clamp').replace("mode!=='exam'","s.map!=='exam'").replace('seat=seats.find','seat=s.seats.find')).replace('/*IMPORT_DESKTOP*/',span(load('computer-screen55.js'),'function desktopTile','export function createComputerScreenContent').replace('export function desktopAppAtUV','function desktopAppAtUV').replace('u*W','u*768').replace('(1-v)*H','(1-v)*432')).replace('/*IMPORT_CONTROLS*/',control).replace('/*IMPORT_LIFT*/',span(game,'const liftKey=','// Input/UI only.')),loader:'js'}));
  p.onLoad({filter:/first-person-view\.js$/},a=>({contents:eye.slice(0,eye.indexOf('import * as T')).replace(/^import \{HALL\}.+$/m,'')+
   'const T={MathUtils:{damp:(a,b,rate,t)=>a+(b-a)*(1-Math.exp(-rate*t))}};\n'+
   span(eye,'export function sampleFirstPersonMotion','// The foreground draw'),loader:'js'}));
  p.onLoad({filter:/teacher-hand-pose278\.js$/},a=>({contents:span(load('teacher-hand-pose278.js'),'export const CARRY_LIFT=','export function collarPoint'),loader:'js'}));
  p.onLoad({filter:/network-client\.js$/},a=>({contents:load('network-client.js').replace('this._timer=setInterval(()=>this._flush(),40);this._listen();','this._timer=null;')+'\nexport {validSession}',loader:'js'}));
  p.onLoad({filter:/vision-effects\.js$/},a=>({contents:load('vision-effects.js').split('const DRIPS=')[0],loader:'js'}));
 }}]});
const bundle=result.outputFiles[0].contents;
if(tests){writeFileSync(join(root,'BuildCache/simulation.dev.js'),bundle);process.exit(0);}
writeFileSync(join(root,'Assets/Campus/Resources/Rules.txt'),bundle);
const files=Object.keys(result.metafile.inputs).map(f=>resolve(rules,f)).filter(f=>f.startsWith(web+'/'));
files.push(join(web,'excursion-road91.js'),join(web,'camera-light-volume272.js'),join(web,'classroom-game.js'),join(web,'computer-screen55.js'),join(web,'upper-floor-view85.js'));
const manifest=Object.fromEntries(files.sort().map(f=>[relative(web,f),createHash('sha256').update(readFileSync(f)).digest('hex')]));
writeFileSync(join(rules,'sources.json'),JSON.stringify(manifest,null,2));
console.log('Current game imports',files.length,'bundle',bundle.length);
const out=join(root,'Tools/Browser');
mkdirSync(out,{recursive:true});
for(const [name,entry] of [['peers',join(rules,'peer.mjs')],['room-worker',join(web,'peer-room-worker79.js')]]){
 const built=await build({absWorkingDir:rules,entryPoints:[entry],platform:'browser',format:'iife',target:'es2020',bundle:true,minify:true,metafile:true,
  outfile:join(out,name+'.js'),legalComments:'inline',plugins:[{name:'transport',setup(p){
   p.onResolve({filter:/^web\//},a=>({path:join(web,a.path.slice(4).split('?')[0])}));
   p.onResolve({filter:/^\..*[?]/},a=>({path:resolve(a.resolveDir,a.path.split('?')[0])}));
   p.onLoad({filter:/peer-room79\.js$/},()=>({contents:load('peer-room79.js').replace(/new URL\('\.\/peer-room-worker79\.js[^']+',import\.meta\.url\)/,"new URL('room-worker.js',document.baseURI)"),loader:'js'}));
  }}]});
 for(const f of Object.keys(built.metafile.inputs)){
  const abs=resolve(rules,f);if(abs.startsWith(web+'/'))manifest[relative(web,abs)]=createHash('sha256').update(readFileSync(abs)).digest('hex');
 }
}
copyFileSync(join(web,'vendor/peerjs-LICENSE.txt'),join(out,'peerjs-LICENSE.txt'));
writeFileSync(join(rules,'sources.json'),JSON.stringify(manifest,null,2));
