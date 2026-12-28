import {surfaceDetail} from './surface-detail330.js?v=campus-330&rev=330';
import {POST_RADIUS,postGeometry,postTexture} from './post-timber328.js?v=campus-328&rev=328';
import {fieldBlocks,createCampusSkyline} from './campus-skyline284.js?v=campus-284&rev=284';
import {fitPrint} from './print-fit191.js?v=campus-117&rev=191';
import {OFFICE,CLASSROOM} from './classroom-layout.js?v=campus-334&rev=378';
import * as T from './vendor/three.module.js';
import {mergeGeometries} from './vendor/addons/utils/BufferGeometryUtils.js';
import {createDeskItem} from './game-actors.js?v=campus-334&rev=362';
import {practiceHurdles,PLAYGROUND_LAYOUT,createPlaygroundLayout,playgroundFloorHeight,vendingPoint,VENDING_FALL_SECONDS} from './playground-layout70.js?v=campus-299&rev=299';
export {PLAYGROUND_LAYOUT,createPlaygroundLayout,playgroundFloorHeight} from './playground-layout70.js?v=campus-299&rev=299';

// The reference has an OPEN sports ground, not desks standing on a green floor.
// The track, platform and vending machines share their placement with the rules.
const bendSegments=48;
export function playgroundTrackRing(track,outerRadius,innerRadius){
 const positions=[],uv=[],index=[],samples=[];
 for(let half=0;half<2;half++)for(let i=0;i<=bendSegments;i++){const a=half*Math.PI+i/bendSegments*Math.PI;samples.push({a,z:half===0?track.straightHalf:-track.straightHalf});}
 for(const {a,z}of samples)for(const r of[outerRadius,innerRadius]){const x=track.cx+Math.cos(a)*r,zz=track.cz+z+Math.sin(a)*r;positions.push(x,0,zz);uv.push(x/.85,zz/.85);}
 for(let i=0;i<samples.length;i++){const a=i*2,b=((i+1)%samples.length)*2;index.push(a,a+1,b,b,a+1,b+1);}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(index);g.computeVertexNormals();return g;
}
// Only fill the gap outside the curve. Match each chord of the outer track
// exactly, including the clipped final chord, and share its metre-based UVs.
function sprintApron(t){
 const left=t.cx-t.outerRadius,start=t.cz-t.straightHalf;
 const position=[left,0,start],uv=[left/.85,start/.85],index=[];
 let lastX=left,lastRun=0;
 for(let i=1;i<=bendSegments/2;i++){
  const a=i*Math.PI/bendSegments;
  const x=t.cx-t.outerRadius*Math.cos(a),run=t.outerRadius*Math.sin(a);
  const depth=Math.min(run,t.runout),z=start-depth;
  const edge=lastX+(x-lastX)*(depth-lastRun)/(run-lastRun);
  const n=position.length/3;
  position.push(left,0,z,edge,0,z);
  uv.push(left/.85,z/.85,edge/.85,z/.85);
  if(n>1)index.push(n-2,n-1,n);
  index.push(n-1,n+1,n);
  if(run>=t.runout)break;
  lastRun=run;lastX=x;
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(position,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(index);g.computeVertexNormals();return g;
}
function playgroundField(track,radius){
 const position=[track.cx,0,track.cz],uv=[track.cx/1.6,track.cz/1.6],index=[];
 for(let half=0;half<2;half++)for(let i=0;i<=bendSegments;i++){
  const a=half*Math.PI+i/bendSegments*Math.PI,x=track.cx+Math.cos(a)*radius,z=track.cz+(half===0?track.straightHalf:-track.straightHalf)+Math.sin(a)*radius;
  position.push(x,0,z);uv.push(x/1.6,z/1.6);
 }
 const count=position.length/3-1;for(let i=0;i<count;i++)index.push(0,1+(i+1)%count,1+i);
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(position,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(index);g.computeVertexNormals();return g;
}

function surfaceTexture(type){
 if(typeof document!=='undefined'&&['track','grass'].includes(type)){
  const filename=type==='track'?'playground-rubber73.png':'playground-grass73.png';
  const map=new T.TextureLoader().load(new URL('./assets/materials/'+filename,import.meta.url).href);
  if(map){map.colorSpace=T.SRGBColorSpace;map.wrapS=map.wrapT=T.MirroredRepeatWrapping;map.anisotropy=8;return map;}
 }
 const size=256,data=new Uint8Array(size*size*4);let seed=92713;
 const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)|0;return(seed>>>0)/4294967296;};
 const base=type==='track'?[173,69,48]:type==='grass'?[119,147,47]:[187,185,167];
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const fine=(random()-.5)*(type==='track'?24:type==='grass'?17:12);
  const broad=type==='grass'?Math.sin(x*.038+y*.012)*4+Math.cos(x*.11-y*.035)*2:0;
  const i=(y*size+x)*4;for(let c=0;c<3;c++)data[i+c]=Math.max(0,Math.min(255,base[c]+fine+broad));data[i+3]=255;
 }
 const map=new T.DataTexture(data,size,size,T.RGBAFormat);map.colorSpace=T.SRGBColorSpace;map.wrapS=map.wrapT=T.RepeatWrapping;map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;map.generateMipmaps=true;map.needsUpdate=true;return map;
}
function paintedTexture(kind){
 if(typeof document==='undefined')return null;
 const printFile={station:'./assets/posters/station190.webp',icecart:'./assets/posters/icecart190.webp',advance:'./assets/posters/advance190.webp',sun:'./assets/posters/sun190.webp',exercise:'./assets/posters/exercise190.webp',campus:'./assets/posters/campus190.webp',rules:'./assets/posters/rules190.webp',sports:'./assets/posters/playground-sports73-lossless93.webp','vending-shelf':'./assets/materials/playground-vending84.webp',campaigns:'./assets/posters/athletics-meet91.webp'}[kind];
 if(printFile){
  const map=new T.TextureLoader().load(new URL(printFile,import.meta.url).href);
  if(map){map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;}
  return map||null;
 }
 const canvas=document.createElement('canvas');canvas.width=512;canvas.height=256;const c=canvas.getContext('2d');
 if(kind==='unlock'){
  c.fillStyle='#096ba5';c.fillRect(0,0,512,256);c.fillStyle='#fff9e8';
  c.font='bold 106px sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText('UNLOCK',256,136);

 }
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=4;return map;
}
// Analytic diamonds. Filtering a binary fence texture used to erase links
// below a pixel and left isolated dots as the camera crossed the field.
// UVs are in mesh pitches. Blend towards mean coverage after Nyquist.
function createWireFence(){
 const fence=new T.MeshBasicMaterial({color:'#203332',transparent:true,depthWrite:false,side:T.DoubleSide});
 fence.name='playground-wire';fence.forceSinglePass=true;
 fence.defines={USE_UV:1};
 fence.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <alphatest_fragment>',`
   vec2 woven=vec2(vUv.x+vUv.y,vUv.x-vUv.y);
   vec2 pixel=max(fwidth(woven),vec2(.0001));
   vec2 d=abs(fract(woven+.5)-.5);
   vec2 radius=clamp(.33*pixel,vec2(.026),vec2(.074));
   vec2 wire=1.-smoothstep(radius-.48*pixel,radius+.48*pixel,d);
   wire=mix(wire,vec2(.095),smoothstep(.35,.97,pixel));
   diffuseColor.a*=1.-(1.-wire.x)*(1.-wire.y);
   diffuseColor.rgb*=mix(.75,1.24,smoothstep(-.2,.7,sin(6.28318*vUv.x)));
   #include <alphatest_fragment>`);
 };
 fence.customProgramCacheKey=()=> 'woven-field-wire283';
 return fence;
}
function rectangleUV(geometry,width,height,scale){const uv=geometry.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*width/scale,uv.getY(i)*height/scale);return geometry;}

// Sweep a single tread profile up each of the four flights. The corner
// mitres meet at the landing. There is no raised edging laid over the steps.
function fieldPlatform(steps){
 const deck=steps.at(-1),w=deck.width/2,d=deck.depth/2,r=.014;
 const pos=[],colour=[],indices=[];
 function quad(a,b,c,e,shade=1,endShade=shade){
  const i=pos.length/3;
  pos.push(...a,...b,...c,...e);
  indices.push(i,i+1,i+2,i,i+2,i+3);
  for(const tone of [shade,shade,endShade,endShade])colour.push(tone,tone,tone);
 }
 const top=(x,z)=>[x*(w-r),deck.top,z*(d-r)];
 quad(top(-1,-1),top(-1,1),top(1,1),top(1,-1));
 for(const [nx,nz] of [[0,1],[1,0],[0,-1],[-1,0]]){
  const half=nx?d:w,edge=nx?w:d;
  const point=(u,y,t)=>[nz*u+nx*t,y,nz*t-nx*u];
  let previous=null;
  function row(t,y,shade){
   const radius=half+Math.min(0,t-edge);
   const left=point(-radius,y,t),right=point(radius,y,t);
   if(previous){
    const a=previous;
    quad(a.right,a.left,left,right,a.shade,shade);
    if(t>a.t&&a.t>=edge){
     quad(left,a.left,point(-half,0,a.t),point(-half,0,t),.92,.67);
     quad(a.right,right,point(half,0,t),point(half,0,a.t),.92,.67);
    }
   }
   previous={left,right,t,shade};
  }
  for(let i=steps.length-1;i>=0;i--){
   const s=steps[i],t=(nx?s.width:s.depth)/2;
   row(t-r,s.top,1);
   row(t-r*.29,s.top-r*.29,1.03);
   row(t,s.top-r,1);
   row(t,s.bottom+.054,.96);
   row(t,s.bottom,i?.78:.55);
   if(i)row(t+.067,s.bottom,1);
  }
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 g.setAttribute('color',new T.Float32BufferAttribute(colour,3));
 g.setAttribute('uv',new T.BufferAttribute(new Float32Array(pos.length/3*2),2));
 g.setIndex(indices);g.computeVertexNormals();
 return g;
}

// Sweep an octagonal section through the moulded feet, tube and saddle,
// or along the vending cabinets with a shallower corner cut.
function mouldedProfile(rows,corner=.24){
 const pos=[],uv=[],colours=[],indices=[];
 for(const [i,[y,w,d,shade]] of rows.entries()){
  const a=w/2,b=d/2,c=Math.min(a,b)*corner;
  const ring=[[-a+c,b],[a-c,b],[a,b-c],[a,-b+c],[a-c,-b],[-a+c,-b],[-a,-b+c],[-a,b-c]];
  for(const [j,[x,z]] of ring.entries()){
   pos.push(x,y,z);uv.push(j/8,y);
   colours.push(shade,shade,shade);
   if(i>0){
    const u=(i-1)*8+j,v=(i-1)*8+(j+1)%8;
    indices.push(u,v,u+8,v,v+8,u+8);
   }
  }
 }
 const top=(rows.length-1)*8;
 for(let i=1;i<7;i++)indices.push(0,i+1,i,top,top+i,top+i+1);
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 g.setAttribute('color',new T.Float32BufferAttribute(colours,3));
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 g.setIndex(indices);g.computeVertexNormals();
 return g;
}

// Project onto the actual wall bounds. The low wall blocks more of the
// sky at its foot and in returns. Keep the entrance open to sky.
function fieldPerimeter(material,layout){
 const {minX,maxX,minZ,maxZ}=layout.bounds;
 const gate=layout.entrance;
 const bases=layout.colliders
  .filter(c=>c.kind==='vending'||/^station-cart-|^ice-cream-cart$/.test(c.id))
  .map(c=>new T.Vector4((c.minX+c.maxX)*.5,(c.minZ+c.maxZ)*.5,(c.maxX-c.minX)*.5,(c.maxZ-c.minZ)*.5));
 const prepare=material.onBeforeCompile,cacheKey=material.customProgramCacheKey();
 material.onBeforeCompile=function(shader,renderer){
  prepare.call(this,shader,renderer);
  shader.uniforms.courtBounds={value:new T.Vector4(minX,minZ,maxX,maxZ)};
  shader.uniforms.courtDoor={value:new T.Vector2(gate.z,gate.width*.5)};
  shader.uniforms.machineBases={value:bases};
  shader.fragmentShader=`uniform vec4 courtBounds;uniform vec2 courtDoor;uniform vec4 machineBases[${bases.length}];\n`+shader.fragmentShader.replace('#include <aomap_fragment>',`#include <aomap_fragment>
   vec3 court=cameraPosition-vViewPosition*mat3(viewMatrix);
   vec2 distanceToEast=courtBounds.zw-court.xz;
   distanceToEast.x=max(distanceToEast.x,courtDoor.y-abs(court.z-courtDoor.x));
   vec2 gap=max(vec2(0.),min(court.xz-courtBounds.xy,distanceToEast));
   float foot=1.-smoothstep(.02,.65,court.y);
   float atEdge=1.-smoothstep(.01,2.25,min(gap.x,gap.y));
   float atCorner=1.-smoothstep(.04,2.20,max(gap.x,gap.y));
   float coping=smoothstep(1.80,2.06,court.y);
   float blocked=atEdge*(.28+.34*foot+.18*coping)+.24*atCorner;
   // The pavement receives cool light from the open sky even in the
   // shadow of the long western wall. Only the seam is in contact.
   float pavement=step(.9,dot(geometryNormal,viewMatrix[1].xyz));
   blocked=mix(blocked,.36*(1.-smoothstep(.0,.22,min(gap.x,gap.y))),pavement);
   if(pavement>.5&&gap.x<2.){
    for(int i=0;i<${bases.length};i++){
     vec2 baseGap=max(abs(court.xz-machineBases[i].xy)-machineBases[i].zw*.90,vec2(0.));
     blocked+=.65*(1.-smoothstep(.0,.21,length(baseGap)));
    }
   }
   reflectedLight.indirectDiffuse*=1.-min(.96,blocked);
   reflectedLight.directDiffuse*=1.-atEdge*(.22*foot+.43*coping);
  `);
 };
 material.customProgramCacheKey=()=>cacheKey+'-field-edge-'+bases.length;
}
// Keep the visible profile of the caster in the fill-lit turf and track. Reuse
// Three's filtered directional shadow sample; the mobile path adds no texture reads.
function receiveFieldSun(material,fill){
 const paving=fill==='paving';
 // Unlike the sports lawn, the vulcanised track stays red in the
 // shade of the notice boards. Keep the same shadow for the paint.
 const shade=paving?'vec3(.85,.79,.91)':fill==='rubber'?'vec3(.47,.20,.35)':'vec3(.31,.34,.26)';
 const prepare=material.onBeforeCompile,cacheKey=material.customProgramCacheKey();
 const sunPass=T.ShaderChunk.lights_fragment_begin.replace(
  /(directLight\.color \*= )([^;]*getShadow\( directionalShadowMap\[ i \][^;]*);/,
  'fieldSunVisibility = $2; fieldSunVisibility = smoothstep(.21,.79,fieldSunVisibility); directLight.color *= fieldSunVisibility;'
 );
 material.onBeforeCompile=function(shader,renderer){
  prepare.call(this,shader,renderer);
  shader.fragmentShader=shader.fragmentShader
   .replace('#include <lights_fragment_begin>','float fieldSunVisibility=1.0;\n'+sunPass)
   .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
    reflectedLight.indirectDiffuse *= mix(${shade},vec3(1.),fieldSunVisibility);
    reflectedLight.directDiffuse *= mix(.78,1.0,fieldSunVisibility);`);
 };
 material.customProgramCacheKey=()=>cacheKey+'-field-sun-'+fill;
}

export function createPlaygroundRoom({parent=null,layout=PLAYGROUND_LAYOUT,width,length,includeBackground=true,includeSky=true,finishes={},boardInk=null}={}){
 if(width!==undefined||length!==undefined)layout=createPlaygroundLayout({width,length});
 const group=new T.Group();group.name='playground70-independent-outdoor';if(parent)parent.add(group);
 const geometries=new Set(),materials=new Set(),textures=new Set(),batches=new Map(),referenceObjects=[];
 const ownGeo=g=>(geometries.add(g),g),ownTexture=t=>(t&&textures.add(t),t);
 const mat=(color,extra={})=>{const m=new T.MeshStandardMaterial({color,roughness:.77,...extra});materials.add(m);return m;};
 const grass=mat('#ffffff',{map:finishes.turf||ownTexture(surfaceTexture('grass')),roughness:.94}),track=mat('#f6dcde',{map:finishes.track||ownTexture(surfaceTexture('track')),roughness:.86});
 // 05:30, 05:50 and 07:00 show fine blades within wider yellow-green
 // patches. Use field coordinates so the pattern stays put during a turn.
 const stage=layout.steps[0],boardFoot=layout.board;
 grass.onBeforeCompile=shader=>{
  shader.uniforms.fieldStage={value:new T.Vector4(stage.x,stage.z,stage.width*.5,stage.depth*.5)};
  shader.uniforms.fieldRun={value:stage.run};
  shader.uniforms.fieldBoard={value:new T.Vector3(boardFoot.x,boardFoot.z,boardFoot.width*.5-.28)};
  shader.fragmentShader=shader.fragmentShader.replace('#include <common>',`#include <common>
  uniform vec4 fieldStage;
  uniform float fieldRun;
  uniform vec3 fieldBoard;
  float turfHash(vec2 p){
   vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
   q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);
  }
  float turfPatch(vec2 p){
   vec2 cell=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);
   return mix(mix(turfHash(cell),turfHash(cell+vec2(1,0)),f.x),
              mix(turfHash(cell+vec2(0,1)),turfHash(cell+vec2(1,1)),f.x),f.y);
  }`).replace('#include <map_fragment>',`#include <map_fragment>
   vec2 metres=vMapUv*1.6;
   vec2 rotated=mat2(.8,.6,-.6,.8)*metres;
   float broad=turfPatch(rotated*vec2(.255,.39));
   float wear=turfPatch(metres*vec2(1.8,3.65)+vec2(7.3,2.9));
   // Keep short streaks in the grass underfoot. The smaller, irregular
   // patches disappear gradually on the far side as the mip level falls.
   float nearGrass=1.-smoothstep(.035,.22,length(fwidth(metres)));
   float patchMix=smoothstep(.12,.88,mix(broad,wear,.45*nearGrass));
   vec3 blades=mix(vec3(.137,.185,.021),diffuseColor.rgb,.67);
   diffuseColor.rgb=blades*mix(vec3(.46,.56,.045),vec3(.92,.99,.151),patchMix);
   // Contact falls off from the actual step and the two support shoes.
   // No projected building masks or additional shadow casters.
   vec2 gap=abs(metres-fieldStage.xy)-fieldStage.zw;
   float stepGap=min(length(max(gap+vec2(fieldRun,0.),vec2(0.))),length(max(gap+vec2(0.,fieldRun),vec2(0.))));
   vec2 shoe=abs(metres-fieldBoard.xy);
   shoe.x=abs(shoe.x-fieldBoard.z);
   vec2 footGap=max(shoe-vec2(.08,.27),vec2(0.));
   float contact=max(1.-smoothstep(.0,.093,stepGap),1.-smoothstep(.0,.18,length(footGap)));
   diffuseColor.rgb*=1.-.37*contact;`)
   .replace('#include <aomap_fragment>',`#include <aomap_fragment>
    // At 05:50 and 07:50 the yellow-green sheen moves across the blades
    // with the viewing direction. Both vectors here are in view space.
    #if NUM_DIR_LIGHTS > 0
     vec3 fieldSun=directionalLights[0].direction;
     float backscatter=smoothstep(.53,1.,dot(geometryViewDir,fieldSun));
     float grazing=smoothstep(.48,.99,dot(geometryViewDir,reflect(-fieldSun,geometryNormal)));
     float sheenField=(.72*backscatter+grazing)*(.8+.36*wear)*(1.-.72*contact);
     reflectedLight.directDiffuse+=vec3(.032,.031,.006)*directionalLights[0].color
       *max(0.,dot(geometryNormal,fieldSun))*sheenField*fieldSunVisibility;
    #endif`);
 };grass.customProgramCacheKey=()=> 'field-turf-contact';
 const concrete=mat('#d5d1c9',{map:ownTexture(surfaceTexture('concrete')),roughness:.86}),wall=mat('#d2cbbb',{map:finishes.wall||null,roughness:.94}),cap=mat('#acae9f'),steel=mat('#516d6a',{metalness:.27,roughness:.6}),white=mat('#f0efdc'),wood=mat('#fff3ec',{map:finishes.uprightGrain||ownTexture(postTexture()),vertexColors:true,roughness:.79}),chalk=mat('#0c251c',{roughness:.98}),frame=mat('#84958a',{metalness:.45,roughness:.42});
 // In the 09:30 bend the exposed rubber has visible flecks, while the
 // line paint only picks up a little of that grain.
 track.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
   // Keep the larger chips readable past the first mip without a
   // second texture or a view-dependent noise pattern on the ground.
   float aggregate=clamp(diffuseColor.r-.39,-.17,.26);
   float mineral=smoothstep(.02,.16,aggregate);
   diffuseColor.rgb*=vec3(1.12,1.02,.91)*(1.+1.65*aggregate);
   diffuseColor.rgb+=vec3(.112,.068,.042)*mineral;`);
 };
 track.bumpMap=track.map;track.bumpScale=.0022;
 const lanePaint=mat('#e8dfcb',{map:track.map,roughness:.92});
 lanePaint.bumpMap=track.map;lanePaint.bumpScale=.0011;
 lanePaint.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
   vec3 grain=texture2D(map,vMapUv).rgb;
   float coverage=.78+.18*smoothstep(.04,.42,grain.r);
   diffuseColor.rgb=mix(grain,diffuseColor.rgb,coverage);`);
 };
 lanePaint.customProgramCacheKey=()=> 'worn-track-markings101';
 receiveFieldSun(grass,'grass');
 receiveFieldSun(track,'rubber');
 receiveFieldSun(lanePaint,'paint');
 receiveFieldSun(concrete,'paving');
 for(const surface of [concrete,wall])fieldPerimeter(surface,layout);
 const fence=createWireFence();materials.add(fence);
 const machineColors=['#277fc1','#e0ddd0','#c44631'].map(color=>mat(color,{roughness:.4,vertexColors:true}));
 const dark=mat('#263d46'),amber=mat('#e8b649'),blue=mat('#2799b7'),red=mat('#d84532'),yellow=mat('#d9bd3b');
 // Bake the colours of the plain satin surfaces into the static batch.
 // They share a finish. Painted metal, glass and printed sheets retain theirs.
 const felt=mat('#3c3026'),satin=mat('#ffffff',{vertexColors:true});
 const coping=mat('#425e52'),boardTrim=mat('#cbc6b7'),fieldPaint=mat('#d3cfb7');
 const satinColours=new Set([cap,coping,boardTrim,fieldPaint,white,dark,amber,blue,red,yellow,felt]);
 // The platform at 06:30 is pale, speckled concrete. Reuse the existing
 // aggregate and project it at the same size on treads and risers.
 const deck=layout.steps.at(-1),postFeet=Array.from({length:8},()=>new T.Vector2());
 const platformWhite=mat('#f5eee2',{map:finishes.floor||concrete.map,roughness:.92,vertexColors:true});
 platformWhite.onBeforeCompile=shader=>{
  shader.uniforms.deckBounds={value:new T.Vector4(deck.x,deck.z,deck.width*.5,deck.depth*.5)};
  shader.uniforms.postFeet={value:postFeet};
  shader.fragmentShader='uniform vec4 deckBounds;uniform vec2 postFeet[8];\n'+shader.fragmentShader.replace('#include <map_fragment>',`
   vec3 chips=texture2D(map,vMapUv).rgb;
   vec3 p=cameraPosition-vViewPosition*mat3(viewMatrix);
   vec2 outside=deckBounds.zw-abs(p.xz-deckBounds.xy);
   float setback=min(outside.x,outside.y);
   float inset=smoothstep(.155,.166,setback);
   // Pale limestone nosings, warm sand in the aggregate and a darker
   // vertical return. The riser follows the mesh normal on each flight.
   float up=max(0.,dot(normalize(vNormal),viewMatrix[1].xyz));
   vec3 stone=mix(vec3(.47,.422,.33)+chips*.135,chips*vec3(1.01,.986,.951),inset);
   diffuseColor.rgb*=stone*mix(vec3(1.15,1.02,.94),vec3(1.),up);
   if(setback>.1){
    float joint=1.-smoothstep(.0,.006,abs(setback-.16));
    float nearest=1.;
    for(int i=0;i<8;i++){
     vec2 delta=p.xz-postFeet[i];nearest=min(nearest,dot(delta,delta));
    }
    diffuseColor.rgb*=1.-.23*joint-.48*(1.-smoothstep(.09,.162,sqrt(nearest)));
   }`);
 };
 const unitBox=new T.BoxGeometry(1,1,1); // Geometry transforms are baked, never stretch a downloaded prop.
 const v=new T.Vector3(),q=new T.Quaternion(),s=new T.Vector3(),matrix=new T.Matrix4();
 function add(geometry,material,position=[0,0,0],rotation=[0,0,0],scale=[1,1,1],bucket='static'){
  const g=geometry.clone();q.setFromEuler(new T.Euler(...rotation));matrix.compose(v.set(...position),q,s.set(...scale));g.applyMatrix4(matrix);
  if((material===wall||material===platformWhite)&&material.map){
   // Keep plaster grain at the same scale on a long wall, an end face and a short return.
   const {position,normal,uv}=g.attributes;
   for(let i=0;i<uv.count;i++){
    const x=position.getX(i),y=position.getY(i),z=position.getZ(i);
    uv.setXY(i,(Math.abs(normal.getX(i))>.5?z:x)/1.45,(Math.abs(normal.getY(i))>.5?z:y)/1.45);
   }
  }
  if(satinColours.has(material)){
   const colors=new Float32Array(g.attributes.position.count*3);
   for(let i=0;i<colors.length;i+=3)material.color.toArray(colors,i);
   g.setAttribute('color',new T.BufferAttribute(colors,3));material=satin;
  }
  const key=material.uuid+':'+bucket;if(!batches.has(key))batches.set(key,{material,geometries:[],bucket});batches.get(key).geometries.push(g);return g;
 }
 const box=(m,p,size,rotation)=>add(unitBox,m,p,rotation||[0,0,0],size);
 function panel(m,p,w,h,yaw=0,uvScale=null,bucket='static'){
  if(m.userData.printAspect)[w,h]=fitPrint(w,h,m.userData.printAspect);
  const g=new T.PlaneGeometry(w,h);if(uvScale)rectangleUV(g,w,h,uvScale);const surface=add(g,m,p,[0,yaw,0],[1,1,1],bucket);g.dispose();return surface;
 }
 function uprightBoard({x,z,yaw,width,height,centerY,postHeight},material,paired=false){
  const root=new T.Group();root.position.set(x,0,z);root.rotation.y=yaw;root.updateMatrixWorld(true);
  const pt=(a,b,c)=>new T.Vector3(a,b,c).applyMatrix4(root.matrixWorld).toArray();
  const trim=(m,x,y,z,w,h,d)=>box(m,pt(x,y,z),[w,h,d],[0,yaw,0]);
  const base=centerY-height/2-.06;
  for(const xx of[-width/2+.08,width/2-.08]){
   trim(cap,xx,base/2,0,.07,base,.07);
   trim(steel,xx,base-.024,0,.078,.048,.078);
   trim(frame,xx,.05,0,.078,.10,.078);
  }
  // Inset paper between a pair of extruded channels. A continuous
  // folded return at each edge catches sky light under the canopy.
  trim(paired?noticeBacking:steel,0,centerY,0,width,height,.12);
  for(const side of [-1,1]){
   trim(frame,(width/2+.03)*side,centerY,0,.06,height,.15);
   trim(frame,0,centerY+side*(height/2+.03),0,width+.12,.06,.15);
   trim(steel,0,postHeight+.023,.296*side,width+.40,.046,.048);
  }
  trim(cap,0,postHeight+.021,0,width+.40,.042,.544);
  trim(frame,0,postHeight+.054,0,width+.40,.016,.64);
  if(paired){
   // The machine-side notice at 06:50 has two distinct sheets and a
   // narrow divider. Reuse the two halves of our existing sports print,
   // without stretching the lettering or placing a new leg in the gap.
   const halfWidth=width*.5;
   const [w,h]=fitPrint(halfWidth-.12,height-.075,material.userData.printAspect*.5);
   const sheet=new T.PlaneGeometry(w,h);
   for(const side of [-1,1]){
    trim(boardTrim,0,centerY,.066*side,.076,height,.012);
    for(let i=0;i<2;i++){
     const x=side*(i-.5)*halfWidth;
     trim(boardTrim,x,centerY-.018,.064*side,halfWidth-.13,height-.077,.008);
     const {attributes:{uv}}=add(sheet,material,pt(x,centerY-.018,.074*side),[0,side>0?yaw:yaw+Math.PI,0]);
     for(let j=0;j<uv.count;j++)uv.setX(j,(i+uv.getX(j))*.5);
    }
   }
   sheet.dispose();
  }else{
   panel(material,pt(0,centerY,-.067),width,height,yaw+Math.PI);
   panel(material,pt(0,centerY,.067),width,height,yaw);
  }
 }
 const b=layout.bounds,t=layout.track;
 // All seams share the same coordinates as the pure collider layout.
 const groundGeo=new T.PlaneGeometry(b.width,b.length);rectangleUV(groundGeo,b.width,b.length,3.2);add(groundGeo,concrete,[(b.minX+b.maxX)/2,-.006,(b.minZ+b.maxZ)/2],[-Math.PI/2,0,0]);groundGeo.dispose();
 const fieldGeo=playgroundField(t,t.innerRadius);add(fieldGeo,grass,[0,.003,0]);fieldGeo.dispose();
 const ring=playgroundTrackRing(t,t.outerRadius,t.innerRadius);add(ring,track,[0,.004,0]);ring.dispose();
 for(let lane=0;lane<=t.laneCount;lane++){const r=t.innerRadius+lane*t.laneWidth,g=playgroundTrackRing(t,r+t.lineWidth/2,r-t.lineWidth/2);add(g,lanePaint,[0,.008,0]);g.dispose();}
 // Extend the near straight beyond the tangent, as on the original sprint start.
 const runZ=t.cz-t.straightHalf-t.runout/2;
 const apron=sprintApron(t);add(apron,track,[0,.004,0]);apron.dispose();
 const stripe=new T.PlaneGeometry(t.lineWidth,t.runout);
 for(let lane=0;lane<=t.laneCount;lane++){
  const g=add(stripe,lanePaint,[t.cx-t.outerRadius+lane*t.laneWidth,.008,runZ],[-Math.PI/2,0,0]);
  const {position,uv}=g.attributes;
  for(let i=0;i<uv.count;i++)uv.setXY(i,position.getX(i)/.85,position.getZ(i)/.85);
 }
 stripe.dispose();
 // Broad field markings visible in the reference. No invented sports goal.
 const fieldW=t.innerRadius*1.45,fieldL=t.straightHalf*2+t.innerRadius*1.05;
 for(const x of[-1,1])box(fieldPaint,[t.cx+x*fieldW/2,.007,t.cz],[.065,.004,fieldL]);
 for(const z of[-1,0,1])box(fieldPaint,[t.cx,.007,t.cz+z*fieldL/2],[fieldW,.004,.065]);
 // The field line belongs to the field plane, never a floating white box.
 const centerCircle=new T.RingGeometry(1.36,1.42,64);add(centerCircle,fieldPaint,[t.cx,.009,t.cz],[-Math.PI/2,0,0]);centerCircle.dispose();
 // Painted straight start line on the track. All four lanes retain real width.
 box(white,[t.cx+t.innerRadius+(t.outerRadius-t.innerRadius)/2,.009,t.cz-t.straightHalf*.55],[t.outerRadius-t.innerRadius,.004,.075]);
 for(const gate of [layout.entrance])box(concrete,[b.maxX+.10,-.06,gate.z],[.20,.12,gate.width]);
 const wallSections=layout.colliders.filter(c=>c.id.includes('-wall'));
 const visibleWalls=wallSections.map(w=>w.id.startsWith('playground-east')?{...w,minX:w.minX-.065}:w);
 // The wire continues above the gate. Use the same world-space weave on
 // both returns and the lintel, so no half-diamonds jump at their joints.
 function wireRun(x,z,len,alongZ){
  const g=panel(fence,[x,3.12,z],len,2,alongZ?Math.PI/2:0,null,'fence');
  const {position,uv}=g.attributes;
  for(let i=0;i<uv.count;i++){
   const distance=alongZ?position.getZ(i)-b.minZ:position.getX(i)-b.minX;
   uv.setXY(i,distance/.405,(position.getY(i)-2.12)/.405);
  }
  for(const y of [2.16,4.14])box(steel,[x,y,z],alongZ?[.04,.04,len]:[len,.04,.04]);
 }
 for(const w of visibleWalls){
  box(wall,[(w.minX+w.maxX)/2,1.04,(w.minZ+w.maxZ)/2],[w.maxX-w.minX,2.08,w.maxZ-w.minZ]);
  box(coping,[(w.minX+w.maxX)/2,2.10,(w.minZ+w.maxZ)/2],[w.maxX-w.minX+.055,.10,w.maxZ-w.minZ+.055]);
  // Painted low plinth and recessed panel joints give the perimeter thickness.
  const alongZ=w.maxZ-w.minZ>w.maxX-w.minX;
  box(cap,[(w.minX+w.maxX)/2,.14,(w.minZ+w.maxZ)/2],[w.maxX-w.minX+.022,.28,w.maxZ-w.minZ+.022]);
  const len=alongZ?w.maxZ-w.minZ:w.maxX-w.minX,px=(w.minX+w.maxX)/2,pz=(w.minZ+w.maxZ)/2;
  const panels=Math.ceil(len/3);
  for(let n=1;n<panels;n++){
   const d=(n/panels-.5)*len;
   box(cap,[px+(alongZ?0:d),1.15,pz+(alongZ?d:0)],alongZ?[w.maxX-w.minX+.012,1.78,.018]:[.018,1.78,w.maxZ-w.minZ+.012]);
  }
  wireRun(px,pz,len,alongZ);
  const segments=Math.max(1,Math.ceil(len/1.80));
  for(let i=0;i<=segments;i++)box(steel,[px+(alongZ?0:(i/segments-.5)*len),3.13,pz+(alongZ?(i/segments-.5)*len:0)],[.052,2.14,.052]);
 }
 const gate=layout.entrance;
 const returnWall=visibleWalls.find(w=>w.id==='playground-east-wall-b');
 const lintelX=(returnWall.minX+returnWall.maxX)/2;
 box(coping,[lintelX,2.10,gate.z],[returnWall.maxX-returnWall.minX+.055,.10,gate.width-.055]);
 wireRun(lintelX,gate.z,gate.width,true);
 // 05:10, 08:10 and 09:30 show a single entrance with a divided fixed
 // window to its right. The closed bay remains solid for sight and physics.
 const paneWidth=Math.min(1.72,returnWall.maxZ-gate.maxZ-.24);
 if(paneWidth>.4){
  const z=gate.maxZ+.16+paneWidth/2,x=returnWall.minX;
  const bottom=.59,top=1.94,lightBar=1.60;
  const pane=(m,depth,y,w,h,d,offset=0)=>box(m,[x-depth,y,z+offset],[d,h,w]);
  // The masonry behind the glass already blocks sunlight. Keep the
  // shallow pane out of its shadow map to avoid stripes at low settings.
  const glazing=panel(white,[x-.027,(top+bottom)/2,z],paneWidth-.06,top-bottom-.06,-Math.PI/2,null,'glazing');
  const frost=new T.Color('#bccacb'),skyLight=new T.Color('#9dbec8');
  const {position,color}=glazing.attributes;
  for(let i=0;i<color.count;i++){
   const tint=position.getY(i)>lightBar?skyLight:frost;
   color.setXYZ(i,tint.r,tint.g,tint.b);
  }
  for(const side of [-1,1])pane(steel,.039,(top+bottom)/2,.052,top-bottom,.077,side*(paneWidth-.052)/2);
  for(const y of [top-.026,lightBar,bottom+.026])pane(steel,.039,y,paneWidth-.104,.052,.077);
  pane(frame,.043,(top+lightBar)/2,.033,top-lightBar-.052,.061);
  pane(frame,.043,(bottom+lightBar)/2,.033,lightBar-bottom-.052,.061);
  pane(frame,.074,bottom-.019,paneWidth+.086,.038,.145);
 }
 const platform=fieldPlatform(layout.steps);
 add(platform,platformWhite,[deck.x,0,deck.z]);platform.dispose();
 const poles=new T.InstancedMesh(ownGeo(postGeometry()),wood,8);
 poles.name='playground-capture-posts';poles.castShadow=poles.receiveShadow=true;group.add(poles);
 const postScale=new T.Vector3();
 let displayedPosts=null;
 function setPosts(posts){
  if(displayedPosts===posts||displayedPosts?.length===posts.length&&posts.every((p,i)=>{
   const a=displayedPosts[i];
   return a.id===p.id&&a.x===p.x&&a.y===p.y&&a.z===p.z&&a.height===p.height;
  }))return;
  displayedPosts=posts;poles.count=posts.length;
  for(const foot of postFeet)foot.set(1e3,1e3);
  for(const [index,p] of posts.entries()){
   postFeet[index].set(p.x,p.z);
   matrix.makeRotationY(p.id*2.39996).scale(postScale.set(POST_RADIUS,p.height,POST_RADIUS)).setPosition(p.x,p.y+p.height/2,p.z);
   poles.setMatrixAt(index,matrix);
  }
  poles.instanceMatrix.needsUpdate=true;poles.computeBoundingBox();poles.computeBoundingSphere();
 }
 setPosts(layout.posts);
 // The hover pass draws a single mesh. Use the live instance transform,
 // including the lobby-dependent spacing, without drawing a second pole.
 const selectedPole=new T.Mesh(poles.geometry,wood);
 selectedPole.matrixAutoUpdate=false;
 function postTarget(id){
  const index=displayedPosts.findIndex(p=>p.id===id);
  if(index<0)return null;
  poles.updateWorldMatrix(true,false);
  poles.getMatrixAt(index,selectedPole.matrix);
  selectedPole.matrix.premultiply(poles.matrixWorld);
  return selectedPole;
 }
 const board=layout.board;
 // A backing sheet and the two rails are visible from the running track.
 // All four sockets meet the uprights. Only the opposite face accepts ink.
 const back=board.z-.056,span=board.width/2-.28;
 panel(chalk,[board.x,board.y,back],board.width,board.height,board.yaw+Math.PI);
 for(const dy of [-.39,.39]){
  box(steel,[board.x,board.y+dy,back-.026],[board.width-.06,.040,.038]);
  for(const side of [-1,1]){
   box(frame,[board.x+span*side,board.y+dy,back-.076],[.13,.108,.018]);
   box(steel,[board.x+span*side,board.y+dy,back-.091],[.042,.042,.017]);
  }
 }
 for(const side of [-1,1]){
  const x=board.x+side*span,top=board.y+board.height/2-.025;
  box(boardTrim,[x,top/2,back-.036],[.075,top,.069]);
  box(boardTrim,[x,.035,board.z],[.16,.07,.54]);
  box(steel,[x,.1,back-.036],[.116,.064,.116]);
 }
 box(boardTrim,[board.x,board.y,board.z],[board.width+.10,board.height+.10,.10]);
 panel(chalk,[board.x,board.y,board.z+.056],board.width,board.height,board.yaw);
 if(boardInk){const inkGeo=ownGeo(new T.PlaneGeometry(board.width-.03,board.height-.03)),marks=new T.Mesh(inkGeo,boardInk);
  marks.position.set(board.x,board.y,board.z+board.faceOffset);marks.rotation.y=board.yaw;marks.castShadow=false;group.add(marks);
 }
 const ledge=board.y-board.height/2-.04;
 box(frame,[board.x,ledge,board.z+.10],[board.width+.12,.04,.16]);
 // The chalk and felt eraser sit in the tray, clear of the writing plane.
 const tray=mat('#3e7386',{roughness:.62});
 box(tray,[board.x,ledge+.018,board.z+.176],[board.width+.09,.038,.014]);
 box(felt,[board.x+board.width*.37,ledge+.030,board.z+.113],[.22,.020,.078]);
 box(amber,[board.x+board.width*.37,ledge+.057,board.z+.113],[.214,.035,.074]);
 for(const dx of [-.25,-.13])box(white,[board.x+dx,ledge+.029,board.z+.117],[.089,.018,.017],[0,dx,0]);
 const boardTarget=new T.Mesh(ownGeo(new T.PlaneGeometry(board.width,board.height)),new T.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false}));materials.add(boardTarget.material);boardTarget.name='playground-teacher-writing-board';boardTarget.position.set(board.x,board.y,board.z+board.faceOffset);boardTarget.rotation.y=board.yaw;boardTarget.userData.interaction='board';group.add(boardTarget);referenceObjects.push(boardTarget);
 // The current posters are full 1080×360 or 2172×724 sheets. The ratios
 // of the old cropped previews squeezed the station lettering in particular.
 const print=key=>{const paper=mat('#e5e3db',{map:ownTexture(paintedTexture(key)),roughness:.85});paper.userData.printAspect=3;return paper;};
 const cartPrint=ownTexture(paintedTexture('icecart'));
 const colors=[print('campus'),print('sun'),print('exercise'),print('sports')],rules=print('rules');
 const stationPrint=print('station');
 const originalPrints=colors.map(m=>m.map);
 const postPaint=mat('#475da5',{vertexColors:true}),railPaint=mat('#edc647',{vertexColors:true});
 for(const m of [...machineColors,boardTrim,postPaint,railPaint,tray])surfaceDetail(m,'enamel');
 for(const m of [steel,frame])surfaceDetail(m,'steel');
 surfaceDetail(cap,'stone',.76);
 surfaceDetail(felt,'fabric');
 const upright=ownGeo(mouldedProfile([
  [0,1,1,.42],[.044,1,1,.75],[.068,.92,.91,.86],[.090,.80,.39,.87],
  [.115,.71,.31,.85],[.84,.71,.31,1],[.85,.80,.35,.60],[.86,.88,.38,.93],
  [.985,.88,.38,1],[1,.77,.34,.84]
 ]));
 const rail=ownGeo(mouldedProfile([
  [0,.83,.83,.9],[.005,1,1,1],[.995,1,1,1],[1,.83,.83,.9]
 ]).translate(0,-.5,0).rotateZ(-Math.PI/2));
 const rails=new T.InstancedMesh(rail,railPaint,3);
 const supports=new T.InstancedMesh(upright,postPaint,6);
 for(const mesh of [rails,supports]){mesh.castShadow=mesh.receiveShadow=true;group.add(mesh);}
 function positionPart(mesh,i,x,y,z,w,h,d){
  matrix.makeScale(w,h,d).setPosition(x,y,z);mesh.setMatrixAt(i,matrix);
 }
 let previousVariant=-1;
 function setFieldVariant(seed){
  const variant=(Number(seed)>>>0)%6;
  if(variant===previousVariant)return;
  previousVariant=variant;
  for(const [i,h] of practiceHurdles(variant,layout).entries()){
   positionPart(rails,i,h.x,h.height-.035,h.z,h.width,.07,.07);
   for(let j=0;j<2;j++){
    const x=h.x+(j*2-1)*(h.width/2-.07);
    positionPart(supports,2*i+j,x,.003,h.z,.14,h.height-.073,.32);
   }
  }
  for(const mesh of [rails,supports]){mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();}
  colors[0].map=originalPrints[variant%2?2:0];colors[2].map=originalPrints[variant%2?0:2];
 }
 setFieldVariant(0);
 const noticeBacking=mat('#af6939');satinColours.add(noticeBacking);
 for(const [i,notice] of layout.notices.entries()){
  const paired=notice.id.startsWith('playground-vending-notice-');
  const poster=notice.id==='playground-supply-cover'?stationPrint:paired?rules:colors[i];
  uprightBoard(notice,poster,paired);
 }
 function wallPoster(material,p,width,height,yaw){
  const bottom=.34,top=1.99;
  const [w,h]=fitPrint(width,Math.min(height,top-bottom),material.userData.printAspect);
  p[1]=Math.max(bottom+h/2,Math.min(top-h/2,p[1]));
  return panel(material,p,w,h,yaw);
 }
 const bannerZ=layout.vending[0].z-2.3,station=layout.supplySign;
 wallPoster(print('advance'),[b.minX+.023,1.30,bannerZ],4.55,1.35,Math.PI/2);
 wallPoster(stationPrint,[station.x,station.y,station.z],station.width,station.height,station.yaw);
 for(let i=0;i<12;i++){
  const z=b.minZ+3.2+i*(b.length-6.4)/11;
  if(Math.abs(z-station.z)>station.width/2+2.05&&[layout.entrance].every(g=>z+1.7<g.minZ||z-1.7>g.maxZ+paneWidth+.30)){
   // A single print needs one flat backing, including its two ends. Keep
   // the print entirely on the field wall or entirely on the office wall.
   const bay=visibleWalls.find(w=>w.id.startsWith('playground-east')&&z>=w.minZ&&z<=w.maxZ)
     ||{minX:b.maxX,minZ:OFFICE.minZ-.20,maxZ:CLASSROOM.minZ-.20};
   if(bay.maxZ-bay.minZ>=3.52){
    const center=Math.max(bay.minZ+1.76,Math.min(bay.maxZ-1.76,z));
    wallPoster(colors[i%4],[bay.minX-.014,1.30,center],3.4,1.34,-Math.PI/2);
   }
  }
  if(Math.abs(z+1.1-bannerZ)>3.9)wallPoster(colors[(i+1)%4],[b.minX+.011,1.30,z+1.1],3.2,1.34,Math.PI/2);
 }
 // Keep the poster clear of the pole and its switch when read from the track.
 wallPoster(colors[3],[t.cx-3.45,1.30,b.minZ+.011],5.4,1.8,0);
 // In the view over the stage (06:00), two blue banners flank the
 // board on the far wall. The same prints are used beside the track.
 for(const side of [-1,1]){
  wallPoster(side>0?colors[1]:colors[0],[t.cx+side*b.width*.25,1.26,b.maxZ-.015],5.4,1.5,Math.PI);
 }
 const vendingTargets=new Map();
 const buttonGeometry=ownGeo(new T.LatheGeometry([
  [0,-.021],[.082,-.021],[.082,.003],[.079,.012],[.071,.018],[.052,.020],[0,.020]
 ].map(([x,y])=>new T.Vector2(x,y)),24).rotateX(Math.PI/2));
 const bezel=new T.RingGeometry(.080,.093,24);
 const buttonRed=mat('#d51918',{roughness:.31}),controlBlue=mat('#167fc2',{roughness:.52});
 const label=mat('#ffffff',{map:ownTexture(paintedTexture('unlock'))}),shelf=mat('#ffffff',{map:ownTexture(paintedTexture('vending-shelf')),roughness:.58});
 // The glass, edge occlusion and contents share one opaque draw. The
 // reflection follows the viewer instead of a painted bar over the stock.
 shelf.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
   #ifdef USE_MAP
    vec2 jamb=min(vMapUv,1.-vMapUv)*vec2(.61,1.);
    float clearPane=smoothstep(.0,.036,min(jamb.x,jamb.y));
    vec3 ray=reflect(-geometryViewDir,normal)*mat3(viewMatrix);
    float grazing=pow(1.-clamp(dot(normal,geometryViewDir),0.,1.),3.);
    float horizon=smoothstep(-.17,.05,ray.y);
    outgoingLight*=mix(.58,1.,clearPane);
    outgoingLight+=vec3(.61,.81,1.)*(.012+.045*horizon+.085*grazing);
   #endif
   #include <opaque_fragment>`);
 };
 for(const [i,machine]of layout.vending.entries()){
  const {x,z,yaw,width:w,height:h,depth:d}=machine,root=new T.Group();root.position.set(x,0,z);root.rotation.y=yaw;root.updateMatrixWorld(true);
  const pt=(a,b,c)=>new T.Vector3(a,b,c).applyMatrix4(root.matrixWorld).toArray(),mb=(m,p,dim)=>box(m,pt(...p),dim,[0,yaw,0]);
  const casing=mouldedProfile([
   [.035,w-.03,d-.03,.5],[.054,w,d,.69],[.18,w,d,1],
   [h-.04,w,d,1],[h-.013,w-.018,d-.018,1],[h,w-.068,d-.068,1]
  ],.086);
  add(casing,machineColors[i],[x,0,z],[0,yaw,0]);casing.dispose();
  mb(dark,[0,.035,0],[w-.103,.082,d-.090]);
  mb(dark,[-.105,1.18,d/2+.030],[.66,1.05,.036]);
  for(const n of [-1,1]){
   mb(frame,[-.105+n*.323,1.18,d/2+.052],[.014,1.05,.036]);
   mb(frame,[-.105,1.18+n*.518,d/2+.052],[.632,.014,.036]);
  }
  panel(shelf,pt(-.105,1.18,d/2+.050),.61,1.0,yaw);
  const side=w/2-.155;
  mb(white,[-.135,h/2,d/2+.010],[w-.30,h-.12,.014]);
  mb(controlBlue,[side,h/2,d/2+.031],[.286,h-.09,.045]);
  for(const sx of [-1,1])for(const sy of [-1,1]){
   mb(white,[side+sx*.093,1.19+sy*.110,d/2+.058],[.043,.008,.009]);
   mb(white,[side+sx*.111,1.19+sy*.089,d/2+.058],[.008,.049,.009]);
  }
  mb(white,[side,1.19,d/2+.057],[.195,.194,.016]);
  add(bezel,dark,pt(side,1.19,d/2+.067),[0,yaw,0]);
  panel(label,pt(side,1.345,d/2+.059),.262,.118,yaw);
  const front=vendingPoint(machine,'button'),ground=vendingPoint(machine,'pickup');
  const button=new T.Mesh(buttonGeometry,buttonRed);button.name=machine.id+'-button';button.position.set(front.x,front.y,front.z);button.rotation.y=yaw;group.add(button);
  const pickup=new T.Group();pickup.name=machine.id+'-pickup';pickup.visible=false;pickup.rotation.y=yaw;group.add(pickup);
  vendingTargets.set(machine.id,{machine,button,pickup,front,ground,yaw,models:new Map(),action:null,baseY:0});
  mb(dark,[-.12,.39,d/2+.021],[.63,.19,.014]);
  for(const sign of [-1,1])mb(frame,[-.12+sign*.322,.39,d/2+.043],[.014,.19,.060]);
  mb(frame,[-.12,.485,d/2+.043],[.658,.02,.060]);
  mb(frame,[-.12,.29,d/2+.08],[.68,.042,.16]);
  mb(steel,[-.12,.319,d/2+.151],[.68,.016,.018]);
  for(let slat=0;slat<6;slat++)mb(dark,[-.34+slat*.13,.17,d/2+.032],[.075,.02,.012]);
 }
 bezel.dispose();
 if(includeBackground){
  // Continuous exterior ground prevents the arena looking like a floating box.
  box(concrete,[t.cx,-.14,t.cz],[115,.12,115]);

  // Looking from the timber posts past the blackboard, the tall warm
  // block is on the right, the shorter one just to its left (05:10, 06:00).
  const blocks=fieldBlocks(layout);
  for(const block of blocks){
   if(block[1]<=b.maxZ)continue;
   const tall=block[0]>t.cx;
   block[0]=t.cx-b.width*(tall ? .38 : .20);
   if(tall)block[5]=0;
  }
  const skyline=createCampusSkyline(blocks);
  // In the long 05:10 sightline the inset windows remain distinct.
  // Apply distance haze once, without the indoor fade over it.
  skyline.material.color.set('#fff6ec');
  const shadeBays=skyline.material.onBeforeCompile;
  skyline.material.onBeforeCompile=function(shader,renderer){
   shadeBays.call(this,shader,renderer);
   // The sunlit trim and the shaded returns remain legible behind
   // the fence at 09:00. Fill the masonry without flattening the glass.
   shader.fragmentShader=shader.fragmentShader.replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
    float masonry=smoothstep(.12,.36,diffuseColor.r);
    reflectedLight.indirectDiffuse*=vec3(1.06,1.08,1.1)+.38*masonry;
   `).replace('#include <fog_fragment>',`
    #ifdef USE_FOG
     gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,.23*smoothstep(21.,94.,vFogDepth));
    #endif
    `);
  };
  skyline.material.customProgramCacheKey=()=> 'field-bays-haze';
  ownGeo(skyline.geometry);materials.add(skyline.material);group.add(skyline);
 }
 if(includeSky){
  // The renderer already has a daylight background. An uninitialised
  // sampler would cover it in black, especially above the entrance fence.
  const skyMaterial=new T.MeshBasicMaterial({side:T.BackSide,depthWrite:false,fog:false,toneMapped:false});
  if(typeof document!=='undefined'){
   skyMaterial.visible=false;
   const url=new URL('./assets/materials/track-sky119.webp',import.meta.url);
   skyMaterial.map=ownTexture(new T.TextureLoader().load(url.href,()=>{skyMaterial.visible=true;}));
   skyMaterial.map.colorSpace=T.SRGBColorSpace;
  }
  // Only haze the saturated open sky. The cloud whites in the panorama stay distinct.
  skyMaterial.onBeforeCompile=shader=>{
   shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
    #ifdef USE_MAP
    float clearSky=smoothstep(.04,.46,diffuseColor.g-diffuseColor.r);
    float horizon=1.-smoothstep(.0,.27,abs(vMapUv.y-.50));
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.72,.905,.94),(.031+.38*horizon*horizon)*clearSky);
    #endif`);
  };
  materials.add(skyMaterial);
  const sky=new T.Mesh(ownGeo(new T.SphereGeometry(90,32,16)),skyMaterial);sky.position.set(t.cx,0,t.cz);sky.name='playground-outdoor-sky';sky.renderOrder=-10;group.add(sky);
 }
 unitBox.dispose();
 for(const {material,geometries:parts,bucket}of batches.values()){
  const geometry=ownGeo(mergeGeometries(parts,false));for(const p of parts)p.dispose();
  const mesh=new T.Mesh(geometry,material);mesh.name='playground-batch-'+bucket+'-'+material.uuid.slice(0,6);mesh.castShadow=material!==fence&&bucket!=='glazing';mesh.receiveShadow=mesh.castShadow;geometry.computeBoundingBox();geometry.computeBoundingSphere();group.add(mesh);
 }
 group.userData.layoutEvidence=layout.evidence;group.userData.independentOutdoor=true;
 function updateVending(time,stock){
  for(const [id,entry] of vendingTargets){
   const item=stock[id],action=item?.action??null,age=time-(item?.pressedAt??-100);
   const press=age>=0&&age<.25 ? .027*Math.sin(Math.PI*age/.25) : 0,sin=Math.sin(entry.yaw),cos=Math.cos(entry.yaw);
   entry.button.position.set(entry.front.x-sin*press,entry.front.y,entry.front.z-cos*press);
   if(action!==entry.action){
    entry.pickup.clear();entry.action=action;entry.pickup.visible=Boolean(action);
    if(action){
     if(!entry.models.has(action)){
      const model=createDeskItem(action);model.rotation.set(action==='burger' ? .05 : -1.24,0,-.14);model.updateMatrixWorld(true);
      if(!model.userData.propAsset)model.traverse(o=>{if(o.isMesh)ownGeo(o.geometry);});
      const minY=new T.Box3().setFromObject(model,true).min.y;
      entry.models.set(action,{model,baseY:-minY});
     }
     const {model,baseY}=entry.models.get(action);entry.baseY=baseY;entry.pickup.add(model);
    }
   }
   if(action){
    const t=Math.min(1,Math.max(0,(time-item.droppedAt)/VENDING_FALL_SECONDS)),back=(1-t)*.31;
    entry.pickup.position.set(entry.ground.x-sin*back,entry.ground.y+entry.baseY+.30*(1-t*t),entry.ground.z-cos*back);
   }
  }
 }
 let disposed=false;
 return{group,layout,cartPrint,vendingTargets,postTarget,colliders:layout.colliders,posts:layout.posts,board:layout.board,boardTarget,entrance:layout.entrance,
  floorHeight:(x,z)=>playgroundFloorHeight(x,z,layout),
  update(time,stock={},posts=layout.posts,seed=0){setFieldVariant(seed);if(disposed)return;setPosts(posts);group.userData.lastUpdate=Number.isFinite(time)?time:0;updateVending(group.userData.lastUpdate,stock);},
  diagnostics(){let triangles=0,meshes=0;group.traverse(o=>{if(o.isMesh){meshes++;triangles+=(o.geometry.index?.count||o.geometry.attributes.position.count)/3;}});return{meshes,triangles,foodRulesDefined:false,seats:0,width:layout.bounds.width,length:layout.bounds.length,postCount:poles.count,sportsBars:layout.bars.length};},
  dispose(){if(disposed)return;disposed=true;poles.dispose();rails.dispose();supports.dispose();group.removeFromParent();for(const g of geometries)g.dispose();for(const m of materials)m.dispose();for(const t of textures)t.dispose();group.clear();}
 };
}
