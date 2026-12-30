// Consume the project's own meshes and shader equations at build time.
// No Three objects, eval, network or shader source parser in a Unity player.
import {readFileSync as read,writeFileSync as write} from 'node:fs';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {gzipSync} from 'node:zlib';
const root=fileURLToPath(new URL('../',import.meta.url));
const base=resolve(process.env.CAMPUS_WEB||root+'../campus-afterbell/dist');
const T=await import(pathToFileURL(base+'/vendor/three.module.js'));
const source=read(base+'/workshop-fx309.js','utf8');
const bridge=source.replace('return {update,dispose};',
 'return {shapes,glowFragment,streamVertex,streamFragment,runeFragment,palette,model,rabbit,hound,phantom,pin,token,wheelModel,fur,ring,diamond};');
const module=await import('data:text/javascript;base64,'+Buffer.from(bridge).toString('base64'));
const kit=module.createWorkshopFX(T,new T.Scene());
const patrol=read(base+'/workshop-patrol309.js','utf8');
const planes=await import('data:text/javascript;base64,'+Buffer.from(patrol.slice(0,patrol.indexOf('const TAU'))+'\nexport {seal,edgeGlow,flare,flame,ink};').toString('base64'));
const meshes=[],blocks=[];
function record(key,g){
 const xyz=g.attributes.position,n=xyz.count;
 if(!g.attributes.normal)g.computeVertexNormals();
 const normal=g.attributes.normal,col=g.attributes.color;
 const v=Buffer.alloc(n*32);
 for(let j=0;j<n;j++){
  const at=j*32;
  v.writeFloatLE(xyz.getX(j),at);v.writeFloatLE(xyz.getY(j),at+4);v.writeFloatLE(-xyz.getZ(j),at+8);
  v.writeFloatLE(normal.getX(j),at+12);v.writeFloatLE(normal.getY(j),at+16);v.writeFloatLE(-normal.getZ(j),at+20);
  for(let channel=0;channel<3;channel++){
   const color=col?col.getComponent(j,channel):1;
   v[at+24+channel]=Math.round(Math.min(255,255*Math.sqrt(Math.max(0,color))));
  }
  v[at+27]=255;
 }
 const indices=g.index?.array||Array.from({length:n},(_,i)=>i);
 if(n>=65536)throw Error(key);
 const tri=new Uint16Array(indices.length);
 for(let j=0;j<indices.length;j+=3)tri.set([indices[j],indices[j+2],indices[j+1]],j);
 blocks.push(v,Buffer.from(tri.buffer));
 g.computeBoundingBox();const box=g.boundingBox;
 const bounds=[box.min.x,box.min.y,-box.max.z,box.max.x,box.max.y,-box.min.z];
 meshes.push({key,label:'',count:n,indices:indices.length,bounds});
}
for(const [key,name] of Object.entries({hound:'hound',clone:'phantom',rabbit:'rabbit',mark:'token',nail:'pin',wheel:'wheelModel'})){
 record(key,kit.model(key,kit[name]));
}
record('fur',kit.fur());record('rim',kit.ring());record('gem',kit.diamond());
const data=Buffer.from(JSON.stringify({meshes})),head=Buffer.from('CAP3    ');
head.writeUInt32LE(data.length,4);
write(root+'Assets/StreamingAssets/Campus/spirits.rig',gzipSync(Buffer.concat([head,data,...blocks])));
console.log('Spell models',meshes.map(x=>x.key+':'+x.count).join(' '));
// GLSL-to-HLSL math mapping for the seven embedded routines, retaining
// derivative anti-aliasing, non-square texture coordinates and their noise.
const convert=s=>s
 .replaceAll('#include <colorspace_fragment>','')
 .replaceAll(/vec3\((\d*\.\d*)\)/g,'float3($1,$1,$1)')
 .replaceAll('vec2','float2').replaceAll('vec3','float3').replaceAll('vec4','float4')
 .replaceAll('mat2','float2x2').replaceAll('light(','emberLine(').replaceAll('mix(','lerp(').replaceAll('fract(','frac(')
 .replaceAll('atan(','atan2(').replaceAll(/\bline\b/g,'filament')
 .replaceAll('rot*rot*p','mul(mul(p,rot),rot)').replaceAll('rot*p','mul(p,rot)')
 .replaceAll(/turn\(([^)]*)\)\*(u|v|vUv)\b/g,'mul($2,turn($1))')
 .replaceAll(/(float2x2\([^)]+\))\*(pos\.(?:xy|yz))/g,'mul($2,$1)')
 .replaceAll('gl_FragColor=','return ')
 .replaceAll('varying float tint;','').replaceAll('uniform float span,reach;','');
function body(s){
 let x=s.split('void main(){')[1].trim();
 if(!x.endsWith('}'))throw Error('missing closing brace');
 return convert(x.slice(0,-1)).trim();
}
const header='// Generated from the workshop draw code by Tools/spirits.mjs.\n';
let magic=header+convert(kit.glowFragment.split('void main(){')[0])+'\n';
magic+=convert(kit.streamVertex.split('void main(){')[0])+'\n';
for(const key of ['glow','rune','stream']){
 magic+='float4 '+key+'Paint(float2 vUv,float tint){\n  '+body(kit[key+'Fragment'])+'\n}\n';
}
magic+=convert(planes.ink.split('void paint')[0].split('phase,alpha;')[1]).replaceAll('hash(','ash(');
magic+='float4 paint(float3 rgb,float a){return float4(rgb,saturate(a*opacity));}\n';
for(const key of ['seal','edgeGlow','flare','flame']){
 magic+='float4 '+key+'Paint(float2 xy){\n '+body(planes[key]).replaceAll('paint(','return paint(')+'\n}\n';
}
write(root+'Assets/Campus/Shaders/Spells.cginc',magic);
