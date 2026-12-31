import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.js';
import {mountFieldRadio} from '../dist/radio-model93.js';
import {radioAnchor} from '../dist/campus-radio93.js';
import {hotpotHelpers} from './hotpot70-helpers.mjs';

const a=radioAnchor('playground');
const at=(x,y,z)=>new T.Vector3(a.x+x,y,a.z+z);
const ray=(from,to,far=2.46)=>new T.Raycaster(from,to.clone().sub(from).normalize(),0,far);
const near=(x,y)=>assert.ok(Math.abs(x-y)<1e-5,`${x} vs ${y}`);
function fixture(){
 const world=new T.Group();
 // Retain each named submesh for shape checks before the static merge.
 const panel=mountFieldRadio(world,{...hotpotHelpers(world),bakeStatic(){}});
 const part=name=>world.getObjectByName('pa-'+name);
 const bounds=name=>new T.Box3().setFromObject(part(name),true);
 function tick(pressed,dt){
  panel.userData.update(pressed?{fixtureUse:{id:'radio'}}:{},dt);
  world.updateMatrixWorld(true);
 }
 world.updateMatrixWorld(true);
 return {world,panel,part,bounds,tick};
}

test('the PA sits on the original footprint with a flared hollow bell opening towards the pitch',()=>{
 const {bounds,part,world}=fixture();
 const foot=bounds('foot'),head=bounds('bell'),y=head.getCenter(new T.Vector3()).y;
 near(foot.min.y,0);near(foot.getCenter(new T.Vector3()).x,a.x);
 near(foot.getCenter(new T.Vector3()).z,a.z-.105);
 assert.ok(foot.max.y<.4&&foot.max.x-foot.min.x<.3);
 assert.ok(head.max.x-head.min.x>1.15&&head.max.y<a.poleHeight+.6);
 assert.ok(bounds('rear').min.z<head.min.z&&bounds('collar').max.y<head.min.y);
 const intoHorn=x=>ray(at(x,y,2),at(x,y,0));
 const bore=intoHorn(.21).intersectObject(part('bell'))[0];
 assert.ok(bore&&bore.point.z<head.max.z-.3);
 const centre=intoHorn(0).intersectObject(part('throat'))[0];
 assert.ok(centre&&centre.point.z>bore.point.z);
 let triangles=0;
 world.traverse(o=>{
  if(!o.isMesh)return;
  assert.ok(o.castShadow&&o.receiveShadow);
  triangles+=(o.geometry.index||o.geometry.attributes.position).count/3;
 });
 assert.ok(triangles<3600);
});

test('only the switch is interactive and only its red cap retracts',()=>{
 const {bounds,part,panel,tick}=fixture();
 const plate=bounds('case'),cap=bounds('cap'),stem=bounds('switch-mount');
 near(plate.getCenter(new T.Vector3()).y,a.y);
 assert.ok(plate.min.x>=a.x&&plate.min.x<=stem.max.x&&cap.max.z>plate.max.z);
 const from=at(0,a.y,1.1);
 const hits=(x,y)=>ray(from,at(x,y,0)).intersectObject(panel,true).length;
 assert.ok(hits(0,a.y)&&hits(.27,a.y));
 assert.equal(hits(0,a.y+1),0);
 assert.equal(hits(.72,a.y),0);
 const initial=part('plunger').position.clone();
 tick(true,.25);
 near(part('plunger').position.x,initial.x);
 assert.ok(bounds('cap').max.z<cap.max.z-.03&&bounds('cap').max.z>plate.max.z);
 assert.ok(plate.equals(bounds('case'))&&stem.equals(bounds('switch-mount')));
 tick(false,.5);
 near(part('plunger').position.z,initial.z);
});

test('at grazing angles a held aim survives the entire switch stroke and release',()=>{
 const {panel,tick}=fixture();
 const target=at(.27,a.y,.016);
 for(const [x,z] of [[1.21,.08],[1.23,.69],[-1.28,.75],[.27,.99]]){
  const r=ray(at(x,1.53,z),target);
  const initial=r.intersectObject(panel,true)[0];
  assert.ok(initial);
  for(let i=0;i<150;i++){
   tick(i<120,1/60);
   const hit=r.intersectObject(panel,true)[0];
   assert.ok(hit);
   near(hit.distance,initial.distance);
  }
 }
 assert.equal(ray(at(.27,1.53,2.5),target).intersectObject(panel,true).length,0);
});
