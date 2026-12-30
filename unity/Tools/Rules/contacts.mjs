import {makeSeatShade} from 'web/classroom-daylight88.js';
// The engine updates the contact textures only on a new seating plan. Zero
// spans are frequent enough to send as sparse intervals even for the feet.
function encode(u8){
 let output='',previous=-1;
 const words='0123456789abcdef',table=Array.from({length:256},(_,k)=>words[k>>4]+words[k&15]);
 for(let i=0;i<u8.length;i++){
  const v=u8[i];
  if(v!==0){
   if(previous!==i-1||previous===-1)output+='.'+i.toString(16)+'-';
   output+=table[v];previous=i;
  }
 }
 return output;
}
export function contacts(s){
 if(['bus','playground','dorm'].includes(s.map))return;
 const shade=makeSeatShade({add(){}});
 shade.setSeats(s.seats);
 const r={occ:encode(shade.texture.image.data)};
 if(shade.feet.value)r.feet=encode(shade.feet.value.image.data);
 return r;
}
