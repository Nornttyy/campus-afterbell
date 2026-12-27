import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.js';
import {campusScene} from './campus-geometry54-helpers.mjs';
import {createSeatLayout,floorTiles} from '../dist/classroom-layout.js';
import {createUpperFloorView,paperQuestion} from '../dist/upper-floor-view85.js';

test('stone caps and terrazzo share one top surface in every lecture plan',()=>{
 const {campus,dispose}=campusScene();
 try{
  campus.setMap('tiered');
  for(const pattern of ['single','pairs','quads']){
   const layout=createSeatLayout(73,pattern,'tiered');
   campus.setLectureSurface(layout);
   const tiles=floorTiles('tiered',layout);
   const expected=tiles.reduce((sum,t)=>sum+(t.maxX-t.minX)*(t.maxZ-t.minZ),0);
   assert.equal(campus.tiered.children.length,2);
   let covered=0;
   for(const part of campus.tiered.children){
    const pos=part.geometry.getAttribute('position');
    let area=0;
    for(let i=0;i<pos.count;i+=3){
     if(pos.getY(i)!==pos.getY(i+2))continue;
     const x=pos.getX(i),z=pos.getZ(i);
     const twice=(pos.getX(i+2)-x)*(pos.getZ(i+1)-z)-(pos.getX(i+1)-x)*(pos.getZ(i+2)-z);
     assert.ok(twice>0,'no reversed or degenerate treads');
     area+=twice/2;
    }
    assert.ok(area>0,part.name+' contributes a visible horizontal surface');
    covered+=area;
   }
   assert.ok(Math.abs(expected-covered)<.0001,pattern+' has no extra or missing top area');
  }
 }finally{dispose();}
});

test('each exam pen target hits the printed question on the enlarged sheet',()=>{
 const scene=new T.Scene();
 const view=createUpperFloorView({scene,box(){},mat:(color,opts)=>new T.MeshBasicMaterial({color,map:opts?.map??null}),texture:()=>new T.Texture()});
 try{
  view.setMap('exam');
  for(const yaw of [0,Math.PI,.41]){
   const c=Math.cos(yaw),s=Math.sin(yaw);
   const seat={id:0,deskX:1,deskZ:3,yaw};
   const player={seatId:0,x:1-.78*s,z:3-.78*c,seated:true};
   view.setSeats([seat]);scene.updateMatrixWorld(true);
   const sheet=view.target('exam-paper',0);
   for(let hint=0;hint<12;hint++){
    const aim=view.penContact({player,exam:{mode:'paper',hint}});
    const origin=new T.Vector3(player.x-c*aim.x-s*aim.z,1.4,player.z+s*aim.x-c*aim.z);
    const [hit]=new T.Raycaster(origin,new T.Vector3(0,-1,0)).intersectObject(sheet);
    assert.ok(hit);
    assert.equal(paperQuestion(hit.uv.x,hit.uv.y),hint);
   }
  }
 }finally{view.dispose();}
});
