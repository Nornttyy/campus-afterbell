import * as T from './vendor/three.module.js';

// One world-space point cloud for all darts and small splashes. Sample
// travelled distance, not frame count, so a low frame rate leaves no gaps.
export function createDartPowder(scene){
 const limit=640,tracks=new Map(),grains=[];
 let cloud,position,tint,style,seed=719,serial=0;
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 function init(){
  const geometry=new T.BufferGeometry();
  function attribute(name,n){
   const attr=new T.BufferAttribute(new Float32Array(limit*n),n).setUsage(T.DynamicDrawUsage);
   geometry.setAttribute(name,attr);return attr;
  }
  position=attribute('position',3);tint=attribute('tint',3);style=attribute('style',2);
  const material=new T.ShaderMaterial({
   transparent:true,depthWrite:false,toneMapped:false,uniforms:{screenH:{value:720}},
   vertexShader:`uniform float screenH;attribute vec3 tint;attribute vec2 style;
    varying vec4 v;
    void main(){
     vec4 view=modelViewMatrix*vec4(position,1.);
     float d=max(.02,-view.z);
     gl_Position=projectionMatrix*view;
     // Hold the fine green grains a little longer against bright windows.
     float dust=step(tint.r,tint.g);
     float farDust=dust*smoothstep(1.65,4.,d);
     gl_PointSize=clamp(screenH*.5*projectionMatrix[1][1]*style.x*(1.+.15*farDust)/d,mix(1.45,1.1,dust),mix(29.,15.,dust));
     v=vec4(tint,min(1.,style.y*smoothstep(.32,1.12,d)*(1.+.32*farDust)));
    }`,
   fragmentShader:`varying vec4 v;
    void main(){
     vec2 q=gl_PointCoord*2.-1.;
     float s=dot(q,q);
     if(s>=1.)discard;
     gl_FragColor=vec4(v.rgb,v.a*(1.-smoothstep(.09,1.,s)));
    }`
  });
  cloud=new T.Points(geometry,material);
  cloud.name='dart-powder-and-broth';cloud.frustumCulled=false;cloud.renderOrder=3;
  const size=new T.Vector2();
  cloud.onBeforeRender=renderer=>{material.uniforms.screenH.value=renderer.getDrawingBufferSize(size).y;};
  scene.add(cloud);
 }
 function spawn(x,y,z,burst,soup=false,age=0){
  const a=random()*Math.PI*2,speed=(soup?1.36:burst?.94:.48)*(.28+random()*.72),t=random(),soft=!soup&&random()<.23;
  const g={
   x,y,z,vx:Math.sin(a)*speed,vz:Math.cos(a)*speed,vy:soup?.72+random()*1.26:(random()-.28)*speed,
   age,life:soup?.29+random()*.10:(burst?.25:.17)+random()*.15,
   size:soup?.024+random()*.051:soft?.026+random()*.040:.007+random()*.012,soft,soup,
   r:soup?1.:.035+.43*t,g:soup?.28+t*.43:.58+.42*t,b:soup?.045:.045+.16*t
  };
  if(grains.length<limit)grains.push(g);else grains[serial++%limit]=g;
 }
 function trace(id,to){
  const a=tracks.get(id);
  if(!a){tracks.set(id,{x:to.x,y:to.y,z:to.z});return;}
  const dx=to.x-a.x,dy=to.y-a.y,dz=to.z-a.z,len=Math.hypot(dx,dy,dz);
  if(len<.00001)return;
  // A whole short flight can fall between two network snapshots.
  const n=Math.min(145,Math.ceil(len/.034));
  for(let i=0;i<n;i++){
   const u=1-(i+random())*.034/len;
   if(u<0)break;
   spawn(a.x+dx*u,a.y+dy*u,a.z+dz*u,false,false,(1-u)*len/26);
  }
  a.x=to.x;a.y=to.y;a.z=to.z;
 }
 function emit(e){
  if(!e||![e.x,e.y,e.z].every(Number.isFinite))return;
  if(e.type==='dart-shot'){tracks.set(e.dartId,{x:e.x,y:e.y,z:e.z});return;}
  const splash=e.type==='hotpot-splash';
  if(!splash&&e.type!=='dart-hit')return;
  if(!splash){trace(e.dartId,e);tracks.delete(e.dartId);}
  for(let i=0;i<(splash?21:46);i++)spawn(e.x,e.y,e.z,true,splash);
 }
 function clear(){tracks.clear();grains.length=0;if(cloud)cloud.visible=false;}
 function update(state,dt){
  if(!state||state.status!=='playing'){clear();return;}
  for(const dart of state.darts||[])trace(dart.id,dart);
  for(const id of tracks.keys())if(!state.darts?.some(d=>d.id===id))tracks.delete(id);
  if(!grains.length)return;
  if(!cloud)init();
  const step=state.paused?0:Math.min(.08,Math.max(0,dt||0));
  let n=0;
  for(const g of grains){
   g.age+=step;
   const a=g.age/g.life;if(a>=1)continue;
   const t=g.age;
   position.setXYZ(n,g.x+g.vx*t,g.y+g.vy*t-(g.soup?4.905:1.09)*t*t,g.z+g.vz*t);
   tint.setXYZ(n,g.r,g.g,g.b);
   style.setXY(n,g.size*(g.soft?1+a*.58:1-a*.65),(g.soft?.17:.92)*(1-a*a));
   grains[n++]=g;
  }
  grains.length=n;cloud.visible=n>0;cloud.geometry.setDrawRange(0,n);
  if(n)position.needsUpdate=tint.needsUpdate=style.needsUpdate=true;
 }
 function dispose(){clear();if(cloud){cloud.removeFromParent();cloud.material.dispose();cloud.geometry.dispose();cloud=null;}}
 return {update,emit,dispose};
}
