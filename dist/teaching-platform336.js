import * as T from './vendor/three.module.js';

// Relative linear RGB for the different maple boards under the same light.
const stock=[
 [.93,1.08,.82],[.96,1.18,1.01],[.99,1.27,1.15],[1.01,1.34,1.32],
 [.87,.95,.66],[.97,1.16,.93],[.99,1.22,1.11],[.95,1.11,.85]
];
const trim=.038;

// One continuous stepped shell. Rings run around the two sides and the
// student-facing edge. Corner mitres share points instead of crossing boxes.
export function platformGeometry({halfWidth,front,back,tread,height}){
 const positions=[],uv=[],tones=[],indices=[];
 function corner(x,y,z,u,v,shade){
  positions.push(x,y,z);uv.push(u/1.36,v/.68);tones.push(shade,shade,shade);
 }
 function face(){
  const a=positions.length/3;
  indices.push(a,a+1,a+2,a,a+2,a+3);
 }
 // A 3 mm roundover on each exposed riser. A single solid face has no middle joint.
 function edge(offset,base,rise){
  const profile=[[.012,0,.54],[.012,.006,.81],[.012,rise-.023,.82],
   [.012,rise-.019,.59],[.003,rise-.019,.67],[0,rise-.016,.93],
   [0,rise-.004,.98],[.001,rise-.001,1.03],[.004,rise,1]];
  const ring=([inset,y,shade])=>{
   const w=halfWidth+offset-inset,near=front-offset+inset;
   return [[-w,back],[-w,near],[w,near],[w,back]].map(([x,z])=>[x,base+y,z,shade]);
  };
  for(let i=1;i<profile.length;i++){
   const a=ring(profile[i-1]),b=ring(profile[i]);
   for(let j=0;j<3;j++){
    face();
    for(const [x,y,z,shade] of [a[j],b[j],b[j+1],a[j+1]])
     corner(x,y,z,j===1?x:z,y+.31*j,shade);
   }
  }
 }
 if(tread)edge(tread,0,height/2);
 edge(0,tread?height/2:0,tread?height/2:height);
 // Board UVs stay in metres, including the narrow returns of the first step.
 function flat(l,r,a,b,y,side,shift,tone){
  face();
  for(const [x,z] of [[l,a],[l,b],[r,b],[r,a]])
   corner(x,y,z,(side?z:x)+shift,(side?x:z)+.37*shift,tone);
 }
 if(tread){
  const outer=halfWidth+tread-.004,inner=halfWidth-.012;
  flat(-outer,outer,front-tread+.004,front+.012,height/2,false,0,.96);
  for(const sign of [-1,1]){
   const x=sign<0?-outer:inner;
   flat(x,x+outer-inner,front+.012,back,height/2,true,.48,.97);
  }
 }
 // Lay the boards parallel to the chalkboard. Each cut has its own
 // vertices so the colour never interpolates into the adjacent board.
 const w=halfWidth-.004,z0=front+.004;
 const rows=Math.round((back-z0-2*trim)/.17),pitch=(back-z0-2*trim)/rows;
 flat(-w,w,z0,z0+trim,height,false,0,.94);
 flat(-w,w,back-trim,back,height,false,0,.83);
 let seed=336;
 const sample=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 for(let row=0;row<rows;row++){
  const a=z0+trim+row*pitch,b=a+pitch;
  const start=(row%2?.76:.29)+.12*sample();
  let l=-w,last=-1;
  for(let n=0;l<w;n++){
   // Vary cut lengths around a half-lap, keeping short offcuts off the ends.
   let r=-w+start+n*1.02+.16*(sample()-.5);
   if(r>w-.26)r=w;
   let tone=Math.floor(sample()*stock.length);
   if(tone===last)tone=(tone+3)%stock.length;
   last=tone;
   face();
   const flip=sample()<.5;
   for(const [u,v] of [[0,0],[0,1],[1,1],[1,0]]){
    positions.push(u?r:l,height,v?b:a);
    uv.push(flip?1-u:u,v);
    tones.push(...stock[tone]);
   }
   l=r;
  }
 }
 const geometry=new T.BufferGeometry();
 geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
 geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 geometry.setAttribute('color',new T.Float32BufferAttribute(tones,3));
 geometry.setIndex(indices);geometry.computeVertexNormals();
 return geometry;
}

// Cabinet vertices stay in the original unturned fixture space. The landing
// uses the active footprint to anchor its contact shadow after resizing.
export function platformFinish(material,stage,desk,cabinet=false,daylight={value:false},cabinetBase={value:stage.height}){
 const center=new T.Vector2((desk.minX+desk.maxX)/2,(desk.minZ+desk.maxZ)/2);
 const halfSize=new T.Vector2((desk.maxX-desk.minX)/2-.045,(desk.maxZ-desk.minZ)/2-.04);
 const prior=material.onBeforeCompile,key=material.customProgramCacheKey();
 material.onBeforeCompile=function(shader,renderer){
  prior.call(this,shader,renderer);
  shader.uniforms.mapleDay=daylight;
  if(cabinet)shader.uniforms.cabinetBase=cabinetBase;
  shader.uniforms.lecternBox={value:new T.Vector4(center.x,center.y,halfSize.x,halfSize.y)};
  shader.uniforms.landing={value:new T.Vector4(stage.front,stage.back,stage.halfWidth,stage.height)};
  const vary='varying vec3 deckPoint;\n'+(cabinet?'':'varying vec2 boardUv;\n');
  shader.vertexShader=vary+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n deckPoint=position;'+(cabinet?'':' boardUv=uv;'));
  // A clear finish keeps variation between the planks subtle in bright sunlight.
  if(!cabinet)shader.vertexShader='uniform vec4 landing;uniform bool mapleDay;\n'+shader.vertexShader.replace('#include <color_vertex>',`#include <color_vertex>
   if(mapleDay&&position.y>landing.w-.0002&&position.z>landing.x+.004+${trim}-.0001&&position.z<landing.y-${trim}+.0001){
    vColor.rgb=mix(vec3(.966,1.16,.924),vColor.rgb,.86);
   }`);
  shader.fragmentShader=vary+(cabinet?'uniform float cabinetBase;\n':'')+'uniform bool mapleDay;uniform vec4 lecternBox,landing;\n'+shader.fragmentShader
   .replace('#include <map_fragment>',`#include <map_fragment>
    vec2 foot=abs(deckPoint.xz-lecternBox.xy)-lecternBox.zw;
    ${cabinet?`
     // Retain the authored cap. The cream laminate underneath has much
     // finer grain than the varnished maple on top.
     float body=1.-smoothstep(1.077,1.092,deckPoint.y);
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.515,.478,.406),.96*body);
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.689,.467,.182),.74*(1.-body));
     float footY=deckPoint.y-cabinetBase;
     float skirt=1.-smoothstep(.0,.15,footY);
     float apron=smoothstep(.92,1.085,deckPoint.y)*body;
     diffuseColor.rgb*=1.-.32*skirt-.37*apron;
     if(mapleDay){
      // The overhanging cap shelters the panel. Light from the wood falls
      // off quickly just above the small gap between the two feet.
      float side=clamp((deckPoint.z-lecternBox.y)/(2.*lecternBox.w)+.5,0.,1.);
      float base=1.-smoothstep(0.,.046,footY);
      vec3 panel=mix(vec3(.98,.98,.99),vec3(1.19,1.16,1.12),side);
      panel*=mix(vec3(1.),vec3(.87,.75,.57),apron);
      diffuseColor.rgb*=mix(vec3(.94,.91,.84),panel*(1.-.29*base),body);
     }
    `:`
     diffuseColor.rgb=mapleDay?mix(diffuseColor.rgb,vec3(.649,.361,.127),.62):mix(diffuseColor.rgb,vec3(.581,.359,.242),.65);
     // Filter only the four edges of the actual cut. A second repeating
     // seam pattern would cross the colour boundaries at the short ends.
     vec2 span=vec2(1.02,.17);
     vec2 dist=min(boardUv,1.-boardUv)*span;
     vec2 pixel=max(fwidth(boardUv)*span,vec2(.0001));
     vec2 shade=(1.-smoothstep(vec2(0.),pixel+.0017,dist))*min(vec2(1.),.0042/pixel);
     float inset=min(deckPoint.z-landing.x-.004,landing.y-deckPoint.z);
     if(deckPoint.y>landing.w-.0002&&inset>${trim}){
      diffuseColor.rgb*=1.-(mapleDay?.46:.49)*max(shade.x,shade.y);
     }else{
      // Honey-coloured nosing on the tread and along the back wall.
      diffuseColor.rgb*=mapleDay ? vec3(.972,.894,.642) : vec3(.982,.80,.52);
     }
     float footprint=length(max(foot,vec2(0.)));
     float contact=.50*exp(-footprint*31.)+.24*exp(-footprint*5.);
     if(mapleDay){
      // Occlusion is densest at the pedestal and softens away from the window.
      float falloff=length(max(foot-vec2(.015,.01),vec2(0.)));
      float upper=smoothstep(.61,.99,deckPoint.y/landing.w);
      contact=(.53*exp(-falloff*36.)+.26*exp(-footprint*5.))*mix(.18,1.,upper);
      float penumbra=length(max(abs(deckPoint.xz-lecternBox.xy+vec2(.33,.12))-lecternBox.zw,vec2(0.)));
      diffuseColor.rgb*=mix(vec3(1.),vec3(.93,.80,.70),upper*(1.-smoothstep(.0,.58,penumbra)));
     }
     float seam=max(abs(deckPoint.x)-landing.z,landing.x-deckPoint.z);
     float stepShade=(1.-smoothstep(.0,.097,seam))*(1.-smoothstep(.5,.63,deckPoint.y/landing.w));
     float wall=1.-smoothstep(.02,.35,landing.y-deckPoint.z);
     diffuseColor.rgb*=(1.-contact)*(1.-.24*wall)*(1.-.27*stepShade);
    `}`);
 };
 material.customProgramCacheKey=()=>key+(cabinet?'-lectern336':'-stage336');
 return material;
}
