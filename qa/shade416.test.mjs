import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from '../dist/vendor/three.module.js';
import {ALCOVE_ENTRY,ALCOVE_STORAGE,LIFT_ALCOVE,blocked,moveInRoom,createLayoutContext,createSeatLayout,enclosureVolumes,segmentBox} from '../dist/classroom-layout.js';
import {createDayPicture} from '../dist/daylight-picture415.js';
import {createSmokeEffects} from '../dist/smoke-effects.js';
import {campusScene} from './campus-geometry54-helpers.mjs';

function compile(material){
 const shader={...T.ShaderLib.standard,uniforms:{}};
 if(material.isShaderMaterial){
  shader.fragmentShader=material.fragmentShader;
  Object.assign(shader.uniforms,material.uniforms);
 }
 material.onBeforeCompile(shader);
 return shader;
}

test('direct, first-person and composited draws meter the original display colour only once',t=>{
 const picture=createDayPicture(),m=new T.MeshStandardMaterial();
 t.after(()=>m.dispose());
 picture.bindMaterial(m);
 picture.bindMaterial(m);
 const direct=compile(m);
 let resolve,target=null,glass=false;
 const renderer={
  getContext:()=>({getContextAttributes:()=>({antialias:true})}),
  getDrawingBufferSize:v=>v.set(720,450),getRenderTarget:()=>target,
  setRenderTarget:v=>{target=v;},getClearAlpha:()=>1,getClearColor(){},setClearColor(){},
  render(scene){if(!target&&scene.children.length)resolve=scene.children[0].material;}
 };
 const fx=createSmokeEffects(renderer,{dayPicture:picture,glassInView:()=>glass});
 t.after(()=>fx.dispose());
 const world=new T.Scene(),camera=new T.PerspectiveCamera();
 const frame=(quality,day=true)=>fx.render(world,camera,quality,null,day);
 picture.set(1.5,0,1.8);
 frame('low');
 assert.equal(resolve,undefined,'low without glass keeps the single direct draw');
 glass=true;frame('low');
 const output=compile(resolve),u=output.uniforms;
 assert.equal(u.contactStrength.value,0);
 for(const shader of [direct,output]){
  const f=shader.fragmentShader;
  assert.equal(shader.uniforms.dayControls415,u.dayControls415);
  assert.equal(shader.uniforms.dayShade416,u.dayShade416);
  assert.equal(f.match(/uniform float dayShade416/g)?.length,1);
  assert.ok(f.indexOf('#include <colorspace_fragment>')<f.indexOf('float y416='));
  assert.match(f,/#ifdef TONE_MAPPING\s+if\([^{}]+dayShade416/);
  assert.ok(f.includes('if(y416>toe416)'));
 }
 assert.ok(direct.fragmentShader.indexOf('#include <fog_fragment>')<direct.fragmentShader.indexOf('float y416='));
 assert.ok(output.fragmentShader.includes('!fixedAlcove &&'));
 assert.ok(!direct.fragmentShader.includes('fixedAlcove'));
 for(const strength of [0,1.5,1,0]){
  picture.set(.5,strength,0);
  frame('high');
  assert.equal(u.dayShade416.value,strength);
  assert.equal(u.contactStrength.value,.76,'the full physical contact survives every slider position');
 }
 picture.setNight(true);frame('high',false);
 assert.equal(u.contactStrength.value,.52);
 assert.equal(u.dayShade416.value,1);
 assert.deepEqual(u.dayControls415.value.toArray(),[1,1]);
 picture.setNight(false);frame('high');
 assert.equal(u.dayShade416.value,0);
 assert.deepEqual(u.dayControls415.value.toArray(),[.5,0]);
});

test('the open lift recess shades the entire bay at its world coordinates and keeps torch light at night',t=>{
 const {scene,campus,dispose}=campusScene();t.after(dispose);
 const bay=scene.getObjectByName('indoor-lift-alcove');
 const materials=new Set();
 bay.traverse(o=>{
  for(const m of [o.material].flat())if(m?.userData.fixedAlcove)materials.add(m);
 });
 const {wallX,minZ,maxZ,height}=ALCOVE_ENTRY;
 const sun=new T.DirectionalLight(),sky=new T.HemisphereLight();
 const all=Array.from(materials,compile);
 assert.equal(all.length,7);
 for(const shader of all){
  const u=shader.uniforms;
  assert.deepEqual(u.alcoveOpening.value.toArray(),[wallX,minZ,maxZ,height]);
  assert.deepEqual(u.alcoveStand.value.toArray(),[ALCOVE_STORAGE.x,ALCOVE_STORAGE.z,LIFT_ALCOVE.minX]);
  assert.deepEqual(u.alcoveForward.value.toArray(),[Math.sin(ALCOVE_STORAGE.yaw),Math.cos(ALCOVE_STORAGE.yaw)]);
  assert.deepEqual(u.alcoveCasters.value.toArray(),[ALCOVE_STORAGE.roller,ALCOVE_STORAGE.post]);
  assert.ok(shader.fragmentShader.includes('cameraPosition-vViewPosition*mat3(viewMatrix)'));
  assert.ok(shader.fragmentShader.indexOf('if(alcoveDay)')>shader.fragmentShader.indexOf('#include <opaque_fragment>'));
 }
 for(const map of ['classroom','playground','night','toilet','dorm','cleanup']){
  const night=map==='night'||map==='dorm';
  campus.setMap(map);campus.setNight(night);campus.setAlcoveLight(sun,sky,night);
  for(const {uniforms} of all)assert.equal(uniforms.alcoveDay.value,!night);
 }
});

test('the mobile board faces the lift hall and all four casters meet the recess floor',t=>{
 const {scene,dispose}=campusScene();t.after(dispose);
 const rack=scene.getObjectByName('recessed-hall-storage');
 const {x,z,yaw,post,roller,width,bottom,height}=ALCOVE_STORAGE;
 const close=(a,b)=>assert.ok(Math.abs(a-b)<.00001,a+' should equal '+b);
 const bounds=o=>new T.Box3().setFromObject(o,true);
 const face=rack.getObjectByName('whiteboard-enamel');
 const panel=bounds(face);
 const c=Math.cos(yaw),s=Math.sin(yaw);
 close(90-yaw*180/Math.PI,-33);
 close(rack.rotation.y,yaw);
 close((panel.max.x+panel.min.x)/2,x);
 close(panel.max.z-panel.min.z,(width-.066)*Math.abs(s)+.064*Math.abs(c));
 close((panel.max.y+panel.min.y)/2,bottom+height/2);
 const all=bounds(rack);
 assert.ok(all.min.x>LIFT_ALCOVE.minX&&all.max.x<ALCOVE_ENTRY.stopX);
 assert.ok(all.min.z>LIFT_ALCOVE.minZ&&all.max.z<LIFT_ALCOVE.maxZ);
 const positions=new Set(),left=[],right=[];
 const casters=rack.children.filter(c=>c.name==='whiteboard-caster');
 assert.equal(casters.length,4);
 for(const caster of casters){
  const wheel=bounds(caster.getObjectByName('whiteboard-wheel'));
  close(wheel.min.y,0);
  const center=wheel.getCenter(new T.Vector3());
  (center.z>z?left:right).push(center.x);
  const u=(center.x-x)*c-(center.z-z)*s,v=(center.x-x)*s+(center.z-z)*c;
  close(Math.abs(u),post);
  close(Math.abs(v),roller);
  positions.add([Math.sign(u),Math.sign(v)].join(','));
 }
 assert.equal(positions.size,4);
 assert.equal(left.length,2);assert.equal(right.length,2);
 assert.ok(Math.min(...left)>Math.max(...right),'both left wheels are closer to the hall than either right wheel');
});

test('the board and alcove stay unlit by sky haze and self-emission across floor changes',t=>{
 const {scene,campus,dispose}=campusScene();t.after(dispose);
 const rack=scene.getObjectByName('recessed-hall-storage');
 for(const map of ['classroom','night','computer','cleanup','night','classroom']){
  campus.setMap(map);campus.setNight(map==='night');
  const materials=new Set();
  rack.traverse(o=>{if(o.isMesh)materials.add(o.material);});
  assert.equal(materials.size,4);
  scene.getObjectByName('indoor-lift-alcove').traverse(o=>{
   for(const m of [o.material].flat())if(m?.userData.fixedAlcove)materials.add(m);
  });
  assert.equal(materials.size,7);
  for(const m of materials){
   assert.equal(m.userData.fixedAlcove,true);
   assert.equal(m.fog,false);
   assert.equal(m.emissive.getHex(),0);
  }
 }
});

test('the board stops chalk at the panel, tray, brace and feet but leaves open space below it',()=>{
 const {x,z,yaw,post,bottom,height}=ALCOVE_STORAGE;
 const c=Math.cos(yaw),s=Math.sin(yaw);
 const point=(u,v,y)=>({x:x+u*c+v*s,y,z:z-u*s+v*c});
 for(const map of ['classroom','night','computer','toilet','tiered','hotpot','cafeteria','exam','cleanup']){
  const context=createLayoutContext(createSeatLayout(73,null,map),{map});
  for(const volumes of [enclosureVolumes(map),enclosureVolumes(map,context)]){
   const hit=(y,u=0)=>volumes.some(v=>segmentBox(point(u,.45,y),point(u,-.20,y),v)!=null);
   for(const u of [-.8,0,.8])assert.ok(hit(1.35,u),map);
   for(const v of [-.26,.26]){
    assert.ok(!volumes.some(b=>segmentBox(point(-.55,v,1.3),point(.55,v,1.3),b)!=null),map);
   }
   assert.ok(hit(bottom+height/2)&&hit(bottom-.016)&&hit(.42),map);
   assert.ok(hit(.16,post)&&hit(.65,-post),map);
   assert.ok(!volumes.some(b=>segmentBox({x:4.8,z:12.81,y:.64},{x:4.24,z:12.81,y:.64},b)!=null),'old box removed');
   assert.ok(!hit(bottom+height+.1)&&!hit(.23)&&!hit(.63)&&!hit(.64,-.74),map);
  }
 }
});

test('the lift recess has a shallow return only at the right edge facing the corridor',t=>{
 const {scene,campus,dispose}=campusScene();t.after(dispose);
 const {wallX:x,minZ:z,rightWidth:w,rightDepth:d,height}=ALCOVE_ENTRY;
 const bay=scene.getObjectByName('indoor-lift-alcove');
 const jamb=bay.getObjectByName('lift-recess-right-jamb');
 const panels=bay.getObjectByName('lift-recess-right-panels');
 const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-5,a+' should equal '+b);
 const box=new T.Box3().setFromObject(jamb,true);
 close(box.min.x,x-d);close(box.max.x,x);
 close(box.min.z,z);close(box.max.z,z+w);
 close(box.min.y,0);close(box.max.y,height);
 close(LIFT_ALCOVE.minZ,z);close(LIFT_ALCOVE.maxZ-z,3.84);
 const firstWall=(fromX,atZ,y=1.55,sign=-1)=>{
  const ray=new T.Raycaster(new T.Vector3(fromX,y,atZ),new T.Vector3(sign,0,0));
  return ray.intersectObject(bay,true)[0].point.x;
 };
 close(firstWall(x+.35,z+w/2),x);
 close(firstWall(x-d-.04,z+w/2),LIFT_ALCOVE.minX);
 close(firstWall(x+.35,z+w+.10),LIFT_ALCOVE.minX);
 close(firstWall(x-.45,z+w/2,1.55,1),x-d);
 close(firstWall(x-.45,z+w/2,.08,1),x-d-.024);
 const shown=o=>o==null||o.visible&&shown(o.parent);
 for(const map of ['classroom','night','playground','dorm','cleanup','night','classroom']){
  const day=map!=='night'&&map!=='dorm';
  campus.setMap(map);campus.setDaylight(day);
  const open=map!=='playground'&&map!=='dorm';
  assert.equal(shown(jamb),open,map);
  assert.equal(shown(panels),open&&!day,map);
 }
});

test('the thin wall stops movement and items only across its visible front, leaving space behind it',()=>{
 const {wallX:x,minZ:z,rightWidth:w,rightDepth:d}=ALCOVE_ENTRY;
 for(const map of ['classroom','night','computer','toilet','tiered','hotpot','cafeteria','exam','cleanup']){
  const context=createLayoutContext(createSeatLayout(73,null,map),{map});
  for(const volumes of [enclosureVolumes(map),enclosureVolumes(map,context)]){
   const hit=(fromX,toX,atZ)=>volumes.some(v=>segmentBox({x:fromX,y:1.4,z:atZ},{x:toX,y:1.4,z:atZ},v)!=null);
   assert.ok(hit(x+.4,x-.42,z+w/2),map);
   assert.ok(!hit(x-d-.02,x-.60,z+w/2),map);
   assert.ok(!hit(x+.4,x-.42,z+w+.25),map);
  }
  for(const r of [.18,.23]){
   const stop=moveInRoom({x:x+.62,z:z+.28},-1.1,0,r,context);
   assert.ok(stop.x>=x+r-1e-6&&stop.x<x+r+.081,map);
   const through=moveInRoom({x:x+.7,z:z+w+.58},-1.15,0,r,context);
   const behind=moveInRoom(through,0,-(w+.30),r,context);
   assert.ok(Math.abs(behind.x-(x-.45))<1e-5&&Math.abs(behind.z-(z+.28))<1e-5,map);
   assert.equal(blocked(behind.x,behind.z,r,context),false,map);
  }
 }
});

// Check the real triangles bordering the aperture, including the narrow
// strip behind the return that is only visible once a player crawls in.
test('the recess uses sheltered plaster on every inner return and hall paint only on the front',t=>{
 const {scene,dispose}=campusScene();t.after(dispose);
 const bay=scene.getObjectByName('indoor-lift-alcove');
 const walls=[bay,...scene.getObjectsByProperty('name','corridor-extension-inner-wall')];
 const {wallX:x,minZ:lo,maxZ:hi,height:h,rightWidth:w,rightDepth:d}=ALCOVE_ENTRY;
 const mid=(lo+w+hi)/2;
 function surface(origin,dir){
  const ray=new T.Raycaster(new T.Vector3(...origin),new T.Vector3(...dir));
  const hit=ray.intersectObjects(walls,true)[0];
  assert.ok(hit,'missing surface at '+origin);
  const m=hit.object.material;
  return Array.isArray(m)?m[hit.face.materialIndex]:m;
 }
 const dark=surface([x-.5,1.5,mid],[0,1,0]);
 assert.ok(dark.userData.fixedAlcove);
 for(const [origin,dir] of [
  [[x-.08,1.5,mid],[0,1,0]],             // lintel
  [[x-.08,1.5,hi-.30],[0,0,1]],         // left jamb
  [[x-d/2,1.5,lo+w+.3],[0,0,-1]],       // right jamb
  [[x-d-.18,1.5,lo+w/2],[1,0,0]],       // back face of the thin wall
  [[x-(d+.20)/2,1.5,lo+.25],[0,0,-1]]  // strip behind it
 ])assert.equal(surface(origin,dir),dark,'light leak at '+origin);
 const outer=surface([x+.4,1.5,hi+.25],[-1,0,0]);
 assert.notEqual(outer,dark);
 assert.equal(surface([x+.4,1.5,lo+w/2],[-1,0,0]),outer);
 assert.equal(surface([x+.4,h+.25,mid],[-1,0,0]),outer);
 const board=scene.getObjectByName('whiteboard-enamel').material;
 assert.notEqual(board,dark);
 assert.notEqual(board.customProgramCacheKey(),dark.customProgramCacheKey());
 assert.ok(compile(dark).fragmentShader.includes('float depthBay=alcoveOpening.x-alcoveStand.z;'));
 assert.ok(compile(board).fragmentShader.includes('float depthBay=max(0.,alcoveOpening.x-bayP.x);'));
});

test('the floor carries one continuous stone sample and lit penumbra across the actual lift recess opening',t=>{
 const {scene,campus,dispose}=campusScene();t.after(dispose);
 const floors=scene.getObjectsByProperty('name','campus-continuous-floor');
 const {wallX,minZ,maxZ,rightWidth}=ALCOVE_ENTRY, right=minZ+rightWidth;
 function stone(x,z){
  const ray=new T.Raycaster(new T.Vector3(x,.4,z),new T.Vector3(0,-1,0));
  const hit=ray.intersectObjects(floors,false)[0];
  assert.ok(hit?.uv,'missing stone floor');
  assert.ok(hit.uv.distanceTo(new T.Vector2(x/1.6,z/1.6))<1e-5);
  return hit.object.material;
 }
 const z=(right+maxZ)/2;
 const hall=stone(wallX+.01,z),bay=stone(wallX-.01,z);
 assert.notEqual(hall,bay);
 for(const at of [right+.02,maxZ-.02]){
  assert.equal(stone(wallX+.01,at),hall);
  assert.equal(stone(wallX-.01,at),bay);
 }
 const shaders=[hall,bay].map(compile);
 const {recessMouth,recessVisible}=shaders[0].uniforms;
 assert.deepEqual(recessMouth.value.toArray(),[wallX,right,maxZ]);
 for(const {uniforms,fragmentShader:source} of shaders){
  assert.equal(uniforms.recessMouth,recessMouth);
  assert.equal(uniforms.recessVisible,recessVisible);
  const stages=['vec3 localLight421=', 'getDirectionalLightInfo(', '#include <lights_fragment_end>',
   'stone=sampledDiffuseColor.rgb', '#include <opaque_fragment>', 'recessBlend.rgb,recessBlend.a', '#include <tonemapping_fragment>'];
  let previous=-1;
  for(const token of stages){
   const at=source.indexOf(token);
   assert.ok(at>previous,token);
   previous=at;
  }
 }
 for(const map of ['classroom','night','playground','computer','toilet','tiered','hotpot','cafeteria','exam','cleanup','dorm','bus','classroom']){
  campus.setMap(map);
  assert.equal(recessVisible.value,!['playground','dorm','bus'].includes(map),map);
 }
});
