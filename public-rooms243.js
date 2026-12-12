// The signaling service has no room-list API. Public hosts voluntarily register
// a short-lived directory entry. The actual room and its simulation keep their own ID.
import {keepRoomRegistered} from './room-signaling.js?v=campus-282&rev=282';
const slots=12;
const address=i=>'campus-afterbell-public243-'+i;
const options={debug:0};
export function advertiseRoom(Peer,getRoom){
 let registration=null,stopRegistration=null,closed=false,retry,delay=900;
 const first=Number(getRoom().code)%slots;
 function claim(attempt){
  if(closed)return;
  if(attempt>=slots){retry=setTimeout(()=>claim(0),30000);return;}
  const peer=new Peer(address((first+attempt)%slots),options);registration=peer;
  const release=()=>{
   clearTimeout(retry);stopRegistration?.();stopRegistration=null;
   registration=null;peer.destroy();
  };
  const retryLater=()=>{
   if(closed||registration!==peer)return;
   release();
   retry=setTimeout(()=>claim(attempt),delay);delay=Math.min(15000,delay*2);
  };
  retry=setTimeout(retryLater,10000);
  peer.on('open',()=>{
   if(closed||registration!==peer||stopRegistration)return;
   clearTimeout(retry);delay=900;stopRegistration=keepRoomRegistered(peer);
  });
  peer.on('error',error=>{
   if(closed||registration!==peer)return;
   if(error.type==='unavailable-id'){release();claim(attempt+1);}
   else if(!stopRegistration)retryLater();
  });
  peer.on('connection',link=>link.on('open',()=>{
   const room=getRoom();
   if(!closed&&room?.settings?.visibility==='public'&&room.stage==='gathering'&&room.members.length<room.maxPlayers){
    link.send({code:room.code,title:room.settings.title||'同学的房间'});
   }else link.send(null);
  }));
 }
 claim(0);
 return ()=>{closed=true;clearTimeout(retry);stopRegistration?.();registration?.destroy();};
}
export async function browsePublicRooms(signal){
 await import('./vendor/peerjs-1.5.5.min.js');
 if(signal.aborted)return [];
 return new Promise((resolve,reject)=>{
  // The room code path also generates its ID locally. Discovery should
  // work even when the separate HTTP endpoint for allocating IDs is down.
  const id='campus-list-'+crypto.getRandomValues(new Uint32Array(4)).join('-');
  const peer=new globalThis.Peer(id,options),records=new Map();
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
    if(!link)continue;
    link.on('data',room=>{
     if(room&&/^\d{6}$/.test(room.code)&&typeof room.title==='string')records.set(room.code,{code:room.code,title:room.title.slice(0,36)});
     link.close();
    });
   }
  });
 });
}
