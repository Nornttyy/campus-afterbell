import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.js';
import {createDartPowder} from '../dist/dart-powder454.js';
import {createStaminaVision} from '../dist/stamina-vision55.js';
import {createSmokeEffects} from '../dist/smoke-effects.js';
import {smokeBounds,smokeBlocks} from '../dist/smoke-physics.js';
import {createLayoutContext,createSeatLayout} from '../dist/classroom-layout.js';
import {BUS} from '../dist/bus-layout86.js';
import {dormRoomPoint} from '../dist/dorm-layout70.js';
import {HOTPOT_TABLE_HEIGHT} from '../dist/hotpot-layout70.js';
import {STOCK_LEVEL,catchIngredient,pourPlate} from '../dist/hotpot-rules94.js';

const playing={status:'playing'};
function effects(t){
 const scene=new T.Scene(),fx=createDartPowder(scene);
 t.after(()=>fx.dispose());
 return {emit:fx.emit,advance(dt=0,darts=[]){
  fx.update({...playing,darts},dt);
  const cloud=scene.children[0];
  return cloud?.visible?cloud.geometry.drawRange.count:0;
 },positions:()=>scene.children[0].geometry.getAttribute('position')};
}

test('dart trail keeps the launch through an empty snapshot and closes once at the impact',t=>{
 const fx=effects(t),shot={type:'dart-shot',dartId:4,x:0,y:1,z:0};
 fx.emit(shot);
 assert.equal(fx.advance(.03),0);
 const frame=[{id:4,x:2.1,y:1,z:0}];
 assert.equal(fx.advance(0,frame),62);
 const hit={...shot,type:'dart-hit',x:3};
 fx.emit(hit);const end=fx.advance();
 assert.equal(end,89+46);
 fx.emit(hit);
 assert.equal(fx.advance(0,frame),end);
 for(let i=0;i<7;i++)fx.advance(.08);
 assert.equal(fx.advance(),0);
 // A hit can arrive before a reliable shot event on a slow connection.
 const late=effects(t);
 late.emit(hit);
 assert.equal(late.advance(),46);
 late.emit(shot);late.emit(shot);
 assert.equal(late.advance(),end);
});

test('travel, not packet count, sets the powder density',t=>{
 for(const steps of [1,3,20,120]){
  const fx=effects(t);
  fx.emit({type:'dart-shot',dartId:2,x:0,y:1,z:0});
  let count;
  for(let i=1;i<=steps;i++)count=fx.advance(0,[{id:2,x:2.1*i/steps,y:1,z:0}]);
  assert.equal(count,62);
 }
});

test('a pour and a throw each splash once at the actual stock surface, with different amplitudes',t=>{
 const pot={id:0,x:4,z:2,centreScale:1,nextPiece:0,pieces:[]};
 const r={elapsed:2,hotpots:[pot],_events:[]},plate={ownerId:3,dish:'beef'};
 assert.ok(pourPlate(r,{id:3,x:2,z:2},plate,pot));
 assert.ok(catchIngredient(r,plate,4.36,2.25));
 assert.equal(pot.pieces.length,6);
 assert.equal(r._events.length,2);
 const [pour,thrown]=r._events;
 assert.ok(pour.poured&&pour.x<4&&pour.z===2);
 assert.ok(!thrown.poured&&thrown.x===4.36&&thrown.z===2.25);
 for(const [event,n] of [[pour,11],[thrown,21]]){
  assert.equal(event.y,HOTPOT_TABLE_HEIGHT+STOCK_LEVEL);
  const fx=effects(t);
  fx.emit(event);
  assert.equal(fx.advance(),n);
  let count=n;
  for(let i=0;i<28;i++){
   const positions=fx.positions();
   for(let j=0;j<count;j++)assert.ok(positions.getY(j)>=event.y-1e-5);
   count=fx.advance(.02);
  }
  assert.equal(count,0);
 }
 pot.pieces.length=48;
 assert.equal(catchIngredient(r,plate,4,2),false);
 assert.equal(r._events.length,2);
});

test('using the drone hides the veil without restarting the wave or advancing on pause',t=>{
 const frames=[];
 const view=createStaminaVision({autoClear:true,getDrawingBufferSize:size=>size.set(844,390),
  render(scene){frames.push(scene.children[0].material.uniforms.time.value);}});
 t.after(()=>view.dispose());
 const state={role:'student',...playing,player:{invisible:true}};
 view.render(state,.25);
 view.render({...state,flight:{}},.50);
 view.render({...state,flight:{},paused:true},.125);
 view.render(state,.25);
 view.render({...state,player:{}},.25);
 view.render(state,.125);
 assert.deepEqual(frames,[.25,1,.125]);
});

test('separate bus decks clip the volume, fixed camera and direct view on both sides of the slab',()=>{
 const c=createLayoutContext(createSeatLayout(16,null,'bus'));
 for(const height of [BUS.low,BUS.high]){
  const s={x:3.06,z:-13.28,y:height+.075,radius:2.25};
  const clip=smokeBounds(s,c);
  if(height===BUS.high)assert.equal(clip[5],BUS.high);
  else assert.ok(clip[4]<=BUS.high);
  for(const level of [BUS.low,BUS.high])for(const spatial of [true,false]){
   const a={x:2,y:level+.92,z:s.z},b={...a,x:4};
   assert.equal(smokeBlocks(s,a,b,c,spatial),height===level);
  }
 }
});

test('smoke responds to the correct room switch, an unoccluded torch and the office circuit',t=>{
 let u;
 const fx=createSmokeEffects({getRenderTarget:()=>null,setRenderTarget(){},
  getClearAlpha:()=>1,getClearColor(){},setClearColor(){},clear(){},
  render(scene){const m=scene.children[0]?.material;if(m?.uniforms?.noiseField)u=m.uniforms;}
 },{width:144,height:90,samples:0});
 t.after(()=>fx.dispose());
 const world=new T.Scene(),camera=new T.PerspectiveCamera();
 const cloud={id:3,age:2,remaining:8,radius:2.25,y:.075};
 function read(pos,map,dormLights=0,torch=null,walls=[]){
  fx.update([{...cloud,...pos}],{map,dormLights},torch,{map,walls});
  fx.render(world,camera);
  return u.sky.value.x;
 }
 const room=dormRoomPoint(1,0,2),hall=dormRoomPoint(1,0,-.4);
 const dark=read(room,'dorm');
 assert.ok(dark<.04);
 assert.equal(read(room,'dorm',2),dark);
 assert.ok(read(room,'dorm',1)>.4);
 assert.equal(read(hall,'dorm',15),dark);
 assert.ok(read({x:10,z:-16},'night')>.6);
 assert.ok(read({x:1,z:1},'night')<.04);
 const lamp=new T.SpotLight();
 lamp.position.set(-1,1,1);lamp.target.position.set(1,1,1);
 read({x:1,z:1},'night',0,lamp);
 assert.ok(u.lamp.value.w>0&&u.cone.value.y>u.cone.value.x);
 read({x:1,z:1},'night',0,lamp,[{minX:-.2,maxX:.2,minZ:0,maxZ:2}]);
 assert.equal(u.lamp.value.w,0);
 assert.equal(read(room,'classroom'),1);
 assert.equal(u.lamp.value.w,0);
});
