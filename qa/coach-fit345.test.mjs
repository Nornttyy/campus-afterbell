import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.js';
import {BUS_SEATS,COACH_CUSHION,COACH_STORAGE,coachSeatAhead} from '../dist/bus-layout86.js';
import {coachLockerShell,seatPads} from '../dist/coach-finish93.js';
import {createExcursionRoad} from '../dist/excursion-road91.js';

test('both locker cheeks meet the next seat inside the upholstery for every row pitch',()=>{
 const mat=new T.MeshBasicMaterial({side:T.DoubleSide});
 const pads=seatPads(COACH_CUSHION['bus-seat']);
 const seat=new T.Mesh(pads.back,mat);
 const {bottom,top,width,depth}=COACH_STORAGE;
 const gaps=new Set(BUS_SEATS.filter(s=>s.surface==='bus-seat'&&coachSeatAhead(s))
  .map(s=>Math.round((coachSeatAhead(s).x-s.deskX)*1000)/1000));
 assert.ok(gaps.size>1);
 for(const gap of gaps){
  const shell=new T.Mesh(coachLockerShell(COACH_STORAGE,0,gap),mat);
  shell.position.z=-gap;shell.updateMatrixWorld();
  for(const side of [-1,1])for(let j=0;j<=10;j++){
   const y=bottom+.015+(top-bottom-.03)*j/10;
   const ray=new T.Raycaster(new T.Vector3(side*(width/2-.019),y,-1),new T.Vector3(0,0,1));
   const face=ray.intersectObject(shell),foam=ray.intersectObject(seat);
   assert.ok(Math.abs(face[0].point.z+gap+depth/2)<.001,'hinge face stayed put');
   const end=face.at(-1).point.z;
   assert.ok(foam[0].point.z<end && end<foam.at(-1).point.z,'continuous seat mount');
  }
  shell.geometry.dispose();
 }
 for(const part of Object.values(pads))part.dispose();
 mat.dispose();
});

test('street foliage stays within the pool and outside the arrival platform',()=>{
 const root=new T.Group(),road=createExcursionRoad(root);
 const matrix=new T.Matrix4(),center=new T.Vector3();
 for(let seed=0;seed<18;seed++){
  const stop=seed*80;
  road.update(stop,seed,stop);
  for(const section of root.children){
   const foliage=section.getObjectByName('road-foliage');
   assert.ok(foliage.count<=foliage.instanceMatrix.count);
   for(let i=0;i<foliage.count;i++){
    foliage.getMatrixAt(i,matrix);
    center.setFromMatrixPosition(matrix).add(section.position);
    assert.ok(center.z<-8||center.z>12.55||center.x<stop-8.8||center.x>stop+15.7);
   }
  }
 }
 road.dispose();
});
