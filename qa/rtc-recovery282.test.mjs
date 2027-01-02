import test from 'node:test';
import assert from 'node:assert/strict';
import {PeerRoomHost} from '../dist/peer-room-host79.js';
import {PeerRound,Transport,watchRoomLink} from '../dist/peer-room79.js';
import {NetworkRound} from '../dist/network-client.js';

function roomFixture(t,receipt){
 const packets=[];
 const host=new PeerRoomHost({code:'123456',seed:73,maxPlayers:12},(client,packet)=>packets.push({client,packet}));
 t.after(()=>host.close());
 const owner=host.request('owner','/join',{name:'房主',rolePreference:'teacher',syncVersion:1});
 const guest=host.request('guest','/join',{name:'同学',syncVersion:1,receipt});
 function frame(){
  packets.length=0;
  host.tick(1/30);host.tick(1/30);
  return packets.find(item=>item.client==='guest')?.packet;
 }
 return {host,owner,guest,packets,frame};
}

function clientFixture(t){
 const {host,guest,frame,packets}=roomFixture(t);
 const requests=[],errors=[];
 const original=globalThis.document;
 globalThis.document=new EventTarget();
 const transport=new Transport({destroy(){}});
 transport.send=({id,path,data})=>{
  requests.push(path);
  const result=host.request('guest',path,data);
  transport.receive({type:'reply',id,result});
 };
 const round=new PeerRound({transport,result:guest,onError:message=>errors.push(message)});
 t.after(async()=>{
  transport.close();await round.leave();
  if(original===undefined)delete globalThis.document;else globalThis.document=original;
 });
 return {host,transport,round,requests,frame,packets,errors};
}

test('a lost admission reply can reclaim exactly one seat without exposing credentials',t=>{
 const receipt='a'.repeat(48);
 const {host,owner,guest}=roomFixture(t,receipt);
 assert.equal(JSON.stringify(host.room.snapshot(host.clients.get('owner'))).includes(receipt),false);
 assert.throws(()=>host.request('other','/resume',{receipt:'b'.repeat(48)}),/失效/);
 assert.throws(()=>host.request('other','/resume',{token:owner.token}),/失效/);
 const replacement=host.request('backup','/resume',{receipt,syncVersion:1});
 assert.equal(replacement.token,guest.token);
 assert.equal(replacement.room.selfId,guest.room.selfId);
 assert.throws(()=>host.request('other','/resume',{receipt}),/失效/);
 host.detach('guest');
 assert.equal(host.room.members.size,2);
 assert.equal(host.clients.get('backup').connected,true);
});

test('resume before the old channel closes clears held inputs and supersedes the old connection',t=>{
 const receipt='a'.repeat(48);
 const {host,guest}=roomFixture(t,receipt);
 host.request('guest','/pulse');
 assert.throws(()=>host.request('other','/resume',{receipt}),/失效/);
 const member=host.clients.get('guest');
 member.context._movement={x:1,z:0};
 member.context.holding=member.context.player.holding=true;
 host.request('new','/resume',{token:guest.token});
 host.detach('guest');
 assert.equal(host.clients.get('new'),member);
 assert.equal(member.connected,true);
 assert.deepEqual(member.context._movement,{x:0,z:0});
 assert.equal(member.context.player.holding,false);
 assert.equal(host.leases.size,0);
});

test('a missing delta triggers a single individual snapshot, ignores old packets and stays in the room',t=>{
 const {transport,round,requests,frame,packets,errors}=clientFixture(t);
 const lost=frame(),next=frame();
 assert.equal(next.type,'patch');
 transport.receive(next);transport.receive(next);
 assert.equal(round.snapshot().connection,'syncing');
 assert.deepEqual(requests,['/sync']);
 const replacement=frame();
 assert.equal(replacement.type,'state');
 assert.equal(packets.find(p=>p.client==='owner').packet.type,'patch');
 transport.receive(replacement);transport.receive(lost);
 assert.equal(round.snapshot().connection,'connected');
 assert.equal(round._sequence,replacement.payload.sequence);
 transport.receive(frame());
 assert.ok(round._sequence>replacement.payload.sequence);
 assert.deepEqual(errors,[]);
});

test('malformed packets with a matching baseline are still rejected',t=>{
 const {transport,round,errors}=clientFixture(t);
 const baseSequence=round._sequence;
 transport.receive({type:'patch',payload:{baseSequence,sequence:baseSequence+1,patch:null}});
 assert.equal(transport.ended,true);
 assert.equal(errors.length,1);
});

test('replies and wake-up pulses do not mask a stalled game stream',t=>{
 const {transport,requests,round}=clientFixture(t);
 let lost=0;
 transport.canPulse=true;
 transport.stalled=()=>lost++;
 transport.stateAt=performance.now()-320;
 transport.checkHealth();
 assert.deepEqual(requests,['/pulse']);
 const stale=transport.stateAt=performance.now()-2800;
 transport.checkHealth();transport.checkHealth();
 assert.deepEqual(requests,['/pulse','/sync']);
 assert.equal(transport.stateAt,stale);
 assert.equal(round.snapshot().connection,'syncing');
 transport.stateAt-=6000;
 document.hidden=true;transport.checkHealth();assert.equal(lost,0);
 document.hidden=false;document.dispatchEvent(new Event('visibilitychange'));assert.equal(lost,0);
 transport.graceUntil=0;transport.checkHealth();assert.equal(lost,1);
});

test('throttled host can advance from guest traffic without double ticking or a burst of frames',t=>{
 const {host,packets}=roomFixture(t);
 host.advance(0);host.advance(200);host.advance(200);
 assert.equal(host.frames,6);
 assert.equal(packets.length,2);
 host.advance(30200);
 assert.equal(host.frames,16);
 assert.equal(packets.length,4);
 host.advance(30201);assert.equal(host.frames,16);
});

test('full snapshots are spread across all twelve peers and legacy peers retain their cadence',t=>{
 const {host,frame,packets}=roomFixture(t);
 for(let n=2;n<12;n++)host.request('guest'+n,'/join',{syncVersion:1});
 const keys=new Set();
 for(let i=0;i<90;i++){
  frame();
  const snapshots=packets.filter(p=>p.packet.type==='state');
  assert.ok(snapshots.length<=1);
  if(snapshots.length)keys.add(snapshots[0].client);
 }
 assert.equal(keys.size,12);
 host.disconnect('guest7');
 host.request('legacy','/join');
 let updates=0;
 for(let i=0;i<60;i++){
  frame();
  if(packets.some(p=>p.client==='legacy'&&p.packet.type==='state'))updates++;
 }
 assert.equal(updates,2);
});

test('ordered RTC commands can overlap up to the bound, HTTP stays serial, late errors are harmless',async()=>{
 for(const limit of [1,6]){
  const r=Object.create(NetworkRound.prototype),pending=[],sent=[],errors=[];
  Object.assign(r,{_connected:true,_state:{player:{}},_queued:[],_last:{},_rtt:60,_moveSeq:0,
    _onError:err=>errors.push(err),_post:()=>new Promise((_,reject)=>pending.push(reject))});
  if(limit>1)r._maxInflight=limit;
  for(let n=0;n<=limit;n++){
   r.command('setMovement',n%2,0);sent.push(r._flush());
  }
  assert.equal(pending.length,limit);
  assert.equal(r._queued.length,1);
  r._disconnected();r._connected=true;
  r.command('setMovement',0,-1);
  pending.forEach(reject=>reject(new Error('old channel')));
  await Promise.all(sent);
  assert.equal(r._connected,true);
  assert.equal(r._queued.length,1);
  assert.deepEqual(errors,[]);
 }
});

test('movement reconciliation respects the time of unacknowledged stops and turns',t=>{
 const {host,round}=clientFixture(t);
 Object.assign(host.clients.get('guest').context.player,{x:9.9,z:4.5,yaw:Math.PI});
 const state=host.room.snapshot(host.clients.get('guest'));
 round._receiveState(state);
 round._receivedAt=1000;round._rtt=200+1000/60;
 state.inputAck={move:1,movement:{x:0,z:-1}};
 round._movementLog=[{seq:1,at:780,x:0,z:-1},{seq:2,at:900,x:0,z:0}];
 const stopped=round._replayMovement(state);
 assert.equal(round._movementLog.length,1);
 assert.ok(stopped.z<4.4&&stopped.z>4.2);
 round._movementLog=[{seq:2,at:900,x:1,z:0}];
 const turned=round._replayMovement(state);
 assert.equal(turned.z,stopped.z);
 assert.ok(turned.x>stopped.x);
 assert.equal(state.player.z,4.5);
});

test('browser failure is detected once even if ICE and PeerJS never signal a close',async()=>{
 const pc=Object.assign(new EventTarget(),{connectionState:'connected',iceConnectionState:'connected'});
 let lost=0;
 const stop=watchRoomLink({peerConnection:pc},()=>lost++);
 pc.iceConnectionState='disconnected';
 pc.dispatchEvent(new Event('iceconnectionstatechange'));
 assert.equal(lost,0);
 pc.connectionState='failed';
 pc.dispatchEvent(new Event('connectionstatechange'));
 pc.dispatchEvent(new Event('iceconnectionstatechange'));
 await Promise.resolve();
 assert.equal(lost,1);
 stop();
});

test('only sustained link loss triggers recovery, a recovered or replaced channel is ignored',async()=>{
 const losses=[];
 const links=['lost','restored','replaced'].map(name=>{
  const pc=Object.assign(new EventTarget(),{connectionState:'disconnected',iceConnectionState:'disconnected'});
  const stop=watchRoomLink({peerConnection:pc},()=>losses.push(name));
  pc.dispatchEvent(new Event('connectionstatechange'));
  return {pc,stop};
 });
 Object.assign(links[1].pc,{connectionState:'connected',iceConnectionState:'connected'});
 links[1].pc.dispatchEvent(new Event('iceconnectionstatechange'));
 links[2].stop();
 links[2].pc.connectionState='failed';
 links[2].pc.dispatchEvent(new Event('connectionstatechange'));
 await new Promise(resolve=>setTimeout(resolve,2100));
 links.forEach(link=>link.stop());
 assert.deepEqual(losses,['lost']);
});
