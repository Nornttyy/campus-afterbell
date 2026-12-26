import test from 'node:test';
import assert from 'node:assert/strict';
import {Group,Vector3} from '../dist/vendor/three.module.js';
import {createDeskHands} from '../dist/game-actors.js';
import {createStudentViewPose} from '../dist/student-view279.js';
import {createSeatedHandAlignment} from '../dist/seated-hands188.js';
import {createRiggedPalm,createRiggedStudent,STUDENT_ASSETS} from '../dist/student-assets.js';
import {deskRestSurface} from '../dist/desk-rest189.js';
import {SCHOOL_PEN} from '../dist/pen-motion.js';
import {loadGeometry} from './gltf-geometry.mjs';
import {fittedStudent} from './fitted-student199.mjs';

const drawer={amount:1,centerX:0,centerZ:-.3,lip:.811,floor:.659,width:.93,depth:.60,handle:{slide:1,y:.741,z:.026}};
const assets=await Promise.all(['left','right'].map(side=>loadGeometry('ponytail-hand-'+side+'-v2.glb')));
const V=(...a)=>new Vector3(...a);
function make(view=createStudentViewPose(),personal=false){
 const hands=createDeskHands({studentView:view,createHand:(s,k)=>createRiggedPalm(assets[s<0?0:1],s,k),
  gripForItem:id=>personal&&id==='chips'?{left:{position:[2,-1,3],rotation:[-4,2,0],joints:{Index1:[0,4,0]}},
   prop:{position:[-1,2,0],rotation:[1,0,2],scale:1.01}}:null});
 const anchor=new Group();anchor.add(hands.group);
 const align=createSeatedHandAlignment(hands);
 function update(t,action,use=false,progress=0,extra={}){
  hands.update(t,{action:action||'snack',carrying:Boolean(action),seated:true,drawer,freeLook:true,
   holding:use,eating:use&&action!=='phone',progress,...extra});
  anchor.updateMatrixWorld(true);
 }
 return {hands,anchor,view,align,update,left:hands.getHand('left').group,right:hands.getHand('right').group};
}
const relative=(a,b)=>a.matrixWorld.clone().invert().multiply(b.matrixWorld);
// Compare against the same fitted sockets, before drawer or bite motion.
// The offline preview rig without a view uses the legacy per-item rotations.
const mountOnly=()=>({...createStudentViewPose(),apply(){}});
function same(a,b,label){assert.ok(a.elements.every((x,i)=>Math.abs(x-b.elements[i])<1e-6),label);}

test('seated drawer contacts survive alignment without rotating the can sideways or changing custom grips',()=>{
 const A=make(createStudentViewPose(),true),B=make(mountOnly(),true);
 const {hands,left,right,view,align}=A;
 A.update(0,null);
 const spare=right.matrixWorld.clone();
 let time=0;
 for(const kind of ['drink','snack','chips','noodles','gum','phone','burger','banana','lunch']){
  for(const use of [false,true]){
   time+=.25;
   A.update(time,kind,use,.34);B.update(time,kind,use,.34);
   const prop=hands.getProp(kind);
   assert.ok(view.left&&view.right&&right.parent.visible,kind);
   const never=()=>{throw Error('spectator wrist overrode a drawer hand')};
   assert.ok(align.apply({getHand:never},prop,'left',{view}));
   same(relative(left,prop),relative(B.left,B.hands.getProp(kind)),kind+' changed the grip');
   same(spare,right.matrixWorld,kind+' moved the free hand');
   const pos=prop.getWorldPosition(V());
   assert.ok(pos.x<0&&pos.z<0&&pos.y<-.30,kind);
   if(kind==='drink')assert.ok(V(0,1,0).transformDirection(prop.matrixWorld).y>.8);
   if(['phone','chips','snack','noodles','gum'].includes(kind)){
    assert.ok(V(0,0,1).transformDirection(prop.matrixWorld).dot(pos.normalize().negate())>.80,kind+' front');
    assert.ok(V(0,1,0).transformDirection(prop.matrixWorld).z<-.78,kind+' upside down');
   }
   align.restore();
  }
 }
});

test('five small bites follow action progress, drinking stays held, releasing and closing clear the pose',()=>{
 const {update,hands,right,view}=make();
 for(const [i,kind] of ['chips','drink','burger'].entries()){
  const prop=hands.getProp(kind);
  const heights=[];let spare,grip;
  for(let n=0;n<=100;n++){
   update(3*i+n/50,kind,true,n/100);
   const left=hands.getHand('left').group;
   spare??=right.matrixWorld.clone();grip??=relative(left,prop);
   same(right.matrixWorld,spare,'right hand shifted');same(relative(left,prop),grip,'loose prop');
   heights.push(prop.getWorldPosition(V()).y);
  }
  const travel=Math.max(...heights)-Math.min(...heights);
  if(kind==='drink')assert.ok(travel<1e-6);
  else{
   assert.ok(Math.abs(travel-.052)<1e-6,kind+' actual vertical travel '+travel);
   assert.equal(heights.filter((y,j,a)=>y>a[j-1]&&y>a[j+1]).length,5);
  }
 }
 update(10,'chips',false,0,{seated:false,drawer:null});assert.ok(!view.left&&!view.right);
 update(11,'chips',true,.3,{seated:false,drawer:null});assert.ok(view.left&&!view.right);
 update(12,'chips',false,0,{seated:false,drawer:null});assert.ok(!view.left&&!view.right);
 update(13,null,false,0,{drawer:{...drawer,amount:0,handle:{slide:0}}});assert.ok(!view.left&&!view.right);
 for(const kind of ['ink','pen','hotpotBite']){
  update(14,kind);
  assert.equal(view.left,kind!=='pen',kind+' drawer wrist');
  assert.ok(!view.right);
 }
 update(15,null);assert.ok(view.left&&view.right);
 update(16,null,false,0,{caught:true});assert.ok(!view.left&&!view.right);
});

for(const [variant,{file}] of Object.entries(STUDENT_ASSETS))test(variant+' writing exposes the shaft and stays on the same nib path on rotated desks',async t=>{
 const actor=createRiggedStudent(await fittedStudent(file,variant),{variant,seated:true,metric:true});
 t.after(()=>actor.dispose());
 const {hands,view,align,update,anchor}=make();
 const pen=actor.group.getObjectByName('school-writing-pen'),prop=hands.getProp('pen');
 actor.group.position.set(-1,.4,2);actor.group.rotation.y=1.32;
 anchor.position.copy(actor.group.position);anchor.position.y+=1.43;
 anchor.rotation.y=actor.group.rotation.y+Math.PI;
 actor.setMood('writing');actor.setMotion({seated:true,penWriting:true,heldAction:'pen',carrying:true,restDesk:deskRestSurface('classroom')});
 for(let n=0;n<36;n++){
  actor.update(n/30);update(n/30,'pen',false,0,{drawer:null,penWriting:true});
  if(n<20)continue;
  actor.group.updateMatrixWorld(true);const before=prop.matrixWorld.clone();
  align.apply(actor,prop,'right',{pen,view});anchor.updateMatrixWorld(true);
  const tip=o=>o.localToWorld(V(0,SCHOOL_PEN.tipY,0));
  assert.ok(tip(prop).distanceTo(tip(pen))<.001);
  const shaft=V(0,1,0).transformDirection(relative(anchor,prop));
  assert.ok(shaft.x>.34&&shaft.y>.74,'obscured pen');
  const wrist=hands.getHand('right').group.getObjectByName('mixamorigRightHand');
  const offset=anchor.worldToLocal(wrist.getWorldPosition(V())).sub(anchor.worldToLocal(prop.getWorldPosition(V())));
  assert.ok(offset.x>.035&&offset.y<.005&&offset.z>.021,'wrist folded over the cap');
  align.restore();anchor.updateMatrixWorld(true);same(prop.matrixWorld,before,'alignment accumulated');
 }
});

test('the index stays on the moving pull in both directions and lets go on the first closed frame',()=>{
 const {hands,update,view}=make();
 const finger=hands.getHand('left');
 let t=1;
 for(const slide of [0,.10,.22,.41,.64,.80,.95,1,.94,.78,.55,.36,.18,.04,0]){
  const u=Math.min(1,Math.max(0,(slide-.19)/.62)),amount=u*u*(3-2*u);
  const centerZ=-.70+.40*amount,handle={slide,y:.741,z:centerZ+.326};
  update(t+=1/20,null,false,0,{drawer:{...drawer,amount,centerZ,handle}});
  assert.equal(view.left,slide>0);
  if(slide>0&&slide<.81){
   const tip=finger.group.localToWorld(finger.indexTip());
   assert.ok(tip.distanceTo(V(-.035,handle.y-1.43,handle.z))<.001,slide+' missed the pull');
  }
 }
 assert.equal(hands.getDebug().drawerBlend,0);
});

test('on foot the authored walk is unchanged, only the left hand takes the bite',async()=>{
 const {createHandAnimationRuntime}=await import('../dist/hand-animation-runtime59.js');
 const {PUBLISHED_HAND_ANIMATIONS}=await import('../dist/published-hand-animations61.js');
 const runtime=createHandAnimationRuntime({fallbackDocument:PUBLISHED_HAND_ANIMATIONS,
   bodyRelativeStanding:true,storage:null,eventTarget:null});
 const A=make(),B=make(mountOnly());
 try{
  for(let i=0;i<80;i++){
   const t=i/30,eating=i>=16&&i<64;
   const params={role:'student',character:'ponytail',seated:false,drawer:null,movement:1,walkPhase:t*4.1,
    freeLook:true,foodItem:true,action:'chips',carrying:true,eating,holding:eating};
   params.animationPose=runtime.sample(params,t);
   for(const rig of [A,B])rig.update(t,'chips',eating,eating?(i-16)/60:0,params);
   same(A.right.matrixWorld,B.right.matrixWorld,'free hand lost the walk');
   assert.equal(A.view.left,eating);assert.equal(A.view.right,false);
   if(!eating)same(A.left.matrixWorld,B.left.matrixWorld,'walk pose changed');
   same(relative(A.left,A.hands.getProp('chips')),relative(B.left,B.hands.getProp('chips')),'grip changed');
  }
 }finally{runtime.dispose();}
});
