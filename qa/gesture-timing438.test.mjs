import test from 'node:test';
import assert from 'node:assert/strict';
import {PerspectiveCamera,Group,Vector3} from '../dist/vendor/three.module.js';
import {createRiggedPalm} from '../dist/student-assets.js';
import {createStudentViewPose} from '../dist/student-view279.js';
import {createDeskHands} from '../dist/game-actors.js';
import {createGestureView} from '../dist/gesture-hands436.js';
import {GESTURES,gestureFrame} from '../dist/gesture-rules436.js';
import {loadGeometry} from './gltf-geometry.mjs';

// Check the animated skin in the actual projection. A pose can pass a
// wrist-angle test and still leave the thumb hidden behind the fingers.
async function setup(){
 const skins=await Promise.all(['left','right'].map(s=>loadGeometry('student-hand-'+s+'-317.glb')));
 const hands=createDeskHands({createHand:(s,k)=>createRiggedPalm(skins[s<0?0:1],s,k),studentView:createStudentViewPose()});
 const root=new Group();root.add(hands.group);
 const view=createGestureView(hands),cam=new PerspectiveCamera(62,16/9,.01,48);
 hands.group.userData.viewCamera=cam;
 const meshes=['left','right'].map(side=>hands.getHand(side).group.getObjectsByProperty('isSkinnedMesh',true)[0]);
 const v=new Vector3();
 function project(mesh){
  for(let o=mesh;o;o=o.parent)if(!o.visible)return null;
  mesh.skeleton.update();
  let x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity,x=0,y=0,n=0,inside=0;
  for(let i=0;i<mesh.geometry.attributes.position.count;i++){
   mesh.getVertexPosition(i,v).applyMatrix4(mesh.matrixWorld).project(cam);
   if(v.z< -1||v.z>1)continue;
   const u=(1+v.x)/2,w=(1-v.y)/2;
   x0=Math.min(u,x0);y0=Math.min(w,y0);
   x1=Math.max(u,x1);y1=Math.max(w,y1);
   x+=u;y+=w;n++;
   if(u>=0&&u<=1&&w>=0&&w<=1)inside++;
  }
  return n?{x0,y0,x1,y1,x:x/n,y:y/n,inside}:null;
 }
 return (id,t,pitch=0,fov=62,aspect=16/9,offset=0)=>{
  cam.fov=fov;cam.aspect=aspect;cam.rotation.x=-pitch;
  cam.updateProjectionMatrix();cam.updateMatrixWorld();
  const before=cam.matrixWorld.clone();
  hands.update(t+offset,{seated:false,carrying:false});
  try{
   assert.equal(id==='struggle'?view.struggle(t,aspect):view.apply({id,at:offset},t+offset,aspect,pitch),true);
   assert.ok(cam.matrixWorld.equals(before));assert.equal(cam.fov,fov);
   return meshes.map(project);
  }finally{view.restore();}
 };
}


test('lifted view hands alternate height every half cycle while leaving the sight line clear',async()=>{
 const pose=await setup();
 for(const aspect of [16/9,4/3,9/16]){
  for(let i=0;i<=24;i++){
   const [left,right]=pose('struggle',.75*i/24,0,62,aspect);
   assert.ok(left.inside>0&&right.inside>0);
   assert.ok(left.x<.4&&right.x>.6&&Math.min(left.y0,right.y0)>.54);
   if(i%12===0)assert.ok((i===12?-1:1)*(right.y-left.y)>.16);
  }
 }
});

const near=(v,expected,tolerance,label)=>assert.ok(Math.abs(v-expected)<=tolerance,
  label+' got '+v+' expected '+expected+' within '+tolerance);

test('the initial signs enter from the correct side, at distinct times after selection',async()=>{
 const pose=await setup();
 // At 30 Hz, allow one displayed frame around the visible pickup.
 for(const [id,pitch,fov,frames]of [
  ['defy',.10,68,[5,4]],['down',.073,68,[4,4]],['sign',.304,62,[3,3]],
  ['point',.086,68,[-1,5]],['cross',.065,68,[6,6]],
  ['like',.097,62,[-1,8]],['shrug',.135,62,[-1,8]],['fan',.10,68,[6,3]]
 ]){
  const seen=[-1,-1];
  for(let i=0;i<=14;i++)pose(id,i/30,pitch,fov).forEach((hand,s)=>{
   if(seen[s]<0&&hand?.inside>17)seen[s]=i;
  });
  frames.forEach((target,s)=>near(seen[s],target,target<0?0:1,id+' hand '+s));
 }
 const [left,right]=pose('shrug',.5,.135);
 assert.ok(left&&left.inside===0&&right.inside>450);
 assert.ok(pose('shrug',.5,.72).every(m=>m.inside>900),'looking down reveals both open palms');
});

test('fist heights cross on the pickup and then alternate over two complete strokes',async()=>{
 const pose=await setup();
 const height=t=>{
  const [left,right]=pose('down',t,.073,68);
  return right.y-left.y;
 };
 assert.ok(height(.16)<-.05&&height(.233)>.18,'right hand leads, then the left overtakes it');
 // Difference of heights, expressed as fractions of the screen. These
 // coarse windows allow some perspective and silhouette variation.
 const landmarks=[.30,.31,.19,-.05,-.28,-.35,-.24,-.01,.20,.32,.23,.01,-.21,-.30,-.28];
 const errors=landmarks.map((gap,i)=>Math.abs(height((10+3*i)/30)-gap));
 assert.ok(Math.max(...errors)<.085,errors.join(' '));
 assert.ok(errors.reduce((a,b)=>a+b)/errors.length<.042);
 near(height(.41),height(.41+5/6),1e-6,'full cycle');
});

test('the fan has five distinct outward strokes and a repeatable one-second wrist path',async()=>{
 const pose=await setup(),outer=[.145,.363,.536,.767,.925],inner=[.254,.428,.643,.869,1.036];
 const snap=t=>gestureFrame({id:'fan',at:9.5},t+9.5);
 for(const [i,t] of outer.entries()){
  near(snap(t).fan,1,1e-6,'outward');
  near(snap(inner[i]).fan,-1,1e-6,'inward');
  assert.ok(snap(t).roll>snap(inner[i]).roll);
 }
 const widths=outer.map(t=>{const right=pose('fan',t+1,.10,68)[1];return right.x1-right.x0;});
 assert.ok(widths[2]>widths[1]+.06,'edge-on pass needs a narrower silhouette than a full sweep');
 assert.ok(snap(.536).roll>snap(.767).roll+.23);
 near(snap(.036-.0001).roll,snap(.036+.0001).roll,.0001,'loop join');
});

test('low dance swings change hands without pitching the camera or lifting the hands into the horizon',async()=>{
 const pose=await setup();
 for(const [id,peak,half,threshold]of [['rex',.538,.46,.14],['sway',.496,.4,.2]]){
  assert.ok(pose(id,peak,0,68).every(m=>!m?.inside));
  const [left,right]=pose(id,peak,1.27,68);
  const [otherLeft,otherRight]=pose(id,peak+half,1.27,68);
  assert.ok(right.inside>950&&left.inside<150);
  assert.ok(otherLeft.inside>950&&otherRight.inside<150);
  const swap=pose(id,peak+half/2,1.27,68);
  assert.ok(swap.every(m=>m.inside>900)&&swap[1].x-swap[0].x>threshold);
 }
});

test('hand framing survives all three lenses, a narrow viewport and seeking from a late snapshot',async()=>{
 const pose=await setup();
 for(const {id} of GESTURES){
  const pitch=id==='rex'||id==='sway'?1.27:.10;
  const t=id==='rex'?.768:id==='sway'?.696:.484;
  const baseline=pose(id,t,pitch);
  const replay=pose(id,t,pitch,62,16/9,152.37);
  for(const fov of [56,62,68]){
   const normal=pose(id,t,pitch,fov);
   const slim=pose(id,t,pitch,fov,9/19.5);
   for(const [side,m] of baseline.entries()){
    if(!m)continue;
    near(replay[side].x,m.x,1e-5,id+' seek x');
    near(replay[side].y,m.y,1e-5,id+' seek y');
    if(id==='rex'||id==='sway')continue;
    near(normal[side].x,m.x,.025,id+' lens x');
    near(normal[side].y,m.y,.026,id+' lens y');
    if(m.inside>0)assert.ok(slim[side]?.inside>75,id+' cropped on a phone');
   }
  }
 }
});
