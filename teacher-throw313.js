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
const spread={Index:.46,Middle:.03,Ring:-.06,Pinky:-.40};
const jointParent=new Quaternion(),palmAxis=new Vector3(),fan=new Quaternion();

function fingers(grip,curl,thumb,open,weight){
 // Restore *the current frame* of a user's finger motion during recovery,
 // even when the teacher runs or stops halfway through the throw.
 let joints=digits.get(grip);
 if(!joints){
  joints=[];
  grip.group.traverse(bone=>{
   if(bone.isBone&&/Hand(Thumb|Index|Middle|Ring|Pinky)/.test(bone.name))
    joints.push({bone,rest:new Quaternion(),angle:spread[bone.name.match(/Hand(\w+)1$/)?.[1]]});
  });
  digits.set(grip,joints);
 }
 if(weight<1)for(const {bone,rest} of joints)rest.copy(bone.quaternion);
 grip.setCurl(curl);
 if(open>0){
  grip.setFingerCurl('Index',curl-.045*open);
  grip.setFingerCurl('Middle',curl+.03*open);
  grip.setFingerCurl('Pinky',curl+.11*open);
  // The imported bind pose is still a claw at zero curl. Fan at the
  // knuckles in palm space; the grip layer restores these on every frame.
  for(const {bone,angle} of joints)if(angle){
   bone.parent.getWorldQuaternion(jointParent).invert();
   palmAxis.set(0,0,1).applyQuaternion(grip.group.getWorldQuaternion(aim)).applyQuaternion(jointParent);
   bone.quaternion.premultiply(fan.setFromAxisAngle(palmAxis,angle*open));
  }
 }
 grip.opposeThumb(thumb);
 if(weight<1)for(const {bone,rest} of joints)bone.quaternion.slerp(rest,1-weight);
}

// Palm centre in normalized screen coordinates. The lifting wrist
// rounds over the upper-right corner before the fingers fan to the left.
// Tangents keep vertical speed through the release and the downstroke.
const arc=[
 // time, x, y, dx/dt, dy/dt
 [0, .98,1.21, 0,-6],
 [.052,.915,.79,-1.22,-8.4],
 [.116,.832,.288,-1.5,-5.65],
 [.171,.748,.119,-1.67,0],
 [.235,.645,.251,-1.30,2.31],
 [.302,.567,.414,-.67,2.97],
 [.363,.544,.678,-.08,6.55],
 [.422,.553,1.24,.24,8]
];
function arcPoint(time){
 let i=1;
 while(i<arc.length-1&&arc[i][0]<time)i++;
 const a=arc[i-1],b=arc[i],dt=b[0]-a[0],u=MathUtils.clamp((time-a[0])/dt,0,1);
 const mix=u*u*(3-2*u),start=dt*u*(1-u)*(1-u),end=dt*u*u*(u-1);
 return target.set(a[1]+(b[1]-a[1])*mix+a[3]*start+b[3]*end,
                   a[2]+(b[2]-a[2])*mix+a[4]*start+b[4]*end,0);
}
function sample(grip,age,erasing){
 const t=age;
 const raise=smoothstep(age,0,.048);
 const recover=smoothstep(t,.422,.478);
 const weight=raise*(1-recover);
 if(weight===0)return;
 const flick=smoothstep(t,.123,.256),drop=smoothstep(t,.30,.422);
 const open=smoothstep(t,erasing?.16:.142,.248);
 const wrist=grip.group;
 const camera=wrist.parent?.parent?.userData.viewCamera;
 const aspect=MathUtils.clamp(camera?.aspect??1.66,.85,2.12);
 const vertical=Math.tan(MathUtils.degToRad((camera?.fov??50)*.5));
 const {x,y}=arcPoint(t);
 const depth=(.79-.14*smoothstep(t,.052,.227)+.02*drop)*(Math.tan(Math.PI*25/180)/vertical);
 target.set((2*x-1)*aspect*vertical*depth,(1-2*y)*vertical*depth,-depth);
 const lift=smoothstep(t,.052,.173);
 angles.set(-.59+.48*lift-.13*drop,.22-.48*flick,.77+.33*lift+.57*flick+.11*drop,'ZXY');
 // Once free of the prop, show the three fingers, with the thumb
 // folding behind them. Do not turn the held eraser or change the arc.
 const follow=wrist.userData.viewHand===317?open:0;
 angles.z+=.39*follow;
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
 fingers(grip,(erasing?.75:.80)*(1-open)+.055*open,.79-.70*open+.44*follow,open,weight);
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
 if(chalking&&(!erasing||blockAge<.048))sample(grip,chalkAge,false);
 if(!erasing)return chalk;
 sample(grip,blockAge,true);
 return blockAge<.16?block:released;
}
