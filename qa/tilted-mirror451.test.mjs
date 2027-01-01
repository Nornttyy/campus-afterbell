import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.js';
import {HALL_BASIN,WASHSTAND_MIRROR,createToiletRoom} from '../dist/toilet-room70.js';
import {blocked,createLayoutContext,createSeatLayout} from '../dist/classroom-layout.js';
import {TEACHER_PROPORTIONS} from '../dist/teacher-proportions73.js';
import {STUDENT_PROPORTIONS} from '../dist/student-proportions73.js';
import {hotpotHelpers} from './hotpot70-helpers.mjs';

const {x,y,z,width,height,tilt}=WASHSTAND_MIRROR;
const approx=(a,b)=>assert.ok(Math.abs(a-b)<1e-5,a+' != '+b);
function build(t){
 const scene=new T.Scene(),tools=hotpotHelpers(scene);
 const room=createToiletRoom(tools);
 t.after(()=>{room.dispose();tools.dispose();});
 scene.updateMatrixWorld(true);
 const camera=new T.PerspectiveCamera(57,16/9,.08,70);
 camera.position.set(10,1.53,z);camera.lookAt(x,1.53,z);
 const glass=scene.getObjectByName('washstand-mirror');
 const body=new T.Group();body.visible=false;scene.add(body);scene.add(camera);
 return {scene,room,glass,mirror:room.mirror,camera,body};
}
function fakeRenderer(){
 const initial={target:'main',face:3,mip:2};
 return {initial,current:initial,autoClear:false,xr:{enabled:true},shadowMap:{autoUpdate:true,needsUpdate:true},
  getRenderTarget(){return this.current.target;},
  getActiveCubeFace(){return this.current.face;},
  getActiveMipmapLevel(){return this.current.mip;},
  setRenderTarget(target,face=0,mip=0){this.current={target,face,mip};}
 };
}

test('6F: a single leaning mirror sits on its feet between the sink and the notice',t=>{
 const {room,scene,glass}=build(t);
 const frame=scene.getObjectByName('washstand-mirror-frame');
 const bounds=o=>new T.Box3().setFromObject(o,true);
 const outer=bounds(frame),pane=bounds(glass),notice=bounds(scene.getObjectByName('washroom-flush-notice'));
 const feet=scene.getObjectsByProperty('name','washstand-mirror-foot');
 assert.equal(scene.getObjectsByProperty('name','washstand-mirror').length,1);
 assert.equal(feet.length,2);
 for(const foot of feet){
  approx(bounds(foot).min.y,0);
  assert.ok(bounds(foot).intersectsBox(outer));
 }
 const lo=glass.localToWorld(new T.Vector3(0,-height/2,0));
 const hi=glass.localToWorld(new T.Vector3(0,height/2,0));
 approx(Math.atan2(hi.x-lo.x,hi.y-lo.y),tilt);
 assert.ok(tilt>0&&tilt<Math.PI/18);
 assert.ok(hi.x>lo.x&&hi.x<HALL_BASIN.maxX);
 assert.ok(outer.containsBox(pane)&&outer.min.z>HALL_BASIN.maxZ&&outer.max.z<notice.min.z);
 // Keep both gaps open, even where the green tile trim and the frame meet.
 assert.ok(outer.min.z-HALL_BASIN.maxZ>=.02&&notice.min.z-outer.max.z>=.03);
 assert.ok(bounds(scene.getObjectByName('washroom-shower')).min.z-notice.max.z>.15);
 assert.ok(outer.min.x>HALL_BASIN.minX&&outer.max.x<=HALL_BASIN.maxX+.003);
 const s=room.solids.find(s=>s.id==='washstand-mirror');
 const ctx=createLayoutContext(createSeatLayout(73,null,'toilet'));
 assert.ok(ctx.furnitureVolumes.some(v=>v.id===s.id));
 for(const obj of [frame,...feet]){
  const b=bounds(obj);
  for(const a of ['X','Y','Z']){
   assert.ok(b.min[a.toLowerCase()]>=s['min'+a]-.003,'solid min '+a);
   assert.ok(b.max[a.toLowerCase()]<=s['max'+a]+.003,'solid max '+a);
  }
 }
 for(const r of [.18,.23]){
  assert.ok(blocked(s.minX-r+.002,z,r,ctx));
  assert.ok(!blocked(s.minX-r-.002,z,r,ctx));
  for(let at=z-.72;at<=z+.72;at+=.02)assert.ok(!blocked(HALL_BASIN.minX-r-.02,at,r,ctx));
 }
});

test('6F: shorter, wider glass covers both roles head to toe at the basin and keeps the near face visible',t=>{
 const {glass}=build(t);
 const normal=glass.getWorldDirection(new T.Vector3());
 const plane=new T.Plane().setFromNormalAndCoplanarPoint(normal,glass.position);
 const aperture=new T.Box3().setFromBufferAttribute(glass.geometry.attributes.position);
 approx(aperture.max.x-aperture.min.x,.62);
 approx(aperture.max.y-aperture.min.y,2.14);
 for(const role of [STUDENT_PROPORTIONS,TEACHER_PROPORTIONS]){
  for(const px of [10.05,11.55]){
   const eye=new T.Vector3(px,role.eyeHeight,z);
   const reflected=eye.clone().addScaledVector(normal,-2*plane.distanceToPoint(eye));
   for(const [py,side] of [[0,0],[role.height,0],[role.eyeHeight,-.45],[role.eyeHeight,.45]]){
    const ray=new T.Line3(reflected,new T.Vector3(px,py,z+side));
    const hit=glass.worldToLocal(plane.intersectLine(ray,new T.Vector3()));
    assert.ok(aperture.containsPoint(new T.Vector3(hit.x,hit.y,0)));
   }
  }
 }
});

test('6F: tilted reflection meets the glass at the same UV for standing, crawling, side and close views',t=>{
 const {mirror,scene,glass,camera,body}=build(t),renderer=fakeRenderer();
 const normal=glass.getWorldDirection(new T.Vector3());
 const plane=new T.Plane().setFromNormalAndCoplanarPoint(normal,glass.position);
 let calls=0,texture=null;
 for(const [dx,dy,dz,aim] of [[2.35,1.53,0,.2],[1.98,2.07,3.1,.42],[3.2,.22,-4.5,-.65],[.38,1.53,.04,.32],[.51,2.07,-.19,.82],[.46,.19,0,-.9]]){
  camera.position.set(x-dx,dy,z+dz);
  camera.lookAt(glass.localToWorld(new T.Vector3(0,aim,0)));
  assert.ok(mirror.prepare(camera,200*calls));
  renderer.render=(world,view)=>{
   calls++;
   assert.equal(world,scene);assert.notEqual(view,camera);
   assert.equal(glass.visible,false);assert.equal(body.visible,true);assert.equal(camera.visible,false);
   assert.ok(!renderer.shadowMap.autoUpdate&&!renderer.shadowMap.needsUpdate&&!renderer.xr.enabled);
   const virtualEye=camera.position.clone().addScaledVector(normal,-2*plane.distanceToPoint(camera.position));
   approx(virtualEye.distanceTo(view.position),0);
   assert.ok(virtualEye.y<dy);
   const map=renderer.current.target.texture;
   if(texture)assert.equal(map,texture);
   texture=map;
   for(const sign of [-1,1]){
    const point=new T.Vector3(.076*sign,aim+.06*sign,0);
    const spot=glass.localToWorld(point.clone());
    const reflected=view.position.clone().lerp(spot,1.7);
    const ndc=reflected.clone().project(view);
    assert.ok(ndc.z>-1&&ndc.z<1);
    approx((ndc.x+1)/2,(.5-point.x/width)*map.repeat.x+map.offset.x);
    approx((ndc.y+1)/2,(.5+point.y/height)*map.repeat.y+map.offset.y);
    assert.ok(spot.clone().addScaledVector(normal,-.01).project(view).z < -1);
   }
  };
  mirror.render(renderer,scene,camera,body);
  assert.equal(glass.visible,true);assert.equal(body.visible,false);assert.equal(camera.visible,true);
  assert.deepEqual(renderer.initial,renderer.current);
 }
 assert.equal(calls,6);
});

test('6F: looking from behind, leaving the floor and hidden actors never expose the local model',t=>{
 const {mirror,room,scene,camera,glass,body}=build(t),renderer=fakeRenderer();
 camera.position.set(x+.3,y,z);camera.lookAt(x,y,z);
 assert.equal(mirror.prepare(camera,10),false);
 camera.position.set(x-1,y,z);camera.lookAt(x,y,z);
 room.group.visible=false;
 assert.equal(mirror.prepare(camera,30),false);
 room.group.visible=true;
 assert.ok(mirror.prepare(camera,50));let calls=0;
 renderer.render=()=>{calls++;assert.equal(body.visible,false);};
 mirror.render(renderer,scene,camera,null);
 mirror.render(renderer,scene,camera,body);
 assert.equal(calls,1);
 assert.equal(body.visible,false);assert.ok(glass.visible);
});

test('6F: culls offscreen, skips duplicate draws, and restores every state if the reflected pass fails',t=>{
 const {room,mirror,scene,glass,camera,body}=build(t),renderer=fakeRenderer();
 camera.lookAt(0,y,z);
 assert.equal(mirror.prepare(camera,100),false);
 assert.equal(glass.material.map,null);
 camera.lookAt(x,y,z);
 assert.ok(mirror.prepare(camera,110,true));
 const peer=new T.Sphere(new T.Vector3(8.36,1.52,z+.5),.54);
 assert.ok(mirror.intersectsSphere(peer));
 assert.ok(!mirror.intersectsSphere(new T.Sphere(new T.Vector3(x+1,y,z),.12)));
 const label=new T.Sprite();label.name='teammate-name';scene.add(label);
 let calls=0,disposed=0;
 renderer.render=()=>{assert.equal(label.visible,false);calls++;const target=renderer.current.target;assert.equal(target.height,640);assert.ok(target.width<=256);
  target.addEventListener('dispose',()=>disposed++);throw Error('test interrupted frame');};
 assert.throws(()=>mirror.render(renderer,scene,camera,body,{mobile:true}),/interrupted frame/);
 assert.deepEqual(renderer.current,renderer.initial);
 assert.equal(label.visible,true);label.material.dispose();
 assert.equal(renderer.autoClear,false);
 assert.ok(renderer.xr.enabled&&renderer.shadowMap.autoUpdate&&renderer.shadowMap.needsUpdate);
 assert.ok(glass.visible&&camera.visible&&!body.visible);
 assert.equal(mirror.intersectsSphere(peer),false);
 assert.equal(mirror.prepare(camera,115,true),false);
 mirror.render(renderer,scene,camera,body);
 assert.equal(calls,1);
 room.dispose();room.dispose();
 assert.equal(disposed,1);assert.equal(mirror.prepare(camera,900),false);
});
