// Campus end rooms use the same world coordinates for rendering and movement.
export const HALL=Object.freeze({minX:7.40,maxX:12.44,minZ:-12.20,maxZ:14.12});
// The field and teaching rooms use the same pair of hallway openings.
export const HALL_DOORS=Object.freeze([-8.00,7.00].map((center,i)=>Object.freeze({id:i===0?'rear':'front',center,minZ:center-.80,maxZ:center+.80})));
// The end-room prefabs face each other. Turn them together to retain their
// interior handedness, including the lift controls and the office furniture.
export const END_ORIGIN=Object.freeze({x:HALL.minX+HALL.maxX,z:HALL.minZ+8.80});
export function endPoint(x,z){return {x:END_ORIGIN.x-x,z:END_ORIGIN.z-z};}
export function endBounds(b){return {...b,minX:END_ORIGIN.x-b.maxX,maxX:END_ORIGIN.x-b.minX,minZ:END_ORIGIN.z-b.maxZ,maxZ:END_ORIGIN.z-b.minZ};}
const liftDoorZ=END_ORIGIN.z-HALL.maxZ;
// Both swinging leaves meet on the hallway axis. The rendered doors and
// their swept volumes are derived from these same two jambs.
// Equal returns either side of the entrance leave two usable poster piers.
// The reversed end-room transform fixes the centre line of the corridor.
const doorCenter=(HALL.minX+HALL.maxX)/2,leafWidth=1.28;
export const officeWindow=Object.freeze({span:.62,sill:1.02,top:3.41,edge:.095,depth:.27,offset:.10,
 curtainOffset:.195,curtainWidth:.76,fold:.104,curtainInset:.16});
export const officePlan=Object.freeze({minX:3.05,maxX:HALL.maxX,minZ:9.02,maxZ:16.94,height:3.92,corner:.32,doorX:doorCenter,doorMinX:doorCenter-leafWidth,doorMaxX:doorCenter+leafWidth});
// The cabin, the station and the walkable portal share this clear width.
const liftX=(HALL.minX+HALL.maxX)/2,halfOpening=1.54;
export const liftPlan=Object.freeze({minX:liftX-halfOpening,maxX:liftX+halfOpening,minZ:liftDoorZ-3,maxZ:liftDoorZ-.20,x:liftX,z:liftDoorZ-1.70});

// Desks, chairs, monitor collisions and drawer targets share the same local axes.
export function officeOffset(origin,side,forward){
 const s=Math.sin(origin.yaw),c=Math.cos(origin.yaw);
 return {x:origin.x+side*c+forward*s,z:origin.z-side*s+forward*c};
}
function desk(id,x,z,yaw){
 const station={id,x,z,width:1.844,depth:.892,yaw},pull=officeOffset(station,0,-.52);
 return Object.freeze({...station,drawerX:pull.x,drawerZ:pull.z});
}
// Seen through the double doors, the back of a monitor is on the left;
// the occupied side of a second desk faces the door beside the bookcases.
// The three desk drawers have separate lunch boxes; the rear window stays clear.
export const officeDeskPlans=Object.freeze([
 desk('office-lunch',10.50,13.52,Math.PI),desk('office-work-0',5.60,11.80,Math.PI/2),
 desk('office-work-1',5.94,15.02,0)
]);
export const officeChairPlans=Object.freeze(officeDeskPlans.map((d,i)=>Object.freeze({
 id:i===0?'office-chair':d.id+'-chair',deskId:d.id,...officeOffset(d,0,-.91),yaw:d.yaw
})));
export const officeBoardPlan=Object.freeze({x:8.92,z:16.24});

export const officeShelfCenters=Object.freeze([10.52,12.86,15.20]);
export const officeBinPlan=Object.freeze({x:officePlan.maxX-.72,z:officePlan.minZ+.43,width:.36,depth:.52,height:.59});
