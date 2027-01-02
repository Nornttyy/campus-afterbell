import {blocked, clearWallSegment, floorHeight, moveInRoom, nearestStandingSpot} from './classroom-layout.js?v=campus-334&rev=460';
import {onBus, onBusStair, busPropDeck} from './bus-layout86.js?v=campus-299&rev=454';

// The host searches the current layout, including moving partitions. Do not
// accept a destination from the client, or use a spawn on another floor.
const radius=.18, limit=2.8;
const directions=Array.from({length:24},(_,i)=>[Math.sin(i*Math.PI/12),Math.cos(i*Math.PI/12)]);
const axes=[[1,0],[0,1],[-1,0],[0,-1]];
const within=(v,lo,hi)=>v>=lo-1e-7&&v<=hi+1e-7;

function exitPath(p,layout){
  if(layout.map==='bus')return q=>clearWallSegment(p,q,layout);
  // A door can finish closing around the centre of the player. Allow only
  // the nearer face of that leaf. Other walls must still block the segment.
  const trapped=layout.walls.filter(w=>within(p.x,w.minX,w.maxX)&&within(p.z,w.minZ,w.maxZ));
  if(!trapped.length)return q=>clearWallSegment(p,q,layout);
  const walls=layout.walls.filter(w=>!trapped.includes(w));
  // One door is a row of touching boxes. Measure the whole strip so an
  // internal seam cannot be mistaken for the nearest way out.
  const faces=[];
  for(const [axis,other,lo,hi,crossLo,crossHi] of [
    ['x','z','minX','maxX','minZ','maxZ'],['z','x','minZ','maxZ','minX','maxX']
  ]){
    const spans=layout.walls.filter(w=>within(p[other],w[crossLo],w[crossHi])).sort((a,b)=>a[lo]-b[lo]);
    let edge=-Infinity,begin;
    for(const w of spans){
      if(w[lo]>edge+1e-7){
        if(edge>=p[axis]-1e-7)break;
        begin=w[lo];
      }
      edge=Math.max(edge,w[hi]);
    }
    faces.push({distance:p[axis]-begin,beyond:q=>q[axis]<begin},
               {distance:edge-p[axis],beyond:q=>q[axis]>edge});
  }
  const nearest=Math.min(...faces.map(f=>f.distance));
  return q=>faces.some(f=>f.distance<=nearest+1e-7&&f.beyond(q))&&clearWallSegment(p,q,{walls});
}

export function recoverySpot(round,seatExit=null){
  const {player:p,layout:l}=round,deck=p.busDeck??0,bus=l.map==='bus';
  if(!Number.isFinite(p.x)||!Number.isFinite(p.z))return null;
  const clear=exitPath(p,l),onBoard=bus&&onBus(p.x,p.z);
  const clipped=blocked(p.x,p.z,radius,l,deck);
  const actors=round.students.filter(a=>a!==p&&a.visible!==false&&(a.busDeck??0)===deck);
  if(p.id!==-1&&(round.teacher.busDeck??0)===deck)actors.push(round.teacher);
  const chairs=l.desks.length&&l.map!=='cleanup'?l.seats.filter(s=>!s.standing):[];
  const fits=(x,z)=>!blocked(x,z,radius,l,deck)&&Number.isFinite(floorHeight(x,z,l.map,deck,l))&&
    (!bus||onBoard===onBus(x,z)&&(!onBusStair(x,z)||busPropDeck({x,z})===deck));
  // Being able to stand does not guarantee the player can leave the gap.
  function canStep(x,z){
    return axes.some(([dx,dz])=>{
      const to=moveInRoom({x,z,id:p.id,busDeck:deck},dx*.34,dz*.34,radius,l);
      return (to.busDeck??0)===deck&&Math.hypot(to.x-x,to.z-z)>.33;
    });
  }
  function safe(x,z){
    if(!fits(x,z)||!clear({x,z,busDeck:deck}))return false;
    if(actors.some(a=>(x-a.x)**2+(z-a.z)**2<.36**2)||chairs.some(s=>(x-s.x)**2+(z-s.z)**2<.46**2))return false;
    return canStep(x,z);
  }
  if(seatExit&&safe(seatExit.x,seatExit.z))return seatExit;
  if(clipped){
    const q=nearestStandingSpot(p,l,radius);
    if(q&&Math.hypot(p.x-q.x,p.z-q.z)<=limit&&safe(q.x,q.z))return q;
  }
  // A free centre can still be wedged between two colliders. Search in
  // increasing rings. Avoid crossing an unrelated obstacle on the way out.
  const mobile=!clipped&&!p.seated&&canStep(p.x,p.z);
  const start={x:p.x,z:p.z,id:p.id,busDeck:deck};
  const yaw=(p.yaw||0)+Math.PI,c=Math.cos(yaw),s=Math.sin(yaw);
  for(let r=mobile ? .46 : .16;r<=limit;r+=.13){
    for(const [a,b] of directions){
      const dx=(a*c+b*s)*r,dz=(b*c-a*s)*r,x=p.x+dx,z=p.z+dz;
      if(!safe(x,z))continue;
      if(mobile){
        const to=moveInRoom(start,dx,dz,radius,l);
        if(Math.hypot(to.x-x,to.z-z)>.001||(to.busDeck??0)!==deck)continue;
      }
      return {x,z};
    }
  }
  return null;
}
