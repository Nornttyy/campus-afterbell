import {PeerRoomHost} from './peer-room-host79.js?v=campus-282&rev=282';
let host,timer;
const advance=()=>host.advance(performance.now());
self.onmessage=({data:m})=>{
 if(m.type==='init'){
  host=new PeerRoomHost(m.options,(client,packet)=>postMessage({client,packet}));
  advance();timer=setInterval(advance,1000/30);return;
 }
 if(host&&m.type!=='close')advance();
 if(m.type==='disconnect'){host?.detach(m.client);return;}
 if(m.type==='stream'){host?.setStreamPaused(m.client,m.paused);return;}
 if(m.type==='close'){clearInterval(timer);host?.close();self.close();return;}
 if(m.type!=='request'||!host)return;
 try{postMessage({client:m.client,packet:{type:'reply',id:m.id,result:host.request(m.client,m.path,m.data)}});}
 catch(error){postMessage({client:m.client,packet:{type:'reply',id:m.id,error:{message:error.message,status:error.status||400}}});}
};
