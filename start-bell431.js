import {START_BELL_POSITION} from './classroom-layout.js?v=campus-334&rev=448';

// Centres of the mounting plates in world space. The G stop has its own
// corridor: the ordinary classroom position would be in its window.
const STATION_BELL=Object.freeze({x:7.275,z:-2.63});
export function startBellPosition(map){
  return map==='bus'?STATION_BELL:START_BELL_POSITION;
}

// Both walls face +X. To a player in the corridor, right is -Z.
// Keep the plate and the entire sign between the jamb and the first pane.
export const BELL_FACE=Object.freeze({
  y:1.52,plateWidth:.57,capX:.08,pressedX:.055,
  labelX:-.017,labelZ:-.865,labelWidth:1.08,labelHeight:.81
});

// Up close the lettering can fill the view while the button is off screen.
// Match its horizontal span, then let the normal 3D picker check height and occlusion.
export function facesBellLabel(player,bell){
  const dx=bell.x+BELL_FACE.labelX-player.x,forwardX=Math.sin(player.yaw);
  if(dx>=0||forwardX>=0)return false;
  const hitZ=player.z+Math.cos(player.yaw)*dx/forwardX;
  return Math.abs(hitZ-bell.z-BELL_FACE.labelZ)<=BELL_FACE.labelWidth/2;
}
