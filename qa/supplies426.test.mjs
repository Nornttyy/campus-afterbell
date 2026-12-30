import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.js';
import {CART,PLAYGROUND_LAYOUT as field,vendingPoint} from '../dist/playground-layout70.js';
import {createPlaygroundRoom} from '../dist/playground-room70.js';
import {looseItemView,mountCooler} from '../dist/field-fixtures116.js';
import {advanceLoose,spawnLoose,coolerPoint} from '../dist/field-items116.js';
import {printedPacket,supplyPacketGeometry} from '../dist/snack-pack111.js';
import {CampusRoom} from '../dist/room-simulation.js';
import {createSoloRound} from '../dist/solo-round.js';
import {createDeskHands} from '../dist/game-actors.js';
import {createStudentViewPose} from '../dist/student-view279.js';

const near=(actual,expected,tol=1e-5)=>assert.ok(Math.abs(actual-expected)<tol,actual+' vs '+expected);
const xyz=p=>new T.Vector3(p.x,p.y,p.z);
const stock=['snack','chips','noodles'];
const roomView=()=>createPlaygroundRoom({includeBackground:false,includeSky:false});
const withField=fn=>{
 const fieldView=roomView();
 try{fn(fieldView);}finally{fieldView.dispose();}
};
function box(m,p,size,rot,parent){
 const mesh=new T.Mesh(new T.BoxGeometry(...size),m);
 mesh.position.set(...p);parent.add(mesh);return mesh;
}
const tools={mat:(color,opts)=>new T.MeshStandardMaterial({color,...opts}),box,
 rounded:(m,p,size,r,rot,parent)=>box(m,p,size,rot,parent),bakeStatic(){}};

test('all three cabinet caps follow the active press and spring back on cancel or completion',()=>withField(view=>{
 let t=0;
 for(const v of field.vending){
  const pt=vendingPoint(v,'button'),entry=view.vendingTargets.get(v.id);
  const move=(dt,p=0,stock={})=>view.update(t+=dt,stock,field.posts,0,p?{id:v.id,progress:p}:null);
  const travel=()=>pt.x-entry.button.position.x;
  move(.2);near(travel(),0);
  move(.08,.08);const halfway=travel();assert.ok(halfway>0);
  move(.15,.23);const pressed=travel();
  assert.ok(pressed>halfway&&pressed<.053);
  for(const [id,e] of view.vendingTargets)if(id!==v.id)near(e.button.position.x,e.front.x);
  near(entry.button.position.y,pt.y);near(entry.button.position.z,pt.z);
  move(.046);assert.ok(travel()>0&&travel()<pressed);
  move(.15);near(travel(),0);
  const delivered={[v.id]:{pressedAt:t}};
  move(.04,0,delivered);near(travel(),pressed);
  move(.12,0,delivered);assert.ok(travel()>0&&travel()<pressed);
  move(.17,0,delivered);near(travel(),0);
  assert.equal(entry.pickup.visible,false,'dispensed items belong to physics, no second copy in the well');
 }
}));

test('a first-person visitor casts on the supply bay without adding a visible or pickable body',()=>withField(view=>{
 const shadow=view.group.getObjectByName('supply-visitor-shadow');
 const cart=field.coolers[1],p={x:cart.x-.72,z:cart.z,yaw:Math.PI/2};
 const update=who=>view.update(5,{},field.posts,0,null,who);
 update(p);assert.ok(shadow.visible&&shadow.castShadow);
 assert.equal(shadow.material.colorWrite,false);assert.equal(shadow.material.depthWrite,false);
 const ray=new T.Raycaster(new T.Vector3(p.x,1,p.z-1),new T.Vector3(0,0,1));
 assert.equal(ray.intersectObject(shadow,true).length,0);
 const before=shadow.matrix.clone();update({...p,x:p.x-.6});assert.ok(!shadow.matrix.equals(before));
 for(const who of [{...p,caught:true},{...p,seated:true},{...p,crouched:true},{x:field.track.cx,z:field.track.cz},null]){
  update(who);assert.equal(shadow.visible,false);
 }
}));

test('the cart shell, lid stop, shelf slots and walking bounds agree on both sides of the field',()=>withField(view=>{
 const round=createSoloRound({map:'playground'});round.start();
 const contents=round.snapshot().coolerSlots;
 assert.deepEqual(contents,[...stock,...stock,...stock]);
 const scene=new T.Group();
 const carts=field.coolers.map((c,i)=>mountCooler(scene,tools,c,i,null,null,view.fieldPackets));
 for(const [id,cart] of field.coolers.entries()){
  if(id){
   Object.assign(round.player,{x:cart.x-.67,z:cart.z,seated:false});
   assert.equal(round.setCoolerOpen(true,3-id),false,'must not open neighbour from either cart');
   assert.ok(round.setCoolerOpen(true,id));assert.ok(round.setCoolerOpen(false,id));
  }
  const v=carts[id],wall=field.colliders.find(o=>o.id===(id?'station-cart-'+id:'ice-cream-cart'));
  near(wall.maxY,CART.rim);near(wall.maxX-wall.minX,CART.depth);near(wall.maxZ-wall.minZ,2*CART.half);
  const openEveryFrame=[];
  for(let frame=0;frame<=30;frame++){
   v.update(stock,true,frame?1/60:0);scene.updateMatrixWorld(true);
   openEveryFrame.push(Math.abs(v.lid.rotation.z));
   if(id===1){
    const lid=new T.Box3().setFromObject(v.lid,true);
    assert.ok(lid.max.z<field.coolers[2].z-CART.half-.004,'first cover must not sweep through the second cart');
   }
  }
  assert.ok(Math.max(...openEveryFrame)>openEveryFrame.at(-1));
  near(openEveryFrame.at(-1),Math.PI+CART.tilt);
  const boxes=[];
  for(const [i,slot] of v.slots.entries()){
   const pt=coolerPoint(3*id+i);
   const bd=new T.Box3().setFromObject(slot,true);boxes.push(bd);
   assert.equal(slot.userData.kind,stock[i]);near(bd.min.y,CART.floor);
   assert.ok(bd.min.x>wall.minX+.023&&bd.max.x<wall.maxX-.023);
   assert.ok(bd.min.z>wall.minZ+.023&&bd.max.z<wall.maxZ-.023);
   const eye=new T.Vector3(cart.x+Math.sin(cart.yaw)*.655,1.53,pt.z);
   const ray=new T.Raycaster(eye,xyz(pt).sub(eye).normalize());
   const [hit]=ray.intersectObject(slot,true),[rim]=ray.intersectObject(v.root,true);
   assert.ok(hit&&(!rim||hit.distance<rim.distance),'visible stock must be reachable '+id+' / '+i);
  }
  for(let i=0;i<3;i++)assert.ok(!boxes[i].intersectsBox(boxes[(i+1)%3]));
  v.update(stock,false,.4);assert.ok(v.slots.every(r=>!r.visible));
 }
}));

test('the two sides of each pouch sample one print without rewriting shared desk UVs',()=>{
 for(const [col,kind] of ['chips','noodles','snack'].entries()){
  const src=printedPacket(kind).children[0].geometry;
  const uv=src.attributes.uv.array.slice(),copy=supplyPacketGeometry(src,kind);
  assert.deepEqual(src.attributes.uv.array,uv);
  assert.deepEqual(src.attributes.position.array,copy.attributes.position.array);
  const orig=src.attributes.uv,b=copy.attributes.uv;
  for(let i=0;i<b.count;i++){
   assert.ok(b.getX(i)>col/3&&b.getX(i)<(1+col)/3);
   near(b.getY(i),orig.getY(i));
  }
  copy.dispose();
 }
});

test('a pickup keeps the item locked to its palm and restores the unmodified classroom wrappers',()=>withField(view=>{
 const hands=createDeskHands({studentView:createStudentViewPose()}),saved=stock.map(k=>hands.getProp(k));
 const update=(t,k)=>{hands.update(t,{action:k,carrying:true,seated:false,freeLook:true,viewPitch:1.05});hands.group.updateMatrixWorld(true);};
 const palm=hands.getHand('left').group;
 const offset=o=>palm.matrixWorld.clone().invert().multiply(o.matrixWorld);
 const allocated=new Set();hands.setSupplyPackets(view.fieldPackets,allocated);
 assert.ok(allocated.size>=3);
 for(const [i,k] of stock.entries()){
  const o=hands.getProp(k);assert.notEqual(o,saved[i]);assert.equal(saved[i].parent,null);
  update(2*i+1,k);update(2*i+1.18,k);
  const a=offset(o),lifted=o.getWorldPosition(new T.Vector3());
  update(2*i+1.84,k);const b=offset(o);
  a.elements.forEach((v,j)=>near(v,b.elements[j],.0002));
  assert.ok(lifted.distanceTo(o.getWorldPosition(new T.Vector3()))>.08);
 }
 hands.setSupplyPackets(null);
 for(const [i,k] of stock.entries())assert.equal(hands.getProp(k),saved[i]);
 const count=allocated.size;
 hands.setSupplyPackets(view.fieldPackets,allocated);assert.equal(allocated.size,count);
 hands.setSupplyPackets(null);
 for(const g of allocated)g.dispose();
}));

test('dispensed curved fruit tips while leaving the well and has a small, range-limited gap target',()=>{
 const r=createSoloRound({map:'playground',seed:24});r.start();
 const v=field.vending[0];Object.assign(r.player,{x:v.x+1,z:v.z,seated:false});
 const fruit=spawnLoose(r,r.player,'banana',null,v);
 const start=xyz(fruit);advanceLoose(r,1/60);const first=new T.Quaternion().fromArray(fruit.rotation);
 for(let i=0;i<11;i++)advanceLoose(r,1/60);
 assert.ok(fruit.x>start.x+.29&&fruit.y<start.y);
 assert.ok(first.angleTo(new T.Quaternion().fromArray(fruit.rotation))>.3);
 for(let i=0;i<95;i++)advanceLoose(r,1/60);
 const scene=new T.Scene(),loose=looseItemView(scene);
 loose.update([fruit],r.map);scene.updateMatrixWorld(true);
 const root=loose.get(fruit.id);
 const check=(lateral,far)=>{
  const ray=new T.Raycaster(xyz(fruit).add(new T.Vector3(lateral,1,0)),new T.Vector3(0,-1,0),0,far);
  return ray.intersectObject(root,false);
 };
 near(check(0,2)[0].distance,1);
 assert.equal(check(.06,2).length,0);assert.equal(check(0,.96).length,0);
 loose.update([fruit],'classroom');assert.notEqual(root,loose.get(fruit.id));
 loose.update([]);assert.equal(loose.get(fruit.id),undefined);
});

test('two visitors cannot take the same packet and only its compartment replenishes',()=>{
 const room=new CampusRoom({code:'426003',map:'playground',seed:17});
 const t=room.join({name:'T'}),a=room.join({name:'A'}),b=room.join({name:'B'});
 room.preference(t,{rolePreference:'teacher'});room.begin(t);
 for(let i=0;i<31;i++)room.tick(1);
 const c=field.coolers[1];
 for(const m of [a,b])Object.assign(m.context.player,{x:c.x-.74,z:c.z,seated:false,seatId:null,captivity:'free',caught:false});
 assert.ok(room.command(a,'setCoolerOpen',[true,1]));
 assert.ok(room.command(a,'takeCoolerItem',[4]));
 assert.equal(room.command(b,'takeCoolerItem',[4]),false);
 for(const m of [t,a,b])assert.deepEqual(room.snapshot(m).coolerSlots.slice(3,6),['snack',null,'noodles']);
 room.tick(2.9);assert.equal(room.snapshot(b).coolerSlots[4],null);
 room.tick(.2);
 const slots=room.snapshot(b).coolerSlots;
 assert.deepEqual(slots.slice(0,3),stock);assert.deepEqual(slots.slice(6,9),stock);
 assert.equal(new Set(slots.slice(3,6)).size,3);assert.ok(slots[4]);
 assert.deepEqual(room.snapshot(a).coolerSlots,slots);
});
