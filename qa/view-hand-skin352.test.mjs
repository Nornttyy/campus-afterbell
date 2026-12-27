import test from 'node:test';
import assert from 'node:assert/strict';
import './required-models.mjs';
import {Vector3} from '../dist/vendor/three.module.js';
import {createDeskHands} from '../dist/game-actors.js';
import {createRiggedPalm} from '../dist/student-assets.js';
import {createStudentViewPose} from '../dist/student-view279.js';
import {createHandAnimationRuntime} from '../dist/hand-animation-runtime59.js';
import {PUBLISHED_HAND_ANIMATIONS} from '../dist/published-hand-animations61.js';
import {loadGeometry} from './gltf-geometry.mjs';

// Finger contacts can all pass even when a triangle across the thumb web
// stretches to eight times its bind length. Check all edges in mesh space.
function maxStretch(hand){
 hand.group.updateWorldMatrix(true,true);
 const mesh=hand.group.getObjectByProperty('isSkinnedMesh',true);
 const {index,attributes:{position}}=mesh.geometry;
 const source=Array.from({length:position.count},(_,i)=>new Vector3().fromBufferAttribute(position,i));
 const posed=source.map((_,i)=>mesh.getVertexPosition(i,new Vector3()));
 let peak=0;
 for(let i=0;i<index.count;i+=3)for(let k=0;k<3;k++){
  const a=index.getX(i+k),b=index.getX(i+(k+1)%3);
  peak=Math.max(peak,posed[a].distanceTo(posed[b])/source[a].distanceTo(source[b]));
 }
 return peak;
}

const sides=['left','right'];
for(const role of ['student','teacher'])test(role+' view hand limits skin stretch through flexion and gameplay poses',async t=>{
 const assets=await Promise.all(sides.map(side=>loadGeometry(role+'-hand-'+side+'-317.glb')));
 const hands=createDeskHands({
  studentView:role==='student'?createStudentViewPose():null,
  gripForItem:()=>null,
  createHand(sign,scale){
   const hand=createRiggedPalm(assets[sign<0?0:1],sign,scale,role);
   hand.group.userData.characterRole=role;
   return hand;
  }
 });
 const clips=createHandAnimationRuntime({storage:null,eventTarget:null,fadeDuration:0,
  fallbackDocument:PUBLISHED_HAND_ANIMATIONS,bodyRelativeStanding:true});
 t.after(()=>clips.dispose());
 let time=0;
 function check(label){
  for(const side of sides){
   const peak=maxStretch(hands.getHand(side));
   assert.ok(peak>0&&peak<2.7,role+' '+side+' '+label+' edge stretched '+peak.toFixed(3)+'×');
  }
 }
 function settle(state){
  for(let frame=0;frame<16;frame++){
   time+=.05;
   const animationPose=clips.sample({role,freeLook:true,...state},time);
   hands.update(time,{freeLook:true,...state,animationPose});
  }
 }
 for(const side of sides)hands.getHand(side).setCurl(1);
 check('full curl');
 settle({seated:false});
 assert.ok(hands.getDebug().authoredAnimation);
 check('idle');
 settle({seated:true});
 check('desk');
 if(role==='student'){
  const drawer={amount:1,lip:.811,floor:.659,centerX:0,centerZ:-.30,handle:{slide:1}};
  for(const action of ['drink','snack','phone']){
   settle({seated:true,drawer,drawerOpen:true,carrying:true,action});
   assert.ok(hands.getProp(action).visible);
   check(action);
  }
 }
});

import {writingPageY} from '../dist/study-book58.js';
import {SCHOOL_PEN} from '../dist/pen-motion.js';

// Measure the drawn finger pads in the pen's own frame, not the bone pivots.
function penGaps(mesh,pen){
 const {skinIndex,skinWeight}=mesh.geometry.attributes;
 const m=pen.matrixWorld.clone().invert().multiply(mesh.matrixWorld),gaps={};
 const point=new Vector3();
 for(let i=0;i<skinIndex.count;i++){
  let main=0;
  for(let j=1;j<4;j++)if(skinWeight.getComponent(i,j)>skinWeight.getComponent(i,main))main=j;
  const bone=mesh.skeleton.bones[skinIndex.getComponent(i,main)].name;
  const name=bone.split('RightHand').at(-1);
  mesh.getVertexPosition(i,point).applyMatrix4(m);
  const radius=point.y<-.016?SCHOOL_PEN.gripRadius:.0094;
  const gap=Math.hypot(point.x,point.z,Math.max(0,Math.abs(point.y)-.08))-radius;
  gaps[name]=Math.min(gaps[name]??Infinity,gap);
 }
 return gaps;
}

test('student writes with a tripod grip and catches a full thumb roll without orbiting the wrist',async()=>{
 const [left,right]=await Promise.all(sides.map(side=>loadGeometry('student-hand-'+side+'-317.glb')));
 const hands=createDeskHands({studentView:createStudentViewPose(),createHand:(side,scale)=>createRiggedPalm(side<0?left:right,side,scale)});
 const pen=hands.getProp('pen'),hand=hands.getHand('right'),palm=hand.group;
 const mesh=palm.getObjectByProperty('isSkinnedMesh',true);
 function pose(time,writing){
  hands.update(time,{carrying:true,seated:true,action:'pen',penWriting:writing,freeLook:true,viewPitch:.8});
  hands.group.updateMatrixWorld(true);
 }
 for(let i=0;i<=100;i++){
  pose(i*.02,true);
  if(i<35||i%5)continue;
  assert.ok(pen.visible&&pen.userData.tripod);
  const nib=pen.localToWorld(new Vector3(0,SCHOOL_PEN.tipY,0));
  assert.ok(Math.abs(nib.y-(writingPageY(nib.x)-1.43))<.0001);
  const gap=penGaps(mesh,pen);
  for(const pad of ['Index3','Thumb3','Middle3'])assert.ok(Math.abs(gap[pad])<.002,pad+' gap '+gap[pad]);
  assert.ok(maxStretch(hand)<2.35);
 }
 let prev,total=0,wrist,catchPoint,indexGap=0;
 for(let i=0;i<=72;i++){
  pose(2+i*.01,false);
  const axis=new Vector3(0,1,0).transformDirection(pen.matrixWorld);
  if(prev)total+=prev.angleTo(axis);
  prev=axis;
  wrist??=palm.position.clone();
  catchPoint??=pen.position.clone();
  assert.ok(wrist.distanceTo(palm.position)<.001);
  const gap=penGaps(mesh,pen);
  assert.ok(Math.min(...Object.values(gap))>-.0035,'shaft intersects hand '+i);
  assert.ok(Math.min(gap.Thumb3,gap.Thumb2)<.004,'lost thumb contact '+i);
  indexGap=Math.max(indexGap,gap.Index3);
  if(!(i%6))assert.ok(maxStretch(hand)<2.35);
 }
 assert.ok(indexGap>.018&&total>6.24&&total<6.30);
 assert.ok(pen.position.distanceTo(catchPoint)<.0001);
 pose(2.73,true);
 assert.ok(Math.abs(penGaps(mesh,pen).Index3)<.002);
});

import * as T from '../dist/vendor/three.module.js';
import {createUpperFloorView,paperQuestion} from '../dist/upper-floor-view85.js';
import {createPageContact} from '../dist/desk-hand-shadows108.js';

test('exam pen follows each printed answer across the curved page and hovers without a thumb roll',async t=>{
 const scene=new T.Scene();
 const view=createUpperFloorView({scene,box(){},mat:(color,opts)=>new T.MeshStandardMaterial({color,map:opts?.map??null}),texture:()=>new T.Texture()});
 t.after(()=>view.dispose());
 view.setMap('exam');
 const [left,right]=await Promise.all(sides.map(side=>loadGeometry('student-hand-'+side+'-317.glb')));
 const hands=createDeskHands({studentView:createStudentViewPose(),createHand:(sign,scale)=>createRiggedPalm(sign<0?left:right,sign,scale)});
 const pen=hands.getProp('pen'),hand=hands.getHand('right'),mesh=hand.group.getObjectByProperty('isSkinnedMesh',true);
 let time=0;
 for(const yaw of [0,.41,Math.PI]){
  const c=Math.cos(yaw),s=Math.sin(yaw);
  const player={seatId:0,x:1-.78*s,z:3-.78*c,seated:true,penWriting:true};
  view.setSeats([{id:0,deskX:1,deskZ:3,yaw}]);scene.updateMatrixWorld(true);
  const sheet=view.target('exam-paper',0);
  for(let hint=0;hint<12;hint++){
   let last=-1;
   for(const progress of [.05,.5,.95]){
    const aim=view.penContact({player,exam:{mode:'paper',hint,progress}});
    const origin=new Vector3(player.x-c*aim.x-s*aim.z,1.4,player.z+s*aim.x-c*aim.z);
    const [hit]=new T.Raycaster(origin,new Vector3(0,-1,0)).intersectObject(sheet);
    assert.equal(paperQuestion(hit.uv.x,hit.uv.y),hint);
    assert.ok(hit.uv.x>last);last=hit.uv.x;
    assert.ok(Math.abs(hit.point.y-aim.y)<.0006);
    if(progress!==.5||![1,10].includes(hint))continue;
    for(const writing of [true,false]){
     for(let j=0;j<18;j++)hands.update(time+=.05,{seated:true,carrying:true,freeLook:true,action:'pen',viewPitch:.8,examPen:aim,penWriting:writing});
     hands.group.updateMatrixWorld(true);
     assert.ok(pen.visible&&pen.userData.tripod);
     const nib=pen.localToWorld(new Vector3(0,SCHOOL_PEN.tipY,0));
     assert.ok(nib.distanceTo(new Vector3(aim.x,aim.y-1.43+(writing?0:.026),aim.z))<.0001);
     const gap=penGaps(mesh,pen);
     for(const pad of ['Index3','Thumb3','Middle3'])assert.ok(Math.abs(gap[pad])<.002,pad+' gap '+gap[pad]);
     assert.ok(maxStretch(hand)<2.35);
    }
   }
  }
 }
});

test('single sheet shades the near barrel without a book binding and clears it on release',()=>{
 const material=new T.MeshStandardMaterial(),update=createPageContact(material);
 const shader={uniforms:{},fragmentShader:T.ShaderLib.standard.fragmentShader};
 material.onBeforeCompile(shader);
 assert.doesNotMatch(shader.fragmentShader,/float binding=/);
 const pen=new T.Group(),alignment={samplePads:()=>true};
 pen.position.set(3,4,5);pen.rotation.z=.5;
 update(alignment,pen);
 const {deskPenOn,deskShaft,deskContactOn}=shader.uniforms;
 assert.ok(deskPenOn.value);
 assert.ok(deskShaft.value[0].distanceTo(pen.localToWorld(new Vector3(0,SCHOOL_PEN.tipY,0)))<.00001);
 pen.visible=false;update(alignment,pen);
 assert.ok(!deskPenOn.value&&deskContactOn.value);
 update(null);
 assert.ok(!deskContactOn.value);
 material.dispose();
});
