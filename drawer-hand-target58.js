import {coachStorageFor,coachItemOffset,coachPanelPose} from './bus-layout86.js?v=campus-299&rev=464';
import {mapKind,OFFICE_DESKS,deskReach} from './classroom-layout.js?v=campus-334&rev=465';
export const DESK_DRAWER_TRAVEL=.40;
export const LAB_DRAWER_TRAVEL=.36;
// Maintain the same open-tray reach when the chair slides under the desk.
// Move the closed rail inwards. The hand still pulls the full 40 cm.
export function deskDrawerInset(seat){
 return .78-deskReach(seat);
}
export const DRAWER_LOOK_PITCH=1.18;

// Both directions retrace the same rail. The hand arrives before the tray
// travels and lets go after it stops, including when a slide is reversed.
export function advanceDeskDrawer(drawer,open,dt){
 const old=drawer.slide??0;
 const slide=Math.max(0,Math.min(1,old+(open?1:-1)*dt/.50));
 if(old===slide&&drawer.slide!==undefined)return;
 drawer.slide=slide;
 const rail=Math.max(0,Math.min(1,(slide-.19)/.62));
 drawer.open=rail*rail*(3-2*rail);
}

// All lengths are metres. Heights are relative to the actor's floor; the view
// anchor already follows the floor, including the raised lecture-room rows.
export function drawerHandTarget({player,drawer,seats,map,amount=0,geometry=null}){
 if(!player?.seated||player.caught||!drawer)return null;
 const office=Boolean(player.officeChair),computer=!office&&mapKind(map)==='computer';
 const desk=office?OFFICE_DESKS.find(d=>d.id===player.officeDeskId)||OFFICE_DESKS[0]:seats?.find(s=>s.id===player.seatId);
 if(!desk)return null;
 const a=Math.max(0,Math.min(1,amount)),yaw=desk.yaw||0;
 const coach=map==='bus'&&!office?coachStorageFor(desk):null;
 if(map==='bus'&&!office&&!coach)return null;
 const scale=desk?.drawerScale??1;
 const localZ=coach?coachItemOffset(a)-coach.inset:office?-.08-.52*a:-.08*scale+(computer?-LAB_DRAWER_TRAVEL*a:deskDrawerInset(desk)-DESK_DRAWER_TRAVEL*a);
 const trayX=office?(geometry?.x||0):0;
 // The wrist rig is measured in metres, even on an expanded floor.
 const k=desk.unit??1;
 const dx=((office?desk.x:desk.deskX)-player.x)/k+Math.cos(yaw)*trayX+Math.sin(yaw)*localZ;
 const dz=((office?desk.z:desk.deskZ)-player.z)/k-Math.sin(yaw)*trayX+Math.cos(yaw)*localZ;
 const bodyYaw=(player.seatYaw||0)+Math.PI,c=Math.cos(bodyYaw),s=Math.sin(bodyYaw);
 const target={amount:a,centerX:c*dx-s*dz,centerZ:s*dx+c*dz,
  floor:coach?coach.shelf+.016:office?(geometry?.floor??.57):computer?.620:.659,
  lip:coach?coach.top-.016:office?(geometry?.lip??.82):computer?.770:.811,
  width:coach?coach.width-.06:office?(geometry?.width??1.38):computer?.51:.93*scale,depth:coach?coach.depth:office?(geometry?.depth??.70):.60*scale};
 if(coach&&desk.surface==='bus-seat'){
  const {gripY,gripZ}=coachPanelPose(a);
  // Let go at knee height. The captive panel finishes its descent on rails.
  target.handle={slide:Math.min(1,a/.65),y:gripY,z:target.centerZ+localZ-gripZ};
 }
 return target;
}
