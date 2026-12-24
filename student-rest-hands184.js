import {AnimationClip,Quaternion,Vector3} from './vendor/three.module.js';
import {createFingerRig} from './hand-motion.js?v=campus-313&rev=313';

// Additional knuckle flexion on top of each rig's relaxed animation.
// The middle and little fingers tuck further than the index.
const flexByStudent={
  boy:     [.61,.70,.75,.79],
  girl:    [.36,.49,.55,.61],
  glasses: [.49,.63,.68,.73],
  ponytail:[.50,.62,.69,.76]
};
// With the fitted sleeves, the original rest tracks already supply most
// of the finger curl. Keep the wrist facing inwards in Idle and Walk.
const castRest={
  boy:     {curl:.14,roll:-.07},
  girl:    {curl:0,  roll:-.07,tilt:.05},
  glasses: {curl:.16,roll:-.07},
  ponytail:{curl:.18,roll:0}
};
const shapedClips=new WeakMap();

export function fitRestingHands(clips,group,bones,variant){
  let fitted=shapedClips.get(clips);
  if(!fitted){fitted=new Map();shapedClips.set(clips,fitted);}
  const fit=group.userData.cast300?castRest[variant]:null;
  const key=fit??variant;
  if(fitted.has(key))return fitted.get(key);
  const flex=flexByStudent[variant],offsets=new Map();
  for(const side of ['Left','Right']){
    const {digits,frame}=createFingerRig(group,bones,side);
    if(fit&&frame&&fit.roll){
      const wrist=bones[side+'Hand'],inverse=wrist.getWorldQuaternion(new Quaternion()).invert();
      const along=frame.along.applyQuaternion(inverse);
      const delta=new Quaternion().setFromAxisAngle(along,side==='Left'?fit.roll:-fit.roll);
      if(fit.tilt)delta.premultiply(new Quaternion().setFromAxisAngle(frame.across.applyQuaternion(inverse),fit.tilt));
      offsets.set(wrist.name+'.quaternion',{side,delta});
    }
    for(const {finger,n,bone,axis} of digits){
      const index=['Index','Middle','Ring','Pinky'].indexOf(finger);
      const angle=finger==='Thumb'?[.10,.23,.15][n-1]:flex[index]*[.48,1,.76][n-1];
      const delta=new Quaternion().setFromAxisAngle(axis,angle*(fit?.curl??1));
      if(finger==='Thumb'&&n===1){
        // Fold the thumb diagonally across the side of the index finger.
        const tip=bones[side+'HandThumb3'],indexPad=bones[side+'HandIndex2'];
        const localPoint=joint=>bone.worldToLocal(joint.getWorldPosition(new Vector3())).normalize();
        const across=new Quaternion().setFromUnitVectors(localPoint(tip),localPoint(indexPad));
        delta.premultiply(new Quaternion().slerp(across,variant==='boy'?.57:.33));
        // This rig has a longer thumb metacarpal. Aim its pad at the
        // curled index in the posed hand, measured separately on each side.
        if(variant==='boy'){
          const padTurn=side==='Left'?[.1237,.0131,.1775,.9762]:[-.1776,-.0105,-.0950,.9795];
          delta.multiply(new Quaternion().fromArray(padTurn).normalize());
        }
      }
      offsets.set(bone.name+'.quaternion',{side,delta});
    }
  }
  const q=new Quaternion();
  const freeArmTracks=new Map();
  for(const clip of clips.filter(c=>c.name==='Idle'||c.name==='Walk')){
    const tracks=new Map(clip.tracks.filter(track=>/Right(Shoulder|Arm|ForeArm|Hand)/.test(track.name)).map(track=>[track.name,track]));
    freeArmTracks.set(clip.name,{duration:clip.duration,tracks});
  }
  const result=clips.map(clip=>{
    if(!['Idle','Walk','Carry','WalkCarry'].includes(clip.name))return clip;
    const carry=clip.name.endsWith('Carry');
    // Only copy the changed tracks; all actors using this rig share the result.
    // A one-handed carry owns the left grip. Sample the right arm from the
    // matching empty-handed clip even for pickups without a special gesture.
    const free=carry?freeArmTracks.get(clip.name==='WalkCarry'?'Walk':'Idle'):null;
    const tracks=clip.tracks.map(authored=>{
      let track=free?.tracks.get(authored.name)??authored;
      if(track!==authored&&free.duration!==clip.duration)track=track.clone().scale(clip.duration/free.duration);
      const entry=offsets.get(track.name);
      if(!entry||(carry&&entry.side==='Left'))return track;
      const fitted=track.clone();
      for(let i=0;i<fitted.values.length;i+=4)
        q.fromArray(track.values,i).multiply(entry.delta).normalize().toArray(fitted.values,i);
      return fitted;
    });
    return new AnimationClip(clip.name,clip.duration,tracks,clip.blendMode);
  });
  fitted.set(key,result);
  return result;
}
