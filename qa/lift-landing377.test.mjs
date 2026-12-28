import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.js';
import {CORRIDOR,FIELD_LANDING,LIFT} from '../dist/classroom-layout.js';
import {campusScene} from './campus-geometry54-helpers.mjs';

test('the field landing replaces the last window bay without leaking panes onto the teaching floors',()=>{
 const {scene,campus,dispose}=campusScene();
 try{
  const windows=()=>scene.getObjectsByProperty('name','landing-glass');
  for(const map of ['classroom','playground','cafeteria','playground','night','classroom']){
   campus.setMap(map);scene.updateMatrixWorld(true);
   const field=map==='playground';
   assert.equal(windows().length,field?6:0);
   assert.equal(scene.getObjectsByProperty('name','upper-landing-sash').length,field?0:1);
   if(!field)continue;
   const landing=campus.landing1;
   const glass=new T.Box3();
   for(const pane of windows())glass.expandByObject(pane);
   assert.ok(glass.max.z<9 && glass.max.z>8.7);
   assert.ok(glass.min.y>1.30 && glass.max.y<FIELD_LANDING.minY);
   assert.equal(landing.getObjectByName('landing-dado').material.map.name,'landing-green377.webp');
   for(const z of [7.51,7.85,8.21,8.77,8.91,9.44,10.04]){
    for(const y of [.56,1.37,1.86,2.12,2.85,3.31]){
     const ray=new T.Raycaster(new T.Vector3(CORRIDOR.maxX-.36,y,z),new T.Vector3(1,0,0),0,.62);
     assert.ok(ray.intersectObject(landing,true).length>0,'unsealed field bay at '+[y,z]);
    }
   }
  }
 }finally{dispose();}
});

test('the red landing plate clears the oak cap and remains below the arrow after a round trip',()=>{
 const {campus,scene,dispose}=campusScene();
 try{
  const bounds=o=>new T.Box3().setFromObject(o);
  for(const map of ['playground','cafeteria','playground','classroom']){
   campus.setMap(map);scene.updateMatrixWorld(true);
   const plate=bounds(campus.lift.getObjectByName('lift-landing-indicator'));
   const label=bounds(campus.lift.getObjectByName('lift-next'));
   assert.ok(plate.max.y<label.min.y && plate.min.x>LIFT.maxX);
   assert.ok(plate.max.x<CORRIDOR.maxX);
   if(map==='playground'){
    const returns=campus.landing1.getObjectsByProperty('name','landing-return-cap');
    assert.equal(returns.length,2);
    for(const cap of returns)assert.ok(plate.min.y>bounds(cap).max.y);
   }else assert.ok(plate.max.y<1.4);
  }
 }finally{dispose();}
});
