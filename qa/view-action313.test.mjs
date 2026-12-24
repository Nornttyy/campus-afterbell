import test from 'node:test';
import assert from 'node:assert/strict';
import {Group,PerspectiveCamera,Vector3} from '../dist/vendor/three.module.js';
import {createStudentViewPose} from '../dist/student-view279.js';
import {createDeskHands} from '../dist/game-actors.js';
import {createRiggedPalm} from '../dist/student-assets.js';
import {sampleFirstPersonMotion} from '../dist/first-person-view.js';
import {loadGeometry} from './gltf-geometry.mjs';
import {frameCarry,stageCarry} from '../dist/teacher-hand-pose278.js';

const models=await Promise.all(['left','right'].map(s=>loadGeometry('ponytail-hand-'+s+'-v2.glb')));
function seat(ordinary=true){
 const view=createStudentViewPose();
 view.ordinary=ordinary;
 const hands=createDeskHands({studentView:view,createHand:(s,k)=>createRiggedPalm(models[s<0?0:1],s,k)});
 const left=hands.getHand('left').group,right=hands.getHand('right').group;
 const root=new Group();root.add(hands.group);
 let time=0;
 return (slide,action=null,progress=null,bookAmount=0)=>{
  const amount=Math.min(1,Math.max(0,(slide-.19)/.62)),centerZ=-.70+.40*amount;
  const drawer={amount,centerX:0,centerZ,lip:.811,floor:.659,width:.93,depth:.60,
    handle:{slide,y:.741,z:centerZ+.326}};
  hands.update(time+=1/60,{action,carrying:!!action,progress:progress??0,holding:progress!=null,
    eating:progress!=null,freeLook:true,seated:true,drawer,bookAmount});
  root.updateMatrixWorld(true);
  return {left:left.matrixWorld.clone(),right:right.matrixWorld.clone(),pull:view.left,spare:view.right,
    prop:action&&hands.getProp(action).matrixWorld.clone()};
 };
}
const position=m=>new Vector3().setFromMatrixPosition(m);
const axis=m=>new Vector3(0,1,0).transformDirection(m);
const same=(a,b)=>assert.ok(a.elements.every((x,i)=>Math.abs(x-b.elements[i])<1e-6));

test('opening and closing use the same short release at the end of the drawer travel',()=>{
 const pose=seat(),frames=[];
 for(let n=0;n<=30;n++)frames.push(pose(n/30));
 for(let n=25;n<=30;n++)
  assert.ok(position(frames[n].left).distanceTo(position(frames[n-1].left))<.092);
 for(let n=30;n>=24;n--)same(pose(n/30).left,frames[n].left);
 assert.equal(pose(0).pull,false);
});

test('opening with a raised book keeps the right hand on the book and frees just the left',()=>{
 const pose=seat(),book=pose(0,null,null,1);
 for(const slide of [.4,.8,1,.8,.4]){
  const p=pose(slide,null,null,1);
  assert.equal(p.pull,true);
  assert.equal(p.spare,false);
  same(p.right,book.right);
  assert.ok(position(p.left).distanceTo(position(book.left))>.12);
 }
 same(pose(0,null,null,1).left,book.left);
 assert.equal(seat(false)(1,null,null,1).pull,false);
});

test('one can tilt per drink with a quiet spare hand and a reset on cancel',()=>{
 const pose=seat(),first=pose(1,'drink');
 for(let i=0;i<16;i++)pose(1,'drink');
 const rest=pose(1,'drink');
 assert.ok(position(first.prop).x<position(rest.prop).x-.10);
 const middle=pose(1,'drink',.27);
 assert.ok(axis(middle.prop).angleTo(axis(rest.prop))>.6);
 same(middle.prop,pose(1,'drink',.79).prop);
 same(rest.prop,pose(1,'drink',1).prop);
 same(rest.right,middle.right);
 same(rest.prop,pose(1,'drink').prop);
 const mod=seat(false);
 same(mod(1,'drink').prop,mod(1,'drink',.5).prop);
});

test('starting a burger bite no longer jumps across the reticle',()=>{
 const pose=seat(),rest=pose(1,'burger');
 same(rest.prop,pose(1,'burger',0).prop);
 assert.ok(position(pose(1,'burger',.1).prop).x<-.10);
 same(rest.prop,pose(1,'burger',1).prop);
});

test('the teacher carry framing applies to the hand pass only, including on wide screens',()=>{
 for(const aspect of [1,1.6,2.1]){
  const root=new Group(),pass=new Group(),group=new Group(),neck=new Group(),hand=new Group();
  root.add(group);group.add(neck);group.position.set(-.235,.79,-.71);neck.position.y=1.12;
  pass.add(hand);
  const camera=new PerspectiveCamera(50,aspect,.02,80);camera.position.y=2.23;camera.updateMatrixWorld();
  const before=group.position.clone();
  const view=frameCarry({group,actor:{bones:{Neck:neck}}},hand,new Group(),camera,Math.PI,true);
  const restore=stageCarry(view,pass);
  try{
   const face=neck.getWorldPosition(new Vector3()).project(camera);
   assert.ok(face.x<-.17&&face.x>-.71&&Math.abs(face.y)<.42);
   assert.ok(hand.position.x<0&&hand.position.z<0);
  }finally{restore();}
  assert.ok(group.position.equals(before)&&group.parent===root);
 }
});

test('a stop cuts the hand swing within 100 ms without a false stop between position packets',()=>{
 for(const hz of [30,60,120]){
  const p={x:0,z:0,seated:false};
  let m=sampleFirstPersonMotion(null,p,0,true);
  for(let i=1;i<=hz;i++){
   if(i%3===0)p.z+=.12;
   m=sampleFirstPersonMotion(m,p,i/hz,true);
   if(i>=3)assert.ok(m.amount>0);
  }
  const phase=m.phase;
  assert.ok(sampleFirstPersonMotion(m,p,1.1,false).amount>0);
  for(let i=1;i<=hz/10;i++)m=sampleFirstPersonMotion(m,p,1+i/hz,true);
  assert.equal(m.amount,0);
  assert.equal(m.phase,phase);
  p.x+=.04;
  assert.ok(sampleFirstPersonMotion(m,p,1.1+1/hz,true).amount>0);
 }
});
