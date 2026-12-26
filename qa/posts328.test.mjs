import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.js';
import {postGeometry,postTexture,POST_RADIUS} from '../dist/post-timber328.js';
import {createSurfaceContacts} from '../dist/surface-contact281.js';
import {createPlaygroundRoom} from '../dist/playground-room70.js';
import {createPlaygroundLayout} from '../dist/playground-layout70.js';

test('upright has a closed flat end and a continuous roundover inside its collision enclosure',()=>{
 const geo=postGeometry();
 geo.computeBoundingBox();
 const {position,uv}=geo.attributes;
 assert.ok(POST_RADIUS<=.10&&POST_RADIUS>=.09);
 assert.deepEqual(geo.boundingBox.min.toArray(),[-1,-.5,-1]);
 assert.deepEqual(geo.boundingBox.max.toArray(),[1,.5,1]);
 let topCenter=false,curved=false;
 for(let i=0;i<position.count;i++){
  const r=Math.hypot(position.getX(i),position.getZ(i)),y=position.getY(i);
  assert.ok(r<=1.00001);
  if(y===.5&&r<1e-6)topCenter=true;
  if(y>.47&&y<.5&&r>.75&&r<.99)curved=true;
  assert.ok(uv.getY(i)>0&&uv.getY(i)<1);
 }
 assert.ok(topCenter&&curved);
 const map=postTexture();
 assert.equal(map.wrapS,T.RepeatWrapping);
 assert.equal(map.wrapT,T.ClampToEdgeWrapping);
 map.dispose();geo.dispose();
});

test('field hover follows only the requested live pole as the roster and world transform change',()=>{
 const view=createPlaygroundRoom({includeBackground:false,includeSky:false});
 try{
  view.group.position.set(1,2,-.3);
  for(const postCount of [1,8,3]){
   const {posts}=createPlaygroundLayout({postCount});
   view.update(0,{},posts);
   const poles=view.group.getObjectByName('playground-capture-posts');
   assert.equal(view.postTarget(postCount),null);
   for(const [i,p] of posts.entries()){
    const target=view.postTarget(p.id);
    assert.ok(!target.isInstancedMesh);
    assert.equal(target.geometry,poles.geometry);
    target.updateWorldMatrix(true,false);
    const instance=new T.Matrix4();poles.getMatrixAt(i,instance);
    assert.deepEqual(target.matrixWorld.elements,instance.premultiply(poles.matrixWorld).elements);
    const foot=new T.Vector3(0,-.5,0).applyMatrix4(target.matrixWorld);
    assert.ok(foot.distanceTo(new T.Vector3(p.x,p.y,p.z).add(view.group.position))<1e-5);
   }
  }
 }finally{view.dispose();}
});

test('contact at a post foot uses the active deck elevation and clears on map change',()=>{
 const contacts=createSurfaceContacts(0,8);
 contacts.begin();
 for(let i=0;i<8;i++)contacts.post({x:i,y:3.28,z:-11.05});
 contacts.end();
 assert.equal(contacts.mesh.count,8);
 const m=new T.Matrix4();contacts.mesh.getMatrixAt(7,m);
 assert.ok(Math.abs(m.elements[13]-3.285)<.00001);
 contacts.begin();contacts.end();assert.equal(contacts.mesh.visible,false);
 contacts.mesh.geometry.dispose();contacts.mesh.material.dispose();contacts.mesh.dispose();
});
