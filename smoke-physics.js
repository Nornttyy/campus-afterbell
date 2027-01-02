import {BUS_DECK_SLABS,coachDoorVolumes,busDoorState} from './bus-layout86.js?v=campus-299&rev=454';
import {mapBounds,DESKS,enclosureVolumes,lecternForMap,officeSolidsForMap,floorTiles,floorHeight,actorEyePosition,mapKind} from './classroom-layout.js?v=campus-334&rev=460';
const R=.075,GRAVITY=9.8;
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const colliderCache=new Map();
const furnishedMaps=new Set(['hotpot','toilet','dorm','playground','pool']);
export function projectileVolumes(map='classroom',layout=null){
 const key=map,cache=layout?(layout.projectileColliderCache??=new Map()):colliderCache;
 if(map==='bus'){if(!cache.has(key))cache.set(key,enclosureVolumes(map,layout));return cache.get(key);}
 if(!cache.has(key)){
  // These maps supply the real pot, cabinet, bunk and outdoor fixture volumes
  // through enclosureVolumes. Flattening them into a desktop loses their shape.
  const tables=furnishedMaps.has(mapKind(map))?[]:(layout?.desks||DESKS).map(d=>{const h=floorHeight((d.minX+d.maxX)/2,(d.minZ+d.maxZ)/2,map,0,layout);return{...d,minY:h+.80,maxY:h+.895};});
  const bounds=enclosureVolumes(map,layout);
  const solids=mapKind(map)==='playground'?bounds.flatMap(b=>b.itemVolumes||b):bounds;
  cache.set(key,[...tables,...solids,...officeSolidsForMap(map),...(mapKind(map)==='playground'?[]:floorTiles(map,layout).map(t=>({...t,minY:0,maxY:t.height}))),...(['toilet','dorm','playground','pool'].includes(mapKind(map))?[]:[{...lecternForMap(map),minY:.16,maxY:1.15}])]);
 }
 return cache.get(key);
}

function safeRelease(origin,hand,map,layout){
  const tables=projectileVolumes(map,layout),bounds=mapBounds(map);
  let travel=1;
  // Sweep the canister out from the player rather than spawning beyond a wall.
  for(const box of tables){
    let lo=0,hi=1;
    for(const axis of ['x','y','z']){
      const d=hand[axis]-origin[axis],min=box['min'+axis.toUpperCase()]-R,max=box['max'+axis.toUpperCase()]+R;
      if(Math.abs(d)<1e-9){if(origin[axis]<min||origin[axis]>max){lo=2;break;}}
      else{const a=(min-origin[axis])/d,b=(max-origin[axis])/d;lo=Math.max(lo,Math.min(a,b));hi=Math.min(hi,Math.max(a,b));}
    }
    if(lo<=hi&&lo<=1&&hi>=0)travel=Math.min(travel,Math.max(0,lo-.002));
  }
  const p=Object.fromEntries(['x','y','z'].map(axis=>[axis,origin[axis]+(hand[axis]-origin[axis])*travel]));
  p.x=clamp(p.x,bounds.minX+R,bounds.maxX-R);p.z=clamp(p.z,bounds.minZ+R,bounds.maxZ-R);
  p.y=Math.max(p.y,floorHeight(p.x,p.z,map,0,layout)+R);return p;
}

export function createSmokeProjectile(actor,id,charge=0,map='classroom',layout=null){
  charge=clamp(Number.isFinite(charge)?charge:0,0,1);
  const yaw=actor.yaw||0,pitch=actor.pitch||0,elevation=clamp(.66-pitch,-.8,1.2),speed=5.2+2.8*charge;
  // Release from the left palm, in the same look basis as the first-person camera.
  // Horizontal aim adds an upward lob; looking down still permits a close throw.
  const eye=actorEyePosition(actor,map);
  const forward=.55*Math.cos(pitch)-.06*Math.sin(pitch);
  const release=safeRelease(eye,{x:eye.x+Math.sin(yaw)*forward+Math.cos(yaw)*.14,
    y:eye.y-.55*Math.sin(pitch)-.06*Math.cos(pitch),z:eye.z+Math.cos(yaw)*forward-Math.sin(yaw)*.14},map,layout);
  return{id,ownerId:actor.id,charge,map,...release,
    vx:Math.sin(yaw)*Math.cos(elevation)*speed,vy:Math.sin(elevation)*speed,
    vz:Math.cos(yaw)*Math.cos(elevation)*speed,age:0,firstImpact:null,bounces:0,
    spinX:0,spinZ:0,settled:false,restTime:0,emitting:false};
}

// Small swept steps keep a thrown canister from tunnelling through desk slabs.
export function stepSmokeProjectile(p,dt,layout=null,half=null){
  const map=p.map||'classroom',tables=projectileVolumes(map,layout),bounds=mapBounds(map);
  const rx=half?.x??R,ry=half?.y??R,rz=half?.z??R;
  let impacts=[];
  const count=Math.max(1,Math.ceil(dt/.008)),h=dt/count;
  for(let i=0;i<count;i++){
    p.age+=h;if(p.settled){p.restTime+=h;continue;}
    p.restTime=0;
    const before={x:p.x,y:p.y,z:p.z};
    // Exact constant-gravity integration between contacts. Frame size cannot
    // flatten the arc or change its apex; collisions start a new ballistic leg.
    p.x+=p.vx*h;p.y+=p.vy*h-.5*GRAVITY*h*h;p.z+=p.vz*h;p.vy-=GRAVITY*h;
    let normal=null;
    const floor=floorHeight(p.x,p.z,map,0,layout)+ry;
    if(p.y<floor){p.y=floor;normal=[0,1,0];}
    if(p.x<bounds.minX+rx){p.x=bounds.minX+rx;normal=[1,0,0];}
    else if(p.x>bounds.maxX-rx){p.x=bounds.maxX-rx;normal=[-1,0,0];}
    if(p.z<bounds.minZ+rz){p.z=bounds.minZ+rz;normal=[0,0,1];}
    else if(p.z>bounds.maxZ-rz){p.z=bounds.maxZ-rz;normal=[0,0,-1];}
    for(const d of tables){
      if(p.x<d.minX-rx||p.x>d.maxX+rx||p.z<d.minZ-rz||p.z>d.maxZ+rz||p.y<d.minY-ry||p.y>d.maxY+ry)continue;
      const faces=[['y',d.maxY+ry,1],['y',d.minY-ry,-1],['x',d.minX-rx,-1],['x',d.maxX+rx,1],['z',d.minZ-rz,-1],['z',d.maxZ+rz,1]];
      // A body sliding down a wall may already touch its expanded side.
      // Resolve only entering faces so a tangent wall cannot mask the floor.
      const outside=faces.filter(([axis,b,sign])=>sign*(before[axis]-b)>=-1e-7);
      const crossed=outside.filter(([axis,b,sign])=>sign*(p[axis]-before[axis])< -1e-9);
      if(outside.length&&!crossed.length)continue;
      const [axis,b,sign]=(crossed.length?crossed:faces).sort((a,b)=>Math.abs(p[a[0]]-a[1])-Math.abs(p[b[0]]-b[1]))[0];
      p[axis]=b;normal=[axis==='x'?sign:0,axis==='y'?sign:0,axis==='z'?sign:0];break;
    }
    if(normal){
      const vn=p.vx*normal[0]+p.vy*normal[1]+p.vz*normal[2],impact=Math.abs(vn);
      if(vn<0){
        if(p.slideAngle!=null&&!normal[1]){
          const x=Math.cos(p.slideAngle),z=Math.sin(p.slideAngle),into=x*normal[0]+z*normal[2];
          if(into<0)p.slideAngle=Math.atan2(z-2*into*normal[2],x-2*into*normal[0]);
        }
        const restitution=impact>.65?.32:0;
        p.vx-=normal[0]*vn*(1+restitution);p.vy-=normal[1]*vn*(1+restitution);p.vz-=normal[2]*vn*(1+restitution);
        if(normal[1]>.5){p.vx*=.55;p.vz*=.55;}
        if(impact>.35){p.bounces++;impacts.push({x:p.x,y:p.y,z:p.z,strength:impact});}
        if(p.firstImpact===null)p.firstImpact=p.age;
        if(normal[1]>.5&&Math.hypot(p.vx,p.vy,p.vz)<.22){p.vx=p.vy=p.vz=0;p.settled=true;}
      }
    }
    p.spinX+=h*(p.vz*3+(!p.settled?1:0));p.spinZ-=h*p.vx*3;
  }
  return impacts;
}

export const SMOKE_RADIUS=2.25;
// The depth buffer hides distant smoke behind an object, but it cannot
// stop the *near* half of a volume growing through that object. Trim the
// integration box to the faces around the canister. Keep the original
// noise centre so the cloud never shifts as a door opens.
const clipCache=new WeakMap();
export function smokeBounds(s,layout){
 if(!layout?.walls)return s.clip??null;
 const bus=layout.map==='bus',doorKey=bus?busDoorState(layout):0;
 const {x,z,y=0}=s,prior=clipCache.get(s);
 if(prior&&prior.walls===layout.walls&&prior.key===doorKey&&prior.x===x&&prior.z===z&&prior.y===y)return prior.clip;
 const extent=SMOKE_RADIUS*1.28;
 let left=x-extent,right=x+extent,back=z-extent,front=z+extent,top=y+4,clipped=false;
 // Use only walls at the cloud's height. A doorway has no such wall when
 // open. Low rails, desktops, window heads and overhead signs don't count.
 const walls=bus?[...layout.walls,...coachDoorVolumes(layout)]:layout.walls;
 for(const wall of walls){
  if((wall.minY??0)>y+.50||(wall.maxY??Infinity)<y+1.10)continue;
  const {minX,maxX,minZ,maxZ}=wall;
  if(z>=minZ&&z<=maxZ){
   if(x>=maxX&&left<maxX){left=maxX;clipped=true;}
   if(x<=minX&&right>minX){right=minX;clipped=true;}
  }
  if(x>=minX&&x<=maxX){
   if(z>=maxZ&&back<maxZ){back=maxZ;clipped=true;}
   if(z<=minZ&&front>minZ){front=minZ;clipped=true;}
  }
 }
 // Both sides of the same deck slab separate the two sightlines.
 // Do not cap an open flight of stairs.
 let bottom;
 if(bus)for(const slab of BUS_DECK_SLABS){
  if(x<slab.minX||x>slab.maxX||z<slab.minZ||z>slab.maxZ)continue;
  if(y<slab.minY)top=slab.minY;
  else if(y>=slab.maxY)bottom=slab.maxY;
  else continue;
  clipped=true;break;
 }
 const clip=clipped?[left,right,back,front,top]:null;
 if(bottom!==undefined)clip.push(bottom);
 clipCache.set(s,{walls:layout.walls,key:doorKey,x,y,z,clip});
 return clip;
}
// The two teacher views use the same segment clipped to the walls.
// A surveillance camera also tests the vertical distance to its beam.
export function smokeBlocks(s,a,b,layout,spatial=false){
 const x=b.x-a.x,z=b.z-a.z,y=spatial?b.y-a.y:0;
 const dx=s.x-a.x,dz=s.z-a.z,dy=spatial?(s.y??0)+.8-a.y:0;
 const dist2=x*x+y*y+z*z;
 let t=dist2?(dx*x+dy*y+dz*z)/dist2:0,lo=0,hi=1;
 const clip=smokeBounds(s,layout);
 if(clip){
  const trim=(v,d,min,max)=>{
   if(!d)return v>=min&&v<=max;
   const l=(min-v)/d,h=(max-v)/d;
   lo=Math.max(lo,Math.min(l,h));hi=Math.min(hi,Math.max(l,h));return lo<=hi;
  };
  if(!trim(a.x,x,clip[0],clip[1])||!trim(a.z,z,clip[2],clip[3]))return false;
  if(Number.isFinite(a.y)&&Number.isFinite(b.y)&&!trim(a.y,b.y-a.y,clip[5]??-Infinity,clip[4]))return false;
 }
 t=clamp(t,lo,hi);
 return (dx-t*x)**2+(dy-t*y)**2+(dz-t*z)**2<s.radius**2;
}
export function smokeEnvelope(age,remaining){
  const x=clamp(age/1.35,0,1),growth=x*x*(3-2*x),fade=clamp(remaining/1.65,0,1);
  return{radius:.22+(SMOKE_RADIUS-.22)*growth,density:Math.min(1,age/.45)*fade};
}
