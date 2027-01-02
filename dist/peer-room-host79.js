import {CampusRoom,RoomError,MAX_ROOM_PLAYERS} from './room-simulation.js?v=campus-337&rev=465';
import {diffNetworkState} from './network-state65.js?v=campus-83';
import {validCommand,validVoice} from './room-validation79.js?v=campus-83&rev=461';

// One authoritative simulation per host. Transport identities are assigned by
// the data connection, never by fields inside a guest's packet.
export class PeerRoomHost {
 constructor(options,send){this.room=CampusRoom.forPlay(options);this.send=send;this.clients=new Map();this.previous=new Map();this.limits=new Map();this.leases=new Map();this.pausedStreams=new Set();this.streams=new Map();this.closed=false;this.frames=0;this.lastBroadcast=0;
  this.room.onRemoved=member=>{
   const client=[...this.clients].find(([,m])=>m===member)?.[0];if(!client)return;
   this.send(client,{type:'removed'});this.unbind(client);
  };
 }
 request(client,path,data={}){
  if(this.closed)throw new RoomError(410,'房主已关闭房间');
  const now=Date.now(),limit=this.limits.get(client)||{time:now,count:0};
  if(now-limit.time>1000){limit.time=now;limit.count=0;}if(++limit.count>80)throw new RoomError(429,'操作过快');this.limits.set(client,limit);
  if(path==='/resume'){
   // A guest can lose the initial join reply before learning its token.
   // Accept only that guest's short-lived receipt, never a nickname or room code.
   const receipt=typeof data.receipt==='string'&&/^[a-f0-9]{48}$/.test(data.receipt);
   const member=receipt?[...this.room.members.values()].find(m=>m.admission?.key===data.receipt&&m.admission.until>now)
                       :typeof data.token==='string'&&this.room.findToken(data.token);
   if(!member||member.id===this.room.hostId||this.clients.has(client))throw new RoomError(401,'房间连接已失效，请重新加入。');
   const lease=this.leases.get(member.id);
   if(lease&&lease.expires<=now){this.expireLeases(now);throw new RoomError(410,'重连时间已过，请重新加入。');}
   // The old channel can still look open on the host after a guest changes network.
   // Its later close notification must never remove the newly attached identity.
   for(const [old,bound] of this.clients)if(bound===member){this.unbind(old);this.send(old,{type:'closed'});}
   // A replacement can arrive before the old channel's close notification.
   // Release pressed keys and pending holds in either order.
   if(member.connected)this.room.disconnect(member);
   this.leases.delete(member.id);this.room.reconnect(member);this.clients.set(client,member);
   this.bindStream(client,data.syncVersion);
   this.rewindEvents(member,data.since);
   const state=this.room.snapshot(member);this.previous.set(client,state);
   delete member.admission;
   return receipt?{state,token:member.token,room:state.room,pulse:true}:{state};
  }
  if(path==='/join'){
   if(this.clients.has(client))throw new RoomError(409,'已经在房间中');
   const member=this.room.join(data);this.clients.set(client,member);
   member.startSequence=this.room.sequence;
   if(member.id!==this.room.hostId&&typeof data.receipt==='string'&&/^[a-f0-9]{48}$/.test(data.receipt)){
    member.admission={key:data.receipt,until:now+27000};
   }
   this.bindStream(client,data.syncVersion);
   const state=this.room.snapshot(member);this.previous.set(client,state);
   return{token:member.token,room:this.room.publicRoom(member),state,pulse:true};
  }
  const member=this.clients.get(client);if(!member)throw new RoomError(401,'请重新加入房间');
  delete member.admission;
  if(path==='/pulse')return {ok:true};
  if(path==='/sync'){
   const stream=this.streams.get(client);
   if(now-stream.syncedAt>=1000){
    stream.syncedAt=now;
    this.rewindEvents(member,data.since);
    this.previous.delete(client);
   }
   return {ok:true};
  }
  if(path==='/api/command'){
   const batch=data.commands===undefined?[data]:data.commands;
   if(!Array.isArray(batch)||batch.length>12||!batch.every(validCommand))throw new RoomError(400,'无效操作');
   return{ok:true,results:batch.map(c=>Boolean(this.room.command(member,c.name,c.args??[],c.inputSeq??0)))};
  }
  if(path==='/api/voice'){
   const target=[...this.clients.entries()].find(([,m])=>m.id===data.to);
   if(!target||target[1]===member||!validVoice(data.kind,data.payload))throw new RoomError(400,'无效语音连接');
   this.send(target[0],{type:'voice',payload:{from:member.id,kind:data.kind,payload:data.payload}});return{ok:true};
  }
  if(path==='/api/leave'){this.disconnect(client);return{ok:true};}
  throw new RoomError(400,'无效请求');
 }
 // Spread full snapshots over separate ticks. Peers with on-demand repair
 // get a periodic safety frame every six seconds. Legacy peers keep 2s.
 bindStream(client,version){
  const period=version===1?180:60;
  const used=new Set([...this.streams.values()].map(s=>s.offset));
  // Interleave opposite slots first, then fill the gaps. Each offset must
  // land on an even frame and be distinct, including clients 9 through 12.
  const slots=[0,6,3,9,1,7,4,10,2,8,5,11];
  const offset=slots.map(slot=>2*Math.floor(slot*period/(2*MAX_ROOM_PLAYERS))).find(n=>!used.has(n));
  this.streams.set(client,{period,offset,syncedAt:-Infinity});
 }
 rewindEvents(member,since){
  // Replay only the room's retained, recipient-filtered events since this
  // member's last accepted state. Never expose events from before joining.
  if(Number.isSafeInteger(since)&&since>=member.startSequence&&since<member.lastSequence)member.lastSequence=since;
 }
 // Incoming guest messages also wake this clock when browser timers are
 // throttled. Bounded fixed steps preserve collisions; send only the latest view.
 advance(now){
  if(this.closed)return;
  if(this.clock==null){this.clock=now;return;}
  const step=1000/30,due=Math.floor((now-this.clock+.5)/step);
  if(due<1)return;
  this.clock+=due*step;
  const count=Math.min(10,due);
  for(let i=0;i<count;i++)this.tick(1/30,i>=count-2);
 }
 tick(dt,emit=true){
  if(this.closed)return;this.expireLeases(Date.now());this.room.tick(Math.max(0,Math.min(.1,dt)));
  if(++this.frames%2||!emit)return;
  for(const[client,member]of this.clients){
   if(this.pausedStreams.has(client))continue;
   const state=this.room.snapshot(member),previous=this.previous.get(client);
   const {period,offset}=this.streams.get(client);
   const keyframe=!previous||Math.floor((this.frames-offset)/period)>Math.floor((this.lastBroadcast-offset)/period);
   this.send(client,keyframe?{type:'state',payload:state}:{type:'patch',payload:{baseSequence:previous.sequence,sequence:state.sequence,patch:diffNetworkState(previous,state)}});
   this.previous.set(client,state);
  }
  this.lastBroadcast=this.frames;
 }
 unbind(client){this.streams.delete(client);this.clients.delete(client);this.previous.delete(client);this.pausedStreams.delete(client);this.limits.delete(client);}
 setStreamPaused(client,paused){
  if(!this.clients.has(client))return;
  if(paused)this.pausedStreams.add(client);
  else{this.pausedStreams.delete(client);this.previous.delete(client);}
 }
 detach(client){
  const member=this.clients.get(client);this.unbind(client);if(!member)return;
  this.room.disconnect(member);this.leases.set(member.id,{member,expires:Date.now()+45000});
 }
 expireLeases(now){for(const [id,lease] of this.leases)if(lease.expires<=now){this.leases.delete(id);this.room.leave(lease.member);}}
 disconnect(client){const member=this.clients.get(client);this.unbind(client);if(member)this.room.leave(member);}
 close(){this.closed=true;this.streams.clear();this.clients.clear();this.previous.clear();this.limits.clear();this.leases.clear();this.pausedStreams.clear();}
}
