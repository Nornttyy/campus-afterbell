import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.js';
import {COACH_CUSHION,COACH_STORAGE} from '../dist/bus-layout86.js';
import {coachFoot,coachLockerShell,seatPads} from '../dist/coach-finish93.js';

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
