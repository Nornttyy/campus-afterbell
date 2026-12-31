import * as T from './vendor/three.module.js';
import {gestureFrame} from './gesture-rules436.js?v=campus-436&rev=436';
import {makePalm,palmBasis} from './gesture-hands436.js?v=campus-436&rev=436';

const V=(...a)=>new T.Vector3(...a),Q=()=>new T.Quaternion();
const point=b=>V().setFromMatrixPosition(b.matrixWorld);
const rotation=b=>Q().setFromRotationMatrix(new T.Matrix4().extractRotation(b.matrixWorld));

// Local coordinates face +Z, with the performer's left at +X. Positions
// start at the midpoint of the fitted shoulders and follow seat height.
function armTarget(f,s){
  const a=s*f.beat;
  switch(f.id){
    case 'cross':return ['flat',[s*.018,.086,.244+s*.05],[-s*.83,.75,.36],[-s*.8,.15,-1],[s*.86,-1,.35]];
    case 'defy':return ['middle',[s*.233,.105,.252],[s*.12,1,.13],[0,0,1],[s,-1,0]];
    case 'down':return ['thumb',[s*.215,.100+a*.105,.282-.021*a],[-s*.87,.4,.51],[s*.07,.07,-1],[s,-1,-.15]];
    case 'sign':return s>0?['pair',[.060,.004,.271],[-.07,1,.22],[0,.12,-1],[1,-1,.17]]:
      ['pair',[-.076,.059,.286],[.16,-1,.24],[0,-.15,-1],[-1,.25,.24]];
    case 'point':return s<0?['index',[-.183,.013,.368],[.04,.07,1],[-.54,.91,0],[-.85,-1,0]]:null;
    case 'like':return s<0?['thumb',[-.175,.075,.308],[1,.08,.39],[-.12,0,1],[-.72,-1,-.18]]:null;
    case 'shrug':return ['palm',[s*.382,.006,.182],[s*.72,.40,.64],[0,-1,.45],[s,-1,-.08]];
    case 'fan':return s>0?['flat',[.140,.105,.252],[-.94,.24,.22],[0,.13,1],[1,-1,0]]:
      ['flat',[-.247+.115*f.fan,.05-.048*f.beat,.296+.018*f.fan],[.69+.43*f.fan,.83,.25],[.20,.11,-1],[-1,-1,0]];
    case 'rex':{
      const high=Math.max(0,a),low=Math.max(0,-a);
      // The lifting fist swings outside the shoulder. A straight path
      // crosses the elbow pole and makes the forearm flip at half height.
      const swing=Math.sin(high*Math.PI);
      const reach=.307+.131*high-.239*low+.166*swing;
      return ['fist',[s*reach,-.243*Math.cos(high*Math.PI)+.042*high+.152*low,.057-.292*high+.210*low],
        [s*(.53+.65*swing-.06*high-1.22*low),-.72+1.67*high+.88*low+.3*swing,.82-1.38*high+.2*low],
        [s*(1-.56*swing),-.51+.52*low,-.61+.69*low],[s*.30,-1,-.6]];
    }
    case 'sway':{
      const high=Math.max(0,a),low=Math.max(0,-a);
      return ['fist',[s*(.254+.26*high-.235*low),-.316+.262*high+.086*low,.057+.144*high+.175*low],
        [s*(.16+.75*high-.43*low),-.96+.83*high,.29],[0,.40,1],[s,-.67,-.46]];
    }
    default:return null;
  }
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
  function apply(event,clock){
    const f=gestureFrame(event,clock);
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
    const beat=f.beat,accent=Math.abs(beat),rex=f.id==='rex',sway=f.id==='sway';
    if(f.full){
      // Feet start at this frame's actual walking contacts. Move the pelvis
      // in skeleton space only. Collision, velocity and camera are untouched.
      const feet=sides.map(({side})=>{
        const foot=bones[side+'Foot'];return {pos:point(foot),q:rotation(foot)};
      });
      const shift=rex?[.094*beat,-.025-.067*accent,-.051*accent]:
        sway?[.071*beat,-.055-.027*accent,-.026]:[.056*beat,-.046-.024*accent,-.014];
      const delta=vector(...shift).multiplyScalar(f.weight);
      hips.position.copy(hips.parent.worldToLocal(point(hips).add(delta)));
      hips.updateWorldMatrix(false,true);
      sides.forEach(({side,s},i)=>{
        const a=beat*s,fold=rex?Math.max(-a,0):0,foot=feet[i];
        const target=foot.pos.add(vector(-s*.042*fold,.255*fold,-.33*fold));
        const knee=vector(s*.14+(sway?.99:.22)*beat,.16,1);
        const turn=Q().setFromAxisAngle(vector(1,0,0),1.35*fold).multiply(foot.q);
        solve(bones[side+'UpLeg'],bones[side+'Leg'],bones[side+'Foot'],target,knee,turn);
      });
      if(rex){
        rotate(bones.Spine,.19+.67*accent,.105*beat,.185*beat);
        rotate(bones.Spine1,.22*accent,.05*beat,.08*beat);
        rotate(bones.Head,-.45,-.34*beat,-.095*beat);
      }else{
        rotate(bones.Spine,sway?-.04:.16,.20*beat,(sway?.29:.14)*beat);
        rotate(bones.Head,sway?-.18:-.07,-.30*beat,-.16*beat);
      }
    }else if(f.id==='shrug')rotate(bones.Head,.20,.57*beat,.07*beat);
    else if(f.id==='down')rotate(bones.Head,.02,.075*beat,-.11*beat);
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
    return true;
  }
  return {apply,restore};
}
