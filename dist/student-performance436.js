import * as T from './vendor/three.module.js';
import {gestureFrame} from './gesture-rules436.js?v=campus-436&rev=461';
import {makePalm,palmBasis} from './gesture-hands436.js?v=campus-436&rev=461';

const V=(...a)=>new T.Vector3(...a),Q=()=>new T.Quaternion();
const point=b=>V().setFromMatrixPosition(b.matrixWorld);
const rotation=b=>Q().setFromRotationMatrix(new T.Matrix4().extractRotation(b.matrixWorld));

// The pupil anchor uses authored head units. Sample gaze, blink and pose
// on the same clock, including for peers joining midway through a gesture.
// The fourth component converges both pupils. The last tilts each
// upper lid from nose to temple. It stays local to its own eye, even
// when the head turns and the hands cross the line of sight.
function gestureLook({id,weight,beat}){
  const look=(x,y,lid,focus=0,tilt=0)=>[weight*x,weight*y,weight*lid,weight*focus,weight*tilt];
  switch(id){
    case 'cross':return look(0,-2.55,.575,3.05,.362);
    case 'defy':return look(0,5.76,.314,5.6,.051);
    case 'shrug':return look(0,-7,1);
    case 'down':return look(4.8*beat,1.03+3.52*beat*beat,.105+.049*beat*beat,4.4,.056);
    case 'point':return look(-2.5,1.7,.053,3.1);
    case 'like':return look(-3.5,1.4,.06,2.6);
    case 'sign':return look(0,-2.2,.067,4.2);
    // Follow the shoulder rock, never the much faster wrist strokes.
    case 'fan':return look(-2.2*beat,.9,.061,1.9);
    case 'rex':return look(3.2*beat,3.1*Math.abs(beat),.063,2.1);
    case 'sway':return look(2.2*beat,1.2,.046,1.6);
    default:return null;
  }
}

// Local coordinates face +Z, with the performer's left at +X. Positions
// start at the midpoint of the fitted shoulders and follow seat height.
function armTarget(f,s){
  const a=s*f.beat;
  switch(f.id){
    // The left forearm passes in front of the right. Overlap in the
    // silhouette while leaving room between the two physical palms.
    case 'cross':return s>0?
      ['flat',[.070,.163,.41],[-.97,.83,.52],[-.678,.22,-1],[1.11,-1,.39]]:
      ['flat',[-.060,.177,.209],[.99,.815,.55],[.183,.22,-1],[-1.11,-1,.39]];
    case 'defy':return ['middle',[s*.213,.234,.277],[-s*.41,1,.14],[s*.17,-.09,1],[s*.45,-1,.22]];
    case 'down':return ['lower',[s*(.169+.011*a),.258+.104*a,.378-.014*a],
      [-s*(.50+.09*a),.82,.51],[s*(-.10+.071*a),.18,-1],[s*.59,-1,.07]];
    case 'sign':return s>0?['pair',[.062,.074,.268],[-.194,1,.16],[0,.06,-1],[.67,-1,.15]]:
      ['pair',[-.082,.174,.353],[.095,-1,.56],[.14,-.30,-1],[-.83,1,.28]];
    case 'point':return s<0?['index',[-.187,.236,.349],[.13,.05,1],[-.16,.95,-.17],[-.74,-1,.2]]:null;
    case 'like':return s<0?['thumb',[-.127,.21,.295],[.56,.32,.75],[-.35,-.25,1],[-.43,-1,.04]]:null;
    case 'shrug':return ['palm',[s*.326,.052,.219],[s*.48,.45,.76],[s*.16,-1,.38],[s*.16,-1,-.12]];
    case 'fan':{
      // The forearm follows the same reversals as the view hand. A
      // half-open wrist carries less lateral momentum into a short stroke.
      const sweep=.28*f.fan+.72*f.roll;
      // When the torso leans out the near arm is still bent. Shorten
      // the reach there, without adding a sixth reversal to the wrist.
      const reach=.5+.5*Math.cos((f.age-.78)*Math.PI*2);
      const turn=.17*f.fan+.83*f.roll;
      return s>0?['cup',[.133-.040*f.beat-.012*f.guard,.207+.024*f.guard,.330],[-.94,.15,.37],[0,.04,1],[1,-1,0]]:
        ['flat',[-.178-.042*sweep+.013*reach,.157-.014*f.beat,.455-.021*sweep],
          [-.08-.78*turn,.52,.635],[-.28+.48*f.roll,.04,-1],[-1,-1,.18]];
    }
    case 'rex':{
      const high=Math.max(0,a),low=Math.max(0,-a);
      // The lifting fist swings outside the shoulder. A straight path
      // crosses the elbow pole and makes the forearm flip at half height.
      const swing=Math.sin(high*Math.PI);
      const reach=.307+.092*high-.202*low+.166*swing;
      return ['fist',[s*reach,-.243*Math.cos(high*Math.PI)+.138*high+.075*low,.057-.265*high+.203*low],
        [s*(.53+.65*swing-.06*high-1.22*low),-.72+1.67*high+.57*low+.3*swing,.82-1.38*high+.2*low],
        [s*(1-.56*swing),-.51+.52*low,-.61+.69*low],[s*.30,-1,-.6]];
    }
    case 'sway':{
      const high=Math.max(0,a),low=Math.max(0,-a);
      return ['loose',[s*(.275+.244*high-.265*low),-.311+.300*high+.121*low,.084+.084*high+.212*low],
        [s*(.31+.47*high-.66*low),-.92+.35*high,.26],[0,.39,1],[s,-.67,-.46]];
    }
    default:return null;
  }
}
// The player can look around freely. A remote head has less room to
// turn while both hands are held in front of the face. Ease back to the
// live view angles on release without writing to the camera or look state.
export function gestureHeadLook(f,pitch,yaw){
  const low=f.id==='sway'||f.id==='shrug'||f.id==='point';
  const close=f.id==='fan'||f.id==='down';
  const sideways=low?.42:f.id==='cross'?.23:close?.07:.13;
  return {
    pitch:T.MathUtils.lerp(pitch,T.MathUtils.clamp(pitch,-.14,low?.21:close?.018:.055),f.weight),
    yaw:T.MathUtils.lerp(yaw,T.MathUtils.clamp(yaw,-sideways,sideways),f.weight)
  };
}

export function createStudentPerformance(group,bones){
  const saved=new Map(),sides=[1,-1].map(s=>{
    const side=s>0?'Left':'Right';
    return {s,side,palm:makePalm(bones,side)};
  });
  const hips=bones.Hips,hipOrigin=V();
  const save=b=>{if(!saved.has(b))saved.set(b,b.quaternion.clone());};
  const parentSpace=(b,q)=>rotation(b.parent).invert().multiply(q);
  function aim(b,next,target){
    save(b);
    const origin=point(b),from=point(next).sub(origin).normalize();
    const delta=Q().setFromUnitVectors(from,target.clone().sub(origin).normalize());
    b.quaternion.copy(parentSpace(b,delta.multiply(rotation(b))));
    b.updateWorldMatrix(false,true);
  }
  function solve(upper,lower,tip,target,pole,turn){
    const origin=point(upper),elbow=point(lower);
    const a=origin.distanceTo(elbow),b=elbow.distanceTo(point(tip));
    const axis=target.clone().sub(origin),d=T.MathUtils.clamp(axis.length(),Math.abs(a-b)+.0001,a+b-.0001);
    axis.normalize();pole.addScaledVector(axis,-axis.dot(pole)).normalize();
    const run=(a*a-b*b+d*d)/(2*d),height=Math.sqrt(Math.max(0,a*a-run*run));
    aim(upper,lower,origin.clone().addScaledVector(axis,run).addScaledVector(pole,height));
    aim(lower,tip,origin.addScaledVector(axis,d));
    save(tip);tip.quaternion.copy(parentSpace(tip,turn));tip.updateWorldMatrix(false,true);
  }
  function restore(){
    if(!saved.size)return;
    for(const [b,q] of saved)b.quaternion.copy(q);
    hips.position.copy(hipOrigin);saved.clear();
  }
  function apply(f,seated,moving=0){
    if(!f||f.weight<=0||!sides.every(item=>item.palm))return false;
    group.updateWorldMatrix(true,true);
    hipOrigin.copy(hips.position);
    const frame=rotation(group);
    const vector=(...v)=>V(...v).applyQuaternion(frame);
    const rotate=(b,x,y,z)=>{
      save(b);
      const delta=frame.clone().multiply(Q().setFromEuler(new T.Euler(x,y,z,'YXZ'))).multiply(frame.clone().invert());
      b.quaternion.copy(parentSpace(b,delta.multiply(rotation(b))));
      b.updateWorldMatrix(false,true);
    };
    const {beat,step}=f,accent=Math.abs(beat),rex=f.id==='rex',sway=f.id==='sway';
    if(f.full){
      // Feet start at this frame's actual walking contacts. Move the pelvis
      // in skeleton space only. Collision, velocity and camera are untouched.
      const feet=sides.map(({side})=>{
        const foot=bones[side+'Foot'];return {pos:point(foot),q:rotation(foot)};
      });
      const shift=rex?[.109*beat,-.021-.015*accent,-.04-.012*accent]:
        sway?[.068*step,-.038-.024*Math.abs(step),-.027]:[-.092*beat,-.049-.025*accent,-.023];
      const delta=vector(...shift).multiplyScalar(f.weight);
      hips.position.copy(hips.parent.worldToLocal(point(hips).add(delta)));
      hips.updateWorldMatrix(false,true);
      sides.forEach(({side,s},i)=>{
        const a=beat*s,fold=rex?Math.max(-a,0):0,foot=feet[i];
        // Set the feet apart once for a stationary fan, then let the
        // knees take the weight. Keep the walk clip's contacts on the move.
        const spread=f.id==='fan'?.083*(1-T.MathUtils.smoothstep(moving,0,.52)):0;
        const target=foot.pos.add(vector(s*(spread-.108*fold),.545*fold,-.465*fold));
        const knee=vector(s*(f.id==='fan'?.29:.14)+(sway?.72:rex?.176:-.40)*step,.16-1.43*fold,1);
        const turn=Q().setFromAxisAngle(vector(1,0,0),1.35*fold).multiply(foot.q);
        solve(bones[side+'UpLeg'],bones[side+'Leg'],bones[side+'Foot'],target,knee,turn);
      });
      if(rex){
        // Keep the chest forward through the exchange. Counter-rotate
        // the neck and head so the student looks ahead over the low fist.
        rotate(bones.Spine,.57+.18*accent,.105*beat,.185*beat);
        rotate(bones.Spine1,.155+.175*accent,.05*beat,.08*beat);
        if(bones.Neck)rotate(bones.Neck,-.25,0,0);
        rotate(bones.Head,-.469-.35*accent,-.545*beat,.202*beat);
      }else{
        rotate(bones.Spine,sway?-.03:.21,sway?.15*beat:.162+.051*beat,(sway?.26:-.083)*beat);
        rotate(bones.Head,sway?-.275:-.183,-.21*beat,(sway?-.23:.05)*beat);
      }
    }else{
      // The seated clip leans the neck forward over the desk. Lift it
      // only while the hands occupy the same space as the chin.
      if(seated&&bones.Neck&&f.id!=='shrug')rotate(bones.Neck,-.196,0,0);
      switch(f.id){
        case 'shrug':rotate(bones.Head,.495+.058*accent,-.80*beat,-.043*beat);break;
        case 'down':rotate(bones.Head,.015,.048*beat,-.185*beat);break;
        case 'defy':rotate(bones.Head,-.18,0,0);break;
        case 'sign':rotate(bones.Head,.075,0,0);break;
        case 'point':rotate(bones.Head,-.042,-.075,.032);break;
        case 'cross':rotate(bones.Head,.057,0,0);break;
        case 'like':rotate(bones.Head,-.028,-.056,-.023);break;
      }
    }
    // Reach from the collarbones before solving the elbows. Lifting a
    // close sign at full arm extension otherwise puts fingers in the eyes.
    for(const {s,side} of sides){
      const joint=bones[side+'Shoulder'];
      if(!joint)continue;
      switch(f.id){
        case 'cross':rotate(joint,0,-s*(s>0?1.02:.818),s*.34);break;
        case 'fan':rotate(joint,0,-s*(1.06+.04*s),s*.34);break;
        case 'defy':case 'sign':rotate(joint,0,-s*.41,s*.22);break;
        case 'down':rotate(joint,0,-s*.936,s*(.393+.154*s*beat));break;
        case 'like':case 'point':if(s<0)rotate(joint,0,.54,-.26);break;
        case 'shrug':rotate(joint,0,0,s*.16);break;
      }
    }
    const center=point(bones.LeftArm).lerp(point(bones.RightArm),.5);
    for(const {s,side,palm} of sides){
      const target=armTarget(f,s);
      if(!target)continue;
      const [shape,position,along,back,pole]=target;
      const turn=frame.clone().multiply(palmBasis(along,back)).multiply(palm.mount);
      solve(bones[side+'Arm'],bones[side+'ForeArm'],palm.wrist,center.clone().add(vector(...position)),vector(...pole),turn);
      palm.apply(shape,save);
    }
    if(f.weight<1)for(const [b,q] of saved)b.quaternion.slerp(q,1-f.weight);
    hips.updateWorldMatrix(false,true);
    return gestureLook(f);
  }
  return {apply,restore,frame:gestureFrame};
}
