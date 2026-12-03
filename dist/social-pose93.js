import * as T from './vendor/three.module.js';
import {createFingerRig,handFrame} from './hand-motion.js?v=campus-247&rev=247';

const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
const Q=()=>new T.Quaternion();
function frame(along,back){
 const y=along.clone().normalize(),z=back.clone().addScaledVector(y,-back.dot(y)).normalize();
 return Q().setFromRotationMatrix(new T.Matrix4().makeBasis(y.clone().cross(z),y,z));
}

// Coordinates are relative to the shoulder line: +X towards the student's
// left, +Y up, +Z forwards. Both cameras use the same knuckle orientation.
function handPose(id,s,t){
 const wave=Math.sin(t*6.2),beat=Math.sin(t*5.2+s*Math.PI/2);
 let wrist,along,back,curl=0,straight=[];
 switch(id){
  case 'cross':
   wrist=V(-s*.102,.055,.265+(s>0?.062:0));along=V(-s*.75,.68,.08);back=V(0,0,1);
   straight=['Index','Middle','Ring','Pinky'];break;
  case 'edg':
   wrist=V(s*.105,s>0?-.17:-.048,.34+(s<0?.075:0));along=V(-s*.05,s>0?1:-1,.06);back=V(0,0,s>0?-1:1);
   curl=.94;straight=['Index','Middle'];break;
  case 'rex':
   {const swing=Math.sin(t*6.4)*s;
    const rear=(1+swing)/2;
    wrist=V(s*(.16+.12*rear),-.16+.55*rear,.32-.71*rear);
    along=V(-s*.34,-.55+.8*swing,.63);back=V(s,.35,.2);curl=.79;break;}
  case 'down':
   wrist=V(s*.17,-.01,.26);along=V(-s,0,0);back=V(0,0,1);curl=.96;straight=['Thumb'];break;
  case 'point':
   wrist=V(s*.16,-.12,s<0?.40:.12);along=s<0?V(0,0,1):V(0,-1,.18);back=s<0?V(0,1,0):V(0,0,-1);curl=.83;straight=s<0?['Index']:[];break;
  case 'wave':
   wrist=V(s*.245,s>0?.055:-.27,.19);along=s>0?V(.42*wave,1,.03):V(.08,-1,.2);back=V(0,0,-1);break;
  case 'swing':
   wrist=V(s*.23+.085*wave,-.17+.052*beat,.22);along=V(s*.4,-.7,.3);back=V(0,0,1);curl=.43;break;
  default:
   wrist=V(s*.19,-.17+.085*beat,.23+.065*beat);along=V(-s*.18,.62,.66);back=V(0,-1,.55);curl=.60;
 }
 return {wrist,along,back,curl,straight};
}
function rotateWorld(b,turn){
 const parent=b.parent.getWorldQuaternion(Q());
 b.quaternion.premultiply(parent.clone().invert().multiply(turn).multiply(parent));
 b.updateWorldMatrix(false,true);
}

// A zero curl returns the Tripo fingers to their already bent bind pose.
// Aim the actual phalanges down the palm for an open hand or two-finger sign.
function extendDigits(bones,side,fingers,direction,save){
 const spread=fingers.length===2
  ?bones[side+'HandIndex1'].getWorldPosition(V()).sub(bones[side+'HandMiddle1'].getWorldPosition(V())).normalize()
  :null;
 for(const finger of fingers){
  const fingertip=direction.clone();
  if(spread)fingertip.addScaledVector(spread,finger==='Index'?.13:-.10).normalize();
  for(let n=1;n<=2;n++){
   const joint=bones[side+'Hand'+finger+n],next=bones[side+'Hand'+finger+(n+1)];
   if(!joint||!next)continue;
   save(joint);
   const from=next.getWorldPosition(V()).sub(joint.getWorldPosition(V())).normalize();
   rotateWorld(joint,Q().setFromUnitVectors(from,fingertip));
  }
 }
}

export function createSocialPose(actor){
 const {group,bones}=actor,saved=new Map(),rigs={};
 for(const side of ['Left','Right'])rigs[side]=createFingerRig(group,bones,side);
 const save=b=>{if(b&&!saved.has(b))saved.set(b,b.quaternion.clone());};
 function aim(b,child,point){
  const from=b.getWorldPosition(V()),dir=child.getWorldPosition(V()).sub(from).normalize();
  save(b);rotateWorld(b,Q().setFromUnitVectors(dir,point.clone().sub(from).normalize()));
 }
 function pose(emote,clock){
  if(!emote||!bones.LeftArm||!bones.RightArm)return;
  const age=Math.max(0,clock-emote.start),body=group.getWorldQuaternion(Q());
  function turn(name,x,y,z,angle){const b=bones[name];if(b){save(b);rotateWorld(b,Q().setFromAxisAngle(V(x,y,z).applyQuaternion(body),angle));}}
  if(emote.id==='cross'||emote.id==='edg'){
   for(const [side,sign] of [['Left',1],['Right',-1]])turn(side+'Shoulder',0,1,0,-sign*(emote.id==='cross'?.82:.55));
  }
  if(['rex','swing','step'].includes(emote.id)){
   const rex=emote.id==='rex',beat=Math.sin(age*(rex?6.4:5.2));
   turn('Spine',1,0,0,rex?.68:.035);turn('Spine',0,0,1,beat*(rex?.30:.08));
   if(rex){turn('Head',1,0,0,.20);turn('Spine',0,1,0,beat*.28);}
   for(const [side,s] of [['Left',1],['Right',-1]]){
    const lift=Math.max(0,s*beat);
    turn(side+'UpLeg',1,0,0,rex?(.84*lift-.32*(1-lift)):-lift*.29);
    turn(side+'Leg',1,0,0,rex?.44+1.42*lift:.48*lift);
    if(rex){turn(side+'UpLeg',0,0,1,-s*.36*lift);turn(side+'Foot',1,0,0,-.23);}
   }
  }
  const center=bones.LeftArm.getWorldPosition(V()).lerp(bones.RightArm.getWorldPosition(V()),.5);
  for(const [side,s] of [['Left',1],['Right',-1]]){
   const arm=bones[side+'Arm'],fore=bones[side+'ForeArm'],wrist=bones[side+'Hand'];if(!fore||!wrist)continue;
   const h=handPose(emote.id,s,age),root=arm.getWorldPosition(V()),elbow=fore.getWorldPosition(V()),end=wrist.getWorldPosition(V());
   const upper=root.distanceTo(elbow),lower=elbow.distanceTo(end),unit=(upper+lower)/.52;
   const dir=h.wrist.clone().multiplyScalar(unit).applyQuaternion(body).add(center).sub(root);
   const distance=T.MathUtils.clamp(dir.length(),Math.abs(upper-lower)+.0001,upper+lower-.0001);dir.normalize();
   const pole=V(s*.55,-1,emote.id==='cross'?.46:-.16).applyQuaternion(body);pole.addScaledVector(dir,-pole.dot(dir)).normalize();
   const d=(upper*upper-lower*lower+distance*distance)/(2*distance);
   aim(arm,fore,root.clone().addScaledVector(dir,d).addScaledVector(pole,Math.sqrt(Math.max(0,upper*upper-d*d))));
   aim(fore,wrist,root.clone().addScaledVector(dir,distance));
   const axes=handFrame(bones,side);
   if(axes){save(wrist);rotateWorld(wrist,frame(h.along.applyQuaternion(body),h.back.applyQuaternion(body)).multiply(frame(axes.along,axes.normal).invert()));}
   for(const digit of rigs[side].digits){
    save(digit.bone);const curl=h.straight.includes(digit.finger)?0:h.curl;
    digit.bone.quaternion.copy(digit.rest).multiply(Q().setFromAxisAngle(digit.axis,curl*(digit.finger==='Thumb'?.48:[.72,1.1,.88][digit.n-1])));
   }
   extendDigits(bones,side,h.straight,h.along.normalize(),save);
  }
  group.updateWorldMatrix(false,true);
 }
 return {pose,restore(){for(const [b,q] of saved)b.quaternion.copy(q);saved.clear();}};
}

// Draw the same animated sleeve, wrist and fingers that observers see. The
// world actor stays hidden for its owner. Each arm subset shares its skeleton,
// skin weights and atlas with the full rig, so no separate wrists can drift.
function armGeometry(mesh){
 const geometry=mesh.geometry,{skinWeight,skinIndex}=geometry.attributes;
 if(!skinWeight||!skinIndex||!geometry.index)return null;
 const armBones=mesh.skeleton.bones.map(b=>/(?:Left|Right)(?:Arm|ForeArm|Hand)/.test(b.name));
 const distalBones=mesh.skeleton.bones.map(b=>/(?:ForeArm|Hand)/.test(b.name));
 const weights=new Float32Array(skinWeight.count),sleeveRoot=new Float32Array(skinWeight.count);
 for(let i=0;i<weights.length;i++){
  let distal=0;
  for(let j=0;j<4;j++){
   const bone=skinIndex.getComponent(i,j),weight=skinWeight.getComponent(i,j);
   if(armBones[bone])weights[i]+=weight;
   if(distalBones[bone])distal+=weight;
  }
  sleeveRoot[i]=1-T.MathUtils.smoothstep(distal,0,.95);
 }
 const subset=new T.BufferGeometry(),indices=[],index=geometry.index;
 for(const group of geometry.groups.length?geometry.groups:[{start:0,count:index.count,materialIndex:0}]){
  const start=indices.length;
  for(let i=group.start;i<group.start+group.count;i+=3){
   const a=index.getX(i),b=index.getX(i+1),c=index.getX(i+2);
   if(weights[a]+weights[b]+weights[c]>1.5)indices.push(a,b,c);
  }
  if(indices.length>start)subset.addGroup(start,indices.length-start,group.materialIndex);
 }
 if(!indices.length)return null;
 for(const [name,attribute] of Object.entries(geometry.attributes))subset.setAttribute(name,attribute);
 subset.setAttribute('sleeveRoot',new T.BufferAttribute(sleeveRoot,1));
 subset.setIndex(indices);return subset;
}

export function createGestureArms(scene){
 const cache=new Map(),geometries=new Map(),materials=new Map(),transform=new T.Matrix4(),pivot=V(),target=V(),rotation=Q();
 let active=null;
 // Lead the upper sleeve out of the bottom of the first-person frame. This
 // leaves the elbow, whole forearm and finger contact in the actual pose.
 function sleeveMaterial(source){
  if(!materials.has(source)){
   const copy=source.clone();
   copy.onBeforeCompile=function(shader,renderer){
    source.onBeforeCompile.call(this,shader,renderer);
    shader.vertexShader='attribute float sleeveRoot;\n'+shader.vertexShader.replace('#include <project_vertex>',
     '#include <project_vertex>\n mvPosition.y -= 0.52 * sleeveRoot; gl_Position = projectionMatrix * mvPosition;');
   };
   copy.customProgramCacheKey=()=>source.customProgramCacheKey()+'-gesture-sleeve';
   materials.set(source,copy);
  }
  return materials.get(source);
 }
 const viewMaterial=material=>Array.isArray(material)?material.map(sleeveMaterial):sleeveMaterial(material);
 function partsFor(actor){
  const parts=[];
  actor.group.traverse(source=>{
   if(!source.isSkinnedMesh)return;
   if(!geometries.has(source.geometry))geometries.set(source.geometry,armGeometry(source));
   const geometry=geometries.get(source.geometry);if(!geometry)return;
   const view=new T.SkinnedMesh(geometry,viewMaterial(source.material));
   view.bindMode='detached';view.bind(source.skeleton,source.bindMatrix);
   view.matrixAutoUpdate=false;view.frustumCulled=false;scene.add(view);
   view.onBeforeRender=()=>view.bindMatrixInverse.copy(source.bindMatrixInverse);
   parts.push({source,view,originalMaterial:source.material});
  });
  cache.set(actor,parts);return parts;
 }
 return {
  show(actor,anchor,action){
   if(active!==actor){
    for(const p of cache.get(active)||[])p.view.visible=false;
    active=actor;
   }
   if(!actor?.bones?.LeftArm||!actor.bones.RightArm)return false;
   const parts=cache.get(actor)||partsFor(actor);if(!parts.length)return false;
   actor.group.updateWorldMatrix(true,true);
   pivot.copy(actor.bones.LeftArm.getWorldPosition(V())).lerp(actor.bones.RightArm.getWorldPosition(V()),.5);
   // Place the gesture at chest height. A little extra reach keeps the
   // down-pointing fingers and the dancer's forward hand inside the view.
   const crossed=action==='cross';
   target.copy(anchor.localToWorld(V(0,crossed?-.18:-.11,crossed?-.35:-.50)));
   rotation.copy(anchor.getWorldQuaternion(Q())).multiply(Q().setFromAxisAngle(V(0,1,0),Math.PI)).multiply(actor.group.getWorldQuaternion(Q()).invert());
   transform.makeRotationFromQuaternion(rotation).setPosition(target.sub(pivot.applyQuaternion(rotation)));
   for(const part of parts){
    const {source,view}=part;
    if(part.originalMaterial!==source.material){part.originalMaterial=source.material;view.material=viewMaterial(source.material);}
    source.updateMatrixWorld(true);view.matrix.multiplyMatrices(transform,source.matrixWorld);
    view.matrixWorldNeedsUpdate=true;view.visible=true;
   }
   return true;
  },
  dispose(){
   for(const parts of cache.values())for(const {view} of parts)scene.remove(view);
   for(const geometry of geometries.values())geometry?.dispose();
   for(const material of materials.values())material.dispose();
   cache.clear();geometries.clear();materials.clear();
  }
 };
}
