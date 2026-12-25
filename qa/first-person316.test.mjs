import test from 'node:test';
import assert from 'node:assert/strict';
import {Box3,Group,Mesh,PerspectiveCamera,Vector3} from '../dist/vendor/three.module.js';
import {createStudentViewPose} from '../dist/student-view279.js';
import {createDeskHands} from '../dist/game-actors.js';
import {alignChalkInView} from '../dist/teacher-hand-pose278.js';

const V=(...a)=>new Vector3(...a);

test('seat contact closes once in simulation time and resets between rounds',()=>{
 const view=createStudentViewPose();
 const pose=(t,s=true,ok=true)=>{view.updateSeat(t,s,ok);return view.seatOpen;};
 assert.equal(pose(0,false),0);
 assert.equal(pose(6),1);
 assert.equal(pose(6.12),1);
 const half=pose(6.205);
 assert.ok(Math.abs(half-.5)<1e-6);
 assert.equal(pose(6.205),half);
 assert.equal(pose(6.3),0);
 assert.equal(pose(8),0);
 pose(9,false);
 assert.equal(pose(10,true,false),0);
 view.clearSeat();
 assert.equal(pose(0),1);
 view.ordinary=false;
 assert.equal(pose(.06),0);
});

const drawer={amount:1,centerX:0,centerZ:-.3,lip:.811,floor:.659,width:.93,depth:.60,handle:{slide:1,y:.741,z:.026}};
function desk(){
 const view=createStudentViewPose(),hands=createDeskHands({studentView:view});
 function sample(time,action,progress=null,pickup){
  hands.update(time,{action,carrying:true,freeLook:true,seated:true,eyeHeight:1.43,
   drawer:{...drawer,pickup},holding:progress!=null,eating:progress!=null,progress:progress??0});
  hands.group.updateMatrixWorld(true);
  return hands.getProp(action);
 }
 return {sample,view,hands};
}

test('pickup starts at the selected drawer slot and converges on the same carry socket',()=>{
 let rest;
 for(const x of [-.28,0,.28]){
  const {sample}=desk(),p=V(x,.726,-.20);
  const first=sample(0,'drink',null,p).getWorldPosition(V());
  assert.ok(first.distanceTo(p.clone().sub(V(0,1.43,0)))<1e-6);
  assert.ok(sample(.12,'drink',null,p).getWorldPosition(V()).y>first.y+.12);
  const last=sample(.27,'drink',null,p).getWorldPosition(V());
  rest??=last;
  assert.ok(rest.distanceTo(last)<1e-6);
 }
});

test('an opened serving replaces the closed print only while eating, with crumbs on the exposed food',()=>{
 const {view,sample}=desk();
 let t=1;
 for(const kind of ['chips','snack','banana','noodles']){
  const prop=sample(t++,kind),closed=prop.children.slice();
  sample(t++,kind,.3);
  const opened=prop.getObjectByName('opened-'+kind);
  assert.ok(opened.visible&&closed.every(part=>!part.visible));
  const food=opened.getObjectByName('exposed-'+kind);
  assert.ok(food.geometry.attributes.position.count>100);
  const bounds=food.geometry.boundingBox;
  const origin=prop.userData.biteOrigin;
  assert.ok(Math.abs(origin.y-bounds.max.y)<1e-6);
  assert.ok(new Box3().setFromObject(food,true).expandByScalar(.001).containsPoint(prop.localToWorld(origin.clone())));
  sample(t++,kind,.72);
  assert.equal(prop.getObjectByName(opened.name),opened);
  sample(t++,kind);
  assert.ok(!opened.visible&&closed.every(part=>part.visible));
  assert.equal(prop.userData.biteOrigin,undefined);
 }
 view.ordinary=false;
 const prop=sample(t++,'chips',.49);
 assert.equal(prop.getObjectByName('opened-chips').visible,false);
});

test('the teacher writing pass stays on the upper board, sweeps across and preserves the grip on either wall',()=>{
 for(const facing of [1,-1]){
  const camera=new PerspectiveCamera(50,1.7,.02,80),hand=new Group(),prop=new Mesh(),chalk=new Mesh();
  const pass=new Group();pass.add(hand);hand.add(prop);
  const board={left:-2,right:2,bottom:1.38,top:3.418,z:1.575*facing};
  camera.position.y=2.39;camera.rotation.y=facing>0?Math.PI:0;camera.updateMatrixWorld();
  chalk.position.set(-.16*facing,2,board.z);
  chalk.quaternion.setFromUnitVectors(V(0,1,0),V(.62*facing,.17,facing).normalize());
  prop.scale.set(.007,.073,.007);prop.position.set(-.028,.024,.004);
  const grip=prop.position.clone(),rot=prop.quaternion.clone();
  function mark(progress){
   hand.quaternion.identity();hand.position.set(0,0,0);
   alignChalkInView(hand,prop,chalk,camera,board,progress);
   const contact=prop.localToWorld(V(0,.5,0));
   const point=contact.clone().project(camera);
   assert.ok(point.y>.43&&point.y<1.06);
   assert.ok(prop.position.equals(grip)&&prop.quaternion.equals(rot));
   return point;
  }
  const start=mark(0);
  assert.ok(mark(.17).x>start.x+.35);
  assert.ok(mark(.25).distanceTo(start)<1e-6);
  assert.ok(mark(.57).distanceTo(mark(.57))<1e-6);
 }
});
