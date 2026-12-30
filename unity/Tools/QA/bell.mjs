// Verify the actual JSON round trip through the host's validator, including
// the E input path. Nothing in this test opens a network connection.
import {run} from "./layout.mjs";
import {PeerRoomHost} from "../WebSources/dist/peer-room-host79.js";
import assert from "node:assert/strict";

let started=0,locked=0;
for(const {id:map} of run({catalog:true}).maps){
  for(const [by,hostBell,command] of [[0,true,false],[1,false,true],[1,false,false],[1,true,false]]){
    const options=run({makeRoom:true,nickname:'甲',map,hostBell,capacity:4,privateRoom:true,role:'teacher'});
    const room=new PeerRoomHost({...options,code:'273641',seed:73},()=>{});
    const players=[room.request(0,'/join',options),room.request(1,'/join',{name:'乙',rolePreference:'student'})];
    const state=room.room.snapshot(room.clients.get(by));
    const connect=JSON.stringify({...players[by],room:state.room,state});
    assert.ok(run({sessionTest:true,connect}).valid);
    let s=run({boot:true,map,connect,send:true});
    assert.equal(s.stage,'gathering');
    assert.equal(s.canStart,!hostBell||by===0);
    if(s.outbox)room.request(by,'/api/command',JSON.parse(s.outbox));
    const packets=[];
    for(const e of [true,true,false]){
      s=run({send:true,...(command?{command:e&&!packets.length?'bell':''}:{hit:{kind:'bell',id:'0'},e})});
      if(!s.outbox)continue;
      const batch=JSON.parse(s.outbox);
      packets.push(...batch.commands.filter(c=>c.name==='startBell'));
      room.request(by,'/api/command',batch);
    }
    const allowed=by===0||!hostBell;
    assert.equal(packets.length,+allowed,map+' bell count');
    if(allowed){assert.deepEqual(packets[0].args,[]);started++;}
    else locked++;
    for(let i=0;i<2;i++)assert.equal(room.room.snapshot(room.clients.get(i)).stage,allowed?'seating':'gathering');
    globalThis.campusDispose();
  }
}
console.log('Bell passed',{started,locked});
