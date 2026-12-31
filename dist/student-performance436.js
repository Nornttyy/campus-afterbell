import * as T from './vendor/three.module.js';
import {gestureFrame} from './gesture-rules436.js?v=campus-436&rev=437';
import {makePalm,palmBasis} from './gesture-hands436.js?v=campus-436&rev=437';

const V=(...a)=>new T.Vector3(...a),Q=()=>new T.Quaternion();
const point=b=>V().setFromMatrixPosition(b.matrixWorld);
const rotation=b=>Q().setFromRotationMatrix(new T.Matrix4().extractRotation(b.matrixWorld));

// The pupil anchor uses authored head units. Sample gaze, blink and pose
// on the same clock, including for peers joining midway through a gesture.
// The fourth channel converges both pupils on a nearby hand.
function gestureLook({id,age,weight,beat,fan}){
  const closeAt=(at,width)=>Math.max(0,1-((age-at)/width)**2)**2;
  const look=(x,y,lid,focus=0)=>[weight*x,weight*y,weight*lid,weight*focus];
  switch(id){
    case 'defy':return look(0,10.2,.34,3.1);
    case 'shrug':return look(0,-7,1);
    case 'down':return look(7.4*beat,-2.8+4.6*Math.abs(beat),.10+.10*(1-beat*beat),2.2);
    case 'point':return look(-3.6,1.5,.07,3.2);
    case 'like':return look(-4,1.8,.06,2.7);
    case 'cross':return look(0,-3.4,.09+.86*closeAt(.285,.093),3.2);
    case 'sign':return look(0,-6,.11,4.4);
    case 'fan':return look(-4.9*beat,1.7,.12+.20*((1-fan)*.5)**3,1.7);
    case 'rex':return look(-5.4*beat,6.2*Math.abs(beat),.05+.13*(1-beat*beat),1.5);
    case 'sway':return look(6.2*beat,3.4,.07+.07*Math.abs(beat),1.5);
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
      ['flat',[.067,.121,.348],[-.87,.82,.458],[-.678,.22,-1],[1.11,-1,.39]]:
      ['flat',[-.056,.147,.202],[.87,.82,.548],[.183,.22,-1],[-1.11,-1,.39]];
    case 'defy':return ['middle',[s*.188,.193,.251],[-s*.21,1,.14],[s*.22,-.05,1],[s*.45,-1,.22]];
    case 'down':return ['lower',[s*(.140+.017*a),.180+.058*a,.292-.031*a],
      [-s*.54,.82,.61],[s*.15,.24,-1],[s*.59,-1,.07]];
    case 'sign':return s>0?['pair',[.071,.055,.277],[-.194,1,.16],[0,.06,-1],[.67,-1,.15]]:
      ['pair',[-.075,.081,.281],[.095,-1,.56],[.14,-.30,-1],[-.83,1,.28]];
    case 'point':return s<0?['index',[-.176,.171,.354],[.07,.32,1],[-.16,.95,-.17],[-.74,-1,.2]]:null;
    case 'like':return s<0?['thumb',[-.094,.205,.296],[.59,.37,.70],[-.35,-.25,1],[-.43,-1,.04]]:null;
    case 'shrug':return ['palm',[s*.326,.052,.219],[s*.48,.45,.76],[s*.16,-1,.38],[s*.16,-1,-.12]];
    case 'fan':return s>0?['cup',[.121-.053*f.beat,.236,.38],[-.94,.16,.56],[0,.04,1],[1,-1,0]]:
      ['flat',[-.321-.087*f.fan-.041*f.beat,.122-.046*f.beat,.403-.040*f.fan],
       [.14-.59*f.fan,.91,.44],[-.43+.6*f.fan,.03,-1],[-1,-1,.18]];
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
  const sideways=low?.42:f.id==='cross'?.23:f.id==='fan'?.083:.13;
  return {
    pitch:T.MathUtils.lerp(pitch,T.MathUtils.clamp(pitch,-.14,low?.21:.055),f.weight),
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
  function apply(f,seated){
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
        sway?[.068*step,-.038-.024*Math.abs(step),-.027]:[.083*beat,-.071-.038*accent,-.023];
      const delta=vector(...shift).multiplyScalar(f.weight);
      hips.position.copy(hips.parent.worldToLocal(point(hips).add(delta)));
      hips.updateWorldMatrix(false,true);
      sides.forEach(({side,s},i)=>{
        const a=beat*s,fold=rex?Math.max(-a,0):0,foot=feet[i];
        const target=foot.pos.add(vector(-s*.108*fold,.545*fold,-.465*fold));
        const knee=vector(s*.14+(sway?.72:rex?.176:.64)*step,.16-1.43*fold,1);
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
        rotate(bones.Spine,sway?-.03:.21,.15*beat,(sway?.26:.21)*beat);
        rotate(bones.Head,sway?-.278:-.17,-.28*beat,-.14*beat);
      }
    }else{
      // The seated clip leans the neck forward over the desk. Lift it
      // only while the hands occupy the same space as the chin.
      if(seated&&bones.Neck&&f.id!=='shrug')rotate(bones.Neck,-.196,0,0);
      switch(f.id){
        case 'shrug':rotate(bones.Head,.45+.05*accent,.65*beat,.043*beat);break;
        case 'down':rotate(bones.Head,.015,.047*beat,-.143*beat);break;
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
        case 'fan':rotate(joint,0,-s*(1.06+.04*s),s*.28);break;
        case 'defy':case 'sign':rotate(joint,0,-s*.41,s*.22);break;
        case 'down':rotate(joint,0,-s*.72,s*(.33+.12*s*beat));break;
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
