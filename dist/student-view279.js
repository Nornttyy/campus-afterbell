import {Euler,Quaternion,Vector3} from './vendor/three.module.js';
import {isSnack,snackLift} from './snack-motion196.js?v=campus-117&rev=196';

// Centres and angles in the student's body frame (metres below/in front
// of the eyes). Looking away from the drawer must leave the hands there.
// Each item's axes refer to the existing grip mount, before personal edits.
const poses={
 drink:   [-.081,-.435,-.090, -.53, .97, .22],
 chips:   [-.123,-.548,-.120,-1.12, .40, .22],
 snack:   [-.121,-.549,-.119,-1.08, .24, .13],
 noodles: [-.122,-.545,-.116,-1.10, .27, .16],
 gum:     [-.118,-.533,-.098,-1.16, .21, .33],
 burger:  [-.142,-.586,-.111, -.49,1.76, .29],
 banana:  [-.125,-.558,-.119,  .97,-1.28, .36],
 lunch:   [-.130,-.622,-.124,  .34, .95, .20],
 phone:   [-.087,-.515,-.122,-1.08, .11, .08]
};

const writingGrip=new Quaternion().setFromEuler(new Euler(.845,.374,.269));
const writingOffset=new Vector3(.0217,-.0176,.0083);

export function createStudentViewPose(){
 const target=new Vector3(),turn=new Quaternion(),inverse=new Quaternion(),socket=new Quaternion(),angles=new Euler();
 return {
  left:false,right:false,
  // The continuous wrist mesh has a different thumb/index span from the
  // older detached hand. Seat it lower on the barrel in pen-local space.
  // Do this before the player's saved grip edits, without moving the nib.
  fitWritingHand(palm,pen){
   inverse.copy(pen.quaternion).invert();
   turn.copy(pen.quaternion).multiply(writingGrip).multiply(inverse);
   palm.position.sub(pen.position).applyQuaternion(turn).add(pen.position)
    .add(target.copy(writingOffset).applyQuaternion(pen.quaternion));
   palm.quaternion.premultiply(turn);
  },
  reset(){this.left=this.right=false;},
  apply({group,arms,prop,kind,drawer,eyeHeight,seated,using,progress}){
   const pose=poses[kind];
   const slide=drawer?.handle?.slide??drawer?.amount??0;
   if(!pose&&(kind||!slide))return;
   inverse.copy(group.quaternion).invert();
   // The two hand parents are identity groups under the prop parent.
   if(pose){
    const [x,y,z,rx,ry,rz]=pose;
    const stroke=using&&isSnack(kind)?snackLift(progress):0;
    const hand=arms[0].hand.group;
    // Lift the bite below the reticle. Move it forward a little as well,
    // so the motion reads even when looking almost straight down.
    if(kind==='burger'&&using)target.set(-.034,-.370+stroke,-.037-.52*stroke);
    else target.set(x,y+stroke,z-.55*stroke);
    target.sub(group.position).applyQuaternion(inverse);
    if(kind==='burger'&&using)angles.set(-.92-1.3*stroke,1.45,-.31,'ZXY');
    else angles.set(rx-1.3*stroke,ry,rz,'ZXY');
    turn.setFromEuler(angles).premultiply(inverse);
    // Rigid rotation about the prop socket. This keeps every finger in the
    // same item-local space, including while the player looks around.
    turn.multiply(socket.copy(prop.quaternion).invert());
    hand.position.sub(prop.position).applyQuaternion(turn).add(target);
    hand.quaternion.premultiply(turn);
    prop.position.copy(target);prop.quaternion.premultiply(turn);
    if(kind==='phone'&&seated)arms[1].group.visible=true;
    this.left=true;
   }
   if(!seated||!drawer||slide<=0)return;
   // Use the existing moving handle contact while the drawer is travelling.
   // Once open, keep the spare hand poised over the rim even during use.
   const {centerX=0,centerZ=-.30,width=.93,depth=.60,lip=.811}=drawer;
   for(let i=0;i<2;i++){
    if(i===0&&pose)continue;
    if(i===0&&drawer.handle&&slide<.81){this.left=true;continue;}
    const hand=arms[i].hand,side=i?1:-1;
    hand.setCurl(.22);
    hand.relaxUpright?.(.84);
    hand.aimThumb?.(target.set(-side*.105,.052,.014),.61);
    const lateral=drawer.examCards?width*.5-.046:Math.min(.267,width*.32);
    target.set(centerX+side*lateral,lip-eyeHeight+(i ? .051 : -.011),Math.max(-.235,centerZ+depth*(i ? .25 : .425)));
    hand.group.position.copy(target.sub(group.position).applyQuaternion(inverse));
    hand.group.quaternion.setFromEuler(angles.set(i ? -1.55 : -1.43,side*.09,side*.20,'ZXY')).premultiply(inverse);
    arms[i].group.visible=true;
    if(i)this.right=true;else this.left=true;
   }
  }
 };
}
