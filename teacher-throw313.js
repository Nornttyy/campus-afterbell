import {Euler,MathUtils,Quaternion,Vector3} from './vendor/three.module.js';

// Pose the existing, fully sampled right hand. The other hand (including
// the torch) and the hand editor's per-item offsets remain independent.
const chalk={kind:'chalk',held:false};
const block={kind:'eraser',held:true};
const released={kind:'eraser',held:false};
const {smoothstep}=MathUtils;
const target=new Vector3(),angles=new Euler(),turn=new Quaternion();
const aim=new Quaternion(),offset=new Vector3();
const digits=new WeakMap();

function fingers(grip,curl,thumb,open,weight){
 // Restore *the current frame* of a user's finger motion during recovery,
 // even when the teacher runs or stops halfway through the throw.
 let joints=digits.get(grip);
 if(!joints){
  joints=[];
  grip.group.traverse(bone=>{
   if(bone.isBone&&/Hand(Thumb|Index|Middle|Ring|Pinky)/.test(bone.name))
    joints.push({bone,rest:new Quaternion()});
  });
  digits.set(grip,joints);
 }
 if(weight<1)for(const {bone,rest} of joints)rest.copy(bone.quaternion);
 grip.setCurl(curl);
 if(open>0){
  grip.setFingerCurl('Index',curl-.09*open);
  grip.setFingerCurl('Middle',curl-.04*open);
  grip.setFingerCurl('Pinky',curl+.14*open);
 }
 grip.opposeThumb(thumb);
 if(weight<1)for(const {bone,rest} of joints)bone.quaternion.slerp(rest,1-weight);
}

function sample(grip,age,erasing){
 const t=erasing?age-.062:age;
 const raise=smoothstep(age,0,erasing?.119:.077);
 const recover=smoothstep(t,.33,.426);
 const weight=raise*(1-recover);
 if(weight===0)return;
 const flick=smoothstep(t,.058,.178),drop=smoothstep(t,.19,.39);
 const open=smoothstep(t,erasing?.098:.038,.162);
 const wrist=grip.group;
 // A fast overhand cast. Drive the centre of the palm past the aim ray,
 // not the end of the wrist. Fit the same arc across gameplay lenses.
 const camera=wrist.parent?.parent?.userData.viewCamera;
 const aspect=MathUtils.clamp(camera?.aspect??1.66,.85,2.12);
 const vertical=Math.tan(MathUtils.degToRad((camera?.fov??50)*.5));
 const x=.896-.218*smoothstep(t,.01,.151)-.11*smoothstep(t,.124,.345);
 const y=.39-.13*smoothstep(t,.033,.161)+.734*drop;
 const depth=.79+.11*flick-.117*drop;
 target.set((2*x-1)*aspect*vertical*depth,(1-2*y)*vertical*depth,-depth);
 angles.set(-.41-.30*flick-.18*drop,.17-.42*flick,.49+.52*flick-.42*drop,'ZXY');
 turn.setFromEuler(angles);
 offset.set(-.01,.098,-.015).multiply(wrist.scale).applyQuaternion(turn);
 target.sub(offset);
 if(camera){
  wrist.parent.getWorldQuaternion(aim).invert();
  turn.premultiply(camera.quaternion).premultiply(aim);
  target.applyQuaternion(camera.quaternion).add(camera.position);
  wrist.parent.worldToLocal(target);
 }
 wrist.position.lerp(target,weight);
 wrist.quaternion.slerp(turn,weight);
 fingers(grip,(erasing?.75:.80)*(1-open)+.16*open,.79-.65*open,open,weight);
}

export function applyTeacherThrow(state,grip){
 const {player,teacher}=state;
 if(state.workshop||teacher.variant==='doubao'||teacher.writing||teacher.carriedId!=null||
    player.stunLeft>0||player.captivity==='stunned')return null;
 const blockAge=teacher.attackKind==='eraser'?teacher.attackAge:null;
 const chalkAge=state.throwAge;
 const erasing=blockAge!=null&&blockAge>=0&&blockAge<.5;
 const chalking=chalkAge!=null&&chalkAge>=0&&chalkAge<.58;
 if(!erasing&&!chalking)return null;
 // Chalk leaves immediately. Show its follow-through without duplicating
 // the live projectile. A right-click may interrupt that same motion:
 // raise the eraser from the current wrist rather than restarting at rest.
 if(chalking&&(!erasing||blockAge<.119))sample(grip,chalkAge,false);
 if(!erasing)return chalk;
 sample(grip,blockAge,true);
 return blockAge<.16?block:released;
}
