import test from 'node:test';
import assert from 'node:assert/strict';
import {Group,Vector3,Mesh,BoxGeometry,Color,PerspectiveCamera} from '../dist/vendor/three.module.js';
import {createDeskHands} from '../dist/game-actors.js';
import {createStudentViewPose} from '../dist/student-view279.js';
import {createSeatedHandAlignment} from '../dist/seated-hands188.js';
import {createRiggedPalm,createRiggedStudent,STUDENT_ASSETS} from '../dist/student-assets.js';
import {deskRestSurface} from '../dist/desk-rest189.js';
import {SCHOOL_PEN} from '../dist/pen-motion.js';
import {loadGeometry} from './gltf-geometry.mjs';
import {fittedStudent} from './fitted-student199.mjs';

import {createItemOutline} from '../dist/item-outline.js';
import {thirdPersonPenTime} from '../dist/study-motion64.js';
import {TEXTBOOK,bookSpineHeight,writingPageY} from '../dist/study-book58.js';
import {handSamplingRig} from './whole-palm-geometry54.mjs';

const V=(...a)=>new Vector3(...a);
const assets=await Promise.all(['left','right'].map(side=>loadGeometry('ponytail-hand-'+side+'-v2.glb')));
test('only the red selection draws the rim, green covers follow visible hands and cannot leak into a later frame',()=>{
 let target=null,pass=0;
 const masks=[],camera=new PerspectiveCamera(),bg=new Color(0x334466);
 const renderer={
  autoClear:true,getRenderTarget:()=>target,setRenderTarget:t=>target=t,
  getSize:s=>s.set(640,360),getClearAlpha:()=>.75,getClearColor:c=>c.copy(bg),
  setClearColor:c=>bg.set(c),clear(){},
  render(scene){
   pass++;
   if(!target)return;
   const list=[];
   scene.traverseVisible(o=>{if(o.isMesh)list.push(o);});
   masks.push(list);
  }
 };
 const outline=createItemOutline(renderer);
 const book=new Mesh(new BoxGeometry()),parent=new Group(),root=new Group();
 const hand=createRiggedPalm(assets[0],-1,1.38);
 root.add(parent);parent.add(hand.group);hand.setCurl(.65);
 const draw=()=>{root.updateMatrixWorld(true);outline.render(camera,root);};
 draw();assert.equal(pass,0);
 outline.select(book);draw();
 const [selection,...cover]=masks[0];
 assert.ok(cover.length>0);
 assert.equal(selection.material.color.getHex(),0xff0000);
 const mesh=cover.find(o=>o.isSkinnedMesh);
 assert.ok(mesh&&mesh.material.depthTest);
 assert.equal(mesh.material.color.getHex(),0x00ff00);
 const old=mesh.matrixWorld.clone();
 parent.position.x+=.14;draw();
 assert.ok(masks[1].includes(mesh));
 assert.ok(Math.abs(mesh.matrixWorld.elements[12]-old.elements[12]-.14)<1e-6);
 parent.visible=false;draw();assert.deepEqual(masks[2],[selection]);
 parent.visible=true;outline.render(camera);assert.deepEqual(masks[3],[selection]);
 assert.equal(pass,8);assert.equal(target,null);assert.equal(renderer.autoClear,true);
 assert.equal(bg.getHex(),0x334466);
 outline.dispose();book.geometry.dispose();book.material.dispose();
});

test('a seated flick starts on the diagonal, turns clockwise, catches and repeats independently of walking',()=>{
 const angle=t=>thirdPersonPenTime(t,true)*Math.PI*2/1.6;
 const start=angle(0);
 assert.ok(start>.65&&start<.95);
 assert.equal(angle(.08),start);
 assert.ok(angle(.315)<-.96);
 assert.ok(angle(.49)<-4);
 assert.ok(Math.cos(angle(.66)-start)>.999999);
 assert.ok(Math.abs(angle(.94)-angle(.22))<1e-10);
 assert.equal(thirdPersonPenTime(1.9,false),1.6);
});

// Independent check against all weighted skin vertices of the shipped palms.
function barrelGap(rig,hand,pen){
 const toPen=pen.matrixWorld.clone().invert().multiply(hand.matrixWorld);
 const gaps={};
 for(const name of Object.keys(rig.groups)){
  let gap=Infinity;
  for(const p of rig.points(name)){
   p.applyMatrix4(toPen);
   if(Math.abs(p.y)>.082)continue;
   gap=Math.min(gap,Math.hypot(p.x,p.z)-(p.y<-.016?SCHOOL_PEN.gripRadius:.0094));
  }
  gaps[name]=gap;
 }
 return gaps;
}

test('sitting at a desk plants open hands, then closes both without sliding the wrists or leaking into workshop mode',async t=>{
 const actor=createRiggedStudent(await fittedStudent(STUDENT_ASSETS.boy.file,'boy'),{variant:'boy',seated:true,metric:true});
 const view=createStudentViewPose(),hands=createDeskHands({studentView:view,
  createHand:(s,k)=>createRiggedPalm(assets[s<0?0:1],s,k)});
 t.after(()=>{actor.dispose();hands.dispose?.();});
 const anchor=new Group(),alignment=createSeatedHandAlignment(hands);
 anchor.add(hands.group);anchor.position.y=1.43;anchor.rotation.y=Math.PI;
 actor.setMood('listening');
 actor.setMotion({seated:true,restDesk:deskRestSurface('classroom')});
 actor.update(0);actor.group.updateMatrixWorld(true);
 hands.update(0,{seated:true,carrying:false,freeLook:true});anchor.updateMatrixWorld(true);
 const pads=[V(),V(),V(),V()];
 function sample(open,ordinary=true){
  view.seatOpen=open;view.ordinary=ordinary;
  assert.ok(alignment.apply(actor,null,'left',{view,rest:true}));
  anchor.updateMatrixWorld(true);
  assert.ok(alignment.samplePads(pads));
  const result=[0,2].map(i=>({reach:pads[i].distanceTo(pads[i+1]),wrist:pads[i+1].clone().setY(0)}));
  alignment.restore();anchor.updateMatrixWorld(true);
  return result;
 }
 const start=sample(1),middle=sample(.5),end=sample(0);
 for(const i of [0,1]){
  assert.ok(start[i].reach>middle[i].reach&&middle[i].reach>end[i].reach);
  assert.ok(start[i].reach-end[i].reach>.025);
  assert.ok(start[i].wrist.distanceTo(end[i].wrist)<.001);
 }
 assert.deepEqual(sample(1,false),sample(0,false));
});

for(const [variant,{file}] of Object.entries(STUDENT_ASSETS))test(variant+' supports the page while spinning, writing and catching again on a turned desk',async t=>{
 const actor=createRiggedStudent(await fittedStudent(file,variant),{variant,seated:true,metric:true});
 const view=createStudentViewPose(),hands=createDeskHands({studentView:view,
  createHand:(s,k)=>createRiggedPalm(assets[s<0?0:1],s,k)});
 t.after(()=>{actor.dispose();hands.dispose?.();});
 const anchor=new Group(),sheet=new Group(),alignment=createSeatedHandAlignment(hands);
 actor.group.position.set(2.86,.46,-1.49);actor.group.rotation.y=1.14;
 actor.group.updateMatrixWorld(true);
 anchor.add(hands.group);anchor.position.copy(actor.group.position);anchor.position.y+=1.43;
 anchor.rotation.y=actor.group.rotation.y+Math.PI;
 const camera=new PerspectiveCamera(56,16/9,.01,10);
 camera.rotation.x=-.62;anchor.add(camera);
 sheet.rotation.set(Math.PI/2,actor.group.rotation.y,0,'YXZ');
 sheet.position.set(0,bookSpineHeight(Math.PI/2),TEXTBOOK.flatSeatDistance).applyMatrix4(actor.group.matrixWorld);
 sheet.updateMatrixWorld(true);
 const pen=actor.group.getObjectByName('school-writing-pen'),prop=hands.getProp('pen');
 const left=hands.getHand('left'),right=hands.getHand('right');
 const rightSkin=handSamplingRig(right,{side:'Right',samples:10000});
 const leftSkin=handSamplingRig(left,{side:'Left',samples:10000});
 const local=actor.group.matrixWorld.clone().invert();
 const joints=[];hands.group.traverse(o=>{if(o.isBone)joints.push(o);});
 let support,axis,spin=0,previous;
 for(let n=0;n<153;n++){
  const writing=n>=50&&n<143;
  actor.setMood(writing?'writing':'pen');
  actor.setMotion({seated:true,penWriting:writing,penTwirling:!writing,heldAction:'pen',
   carrying:true,restDesk:deskRestSurface('classroom')});
  actor.update(n/60);actor.group.updateMatrixWorld(true);
  hands.update(n/60,{action:'pen',carrying:true,seated:true,freeLook:true,penWriting:writing});
  anchor.updateMatrixWorld(true);
  const original=joints.map(b=>b.quaternion.clone());
  const before=[left.group,right.group,prop].map(o=>o.matrixWorld.clone());
  assert.ok(alignment.apply(actor,prop,'right',{pen,twirling:!writing,view,sheet}));
  anchor.updateMatrixWorld(true);
  const palm=left.group.matrixWorld;
  support??=palm.clone();
  assert.ok(palm.elements.every((x,i)=>Math.abs(x-support.elements[i])<.00001),'free hand moved between modes');
  if(!n){
   const pts=Object.keys(leftSkin.groups).flatMap(k=>leftSkin.points(k)).map(p=>p.applyMatrix4(palm).applyMatrix4(local));
   const page=pts.filter(p=>p.z>=TEXTBOOK.flatSeatDistance);
   assert.ok(Math.abs(Math.min(...page.map(p=>p.y-writingPageY(p.x))))<.002);
   assert.ok(pts.every(p=>p.y>.873&&p.x>0),'rest hand crosses the desk or the spine');
  }
  const gap=barrelGap(rightSkin,right.group,prop);
  assert.ok(Math.min(...Object.values(gap))>-.002,'barrel entered the hand '+n);
  if(writing){
   const nib=o=>o.localToWorld(V(0,SCHOOL_PEN.tipY,0));
   assert.ok(nib(prop).distanceTo(nib(pen))<.001);
   assert.ok(Math.max(gap.Thumb,gap.Index)<.0025,'lost pinch '+n);
   const shaft=prop.getWorldPosition(V()).project(camera).sub(nib(prop).project(camera));
   const degrees=Math.atan2(shaft.y,shaft.x*camera.aspect)*180/Math.PI;
   assert.ok(degrees>29&&degrees<36,'pen projected at '+degrees+' degrees');
  }else{
   const direction=V(0,1,0).transformDirection(prop.matrixWorld);
   assert.ok(direction.dot(V(0,1,0).transformDirection(pen.matrixWorld))>.99999);
   assert.ok(prop.getWorldPosition(V()).distanceTo(pen.getWorldPosition(V()))<.001);
   assert.ok(V(1,0,0).transformDirection(prop.matrixWorld).dot(V(1,0,0).transformDirection(pen.matrixWorld))>.99999);
   assert.ok(Math.min(gap.Index,gap.Middle,gap.Thumb)<.002,'lost support '+n);
   const wrist=right.group.getWorldPosition(V());
   if(axis&&n<50){
    spin+=axis.angleTo(direction);
    assert.ok(wrist.distanceTo(previous)<.032,'wrist snapped mid-spin');
   }
   axis=direction;previous=wrist;
  }
  alignment.restore();anchor.updateMatrixWorld(true);
  for(const [i,joint] of joints.entries())assert.ok(joint.quaternion.equals(original[i]),'finger pose leaked');
  for(const [i,o] of [left.group,right.group,prop].entries())assert.ok(o.matrixWorld.equals(before[i]));
 }
 assert.ok(spin>6.20&&spin<6.4,'incomplete turn');
});
