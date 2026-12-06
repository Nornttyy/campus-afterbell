import {advertiseRoom} from './public-rooms243.js?v=campus-267&rev=267';
import {NetworkRound,RoomConnectionError,readRoomPacket} from './network-client.js?v=campus-267&rev=267';
import {openRoomPeer,keepRoomRegistered,waitToRetry} from './room-signaling.js?v=campus-267&rev=267';

const TIMEOUT=25000;
class Transport{
 constructor(peer){this.peer=peer;this.requests=new Map();this.serial=0;this.queue=[];this.ended=false;this.lastPacket=performance.now();}
 request(path,data,timeout=TIMEOUT){if(this.ended)return Promise.reject(new Error('房间已结束'));return new Promise((resolve,reject)=>{
  const id=++this.serial,timer=setTimeout(()=>{this.requests.delete(id);reject(new RoomConnectionError('房间响应超时，请重新加入。'));},timeout);
  this.requests.set(id,{resolve,reject,timer});
  try{this.send({type:'request',id,path,data});}catch(error){this.requests.delete(id);clearTimeout(timer);reject(error);}
 });}
 receive(packet){
  if(!packet||typeof packet!=='object')return;this.lastPacket=performance.now();
  if(packet.type==='reply'){
   const request=this.requests.get(packet.id);if(!request)return;clearTimeout(request.timer);this.requests.delete(packet.id);
   if(packet.error)request.reject(new RoomConnectionError(packet.error.message,{status:packet.error.status}));else request.resolve(packet.result);return;
  }
  if(packet.type==='removed'){this.fail('房主已将你移出房间。');return;}
  if(packet.type==='closed'){this.fail('房主已离开，房间已结束。');return;}
  if(this.listener)this.listener(packet);else if(this.queue.length<60)this.queue.push(packet);
 }
 subscribe(listener,onError){this.listener=listener;this.onError=onError;for(const packet of this.queue)listener(packet);this.queue=[];
  this.resume=()=>{if(!document.hidden)this.lastPacket=performance.now();};
  document.addEventListener('visibilitychange',this.resume);
  this.watchdog=setInterval(()=>{if(!document.hidden&&performance.now()-this.lastPacket>12000)this.stalled?this.stalled():this.fail('与房主的连接已中断，请重新加入。');},2000);
 }
 fail(reason){if(this.ended)return;const error=new RoomConnectionError(reason);this.onError?.(error);this.close(error);}
 close(error=new RoomConnectionError('房间已结束')){
  if(this.ended)return;this.ended=true;clearInterval(this.watchdog);
  if(this.resume)document.removeEventListener('visibilitychange',this.resume);
  for(const request of this.requests.values()){clearTimeout(request.timer);request.reject(error);}
  this.requests.clear();try{this.cleanup?.();}finally{this.peer.destroy();}
 }
}
class PeerRound extends NetworkRound{
 constructor({transport,result,...callbacks}){
  super({endpoint:'',result,...callbacks});this.transport=transport;transport.sessionToken=result.token;transport.interrupted=()=>this._disconnected();transport.setDirectory?.(result.room);this._connected=true;
  transport.subscribe(packet=>{
   if(this._closed)return;
   try{const state=readRoomPacket(packet.payload,packet.type,this.room,this._state);
    if(packet.type==='state'||packet.type==='patch'){if(state.sequence>=this._sequence){this._receiveState(state);transport.setDirectory?.(state.room);}}
    else if(packet.type==='voice')this.voice.receive(state).catch(()=>this._onError('语音连接失败，请重试。'));
   }catch(error){this._terminate(error);transport.close();}
  },error=>this._terminate(error));
 }
 _listen(){} // The reliable RTC data channel supplies events instead of SSE.
 async _post(path,data){return this.transport.request(path,data);}
 async leave(){if(!this._connected)this.transport?.close();try{await super.leave();}finally{this.transport?.close();}}
}
function attachHost(peer,options){
 const transport=new Transport(peer),worker=new Worker(new URL('./peer-room-worker79.js?v=campus-267&rev=267',import.meta.url),{type:'module'}),connections=new Map();
 worker.postMessage({type:'init',options});
 transport.send=packet=>worker.postMessage({...packet,client:'host'});
 worker.onmessage=({data:{client,packet}})=>{
  if(client==='host'){transport.receive(packet);return;}
  const c=connections.get(client);if(!c?.open)return;
  if(packet.type==='patch'||packet.type==='state'){
   if(c.waitingForFull&&packet.type==='patch')return;
   if(c.drainTimer)return;
   if((c.dataChannel?.bufferedAmount||0)>262144){
    worker.postMessage({type:'stream',client,paused:true});
    c.waitingForFull=true;
    c.drainTimer=setInterval(()=>{
     if(!c.open||(c.dataChannel?.bufferedAmount||0)>32768)return;
     clearInterval(c.drainTimer);c.drainTimer=null;
     worker.postMessage({type:'stream',client,paused:false});
    },100);
    return;
   }
   c.waitingForFull=false;
  }
  c.send(packet);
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
  const cleanup=()=>{clearTimeout(joinTimer);clearInterval(connection.drainTimer);if(connections.get(connection.peer)!==connection)return;connections.delete(connection.peer);worker.postMessage({type:'disconnect',client:connection.peer});};
  const closeConnection=()=>{cleanup();connection.close();};
  const joinTimer=setTimeout(closeConnection,TIMEOUT);
  connection.on('data',packet=>{
   if(!packet||packet.type!=='request'||!Number.isSafeInteger(packet.id)||typeof packet.path!=='string'||JSON.stringify(packet).length>32768){closeConnection();return;}
   if(packet.path==='/join'||packet.path==='/resume'){clearTimeout(joinTimer);}
   worker.postMessage({...packet,client:connection.peer});
  });
  connection.on('close',cleanup);connection.on('error',closeConnection);
 });
 peer.on('error',()=>{}); // Existing RTC sessions survive signaling outages.
 transport.cleanup=()=>{stopListing?.();stopRegistering();for(const c of connections.values()){if(c.open)c.send({type:'closed'});c.close();}connections.clear();worker.terminate();};
 return transport;
}
function attachGuest(peer,connection,code){
 const transport=new Transport(peer);
 let channel=null,recovery=null,awaitingState=false;
 function bind(nextPeer,next){
  transport.peer=nextPeer;channel=next;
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
   if(recovery){channel=null;rejectPending();}
   else recover();
  };
  next.on('close',lost);next.on('error',lost);nextPeer.on('error',()=>{});
 }
 function rejectPending(){
  for(const {reject,timer} of transport.requests.values()){
   clearTimeout(timer);reject(new RoomConnectionError('正在恢复连接…',{terminal:false}));
  }
  transport.requests.clear();
 }
 function recover(){
  if(recovery||transport.ended)return;
  if(!transport.sessionToken){transport.fail('尚未完成加入，请重新连接。');return;}
  const attempt=new AbortController();recovery=attempt;awaitingState=true;
  channel=null;transport.interrupted?.();transport.peer.destroy();
  rejectPending();
  const deadline=performance.now()+33000;
  (async()=>{
   try{
    while(!attempt.signal.aborted&&!transport.ended){
     try{
      const link=await openRoomPeer(globalThis.Peer,{code,signal:attempt.signal,deadline});
      if(transport.ended||attempt.signal.aborted){link.peer.destroy();return;}
      bind(link.peer,link.connection);
      const {state}=await transport.request('/resume',{token:transport.sessionToken},Math.max(1,Math.min(5000,deadline-performance.now())));
      if(transport.ended)return;
      awaitingState=false;transport.receive({type:'state',payload:state});return;
     }catch(error){
      channel=null;transport.peer.destroy();
      if(attempt.signal.aborted||[401,403,410].includes(error.status)||error.type==='browser-incompatible'||performance.now()+700>=deadline)throw error;
      await waitToRetry(650,attempt.signal);
     }
    }
   }catch(error){if(!transport.ended&&!attempt.signal.aborted)transport.fail(error.message);}
   finally{if(recovery===attempt)recovery=null;}
  })();
 }
 transport.stalled=recover;transport.cleanup=()=>{recovery?.abort();const old=channel;channel=null;old?.close();};
 bind(peer,connection);return transport;
}
export async function connectPeerRoom({code='',name='同学',character='boy',rolePreference='student',map='classroom',maxPlayers=8,settings,signal,onRetry,...callbacks}={}){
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
  const result=await transport.request('/join',{name,character,rolePreference},Math.max(1,deadline-performance.now()));
  if(signal?.aborted)throw new DOMException('已取消联机','AbortError');
  return new PeerRound({transport,result,...callbacks});
 }catch(error){if(transport)transport.close();else link.peer.destroy();throw error;}
 finally{signal?.removeEventListener('abort',abort);}
}
