import test from 'node:test';
import assert from 'node:assert/strict';
import {ClassroomRound} from '../dist/classroom-rules.js';
import {CAMPUS_MAPS,actorBodyVolume,actorEyeHeight,createLayoutContext,createSeatLayout,
 blocked,moveInRoom,nearestStandingSpot,floorHeight} from '../dist/classroom-layout.js';
import {BUS,onBus} from '../dist/bus-layout86.js';
import {DORM_BEDS,DORM_TABLES} from '../dist/dorm-layout70.js';
import {SMALL_SCALE} from '../dist/supply-list439.js';
import {equipLoose} from '../dist/field-items116.js';
import {createStaminaVision} from '../dist/stamina-vision55.js';
import {CampusRoom} from '../server/room-simulation.js';

const student={id:2,small:true,seated:false,crouched:false,visible:true,captivity:'free',caught:false};
const layout=(map='classroom',seed=73)=>createLayoutContext(createSeatLayout(seed,null,map));
const mid=s=>({x:(s.minX+s.maxX)/2,z:(s.minZ+s.maxZ)/2});
const near=(a,b,eps=.00001)=>assert.ok(Math.abs(a-b)<eps,a+' != '+b);
function free(at,c,deck=0){
 assert.ok(at&&Number.isFinite(at.x)&&Number.isFinite(at.z),c.map+' no position');
 assert.ok(Number.isFinite(floorHeight(at.x,at.z,c.map,deck,c)));
 assert.equal(blocked(at.x,at.z,.18,c,deck),false,c.map+' invalid landing '+JSON.stringify(at));
}

test('miniature body, eye and radius agree without forcing a prone pose',()=>{
 assert.equal(SMALL_SCALE,.32);
 const p={...student,x:9.8,z:0},big={...p,small:false};
 near(actorEyeHeight(p,'classroom'),.32*actorEyeHeight(big,'classroom'));
 const b=actorBodyVolume(p,'classroom');
 near(b.maxX-b.minX,.32*.64);
 assert.ok(b.maxY<.69);
 const c=layout();
 c.walkSolids=[{minX:8,maxX:12,minZ:1,maxZ:1.05}];
 const edge=moveInRoom(p,0,2,.18,c);
 assert.ok(edge.z<=1-.18*.32&&edge.z>1-.18);
 assert.ok(moveInRoom({...p,id:-1},0,2,.18,c).z<=1-.18);
});

test('all study tables can be crossed standing when shrunk, normal and teacher bounds remain solid',()=>{
 for(const map of ['classroom','computer','tiered','cleanup','exam','night','cafeteria']){
  const c=layout(map);
  assert.ok(c.desks.length);
  for(const d of c.desks){
   const p={...student,...mid(d)};
   const finish=moveInRoom(p,0,.12,.18,c);
   near(finish.z,p.z+.12);
   near(moveInRoom({...p,small:false},0,.12,.18,c).z,p.z);
   near(moveInRoom({...p,id:-1},0,.12,.18,c).z,p.z);
   const spot=nearestStandingSpot(p,c);
   free(spot,c);
   assert.ok(Math.hypot(spot.x-p.x,spot.z-p.z)<2.5);
  }
 }
 const c=layout();c.walkSolids=[{minX:9,maxX:10.5,minZ:.24,maxZ:1.09,crawlUnder:true,crawlClearance:.71}];
 const p={...student,x:9.8,z:0};
 near(moveInRoom(p,0,1.5,.18,c).z,1.5);
 near(moveInRoom({...p,small:false,crouched:true},0,1.5,.18,c).z,1.5);
 assert.ok(moveInRoom({...p,small:false},0,1.5,.18,c).z<.24);
});

test('every tested crawl path also works in the upright miniature stance, with no leaks into normal movement',()=>{
 for(const map of CAMPUS_MAPS){
  const c=layout(map),seen=[];
  for(const s of c.walkSolids){
   if(!s.crawlUnder&&s.id!=='upper-table-center')continue;
   const p={...student,...mid(s),busDeck:map==='bus'?1:0};
   for(const [x,z] of [[.05,0],[0,.05],[-.05,0],[0,-.05]]){
    const low=moveInRoom({...p,small:false,crouched:true},x,z,.18,c);
    if(Math.hypot(low.x-p.x,low.z-p.z)<.049)continue;
    const small=moveInRoom(p,x,z,.18,c);
    near(small.x,low.x);near(small.z,low.z);seen.push(s.id);
   }
  }
  assert.ok(seen.length,map+' crawl coverage');
 }
 const c=layout('dorm'),desk=DORM_TABLES[0],p={...student,x:desk.x,z:desk.z};
 near(moveInRoom(p,0,.1,.18,c).z,p.z+.1);
 near(moveInRoom({...p,small:false,crouched:true},0,.1,.18,c).z,p.z);
 free(nearestStandingSpot(p,c),c);
});

test('nearest open edge or corner wins; a whole wall or a live drawer cannot be crossed',()=>{
 const c=layout(),p={...student,x:9.9,z:0};
 c.walkSolids=[{minX:9.55,maxX:10.10,minZ:-1,maxZ:.78,crawlUnder:true,crawlClearance:.71}];
 let q=nearestStandingSpot(p,c);
 near(q.x,10.281);near(q.z,0);
 c.walkSolids=[...c.walkSolids,{minX:10.01,maxX:10.07,minZ:-1.4,maxZ:1.4}];
 q=nearestStandingSpot(p,c);near(q.x,9.369);near(q.z,0);
 const open={minX:9.25,maxX:9.95,minZ:-.24,maxZ:.34};
 c.dynamicSolids=[open];c.walkSolids=[...c.walkSolids,open];
 q=nearestStandingSpot(p,c);near(q.x,9.369);near(q.z,-.421);
 free(q,c);
 const safe={...p,x:11,z:0};assert.deepEqual(nearestStandingSpot(safe,c),{x:11,z:0});
});

test('upper table and tight lower lavatory gaps stay on the coach and on the same deck',()=>{
 const c=layout('bus');
 for(const [x,z,busDeck] of [[BUS.table.x,BUS.table.z,1],[-4.644,-11.92,0],[-5.59,-10.924,0],[-6.43,-10.924,0]]){
  const p={...student,x,z,busDeck};
  assert.ok(blocked(x,z,.18,c,busDeck));
  const spot=nearestStandingSpot(p,c);
  free(spot,c,busDeck);assert.ok(onBus(spot.x,spot.z));assert.equal(p.busDeck,busDeck);
  assert.ok(Math.abs(floorHeight(spot.x,spot.z,'bus',busDeck)-[BUS.low,BUS.high][busDeck])<.05);
 }
});

function round(){
 const r=new ClassroomRound({map:'classroom',seed:73,target:9000});r.start();r.stage='class';
 r._perceive=r._advanceTeacher=()=>{};
 Object.assign(r.player,{x:9.65,z:0,visible:true,caught:false,captivity:'free',seated:false,seatId:null});
 return r;
}
function drink(r,action){
 equipLoose(r,r.player,action);r.player.pitch=1.24;
 assert.ok(r.hold(true));r.step(1.65);r.hold(false);
}

test('expiry is atomic, keeps the other potion active, respects pause and does not warp a safe actor',()=>{
 const r=round(),p=r.player;
 drink(r,'shrink');drink(r,'invisibility');
 Object.assign(p,mid(r.layout.desks[3]));p._smallUntil=r.elapsed+.12;
 const goal=nearestStandingSpot(p,r.layout);
 assert.ok(r.setCrouch(true));r.setCrouch(false);assert.ok(!p.crouched);
 r.pause(true);r.step(2);assert.ok(p.small);r.pause(false);
 r.step(.15);assert.ok(!p.small&&p.invisible&&!p.crouched);
 near(p.x,goal.x);near(p.z,goal.z);free(p,r.layout);
 Object.assign(p,{small:true,_smallUntil:r.elapsed+.1,x:9.66,z:0});r.step(.14);
 near(p.x,9.66);near(p.z,0);assert.ok(!p.small);
 const s=round();drink(s,'shrink');Object.assign(s.player,mid(s.layout.desks[0]));
 assert.ok(s._stunAny(s.player,1,'chalk'));assert.ok(!s.player.small);free(s.player,s.layout);
});

test('server and both peers restore the same free standing point after a bunk passage',()=>{
 const room=new CampusRoom({code:'454454',seed:73,map:'dorm'});
 const host=room.join({rolePreference:'teacher'}),guest=room.join({name:'同学'});room.begin(host);
 for(let i=0;i<301;i++)room.tick(.1);
 const p=guest.context.player,b=DORM_BEDS[0];
 Object.assign(p,{x:b.x,z:b.z,small:true,_smallUntil:room.sim.elapsed+.2,seated:false,seatId:null,
  bedId:null,lying:false,captivity:'free',caught:false});
 const remote=()=>room.snapshot(host).students.find(s=>s.id===guest.studentId);
 assert.ok(remote().small&&room.snapshot(guest).player.small);
 const goal=nearestStandingSpot(p,room.sim.layout);
 room.tick(.1);room.tick(.1);room.tick(.05);
 assert.ok(!p.small&&!remote().small&&!room.snapshot(guest).player.small);free(p,room.sim.layout);
 for(const v of [p,remote(),room.snapshot(guest).player]){
  near(v.x,goal.x,.0006);near(v.z,goal.z,.0006);
 }
});

test('only the local invisible student receives moving, pause-aware edge waves without a world copy',()=>{
 const frames=[];
 const renderer={autoClear:true,getDrawingBufferSize:size=>size.set(1600,900),
  copyFramebufferToTexture(){throw Error('student effect must not copy the scene');},
  render(scene){const m=scene.children[0].material;assert.equal(this.autoClear,false);
   assert.ok(m.transparent&&!m.depthWrite&&!m.depthTest);
   frames.push([m.uniforms.time.value,...m.uniforms.extent.value.toArray()]);}};
 const view=createStaminaVision(renderer);
 const s={role:'student',status:'playing',player:{},students:[{invisible:true}]};
 view.render(s,.1);assert.equal(frames.length,0);
 s.player.invisible=true;view.render(s,.1);view.render(s,.2);view.render({...s,paused:true},.1);
 assert.equal(frames.length,3);near(frames[0][1],16/9);near(frames[0][2],1);
 assert.ok(frames[1][0]>frames[0][0]);assert.deepEqual(frames[1],frames[2]);
 for(const extra of [{role:'teacher'},{flight:{}},{status:'lost'},{player:{}}])view.render({...s,...extra},.05);
 assert.ok(renderer.autoClear);assert.equal(frames.length,3);
 view.render({...s,workshop:{}},.1);near(frames[3][0],.1);
 view.reset();view.dispose();
});
