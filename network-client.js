import {MAX_ROOM_PLAYERS,LARGE_MAP_SCALE,SMALL_FIELD_SCALE} from './room-size464.js?v=campus-464&rev=464';
import {freeToJump,JUMP_SPEED,jumpBounds,stepJump} from './actor-jump90.js?v=campus-334&rev=465';
import {createLayoutContext,updateLayoutDoors,updateSpecialFurnitureCollisions,moveInRoom} from './classroom-layout.js?v=campus-334&rev=465';
import {groundMoveSpeed,movementScale} from './movement55.js?v=campus-299&rev=464';
import {moveElevatorPassenger} from './elevator-session.js?v=campus-334&rev=465';
import {applyNetworkDelta} from './network-state65.js?v=campus-83';
import {playableCampusMap} from './campus-destinations.js?v=campus-334&rev=465';
// Server-authoritative room adapter. No client command can assign scores,
// positions, inventory, another player's identity or the room's teacher.
const NO_ROOM_SERVICE='这个地址没有多人房间服务，请先玩单人模式，或填写已部署的联机服务器地址。';
const INVALID_RESPONSE='联机服务器返回了无效数据，请检查服务器地址或稍后重试。';
const STREAM_TIMEOUT=10000;
const object=value=>value!==null&&typeof value==='object'&&!Array.isArray(value);
const finite=value=>typeof value==='number'&&Number.isFinite(value);
const text=value=>typeof value==='string'&&value.length>0&&value.length<=160&&!/[<>\u0000-\u001f]/.test(value);
export class RoomConnectionError extends Error{constructor(message,{terminal=true,status=0}={}){super(message);this.name='RoomConnectionError';this.terminal=terminal;this.status=status;}}
const protocolError=()=>new RoomConnectionError(INVALID_RESPONSE);
function checkRoomMap(map){
 if(!playableCampusMap(map))throw new RoomConnectionError('这个房间的地图暂未开放，请让房主更新游戏后重新开房。');
}
function mime(response){return (response.headers.get('content-type')||'').split(';',1)[0].trim().toLowerCase();}
function isJSON(response){return /^application\/(?:json|[\w.+-]+\+json)$/.test(mime(response));}
function httpError(response,body){
 const status=response.status,terminal=[401,404,405,410].includes(status);
 const fallback=status===401?'房间连接已失效，请返回大厅重新加入。':status===403?'联机服务器拒绝了此网页的访问。':status===404?'没有找到房间或联机接口，请检查服务器地址和房间号。':status===429?'操作过快，请稍后再试。':'联机服务器暂时不可用，请稍后再试。';
 return new RoomConnectionError(object(body)&&text(body.error)?body.error:fallback,{status,terminal});
}
async function readJSON(response,{health=false,validate=()=>true}={}){
 if(!isJSON(response)){
  await response.body?.cancel().catch(()=>{});
  if(health&&[200,404,405].includes(response.status))throw new RoomConnectionError(NO_ROOM_SERVICE,{status:response.status});
  if(!response.ok)throw httpError(response);
  throw protocolError();
 }
 let body;try{body=await response.json();}catch(error){if(error.name==='AbortError')throw error;if(!response.ok)throw httpError(response);throw protocolError();}
 if(!response.ok){if(health&&response.status===404)throw new RoomConnectionError(NO_ROOM_SERVICE,{status:404});throw httpError(response,body);}
 if(!validate(body))throw protocolError();return body;
}
async function requestJSON(url,options={},schema={}){
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),10000);
 try{return await readJSON(await fetch(url,{...options,signal:controller.signal,cache:'no-store'}),schema);}
 catch(error){if(error instanceof RoomConnectionError)throw error;throw new RoomConnectionError(error.name==='AbortError'?'联机服务器响应超时，请稍后重试。':'无法连接联机服务器，请检查网络和服务器地址。',{terminal:false});}
 finally{clearTimeout(timer);}
}
function validRoom(room){return object(room)&&/^\d{6}$/.test(room.code)&&typeof room.selfId==='string'&&typeof room.hostId==='string'&&Array.isArray(room.members)&&room.members.length>0&&room.members.length<=MAX_ROOM_PLAYERS&&room.members.every(m=>object(m)&&typeof m.id==='string'&&typeof m.connected==='boolean'&&['student','teacher'].includes(m.role))&&room.members.some(m=>m.id===room.selfId)&&room.members.some(m=>m.id===room.hostId);}
function validActor(actor){return object(actor)&&Number.isInteger(actor.id)&&['x','z','yaw'].every(k=>finite(actor[k]));}
function validState(state,room=null){return object(state)&&(state.mapScale===undefined||state.mapScale===1||state.mapScale===(state.map==='playground'?SMALL_FIELD_SCALE:LARGE_MAP_SCALE))&&validRoom(state.room)&&(!room||state.room.code===room.code&&state.room.selfId===room.selfId)&&['student','teacher'].includes(state.role)&&['ready','playing','won','lost'].includes(state.status)&&['gathering','seating','class','dismissal'].includes(state.stage)&&typeof state.map==='string'&&validActor(state.player)&&validActor(state.teacher)&&Array.isArray(state.students)&&state.students.every(validActor)&&object(state.drawer)&&Array.isArray(state.drawer.slots)&&state.drawer.slots.every(s=>object(s)&&Number.isInteger(s.id))&&Array.isArray(state.seats)&&Array.isArray(state.books)&&object(state.completed)&&finite(state.score)&&finite(state.target)&&finite(state.elapsed)&&Number.isSafeInteger(state.sequence)&&Array.isArray(state.events)&&state.events.every(e=>object(e)&&typeof e.type==='string');}
function validSession(result){return object(result)&&typeof result.token==='string'&&result.token.length>=16&&validRoom(result.room)&&validState(result.state,result.room);}
export function readEvent(data,type,room,previous){
 let packet;try{packet=JSON.parse(data);}catch{throw protocolError();}
 return readRoomPacket(packet,type,room,previous);
}
export function readRoomPacket(message,type,room,previous){
 if(type==='patch'){if(!object(message)||!previous||message.baseSequence!==previous.sequence||!Number.isSafeInteger(message.sequence)||message.sequence<message.baseSequence)throw protocolError();try{const next=applyNetworkDelta(previous,message.patch);if(next.sequence!==message.sequence)throw protocolError();message=next;}catch{throw protocolError();}}
 if(type==='state'||type==='patch'){
  if(!validState(message,room))throw protocolError();
  if(message.map!==previous?.map)checkRoomMap(message.map);
 }
 if(type==='voice'&&(!object(message)||typeof message.from!=='string'||!['offer','answer','ice','mute'].includes(message.kind)||!object(message.payload)))throw protocolError();
 if(type==='error'&&(!object(message)||!text(message.message)))throw protocolError();
 return message;
}
export function defaultCampusEndpoint(){
 // A deployed site may supply its room backend once for every visitor.
 const configured=typeof document!=='undefined'?document.querySelector('meta[name="campus-room-server"]')?.content?.trim():'';
 if(configured){try{const url=new URL(configured);if(['http:','https:'].includes(url.protocol)&&!url.username&&!url.password)return url.href.replace(/\/+$/,'');}catch{}}
 if(typeof location==='undefined')return 'http://127.0.0.1:8931';
 if(location.hostname==='github.io'||location.hostname.endsWith('.github.io'))return '';
 return ['localhost','127.0.0.1'].includes(location.hostname)&&location.port!=='8931'?`${location.protocol}//${location.hostname}:8931`:location.origin;
}
export async function connectCampusRoom({endpoint=defaultCampusEndpoint(),code='',name='同学',character='boy',rolePreference='student',map='classroom',floor,maxPlayers=MAX_ROOM_PLAYERS,settings,onRoom=()=>{},onError=()=>{},onVoice=()=>{}}={}){
 endpoint=String(endpoint??'').trim().replace(/\/+$/,'');if(!endpoint)throw new RoomConnectionError('该网站尚未连接联机服务器，请先玩单人模式，或填写联机服务器地址。');
 let parsed;try{parsed=new URL(endpoint);}catch{throw new RoomConnectionError('请输入完整的 HTTP 或 HTTPS 联机服务器地址。');}if(!['http:','https:'].includes(parsed.protocol))throw new RoomConnectionError('房间地址必须是 HTTP 或 HTTPS');
 code=String(code).trim();if(code&&!/^\d{6}$/.test(code))throw new Error('请输入六位房间号');
 await requestJSON(`${endpoint}/api/health`,{}, {health:true,validate:value=>object(value)&&value.ok===true&&value.protocol===1&&Number.isInteger(value.rooms)&&value.rooms>=0});
 const result=await requestJSON(`${endpoint}/api/rooms${code?`/${code}/join`:''}`,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({name,character,rolePreference,map,floor,maxPlayers,settings})},{validate:validSession});
 return new NetworkRound({endpoint,result,onRoom,onError,onVoice});
}
const continuousInput=new Set(['setMovement','setLook','setCrouch','setSprint','setComputerPlayback']);
export class NetworkRound{
 constructor({endpoint,result,onRoom=()=>{},onError=()=>{},onVoice=()=>{}}){
  checkRoomMap(result.state.map);
  this.network=true;this.endpoint=endpoint;this.token=result.token;this.room=result.room;this._state=result.state;this._events=[...result.state.events];this._sequence=result.state.sequence;this._queued=[];this._last={};this._localPaused=false;this._closed=false;this._connected=false;this._onRoom=onRoom;this._onError=onError;this._controller=null;this._retry=null;this._look=null;this._jumpSeq=result.state.inputAck?.jump||0;this._pendingJump=null;this._lookSeq=0;this._frames=[];this._moveSeq=0;this._localMotion={x:0,z:0};this._visualPosition=null;this._correction={x:0,z:0};this._receivedAt=performance.now();this._rtt=60;this._predictionLayout=null;this._visualTime=result.state.sceneElapsed;this._clockCorrection=0;
  this.voice=new RoomVoice(this,onVoice);this._timer=setInterval(()=>this._flush(),40);this._listen();this._onRoom(this.room,this._state);
 }
 get player(){
  if(this._state.player?.still||this._state.player?.piloting)return this._state.player;
  const p=this._state.player,pos=this._visualPosition,look=this._look;
  const actor=pos||look?{...p,...pos,...(look?{yaw:look.yaw,pitch:look.pitch}:{})}:p;
  const pending=this._pendingJump;
  if((!pending&&p?.jumpSpeed==null)||!freeToJump(actor))return actor;
  const {ground,limit}=jumpBounds(actor,this._state.map);
  const flight=pending?{y:pending.ground,speed:JUMP_SPEED*(p._boostJump?Math.SQRT2:1)}:{y:ground+(p.jumpHeight||0),speed:p.jumpSpeed};
  const age=Math.max(0,(performance.now()-(pending?.at??this._receivedAt))/1000);
  stepJump(flight,Math.min(age,pending ? .75 : .15),p._vault&&p.jumpSpeed===0?ground+p.jumpHeight:ground,limit);
  return {...actor,jumpHeight:flight.y-ground};
 }
 get teacher(){return this._state.teacher;}get status(){return this._state.status;}get paused(){return this._localPaused;}get elapsed(){return this._state.elapsed;}get map(){return this._state.map;}
 get flightHeading(){
  const view=this._state.flight,aim=this._look;
  if(!view)return null;
  return aim?{yaw:aim.yaw,pitch:Math.max(-1.32,Math.min(1.32,aim.pitch))}:view;
 }
 snapshot(){
  const view=this._state.flight,aim=this._look;
  const flight=view&&aim?{flight:{...view,...this.flightHeading}}:null;
  return {...this._state,...this._interpolatedActors(),...flight,player:this.player,sceneElapsed:this._visualTime??this._state.sceneElapsed,paused:this._localPaused||!this._connected,network:true,connection:this._terminalError?'failed':this._connected?'connected':'connecting',room:this.room};}
 step(dt=0){this._advanceLocal(dt);return this.snapshot();}reset(){return this.snapshot();}start(){return this.snapshot();}
 drainEvents(){const e=this._events;this._events=[];return e;}
 async _post(path,data){try{return await requestJSON(`${this.endpoint}${path}?room=${encodeURIComponent(this.room.code)}`,{method:'POST',headers:{'content-type':'application/json',authorization:`Bearer ${this.token}`},body:JSON.stringify(data)},{validate:out=>object(out)&&out.ok===true&&(path!=='/api/command'||Array.isArray(out.results)&&out.results.every(value=>typeof value==='boolean'))});}catch(error){if(error.terminal&&!this._closed)this._terminate(error);throw error;}}
 _disconnected(){this._inflight?.clear();this._movementLog=[];this._pendingJump=null;this._connected=false;this._queued=[];this._last={};this._look=null;this._frames=[];this._visualPosition=null;this._localMotion={x:0,z:0};this._correction={x:0,z:0};this._visualTime=null;this._clockCorrection=0;}
 _terminate(error){if(this._terminalError||this._closed)return;this._terminalError=error;this._disconnected();clearInterval(this._timer);clearTimeout(this._retry);this._retry=null;this._controller?.abort();this.voice.close();this._onError(error.message);}
 command(name,...args){
  if(this._closed||this._terminalError||!this._connected)return false;
  if(name==='setComputerPlayback'&&this._state.role!=='student')return false;
  if(name==='setWriting'&&args[0]===false&&this._state.role!=='teacher')return false;
  if(name==='setRescue'&&args[0]===null&&this._state.role==='teacher')return false;
  if(name==='setMovement'&&args.length===2&&args.every(finite)){const n=Math.max(1,Math.hypot(...args));this._localMotion={x:args[0]/n,z:args[1]/n};}
  if(continuousInput.has(name)){
   const key=JSON.stringify(args),now=performance.now();if(this._last[name]?.key===key&&now-this._last[name].at<180)return true;this._last[name]={key,at:now};
   // Never move the aim for an interaction past that command. Later mouse
   // events may still replace each other within the same input burst.
   let old=-1;
   for(let i=this._queued.length-1;i>=0;i--){
    const queued=this._queued[i].name;
    if(queued===name){old=i;break;}
    if(name==='setLook'&&!continuousInput.has(queued))break;
   }
   if(old>=0){
    if(name==='setMovement')this._movementLog?.pop();
    this._queued.splice(old,1);
   }
  }
  let inputSeq=name==='setMovement'?++this._moveSeq:0;if(name==='setLook'&&args.slice(0,2).every(Number.isFinite)){inputSeq=++this._lookSeq;this._look={yaw:Math.atan2(Math.sin(args[0]),Math.cos(args[0])),pitch:Math.max(-Math.PI/2,Math.min(Math.PI/2,args[1])),sequence:inputSeq};}
  if(name==='setMovement'){
   // Preserve the timing of turns and releases that the host has not yet
   // simulated. No input gets sent twice, even when snapshots arrive late.
   const log=this._movementLog??=[];
   log.push({...this._localMotion,seq:inputSeq,at:performance.now(),yaw:this._look?.yaw??this._state.player?.yaw});
   if(log.length>16)log.shift();
  }
  if(name==='jump'){
   const p=this.player;
   if(!this._canPredict()||!freeToJump(p)||this._pendingJump||this._state.player.jumpSpeed!=null||this._state.elevator?.phase==='travel'||this._state.surveillance?.viewing!=null||p.id===-1&&this._state.teacher.writing)return false;
   const {ground,limit}=jumpBounds(p,this.map);if(limit-ground<.02)return false;
   inputSeq=++this._jumpSeq;this._pendingJump={sequence:inputSeq,at:performance.now(),ground};
  }
  if(name==='stopComputer'&&!this._state.player.computerActive)return false;
  this._queued.push({name,args,inputSeq});
  if(this._queued.length>24){
   const dropped=this._queued.splice(0,this._queued.length-24);
   if(this._movementLog&&dropped.some(c=>c.name==='setMovement'))this._movementLog.pop();
   if(this._pendingJump&&dropped.some(c=>c.name==='jump'&&c.inputSeq===this._pendingJump.sequence))this._pendingJump=null;
  }
  return true;
 }
 unstuck(){return this.sendInteraction({method:'unstuck',args:[]});}
 sendInteraction({method,args}){
  if(!this.command(method,...args))return false;
  // Remember local presses without adding fields to the wire protocol.
  (this._interactionPresses??=new WeakSet()).add(this._queued.at(-1));
  return true;
 }
 async _flush(){
  if(this._closed||this._terminalError||!this._connected||!this._queued.length)return;
  this._inflight??=new Set();
  if(this._inflight.size>=(this._maxInflight??1))return;
  const commands=this._queued.splice(0,12),sent=performance.now();
  this._inflight.add(commands);
  try{
   const response=await this._post('/api/command',{commands});
   if(!this._inflight.has(commands))return;
   const rejected=commands.find((c,i)=>response?.results?.[i]===false&&this._interactionPresses?.has(c));
   if(rejected)this._events.push({type:'interaction-rejected',method:rejected.name});
   if(this._inflight.has(commands))this._rtt=this._rtt*.8+Math.min(500,performance.now()-sent)*.2;
  }catch(error){
   // Disconnect invalidates the old batch. Its late failure must not clear
   // a new channel's controls or report another disconnect after recovery.
   if(!this._inflight.has(commands))return;
   if(this._pendingJump&&commands.some(c=>c.name==='jump'&&c.inputSeq===this._pendingJump.sequence))this._pendingJump=null;
   if(this._look&&commands.some(c=>c.name==='setLook'&&c.inputSeq===this._look.sequence))this._look=null;
   if(error!==this._terminalError&&!this._closed){
    if(!error.status||error.status===408||error.status>=500){this._disconnected();this._controller?.abort();}
    this._onError(error.message);
   }
  }finally{this._inflight.delete(commands);}
 }
 async _listen(){
  if(this._closed||this._terminalError)return;this._retry=null;const controller=this._controller=new AbortController();let reader,watchdog,timedOut=false;
  const heartbeat=()=>{clearTimeout(watchdog);watchdog=setTimeout(()=>{timedOut=true;this._disconnected();controller.abort();},STREAM_TIMEOUT);};heartbeat();
  try{
   const res=await fetch(`${this.endpoint}/api/events?room=${this.room.code}&since=${this._sequence}&delta=1`,{headers:{authorization:`Bearer ${this.token}`,accept:'text/event-stream'},signal:controller.signal,cache:'no-store'});
   if(!res.ok){try{await readJSON(res);}catch(error){if(res.status>=400&&res.status<500&&![408,429].includes(res.status))error.terminal=true;throw error;}}
   if(mime(res)!=='text/event-stream'||!res.body){await res.body?.cancel().catch(()=>{});throw protocolError();}
   reader=res.body.getReader();const decoder=new TextDecoder();let buffer='';
   while(!this._closed&&!this._terminalError){const {value,done}=await reader.read();if(done)break;buffer=(buffer+decoder.decode(value,{stream:true})).replace(/\r\n/g,'\n');let index;
    // Browser scene compilation can delay reads and coalesce many valid SSE
    // events into one large chunk. Limit each event, not the transport batch.
    while((index=buffer.indexOf('\n\n'))>=0){if(index>524288)throw protocolError();const packet=buffer.slice(0,index);buffer=buffer.slice(index+2);let type='message',data='';for(const line of packet.split('\n')){if(line.startsWith('event:'))type=line.slice(6).trim();if(line.startsWith('data:'))data+=(data?'\n':'')+line.slice(5).trimStart();}if(!data||!['state','patch','voice','error'].includes(type))continue;const message=readEvent(data,type,this.room,this._state);
     if(type==='state'||type==='patch'){heartbeat();if(message.sequence<this._sequence)continue;this._receiveState(message);}
     if(type==='voice')this.voice.receive(message).catch(error=>this._onError('语音连接失败：'+error.message));
     if(type==='error'){if(message.terminal===true)throw new RoomConnectionError(message.message);this._onError(message.message);}
    }
    if(buffer.length>524288)throw protocolError();
   }
  }catch(error){if(!this._closed&&(error.name!=='AbortError'||timedOut)){if(error.terminal)this._terminate(error);else if(!this._terminalError)this._onError(timedOut?'联机状态更新超时，正在尝试重新连接。':error instanceof RoomConnectionError?error.message:'联机连接中断，正在尝试重新连接。');}}
  finally{clearTimeout(watchdog);this._disconnected();try{await reader?.cancel();}catch{}reader?.releaseLock();}
  if(!this._closed&&!this._terminalError)this._retry=setTimeout(()=>this._listen(),1500);
 }
 _receiveState(message){this._connected=true;const before=this.room,previous=this._state;this._state=message;this._reconcileLocal(previous,message);const actorChanged=previous.player.id!==message.player.id||previous.player.seated!==message.player.seated||previous.map!==message.map;if(actorChanged||previous.stage!==message.stage||previous.elevator?.phase!==message.elevator?.phase||!freeToJump(message.player)||(message.inputAck?.jump||0)>=(this._pendingJump?.sequence??Infinity))this._pendingJump=null;if(actorChanged)this._look=null;else if(this._look&&(message.inputAck?.look||0)>=this._look.sequence)this._look=null;if(previous.map!==message.map||previous.stage!==message.stage)this._frames=[];this._bufferFrame(message);this.room=message.room;this._events.push(...message.events.filter(event=>!Number.isSafeInteger(event.networkSequence)||event.networkSequence>this._sequence));this._sequence=message.sequence;this.voice.sync(this.room);if(JSON.stringify(before)!==JSON.stringify(this.room))this._onRoom(this.room,this._state);}
 _canPredict(state=this._state){const p=state.player;return this._connected&&!this._localPaused&&!p.still&&!p.piloting&&p.clampedBy==null&&state.status==='playing'&&!p.seated&&!p.mapActivity&&!p.caught&&(!p.captivity||p.captivity==='free')&&!(p.stunLeft>0);}
 _moveVisual(position,movement,dt,yaw=this._look?.yaw){
  const actor={...this._state.player,...position,...(yaw!=null?{yaw}:{})};
  if(this._state.elevator?.phase==='travel'){moveElevatorPassenger(actor,movement,dt,this._predictionLayout);return{x:actor.x,z:actor.z};}
  const speed=groundMoveSpeed(actor,this._state.map,this._state.radio,this._state.mapScale)*movementScale(actor,movement);
  return moveInRoom(actor,movement.x*speed*dt,movement.z*speed*dt,.18,this._predictionLayout);
 }
 _replayMovement(state){
  const log=this._movementLog||[],ack=state.inputAck?.move||0;
  while(log.length&&log[0].seq<=ack)log.shift();
  // The snapshot travelled down while local inputs were travelling up.
  // Rebuild only a bounded round trip, using the same collision rules.
  const now=this._receivedAt;
  // A sample represents one 30 Hz tick. Use its midpoint for the estimate.
  let at=now-Math.min(360,Math.max(0,this._rtt-1000/60)),point=state.player;
  let motion=state.inputAck?.movement,yaw=point.yaw;
  const until=time=>{
   if(time<=at)return;
   if(motion&&(motion.x||motion.z))point=this._moveVisual(point,motion,(time-at)/1000,yaw);
   at=time;
  };
  for(const sample of log){
   until(Math.min(now,sample.at));
   motion=sample;yaw=sample.yaw;
  }
  until(now);
  return point;
 }
 _reconcileLocal(previous,state){
  if(state.player?.still||previous.player.relocation!==state.player.relocation||previous.flight?.id!==state.flight?.id||previous.player?.clampedBy!==state.player?.clampedBy){
   this._look=null;this._pendingJump=null;
   this._localMotion={x:0,z:0};this._movementLog=[];
   if(this._last){delete this._last.setLook;delete this._last.setMovement;}
  }
  this._receivedAt=performance.now();
  if(this._visualTime==null||previous.map!==state.map||previous.stage!==state.stage||Math.abs(this._visualTime-state.sceneElapsed)>.5){this._visualTime=state.sceneElapsed;this._clockCorrection=0;}else this._clockCorrection=state.sceneElapsed+Math.min(.12,this._rtt/2000)-this._visualTime;
  if(!this._predictionLayout||previous.map!==state.map||previous.seats!==state.seats||previous.mapScale!==state.mapScale||previous.posts?.length!==state.posts?.length)this._predictionLayout=createLayoutContext(state.seats,state);
  if(previous.posts?.length!==state.posts?.length||previous.dormDoors!==state.dormDoors||previous.toiletDoors!==state.toiletDoors||previous.dormCabinets!==state.dormCabinets||previous.toiletCabinets!==state.toiletCabinets)updateSpecialFurnitureCollisions(this._predictionLayout,state);
  updateLayoutDoors(this._predictionLayout,{...state,elevatorClosed:state.elevator?.leafClosed??(state.elevator?.phase==='travel')});
  const p=state.player,old=previous.player,discontinuity=previous.map!==state.map||previous.stage!==state.stage||p.id!==old.id||p.relocation!==old.relocation||p.piloting!==old.piloting||p.clampedBy!==old.clampedBy||p.small!==old.small||p.seated!==old.seated||p.seatId!==old.seatId||p.busDeck!==old.busDeck&&this._visualPosition?.busDeck!==p.busDeck||p.mapActivity?.id!==old.mapActivity?.id||p.mapActivity?.kind!==old.mapActivity?.kind||p.captivity!==old.captivity||previous.elevator?.phase!==state.elevator?.phase;
  if(!this._visualPosition||discontinuity||!this._canPredict(state)){
   this._visualPosition={x:p.x,z:p.z,...(p.busDeck!=null?{busDeck:p.busDeck}:{})};
   this._correction={x:0,z:0};
   if(discontinuity||!this._canPredict(state)){this._localMotion={x:0,z:0};this._movementLog=[];}
   return;
  }
  const target=this._replayMovement(state);
  const x=target.x-this._visualPosition.x,z=target.z-this._visualPosition.z;
  if(Math.hypot(x,z)>1){
   this._visualPosition={x:target.x,z:target.z,...(p.busDeck!=null?{busDeck:p.busDeck}:{})};
   this._correction={x:0,z:0};return;
  }
  this._correction={x,z};
 }
 _advanceLocal(dt){
  if(finite(dt)&&dt>0&&this._connected&&!this._localPaused&&this._state.status!=='ready'&&performance.now()-this._receivedAt<=250){const step=Math.min(.1,dt),adjust=Math.max(-step*.25,Math.min(step*.25,(this._clockCorrection||0)*(1-Math.exp(-8*step))));this._visualTime=(this._visualTime??this._state.sceneElapsed)+step+adjust;this._clockCorrection=(this._clockCorrection||0)-adjust;}
  if(!finite(dt)||dt<=0||!this._canPredict()||performance.now()-this._receivedAt>250)return;
  if(!this._predictionLayout)this._predictionLayout=createLayoutContext(this._state.seats,this._state);
  if(!this._visualPosition)this._visualPosition={x:this._state.player.x,z:this._state.player.z};
  let remaining=Math.min(dt,.1);while(remaining>1e-8){const step=Math.min(remaining,1/60),p=this._moveVisual(this._visualPosition,this._localMotion,step),weight=Math.min(1-Math.exp(-11*step),step*1.3/Math.max(.001,Math.hypot(this._correction.x,this._correction.z))),dx=this._correction.x*weight,dz=this._correction.z*weight;
   this._visualPosition=moveInRoom({...this._state.player,...p},dx,dz,.18,this._predictionLayout);this._correction.x-=dx;this._correction.z-=dz;remaining-=step;
  }
 }
 _bufferFrame(state){
  const previous=this._frames.at(-1),arrival=performance.now();
  const delta=previous?(state.sceneElapsed-previous.state.sceneElapsed)*1000:0;
  let time=arrival;
  if(previous&&delta>0&&delta<=250&&arrival-previous.arrival<400){
   // Smooth delivery jitter on the simulation timeline. Keep the added
   // delay small on a clean LAN and capped on a congested connection.
   const expected=previous.time+delta;
   time=expected+Math.max(-delta*.5,Math.min(40,(arrival-expected)*.16));
   this._jitter=Math.min(40,(this._jitter||0)*.85+Math.abs(arrival-previous.arrival-delta)*.15);
  }else{
   this._frames=[];this._jitter=0;
  }
  this._frames.push({time,arrival,state,students:new Map(state.students.map(p=>[p.id,p]))});
  if(this._frames.length>6)this._frames.shift();
 }
 _interpolatedActors(){
  const frames=this._frames;if(frames.length<2)return{};const target=performance.now()-70-(this._jitter||0)*1.4;let a=frames[0],b=frames[frames.length-1];for(let i=1;i<frames.length;i++)if(frames[i].time>=target){a=frames[i-1];b=frames[i];break;}
  const t=Math.max(0,Math.min(1,(target-a.time)/Math.max(1,b.time-a.time))),blend=(x,y)=>{if(!x||!y||x.relocation!==y.relocation||x.small!==y.small||x.invisible!==y.invisible||x.captivity!==y.captivity||x.seated!==y.seated||x.mapActivity?.id!==y.mapActivity?.id||x.mapActivity?.kind!==y.mapActivity?.kind||x.visible!==y.visible||Math.hypot(x.x-y.x,x.z-y.z)>2)return y;const turn=Math.atan2(Math.sin(y.yaw-x.yaw),Math.cos(y.yaw-x.yaw));return{...y,x:x.x+(y.x-x.x)*t,z:x.z+(y.z-x.z)*t,yaw:x.yaw+turn*t,...(x.jumpHeight||y.jumpHeight?{jumpHeight:(x.jumpHeight||0)+((y.jumpHeight||0)-(x.jumpHeight||0))*t}:{})};};
  const view={students:this._state.students.map(p=>p.isPlayer?p:blend(a.students?.get(p.id),b.students?.get(p.id))||p),teacher:this._state.role==='teacher'?this._state.teacher:blend(a.state.teacher,b.state.teacher)};
  // Render moving hinges on the same timeline as their operators. Only
  // interpolate active leaves, so a new latch always wins over old frames.
  const active=this._state.doorSwing;
  if(active&&a.state.map===this._state.map&&b.state.map===this._state.map&&a.state.stage===this._state.stage&&b.state.stage===this._state.stage){
   view.doorSwing={...active};
   for(const id in active){
    const start=a.state.doorSwing?.[id],end=b.state.doorSwing?.[id];
    if(start!=null&&end!=null)view.doorSwing[id]=start+(end-start)*t;
   }
  }
  return view;
 }
 pause(value=true){this._localPaused=Boolean(value);if(value){this.command('setComputerPlayback',{playing:false,visible:false,mediaTime:0});this.command('setMovement',0,0);this.command('hold',false);this.command(this.player?.id===-1||this._state?.role==='teacher'?'setSprint':'setCrouch',false);this.command('setRescue',null);}return this.snapshot();}
 setPreference(rolePreference,character,teacherVariant,teacherAppearance){return this.command('setPreference',{rolePreference,character,teacherVariant,teacherAppearance});}
 travelFloor(map){return this.command('travelFloor',map);}
 async continueAfterClass(){const r=await this._post('/api/command',{name:'continueAfterClass',args:[]});return r.results?.[0]!==false;}
 async rematch(){return this.continueAfterClass();}
 toggleMicrophone(){return this.voice.toggle();}
 async leave(){if(this._closed)return;this._closed=true;this._disconnected();clearInterval(this._timer);clearTimeout(this._retry);this._retry=null;this.voice.close();this._controller?.abort();try{await this._post('/api/leave',{});}catch{}}
 dispose(){return this.leave();}
}
for(const method of ['controlSupply','playGesture','castWorkshop','roomSocial','setBedLying','changeRadio','jump','setMovement','setLook','setCrouch','setSprint','hold','releaseUse','toggleDrawer','toggleBook','startMapActivity','releaseMapActivity','toggleToiletDoor','toggleDormDoor','setFixtureUse','takeGroundItem','dropItem','setCoolerOpen','takeCoolerItem','pressVendingButton','collectVendingFood','takeMeal','dropIntoToilet','throwIngredient','takeCookedPiece','setExamCopy','setExamMode','setExamUse','takePlaygroundFood','setDrawerOpen','setBookRaised','setOfficeDrawerOpen','takeSlot','returnItem','interact','startComputer','stopComputer','computerApp','computerSelect','computerConfirm','computerBack','setComputerPlayback','configureRound','snakeDirection','takePen','togglePenMode','openOfficeDrawer','sitOfficeChair','burp','setRescue','selectSlot','selectAction','enableRadar','deploySurveillance','viewSurveillance','closeSurveillance','toggleTorch','teacherSkill','throwChalk','grabStudent','bindStudent','dropStudent','releaseBoundStudent','setWriting','startBell','setDoorUse','interactDoor','setInteraction']){
 NetworkRound.prototype[method]=function(...args){return this.command(method,...args);};
}

class RoomVoice{
 constructor(round,onChange){this.round=round;this.onChange=onChange;this.peers=new Map();this.stream=null;this.enabled=false;this.closed=false;this.pending=false;this._activation=0;this._trackEnds=[];}
 _current(peer){return!this.closed&&this.peers.get(peer.id)===peer;}
 _dropPeer(peer){if(this.peers.get(peer.id)!==peer)return;this.peers.delete(peer.id);peer.pc.onicecandidate=null;peer.pc.ontrack=null;peer.pc.onconnectionstatechange=null;peer.pc.close();if(peer.audio){peer.audio.pause();peer.audio.srcObject=null;peer.audio.remove();peer.audio=null;}}
 _clearStream(){const stream=this.stream;this.stream=null;this.enabled=false;this._activation++;for(const[track,ended]of this._trackEnds)track.removeEventListener('ended',ended);this._trackEnds=[];for(const track of stream?.getTracks()||[])if(track.readyState!=='ended')track.stop();}
 _inputEnded(stream){
  // Detached/queued events from an old capture must not turn off a new one.
  if(this.closed||this.stream!==stream)return;this._clearStream();
  for(const peer of [...this.peers.values()]){this.signal(peer.id,'mute',{muted:true});this._dropPeer(peer);}this.onChange({enabled:false});
 }
 async toggle(){
  if(this.closed||this.pending)return this.enabled;
  if(this.enabled){this._activation++;this.enabled=false;for(const track of this.stream?.getAudioTracks()||[])track.enabled=false;for(const id of this.peers.keys())this.signal(id,'mute',{muted:true});this.onChange({enabled:false});return false;}
  if(this.stream&&!this.stream.getAudioTracks().some(track=>track.readyState==='live'))this._inputEnded(this.stream);
  if(!globalThis.isSecureContext||!navigator.mediaDevices?.getUserMedia)throw new Error('麦克风需要 HTTPS 或本机 localhost 地址');
  if(!globalThis.RTCPeerConnection)throw new Error('当前浏览器不支持语音');
  const activation=++this._activation;
  if(!this.stream){let capture;this.pending=true;try{capture=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true},video:false});}finally{this.pending=false;}
   if(this.closed||activation!==this._activation){for(const track of capture.getTracks())if(track.readyState!=='ended')track.stop();return false;}
   this.stream=capture;for(const track of capture.getAudioTracks()){const ended=()=>this._inputEnded(capture);this._trackEnds.push([track,ended]);track.addEventListener('ended',ended);}
  }
  const stream=this.stream,current=()=>!this.closed&&this.enabled&&this.stream===stream&&this._activation===activation;
  if(!stream.getAudioTracks().some(track=>track.readyState==='live')){this._inputEnded(stream);throw new Error('麦克风已断开，请重新连接后再试。');}
  for(const track of stream.getAudioTracks())track.enabled=true;this.enabled=true;
  try{for(const member of this.round.room.members){if(member.id===this.round.room.selfId||!member.connected)continue;const peer=this.peer(member.id);await this.attach(peer);if(!current())return false;await this.offer(peer);if(!current())return false;this.signal(member.id,'mute',{muted:false});}}
  catch(error){if(!current())return false;this._inputEnded(stream);throw error;}
  if(!current())return false;for(const peer of this.peers.values())peer.audio?.play().catch(()=>{});this.onChange({enabled:true});return true;
 }
 signal(to,kind,payload){return this.round._post('/api/voice',{to,kind,payload}).catch(error=>{if(!this.closed&&error!==this.round._terminalError)this.round._onError(error.message);});}
 peer(id){
  if(this.peers.has(id))return this.peers.get(id);
  const pc=new RTCPeerConnection({iceServers:[{urls:'stun:stun.l.google.com:19302'}]}),peer={id,pc,makingOffer:false,ignoreOffer:false,polite:this.round.room.selfId.localeCompare(id)>0,pendingIce:[],audio:null};this.peers.set(id,peer);
  pc.onicecandidate=e=>{if(this._current(peer)&&e.candidate)this.signal(id,'ice',e.candidate.toJSON());};
  pc.ontrack=e=>{if(!this._current(peer))return;if(!peer.audio){peer.audio=document.createElement('audio');peer.audio.autoplay=true;peer.audio.setAttribute('playsinline','');peer.audio.hidden=true;document.body.append(peer.audio);}peer.audio.srcObject=e.streams[0]||new MediaStream([e.track]);peer.audio.play().catch(()=>{});};
  pc.onconnectionstatechange=()=>{if(this._current(peer))this.onChange({enabled:this.enabled,peer:id,state:pc.connectionState});};
  return peer;
 }
 async attach(peer){const stream=this.stream;if(!stream||!this._current(peer))return;for(const track of stream.getAudioTracks()){if(!this._current(peer)||this.stream!==stream)return;if(track.readyState!=='live')continue;const sender=peer.pc.getSenders().find(s=>s.track?.kind==='audio');if(sender)await sender.replaceTrack(track);else peer.pc.addTrack(track,stream);}}
 async offer(peer){if(!this._current(peer))return;try{peer.makingOffer=true;const description=await peer.pc.createOffer();if(!this._current(peer))return;await peer.pc.setLocalDescription(description);if(this._current(peer))await this.signal(peer.id,'offer',peer.pc.localDescription);}catch(error){if(this._current(peer))throw error;}finally{peer.makingOffer=false;}}
 async receive({from,kind,payload}){
  if(this.closed||!this.round.room.members.some(m=>m.id===from))return;
  if(kind==='mute'){this.onChange({enabled:this.enabled,peer:from,muted:payload?.muted});return;}
  if(!globalThis.RTCPeerConnection)return;
  const peer=this.peer(from),pc=peer.pc;
  if(kind==='ice'){if(!pc.remoteDescription){peer.pendingIce.push(payload);return;}try{await pc.addIceCandidate(payload);}catch(error){if(this._current(peer)&&!peer.ignoreOffer)throw error;}return;}
  if(kind==='offer'||kind==='answer'){
   try{
   const collision=kind==='offer'&&(peer.makingOffer||pc.signalingState!=='stable');peer.ignoreOffer=!peer.polite&&collision;if(peer.ignoreOffer)return;
   if(collision&&peer.polite)await pc.setLocalDescription({type:'rollback'});
   if(!this._current(peer))return;await pc.setRemoteDescription(payload);if(!this._current(peer))return;for(const ice of peer.pendingIce.splice(0)){await pc.addIceCandidate(ice);if(!this._current(peer))return;}
   if(kind==='offer'){await this.attach(peer);if(!this._current(peer))return;const answer=await pc.createAnswer();if(!this._current(peer))return;await pc.setLocalDescription(answer);if(this._current(peer))await this.signal(from,'answer',pc.localDescription);}
   }catch(error){if(this._current(peer))throw error;}
  }
 }
 sync(room){if(this.closed)return;for(const[id,peer]of this.peers)if(!room.members.some(m=>m.id===id&&m.connected))this._dropPeer(peer);if(this.enabled)for(const m of room.members)if(m.id!==room.selfId&&m.connected&&!this.peers.has(m.id)){const peer=this.peer(m.id);this.attach(peer).then(()=>this.offer(peer)).catch(error=>{if(this._current(peer))this.round._onError(error.message);});}}
 close(){if(this.closed)return;this.closed=true;this._clearStream();for(const peer of [...this.peers.values()])this._dropPeer(peer);}
}
