// Replay actual serialized Unity commands against the shipping browser rule bundle.
// "--emit" streams compact samples for the native plugin cross-check in compare.py.
import {run} from "./layout.mjs";
import assert from 'node:assert/strict';
const emit=process.argv.includes('--emit');
let packets=0,samples=0,rounds=0,s,scene;
const maps=run({catalog:true}).maps;
const pick=(x,fields)=>Object.fromEntries(fields.split(' ').filter(k=>k in x).map(k=>[k,x[k]]));
const fields='map stage level role targetKind targetId paused drawer selected heldFor slot holding usingBite eating still finishBite sounds battery slide time score cam stamina pc chalks projectiles effects vision tools bowls';
const actor='id variant x y z yaw pitch bodyYaw lookYaw lookPitch hand held activity action writing progress walk run speed crouch sit lying using jumpHeight pose throwAge';
function tick(data={},frames=1){
 for(let i=0;i<frames;i++){
  const q={dt:1/60,aspect:16/9,...data};
  s=run(q);packets++;if(q.boot)rounds++;
  assert.ok(s.cam&&Object.values(s.cam).every(Number.isFinite),scene+' invalid camera');
  const checkpoint=i+1===frames||i===0||i%10===9;
  if(checkpoint)samples++;
  if(emit)console.log(JSON.stringify([q,checkpoint?{...pick(s,fields),player:pick(s.player,actor),actors:s.actors.map(a=>pick(a,actor))}:null]));
 }
 return s;
}
function boot(map,role,seed=73,extra={}){
 scene=map+' '+role;
 tick({boot:true,quick:true,map,role,seed,character:'boy',...extra});
 assert.equal(s.map,map);assert.equal(s.role,role);
}
for(const {id} of maps)for(const role of ['student','teacher']){
 boot(id,role);
 const start=s.cam.yaw;
 if(role==='student'&&s.player.sit){
  tick({jump:true});tick({},3);
  assert.ok(!s.player.sit,scene+' Space did not release seat');
 }
 tick({dx:23,dy:-12});tick({z:1},15);
 assert.notEqual(s.cam.yaw,start,scene+' mouse yaw');
 tick({x:-1,z:.91,dx:2,dy:1},9);
 tick({crouch:true},10);
 if(role==='student'&&s.player.crouch){
  tick({crouch:true,jump:true},3);
  assert.ok(s.player.crouch&&!s.player.sit,scene+' Space should not cancel prone');
 }
 tick({},9);
 if(role==='teacher'){
  tick({primary:true},3);tick({},20);
  tick({secondary:true},4);tick({},9);
 }
 tick({command:'pause'});
 const elapsed=s.elapsed;
 assert.ok(s.paused,scene+' not paused');
 tick({x:1,primary:true},3);assert.equal(s.elapsed,elapsed);
 tick({command:'resume'});assert.ok(!s.paused);
}
boot('classroom','student');
const aim={kind:'desk',id:String(s.player.seat)};
tick({hit:aim,aim:true,yaw:s.cam.yaw,pitch:1.09},5);
tick({hit:aim,e:true});tick({},31);
assert.ok(s.drawer&&s.items.includes('snack'),scene+' drawer');
const slot=s.items.indexOf('snack');
tick({hit:{kind:'item',id:String(slot)},e:true});tick({},13);
assert.equal(s.selected,'snack');
tick({primary:true},18);assert.ok(s.usingBite);
tick({},5);assert.ok(!s.usingBite);
tick({primary:true},5);assert.ok(s.usingBite);
tick({},9);tick({jump:true});tick({},22);
assert.equal(s.selected,'snack');assert.ok(!s.player.sit&&!s.drawer);
boot('dorm','student');
if(!s.player.lying)tick({crouch:true},2);tick({},12);
assert.ok(s.player.lying&&Math.abs(Math.abs(s.cam.roll)-Math.PI*.5)<.001);
tick({e:true,hit:{kind:'desk',id:String(s.player.seat)}});tick({},6);
assert.ok(!s.drawer);
tick({crouch:true});tick({},7);
assert.ok(!s.player.lying);
// Seed 2 blocks on a single item. Seed 73 takes the same path with a clean flush.
for(const seed of [73,2]){
 boot('toilet','student',seed);
 const id=String(s.player.seat),aim={yaw:s.player.yaw,aim:true,pitch:1.4},hit={kind:'toilet-bowl',id};
 tick({...aim,e:true,hit:{kind:'drawer',id}});tick({},23);
 tick({command:'slot',slot:0});tick({...aim,hit},10);
 tick({e:true,hit});tick({},62);
 assert.equal(!!s.bowls,seed===2);
 const tool={kind:'ground-item',id:String(+id+1)};
 tick({hit:tool,e:true});assert.equal(s.selected,'');
 tick({jump:true});tick({},5);tick({hit:tool,e:true});
 assert.equal(s.selected,'plunger');
 tick({hit,aim:true,yaw:s.player.yaw+Math.PI,pitch:.85},5);
 if(seed===2){
  tick({e:true,hit},20);assert.equal(s.player.activity,'plunge');
  tick({e:true,hit},125);assert.equal(s.ground.length,28);
  assert.ok(!s.bowls);
 }
}
// Walk to each teacher board using actual control packets, including
// the doorway and the coach partition. No teleport or injected aim target.
const corridor=[[9.82,-15.4],[9.82,-11.86],[7.94,-11.86]];
const routes={
 classroom:[...corridor,[7.94,-8.46],[-.7,-8.46]],
 night:[...corridor,[7.94,-8.46],[-.7,-8.46]],
 bus:[[10.2,-14.16],[10.2,-12.76],[11.72,-12.38]],
 playground:[...corridor,[7.94,6.42],[-17.78,6.42],[-17.78,12.42],[-20.8,12.42]]
};
for(const [map,stops] of Object.entries(routes)){
 boot(map,'teacher');
 for(const [x,z] of stops){
   for(let i=0;Math.hypot(x-s.player.x,z-s.player.z)>.145;i++){
     assert.ok(i<200,scene+' cannot reach '+[x,z]);
     tick({dt:.08,aim:true,yaw:Math.atan2(x-s.player.x,z-s.player.z),pitch:.1,z:1});
   }
 }
 tick({aim:true,yaw:Math.PI,pitch:map==='bus'?.54:map==='playground'?.23:-.4},3);
 assert.equal(s.targetKind,'blackboard');
 const lesson=s.boardLesson;
 tick({dt:.05,e:true},20);
 assert.ok(s.player.writing&&Math.abs(s.player.progress-.1)<.0001);
 assert.equal(s.boardLesson,(lesson+5)%12);
 tick({});assert.ok(!s.player.writing&&s.boardOpacity>0);
 tick({dt:.05},50);assert.equal(s.boardOpacity,0);
 tick({e:true,dt:.05},200);
 assert.equal(s.boardLesson,(lesson+10)%12);
 assert.ok(s.boardAmount>.999);
 tick({});assert.ok(!s.player.writing);
}
console.error(JSON.stringify({rounds,packets,samples,success:true}));

