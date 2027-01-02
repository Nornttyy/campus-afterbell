import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.js';
import {studentRims,createStudentRimPass} from '../dist/student-rim458.js';
import {CampusRoom} from '../server/room-simulation.js';
import {equipLoose} from '../dist/field-items116.js';

function fixture(t){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(),roots=studentRims(scene);
 const pass=createStudentRimPass();
 const torso=new T.SkinnedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial());
 const arm=new T.Bone();torso.add(arm);torso.bind(new T.Skeleton([arm]));
 const root=new T.Group(),packet=new T.Mesh();
 root.add(torso,packet);
 const calls=[],target={width:640,height:360},renderer={
  autoClear:true,current:target,alpha:.65,color:new T.Color(0x423b50),
  getRenderTarget(){return this.current;},getActiveCubeFace(){return 0;},getActiveMipmapLevel(){return 0;},
  getClearColor(c){return c.copy(this.color);},getClearAlpha(){return this.alpha;},
  setClearColor(c,a){this.color.set(c);this.alpha=a;},setRenderTarget(value){this.current=value;},
  clear(){assert.notEqual(this.current,target);},
  render(s,c){calls.push({target:this.current,camera:c,meshes:s.children.slice()});}
 };
 t.after(()=>{
  roots.dispose();pass.dispose();
  for(const mesh of [torso,packet]){mesh.geometry.dispose();mesh.material.dispose();}
  torso.skeleton.dispose();
 });
 return {scene,roots,camera,pass,target,torso,root,renderer,calls};
}

test('the observer contour follows the live rig and leaves the rest of the scene depth intact',t=>{
 const {pass,scene,roots,camera,target,torso,root,renderer,calls}=fixture(t);
 const render=()=>pass.render(renderer,scene,camera);
 render();assert.equal(calls.length,0);
 root.position.set(2,1,-4);root.scale.setScalar(.34);
 const original=torso.material;
 roots.add(root);
 render();
 assert.equal(calls.length,2);
 const [body,overlay]=calls;
 assert.equal(body.meshes.length,1,'held props are not part of the skin');
 const part=body.meshes[0];
 assert.notEqual(part,torso);assert.equal(part.geometry,torso.geometry);assert.equal(part.skeleton,torso.skeleton);
 assert.equal(original,torso.material);
 assert.deepEqual(part.matrix.elements,torso.matrixWorld.elements);
 const rim=overlay.meshes[0].material;
 assert.equal(overlay.target,target);
 assert.equal(rim.transparent,true);assert.equal(rim.depthTest,true);assert.equal(rim.depthWrite,false);
 assert.match(rim.fragmentShader,/gl_FragDepth\s*=\s*z/);
 assert.equal(rim.uniforms.skinDepth.value,body.target.depthTexture);
 assert.equal(body.target.width,640);
 assert.equal(renderer.autoClear,true);assert.equal(renderer.getClearAlpha(),.65);
 assert.equal(renderer.color.getHex(),0x423b50);
 roots.begin();root.position.x=-1;roots.add(root);
 target.width=720;render();
 assert.equal(calls[2].meshes[0],part);
 assert.equal(part.matrix.elements[12],-1);
 assert.equal(calls[2].target.width,720);
 roots.begin();render();assert.equal(calls.length,4,'no stale contour after expiry');
});

test('a local player has no outline inside their camera, but can see their outline in a mirror',t=>{
 const {pass,scene,roots,camera,target,renderer,root,calls}=fixture(t);
 roots.add(root,camera);
 pass.render(renderer,scene,camera);
 pass.render(renderer,new T.Scene(),new T.PerspectiveCamera());
 assert.equal(calls.length,0);
 pass.render(renderer,scene,new T.PerspectiveCamera());
 assert.equal(calls.length,2);
 renderer.render=()=>{throw new Error('interrupted');};
 assert.throws(()=>pass.render(renderer,scene,new T.PerspectiveCamera()),/interrupted/);
 assert.equal(renderer.current,target);
 assert.equal(renderer.autoClear,true);assert.equal(renderer.getClearAlpha(),.65);
 assert.equal(renderer.color.getHex(),0x423b50);
});

test('a real potion reaches teacher and teammate snapshots without making the student detectable',()=>{
 const room=new CampusRoom({code:'458458',map:'classroom',seed:73});
 const teacher=room.join({rolePreference:'teacher'}),student=room.join({name:'A'}),peer=room.join({name:'B'});
 room.begin(teacher);for(let i=0;i<302;i++)room.tick(.1);
 const body=student.context.player;
 Object.assign(body,{seated:false,seatId:null,captivity:'free',caught:false,visible:true,x:0,z:2,pitch:1.24});
 room.withMember(student,sim=>equipLoose(sim,body,'invisibility'));
 assert.equal(room.command(student,'hold',[true]),true);
 for(let i=0;i<18;i++)room.tick(.1);
 room.command(student,'hold',[false]);
 const see=m=>room.snapshot(m).students.find(o=>o.id===student.studentId);
 for(const member of [teacher,peer]){
  assert.equal(see(member).invisible,true);assert.equal(see(member).visible,true);
  assert.ok(!room.snapshot(member).player.invisible);
 }
 assert.ok(room.snapshot(student).player.invisible);
 assert.equal(room.sim._canSee(room.teacherActor,body),false);
 body._invisibleUntil=room.sim.elapsed+.15;
 room.tick(.1);room.tick(.1);
 for(const member of [teacher,peer])assert.ok(!see(member).invisible);
 assert.ok(!room.snapshot(student).player.invisible);
});
