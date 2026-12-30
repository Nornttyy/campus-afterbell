import {surveillanceMounts,mountFloor,restAngles,cameraOptics,CAMERA_TRAP,rayFraction} from 'web/surveillance54.js';
import {projectileVolumes} from 'web/smoke-physics.js';
import {createLayoutContext} from 'web/classroom-layout.js';
// The same 13x13 ray samples used by the web renderer clip the beam at walls,
// bunks and lockers. Only transmit dirty depth grids across the native bridge.
/*BEAM_SOLVER*/

export function cameraState(game,s){
 const sys=s.surveillance;
 if(!sys?.enabled||s.stage!=='class'||s.status!=='playing'){
  game.traps=null;
  return [];
 }
 if(game.traps?.map!==s.map||game.traps.seed!==s.seed){
  game.traps={map:s.map,seed:s.seed,units:surveillanceMounts(s.map).map((m,i)=>{
   const base=mountFloor(m,s.map);
   const grid={value:{image:{data:new Uint8Array(13*13)},needsUpdate:false}};
   const pose={set(){}};
   const adapter={material:{uniforms:{alert:{},lightReach:grid}},position:pose,rotation:pose,userData:{}};
   return {m,grid,adapter,rest:restAngles(m),base,
    state:{key:m.id,id:i,x:m.x,y:base+m.y,z:m.z,wall:m.wallYaw,
     sx:m.panel.x,sy:base+m.panel.y,sz:m.panel.z,angle:m.panelYaw??m.wallYaw,riser:m.busDeck===1}};
  })};
 }
 const round=game.round;
 let solids;
 if(sys.devices.length){
  const layout=round.layout||(round._predictionLayout??=createLayoutContext(s.seats,s));
  solids=projectileVolumes(s.map,layout);
 }
 return game.traps.units.map(({m,state,rest,grid,adapter,base})=>{
   const live=sys.devices.find(a=>a.id===m.id);
   const {yaw,pitch}=live||rest;
   const eye=cameraOptics(m,s.map,yaw,pitch);
   if(live){
    update(adapter,eye,yaw,pitch,solids,m.busDeck==null?0:base,s.elapsed,live.alarm);
   }else adapter.userData={};
   const reach=grid.value.needsUpdate?Array.from(grid.value.image.data):undefined;
   grid.value.needsUpdate=false;
   return {...state,yaw,pitch,ox:eye.x,oy:eye.y,oz:eye.z,reach,live:!!live,alarm:!!live?.alarm,viewing:!!live&&sys.viewing===m.id};
 });
}

