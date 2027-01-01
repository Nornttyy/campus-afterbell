import * as T from './vendor/three.module.js';
import {leverFits} from './tongs-fit441.js?v=campus-441&rev=441';
import {shaftMount,SHAFT_RADIUS} from './held-tools439.js?v=campus-439&rev=452';
import {TONG_HANDLE,clawSight} from './supply-models439.js?v=campus-439&rev=452';

// Keep the 317 palms at their normal scale. The open and shut positions
// share one pivot, and each wrist is rigidly attached to its own red handle.
const size=SHAFT_RADIUS/TONG_HANDLE.radius;
const closeAngle=.134,closeRate=25;
const up=new T.Vector3(0,1,0),axis=new T.Vector3(0,0,1);
const smooth=T.MathUtils.smoothstep;
export function createTongsGrip(group,arms,prop,wrapShaft){
  const hands=arms.map(({group:arm,hand},i)=>{
    const side=i?'Right':'Left',sign=i?-1:1;
    const part=prop.children.find(c=>c.userData.sign===sign);
    const grip=shaftMount(side,new T.Vector3(-sign,0,.48));
    const turn=new T.Quaternion().setFromAxisAngle(axis,-sign*TONG_HANDLE.angle);
    const offset=new T.Vector3(-sign*TONG_HANDLE.x,TONG_HANDLE.y,0).multiplyScalar(size);
    offset.addScaledVector(up.clone().applyQuaternion(turn),-.036*size);
    offset.add(grip.wrist.applyQuaternion(turn));
    return {side,sign,arm,part,hand:hand.group,offset,angles:grip.angles,rotation:turn.multiply(grip.rotation)};
  });
  const base=new T.Matrix4(),pivot=new T.Matrix4(),lever=new T.Quaternion();
  const shift=new T.Vector3(),tilt=new T.Euler(),rotation=new T.Quaternion(),scale=new T.Vector3(1,1,1);
  let start=null,now=0,previous=0,closed=0,walk=0,step=0,look=0;
  function reset(){start=null;}
  function update(time,state){
    const clamp=state.clamping?1:0;
    if(start===null||time<previous){start=time;closed=clamp;}
    now=time;
    closed=T.MathUtils.damp(closed,clamp,closeRate,Math.max(0,time-previous));
    previous=time;
    look=state.viewPitch||0;walk=state.movement||0;step=state.walkPhase||0;
    prop.visible=true;
    for(const h of hands){
      h.arm.visible=h.hand.visible=true;
      wrapShaft(h.side,h.angles);
    }
    // The in-game camera is updated later in the frame. Detached previews
    // have no camera and can resolve their grip immediately.
    if(!group.userData.viewCamera)frame();
  }
  const chest=new T.Vector3(),hip=new T.Vector3();
  function frame(camera,target){
    if(start===null)return false;
    const fov=Math.tan((camera?.fov??70)*Math.PI/360);
    const aspect=T.MathUtils.clamp(camera?.aspect??16/9,1.65,1.78);
    const reach=1-smooth(now-start,0,.26);
    const down=smooth(look,.13,1.02);
    const idle=.53-.215*down;
    const depth=.204*size/(fov*aspect)*(1+.45*reach);
    let aim=idle+.145,x=0;
    // The pupil stays at the same distance in the world as the player
    // looks down. Keep the closed jaws below the neck in either view.
    if(camera&&target?.Neck&&target.Hips){
      camera.updateWorldMatrix(true,false);
      target.Neck.getWorldPosition(chest);
      target.Hips.getWorldPosition(hip);
      chest.lerp(hip,.34).project(camera);
      if(Math.abs(chest.z)<1){
        aim=T.MathUtils.clamp(.667-.5*chest.y,.355,.805);
        x=T.MathUtils.clamp(chest.x,-.19,.19)*depth*fov*camera.aspect;
      }
    }
    const height=T.MathUtils.lerp(idle,aim,closed)+.22*reach;
    const sway=.005*walk*Math.cos(step);
    const rise=.003*walk*Math.sin(2*step);
    shift.set(sway+closed*x,(1-2*height)*depth*fov+rise,-depth);
    tilt.set(.336-.065*closed-.91*reach,0,sway*2);
    pivot.compose(shift,rotation.setFromEuler(tilt),scale);
    if(camera){
      camera.updateWorldMatrix(true,false);
      group.updateWorldMatrix(true,false);
      base.copy(group.matrixWorld).invert().multiply(camera.matrixWorld);
    }else{
      group.updateMatrix();
      base.copy(group.matrix).invert();
    }
    base.multiply(pivot).decompose(prop.position,prop.quaternion,prop.scale);
    prop.scale.multiplyScalar(size);
    for(const h of hands){
      h.part.rotation.z=h.sign*closed*closeAngle;
      lever.copy(prop.quaternion).multiply(h.part.quaternion);
      h.hand.position.copy(h.offset).applyQuaternion(lever).add(prop.position);
      h.hand.quaternion.copy(lever).multiply(h.rotation);
    }
    return true;
  }
  return {update,frame,reset};
}

// Other players see the two levers in body space. Match the same hinge
// used by the close-up rig without inheriting a drink socket or its scale.
export function observerTongs(group,bones){
  const prop=clawSight();
  prop.name='student-tongs';
  prop.scale.setScalar(1.94);
  group.add(prop);
  const grips={},targets={};
  const links=prop.children.filter(c=>c.userData.sign).map(part=>{
    const sign=-part.userData.sign,side=sign>0?'Left':'Right';
    const point=targets[side]=new T.Vector3();
    const fit=leverFits[group.userData.character+side];
    const grip=grips[side]={fit,orientation:new T.Quaternion(),pole:new T.Vector3()};
    const mount=new T.Quaternion().fromArray(fit.rotation);
    const wrist=new T.Vector3().fromArray(fit.wrist);
    const line=new T.Vector3(0,1,0).applyAxisAngle(axis,sign*TONG_HANDLE.angle);
    const local=new T.Vector3(sign*TONG_HANDLE.x,TONG_HANDLE.y,0).addScaledVector(line,-.023);
    return {part,sign,point,local,line,grip,mount,wrist};
  });
  const pose={kind:'tongs',targets,grips};
  const dir=new T.Vector3(),base=new T.Vector3(),shoulder=new T.Vector3();
  const back=new T.Vector3(),across=new T.Vector3(),offset=new T.Vector3();
  const turn=new T.Quaternion(),frame=new T.Quaternion(),basis=new T.Matrix4();
  const backPoint=new T.Vector3();
  // Centre of a closed tip relative to the middle of the two red sleeves.
  const length=prop.scale.x*(.129+.065*Math.cos(closeAngle)+.054*Math.sin(closeAngle));
  let closed=0,angle=.96,height=.041,extension=.32;
  return {
    hide(){prop.visible=false;},
    apply(active,pitch,dt,reset,target){
      const goal=active?1:0;
      closed=reset||!prop.visible?goal:T.MathUtils.damp(closed,goal,closeRate,dt);
      prop.visible=true;
      group.updateWorldMatrix(true,false);
      bones.LeftArm.getWorldPosition(shoulder);
      bones.RightArm.getWorldPosition(base);
      group.worldToLocal(base.lerp(shoulder,.5));
      // Rest between the shoulders, tipping the working end forwards
      // when the jaws close. The movement of the underlying gait remains.
      if(active){
        // Use the actual support height and lift, including tiered floors.
        // Keep the last target while opening so releasing cannot snap the prop.
        if(target){
          target.localToWorld(backPoint.set(0,.87,-.155));
          group.worldToLocal(backPoint).sub(base);
        }else backPoint.set(0,.27-.58*Math.sin(pitch),.65);
        const rise=backPoint.y;
        // A shallow upper limit keeps the butt ends in front of the
        // jacket. Lower the wrists as the pupil is lowered to the floor.
        angle=T.MathUtils.clamp(.98+(.27-rise)*.36,.955,1.107);
        height=T.MathUtils.clamp(rise-length*Math.cos(angle),-.16,.047);
        extension=T.MathUtils.clamp(backPoint.z-length*Math.sin(angle),.307,.32);
      }
      prop.rotation.x=T.MathUtils.lerp(.325+.184*T.MathUtils.clamp(pitch,-.5,.8),angle,closed);
      prop.position.set(0,.129*prop.scale.y,0).applyQuaternion(prop.quaternion).add(base);
      prop.position.z+=T.MathUtils.lerp(.297,extension,closed);
      prop.position.y+=T.MathUtils.lerp(-.156,height,closed);
      group.getWorldQuaternion(turn);
      const scale=group.getWorldScale(offset).x;
      for(const {part,sign,point,local,line,grip,mount,wrist} of links){
        part.rotation.z=-sign*closed*closeAngle;
        part.updateWorldMatrix(true,false);
        point.copy(local).applyMatrix4(part.matrixWorld);
        dir.copy(line).transformDirection(part.matrixWorld);
        back.set(sign,0,0).applyQuaternion(turn);
        back.addScaledVector(dir,-back.dot(dir)).normalize();
        back.applyAxisAngle(dir,-sign*(.45+(.10-.22*smooth(angle,.99,1.10))*closed));
        frame.setFromRotationMatrix(basis.makeBasis(back,dir,across.crossVectors(back,dir)));
        point.addScaledVector(offset.copy(wrist).applyQuaternion(frame),scale);
        grip.orientation.copy(frame).multiply(mount);
        grip.pole.set(sign,-.55+closed,-.04).applyQuaternion(turn);
      }
      return pose;
    }
  };
}
