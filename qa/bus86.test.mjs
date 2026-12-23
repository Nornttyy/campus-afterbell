import test from 'node:test';
import assert from 'node:assert/strict';
import {createSoloRound,SoloTeacherRound,SoloStudentRound} from '../dist/solo-round.js';
import {CampusRoom} from '../dist/room-simulation.js';
import {BUS,coachWindowBays,BUS_POSTS,BUS_SEATS,BUS_RESTROOM,coachDoorSolids,BUS_FURNITURE,COACH_STORAGE,coachStorageFor,coachSeatAhead,hasCoachBulkhead,busSight,busFloorHeight,busBlocked,onBusStair,busRoute,moveOnBus} from '../dist/bus-layout86.js';
import {stallPoint,stallFrontZ,toiletDoorPose,toiletDoorSolids} from '../dist/toilet-layout70.js';
import {LIFT,postApproach,createLayoutContext,clearWallSegment,actorFloorHeight} from '../dist/classroom-layout.js';
import {elevatorDuration} from '../dist/elevator-session.js';
import {canSee,chalkHit} from '../dist/classroom-rules.js';
import {surveillanceMounts,reachesSurveillance} from '../dist/surveillance54.js';
import {ordinaryStudyState} from '../dist/npc-study58.js';
import {teacherViewHeight} from '../dist/camera-height58.js';

test('solo and multiplayer can board the ground-floor excursion',()=>{
 for(const role of ['teacher','student']){
  const r=createSoloRound({role});r.start({gathering:true});Object.assign(r.player,{x:LIFT.x,z:LIFT.z,seated:false});
  assert.ok(r.travelFloor('bus'));r.step(elevatorDuration('classroom','bus'));assert.equal(r.snapshot().floor,0);
 }
 const room=CampusRoom.forPlay({code:'860086'}),a=room.join({name:'甲'}),b=room.join({name:'乙'});
 for(const m of [a,b])Object.assign(m.context.player,{x:LIFT.x,z:LIFT.z,seated:false});
 assert.ok(room.command(a,'travelFloor',['bus']));room.tick(elevatorDuration('classroom','bus'));
 for(const m of [a,b]){assert.equal(room.snapshot(m).map,'bus');assert.equal(room.snapshot(m).floor,0);}
});
test('two diagonal flights rise in opposite directions and both have walkable landings',()=>{
 for(const f of BUS.flights){
  const z=(f.minZ+f.maxZ)/2,start=f.rise>0?f.minX:f.maxX,end=f.rise>0?f.maxX:f.minX;
  const lower={x:start-f.rise*.30,z,busDeck:0},upper=moveOnBus(lower,end-start+f.rise*.60,0);
  assert.equal(upper.busDeck,1);assert.ok(Math.abs(upper.x-end-f.rise*.30)<.001);
  const down=moveOnBus(upper,lower.x-upper.x,0);assert.equal(down.busDeck,0);
 }
 assert.deepEqual([0,1].map(deck=>BUS_SEATS.filter(s=>s.busDeck===deck).length),[16,22]);
 assert.equal(BUS_SEATS.filter(s=>s.surface==='bus-table').length,4);
});

test('the front profile is solid at the stop, with a walkable strip around the bonnet',()=>{
 const {nose,body,apron}=BUS,mid=(body.minZ+body.maxZ)*.5;
 assert.ok(nose.glassTop<body.maxX && nose.glassBase>body.maxX && nose.tip>nose.glassBase);
 const x=(apron.maxX+nose.tip)/2,from={x,z:body.maxZ+.48,busDeck:0};
 const to=moveOnBus(from,0,body.minZ-.45-from.z,.22);
 assert.ok(to.z<body.minZ-.44);
 assert.equal(busBlocked(nose.tip-.07,mid,.12,0),true);
 const edge=moveOnBus({x,z:mid,busDeck:0},-1,0,.22);
 assert.ok(edge.x>=nose.tip+.219 && edge.x<x);
 assert.ok(!busBlocked(nose.tip+.26,mid,.22,0));
});
test('the four trays sit inside the table lip and each seat locker has a solid backing',()=>{
 for(const s of BUS_SEATS){
  const unit=coachStorageFor(s);
  if(s.surface==='bus-table'){
   const reach=Math.hypot(s.deskX-s.x,s.deskZ-s.z)-unit.inset-unit.depth/2;
   const offset=reach-(BUS.table.chairDistance-BUS.table.size/2);
   assert.ok(offset>=0&&offset<.065);
   continue;
  }
  if(hasCoachBulkhead(s)){
   assert.ok(BUS_FURNITURE.some(f=>f.id==='coach-bulkhead-'+s.id));
  }else{
   const ahead=coachSeatAhead(s);
   assert.ok(ahead.z===s.z && ahead.busDeck===s.busDeck);
   const gap=ahead.x-s.deskX-unit.depth/2;
   assert.ok(gap>.30&&gap<.5);
  }
 }
});
test('the rear flight and the shortened twin cubicles leave the end of the lower aisle open',()=>{
 const mid=(BUS.body.minZ+BUS.body.maxZ)*.5;
 const end=moveOnBus({x:-1,z:mid,busDeck:0},-4.55,0,.22);
 assert.ok(Math.abs(end.x+5.55)<.001);
 assert.ok(busSight({x:4.8,z:mid},end));
});
function walk(from,to,ctx={},radius=.18){
 const path=busRoute(from,to,radius,ctx);assert.ok(path.length,'reachable '+JSON.stringify(to));let p={busDeck:0,...from};
 for(const q of path){const dx=q.x-p.x,dz=q.z-p.z,n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.08));
  for(let i=0;i<n;i++){const old=p;p=moveOnBus(p,dx/n,dz/n,radius,ctx);if(p.busDeck!==old.busDeck)assert.ok(onBusStair(p.x,p.z));assert.ok(Math.abs(busFloorHeight(p.x,p.z,p.busDeck)-busFloorHeight(old.x,old.z,old.busDeck))<.13);}
 }
 assert.ok(Math.hypot(p.x-to.x,p.z-to.z)<.01);assert.equal(p.busDeck,to.busDeck||0);return p;
}
test('every passenger can reach a seat, use its storage and get back to the aisle without crossing a bulkhead',()=>{
 const origin={x:BUS.cab.doorX,z:(BUS.body.maxZ+BUS.cab.z)/2,busDeck:0};
 const panels=BUS_FURNITURE.filter(f=>f.id.startsWith('coach-bulkhead-'));
 assert.equal(panels.filter(f=>f.minY===BUS.low).length,4);
 for(const panel of panels){
  assert.ok(Math.abs(panel.maxZ-panel.minZ-COACH_STORAGE.endWidth)<1e-6);
  assert.ok(busBlocked(panel.maxX-.004,panel.minZ+.01,.001,Number(panel.minY===BUS.high)));
 }
 const middle=(BUS.body.minZ+BUS.body.maxZ)/2;
 for(const z of [middle-.48,middle+.48]){
  const end=moveOnBus({x:5.7,z,busDeck:0},-7,0,.22);
  assert.ok(Math.abs(end.x+1.3)<.001);
 }
 const round=new SoloStudentRound({map:'bus'});round.start();
 // Vacate the seats to visit each one on the same floor in a running class.
 for(const a of round.students)a.seated=false;
 for(const s of BUS_SEATS){
  const target={x:s.exitX,z:s.exitZ,busDeck:s.busDeck};
  walk(origin,target);
  Object.assign(round.player,target);
  assert.equal(round.interact(s.id),'seated','sit '+s.id);
  assert.equal(round.setDrawerOpen(true),true,'open '+s.id);
  assert.equal(round.setDrawerOpen(false),true);
  assert.equal(round.interact(),'stood','stand '+s.id);
  walk(round.player,origin);
 }
});
test('the two saloons share a footprint and connect only on the flight of stairs',()=>{
 const origin={x:(BUS.lift.minX+BUS.lift.maxX)/2,z:(BUS.lift.minZ+BUS.lift.maxZ)/2},a=walk(origin,{x:-4.38,z:-12.77,busDeck:0}),b=walk(a,{x:6.03,z:-12.91,busDeck:1}),c=walk(b,{x:9.70,z:-13.1,busDeck:0});
 assert.equal(actorFloorHeight(b,'bus'),BUS.high);assert.equal(actorFloorHeight(c,'bus'),BUS.low);
 assert.ok(busBlocked(BUS.body.minX,-14,.2,1));assert.ok(busBlocked(7.19,0,.18,0));assert.ok(busBlocked(10.05,BUS.body.maxZ,.18,0,{busDeparted:true}));
 const cross=moveOnBus({x:7,z:BUS.body.maxZ-.3,busDeck:1},0,2);assert.ok(cross.z<BUS.body.maxZ);
 const layout=createLayoutContext(BUS_SEATS),upper={...b,x:6.32,z:-13.12,yaw:0},lower={...upper,z:-12.91,busDeck:0};
 assert.equal(clearWallSegment(upper,lower,layout),false);assert.equal(canSee(upper,lower,[],layout),false);
 assert.equal(chalkHit({x:6.3,z:-13,y:BUS.low+1.6},{x:6.3,z:-13,y:BUS.high+1.4},[],[],'bus',layout)?.kind,'wall');
});
test('every seat admits an ordinary-speed arrival before the bell, with no duplicated assignments',()=>{
 const r=new SoloTeacherRound({map:'bus'});r.start({gathering:true});assert.ok(r.startBell());assert.equal(r.layout.officeLocked,true);
 assert.equal(busBlocked(BUS.cab.doorX,BUS.cab.z-.14,.18,0,r.layout),true);
 for(let i=0;i<30;i++)r.step(1);assert.equal(r.stage,'class');assert.equal(r._seatingRoutes.size,0);
 assert.equal(r.students.filter(s=>s.seated).length,BUS_SEATS.length);assert.equal(new Set(r.students.map(s=>s.seatId)).size,38);
 for(const s of r.students){const seat=BUS_SEATS[s.seatId];assert.equal(s.busDeck,seat.busDeck);assert.equal(actorFloorHeight(s,'bus'),seat.supportHeight);assert.equal(busBlocked(seat.exitX,seat.exitZ,.18,seat.busDeck),false);}
});
test('the bell boards a student waiting at the station and their cabin cabinet remains usable',()=>{
 const r=new SoloStudentRound({map:'bus'});r.start({gathering:true});assert.ok(r.startBell());
 for(let i=0;i<29;i++)r.step(1);assert.equal(r.snapshot().busDeparted,false);
 r.step(1);assert.equal(r.snapshot().busDeparted,true);
 const seat=BUS_SEATS[r.player.seatId],p=r.player;assert.ok(p.seated);assert.equal(p.busDeck,seat.busDeck);
 assert.equal(r.setDrawerOpen(true),true);assert.equal(r.snapshot().drawer.slots.length,3);
 assert.ok(r.setDrawerOpen(false));r.step(.25);assert.equal(r.snapshot().busDeparted,true);assert.equal(r.interact(),'stood');assert.equal(r.layout.busDeparted,true);
 const before=r.snapshot().busDepartureAt;r.step(.5);assert.equal(r.snapshot().busDepartureAt,before);
});
test('lower passengers look around, upper pupils can read, and camera control stays on its own deck',()=>{
 const top={id:3,busDeck:1,seatYaw:0,x:0,z:-13},low={...top,busDeck:0};
 assert.ok(Array.from({length:40},(_,i)=>ordinaryStudyState(low,null,i,0,'bus')).every(s=>s.mood==='riding'&&!s.studyBookHeld));
 assert.ok(Array.from({length:40},(_,i)=>ordinaryStudyState(top,null,i,0,'bus')).some(s=>s.studyBookHeld));
 const r=new SoloTeacherRound({map:'bus'});r.start();const mounts=surveillanceMounts('bus');assert.deepEqual(mounts.map(m=>m.busDeck),[0,1]);
 for(const m of mounts){
  const nx=Math.sin(m.wallYaw),nz=Math.cos(m.wallYaw),distance=1.05;
  Object.assign(r.player,{x:m.panel.x+distance*nx,z:m.panel.z+distance*nz,busDeck:m.busDeck,
   yaw:Math.atan2(-nx,-nz),pitch:Math.atan2(teacherViewHeight(r.player)-m.panel.y,distance)});
  assert.ok(reachesSurveillance(r,m.id));r.player.busDeck=1-m.busDeck;assert.equal(reachesSurveillance(r,m.id),false);
 }
});

test('left station door is shut through recess and opens onto the yard at the bell',()=>{
 const r=new SoloStudentRound({map:'bus'});r.start({gathering:true});
 const d=BUS.stationDoor,z=(d.minZ+d.maxZ)/2,start={x:d.x+.65,z,busDeck:0};
 const cross=()=>moveOnBus(start,-1.3,0,.18,r.layout);
 assert.ok(d.x<BUS.lift.minX);
 assert.equal(r.setSchoolDoor('rear',false),false);
 assert.ok(cross().x>d.x);
 assert.ok(r.startBell());r.step(1);
 assert.ok(cross().x<d.x-.5);
 const room=CampusRoom.forPlay({code:'860087'}),a=room.join({name:'甲'}),b=room.join({name:'乙'});
 for(const m of [a,b])Object.assign(m.context.player,{x:LIFT.x,z:LIFT.z,seated:false});
 assert.ok(room.command(a,'travelFloor',['bus']));room.tick(elevatorDuration('classroom','bus'));
 for(const m of [a,b]){
  Object.assign(m.context.player,start);
  assert.equal(room.command(m,'setDoorUse',[true,false,'rear']),false);
  assert.equal(room.snapshot(m).doorMotion.rear.amount,0);
 }
});

test('both coach cubicles admit players and support the same cabinet, flush and plunger as the toilet floor',()=>{
 for(const id of [38,39]){
  const r=new SoloStudentRound({map:'bus'});r.start();r._advanceTeacher=()=>{};
  const p=r.player,seat=r.seats[id];
  const stall=BUS_RESTROOM.stalls.find(s=>s.id===id),front=stallFrontZ(stall);
  const dx=Math.round(Math.sin(stall.yaw)),dz=Math.round(Math.cos(stall.yaw));
  const fromDoor=q=>(q.x-stall.x)*dx+(q.z-stall.z)*dz-front;
  assert.ok(fromDoor(seat)<-.9);
  assert.ok(Math.abs(toiletDoorSolids(stall,0)[0].maxY-stall.panelHeight-.06)<1e-6);
  Object.assign(p,{seated:false,seatId:null,busDeck:0,...stallPoint(stall,.32,front+.45)});
  const walkIn=actor=>moveOnBus(actor,-dx*.92,-dz*.92,.18,r.layout);
  assert.ok(fromDoor(walkIn(p))>.17,'closed door blocks the aisle');
  assert.ok(r.toggleToiletDoor(id));r.step(.55);
  assert.ok(fromDoor(walkIn({...p,isPlayer:false,networkHuman:false}))>.17);
  Object.assign(p,walkIn(p));assert.ok(fromDoor(p)<-.4);
  assert.equal(r.interact(id),'seated');assert.equal(r.setDrawerOpen(true),true);
  assert.equal(r.snapshot().drawer.slots.length,2);
  p._slots[0].action='drink';assert.ok(r.takeSlot(0));
  r.setLook(stall.yaw,1.1);r._drawerRoll=()=>.04;assert.ok(r.dropIntoToilet(id));
  assert.ok(r.snapshot().toiletClogs[id]);assert.equal(r.snapshot().toiletFlushes[id].item,'drink');
  const tool=[...r.groundItems.values()].find(t=>t.action==='plunger'&&Math.hypot(t.x-seat.x,t.z-seat.z)<.65);
  assert.ok(tool);assert.equal(r.takeGroundItem(tool.id),false);
  assert.equal(r.interact(),'stood');assert.ok(r.takeGroundItem(tool.id));
  assert.ok(r.startMapActivity('plunge',id));r.step(2.15);assert.equal(r.toiletClogs[id],false);
  assert.equal(r.groundItems.get(tool.id),tool);
 }
});

test('two players share the coach stall door and cannot flush through the deck above it',()=>{
 const room=new CampusRoom({map:'bus',seed:42});
 const host=room.join({rolePreference:'teacher'}),a=room.join({}),b=room.join({});
 room.begin(host);room.sim.stage='class';
 const id=38,seat=room.sim.seats[id],player=a.context.player;
 Object.assign(player,{...stallPoint(seat,.5,2.12),seated:false,seatId:null,busDeck:0});
 assert.ok(room.command(a,'toggleToiletDoor',[id]));room.tick(.55);
 const opened=room.snapshot(a).toiletDoors[id];assert.ok(opened>.95);assert.equal(room.snapshot(b).toiletDoors[id],opened);
 Object.assign(player,{...stallPoint(seat,0,.75),busDeck:1,pitch:1.2,_selectedSlot:0,_drawnSlot:0});
 player._slots=[{id:0,action:'drink',heldBy:player.id,progress:0,temporary:true}];
 assert.equal(room.command(a,'dropIntoToilet',[id]),false);
 player.busDeck=0;assert.ok(room.command(a,'dropIntoToilet',[id]));
 for(const member of [a,b])assert.equal(room.snapshot(member).toiletFlushes[id].item,'drink');
});

test('both stair landings have room for a passenger to step completely off in either direction',()=>{
 for(const flight of BUS.flights){
  const z=(flight.minZ+flight.maxZ)/2;
  for(const deck of [0,1]){
   const dir=deck===0?flight.rise:-flight.rise;
   const entry=dir>0?flight.minX:flight.maxX,exit=dir>0?flight.maxX:flight.minX;
   const start={busDeck:deck,x:entry-.81*dir,z},end=moveOnBus(start,exit-entry+1.62*dir,0,.18);
   assert.equal(end.busDeck,1-deck);assert.ok(Math.abs(end.x-(exit+.81*dir))<.002);
  }
 }
});

test('all four seats around the upper table keep their own book on the wood through a reading and writing cycle',async()=>{
 const {TEXTBOOK,bookAngle,bookSpineHeight,BOOK_COVER_FACE}=await import('../dist/study-book58.js');
 const {table}=BUS,seats=BUS_SEATS.filter(s=>s.surface==='bus-table');
 for(const raised of [false,true]){
  const pitch=bookAngle(Number(raised));
  const innerRadius=table.chairDistance-(raised?TEXTBOOK.seatDistance:TEXTBOOK.flatSeatDistance)-(TEXTBOOK.leafHeight+.002)*Math.sin(pitch)-BOOK_COVER_FACE;
  assert.ok(innerRadius>TEXTBOOK.leafWidth+.002,'adjacent page corners meet');
  assert.ok(Math.abs(bookSpineHeight(pitch)-table.top-BOOK_COVER_FACE*Math.sin(pitch))<.0001);
  for(const seat of seats){
   const offset=raised?TEXTBOOK.seatDistance:TEXTBOOK.flatSeatDistance;
   const outerRadius=table.chairDistance-offset+TEXTBOOK.leafWidth*Math.sin(TEXTBOOK.leafYaw)+BOOK_COVER_FACE;
   assert.ok(outerRadius<table.size/2-.01);
   assert.ok(Math.abs(Math.hypot(seat.deskX-seat.x,seat.deskZ-seat.z)-TEXTBOOK.deskInset-TEXTBOOK.seatDistance)<1e-6);
  }
 }
});

test('the passenger entrance faces the cab, with an accessible writing position beyond the sliding door',()=>{
 const {cab,entry,driver,board,speaker}=BUS;
 assert.ok(cab.doorX>entry.minX&&cab.doorX<entry.maxX&&cab.z<entry.minZ);
 assert.ok(board.x>cab.doorX+cab.half&&board.z>board.faceZ);
 assert.equal(onBusStair(board.x,board.z),false);
 const outside={x:cab.doorX,z:cab.z+.65},inside={x:cab.doorX,z:cab.z-.65};
 for(const officeLocked of [true,false]){
  const ctx={officeLocked,busDeparted:true};
  assert.equal(busSight(inside,outside,ctx),!officeLocked);
  assert.equal(busBlocked(cab.doorX,cab.z-.15,.23,0,ctx),officeLocked);
  assert.equal(busRoute(driver,board,.23,ctx).length>0,!officeLocked);
 }
 assert.ok(speaker.x<BUS.table.x&&speaker.z<BUS.table.z);
 const byRadio={x:speaker.x,z:speaker.z+.82};
 assert.ok(busRoute(outside,byRadio,.18,{busDeparted:true}).length);
});
test('the rail pairs and the lower posts can be reached only on their own deck',()=>{
 const upper=BUS_POSTS.filter(p=>p.busDeck===1);
 assert.equal(upper.length,4);
 for(const side of [-1,1]){
  const row=upper.filter(p=>Math.sign(p.z-BUS.table.z)===side);
  assert.equal(row.length,2);
  assert.ok(row.some(p=>p.x<BUS.table.x)&&row.some(p=>p.x>BUS.table.x));
 }
 for(const post of BUS_POSTS){
  const target=postApproach(post,'bus'),bound=postApproach(post,'bus',.39),ctx={busDeparted:true};
  assert.equal(busBlocked(bound.x,bound.z,.18,post.busDeck,ctx),false);
  assert.equal(busBlocked(target.x,target.z,.23,post.busDeck,ctx),false);
  assert.ok(busRoute(BUS.driver,target,.23,ctx).length);
  assert.ok(busSight(target,post,ctx));
  assert.equal(busSight({...target,busDeck:1-post.busDeck},post,ctx),false);
 }
});

test('bus window runs stop at the door and cab, with a short pane only on the boarding side',()=>{
 for(const boarding of [true,false]){
  const bays=coachWindowBays(boarding),width=b=>b.to-b.from;
  assert.equal(bays[0].from,BUS.body.minX);
  assert.equal(bays.at(-1).to,boarding?BUS.entry.minX:BUS.entry.maxX);
  assert.equal(width(bays.at(-1))<width(bays[0])*.8,boarding);
  for(const [i,b] of bays.entries()){
   assert.ok(width(b)>.2);
   if(i)assert.equal(b.from,bays[i-1].to);
  }
 }
});

test('the staggered lower banks have an entry-side divider and leave a gap at each stair',()=>{
 const rear=BUS_SEATS.filter(s=>s.busDeck===0&&s.z<-13.3);
 const near=BUS_SEATS.filter(s=>s.busDeck===0&&s.z>-13.3);
 assert.equal(rear.length,8);assert.equal(near.length,8);
 assert.ok(rear[0].x<near[0].x);
 assert.equal(rear[0].x,BUS.speaker.x);
 assert.ok(rear.at(-1).deskX+COACH_STORAGE.depth/2+.81<BUS.flights[0].minX);
 assert.ok(near[0].x-.39-.81>BUS.flights[1].maxX);
});
test('both independent coach stall doors open clear of the centreline and the stepwell',()=>{
 const [tail,side]=BUS_RESTROOM.stalls;
 assert.ok(Math.abs(Math.cos(tail.yaw-side.yaw))<1e-6);
 assert.ok(tail.x+.87<BUS.flights[1].minX);
 assert.equal(BUS_RESTROOM.solids.filter(s=>s.id.startsWith('toilet-rear-')).length,2);
 const ctx={busDeparted:true,furnitureDynamicSolids:coachDoorSolids({toiletDoors:{38:1,39:1}})};
 const start={x:1,z:(BUS.body.minZ+BUS.body.maxZ)/2,busDeck:0};
 assert.ok(moveOnBus(start,-6.55,0,.23,ctx).x<-5.54);
 for(const s of BUS_RESTROOM.seats){
  assert.equal(busBlocked(s.exitX,s.exitZ,.23,0,ctx),false);
  assert.ok(busRoute(start,{x:s.exitX,z:s.exitZ,busDeck:0},.18,ctx).length);
 }
});
