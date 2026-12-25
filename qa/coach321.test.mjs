import test from 'node:test';
import assert from 'node:assert/strict';
import {seatPads} from '../dist/coach-finish93.js';
import {COACH_CUSHION} from '../dist/bus-layout86.js';

const cushion=COACH_CUSHION['bus-seat'];

test('each passenger cushion and its welt close one shell without open edges or doubled faces',()=>{
 const {back,piping,head,lip}=seatPads(cushion);
 for(const pair of [[back,piping],[head,lip]]){
  const edges=new Map();
  for(const g of pair){
   const pos=g.getAttribute('position'),idx=g.getIndex().array;
   const key=i=>[pos.getX(i),pos.getY(i),pos.getZ(i)].join(',');
   for(let i=0;i<idx.length;i+=3){
    for(let j=0;j<3;j++){
     const a=key(idx[i+j]),b=key(idx[i+(j+1)%3]);
     assert.notEqual(a,b);
     const directed=a+'>'+b;
     assert.ok(!edges.has(directed),'duplicate edge '+directed);
     edges.set(directed,b+'>'+a);
    }
   }
   g.dispose();
  }
  for(const reverse of edges.values())assert.ok(edges.has(reverse),'missing edge '+reverse);
 }
});

test('coach upholstery keeps the level sitting plane and full seat width, with the crown behind the passenger',()=>{
 const pads=seatPads(cushion);
 const {position,normal}=pads.back.attributes;
 const close=(a,b)=>Math.abs(a-b)<.0001;
 for(const z of [-.052,.052]){
  for(const x of [-.2,0,.2]){
   const row=[];
   for(let i=0;i<position.count;i++){
    if(close(position.getZ(i),z)&&close(position.getY(i),cushion.top)&&normal.getY(i)>.98)row.push(position.getX(i));
   }
   assert.ok(Math.min(...row)<=x&&Math.max(...row)>=x);
  }
 }
 pads.back.computeBoundingBox();
 const {min,max}=pads.back.boundingBox;
 assert.ok(close(max.x-min.x,cushion.width));
 assert.ok(close(max.z,cushion.centerZ+cushion.depth/2));
 pads.head.computeBoundingBox();
 const head=pads.head.boundingBox;
 assert.ok(head.max.z<-.15&&head.min.y<=max.y&&head.max.y>max.y);
 for(const g of Object.values(pads))g.dispose();
});
