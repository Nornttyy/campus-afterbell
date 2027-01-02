import {MAX_ROOM_PLAYERS} from './room-size464.js?v=campus-464&rev=464';
import {advertiseRoom} from './public-rooms243.js?v=campus-285&rev=285';
import {NetworkRound,RoomConnectionError,readRoomPacket} from './network-client.js?v=campus-337&rev=464';
import {openRoomPeer,keepRoomRegistered,waitToRetry} from './room-signaling.js?v=campus-285&rev=285';

const TIMEOUT=25000;
const STALE_MS=2200,RECONNECT_MS=7000,REPAIR_MS=1250;
const resuming=()=>new RoomConnectionError('正在恢复连接…',{terminal:false});
export class Transport{
 constructor(peer){this.peer=peer;this.requests=new Map();this.serial=0;this.queue=[];this.ended=false;this.stateAt=performance.now();this.nextRepair=0;}
 request(path,data,timeout=TIMEOUT){if(this.ended)return Promise.reject(new Error('房间已结束'));return new Promise((resolve,reject)=>{
  const id=++this.serial,timer=setTimeout(()=>{
   this.requests.delete(id);
   if(path==='/api/command'&&this.stalled&&!this.ended){
    this.stalled();reject(resuming());return;
   }
   reject(new RoomConnectionError('房间响应超时，请重新加入。'));
  },timeout);
  this.requests.set(id,{resolve,reject,timer});
  try{this.send({type:'request',id,path,data});}catch(error){this.requests.delete(id);clearTimeout(timer);reject(error);}
 });}
 receive(packet){
  if(this.ended||!packet||typeof packet!=='object')return;
  if(packet.type==='reply'){
   const request=this.requests.get(packet.id);if(!request)return;clearTimeout(request.timer);this.requests.delete(packet.id);
   if(packet.error)request.reject(new RoomConnectionError(packet.error.message,{status:packet.error.status}));else request.resolve(packet.result);return;
  }
  if(packet.type==='removed'){this.fail('房主已将你移出房间。');return;}
  if(packet.type==='closed'){this.fail('房主已离开，房间已结束。');return;}
  if(this.listener)this.listener(packet);else if(this.queue.length<60)this.queue.push(packet);
 }
 acceptState(sequence){
  this.sequence=sequence;
  this.stateAt=performance.now();
  this.repairing=false;
 }
 repair(){
  if(this.ended||this.reconnecting)return;
  this.repairing=true;
  const now=performance.now();
  if(now<this.nextRepair)return;
  this.nextRepair=now+REPAIR_MS;
  // The reply only acknowledges the request. Stay in repair until a real
  // baseline arrives. Older hosts still send their scheduled keyframe.
  this.request('/sync',{since:this.sequence},REPAIR_MS).catch(()=>{});
 }
 checkHealth(){
  if(this.ended||document.hidden||this.reconnecting)return;
  const now=performance.now(),age=now-this.stateAt;
  // A quiet guest can wake a throttled host, even if nobody is moving.
  // Healthy rooms get no additional packets. A pulse is never a state ACK.
  if(this.canPulse&&age>=165&&age<STALE_MS&&!this.pulsing){
   this.pulsing=true;
   this.request('/pulse',{},1800).catch(()=>{}).finally(()=>{this.pulsing=false;});
  }
  if(age>=RECONNECT_MS&&this.stalled&&now>=(this.graceUntil||0))this.stalled();
  else if(age>12000&&!this.stalled&&now>=(this.graceUntil||0))this.fail('房间运行中断，请重新创建。');
  else if(this.repairing||age>=STALE_MS)this.repair();
 }
 subscribe(listener,onError){
  this.listener=listener;this.onError=onError;
  for(const packet of this.queue)listener(packet);
  this.queue=[];
  if(this.ended)return;
  this.resume=()=>{
   if(document.hidden)return;
   // Give any queued RTC/worker messages a turn when a tab wakes up.
   this.graceUntil=performance.now()+1800;
   this.checkHealth();
  };
  document.addEventListener('visibilitychange',this.resume);
  this.watchdog=setInterval(()=>this.checkHealth(),this.canPulse?100:500);
 }
 fail(reason){if(this.ended)return;const error=new RoomConnectionError(reason);this.onError?.(error);this.close(error);}
 close(error=new RoomConnectionError('房间已结束')){
  if(this.ended)return;this.ended=true;clearInterval(this.watchdog);
  if(this.resume)document.removeEventListener('visibilitychange',this.resume);
  for(const request of this.requests.values()){clearTimeout(request.timer);request.reject(error);}
  this.requests.clear();try{this.cleanup?.();}finally{this.peer.destroy();}
 }
}
export class PeerRound extends NetworkRound{
 constructor({transport,result,...callbacks}){
  super({endpoint:'',result,...callbacks});
  this.transport=transport;
  // Only RTC and the host worker guarantee command ordering. HTTP stays serial.
  this._maxInflight=6;
  transport.canPulse=!!(transport.stalled&&result.pulse);
  transport.sessionToken=result.token;
  transport.interrupted=()=>this._disconnected();
  transport.setDirectory?.(result.room);
  transport.acceptState(result.state.sequence);
  this._connected=true;
  transport.subscribe(packet=>{
   if(this._closed||this._terminalError)return;
   const {type,payload}=packet;
   try{
    if(type==='patch'&&Number.isSafeInteger(payload?.baseSequence)&&Number.isSafeInteger(payload.sequence)&&
       payload.baseSequence>=0&&payload.sequence>=payload.baseSequence){
     if(payload.sequence<=this._sequence)return;
     if(transport.repairing||payload.baseSequence!==this._sequence){transport.repair();return;}
    }
    const state=readRoomPacket(payload,type,this.room,this._state);
    if(type==='state'||type==='patch'){
     if(state.sequence<this._sequence)return;
     if(transport.repairing)this._frames=[];
     this._receiveState(state);
     transport.acceptState(state.sequence);
     transport.setDirectory?.(state.room);
    }else if(type==='voice')this.voice.receive(state).catch(()=>this._onError('语音连接失败，请重试。'));
   }catch(error){this._terminate(error);transport.close();}
  },error=>this._terminate(error));
 }
 snapshot(){
  const state=super.snapshot();
  if(state.connection==='connected'&&this.transport?.repairing)state.connection='syncing';
  return state;
 }
 _listen(){} // The reliable RTC data channel supplies events instead of SSE.
 async _post(path,data){
  const timeout=path==='/api/command'?RECONNECT_MS:path==='/api/leave'?1500:TIMEOUT;
  return this.transport.request(path,data,timeout);
 }
 async leave(){if(!this._connected)this.transport?.close();try{await super.leave();}finally{this.transport?.close();}}
}
// An abruptly closed tab can leave PeerJS's data channel "open" forever:
// Chrome reports connectionState=failed while ICE stays disconnected.
// Give short network changes time to settle, then use normal seat recovery.
export function watchRoomLink(connection,onLost){
 const pc=connection.peerConnection;
 if(!pc?.addEventListener)return ()=>{};
 let timer=null,stopped=false;
 const events=['connectionstatechange','iceconnectionstatechange'];
 const stop=()=>{
  if(stopped)return;
  stopped=true;clearTimeout(timer);
  for(const event of events)pc.removeEventListener(event,check);
 };
 function check(expired=false){
  if(stopped)return;
  const states=[pc.connectionState,pc.iceConnectionState];
  if(states.includes('failed')||states.includes('closed')||(expired===true&&states.includes('disconnected'))){
   stop();onLost();return;
  }
  if(!states.includes('disconnected')){
   clearTimeout(timer);timer=null;
  }else if(timer===null)timer=setTimeout(()=>check(true),2000);
 }
 for(const event of events)pc.addEventListener(event,check);
 queueMicrotask(check);
 return stop;
}
function attachHost(peer,options){
 const transport=new Transport(peer),worker=new Worker(new URL('./peer-room-worker79.js?v=campus-337&rev=464',import.meta.url),{type:'module'}),connections=new Map();
 worker.postMessage({type:'init',options});
 transport.send=packet=>worker.postMessage({...packet,client:'host'});
 worker.onmessage=({data:{client,packet}})=>{
  if(client==='host'){transport.receive(packet);return;}
  const c=connections.get(client);if(!c?.open)return;
  if(packet.type==='patch'||packet.type==='state'){
   if(c.waitingForFull&&packet.type==='patch')return;
   if(c.drainTimer)return;
   if(c.bufferSize>0||(c.dataChannel?.bufferedAmount||0)>98304){
    worker.postMessage({type:'stream',client,paused:true});
    c.waitingForFull=true;
    c.drainTimer=setInterval(()=>{
     if(!c.open){c.drop();return;}
     if(c.bufferSize>0||(c.dataChannel?.bufferedAmount||0)>16384)return;
     clearInterval(c.drainTimer);c.drainTimer=null;
     worker.postMessage({type:'stream',client,paused:false});
    },100);
    return;
   }
   c.waitingForFull=false;
  }
  // A broken pipe must not stop delivery to other guests.
  try{c.send(packet);}catch{c.drop();return;}
  if(packet.type==='removed'||packet.type==='closed')c.drop();
 };
 worker.onerror=()=>transport.fail('房间运行中断，请重新创建。');
 const stopRegistering=keepRoomRegistered(peer);
 let stopListing=null,listing=null;
 transport.setDirectory=room=>{
  listing=room;
  const list=room.settings?.visibility==='public'&&room.stage==='gathering'&&room.members.length<room.maxPlayers;
  if(list&&!stopListing)stopListing=advertiseRoom(globalThis.Peer,()=>listing);
  if(!list&&stopListing){stopListing();stopListing=null;}
 };
 peer.on('connection',connection=>{
  if(connections.size>=16||connections.has(connection.peer)){connection.close();return;}connections.set(connection.peer,connection);
  const cleanup=()=>{stopWatching();clearTimeout(joinTimer);clearInterval(connection.drainTimer);if(connections.get(connection.peer)!==connection)return;connections.delete(connection.peer);worker.postMessage({type:'disconnect',client:connection.peer});};
  let closing=false;
  const closeConnection=()=>{if(closing)return;closing=true;cleanup();connection.close();};
  const stopWatching=watchRoomLink(connection,closeConnection);
  connection.drop=closeConnection;
  const joinTimer=setTimeout(closeConnection,TIMEOUT);
  connection.on('data',packet=>{
   if(connections.get(connection.peer)!==connection)return;
   if(!packet||packet.type!=='request'||!Number.isSafeInteger(packet.id)||typeof packet.path!=='string'||JSON.stringify(packet).length>32768){closeConnection();return;}
   if(packet.path==='/join'||packet.path==='/resume'){clearTimeout(joinTimer);}
   worker.postMessage({...packet,client:connection.peer});
  });
  connection.on('close',cleanup);connection.on('error',closeConnection);
 });
 peer.on('error',()=>{}); // Existing RTC sessions survive signaling outages.
 transport.cleanup=()=>{
  stopListing?.();stopRegistering();
  for(const c of connections.values()){
   try{if(c.open)c.send({type:'closed'});}catch{}
   c.drop();
  }
  connections.clear();worker.terminate();
 };
 return transport;
}
function attachGuest(peer,connection,code){
 const transport=new Transport(peer);
 let channel=null,recovery=null,awaitingState=false,stopWatching;
 function bind(nextPeer,next){
  stopWatching?.();transport.peer=nextPeer;channel=next;
  transport.send=packet=>{
   if(!next.open||channel!==next)throw new RoomConnectionError('正在重连…',{terminal:false});
   next.send(packet);
  };
  next.on('data',packet=>{
   if(channel!==next||transport.ended)return;
   // Resume replies contain a complete baseline. Never apply deltas sent just
   // before it to the old connection's snapshot.
   if(awaitingState&&(packet.type==='patch'||packet.type==='state'))return;
   transport.receive(packet);
  });
  const lost=()=>{
   if(channel!==next||transport.ended)return;
   stopWatching?.();
   if(recovery){channel=null;rejectPending();}
   else recover();
  };
  stopWatching=watchRoomLink(next,lost);
  next.on('close',lost);next.on('error',lost);nextPeer.on('error',()=>{});
 }
 function rejectPending(){
  for(const {reject,timer} of transport.requests.values()){
   clearTimeout(timer);reject(resuming());
  }
  transport.requests.clear();
 }
 function recover(){
  if(recovery||transport.ended)return;
  if(!transport.sessionToken){transport.fail('尚未完成加入，请重新连接。');return;}
  const attempt=new AbortController();recovery=attempt;awaitingState=true;transport.reconnecting=true;
  stopWatching?.();channel=null;transport.interrupted?.();transport.peer.destroy();
  rejectPending();
  const deadline=performance.now()+38000;
  (async()=>{
   try{
    while(!attempt.signal.aborted&&!transport.ended){
     try{
      const link=await openRoomPeer(globalThis.Peer,{code,signal:attempt.signal,deadline});
      if(transport.ended||attempt.signal.aborted){link.peer.destroy();return;}
      bind(link.peer,link.connection);
      const {state}=await transport.request('/resume',{token:transport.sessionToken,syncVersion:1,since:transport.sequence},Math.max(1,Math.min(5000,deadline-performance.now())));
      if(transport.ended)return;
      if(channel!==link.connection||!channel.open)throw resuming();
      awaitingState=false;transport.receive({type:'state',payload:state});return;
     }catch(error){
      channel=null;transport.peer.destroy();
      if(attempt.signal.aborted||[401,403,410].includes(error.status)||error.type==='browser-incompatible'||performance.now()+700>=deadline)throw error;
      await waitToRetry(650,attempt.signal);
     }
    }
   }catch(error){if(!transport.ended&&!attempt.signal.aborted)transport.fail(error.message);}
   finally{if(recovery===attempt){recovery=null;transport.reconnecting=false;}}
  })();
 }
 transport.stalled=recover;transport.cleanup=()=>{stopWatching?.();recovery?.abort();const old=channel;channel=null;old?.close();};
 bind(peer,connection);return transport;
}
export async function connectPeerRoom({code='',name='同学',character='boy',rolePreference='student',map='classroom',maxPlayers=MAX_ROOM_PLAYERS,settings,signal,onRetry,...callbacks}={}){
 if(!globalThis.RTCPeerConnection||!globalThis.Worker)throw new Error('此浏览器不支持联机，请使用最新版 Chrome 或 Safari。');
 code=String(code).trim();if(code&&!/^\d{6}$/.test(code))throw new Error('请输入六位房间号');
 const deadline=performance.now()+27000;
 await import('./vendor/peerjs-1.5.5.min.js');
 const link=await openRoomPeer(globalThis.Peer,{code,signal,onRetry,deadline});
 let transport;
 const abort=()=>transport.close(new DOMException('已取消联机','AbortError'));
 try{
  if(signal?.aborted)throw new DOMException('已取消联机','AbortError');
  transport=link.connection?attachGuest(link.peer,link.connection,link.code):attachHost(link.peer,{code:link.code,map,maxPlayers,settings});
  signal?.addEventListener('abort',abort,{once:true});
  let result;
  const receipt=code?Array.from(crypto.getRandomValues(new Uint8Array(24)),n=>n.toString(16).padStart(2,'0')).join(''):null;
  try{
   result=await transport.request('/join',{name,character,rolePreference,syncVersion:1,receipt},
    Math.max(1,Math.min(code?8000:TIMEOUT,deadline-performance.now())));
  }catch(error){
   if(!receipt||signal?.aborted||error.status||performance.now()+1500>=deadline)throw error;
   // Never replay admission: only reclaim the already allocated seat.
   transport.close();onRetry?.(1);
   const retry=await openRoomPeer(globalThis.Peer,{code,signal,onRetry,deadline});
   if(signal?.aborted){retry.peer.destroy();throw new DOMException('已取消联机','AbortError');}
   transport=attachGuest(retry.peer,retry.connection,code);
   result=await transport.request('/resume',{receipt,syncVersion:1},Math.max(1,deadline-performance.now()));
  }
  if(signal?.aborted)throw new DOMException('已取消联机','AbortError');
  return new PeerRound({transport,result,...callbacks});
 }catch(error){if(transport)transport.close();else link.peer.destroy();throw error;}
 finally{signal?.removeEventListener('abort',abort);}
}
