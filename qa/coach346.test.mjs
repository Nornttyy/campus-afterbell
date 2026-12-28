import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.js';
import {BUS_SEATS,coachSeatAhead,COACH_CUSHION,COACH_STORAGE} from '../dist/bus-layout86.js';
import {coachFoot,coachLockerShell,coachLinerCenter,seatPads} from '../dist/coach-finish93.js';

const pad=COACH_CUSHION['bus-seat'];

test('the passenger pad carries its thickness to the front and leaves the pedestal below the hip plane',t=>{
 const mats=new T.MeshBasicMaterial({side:T.DoubleSide});
 const pads=seatPads(pad);
 t.after(()=>{mats.dispose();for(const g of Object.values(pads))g.dispose();});
 const seat=[pads.back,pads.piping].map(g=>new T.Mesh(g,mats));
 const tip=pad.centerZ+pad.depth/2;
 const down=new T.Vector3(0,-1,0);
 for(const x of [-.268,.113,.268]){
  for(const z of [.037,tip-.022]){
   const hits=new T.Raycaster(new T.Vector3(x,.7,z),down).intersectObjects(seat);
   assert.ok(hits.length>=2,'seat top and underside present');
   assert.ok(Math.abs(hits[0].point.y-pad.top)<.004);
   assert.ok(hits[0].point.y-hits.at(-1).point.y>pad.width*.178);
  }
 }
 assert.ok(pad.top-pad.thickness>.17);
 assert.ok(coachFoot.length<pad.depth&&coachFoot.width<pad.width*.20);
 pads.head.computeBoundingBox();
 const head=pads.head.boundingBox;
 assert.ok(Math.abs(head.max.y-pad.headTop)<.009);
 assert.ok(head.max.x-head.min.x>pad.width*.55&&head.max.x-head.min.x<pad.width*.63);
});

test('both cabinet reveals clear the front leaf and return to full depth at the shelf',t=>{
 const mat=new T.MeshBasicMaterial({side:T.DoubleSide});
 const {width,depth,shelf,top,endDepth}=COACH_STORAGE;
 const y=(top+shelf)/2,half=width/2;
 const forward=new T.Vector3(0,0,1);
 t.after(()=>mat.dispose());
 for(const [cut,gap] of [[endDepth,0],[0,.61]]){
  const shell=new T.Mesh(coachLockerShell(COACH_STORAGE,cut,gap),mat);
  t.after(()=>shell.geometry.dispose());
  for(const side of [-1,1]){
   const sample=offset=>new T.Raycaster(new T.Vector3(side*(half-offset),y,-.5),forward).intersectObject(shell);
   const face=sample(.012),clear=sample(.0225);
   assert.ok(Math.abs(face[0].point.z+depth/2)<.001,'narrow rim lies on hinge plane');
   assert.ok(clear[0].point.z+depth/2>.012,'front leaf does not overlap the rim');
   assert.ok(clear[0].point.z+depth/2<.035,'return meets shelf');
   assert.equal(sample(.032).length,0,'centre remains open');
  }
 }
});

test('the lower and upper locker liners hide the reclined back without shortening the folding tray',t=>{
 const pads=seatPads(pad);
 const {depth,bottom,shelf,top,width}=COACH_STORAGE;
 const forward=new T.Vector3(0,0,1);
 const material=new T.MeshBasicMaterial({side:T.DoubleSide});
 const shell=new T.Mesh(pads.back,material);
 t.after(()=>{for(const g of Object.values(pads))g.dispose();material.dispose();});
 assert.ok(coachFoot.forward+coachFoot.length*.5<pad.depth*.5);
 assert.ok((top-bottom)/pad.headTop>.39);
 for(const seat of BUS_SEATS.filter(s=>s.surface==='bus-seat')){
  const reach=seat.deskX-seat.x-depth*.5;
  assert.ok(reach-(top-shelf)>.39,'open leaf stays forward of the knee');
  const front=coachSeatAhead(seat);
  if(!front)continue;
  const gap=front.x-seat.deskX;
  const liner=coachLinerCenter(depth,gap);
  assert.ok(liner-.014>.025,'preserves the space behind the stored item');
  for(const x of [0,.20,width/2-.031])for(const y of [shelf+.02,(top+shelf)/2,top-.016]){
   const foam=new T.Raycaster(new T.Vector3(x,y,-1),forward).intersectObject(shell);
   assert.ok(foam.length>0);
   assert.ok(liner+.014<gap+foam[0].point.z,'no orange fabric through the inner back panel');
  }
 }
});
