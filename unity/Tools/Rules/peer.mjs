import {connectPeerRoom} from 'web/peer-room79.js';
import {connectCampusRoom} from 'web/network-client.js';
import {browsePublicRooms} from 'web/public-rooms243.js';

// The browser transport stays on the browser side. Unity owns rendering,
// menus and inputs. The existing peer knows how to recover RTC connections.
const room=globalThis.CampusPeers={
 round:null,generation:0,controller:null,message:null,
 report(m){this.message={...this.message,...m}},
 read(){const m=this.message;this.message=null;return m?JSON.stringify(m):'';},
 leave(){
  this.generation++;
  this.controller?.abort();this.controller=null;
  const prev=this.round;this.round=null;this.message=null;
  prev?.leave().catch(()=>{});
 },
 async browse(){
  if(this.round)return;
  this.leave();const key=this.generation;
  const signal=(this.controller=new AbortController()).signal;
  try{
   const rooms=await browsePublicRooms(signal);
   if(this.generation===key)this.report({status:'found',rooms});
  }catch(e){if(this.generation===key)this.report({status:'found',rooms:[],note:e.message});}
 },
 async join(text,endpoint){
  this.leave();const key=this.generation;
  const signal=(this.controller=new AbortController()).signal;
  const active=()=>this.generation===key;
  try{
   const config=JSON.parse(text);
   const callbacks={
    signal,onVoice:x=>{if(active())this.report({voice:x.enabled?'麦克风已开':'麦克风已关',note:x.enabled?'已打开麦克风':'已关闭麦克风'});},
    onRetry:()=>{if(active())this.report({note:'正在重新连接房间'});},
    onError:text=>{if(active())this.report(this.round?._terminalError?{status:'error',error:text}:{note:text});}
   };
   const round=await (endpoint?connectCampusRoom({...config,...callbacks,endpoint}):connectPeerRoom({...config,...callbacks}));
   if(!active()){round.leave().catch(()=>{});return;}
   this.round=round;
   this.report({status:'ready'});
  }catch(e){if(active())this.report({status:'error',error:e.message||'无法打开房间'});}
 }
};
window.addEventListener('pagehide',()=>room.leave());
