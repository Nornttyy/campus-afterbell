import test from 'node:test';
import assert from 'node:assert/strict';
import {Box3,Scene} from '../dist/vendor/three.module.js';
import {createPlaygroundLayout} from '../dist/playground-layout70.js';
import {looseItemView} from '../dist/field-fixtures116.js';
import {fitPrint} from '../dist/print-fit191.js';
import {ClassroomRound,chalkHit} from '../dist/classroom-rules.js';
import {CampusRoom} from '../dist/room-simulation.js';
import {campusScene} from './campus-geometry54-helpers.mjs';

test('both posts of all three vending-side notices stand on the outer lane seam',()=>{
 for(const options of [{},{width:43,length:78}]){
  const {track,notices,colliders}=createPlaygroundLayout(options),edge=track.cx-track.outerRadius;
  const boards=notices.filter(n=>n.id.startsWith('playground-vending-notice'));
  assert.equal(boards.length,3);
  for(const n of boards)for(const side of [-1,1]){
   const leg=colliders.find(c=>c.id===n.id+'-leg-'+side);
   assert.ok(Math.abs((leg.minX+leg.maxX)/2-edge)<1e-8);
   assert.ok(Math.abs((leg.minZ+leg.maxZ)/2-track.cz)<=track.straightHalf);
  }
 }
});
test('stunning a bound student cancels orange gum immediately and keeps the same occupied post',()=>{
 const r=new ClassroomRound({seed:91});r.start();
 const p=r.player,post=r.posts[0];
 Object.assign(p,{x:post.x,z:post.z-.39,seated:false,seatId:null,captivity:'bound',caught:true,postId:post.id});
 assert.equal(r.hold(true),true);r._advanceBoundBubble(p,.4);
 const hit=chalkHit({x:p.x,y:1.44,z:p.z-.28},{x:p.x,y:1.44,z:p.z},[p],r.books,r.map,r.layout);
 assert.equal(hit?.kind,'student');assert.equal(hit.id,p.id);
 const at=r.score;
 r.chalks.push({id:90,x:p.x,y:1.44,z:p.z-.28,vx:0,vy:0,vz:16,age:0});
 r._advanceChalk(.025);
 assert.equal(p.captivity,'bound');assert.equal(p.postId,post.id);assert.equal(p._bubbleElapsed,0);
 assert.equal(r.snapshot().player.bubble.available,false);assert.equal(r.hold(true),false);assert.equal(r.releaseUse(),false);
 r._advanceBoundBubble(p,2);assert.equal(r.score,at);
 r.elapsed=p._chalkUntil+.001;
 assert.equal(r.hold(true),true);assert.equal(p.postId,post.id);assert.equal(p.caught,true);
 assert.equal(r._stun(p),true);r._release(p);assert.equal(p.captivity,'stunned');
 r.elapsed=p._chalkUntil+.01;r._advanceCaptivity(.01);assert.equal(p.captivity,'free');
});
test('a remote stun clears the owner input, exam, door and button progress for both peers',()=>{
 const room=CampusRoom.forPlay({code:'991191',seed:44,map:'exam'});
 const teacher=room.join({rolePreference:'teacher'}),guest=room.join({});room.begin(teacher);
 for(let i=0;i<301;i++)room.tick(.1);
 const r=room.sim,p=guest.context.player;
 Object.assign(p,{_examMode:'paper',_examUse:2,_examElapsed:1.8,_examAnswers:1,_emote:{id:'wave'},_drawerOpen:true});
 Object.assign(guest.context,{holding:true,_movement:{x:1,z:0}});guest.doorUse=true;guest.doorProgress=.8;
 r.fixtureUses.set(p,{id:'radio',elapsed:1.9});r._stun(p);room.tick(.05);
 assert.equal(guest.doorUse,false);assert.equal(guest.context.holding,false);
 assert.equal(p._examMode,null);assert.equal(p._examElapsed,0);assert.equal(p._examAnswers,1);
 assert.equal(p._emote,null);assert.equal(r.fixtureUses.has(p),false);
 for(const peer of [teacher,guest])assert.ok(room.snapshot(peer).students.find(s=>s.id===p.id).stunLeft>0);
});
test('a ground model sits on its base at the enlarged scale and leaves the world on pickup',()=>{
 const view=looseItemView(new Scene());
 for(const kind of ['drink','chips','plunger','foodWaste']){
  view.update([{id:19,action:kind,dish:kind==='foodWaste'?'chips':null,x:0,y:.075,z:0,settled:true}]);
  const model=view.get(19);model.updateWorldMatrix(true,true);
  const bounds=new Box3().setFromObject(model,true);
  assert.ok(Math.abs(bounds.min.y)<.001,kind+' floats above the ground: '+bounds.min.y);
  view.update([]);assert.equal(view.get(19),undefined);
 }
});
test('a printed sheet fits without stretching and the classroom ceiling ends inside the shared wall',()=>{
 const [w,h]=fitPrint(.71,1.16,461/768);assert.ok(w<=.71&&h<=1.16);assert.equal(w/h,461/768);
 const f=campusScene();try{
  f.campus.setMap('toilet');f.scene.updateMatrixWorld(true);
  const room=new Box3().setFromObject(f.scene.getObjectByName('campus-ceiling-classroom'));
  const hall=new Box3().setFromObject(f.scene.getObjectByName('campus-ceiling-corridor'));
  assert.ok(Math.abs(room.max.x-hall.min.x)<.002);
  assert.ok(room.max.x<7.38);
 }finally{f.dispose();}
});
