import * as T from './vendor/three.module.js';

// Lower-face profiles in metres on the four authored rest-pose meshes.
// The curve below the ears was fitted in frontal and three-quarter game views.
const profiles = {
 boy:{
  bottom:1.175,top:1.356,halfWidth:.205,front:.215,jawOffset:.004,chinDrop:.018,
  mouthY:1.289,mouthWidth:.058,mouthHeight:.026,mouthFlatten:.45,noseY:1.355,noseZ:.240,noseDepth:.009
 },
 girl:{
  bottom:1.192,top:1.350,halfWidth:.203,front:.195,jawOffset:-.007,chinDrop:.018,
  mouthY:1.294,mouthWidth:.048,mouthHeight:.020,mouthFlatten:.28,noseY:1.353,noseZ:.216,noseDepth:.004
 },
 ponytail:{
  bottom:1.145,top:1.309,halfWidth:.200,front:.184,jawOffset:-.004,chinDrop:.019,
  mouthY:1.255,mouthWidth:.052,mouthHeight:.021,mouthFlatten:.22,noseY:1.299,noseZ:.205,noseDepth:.004
 },
 glasses:{
  bottom:1.151,top:1.338,halfWidth:.221,front:.254,jawOffset:.008,chinDrop:.015,
  mouthY:1.264,mouthWidth:.065,mouthHeight:.025,mouthFlatten:.18,noseY:1.344,noseZ:.287,noseDepth:.015
 }
};
const smooth=(a,b,x)=>{const t=T.MathUtils.clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);};
const cache=new WeakMap();
// Side profiles of the bare cheek descend from z=.275 below the glasses
// to .263 below the bridge. Blend the central patch into that same surface.
function spectacleCheek(x,y,z){
 const face=smooth(.235,.251,z);
 const width=.055-.015*smooth(1.37,1.403,y);
 return face*(1-smooth(width-.016,width,Math.abs(x)))*smooth(1.305,1.337,y)*(1-smooth(1.400,1.414,y));
}

export function sculptStudentFace(point,variant,target=new T.Vector3(),headWeight=1){
 const s=profiles[variant];target.copy(point);if(!s)return target;
 const {x,y,z}=point,ax=Math.abs(x);
 // Limit this sculpt to the lower front of the head. In particular the side
 // hair of the girls and the separate spectacle frame must not be inflated.
 const lower=smooth(s.bottom-.006,s.bottom+.040,y)*(1-smooth(s.top-.040,s.top,y));
 const front=smooth(.045,.105,z)*(1-smooth(s.halfWidth+.012,s.halfWidth+.048,ax));
 const jaw=lower*front;
 const side=smooth(.035,.155,ax);
 // The cheek is widest level with the mouth. Taper back to the neck
 // before reaching the ear, leaving the original socket and fringe alone.
 const jawTurn=(1-smooth(s.mouthY-.067,s.mouthY+.013,y))*lower*front;
 // Carry more of the cheek around the lower jaw on the two zipped
 // variants. Keep the turn continuous as the profile approaches the chin.
 const taper=variant==='girl'||variant==='ponytail'?.004:.009;
 target.x+=Math.sign(x)*side*(s.jawOffset*jaw-taper*jawTurn);
 target.y+=.007*side*jawTurn;
 // Carry the mouth and chin together. Ease the drop away towards the ears
 // and beneath the chin where the face turns into the neck.
 const chin=smooth(s.bottom-.045,s.bottom+.006,y)*
  (1-smooth(s.mouthY-.050,s.top,y))*(1-.68*smooth(.035,s.halfWidth,ax));
 target.y-=s.chinDrop*front*chin;
 // Compress the rounded cheek profile into a broader front plane. Never
 // clamp depth: that creates a visible ridge at the lip and the side of jaw.
 target.z+=(s.front-z)*.64*smooth(s.front-.045,s.front+.012,z)*jaw;
 const mouth=(1-smooth(.48,1,Math.hypot(x/s.mouthWidth,(y-s.mouthY)/s.mouthHeight)))*smooth(s.front-.035,s.front,z);
 target.y-=(y-s.mouthY)*s.mouthFlatten*mouth;
 if(variant==='glasses'){
  const cheek=.269-.145*(y-1.346)-.68*x*x-.006*smooth(1.374,1.405,y);
  target.z=T.MathUtils.lerp(target.z,cheek,spectacleCheek(x,y,z));
 }else{
  const nose=(1-smooth(.25,1,Math.hypot(x/.031,(y-s.noseY)/.026)))*smooth(s.noseZ-.006,s.noseZ+.012,z);
  target.z-=s.noseDepth*nose;
 }
 if(headWeight<1)target.set(x+(target.x-x)*headWeight,y+(target.y-y)*headWeight,z+(target.z-z)*headWeight);
 return target;
}

function prepare(geometry,rest,variant,headJoint){
 const copy=geometry.clone(),p=copy.attributes.position,n=copy.attributes.normal,occlusion=copy.attributes.campusOcclusion;
 const local=rest.clone().invert(),toRestNormal=new T.Matrix3().getNormalMatrix(rest),toLocalNormal=new T.Matrix3().getNormalMatrix(local);
 const point=new T.Vector3(),next=new T.Vector3(),normal=new T.Vector3(),columns=[new T.Vector3(),new T.Vector3(),new T.Vector3()];
 const jacobian=new T.Matrix3(),inverseTranspose=new T.Matrix3(),epsilon=.0001,changedIndices=[];let changed=0,maxDisplacement=0;
 const [hairStart,hairEnd]=geometry.userData.bobVertexRange??[0,0];
 const {skinIndex,skinWeight}=geometry.attributes;
 for(let i=0;i<p.count;i++){
  if(i>=hairStart&&i<hairEnd)continue;
  // The shirt collar and the underside of the chin overlap in bind space.
  // The neck-to-head skin weights distinguish them even when the student nods.
  let headWeight=0;
  for(let j=0;j<4;j++)if(skinIndex.getComponent(i,j)===headJoint)headWeight+=skinWeight.getComponent(i,j);
  headWeight=smooth(.32,.75,headWeight);
  if(!headWeight)continue;
  point.fromBufferAttribute(p,i).applyMatrix4(rest);sculptStudentFace(point,variant,next,headWeight);
  const displacement=point.distanceTo(next);if(displacement<1e-8)continue;
  changed++;changedIndices.push(i);maxDisplacement=Math.max(maxDisplacement,displacement);
  if(n){
   // Transform the authored normal by the sculpt's Jacobian; this preserves
   // smoothing across UV seams instead of recomputing hard seam normals.
   for(let axis=0;axis<3;axis++){
    const a=point.clone(),b=point.clone();a.setComponent(axis,a.getComponent(axis)+epsilon);b.setComponent(axis,b.getComponent(axis)-epsilon);
    sculptStudentFace(a,variant,a,headWeight);sculptStudentFace(b,variant,b,headWeight);columns[axis].subVectors(a,b).multiplyScalar(.5/epsilon);
   }
   jacobian.set(columns[0].x,columns[1].x,columns[2].x,columns[0].y,columns[1].y,columns[2].y,columns[0].z,columns[1].z,columns[2].z);
   inverseTranspose.copy(jacobian).invert().transpose();normal.fromBufferAttribute(n,i).applyMatrix3(toRestNormal).normalize().applyMatrix3(inverseTranspose).normalize();
   // A single soft plane spans the cheek. Preserve the turn under the chin
   // and around the ear rather than lighting each reduced triangle separately.
   const lower=profiles[variant],ax=Math.abs(point.x);
   const bare=smooth(lower.bottom+.024,lower.bottom+.064,point.y)*
    (1-smooth(lower.top-.034,lower.top+.004,point.y))*
    smooth(.069,.137,point.z)*(1-smooth(.152,.218,ax));
   if(bare>0){
    const curvature=columns[0].set(4.5*point.x,3.9*(point.y-lower.top),1).normalize();
    normal.lerp(curvature,.87*bare).normalize();
    if(occlusion)occlusion.setX(i,T.MathUtils.lerp(occlusion.getX(i),.051+.083*(1-smooth(lower.bottom,lower.top,point.y)),.85*bare));
   }
   if(variant==='glasses'){
    const joined=spectacleCheek(point.x,point.y,point.z);
    if(joined>0){
     const t=T.MathUtils.clamp((point.y-1.374)/.031,0,1);
     normal.lerp(columns[0].set(1.36*point.x,.145+(.036/.031)*t*(1-t),1).normalize(),joined);
     // The old nose cast a baked ring onto the cheek, including the UV seam.
     if(occlusion){
      const shade=.064+.13*smooth(1.347,1.408,point.y);
      occlusion.setX(i,T.MathUtils.lerp(occlusion.getX(i),shade,joined));
     }
    }
   }
   normal.applyMatrix3(toLocalNormal).normalize();
   n.setXYZ(i,normal.x,normal.y,normal.z);
  }
  next.applyMatrix4(local);p.setXYZ(i,next.x,next.y,next.z);
 }
 copy.userData.studentFace75={variant,changedIndices};
 copy.computeBoundingBox();copy.computeBoundingSphere();
 return {geometry:copy,changed,maxDisplacement,refs:0};
}

export function createStudentFaceShape(model,{variant='boy',enabled=true}={}){
 const entries=[];let disposed=false;
 if(enabled&&profiles[variant]){
  model.updateWorldMatrix(true,true);
  model.traverse(mesh=>{
   if(!mesh.isSkinnedMesh)return;
   const headJoint=mesh.skeleton.bones.findIndex(bone=>/Head$/.test(bone.name));
   if(headJoint<0)return;
   const original=mesh.geometry,rest=mesh.matrixWorld.clone(),key=variant+':'+headJoint+':'+rest.elements.join(',');
   let variants=cache.get(original);if(!variants){variants=new Map();cache.set(original,variants);}
   let prepared=variants.get(key);if(!prepared){prepared=prepare(original,rest,variant,headJoint);variants.set(key,prepared);}
   prepared.refs++;mesh.geometry=prepared.geometry;entries.push({mesh,original,prepared,variants,key});
  });
 }
 return {
  diagnostics:()=>({enabled:entries.length>0,revision:255,changedVertices:entries.reduce((sum,e)=>sum+e.prepared.changed,0),maxDisplacement:Math.max(0,...entries.map(e=>e.prepared.maxDisplacement))}),
  dispose(){if(disposed)return;disposed=true;for(const e of entries){e.mesh.geometry=e.original;if(--e.prepared.refs===0){e.prepared.geometry.dispose();e.variants.delete(e.key);}}}
 };
}
