import test from 'node:test';
import assert from 'node:assert/strict';
import {createSoloRound} from '../dist/solo-round.js';
import {CampusRoom,MAX_ROOM_PLAYERS} from '../dist/room-simulation.js';
import {CAMPUS_MAPS,LIFT,campusFloor,blocked,boardForMap,teachingRoomHeight,CEILING_HEIGHT} from '../dist/classroom-layout.js';
import {elevatorDuration} from '../dist/elevator-session.js';
import {MEAL_COUNT,QUESTION_COUNT,mealPortion,SERVING_BELTS,SERVING_LAP,SERVING_SOLIDS} from '../dist/upper-floors85.js';
import {paperQuestion} from '../dist/upper-floor-view85.js';
import {interactionIntent} from '../dist/interaction-intent54.js';

const enterLift=(p,i=0)=>Object.assign(p,{seated:false,x:LIFT.x+i*.25,z:LIFT.z});
for(const [index,map] of ['cafeteria','exam'].entries())test('the reopened '+map+' retains its floor number in solo and multiplayer',()=>{
 const floor=9+index;
 assert.equal(CAMPUS_MAPS[floor-1],map);assert.equal(campusFloor(map),floor);
 assert.equal(elevatorDuration('classroom',map),floor);assert.equal(elevatorDuration('cafeteria','exam'),3);
 for(const role of ['teacher','student']){
  const r=createSoloRound({role});r.start({gathering:true});enterLift(r.player);
  assert.equal(r.travelFloor(map),true);r.step(floor);
  assert.equal(r.snapshot().floor,floor);assert.equal(r.seats[0].map,map);assert.equal(r.snapshot().elevator.canTravel,false);
 }
 const room=new CampusRoom({code:'100009'}),host=room.join({name:'甲'}),guest=room.join({name:'乙'});
 enterLift(host.context.player);
 enterLift(guest.context.player,1);assert.throws(()=>room.command(guest,'travelFloor',[map]),/房主/);
 assert.ok(room.command(host,'travelFloor',[map]));room.tick(floor+1);
 for(const m of [host,guest]){const s=room.snapshot(m);assert.equal(s.floor,floor);assert.equal(s.map,map);assert.equal(s.elevator.used,true);}
 assert.equal(MAX_ROOM_PLAYERS,12);assert.throws(()=>new CampusRoom({code:'x',maxPlayers:13}),/2–12/);
});

test('two students cannot collect the same passing portion; return and next circuit work',()=>{
 const room=new CampusRoom({code:'caf',map:'cafeteria',seed:18});
 const lead=room.join({name:'老师',rolePreference:'teacher'}),a=room.join({name:'甲'}),b=room.join({name:'乙'});
 room.begin(lead);room.sim.stage='class';
 const food=mealPortion(0,0);
 assert.equal(blocked(food.x,food.z,.15,room.sim.layout),true);
 for(const m of [a,b])Object.assign(m.context.player,{x:food.x+.82,z:food.z,seated:false});
 assert.equal(room.command(a,'takeMeal',[0,food.lap]),true);assert.equal(room.command(b,'takeMeal',[0,food.lap]),false);
 assert.deepEqual(room.snapshot(b).mealsTaken,{0:0});assert.equal(room.snapshot(a).drawer.slots[0].action,food.action);
 assert.equal(room.command(a,'returnItem'),true);assert.equal(room.command(b,'takeMeal',[0,food.lap]),true);
 room.sim._sessionElapsed=26;const next=mealPortion(0,26);assert.equal(next.lap,1);
 Object.assign(a.context.player,{x:next.x+.8,z:next.z});assert.equal(room.command(a,'takeMeal',[0,next.lap]),true);
 assert.throws(()=>room.command(a,'takeMeal',[MEAL_COUNT,0]),/餐位/);assert.equal(room.snapshot(a).mealsTaken[0],1);
});

test('the exam requires reading a real card and writing its matching row, with interruptible holds',()=>{
 const r=createSoloRound({map:'exam',seed:73});r.start();const p=r.player;
 assert.equal(r.snapshot().drawer.slots.length,0);assert.equal(r.takePen(),false);
 assert.equal(r.setExamMode('card',0),false);r.setDrawerOpen(true);assert.equal(r.setExamMode('card',0),true);
 const q=r.snapshot().exam.card;r.setExamUse(-1);r.step(.7);assert.ok(r.snapshot().exam.progress>0);r.setExamUse(null);assert.equal(r.snapshot().exam.progress,0);
 r.setExamUse(-1);r.step(2);assert.equal(r.snapshot().exam.hint,q);assert.equal(r.score,0);r.setExamMode('close');
 assert.equal(r.setExamMode('paper'),true);assert.equal(r.setExamUse((q+1)%QUESTION_COUNT),false);
 assert.equal(r.setExamUse(q),true);r.step(.8);r.pause(true);assert.equal(r.snapshot().exam.progress,0);
 r.pause(false);r.setExamUse(q);r.step(2);assert.equal(r.score,q===11?4:2);assert.equal(r.snapshot().exam.answered,1<<q);assert.equal(r.setExamUse(q),false);
 r.setExamMode('close');r.setDrawerOpen(true);r.setExamMode('card',1);r.setExamUse(-1);r.step(2);const expired=r.snapshot().exam.card;r.setExamMode('close');r.step(10.1);
 assert.equal(r.setExamMode('paper'),true);assert.equal(r.setExamUse(expired),false);
 for(let i=0;i<12;i++)assert.equal(paperQuestion(i<6?.25:.70,1-(.193+(.5+i%6)*.12)),i);
 assert.equal(paperQuestion(.5,.98),null);assert.equal(p._examUse,null);
});
test('each exam guest gets a private card and the shared room scores the solved answer once',()=>{
 const room=new CampusRoom({code:'exam',map:'exam',seed:73}),h=room.join({name:'监考',rolePreference:'teacher'}),a=room.join({name:'甲'}),b=room.join({name:'乙'});
 room.begin(h);room.sim.stage='class';for(const m of [a,b]){const p=m.context.player,seat=room.sim.seats[p.id];Object.assign(p,{x:seat.x,z:seat.z,seated:true,seatId:seat.id});}
 assert.equal(room.snapshot(a).drawer.slots.length,0);assert.equal(room.command(a,'setDrawerOpen',[true]),true);
 assert.equal(room.command(a,'setExamMode',['card',0]),true);assert.equal(room.command(a,'setExamUse',[-1]),true);
 for(let i=0;i<121;i++)room.tick(1/60);const q=room.snapshot(a).exam.hint;assert.ok(Number.isInteger(q));assert.equal(room.snapshot(b).exam.hint,null);
 room.command(a,'setExamMode',['close']);room.command(a,'setExamMode',['paper']);room.command(a,'setExamUse',[q]);
 for(let i=0;i<121;i++)room.tick(1/60);assert.equal(room.snapshot(a).score,q===11?4:2);assert.equal(room.snapshot(b).score,q===11?4:2);
 assert.equal(room.snapshot(b).exam.answered,0);assert.equal(room.snapshot(a).exam.answered,1<<q);
 assert.throws(()=>room.command(h,'takeMeal',[0]),/不支持/);
});
test('live E and Q select one exam or meal action each',()=>{
 const r=createSoloRound({map:'exam'});r.start();let s=r.snapshot();assert.equal(interactionIntent(s,{kind:'exam-paper',id:2},'E').method,'setExamMode');
 r.setDrawerOpen(true);r.setExamMode('card',1);s=r.snapshot();assert.deepEqual(interactionIntent(s,{kind:'desk'},'Q').args,['close']);
 assert.equal(interactionIntent(s,{kind:'desk'},'E'),null);
});

test('a finished paper awards its completion bonus once and the desk supplies ordinary items afterwards',()=>{
 const r=createSoloRound({map:'exam',target:60,seed:73});r.start();
 // Keep the teacher looking at the board while exercising a long sequence of player input.
 r._perceive=()=>{};
 for(let i=0;i<12;i++){
  r.setDrawerOpen(true);
  const cards=r.snapshot().exam.cards;
  const slot=cards[i%3]!=null?i%3:cards.findIndex(q=>q!=null);
  assert.equal(r.setExamMode('card',slot),true);
  assert.equal(r.setExamUse(-1),true);r.step(2);const q=r.snapshot().exam.hint;
  assert.ok(Number.isInteger(q));r.setExamMode('close');r.setExamMode('paper');r.setExamUse(q);r.step(2.02);r.setExamMode('close');
 }
 assert.equal(r.score,31);assert.equal(r.snapshot().exam.complete,true);assert.equal(r.setDrawerOpen(true),true);assert.equal(r.setExamMode('card',0),false);assert.equal(r.snapshot().drawer.slots.length,3);assert.equal(r.takeSlot(0),true);
});

test('the serving belts dispense available foods with matching inventory',async()=>{
 const {createDeskItem}=await import('../dist/game-actors.js');
 const r=createSoloRound({map:'cafeteria',seed:73});r.start();
 for(const [id,dish]of [[4,'burger'],[5,'drink']]){
  const p=mealPortion(id,r._sessionElapsed);assert.equal(p.dish,dish);
  const mesh=createDeskItem(dish);assert.ok(mesh.isObject3D);let triangles=0;
  mesh.traverse(o=>{if(o.isMesh)triangles+=(o.geometry.index?.count||o.geometry.attributes.position.count)/3;});assert.ok(triangles>0&&triangles<=8000);
  Object.assign(r.player,{seated:false,x:p.x+.8,z:p.z});assert.equal(r.takeMeal(id),true);assert.equal(r.snapshot().drawer.source.dish,dish);
  r.setLook(0,1.20);assert.equal(r.hold(true),true);r.step(2.05);assert.equal(r.snapshot().drawer.drawnSlot,null);
 }
 assert.ok(r.score>=2&&r.score<=3.6);
});

test('each dish follows a printed L around its corner and stays on the counter through lap wrap',async()=>{
 const T=await import('../dist/vendor/three.module.js');
 const {createUpperFloorView}=await import('../dist/upper-floor-view85.js');
 const scene=new T.Scene(),unit=new T.BoxGeometry();
 const view=createUpperFloorView({scene,box(m,p,s,r,g){
  const mesh=new T.Mesh(unit,m);mesh.scale.set(...s);mesh.position.set(...p);g.add(mesh);
 },mat:(color,opts)=>new T.MeshBasicMaterial({color,map:opts?.map||null}),texture:()=>new T.Texture()});
 try{
  view.setMap('cafeteria');
  const strips=[],caps=[];
  view.root.traverse(o=>{
   if(o.material?.map?.wrapT===T.RepeatWrapping)strips.push(o);
   if(o.geometry===unit&&Math.abs(o.position.y+o.scale.y/2-SERVING_BELTS[0].top)<1e-6)caps.push(o);
  });
  assert.equal(strips.length,4);
  assert.equal(caps.length,SERVING_SOLIDS.length);
  for(const s of SERVING_SOLIDS)assert.ok(caps.some(o=>Math.abs(o.position.x-o.scale.x/2-s.minX)<1e-6&&Math.abs(o.position.x+o.scale.x/2-s.maxX)<1e-6&&Math.abs(o.position.z-o.scale.z/2-s.minZ)<1e-6&&Math.abs(o.position.z+o.scale.z/2-s.maxZ)<1e-6));
  const ray=new T.Raycaster(),visited=new Map(),phases=new Map();
  for(const time of [...Array.from({length:100},(_,i)=>SERVING_LAP*i/100),SERVING_LAP-.01,SERVING_LAP+.01]){
   view.update({sceneElapsed:time});scene.updateMatrixWorld(true);
   for(let id=0;id<MEAL_COUNT;id++){
    const p=mealPortion(id,time),carrier=view.target('meal',id);
    assert.ok(carrier.visible&&carrier.children.length===1);
    assert.deepEqual(carrier.position.toArray(),[p.x,p.y,p.z]);
    if(time===0){
     const bounds=new T.Box3().setFromObject(carrier,true);
     assert.ok(Math.abs(bounds.min.y-SERVING_BELTS[0].top)<.009);
    }
    const part=SERVING_SOLIDS.find(b=>p.x>=b.minX&&p.x<=b.maxX&&p.z>=b.minZ&&p.z<=b.maxZ);
    assert.ok(part,'portion '+id+' above an aisle at '+time);
    if(!visited.has(id))visited.set(id,new Set());
    visited.get(id).add(part.id);
    ray.set(new T.Vector3(p.x,2,p.z),new T.Vector3(0,-1,0));
    const hit=ray.intersectObjects(strips,false)[0];
    assert.ok(hit,'visible conveyor under portion '+id+' at '+time);
    const map=hit.object.material.map,phase=hit.uv.y*map.repeat.y+map.offset.y;
    if(!phases.has(id))phases.set(id,phase);
    const delta=phase-phases.get(id);
    assert.ok(Math.abs(delta-Math.round(delta))<1e-6,'conveyor slip at '+time);
   }
  }
  for(const parts of visited.values()){
   assert.equal(parts.size,2,'one longitudinal strip and its own return');
   assert.equal(new Set([...parts].map(id=>id.slice(0,id.lastIndexOf('-')))).size,1);
  }
 }finally{view.dispose();unit.dispose();}
});

test('the visible E target and the host agree on meals at all four inward returns',async()=>{
 const T=await import('../dist/vendor/three.module.js');
 const {createUpperFloorView}=await import('../dist/upper-floor-view85.js');
 const view=createUpperFloorView({scene:new T.Scene(),box(){},mat:(color,opts)=>new T.MeshBasicMaterial({color,map:opts?.map||null}),texture:()=>new T.Texture()});
 const round=createSoloRound({map:'cafeteria',seed:73});round.start();
 try{
  view.setMap('cafeteria');
  for(const b of SERVING_BELTS)for(const run of b.runs){
   const id=b.id*MEAL_COUNT/2+(run.front?0:1);
   const phase=run.path[0].z===run.path[1].z?.03:.97;
   const time=SERVING_LAP*((phase-id%5/5+1)%1);
   const portion=mealPortion(id,time);
   round._sessionElapsed=time;
   Object.assign(round.player,{x:0,z:portion.z,seated:false,seatId:null});
   assert.ok(!blocked(0,portion.z,.23,round.layout));
   const state=round.snapshot();
   view.update(state);
   const target=view.targets(state).find(t=>t.id===id);
   assert.ok(target);
   const intent=interactionIntent(state,target,'E');
   assert.deepEqual(intent.args,[id,portion.lap]);
   assert.ok(round.takeMeal(...intent.args));
   view.update(round.snapshot());assert.equal(view.target('meal',id).visible,false);
   assert.ok(round.returnItem());view.update(round.snapshot());assert.equal(view.target('meal',id).visible,true);
  }
 }finally{view.dispose();}
});

test('first-person answer slip shares the palm render pass and leaves the hand on return',async()=>{
 const T=await import('../dist/vendor/three.module.js');
 const {createUpperFloorView}=await import('../dist/upper-floor-view85.js');
 const scene=new T.Scene(),handScene=new T.Scene(),palm=new T.Group(),observerHand=new T.Group();
 handScene.add(palm);scene.add(observerHand);
 const view=createUpperFloorView({scene,box(){},mat:(color,opts)=>new T.MeshBasicMaterial({color,map:opts?.map||null}),texture:()=>new T.Texture()});
 const seat={id:0,deskX:1,deskZ:2,yaw:.7};view.setMap('exam');view.setSeats([seat]);
 const state={player:{seated:true,seatId:0},students:[{readingAnswer:true,seated:true,seatId:1}],exam:{mode:'card',cards:[0,1],card:0},drawer:{open:true}};
 try{
  view.setReaderHand(1,observerHand);view.update(state);
  const tip=new T.Vector3(.02,.04,.01),hand={group:palm,setCurl(){},indexTip:()=>tip.clone(),aimThumb(){}};
  view.gripAnswerSlip(hand);
  const card=palm.getObjectByName('answer-card-in-hand');assert.ok(card?.visible);assert.equal(card.parent,palm);
  const contact=card.worldToLocal(palm.localToWorld(tip.clone()));
  assert.ok(Math.abs(contact.x+.113)<1e-6&&Math.abs(contact.z+.005)<1e-6);
  assert.ok(contact.y<-.11&&contact.y>-.155,'grip stays at the lower left edge, below the answer');
  assert.equal(observerHand.children.filter(o=>o.visible).length,1);
  state.exam.mode=null;state.students=[];view.update(state);assert.equal(card.visible,false);assert.equal(observerHand.children[0].visible,false);
 }finally{view.dispose();}
 assert.equal(palm.children.length,0);assert.equal(observerHand.children.length,0);
});

test('a delayed pickup from lap zero cannot claim a fresh meal on the next lap',()=>{
 const room=new CampusRoom({code:'287287',map:'cafeteria',seed:73}),lead=room.join({rolePreference:'teacher'}),a=room.join({}),b=room.join({});
 room.begin(lead);room.sim.stage='class';
 const prev=mealPortion(0,0),next=mealPortion(0,26);
 const old=interactionIntent(room.snapshot(a),{kind:'meal',id:0,lap:prev.lap},'E');
 assert.deepEqual(old.args,[0,0]);
 room.sim._sessionElapsed=26;
 for(const m of [a,b])Object.assign(m.context.player,{x:next.x+.82,z:next.z,seated:false});
 assert.equal(room.command(a,old.method,old.args),false);assert.deepEqual(room.snapshot(b).mealsTaken,{});
 assert.throws(()=>room.command(a,'takeMeal',[0,-1]),/餐/);
 assert.throws(()=>room.command(a,'takeMeal',[0]),/餐/);
 const fresh=interactionIntent(room.snapshot(b),{kind:'meal',id:0,lap:next.lap},'E');
 assert.equal(room.command(b,fresh.method,fresh.args),true);assert.equal(room.command(a,fresh.method,fresh.args),false);
 assert.equal(room.snapshot(b).drawer.source.lap,1);assert.equal(room.snapshot(a).mealsTaken[0],1);
});

test('the exam banner hangs above the teaching board and clears the rear display',async()=>{
 const T=await import('../dist/vendor/three.module.js');
 const {createUpperFloorView}=await import('../dist/upper-floor-view85.js');
 const view=createUpperFloorView({scene:new T.Scene(),box(){},mat:(color,opts)=>new T.MeshBasicMaterial({color,map:opts?.map||null}),texture:()=>new T.Texture()});
 try{
  view.setMap('exam');
  const banner=view.root.getObjectByName('exam-front-banner'),board=boardForMap('exam');
  const extent=new T.Box3().setFromObject(banner);
  const trim=teachingRoomHeight('exam')-(CEILING_HEIGHT-4.177);
  assert.ok(extent.min.y>3.49&&extent.max.y<trim);
  const size=extent.getSize(new T.Vector3()),uv=banner.material.map.repeat;
  assert.ok(size.x>6.3&&size.x<7.49&&size.y>.75);
  assert.ok(Math.abs(size.x/size.y-uv.x*1080/(uv.y*378))<.001);
  assert.ok(Math.abs(board.z-banner.position.z)<1.5);
  assert.ok(banner.getWorldDirection(new T.Vector3()).z*(board.z-banner.position.z)>0);
  view.setMap('cafeteria');assert.equal(banner.parent.visible,false);
 }finally{view.dispose();}
});
