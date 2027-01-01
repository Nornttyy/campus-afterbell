import {HALL} from './campus-ends.js?v=campus-101&rev=449';

// Gate coordinates are in the hall's frame. Both feet of the centre pair
// remain distinct. No collider spans the two clear openings at head level.
const mid=(HALL.minX+HALL.maxX)/2;
export const EXAM_PORTALS=Object.freeze([
 {left:HALL.minX+.16,right:mid-.15},
 {left:mid+.15,right:HALL.maxX-.16}
].map((span,i)=>Object.freeze({...span,id:i,z:9.065,bottom:2.72,top:3.27,depth:.46,shoe:.26})));
export const EXAM_NOTICE=Object.freeze({x:HALL.maxX-.408,z:-5.64,width:3.16,height:1.42,y:1.982});
const solid=(id,x,z,w,d,lo,hi)=>Object.freeze({id:'exam-hall-'+id,
 minX:x-w/2,maxX:x+w/2,minZ:z-d/2,maxZ:z+d/2,minY:lo,maxY:hi});
const {x,z,width,height,y}=EXAM_NOTICE;
export const EXAM_HALL_SOLIDS=Object.freeze([
 ...EXAM_PORTALS.flatMap(({left,right,id,z:centre,bottom,top,depth,shoe})=>[
  Object.freeze({...solid('header-'+id,(left+right)/2,centre,right-left+.19,depth,bottom,top),walkable:true}),
  ...[left,right].flatMap((at,j)=>[
   solid('foot-'+id+'-'+j,at,centre,shoe,depth+.16,0,.117),
   solid('jamb-'+id+'-'+j,at,centre,.19,depth,.117,top)
  ])
 ]),
 solid('board',x,z,.084,width,y-height/2,y+height/2),
 solid('tray',x-.055,z,.16,width-.15,y-height/2-.032,y-height/2+.012),
 solid('bar',x,z,.036,width,.34,.39),
 ...[-1,1].flatMap((s,i)=>{
  const at=z+s*(width/2+.036);
  return [solid('stem-'+i,x,at,.067,.057,.104,y+.124),
   solid('caster-'+i,x,at,.676,.078,0,.16)];
 })
]);
