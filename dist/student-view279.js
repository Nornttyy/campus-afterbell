import {Euler,MathUtils,Matrix4,Quaternion,Vector3} from './vendor/three.module.js';
import {createMealView} from './meal-view316.js?v=campus-316&rev=343';
import {isSnack,snackLift} from './snack-motion196.js?v=campus-300&rev=300';

// Centres and angles in the student's body frame (metres below/in front
// of the eyes). Looking away from the drawer must leave the hands there.
// Each item's axes refer to the existing grip mount, before personal edits.
const openFoods=new Set(['chips','snack','noodles','banana']);
const poses={
 drink:   [-.081,-.435,-.090, -.58, .97,-.035],
 chips:   [-.123,-.548,-.120,-1.12, .40, .22],
 snack:   [-.121,-.549,-.119,-1.08, .24, .13],
 noodles: [-.122,-.545,-.116,-1.10, .27, .16],
 gum:     [-.118,-.533,-.098,-1.16, .21, .33],
 burger:  [-.142,-.586,-.111, -.49,1.76, .29],
 banana:  [-.125,-.558,-.119, -.66,-1.28, .18],
 lunch:   [-.130,-.622,-.124,  .34, .95, .20],
 phone:   [-.087,-.515,-.122,-1.08, .11, .08]
};

const writingGrip=new Quaternion().setFromEuler(new Euler(.845,.374,.269));
const writingOffset=new Vector3(.0217,-.0176,.0083);

export function createStudentViewPose(){
 const target=new Vector3(),socketPoint=new Vector3(),turn=new Quaternion(),inverse=new Quaternion(),socket=new Quaternion(),angles=new Euler();
 const carryPalm=new Quaternion(),presentation=new Quaternion(),tilt=new Quaternion();
 const restingWrist=new Vector3(),pitchAxis=new Vector3(1,0,0);
 const canRest=new Quaternion(),canRaised=new Quaternion();
 const offset=new Vector3(),reference=new Vector3(),grasp=new Quaternion();
 const meal=createMealView();
 // Use the prop's own socket for animation. A bite moves the whole
 // grasp and must not rotate the fingers to fit the face of the package.
 const restRotations={};
 // At a desk the wrist turns across the drawer. Standing, the thumb
 // points up along the can. Bake both rotations in body space so looking
 // around changes the projection without spinning the prop inside the hand.
 const canisterPalms={};
 function canisterPalm(grip,angle,lean,roll){
  const basis=new Quaternion().setFromAxisAngle(pitchAxis,-1.23);
  const axis=new Vector3(Math.sin(angle),Math.cos(angle),lean).normalize();
  const across=axis.clone().cross(new Vector3(.405,.19,.892)).normalize();
  const front=across.clone().cross(axis);
  const orientation=new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(across,axis,front));
  return basis.multiply(orientation).multiply(new Quaternion().setFromAxisAngle(new Vector3(0,1,0),roll))
   .multiply(grip.rotation.clone().invert());
 }
 function wristFor(kind,seated){
  const pair=canisterPalms[kind];
  return pair?(seated?pair.desk:pair.free):carryPalm;
 }
 let seatedBefore=false,arrivedAt=-Infinity;
 return {
  // Derive the resting wrist from the actual spicy packet mount once per rig.
  // Use the packet as the default for items without their own wrist pose.
  fitCarry(grips,studentPalm=false){
   presentation.identity();
   const facing=pose=>turn.setFromEuler(angles.set(pose[3],pose[4],pose[5],'ZXY'));
   // Keep the original 317 wrist independent from the larger packet's socket.
   const referenceGrip=studentPalm?socket.setFromEuler(angles.set(3.055985,.026803,-2.044266,'XYZ')):grips.snack.rotation;
   carryPalm.copy(facing(poses.snack)).multiply(inverse.copy(referenceGrip).invert());
   inverse.copy(carryPalm).invert();
   // Apply a single three-quarter view to the whole grip. The thumb then
   // crosses the visible side instead of pointing straight into the lens.
   if(studentPalm){
    const basis=facing(poses.snack);
    presentation.copy(basis).multiply(tilt.setFromEuler(angles.set(0,.72,.19,'ZYX')))
     .multiply(socket.copy(basis).invert());
    carryPalm.premultiply(presentation);
    for(const [kind,grip] of Object.entries(grips)){
     restRotations[kind]=carryPalm.clone().multiply(grip.rotation);
    }
    for(const kind of ['smoke','flash']){
     const mount=grips[kind];
     canisterPalms[kind]={
      desk:canisterPalm(mount,kind==='flash'?1.045:1.08,-.205,kind==='flash'?-.08:0),
      free:canisterPalm(mount,.278,-.19,-.32)
     };
    }
    canRest.copy(restRotations.drink);
    const up=new Vector3(0,1,0).applyQuaternion(canRest);
    canRaised.setFromUnitVectors(up,new Vector3(.30,.91,-.28).normalize()).multiply(canRest);
   }else{
    for(const [kind,pose] of Object.entries(poses)){
     if(kind!=='snack')grips[kind].rotation.copy(inverse).multiply(facing(pose));
    }
    for(const kind of ['ink','smoke','flash'])grips[kind].rotation.setFromEuler(angles.set(0,0,-Math.PI/2));
   }
  },
  carryPalm,wristFor,seatOpen:0,
  clearSeat(){seatedBefore=false;arrivedAt=-Infinity;this.seatOpen=0;},
  updateSeat(time,seated,eligible){
   if(!this.ordinary||!seated||!eligible||time<arrivedAt)arrivedAt=-Infinity;
   else if(!seatedBefore)arrivedAt=time;
   seatedBefore=seated;
   this.seatOpen=1-MathUtils.smoothstep(time-arrivedAt,.12,.29);
  },
  left:false,right:false,ordinary:true,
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
  reset(){meal.reset();this.left=this.right=false;},
  apply({group,arms,prop,kind,drawer,eyeHeight,seated,using,progress,oneHandedBook=false,pickupAge=Infinity,viewMount}){
   const pose=poses[kind];
   const slide=drawer?.handle?.slide??drawer?.amount??0;
   const {centerX=0,centerZ=-.30,width=.93,depth=.60,lip=.811}=drawer??{};
   // Match the spare hand's depth at this desk. Both palms use the same
   // model scale and lens distance, even when a larger prop fills the palm.
   const inset=Math.min(.267,width*.32);
   const trayZ=Math.max(-.235,centerZ+depth*(this.ordinary&&!drawer?.examCards ? .343 : .25));
   // A raised hand projects farther sideways than a snack in the tray.
   // Park both wrists at the near corners, outside the occupied slots.
   // Leave narrow cabinets, handle travel and exam cards on their own rails.
   const wideTray=drawer&&!drawer.examCards&&width>=.88&&width<=1&&this.ordinary;
   const edge=wideTray?MathUtils.smoothstep(slide,.81,1):0;
   const span=MathUtils.smoothstep(drawer?.aspect??1.6,.95,1.64);
   const corner=inset+edge*MathUtils.lerp(-.072,.126,span);
   // A portrait viewport has less room by the side rails. Keep the
   // entire grip just in front of the tray instead of clipping the palm.
   const nearZ=trayZ+edge*MathUtils.lerp(.198,.105,span);
   restingWrist.set(centerX-corner+.018,lip-eyeHeight+.051,nearZ);
   if(!pose&&kind){
    // The avatar's throwing/serving mount must not take over the drawer wrist.
    if(seated&&prop&&kind!=='pen'&&!using){
     const hand=arms[0].hand.group;
     inverse.copy(group.quaternion).invert();
     turn.copy(inverse).multiply(wristFor(kind,seated)).multiply(socket.copy(hand.quaternion).invert());
     if(hand.userData.viewHand===317){
      // With the barrel lying across the palm, the lower rim hangs below
      // the fingertips. Clear the moving drawer front as one rigid grasp.
      if(canisterPalms[kind]){
       restingWrist.y+=.133;
       restingWrist.x+=edge*span*.104;
       restingWrist.z-=edge*span*.067;
      }
      target.copy(restingWrist).sub(group.position).applyQuaternion(inverse);
      target.add(offset.subVectors(prop.position,hand.position).applyQuaternion(turn));
     }else target.set(-.12,-.45,-.125).sub(group.position).applyQuaternion(inverse);
     hand.position.sub(prop.position).applyQuaternion(turn).add(target);
     hand.quaternion.premultiply(turn);
     prop.position.copy(target);prop.quaternion.premultiply(turn);
     this.left=true;
    }
    if(!viewMount||!this.left)return;
   }
   if(!pose&&!slide)return;
   inverse.copy(group.quaternion).invert();
   // The two hand parents are identity groups under the prop parent.
   if(pose){
    const [x,y,z,rx,ry,rz]=pose;
    let reach=0;
    const snack=isSnack(kind),fittedFood=viewMount&&snack;
    const stroke=using&&snack?snackLift(progress):0;
    const hand=arms[0].hand.group;
    const fittedCan=kind==='drink'&&!!viewMount;
    if(kind==='drink'&&(viewMount||this.ordinary)){
     if(viewMount&&using)meal.show(prop,kind);
     // Keep the can upright until use. Lift, take one sip, then lower it.
     const lift=seated&&!viewMount?1-MathUtils.smoothstep(pickupAge,0,.24):0;
     const sip=using?MathUtils.smoothstep(progress,0,.16)*(1-MathUtils.smoothstep(progress,.86,1)):0;
     reach=Math.max(lift,sip);
     target.set(-.063-.125*lift+.012*sip,-.314,-.049-.042*lift+(viewMount ? .007 : .026)*sip);
     if(fittedCan)turn.copy(canRest).slerp(canRaised,sip);
     else angles.set(rx+.69*sip,ry,rz+.28*sip,'ZXY');
    }else if(fittedFood){
     if(using&&this.ordinary&&openFoods.has(kind))meal.show(prop,kind);
     // Raise the complete grasp in the player's frame. The local axes of
     // a box, a packet and a curved fruit need not agree with one another.
     reach=using?MathUtils.smoothstep(progress,0,.095)*(1-MathUtils.smoothstep(progress,.92,1)):0;
     const box=kind==='lunch'||kind==='burger';
     const side=box?-.047:kind==='banana'?-.052:-.02;
     target.set(side,(box?-.39:-.377)+stroke,-.035-.43*stroke);
     turn.copy(restRotations[kind]);
     turn.premultiply(tilt.setFromAxisAngle(pitchAxis,(box ? .09 : .21)*reach-1.3*stroke));
    }else if(this.ordinary&&openFoods.has(kind)){
     if(using)meal.show(prop,kind);
     // Pivot the whole item towards the mouth. Keep the five small
     // movements in phase with eating, without re-posing the fingers.
     const raise=using?MathUtils.smoothstep(progress,0,.095)*(1-MathUtils.smoothstep(progress,.92,1)):0;
     reach=raise;
     const fruit=kind==='banana';
     target.set(x+raise*(fruit?.075:.116),-.377+stroke,z+.092*raise-.43*stroke);
     angles.set(MathUtils.lerp(rx,fruit?-.88:-1.02,raise)-1.3*stroke,
       MathUtils.lerp(ry,fruit?-.35:-.17,raise),MathUtils.lerp(rz,fruit?.085:-.27,raise),'ZXY');
    }else if(!this.ordinary&&kind==='burger'&&using){
     reach=1;
     target.set(-.034,-.370+stroke,-.037-.52*stroke);
     angles.set(-.92-1.3*stroke,1.45,-.31,'ZXY');
    }else{
     // Start and end each bite at the actual carry socket, including
     // the burger. Keep the five bobs tied to the simulation progress.
     reach=using?1:0;
     target.set(x,y+stroke,z-.55*stroke);
     angles.set(rx-1.3*stroke,ry,rz,'ZXY');
    }
    if(!fittedCan&&!fittedFood){
     if(viewMount)turn.copy(restRotations[kind]);
     else turn.setFromEuler(angles);
    }
    turn.premultiply(inverse).multiply(socket.copy(prop.quaternion).invert());
    const pick=this.ordinary&&drawer?.pickup&&pickupAge<.18&&(kind==='drink'||openFoods.has(kind))
     ?1-MathUtils.smoothstep(pickupAge,0,.18):0;
    if(pick){
     const p=drawer.pickup;
     target.lerp(socketPoint.set(p.x,p.y-eyeHeight,p.z),pick);
    }
    target.sub(group.position).applyQuaternion(inverse);
    if(viewMount){
     // The actor is the anchor. The prop mount must never pull
     // the wrist nearer the lens, even while lifting a can or taking a bite.
     grasp.copy(turn).multiply(hand.quaternion);
     reference.fromArray(viewMount).multiply(hand.scale).applyQuaternion(grasp);
     target.sub(reference);
     socketPoint.copy(restingWrist).sub(group.position).applyQuaternion(inverse);
     target.lerp(socketPoint,(1-reach)*(1-pick));
     target.add(offset.subVectors(prop.position,hand.position).applyQuaternion(turn));
    }
    hand.position.sub(prop.position).applyQuaternion(turn).add(target);
    hand.quaternion.premultiply(turn);
    prop.position.copy(target);prop.quaternion.premultiply(turn);
    if(kind==='phone'&&seated)arms[1].group.visible=true;
    this.left=true;
   }
   if(!seated||!drawer||slide<=0)return;
   // Use the existing moving handle contact while the drawer is travelling.
   // Once open, keep the spare hand poised over the rim even during use.
   for(let i=0;i<2;i++){
    if(i===0?this.left:oneHandedBook)continue;
    // The slide has a stationary interval at either end. Unhook the
    // fingers during the last one and retrace it exactly when closing.
    const release=i===0&&drawer.handle?(this.ordinary?MathUtils.smoothstep(slide,.81,1):Number(slide>=.81)):1;
    if(!release){this.left=true;continue;}
    const hand=arms[i].hand,side=i?1:-1;
    hand.setCurl(MathUtils.lerp(.62,.22,release));
    if(release<1){
     hand.setFingerCurl?.('Middle',MathUtils.lerp(.70,.22,release));
     hand.setFingerCurl?.('Pinky',MathUtils.lerp(.76,.22,release));
    }
    const shortWrist=hand.group.userData?.viewHand===317;
    hand.relaxUpright?.((shortWrist ? .68 : .84)*release);
    hand.aimThumb?.(target.set(-side*.105,.052,.014),.61*release);
    const lateral=drawer.examCards?width*.5-.046:
      this.ordinary&&i===0?Math.min(.327,width*.37):corner;
    // After unhooking, leave the short wrist just inside the drawer.
    // The moving handle and all held-item sockets stay in their own frame.
    const handZ=i?nearZ:Math.max(-.235,centerZ+depth*(shortWrist ? .270 : .425));
    target.set(centerX+side*lateral,lip-eyeHeight+(i ? .051 : -.011),handZ);
    target.sub(group.position).applyQuaternion(inverse);
    const pitch=shortWrist?(i?-1.68:-1.54):(i?-1.55:-1.43);
    turn.setFromEuler(angles.set(pitch,side*.09,side*.20,'ZXY')).premultiply(inverse);
    hand.group.position.lerp(target,release);
    hand.group.quaternion.slerp(turn,release);
    arms[i].group.visible=true;
    if(i)this.right=true;else this.left=true;
   }
  }
 };
}
