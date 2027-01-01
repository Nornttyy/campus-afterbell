import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.js';
import {HALL_BASIN,HALL_MIRROR,HALL_MIRROR_SILL,createToiletRoom} from '../dist/toilet-room70.js';
import {BUS_RESTROOM} from '../dist/bus-layout86.js';
import {blocked,createLayoutContext,createSeatLayout} from '../dist/classroom-layout.js';
import {hotpotHelpers} from './hotpot70-helpers.mjs';

const {x,y,z,width,height}=HALL_MIRROR;
const approx=(a,b)=>assert.ok(Math.abs(a-b)<1e-5,a+' != '+b);
function build(t,coach=false){
 const scene=new T.Scene(),tools=hotpotHelpers(scene);
 const room=createToiletRoom({...tools,...(coach?{plan:BUS_RESTROOM,standaloneFloor:false}:{})});
 t.after(()=>{room.dispose();tools.dispose();});
 scene.updateMatrixWorld(true);
 const camera=new T.PerspectiveCamera(57,16/9,.08,70);
 camera.position.set(10,1.53,z);camera.lookAt(x,1.53,z);
 const glass=scene.getObjectByName('washroom-hall-mirror');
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

test('6F: mirror, offset notice and basin do not overlap. The physical lip stops both roles short of the glass',t=>{
 const {scene,glass}=build(t);
 const sill=scene.getObjectByName('washroom-mirror-sill');
 const s=HALL_MIRROR_SILL,bounds=new T.Box3().setFromObject(sill);
 for(const axis of ['X','Y','Z']){
  approx(bounds.min[axis.toLowerCase()],s['min'+axis]);
  approx(bounds.max[axis.toLowerCase()],s['max'+axis]);
 }
 const outer=new T.Box3().setFromObject(scene.getObjectByName('washroom-mirror-frame'));
 const sign=new T.Box3().setFromObject(scene.getObjectByName('corridor-washstand'));
 assert.ok(outer.min.z>sign.max.z&&sign.max.z>HALL_BASIN.maxZ);
 assert.ok(outer.max.z<4.69);
 assert.ok(outer.min.x>=s.minX-.001&&outer.max.x<=HALL_BASIN.maxX+.001);
 assert.equal(glass.geometry.attributes.uv.getX(0),1);
 assert.ok(scene.getObjectByName('washroom-mirror-rail'));
 const context=createLayoutContext(createSeatLayout(73,null,'toilet'));
 for(const r of [.18,.23]){
  assert.ok(blocked(s.minX-r+.003,z,r,context));
  assert.ok(!blocked(s.minX-r-.003,z,r,context));
  assert.ok(x-(s.minX-r)>.68);
 }
 const coach=build(t,true);
 assert.ok(!coach.glass&&!coach.mirror&&!BUS_RESTROOM.solids.some(p=>p.id===s.id));
});

test('6F: reflected rays meet the same spot on the glass straight on, at either end and at arm’s length',t=>{
 const {mirror,scene,glass,camera,body}=build(t),renderer=fakeRenderer();
 let calls=0,texture=null;
 for(const [dx,dy,dz] of [[2.35,1.53,0],[1.98,2.07,3.1],[3.2,.22,-4.5],[.38,1.53,.73],[.51,2.07,-.6]]){
  camera.position.set(x-dx,dy,z+dz);camera.lookAt(x,1.76,z+dz*.52);
  assert.ok(mirror.prepare(camera,200*calls));
  renderer.render=(world,view)=>{
   calls++;
   assert.equal(world,scene);assert.notEqual(view,camera);
   assert.equal(glass.visible,false);assert.equal(body.visible,true);assert.equal(camera.visible,false);
   assert.ok(!renderer.shadowMap.autoUpdate&&!renderer.shadowMap.needsUpdate&&!renderer.xr.enabled);
   approx(view.position.x,x+dx);
   assert.equal(view.position.y,dy);approx(view.position.z,z+dz);
   const map=renderer.current.target.texture;
   if(texture)assert.equal(map,texture);
   texture=map;
   for(const sign of [-1,1]){
    const spot=new T.Vector3(x,1.76+.052*sign,z+dz*.35+.09*sign);
    const reflected=view.position.clone().lerp(spot,1.6);
    const ndc=reflected.clone().project(view);
    assert.ok(ndc.z>-1&&ndc.z<1);
    approx((ndc.x+1)/2,(.5-(spot.z-z)/width)*map.repeat.x+map.offset.x);
    approx((ndc.y+1)/2,(.5+(spot.y-y)/height)*map.repeat.y+map.offset.y);
   }
   assert.ok(new T.Vector3(x+.01,y,z).project(view).z < -1);
  };
  mirror.render(renderer,scene,camera,body);
  assert.equal(glass.visible,true);assert.equal(body.visible,false);assert.equal(camera.visible,true);
  assert.deepEqual(renderer.initial,renderer.current);
 }
 assert.equal(calls,5);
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
 renderer.render=()=>{assert.equal(label.visible,false);calls++;const target=renderer.current.target;assert.equal(target.width,512);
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
