import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.js';
import {STUDENT_ASSETS,createRiggedStudent} from '../dist/student-assets.js';
import {deskRestSurface} from '../dist/desk-rest189.js';
import {BOOK_COVER_FACE,BOOK_PAPER_FACE,TEXTBOOK,bookSpineHeight,writingPageY} from '../dist/study-book58.js';
import {fittedStudent} from './fitted-student199.mjs';

// Use the fitted hands from the shipping mesh. A solved wrist can look right
// even while all of the finger pads are on the wrong side of the page.
function padsBySide(actor){
 const mesh=actor.group.getObjectByName('Hands');
 const {skinIndex,skinWeight}=mesh.geometry.attributes;
 const pads={Left:[],Right:[]};
 for(const i of new Set(mesh.geometry.index.array)){
  let joint=0;
  for(let j=1;j<4;j++)if(skinWeight.getComponent(i,j)>skinWeight.getComponent(i,joint))joint=j;
  const bone=mesh.skeleton.bones[skinIndex.getComponent(i,joint)];
  const digit=bone.name.match(/(Left|Right)Hand(Thumb|Index|Middle|Pinky|Ring)[23]$/);
  if(digit)pads[digit[1]].push({i,thumb:digit[2]==='Thumb'});
 }
 return {mesh,pads};
}

function checkGrip(actor,{mesh,pads}){
 const pages=actor.group.getObjectByName('held-original-desk-book');
 const p=new T.Vector3();
 for(const [side,sign] of [['Left',1],['Right',-1]]){
  const local=pages.children[sign>0?1:0].matrixWorld.clone().invert().multiply(mesh.matrixWorld);
  let thumbGap=Infinity,coverGap=Infinity;
  for(const {i,thumb} of pads[side]){
   mesh.getVertexPosition(i,p).applyMatrix4(local);
   if(p.x*sign<.18||p.x*sign>TEXTBOOK.leafWidth-.006||p.y<.012||p.y>.21)continue;
   if(thumb){
    thumbGap=Math.min(thumbGap,Math.abs(p.z+BOOK_PAPER_FACE));
    assert.ok(p.z<.001,side+' thumb pierced the page');
   }else coverGap=Math.min(coverGap,Math.abs(p.z-BOOK_COVER_FACE));
  }
  assert.ok(thumbGap<.004&&coverGap<.005,side+' lost the book '+[thumbGap,coverGap]);
 }
}

function checkWriting(actor,{mesh,pads}){
 const p=new T.Vector3(),pen=actor.group.getObjectByName('held-writing-pencil');
 assert.ok(pen.visible);
 const nib=actor.group.worldToLocal(pen.localToWorld(p.set(0,-.129,0)));
 assert.ok(Math.abs(nib.y-writingPageY(nib.x))<.003,'nib left sloping page');
 assert.ok(nib.x<0&&nib.x>-TEXTBOOK.leafWidth&&nib.z>TEXTBOOK.flatSeatDistance&&nib.z<TEXTBOOK.flatSeatDistance+TEXTBOOK.leafHeight);
 const local=actor.group.matrixWorld.clone().invert().multiply(mesh.matrixWorld);
 let gap=Infinity;
 for(const {i} of pads.Left){
  mesh.getVertexPosition(i,p).applyMatrix4(local);
  if(p.z>=TEXTBOOK.flatSeatDistance&&p.x>0&&p.x<TEXTBOOK.leafWidth-.006)gap=Math.min(gap,p.y-writingPageY(p.x));
 }
 assert.ok(Math.abs(gap)<.003,'supporting fingers left page '+gap);
}

// Compare in a rigid frame. Removing translation and rotation (but not
// scale) allows a pupil to look down without squashing the face. Skin
// shared with the throat is free to bend with the neck.
function trackFace(actor,variant){
 const mesh=actor.group.getObjectsByProperty('isSkinnedMesh',true).find(m=>m.userData.cast300===variant);
 const {castSkin,skinIndex,skinWeight}=mesh.geometry.attributes;
 const head=actor.bones.Head,joint=mesh.skeleton.bones.indexOf(head),indices=[];
 for(let i=0;i<castSkin.count;i++){
  if(castSkin.getX(i)&&skinIndex.getX(i)===joint&&skinWeight.getX(i)>.99999)indices.push(i);
 }
 assert.ok(indices.length>650,'missing head-bound face surface');
 const rest=[],p=new T.Vector3(),origin=new T.Vector3(),rotation=new T.Quaternion();
 return ()=>{
  mesh.skeleton.update();
  head.getWorldPosition(origin);
  head.getWorldQuaternion(rotation).invert();
  for(const i of indices){
   mesh.getVertexPosition(i,p).applyMatrix4(mesh.matrixWorld).sub(origin).applyQuaternion(rotation);
   rest[i]??=p.clone();
   assert.ok(p.distanceToSquared(rest[i])<1e-9,'face changed at vertex '+i);
  }
 };
}

for(const [variant,{file}] of Object.entries(STUDENT_ASSETS)){
 test(variant+' alternates between an upright book and a flat page without losing a grip or moving the hips',async t=>{
  const actor=createRiggedStudent(await fittedStudent(file,variant),{variant,seated:true,metric:true});
  t.after(()=>actor.dispose());
  const hands=padsBySide(actor),book=new T.Group(),scene=new T.Scene(),checkFace=trackFace(actor,variant);
  for(const side of [-1,1]){
   const leaf=new T.Group();
   leaf.rotation.y=side*TEXTBOOK.leafYaw;
   book.add(leaf);
  }
  actor.setStudyBook(book);
  scene.add(book,actor.group);
  const point=name=>actor.group.worldToLocal(actor.bones[name].getWorldPosition(new T.Vector3()));
  let time=0;
  for(const yaw of [Math.PI/2,-Math.PI/2,Math.PI,0]){
   actor.group.position.set(1.7,0,-3.1);
   actor.group.rotation.y=yaw;
   book.position.set(0,bookSpineHeight(Math.PI/2),TEXTBOOK.seatDistance).applyQuaternion(actor.group.quaternion).add(actor.group.position);
   book.rotation.set(Math.PI/2,yaw,0,'YXZ');
   scene.updateMatrixWorld(true);
   let hips,head,readingAim;
   for(const mood of ['reading','writing','reading']){
    const reading=mood==='reading';
    actor.setMood(mood);
    actor.setMotion({seated:true,classroomDesk:true,restDesk:deskRestSurface('classroom'),lookPitch:reading?.33:.48});
    for(let i=0;i<33;i++){
     actor.update(time+=1/60);
     if(i%8)continue;
     scene.updateMatrixWorld(true);
     assert.equal(actor.studyBookVisible(),reading);
     checkFace();
     hips??=point('Hips');
     assert.ok(point('Hips').distanceTo(hips)<.001,'seat slipped');
     if(reading){
      checkGrip(actor,hands);
      head??=point('Head');
      if(i===32)readingAim=actor.bones.Head.getWorldQuaternion(new T.Quaternion());
      assert.ok(point('Head').distanceTo(head)<.004,'pose accumulated drift');
      assert.ok(head.y>1.14&&head.z<.35,'head dropped behind the book');
     }else{
      checkWriting(actor,hands);
      if(i===32)assert.ok(readingAim.angleTo(actor.bones.Head.getWorldQuaternion(new T.Quaternion()))>.12,'head stayed fixed when the book dropped');
      assert.ok(point('Head').y<head.y-.03,'writing did not bow to paper');
      const elbow=point('LeftForeArm'),wrist=point('LeftHand');
      const forearm=wrist.clone().sub(elbow),palm=point('LeftHandMiddle1').sub(wrist);
      assert.ok(elbow.y>.875,'elbow below desktop');
      assert.ok(forearm.angleTo(palm)<.43,'supporting wrist folded across the cuff');
     }
    }
   }
  }
 });
}
