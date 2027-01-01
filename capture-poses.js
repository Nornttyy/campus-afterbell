import * as T from './vendor/three.module.js';
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
// One left-to-left cycle for teacher lifts and tongs, including view hands.
// The shoulder changes direction before the wrist and the heel follows it.
export const STRUGGLE_PERIOD=.75;
export function strugglePose(time){
  const phase=(time%STRUGGLE_PERIOD)*2*Math.PI/STRUGGLE_PERIOD;
  const beat=phase-.095*Math.sin(phase*2);
  const lift=Math.cos(beat),sweep=Math.sin(beat);
  // Shoulder-relative loops. Flex up and forward, swing wide past
  // shoulder height, then draw the hand back before the next pull.
  const arm=sign=>{
    const high=sign*lift,out=sign*sweep;
    return [sign*(.244-.037*high*high-.010*high+.043*out),
      .125*high+.016,.183+.011*high-.039*out];
  };
  // The fingers close just after the arm pulls up. Drive both rigs from
  // this phase so the first-person grip releases on the same stroke.
  return {beat,sweep,squeeze:Math.cos(beat-.11),roll:.222*Math.cos(beat+.29),twist:-.148*Math.cos(beat-.42),
    pitch:-.445-.035*Math.sin(beat*2),left:arm(1),right:arm(-1),
    knee:Math.cos(beat-.16)};
}
function rotateInCharacterSpace(group,bone,x,y,z,weight){
  if(!bone)return;bone.updateWorldMatrix(true,false);
  const parent=bone.parent.getWorldQuaternion(new T.Quaternion()),character=group.getWorldQuaternion(new T.Quaternion());
  const local=new T.Quaternion().setFromEuler(new T.Euler(x*weight,y*weight,z*weight,'XYZ'));
  const world=character.clone().multiply(local).multiply(character.clone().invert());
  bone.quaternion.premultiply(parent.clone().invert().multiply(world).multiply(parent));
  bone.updateWorldMatrix(true,true);
}
// Solve in world space so the two imported rigs keep their original joint axes.
function aimBone(bone,child,target,weight){
  bone.updateWorldMatrix(true,true);
  const from=child.getWorldPosition(V()).sub(bone.getWorldPosition(V())).normalize();
  const to=target.clone().sub(bone.getWorldPosition(V())).normalize();
  const delta=new T.Quaternion().setFromUnitVectors(from,to),parent=bone.parent.getWorldQuaternion(new T.Quaternion());
  const desired=parent.clone().invert().multiply(delta).multiply(parent).multiply(bone.quaternion);
  bone.quaternion.slerp(desired,weight);bone.updateWorldMatrix(true,true);
}
function limb(group,a,b,c,target,pole,weight,reach=null){
  if(!a||!b||!c)return;
  const origin=a.getWorldPosition(V()),middle=b.getWorldPosition(V()),end=c.getWorldPosition(V());
  const l1=origin.distanceTo(middle),l2=middle.distanceTo(end),goal=group.localToWorld(target.clone()),delta=goal.clone().sub(origin);
  // A fractional reach lets the four different arm spans bend to the
  // same rhythm. Change the joint angles only, never the bone lengths.
  const distance=reach==null?delta.length():(l1+l2)*reach;
  const d=T.MathUtils.clamp(distance,.03,l1+l2-.005),direction=delta.normalize();
  const bend=group.localToWorld(pole.clone()).sub(origin);bend.addScaledVector(direction,-bend.dot(direction)).normalize();
  const along=(l1*l1-l2*l2+d*d)/(2*d),elbow=origin.clone().addScaledVector(direction,along).addScaledVector(bend,Math.sqrt(Math.max(0,l1*l1-along*along)));
  aimBone(a,b,elbow,weight);aimBone(b,c,origin.clone().addScaledVector(direction,d),weight);
}
// Legacy reach for the older rigs. On the school cast, first open the
// elbows clear of the chest. Finish around the timber after the body fit.
export const POST_GRIP={left:[.29,.98,-.32],right:[-.29,.975,-.32]};
// Use an intermediate wrist on each flank during the approach.
export function createCapturePose(group,bones){
  const school=!!group.userData.cast300;
  const short=group.userData.character==='girl'||group.userData.character==='glasses';
  const span=short?.258:.276,reach=short?-.326:-.312;
  const grip=school?{left:[span,.78,reach],right:[-span,.78,reach]}:POST_GRIP;
  let post=0,wrap=0,tail=0,weight=0,lastKind='free',inputKind='free',enteredAt=0,age=0,approach=0;
  const saved=new Map(),outputs=new Map(),savedPositions=new Map(),positionOutputs=new Map(),lastWrists={},entryWrists={};
  const confined=kind=>['carried','bound','stunned'].includes(kind);
  function offsetPelvis(y,z=0){
    const hip=bones.Hips;if(!hip)return;
    const p=group.worldToLocal(hip.getWorldPosition(V()));p.y+=y;p.z+=z;
    hip.position.copy(hip.parent.worldToLocal(group.localToWorld(p)));hip.updateWorldMatrix(true,true);
  }
  return{
    restore(){for(const [bone,q]of saved)bone.quaternion.copy(q);for(const [bone,p]of savedPositions)bone.position.copy(p);saved.clear();savedPositions.clear();},
    state:()=>({kind:lastKind,age,weight,post,wrap,tail}),
    apply(kind,time,dt,{startedAt=null,reset=false}={}){
      const rewound=reset||time<enteredAt;
      if(rewound){weight=0;inputKind=lastKind='free';outputs.clear();positionOutputs.clear();for(const side of ['Left','Right']){delete lastWrists[side];delete entryWrists[side];}}
      const changed=rewound||kind!==inputKind||(Number.isFinite(startedAt)&&startedAt!==enteredAt);
      if(changed){
        // A carried head is tilted back. Lower the pupil in front of
        // the post, then ease in as the neck straightens. Only the visual
        // skeleton approaches the timber, never the rescue/collision point.
        approach=school&&!rewound&&kind==='bound'&&inputKind==='carried'
          ?(group.userData.character==='ponytail'?.39:.22):0;
        // Releasing a school pupil goes straight back to normal motion.
        // Only the last solved arm angles blend out in the size pass.
        const released=school&&kind==='free'&&inputKind==='bound';
        if(released)weight=0;
        lastKind=confined(kind)?kind:!released&&confined(inputKind)?'recovering':'free';
        for(const side of ['Left','Right'])if(lastWrists[side])entryWrists[side]=lastWrists[side].clone();
        enteredAt=Number.isFinite(startedAt)?Math.min(time,startedAt):time;inputKind=kind;
      }
      age=Math.max(0,time-enteredAt);
      // State changes are tracked even while the mesh is culled. If the
      // transition finished off camera, restore its current pose immediately.
      const resumed=rewound||(changed&&age>(school&&kind==='bound'?.70:.65));
      if(resumed)approach=0;
      // Swing round the outside before closing behind the post.
      const onPost=school&&kind==='bound';
      post=onPost?T.MathUtils.smoothstep(age,.275,.535):0;
      wrap=onPost?T.MathUtils.smoothstep(age,.50,.70):0;
      tail=onPost?(approach?T.MathUtils.smoothstep(age,0,.10):1):0;
      const active=confined(kind)||(lastKind==='recovering'&&age<.65);
      weight=resumed?(active?1:0):T.MathUtils.damp(weight,active?1:0,13,dt);if(weight<.001){outputs.clear();positionOutputs.clear();if(!active)lastKind='free';return resumed;}
      for(const bone of Object.values(bones))saved.set(bone,bone.quaternion.clone());
      if(bones.Hips)savedPositions.set(bones.Hips,bones.Hips.position.clone());
      group.updateMatrixWorld(true);
      const phase=age*4.0,wave=Math.sin(phase),bound=lastKind==='bound',carried=lastKind==='carried',stunned=lastKind==='stunned',recover=lastKind==='recovering',struggle=carried?strugglePose(age):null;
      const baseFeet={};for(const side of ['Left','Right'])if(bones[side+'Foot'])baseFeet[side]=group.worldToLocal(bones[side+'Foot'].getWorldPosition(V()));
      if(stunned){
        // All stuns use the same seated-on-floor silhouette. Lower the hips
        // to an anatomical target, then solve feet forward and hands bracing.
        // The pose transition system eases into/out of this without teleporting.
        const impact=Math.exp(-age*5),sway=Math.sin(age*2.6)*.025;
        const hip=bones.Hips?group.worldToLocal(bones.Hips.getWorldPosition(V())).y:.9;
        offsetPelvis((.34-hip)*weight);
        rotateInCharacterSpace(group,bones.Spine1,-.12-.08*impact,0,.045+sway,weight);
        rotateInCharacterSpace(group,bones.Spine2,-.08,0,.025+sway*.4,weight);
        rotateInCharacterSpace(group,bones.Neck,-.04,0,-.055,weight);
        rotateInCharacterSpace(group,bones.Head,.08+.035*Math.sin(age*2.3),.04,-.075,weight);
      }
      if(carried){
        // Counterturn at the waist while the carrier supports the collar.
        const {roll,twist,pitch}=struggle;
        rotateInCharacterSpace(group,bones.Hips,0,-twist*.5,roll*.12,weight);
        rotateInCharacterSpace(group,bones.Spine1,-.09,twist*.6,roll*.32,weight);
        rotateInCharacterSpace(group,bones.Spine2,-.055,twist*.9,roll*.56,weight);
        rotateInCharacterSpace(group,bones.Neck,pitch*.35,-twist*.6,-roll*.18,weight);
      }
      const bob=group.userData.character==='girl',tie=group.userData.character==='ponytail';
      const lean=school?0:bob?.214:tie?.06:.10;
      const neckTilt=!school&&bob?.285:0;
      if(bound){
        // Keep the school neck in its authored upright pose.
        rotateInCharacterSpace(group,bones.Spine1,lean*.5,0,.012*Math.sin(age*2.3),weight);
        rotateInCharacterSpace(group,bones.Spine2,lean*.5,0,-.008*Math.sin(age*2.3),weight);
        if(neckTilt)rotateInCharacterSpace(group,bones.Neck,neckTilt,0,0,weight);
      }
      if(recover){
        const settle=1-T.MathUtils.smoothstep(age,.05,.60);
        offsetPelvis(-.035*Math.sin(Math.min(1,age/.65)*Math.PI)*weight);
        rotateInCharacterSpace(group,bones.Spine1,.10*settle,0,.025*settle,weight);
      }
      for(const [side,sign]of [['Left',1],['Right',-1]]){
        if(carried||bound||stunned||recover){
          // Carried wrist targets are relative to each animated shoulder;
          // one reaches up/forward while the other drops, then they exchange.
          // Bound wrists remain behind the back at the post.
          const shoulder=group.worldToLocal(bones[side+'Arm'].getWorldPosition(V()));
          const offset=carried?struggle[side.toLowerCase()]:null;
          let target=carried?shoulder.clone().add(V(...offset))
            :bound?V(...grip[side.toLowerCase()])
            :stunned?V(sign*.34,.23,-.14)
            :V(sign*.28,.72,.08);
          if((bound||recover)&&age<.52&&entryWrists[side]){
            // Move around the flank before approaching/leaving the post. A
            // direct front-to-back wrist lerp went through the chest.
            const around=V(sign*.423,bound?.875:.80,bound?-.04:-.08);
            target=age<.24?entryWrists[side].clone().lerp(around,T.MathUtils.smoothstep(age,0,.24))
              :around.lerp(target,T.MathUtils.smoothstep(age,.24,.52));
          }
          const pole=carried?shoulder.clone().add(V(sign*.21,.038-.33*offset[1],-.166))
            :bound?V(sign*(school?.42:.43),school?.94:.86,-.15)
            :stunned?V(sign*.52,.42,-.16)
            :V(sign*.54,.9,.05);
          const reach=school&&carried ? .895+.082*sign*struggle.sweep : null;
          limb(group,bones[side+'Arm'],bones[side+'ForeArm'],bones[side+'Hand'],target,pole,weight,reach);
        }
        if(carried||bound){
          // Push one heel back, sole turned up, as the other knee comes
          // forward. Roll the ankle through the end of the kick.
          const lift=carried ? .5-.5*sign*struggle.knee : 0;
          const sweep=carried?sign*struggle.sweep:0;
          const ankle=bound?V(sign*.124,.112,.008)
            :!school?V(sign*.154,.12+lift*.19,-.054+lift*.19)
            :V(sign*(.134+.016*lift+.014*sweep),.176+.191*lift*lift+.013*sweep,
              -.224+.327*lift-.069*sweep);
          limb(group,bones[side+'UpLeg'],bones[side+'Leg'],bones[side+'Foot'],ankle,V(sign*.2,.4,.55),weight);
          if(carried&&school)rotateInCharacterSpace(group,bones[side+'Foot'],.435-1.19*lift*lift,sign*.07,0,weight);
        }
        if(stunned)limb(group,bones[side+'UpLeg'],bones[side+'Leg'],bones[side+'Foot'],V(sign*.22,.19,.55),V(sign*.30,.42,.40),weight);
        else if(recover&&baseFeet[side])limb(group,bones[side+'UpLeg'],bones[side+'Leg'],bones[side+'Foot'],baseFeet[side],V(sign*.18,.36,.45),weight);
      }
      if(bones.Head){
        if(carried)rotateInCharacterSpace(group,bones.Head,struggle.pitch*.65,-struggle.twist*.25,-struggle.roll*.12,weight);
        else if(bound){
          const pitch=school?0:tie?.30:-lean-neckTilt-(bob?.215:.025);
          rotateInCharacterSpace(group,bones.Head,pitch,wave*.035,Math.sin(age*2.3)*.018,weight);
        }
      }
      // Blend the solved local joints across pose changes, including carried → bound.
      // The mixer remains the untouched base; previous IK never feeds back into it.
      // Retain a soft handover at capture. Once suspended, follow the
      // faster sweep closely instead of filtering out its raised peaks.
      const rate=carried?T.MathUtils.lerp(7.25,26,T.MathUtils.smoothstep(age,.06,.25)):stunned?12:7.5;
      const ease=resumed?1:1-Math.exp(-rate*dt);
      for(const bone of Object.values(bones)){
        const previous=outputs.get(bone)||saved.get(bone);
        const settle=approach&&(bone===bones.Head||bone===bones.Neck||bone===bones.Spine1||bone===bones.Spine2);
        bone.quaternion.copy(previous.clone().slerp(bone.quaternion,settle?1-Math.exp(-13*dt):ease));
        outputs.set(bone,bone.quaternion.clone());
      }
      for(const [bone,p]of savedPositions){const previous=positionOutputs.get(bone)||p;bone.position.copy(previous.clone().lerp(bone.position,resumed?1:1-Math.exp(-6*dt)));positionOutputs.set(bone,bone.position.clone());}
      if(approach){
        approach*=Math.exp(-10*dt);
        if(approach<.001)approach=0;
        offsetPelvis(0,approach);
      }
      group.updateMatrixWorld(true);
      for(const side of ['Left','Right'])if(bones[side+'Hand'])lastWrists[side]=group.worldToLocal(bones[side+'Hand'].getWorldPosition(V()));
      return resumed;
    }
  };
}
