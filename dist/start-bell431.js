import {START_BELL_POSITION} from './classroom-layout.js?v=campus-334&rev=463';

// Centres of the mounting plates in world space. The G stop has its own
// corridor: the ordinary classroom position would be in its window.
const STATION_BELL=Object.freeze({x:7.275,z:-2.63});
export function startBellPosition(map){
  return map==='bus'?STATION_BELL:START_BELL_POSITION;
}

// The walls face +X. To a player in the corridor, right is -Z.
// The station and ordinary classrooms keep the sign beside the button.
export const BELL_FACE=Object.freeze({
  y:1.52,plateWidth:.57,capX:.08,pressedX:.055,
  labelX:-.017,labelZ:-.865,labelWidth:1.08,labelHeight:.81
});

// At the low lecture-room window the arrow turns back up toward the
// button. The height clears the sill, including the outside trim.
const lectureLabel=Object.freeze({labelZ:-2.04,labelY:.554,labelWidth:1.74,labelHeight:.81});
export const bellLabelPlan=map=>map==='tiered'?lectureLabel:BELL_FACE;

// Up close the lettering can fill the view while the button is off screen.
// Match its horizontal span, then let the normal 3D picker check height and occlusion.
export function facesBellLabel(player,bell,map){
  const {labelZ,labelWidth}=bellLabelPlan(map);
  const dx=bell.x+BELL_FACE.labelX-player.x,forwardX=Math.sin(player.yaw);
  if(dx>=0||forwardX>=0)return false;
  const hitZ=player.z+Math.cos(player.yaw)*dx/forwardX;
  return Math.abs(hitZ-bell.z-labelZ)<=labelWidth/2;
}
