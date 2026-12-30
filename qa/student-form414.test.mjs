import test from 'node:test';
import assert from 'node:assert/strict';
import {Box3,Group,Vector3} from '../dist/vendor/three.module.js';
import {createRiggedStudent,STUDENT_ASSETS} from '../dist/student-assets.js';
import {deskRestSurface} from '../dist/desk-rest189.js';
import {fittedStudent} from './fitted-student199.mjs';

// Check actual cut panels, including the long, narrow triangles either
// side of the open zip. A normal bake can hide an inside-out triangle.
function checkPanels(g,original,unit){
 const v=new Vector3(),e=new Vector3(),f=new Vector3();
 const {position,_garment:cloth}=g.attributes;
 function area(p,a,b,c){
  v.fromBufferAttribute(p,a);
  return e.fromBufferAttribute(p,b).sub(v).cross(f.fromBufferAttribute(p,c).sub(v)).clone();
 }
 let panels=0;
 for(let i=0;i<g.index.count;i+=3){
  const a=g.index.getX(i),b=g.index.getX(i+1),c=g.index.getX(i+2);
  if(!cloth.getW(a)||!cloth.getW(b)||!cloth.getW(c))continue;
  const before=area(original,a,b,c);
  if(before.length()<unit*unit)continue;
  const after=area(position,a,b,c);
  assert.ok(before.dot(after)>0,'reversed cloth at '+i);
  assert.ok(after.length()>.45*before.length(),'collapsed cloth at '+i);
  panels++;
 }
 assert.ok(panels>900);
}

// Measure the rear contour at seat height. A small pinched fold between
// the thighs shows up as a local reversal as we scan up from the chair.
function checkSeat(points,indices){
 const rear=Array(25).fill(Infinity);
 for(let i=0;i<indices.length;i+=3){
  for(let k=0;k<3;k++){
   let a=points[indices[i+k]],b=points[indices[i+(k+1)%3]];
   if(!a||!b)continue;
   if(a.y>b.y)[a,b]=[b,a];
   for(let j=Math.max(0,Math.ceil((a.y-.436)/.002));j<rear.length;j++){
    const y=.436+j*.002;
    if(y>=b.y)break;
    rear[j]=Math.min(rear[j],a.z+(b.z-a.z)*(y-a.y)/(b.y-a.y));
   }
  }
 }
 assert.ok(rear.every(Number.isFinite));
 for(let i=1;i<rear.length;i++)assert.ok(rear[i]-rear[i-1]<.002,'point in the seated fold at '+i);
}

for(const [variant,{file}] of Object.entries(STUDENT_ASSETS)){
 test(variant+' keeps a fitted jacket, relaxed arms and grounded shoes through a full stride and desk changes',async t=>{
  const source=await fittedStudent(file,variant);
  const mesh=source.scene.getObjectByName(file),g=mesh.geometry;
  const original=g.attributes.position.clone(),unit=mesh.userData.unitScale*.00145;
  const actor=createRiggedStudent(source,{variant,seated:false,seed:3});
  t.after(()=>actor.dispose());
  checkPanels(g,original,unit);
  const cloth=g.attributes._garment,ids=[...new Set(g.index.array)].filter(i=>cloth.getW(i)>0);
  const y=i=>cloth.getY(i)*640;
  const jacket=ids.filter(i=>Math.abs(cloth.getX(i)*640-320)<138&&y(i)>339&&y(i)<545);
  const pants=ids.filter(i=>y(i)<370),tread=pants.filter(i=>y(i)<19);
  const sides=[1,-1].map(sign=>{
   const leg=pants.filter(i=>sign*original.getX(i)>0);
   return {shoe:leg.filter(i=>y(i)<100),knee:leg.filter(i=>y(i)>188&&y(i)<224)};
  });
  let time=0;
  const tick=(count=1)=>{
   for(let i=0;i<count;i++)actor.update(time+=1/60,1/60);
   actor.group.updateMatrixWorld(true);
   mesh.skeleton.update();
  };
  const vertex=i=>mesh.getVertexPosition(i,new Vector3()).applyMatrix4(mesh.matrixWorld);
  const size=part=>new Box3().setFromPoints(part.map(vertex)).getSize(new Vector3());
  const between=(n,a,b,part)=>assert.ok(n>a&&n<b,part+' '+n);
  actor.setMood('resting');
  actor.setMotion({seated:false,speed:0});
  tick(60);
  const coat=size(jacket);
  between(coat.x,.42,.46,'jacket width');
  between(coat.z,.30,.36,'jacket depth');
  for(const {shoe,knee} of sides){
   between(size(knee).x,.14,.159,'knee width');
   between(size(shoe).y,.129,.146,'shoe height');
  }
  const wrists=['Left','Right'].map(side=>actor.bones[side+'Hand']);
  const rest=wrists.map(b=>b.getWorldPosition(new Vector3()));
  const feet=['Left','Right'].map((side,j)=>{
   const sole=sides[j].shoe.filter(i=>y(i)<19);
   const z=i=>cloth.getZ(i)*640;
   const min=Math.min(...sole.map(z)),max=Math.max(...sole.map(z));
   return {side,heel:sole.filter(i=>z(i)<min+20),toe:sole.filter(i=>z(i)>max-20),roll:0};
  });
  const height=ids=>Math.min(...ids.map(i=>vertex(i).y));
  const joint=key=>actor.bones[key].getWorldPosition(new Vector3());
  actor.setMotion({speed:1.8});
  for(let frame=0;frame<140;frame++){
   tick();
   between(height(tread),-.008,.021,'ground contact');
   for(let j=0;j<wrists.length;j++){
    const wrist=wrists[j].getWorldPosition(new Vector3());
    assert.ok(Math.abs(wrist.x-rest[j].x)<.029,'sleeve swings too far from the hip');
    if(frame<24)continue;
    const foot=feet[j],side=foot.side;
    const knee=joint(side+'Leg'),ankle=joint(side+'Foot'),hip=joint(side+'UpLeg');
    const half=ankle.clone().lerp(hip,.5);
    assert.ok(knee.z>half.z+.01,'knee reversed at '+frame);
    assert.ok(Math.abs(knee.x-half.x)<.035,'knee splayed at '+frame);
    if(foot.previous)assert.ok(knee.distanceTo(foot.previous)<.047,'knee jerk at '+frame);
    foot.previous=knee;
    if(ankle.z<hip.z)foot.roll=Math.max(foot.roll,height(foot.heel)-height(foot.toe));
    if(wrist.z>.15)assert.ok(wrist.y-joint(side+'HandMiddle3').y>.078,'open palm on forward swing');
   }
  }
  for(const foot of feet)between(foot.roll,.07,.151,foot.side+' heel lift');
  actor.setStudyBook(new Group());
  for(const mood of ['listening','reading','writing']){
   actor.setMood(mood);
   actor.setMotion({seated:true,speed:0,classroomDesk:true,restDesk:deskRestSurface('classroom'),lookPitch:mood==='reading'?.33:.085});
   tick(60);
   const seated=size(jacket);
   between(seated.x,.43,.49,'seated jacket width');
   between(seated.z,.30,.396,'seated jacket depth');
   const points=[];
   for(const i of pants)points[i]=vertex(i);
   checkSeat(points,g.index.array);
  }
 });
}
