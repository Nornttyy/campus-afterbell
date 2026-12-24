import test from 'node:test';
import assert from 'node:assert/strict';
import {Group,Matrix4,Vector3} from '../dist/vendor/three.module.js';
import {createRiggedPalm,createRiggedStudent,STUDENT_ASSETS} from '../dist/student-assets.js';
import {createDeskHands} from '../dist/game-actors.js';
import {createSeatedHandAlignment} from '../dist/seated-hands188.js';
import {BOOK_COVER_FACE,BOOK_PAPER_FACE,TEXTBOOK,bookSpineHeight} from '../dist/study-book58.js';
import {deskRestSurface} from '../dist/desk-rest189.js';
import {fittedStudent} from './fitted-student199.mjs';
import {loadGeometry} from './gltf-geometry.mjs';

// Measure the rendered skin independently of the cached contact solver.
function skin(group,match){
 const samples=[];
 group.traverse(mesh=>{
  if(!mesh.isSkinnedMesh)return;
  const {skinIndex,skinWeight}=mesh.geometry.attributes;
  const indices=mesh.geometry.index?new Set(mesh.geometry.index.array):Array.from({length:skinIndex.count},(_,i)=>i);
  for(const i of indices){
   let k=0;
   for(let j=1;j<4;j++)if(skinWeight.getComponent(i,j)>skinWeight.getComponent(i,k))k=j;
   const name=mesh.skeleton.bones[skinIndex.getComponent(i,k)].name.replace(/^mixamorig[:_]?/,'');
   if(match.test(name))samples.push({mesh,i,name});
  }
 });
 assert.ok(samples.length);
 return matrix=>samples.map(({mesh,i,name})=>({
  name,p:mesh.getVertexPosition(i,new Vector3()).applyMatrix4(mesh.matrixWorld).applyMatrix4(matrix)
 }));
}
const sides=['Left','Right'];
const assets=await Promise.all(['left','right'].map(side=>loadGeometry('ponytail-hand-'+side+'-v2.glb')));
for(const [variant,{file}] of Object.entries(STUDENT_ASSETS))test(variant+' seated sleeve, book, right pen pivot and alternating key contacts',async t=>{
 const actor=createRiggedStudent(await fittedStudent(file,variant),{variant,seated:true,metric:true});
 const hands=createDeskHands({createHand:(sign,scale)=>createRiggedPalm(assets[sign<0?0:1],sign,scale)});
 t.after(()=>{actor.dispose();hands.dispose?.();});
 const alignment=createSeatedHandAlignment(hands),book=new Group(),desk=deskRestSurface('classroom');
 const keys={top:.894,reach:.562};
 const sleeve=skin(actor.group,/^(Left|Right)ForeArm(?:Twist)?$/);
 const fingers=Object.fromEntries(sides.map(s=>[s,skin(hands.getHand(s.toLowerCase()).group,/Hand/)]));
 const pen=actor.group.getObjectByName('school-writing-pen'),view=hands.getProp('pen');
 actor.group.position.set(-1.2,.46,2.4);actor.group.rotation.y=Math.PI/2;actor.group.updateMatrixWorld(true);
 const local=actor.group.matrixWorld.clone().invert();
 book.rotation.set(TEXTBOOK.readingTilt,Math.PI/2,0,'YXZ');
 book.position.set(0,bookSpineHeight(TEXTBOOK.readingTilt),TEXTBOOK.seatDistance).applyMatrix4(actor.group.matrixWorld);
 book.updateMatrixWorld(true);actor.setStudyBook(book);
 // Turn the first-person camera relative to the chair.
 hands.group.position.set(-1.2,1.82,2.4);hands.group.rotation.set(-.45,-1.42,0,'YXZ');
 let time=0;
 function pose(mood,frames){
  const twirling=mood==='pen',typing=mood==='computer',writing=mood==='writing',carrying=twirling||writing;
  actor.setMood(mood);
  actor.setMotion({seated:true,carrying,heldAction:carrying?'pen':null,penTwirling:twirling,penWriting:writing,
   restDesk:typing?deskRestSurface('computer'):desk,keyRow:typing?keys:null});
  for(let n=0;n<frames;n++)actor.update(time+=1/30);
  hands.update(time,{action:carrying?'pen':'snack',carrying,freeLook:true,seated:true,penTwirling:twirling,
   penWriting:writing,computer:typing,typing,bookAmount:Number(mood==='reading')});
  actor.group.updateMatrixWorld(true);hands.group.updateMatrixWorld(true);
  assert.ok(alignment.apply(actor,view,'right',typing?null:{
   twirling,pen:carrying?pen:null,book:mood==='reading'?book:null
  }));
  hands.group.updateMatrixWorld(true);
 }
 for(const mood of ['resting','reading']){
  pose(mood,32);
  for(const side of sides){
   const onDesk=sleeve(local).filter(({name,p})=>name.startsWith(side)&&p.z>.356&&Math.abs(p.x)<.60);
   assert.ok(onDesk.length&&onDesk.every(({p})=>p.y>desk.top-.003),mood+' '+side+' sleeve below desk');
   if(mood==='reading'){
    const sign=side==='Left'?1:-1;
    const inv=book.matrixWorld.clone().multiply(new Matrix4().makeRotationY(sign*TEXTBOOK.leafYaw)).invert();
    const contacts=fingers[side](inv).filter(({name,p})=>name.endsWith('3')&&p.x*sign<TEXTBOOK.leafWidth-.003&&p.y>0);
    const front=Math.max(...contacts.filter(v=>v.name.includes('Thumb')).map(v=>v.p.z));
    const back=Math.min(...contacts.filter(v=>!v.name.includes('Thumb')).map(v=>v.p.z));
    assert.ok(Math.abs(front+BOOK_PAPER_FACE)<.004,side+' thumb '+front);
    assert.ok(Math.abs(back-BOOK_COVER_FACE)<.004,side+' cover '+back);
   }
  }
  alignment.restore();
 }
 const direction=new Vector3(0,1,0);
 let axis;
 let spin=0;
 for(let frame=0;frame<61;frame++){
  pose('pen',frame?1:5);
  const next=direction.clone().transformDirection(view.matrixWorld);
  assert.ok(Math.abs(next.y)<.001&&next.dot(direction.clone().transformDirection(pen.matrixWorld))>.99999);
  if(axis)spin+=axis.angleTo(next);
  axis=next;
  const center=view.matrixWorld.clone().invert();
  const gap=Math.min(...fingers.Right(center)
   .filter(({p})=>Math.abs(p.y)<.082)
   .map(({p})=>Math.hypot(p.x,p.z)-(p.y<-.016 ? .0105 : .0094)));
  assert.ok(Math.abs(gap)<.002,'barrel gap '+gap);
  const low=Math.min(...fingers.Left(local).filter(({p})=>p.z>.355).map(({p})=>p.y));
  assert.ok(Math.abs(low-desk.top)<.004,'free hand '+low);
  alignment.restore();
 }
 assert.ok(spin>6.2);
 pose('writing',1);
 assert.ok(view.localToWorld(new Vector3(0,-.0875,0)).distanceTo(pen.localToWorld(new Vector3(0,-.0875,0)))<.001);
 assert.equal(actor.deskRestHeight('Left'),null);
 alignment.restore();
 const presses=new Set();
 for(let frame=0;frame<27;frame++){
  pose('computer',frame?1:32);
  for(const side of sides){
   const key=actor.typingContact(side,new Vector3()).applyMatrix4(local);
   const tips=fingers[side](local).filter(({name})=>/Hand(Index|Middle|Ring|Pinky)3$/.test(name));
   const low=Math.min(...tips.map(({p})=>p.y));
   assert.ok(Math.abs(low-key.y)<.0005,side+' key height '+low);
   assert.ok(tips.some(({p})=>Math.hypot(p.x-key.x,p.z-keys.reach)<.012));
   if(low<keys.top+.002)presses.add(side);
  }
  alignment.restore();
 }
 assert.equal(presses.size,2);
 pose('resting',1);
 assert.equal(actor.typingContact('Left',new Vector3()),null);
 alignment.restore();
});
