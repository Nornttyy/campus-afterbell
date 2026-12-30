// Runs locally in a non-navigating WebKit context. Only the transport and
// room worker live here. Player controls, prediction and drawing stay in Unity.
(function connectApple(){
 const post=(type,data='')=>webkit.messageHandlers.campus.postMessage(type+(typeof data==='string'?data:JSON.stringify(data)));
 const peers=globalThis.CampusPeers;
 const sendError=e=>post('E',String(e?.message||e||'连接已中断').slice(0,320));
 const notice=m=>{
  if(m.status==='error')sendError(m.error);
  else if(m.status==='found')post('L',m);
  else if(m.note||m.voice)post('N',m);
 };
 peers.report=notice;
 let bound=null,baseline;
 function resync(){
  if(bound&&!bound._closed&&bound._connected)post('S',bound._state);
 }
 async function join(input){
  await peers.join(input,'');
  const r=peers.round;
  if(!r||bound===r)return;
  bound=r;
  post('J',{state:r._state,room:r.room,token:r.token});
  const link=r.transport;
  const deliver=link.listener;
  link.listener=packet=>{
   const before=r._state;
   deliver(packet);
   if(r._terminalError||r._closed||r._state===before)return;
   if(packet.type==='patch'&&before?.sequence===packet.payload?.baseSequence)post('P',packet.payload);
   else post('S',r._state);
  };
  const pause=link.interrupted;
  link.interrupted=()=>{pause?.();post('D');};
  // WKWebView is intentionally offscreen. The regular watchdog defers work
  // in hidden tabs, so maintain the same liveness checks while hidden here.
  clearInterval(baseline);
  baseline=setInterval(()=>{
   if(!document.hidden||link.ended||link.reconnecting)return;
   const age=performance.now()-link.stateAt;
   if(age>7500&&link.stalled)link.stalled();
   else if(age>12000&&!link.stalled)link.fail('房间运行中断，请重新创建。');
   else if(link.repairing||age>2200)link.repair();
  },500);
 }
 async function read(msg){
  const op=msg[0];
  if(op==='L')return peers.browse();
  if(op==='J')return join(msg.slice(1));
  if(op==='X'){
   clearInterval(baseline);
   const room=bound;bound=null;
   if(room){peers.round=null;await room.leave().catch(()=>{});}
   peers.leave();return;
  }
  if(!bound)return;
  if(op==='M'){
    try{await bound.toggleMicrophone();}
    catch(e){post('N',{note:e.message||'未能启用麦克风'});}
  }
  if(op==='S')resync();
  if(op==='C'){
   try{
     const result=await bound._post('/api/command',JSON.parse(msg.slice(1)));
     post('A',result||{});
   }catch(e){
     if(bound?._terminalError||e.terminal)sendError(e);
     else{post('A',{error:e.message});resync();}
   }
  }
 }
 globalThis.campusFromUnity=msg=>{read(msg).catch(sendError)};
 post('R');
})();
