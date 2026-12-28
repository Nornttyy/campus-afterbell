import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.js';
import {BUS,BUS_SEATS,COACH_CUSHION,COACH_STORAGE,coachSeatAhead} from '../dist/bus-layout86.js';
import {coachFoot,coachPostOffset,coachLockerShell,seatPads} from '../dist/coach-finish93.js';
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

test('both banks leave a continuous aisle, unobstructed stairs and room for the offset foot',()=>{
 const pad=COACH_CUSHION['bus-seat'],mid=(BUS.body.minZ+BUS.body.maxZ)/2;
 const chairs=BUS_SEATS.filter(s=>s.surface==='bus-seat');
 const pitches=[new Set(),new Set()];
 for(const s of chairs){
  const half=Math.max(pad.width,COACH_STORAGE.endWidth)/2;
  const back=s.x-pad.backExtent,front=s.deskX+COACH_STORAGE.depth/2+COACH_STORAGE.faceDepth;
  const near=s.z-half,far=s.z+half;
  assert.ok(Math.abs(s.z-mid)-half>=.70,'room to pass along either edge of the aisle');
  assert.ok(near>BUS.body.minZ+.15&&far<BUS.body.maxZ-.15,'sidewall clearance');
  for(const f of BUS.flights){
   assert.ok(front<f.minX||back>f.maxX||near>f.maxZ||far<f.minZ,'flight clearance '+s.id);
  }
  const offset=coachPostOffset(s.z);
  assert.ok((s.z-mid)*offset>0&&Math.abs(offset)+coachFoot.width/2<pad.width/2);
  const next=coachSeatAhead(s);
  if(next)pitches[s.busDeck].add(Math.round((next.x-s.x)*1000));
 }
 for(const deck of pitches)assert.equal(deck.size,1,'constant pitch along both sides of each deck');
});

test('the steel post is visible below the rolled lip from the opposite side of the aisle',t=>{
 const pad=COACH_CUSHION['bus-seat'],pads=seatPads(pad);
 const fabric=new T.MeshBasicMaterial({side:T.DoubleSide});
 const cushion=[pads.back,pads.piping].map(g=>new T.Mesh(g,fabric));
 t.after(()=>{for(const g of Object.values(pads))g.dispose();fabric.dispose();});
 const mid=(BUS.body.minZ+BUS.body.maxZ)/2;
 for(const s of BUS_SEATS.filter(s=>s.surface==='bus-seat'&&Math.abs(s.z-mid)<1.5)){
  // Cast from the aisle, not through the adjoining chair. The lower half
  // of the post must clear both the padded edge and the cream welt.
  const eye=new T.Vector3(s.z-mid+Math.sign(s.z-mid)*.76,1.12,0);
  const axis=s.z-mid;
  const post=new T.Vector3(coachPostOffset(s.z),(pad.top-pad.thickness)*.39,pad.centerZ+coachFoot.forward);
  const ray=new T.Raycaster(eye,post.clone().sub(eye).normalize(),0,eye.distanceTo(post));
  assert.equal(ray.intersectObjects(cushion).length,0,'post hidden on seat '+s.id);
  assert.ok(Math.abs(axis-post.x)>.70+coachFoot.width/2);
 }
});
