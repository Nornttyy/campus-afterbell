import {blocked,floorHeight,moveInRoom} from './classroom-layout.js?v=campus-334&rev=461';
import {onBus,onBusStair,boardingLanding} from './bus-layout86.js?v=campus-299&rev=461';

// Only the simulation records a spawn. A client requests a return without
// coordinates. Actors are rebuilt on a new floor or round and on role changes.
const spawns=new WeakMap();
const radius=.18;
const axes=[[1,0],[0,1],[-1,0],[0,-1]];
export function rememberSpawn(round,actor=round.player,previous=null){
  // Switching uniforms in the lobby rebuilds the avatar but not the trip.
  const home=spawns.get(previous);
  if(home?.map===round.map){spawns.set(actor,home);return;}
  // Direct lesson starts and automatic boarding can start in a bed or seat.
  // Record the normal standing exit now, independently of where they sit later.
  const origin=actor.seated?round._seatExit(actor)??actor:actor;
  const busDeck=actor.busDeck??0;
  const {x,z}=round.map==='bus'?boardingLanding(origin,busDeck):origin;
  spawns.set(actor,{x,z,busDeck,map:round.map});
}

export function recoverySpot(round){
  const p=round.player,layout=round.layout,origin=spawns.get(p);
  if(!origin||origin.map!==round.map)return null;
  const bus=round.map==='bus',deck=origin.busDeck;
  const available=(x,z)=>{
    if(!Number.isFinite(x)||!Number.isFinite(z)||blocked(x,z,radius,layout,deck)||
       !Number.isFinite(floorHeight(x,z,round.map,deck,layout)))return false;
    if(bus&&(layout.busDeparted&&!onBus(x,z)||onBusStair(x,z)))return false;
    const start={x,z,id:p.id,busDeck:deck};
    return axes.some(([dx,dz])=>{
      const q=moveInRoom(start,dx*.34,dz*.34,radius,layout);
      return (q.busDeck??0)===deck&&Math.hypot(q.x-x,q.z-z)>.33;
    });
  };
  const spot=(x,z)=>bus?{x,z,busDeck:deck}:{x,z};
  if(available(origin.x,origin.z))return spot(origin.x,origin.z);
  // A moving leaf or open drawer can temporarily cover the recorded spawn.
  // Search only around the spawn, never around the stuck player.
  for(let i=1;i<=12;i++){
    const steps=8*i;
    for(let j=0;j<steps;j++){
      const angle=j*2*Math.PI/steps;
      const x=origin.x+Math.sin(angle)*i*.09,z=origin.z+Math.cos(angle)*i*.09;
      if(available(x,z))return spot(x,z);
    }
  }
  return null;
}
