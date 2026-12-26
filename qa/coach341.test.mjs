import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.js';
import {BUS,BUS_DECK_SLABS,BUS_SEATS,COACH_CUSHION,COACH_STORAGE,coachStorageFor} from '../dist/bus-layout86.js';
import {seatPads,coachLockerShell} from '../dist/coach-finish93.js';
import {mountSchoolRadio} from '../dist/radio-model93.js';
import {broadcastScale,reachesRadio} from '../dist/campus-radio93.js';

test('the pulsing speaker clears the rear window header and only responds on the lower deck',()=>{
 const root=new T.Group();
 const radio=mountSchoolRadio(root,{
  mat:()=>new T.MeshBasicMaterial(),
  rounded:(m,p,d,r,rotation,parent)=>{
   const body=new T.Mesh(new T.BoxGeometry(...d),m);
   body.position.fromArray(p);parent.add(body);
  }
 });
 radio.update({radioCorner:0},'bus');
 const {x,z}=BUS.speaker;
 const overhead=BUS_DECK_SLABS.find(b=>b.minX<=x&&b.maxX>=x&&b.minZ<=z&&b.maxZ>=z);
 const speaker=root.getObjectByName('wall-radio');
 speaker.scale.setScalar(broadcastScale(-1).height);
 root.updateMatrixWorld(true);
 const bounds=new T.Box3().setFromObject(speaker);
 assert.ok(bounds.max.y<overhead.minY-.008-.171);
 assert.ok(bounds.min.y>BUS.low+COACH_CUSHION['bus-seat'].headTop);
 assert.equal(reachesRadio('bus',{x,z:z+1.5,busDeck:0}),true);
 assert.equal(reachesRadio('bus',{x,z:z+1.5,busDeck:1}),false);
 radio.dispose();
});

test('the raised lockers clear the cushion and the cushion rests on its pedestal',()=>{
 const seat=COACH_CUSHION['bus-seat'],pads=seatPads(seat);
 pads.back.computeBoundingBox();
 assert.ok(Math.abs(pads.back.boundingBox.min.y-(seat.top-seat.thickness))<1e-5);
 const box=coachLockerShell(COACH_STORAGE,0);
 box.computeBoundingBox();
 assert.ok(box.boundingBox.min.y>seat.top);
 for(const g of [...Object.values(pads),box])g.dispose();
});

test('all four upper trays terminate beneath the tabletop and leave their neighbours clear',()=>{
 const table=BUS.table,seats=BUS_SEATS.filter(s=>s.surface==='bus-table');
 assert.equal(seats.length,4);
 const boxes=seats.map(s=>{
  const {width,depth,inset,top,bottom}=coachStorageFor(s);
  assert.equal(top+table.thickness,table.top);
  const center=new T.Vector3(s.deskX-inset*Math.sin(s.yaw),.5*(bottom+top),s.deskZ-inset*Math.cos(s.yaw));
  const size=Math.abs(Math.sin(s.yaw))>.5?[depth,width]:[width,depth];
  return new T.Box3().setFromCenterAndSize(center,new T.Vector3(size[0],top-bottom,size[1]));
 });
 for(let i=0;i<boxes.length;i++)for(let j=0;j<i;j++)assert.ok(!boxes[i].intersectsBox(boxes[j]));
});
