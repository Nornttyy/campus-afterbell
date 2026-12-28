import test from 'node:test';
import assert from 'node:assert/strict';
import {createSoloRound} from '../dist/solo-round.js';
import {CampusRoom} from '../dist/room-simulation.js';
import {createSeatLayout,LAB_DIVIDER} from '../dist/classroom-layout.js';
import {COMPUTER_APPS,computerControls,nextComputerApp} from '../dist/computer-rules55.js';
import {desktopAppAtUV} from '../dist/computer-screen55.js';
import {createArcade,arcadeInput,arcadeSnapshot,advanceArcade,BRICK_BOARD as B} from '../dist/classroom-arcade93.js';

test('both labs keep 30 terminals and a single narrow joint across pairs, returns and banks',()=>{
 const close=(actual,expected)=>assert.ok(Math.abs(actual-expected)<1e-5,actual+' vs '+expected);
 const gap=(a,b)=>Math.hypot(a.deskX-b.deskX,a.deskZ-b.deskZ);
 const pitch=LAB_DIVIDER.width+LAB_DIVIDER.joint;
 for(const map of ['computer','computer7'])for(const seed of [72,73,74]){
  const seats=createSeatLayout(seed,null,map);assert.equal(seats.length,30);
  for(let i=0;i<30;i+=seats[0].pattern==='lab-islands'?5:2){
   const [a,b,c,d,e]=seats.slice(i);
   if(a.pattern==='lab-cross'){
    close(gap(a,b),LAB_DIVIDER.depth+LAB_DIVIDER.joint);
    if(i%10===0||i%10===4||i%10===6)close(gap(a,c),pitch);
   }else{
    close(gap(a,b),pitch);
    if(a.pattern==='lab-islands'){
     close(gap(c,d),pitch);
     close(Math.min(Math.abs(e.deskX-a.deskX),Math.abs(e.deskX-b.deskX)),(LAB_DIVIDER.width+LAB_DIVIDER.depth)/2+LAB_DIVIDER.joint);
    }
   }
  }
 }
});
test('all seven desktop icons line up with both ray picking and keyboard navigation',()=>{
 const columns=[['photoshop','unity','valorant','snake','tetris'],['bricks','miner']];
 assert.equal(COMPUTER_APPS.length,7);
 for(const [i,col] of columns.entries()){
  let sel=i?nextComputerApp(0,'right'):0;
  for(const [j,app] of col.entries()){
   assert.equal(COMPUTER_APPS[sel],app);
   assert.equal(desktopAppAtUV((76+138*i)/768,1-(42+82*j)/432),app);
   sel=nextComputerApp(sel,'down');
  }
  assert.equal(COMPUTER_APPS[sel],col.at(-1));
 }
 assert.equal(desktopAppAtUV(.28,.22),null);
});
test('paddle docks, launches once, hits a single brick, and the board is paused on Q',()=>{
 const r=createSoloRound({role:'student',map:'computer',seed:74});r.start();r._advanceTeacher=()=>{};r._perceive=()=>{};
 assert.ok(r.startComputer());assert.ok(r.computerSelect('right'));assert.ok(r.computerConfirm());
 const read=()=>r.snapshot().player.computer;
 const before=read();assert.equal(before.app,'bricks');assert.equal(before.arcade.lives,3);assert.equal(before.arcade.remaining,70);
 assert.equal(computerControls(before).primary,'发射');
 assert.ok(r.computerSelect('left'));const dock=read().arcade;assert.equal(dock.x,dock.paddle);assert.ok(dock.paddle<384);
 assert.ok(r.computerConfirm());assert.equal(r.computerConfirm(),false);assert.equal(computerControls(read()).primary,null);
 for(let n=0;n<6;n++)r.step(.1);
 const after=read().arcade;assert.equal(after.remaining,69);assert.equal(after.score,1);assert.equal(r.snapshot().computerGamingCount,1);
 assert.equal(r.score,0);assert.deepEqual(before.arcade.rows,Array(7).fill(1023));
 assert.ok(r.computerBack());assert.equal(read().app,'desktop');assert.equal(r.snapshot().computerGamingCount,0);
 r.step(.4);assert.ok(r.computerConfirm());assert.deepEqual(read().arcade,after);
});
test('bricks: fixed substeps, wall and paddle reflection, three lives and last brick',()=>{
 const s=createArcade('bricks',7);for(let i=0;i<22;i++)arcadeInput(s,'right');
 assert.equal(s.paddle,B.right-B.half);arcadeInput(s,'confirm');
 advanceArcade(s,.47);assert.ok(s.vx<0); // wall, before the corner of the last brick
 advanceArcade(s,.04);assert.equal(s.remaining,69);
 Object.assign(s,{x:s.paddle-25,y:B.paddleY-8,vy:300,vx:0});advanceArcade(s,.02);
 assert.ok(s.vy<0&&s.vx<0);
 for(let n=2;n>=0;n--){
  Object.assign(s,{x:B.left+8,y:B.paddleY-8,vy:300,vx:0});advanceArcade(s,.2);
  assert.equal(s.lives,n);assert.equal(s.alive,n>0);assert.equal(arcadeInput(s,'confirm'),n>0);
 }
 assert.equal(s.phase,'lost');assert.equal(computerControls({app:'bricks',arcade:arcadeSnapshot(s)}).primary,'重玩');
 const w=createArcade('bricks',8);w.rows.fill(0);w.rows[0]=1;
 Object.assign(w,{remaining:1,phase:'playing',x:B.firstX+8,y:B.firstY+26,vy:-300});
 advanceArcade(w,.1);assert.equal(w.phase,'won');assert.equal(w.alive,false);assert.equal(w.remaining,0);
});
test('network lab: server advances bricks and teacher sees same station and state',()=>{
 const room=new CampusRoom({code:'390000',map:'computer',seed:73});
 const teacher=room.join({name:'老师',rolePreference:'teacher'}),student=room.join({name:'学生'});
 room.begin(teacher);for(let i=0;i<301;i++)room.tick(.1);
 const p=student.context.player,seat=room.sim.seats.find(s=>!room.sim.students.some(a=>a!==p&&a.seated&&a.seatId===s.id));
 Object.assign(p,{x:seat.x,z:seat.z,seated:true,seatId:seat.id,captivity:'free',caught:false,_drawnSlot:null});
 room.command(student,'startComputer');room.command(student,'computerSelect',['right']);room.command(student,'computerConfirm');room.command(student,'computerConfirm');
 for(let i=0;i<6;i++)room.tick(.1);
 const visible=room.snapshot(teacher).students.find(a=>a.id===p.id).computer;
 assert.equal(visible.app,'bricks');assert.equal(visible.arcade.remaining,69);
 assert.deepEqual(visible.arcade,room.snapshot(student).player.computer.arcade);
});
