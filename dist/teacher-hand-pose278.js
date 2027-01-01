import {Box3, MathUtils, Matrix4, Quaternion, Vector3} from './vendor/three.module.js';

// The collar and the camera of a carried student use the same display offset.
// Coordinates in the network snapshot still describe the collision capsule.
export const CARRY_LIFT=.79;
export function placeCarriedStudent(position,yaw){
 const c=Math.cos(yaw),s=Math.sin(yaw);
 position.x+=-.115*c+.18*s;
 position.z+=.115*s+.18*c;
 return position;
}
export function collarPoint(neck,yaw){
 return neck.getWorldPosition(new Vector3()).add(new Vector3(.15*Math.sin(yaw),-.050,.15*Math.cos(yaw)));
}

// Static batching may discard mesh names. The writing material belongs to
// the front sheet only, including the shorter outdoor and bus boards.
export function createBoardTracker(scene,ink){
 let previous,plane=null;
 return function surface(map){
  if(previous===map)return plane;
  previous=map;plane=null;
  scene.traverseVisible(o=>{
   if(plane||!o.isMesh||o.material!==ink)return;
   o.updateWorldMatrix(true,false);
   const {min,max}=new Box3().setFromObject(o);
   if(max.y-min.y<.3)return;
   if(max.x-min.x<=.05&&max.z-min.z>=.3){
    plane={left:min.z,right:max.z,bottom:min.y,top:max.y,x:(min.x+max.x)/2};
    return;
   }
   if(max.z-min.z>.05||max.x-min.x<.3)return;
   plane={left:min.x,right:max.x,bottom:min.y,top:max.y,z:(min.z+max.z)/2};
  });
  return plane;
 };
}

// Only the rendered stance takes the last step towards the writing surface.
// This keeps a short arm in reach without stretching the palm or the chalk.
export function faceBoard(root,plane,yaw){
 if(plane.x!=null){
  const facing=Math.sin(yaw)<0?-1:1;
  root.rotation.y=facing*Math.PI/2;
  root.position.z=MathUtils.clamp(root.position.z,plane.left+.38,plane.right-.38);
  root.position.x=plane.x-facing*BOARD_REACH;
  return;
 }
 const facing=Math.cos(yaw)<0?-1:1;
 root.rotation.y=facing<0?Math.PI:0;
 root.position.x=MathUtils.clamp(root.position.x,plane.left+.38,plane.right-.38);
 root.position.z=plane.z-facing*BOARD_REACH;
}
const BOARD_REACH=.623;
// Same mount in the throwing grip and the writing grip. The cylinder's
// exposed end runs along +Y before it is seated between the fingers.
export const CHALK_AXIS=Object.freeze(new Vector3(-.72,.69,0).normalize());
// [seconds, lateral travel, height change, distance off the board] in metres.
// Short horizontal and vertical strokes, lift to move across, then a diagonal.
const strokes=[
 [0,-.086,.016,.002],[.17,.002,.025,.002],[.25,-.037,.049,.026],
 [.30,-.036,.050,.002],[.49,-.035,-.048,.002],[.56,-.028,-.036,.021],
 [.66,.043,.044,.024],[.70,.043,.044,.002],[.86,.013,-.034,.002],
 [.94,.043,.004,.016],[.98,.043,.004,.002],[1.15,.091,-.045,.002],
 [1.24,.085,-.044,.034],[1.41,-.082,.017,.034],[1.46,-.086,.016,.002]
];
export function chalkStroke(time,plane,rootY){
 const phase=MathUtils.euclideanModulo(time,strokes[strokes.length-1][0]);
 let i=1;while(i<strokes.length-1&&strokes[i][0]<phase)i++;
 const a=strokes[i-1],b=strokes[i],mix=MathUtils.smoothstep(phase,a[0],b[0]);
 const x=MathUtils.lerp(a[1],b[1],mix),y=MathUtils.lerp(a[2],b[2],mix);
 const height=plane?MathUtils.clamp(1.848,plane.bottom-rootY+.08,plane.top-rootY-.08):1.848;
 const tip=new Vector3(-.161+x,height+y,BOARD_REACH-MathUtils.lerp(a[3],b[3],mix));
 // The back of the hand faces the writer. Rock the wrist a little with
 // each change of direction instead of rotating the whole forearm as one.
 // The wrist leads into the next mark while the tip is off the slate.
 const lift=MathUtils.smoothstep(MathUtils.lerp(a[3],b[3],mix),.002,.034);
 const tilt=1.27+y*1.05-.085*lift,turn=-.34+x*1.32+.065*lift;
 const along=new Vector3(0,Math.sin(tilt),Math.cos(tilt));
 const dorsal=new Vector3(0,Math.cos(tilt),-Math.sin(tilt));
 const across=new Vector3().crossVectors(along,dorsal);
 const frame=new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(across,along,dorsal));
 frame.premultiply(new Quaternion().setFromAxisAngle(new Vector3(0,1,0),turn));
 // +Z faces the slate. Turn the whole grip, leaving the pinch intact.
 // The contact solver positions the wrist from this final orientation.
 const direction=new Vector3(.62+x*.48,.17+y*.65+.055*lift,1).normalize();
 const grip=CHALK_AXIS.clone().applyQuaternion(frame);
 frame.premultiply(new Quaternion().setFromUnitVectors(grip,direction));
 frame.premultiply(new Quaternion().setFromAxisAngle(direction,-1.705));
 return {tip,frame};
}

// Keep the authored first-person grip, including its prop offsets. Project
// the real tip along the eye ray onto the independent hand render pass.
export function alignChalkInView(palm,prop,worldChalk,camera,board=null,progress=0){
 // The hand pass has its own model axes and an authored prop mount.
 // Match the visible shaft first, then put the tip on the same camera ray.
 const shaft=mesh=>new Vector3().setFromMatrixColumn(mesh.matrixWorld,1).normalize();
 prop.updateWorldMatrix(true,false);
 worldChalk.updateWorldMatrix(true,false);
 const direction=shaft(worldChalk);
 if(board){
  // Roll the entire pinch out of the line of sight. The fingers
  // otherwise hide the exposed end when viewed from below.
  direction.x*=board.x==null?1.75:.47;
  direction.y+=.48;
  direction.z*=board.x==null?.47:1.75;
  direction.normalize();
 }
 const rotation=new Quaternion().setFromUnitVectors(shaft(prop),direction);
 const parent=palm.parent.getWorldQuaternion(new Quaternion());
 palm.quaternion.premultiply(parent.clone().invert().multiply(rotation).multiply(parent));
 const eye=camera.getWorldPosition(new Vector3());
 const ray=worldChalk.localToWorld(new Vector3(0,.055,0)).sub(eye);
 // In the first-person pass carry the short strokes along the upper
 // writing band. Use board coordinates, so the player can still look
 // away. The real board and the spectator skeleton never move with the HUD.
 if(board){
  const line=progress*4,phase=line%1;
  const across=MathUtils.smoothstep(phase,0,.82)-MathUtils.smoothstep(phase,.82,1);
  const side=board.x==null?'x':'z',facing=Math.sign(board.x==null?ray.z:-ray.x)||1;
  const offset=eye[side]+ray[side]-facing*(.014+.67*across);
  ray[side]=MathUtils.clamp(offset,board.left+.03,board.right-.03)-eye[side];
  const y=board.top-.38-.117*(1-Math.cos(line*Math.PI*2))+.045*Math.sin(line*12*Math.PI);
  ray.y=MathUtils.clamp(y,board.bottom+.08,board.top-.04)-eye.y;
 }
 ray.clampLength(0,board?.78:.66).add(eye);
 const delta=ray.sub(prop.localToWorld(new Vector3(0,.5,0)));
 palm.position.copy(palm.parent.worldToLocal(palm.getWorldPosition(new Vector3()).add(delta)));
 palm.updateWorldMatrix(false,true);
}

// In the teacher's hand pass, leave enough room to see the student's face
// and the gripping thumb together. Use body yaw so looking up/down still
// pans past the pair. The world pose remains available to every other view.
export function frameCarry(pupil,hand,anchor,camera,yaw,ordinary=false){
 const c=Math.cos(yaw),s=Math.sin(yaw);
 // In the standard teacher view the carried student hangs left of the
 // aim ray. Move only the hand-pass copy, never the world or hit capsule.
 const side=(ordinary?.171:.059)*Math.min(1,camera.aspect/1.25);
 const forward=ordinary?.80:.575;
 const offset=new Vector3(side*c+forward*s,ordinary?.178:.205,forward*c-side*s);
 const point=collarPoint(pupil.actor.bones.Neck,pupil.group.rotation.y).add(offset);
 const eye=camera.getWorldPosition(new Vector3());
 if(ordinary){
  // Keep the collar and the hand on one ray when taking a pupil from
  // a low seat. Only the carry pass follows the steep part of the pitch.
  const before=point.clone();
  point.applyMatrix4(camera.matrixWorldInverse);
  // Do not let a sharp downward look pull the pupil onto the near plane.
  point.z=Math.min(-1.44,point.z);
  const halfHeight=-point.z/camera.projectionMatrix.elements[5];
  point.y=MathUtils.clamp(point.y,-.225*halfHeight,-.04*halfHeight);
  point.applyMatrix4(camera.matrixWorld);
  offset.add(point.clone().sub(before));
 }
 const contact=point.sub(eye).clampLength(0,ordinary?.804:.865).add(eye);
 // Turn the thumb in over the seam. This roll is in body space, independent
 // of the player's look pitch and of the imported mesh's local axes.
 const roll=new Quaternion().setFromAxisAngle(new Vector3(s,0,c),ordinary?.10:.67);
 if(ordinary)roll.premultiply(new Quaternion().setFromAxisAngle(new Vector3(0,1,0),-.29));
 const parent=hand.parent.getWorldQuaternion(new Quaternion());
 hand.quaternion.premultiply(parent.clone().invert().multiply(roll).multiply(parent));
 const pad=new Vector3(ordinary?.014:0,ordinary?.1:.117,-.063).applyQuaternion(anchor.getWorldQuaternion(new Quaternion())).applyQuaternion(roll);
 hand.position.copy(hand.parent.worldToLocal(contact.sub(pad)));
 hand.updateWorldMatrix(false,true);
 return {group:pupil.group,offset};
}

export function stageCarry(view,pass){
 const {group,offset}=view,parent=group.parent,position=group.position.clone();
 pass.add(group);
 group.position.add(offset);
 return ()=>{
  parent.add(group);
  group.position.copy(position);
  group.updateWorldMatrix(true,true);
 };
}

// Only the negative-Y cut ends of the two teacher hand meshes are cuff.
// Keep the vertex positions and weights of the entire palm and fingers.
// Swap both the rim and the cap together; the ordinary idle/walk mesh stays intact.
export function createCarryCuff(hand,writing=false){
 // The new hand ends at its own short wrist, even during carry.
 if(hand.userData?.viewHand)return {set(){},dispose(){}};
 let enabled=false;
 const parts=[];
 function set(active){
  if(active===enabled)return;
  if(active&&!parts.length)hand.traverse(mesh=>{
   if(!mesh.isSkinnedMesh)return;
   const original=mesh.geometry,posed=original.clone(),p=posed.attributes.position;
   // In the writing pose the stock cut sits inside the frame. Continue
   // only the bare forearm behind the wrist, keeping the end cap intact.
   for(let i=0;i<p.count;i++){
    const y=p.getY(i);
    if(y<0)p.setY(i,writing?y-.245*MathUtils.smoothstep(-y,.045,.10):y*.26);
   }
   posed.computeBoundingBox();posed.computeBoundingSphere();
   parts.push({mesh,original,posed});
  });
  for(const {mesh,original,posed} of parts)mesh.geometry=active?posed:original;
  enabled=active;
 }
 return {set,dispose(){set(false);for(const {posed} of parts)posed.dispose();parts.length=0;}};
}
