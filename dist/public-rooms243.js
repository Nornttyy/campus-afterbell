// The signaling service has no room-list API. Public hosts voluntarily register
// a short-lived directory entry. The actual room and its simulation keep their own ID.
import {keepRoomRegistered} from './room-signaling.js?v=campus-266&rev=266';
const slots=12;
const address=i=>'campus-afterbell-public243-'+i;
const options={debug:0};
export function advertiseRoom(Peer,getRoom){
 let registration=null,stopRegistration=null,closed=false;
 const first=Number(getRoom().code)%slots;
 function claim(attempt){
  if(closed||attempt>=slots)return;
  const peer=new Peer(address((first+attempt)%slots),options);registration=peer;
  peer.on('open',()=>{if(!closed)stopRegistration=keepRoomRegistered(peer);});
  peer.on('error',error=>{if(closed)return;if(error.type==='unavailable-id'){peer.destroy();claim(attempt+1);}});
  peer.on('connection',link=>link.on('open',()=>{
   const room=getRoom();
   if(!closed&&room?.settings?.visibility==='public'&&room.stage==='gathering'&&room.members.length<room.maxPlayers){
    link.send({code:room.code,title:room.settings.title||'同学的房间'});
   }else link.send(null);
  }));
 }
 claim(0);
 return ()=>{closed=true;stopRegistration?.();registration?.destroy();};
}
export async function browsePublicRooms(signal){
 await import('./vendor/peerjs-1.5.5.min.js');
 if(signal.aborted)return [];
 return new Promise((resolve,reject)=>{
  const peer=new globalThis.Peer(undefined,options),records=new Map();
  let timer,finished=false,opened=false;
  function finish(){
   if(finished)return;finished=true;clearTimeout(timer);
   signal.removeEventListener('abort',finish);peer.destroy();
   if(opened||signal.aborted)resolve([...records.values()]);else reject(new Error('无法连接房间服务'));
  }
  signal.addEventListener('abort',finish,{once:true});
  timer=setTimeout(finish,9000);
  peer.on('error',e=>{if(e.type!=='peer-unavailable'&&!opened)finish();});
  peer.on('open',()=>{
   opened=true;clearTimeout(timer);timer=setTimeout(finish,4500);
   for(let i=0;i<slots;i++){
    const link=peer.connect(address(i),{reliable:true});
    link.on('data',room=>{
     if(room&&/^\d{6}$/.test(room.code)&&typeof room.title==='string')records.set(room.code,{code:room.code,title:room.title.slice(0,36)});
     link.close();
    });
   }
  });
 });
}
