import * as T from './vendor/three.module.js';

// The teacher GLB has two complete arm islands under the short sleeves.
// Keep their authored joint weights, elbow rings, palm creases and skin tint.
// The new joints use the same bind coordinates, with X pointing down the bone.
function build(actor,body){
 const src=body.geometry,rig=body.skeleton,spine=actor.bones.Spine1;
 const root=new T.Group();
 root.name='Workshop lower shoulders';
 root.matrixAutoUpdate=false;
 root.matrix.copy(rig.boneInverses[rig.bones.indexOf(spine)]);
 const bones=[],inverses=[],indices=new Map(),limbs=[];
 const position=[],color=[],skin=[],weight=[],mask=[],faces=[];
 const addJoint=(bone,parent,origin)=>{
  const index=rig.bones.indexOf(bone);
  const p=new T.Vector3().setFromMatrixPosition(rig.boneInverses[index].clone().invert());
  const joint=new T.Bone();
  joint.name='WorkshopLower'+bone.name.replace(/^mixamorig[:_]?/,'');
  joint.position.copy(p).sub(origin);
  parent.add(joint);
  indices.set(index,bones.length);
  bones.push(joint);
  inverses.push(new T.Matrix4().makeTranslation(-p.x,-p.y,-p.z));
  for(const child of bone.children)if(child.isBone&&rig.bones.includes(child))addJoint(child,joint,p);
  return joint;
 };
 for(const [side,s] of [['Left',1],['Right',-1]]){
  const upper=addJoint(actor.bones[side+'Arm'],root,new T.Vector3());
  const at=suffix=>indices.get(rig.bones.indexOf(actor.bones[side+suffix]));
  const joint=suffix=>bones[at(suffix)];
  const fingers=[];
  for(const [name,curl] of [['Index',.33],['Middle',.48],['Pinky',.64]]){
   for(let n=1;n<=3;n++)fingers.push({bone:joint('Hand'+name+n),angle:-s*curl*[.76,.93,.54][n-1]});
  }
  limbs.push({s,upper,fore:joint('ForeArm'),wrist:joint('Hand'),twist:joint('ForeArmTwist'),
   original:actor.bones[side+'ForeArm'],fingers});
  // A closed sleeve cap nests inside the shirt. Turn the cuff back into
  // the cloth, so the shaded lining is visible from below and from behind.
  const rings=[[-.08,0,.55],[-.044,.056,.78],[-.009,.072,.91],
   [.044,.074,.97],[.117,.069,.96],[.139,.070,.93],[.143,.071,1],
   [.154,.071,.98],[.156,.067,.87],[.154,.064,.72],[.109,.050,.56],[.103,0,.48]];
  const steps=16;
  for(const [j,[x,r,k]] of rings.entries()){
   const base=position.length/3;
   for(let i=0;i<steps;i++){
    const a=i*Math.PI*2/steps,y=Math.cos(a),z=Math.sin(a);
    const shade=k*(1+.045*y+.027*Math.cos(3*a+.4));
    position.push(upper.position.x+s*x,upper.position.y+r*y,r*z);
    color.push(.785*shade,.753*shade,.675*shade);
    skin.push(at('Arm'),0,0,0);weight.push(1,0,0,0);mask.push(0);
    if(!j)continue;
    const a0=base-steps+i,a1=base-steps+(i+1)%steps;
    const u=s>0?a0:a1,v=s>0?a1:a0;
    faces.push(u,v,u+steps,v,v+steps,u+steps);
   }
  }
 }
 const {position:p,color:c,skinIndex:b,skinWeight:w,castSkin}=src.attributes;
 const dest=new Map();
 for(let i=0;i<p.count;i++){
  if(!castSkin.getX(i)||Math.abs(p.getX(i))<.3)continue;
  dest.set(i,position.length/3);
  position.push(p.getX(i),p.getY(i),p.getZ(i));
  color.push(c.getX(i),c.getY(i),c.getZ(i));mask.push(1);
  for(let k=0;k<4;k++){
   skin.push(indices.get(b.getComponent(i,k))??0);
   weight.push(w.getComponent(i,k));
  }
 }
 const index=src.index.array;
 for(let i=0;i<index.length;i+=3){
  const a=dest.get(index[i]),b=dest.get(index[i+1]),c=dest.get(index[i+2]);
  if(a!==undefined&&b!==undefined&&c!==undefined)faces.push(a,b,c);
 }
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(position,3));
 geo.setAttribute('color',new T.Float32BufferAttribute(color,3));
 geo.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(mask.length*2),2));
 geo.setAttribute('castSkin',new T.Uint8BufferAttribute(mask,1));
 geo.setAttribute('skinIndex',new T.Uint16BufferAttribute(skin,4));
 geo.setAttribute('skinWeight',new T.Float32BufferAttribute(weight,4));
 geo.setIndex(faces);
 geo.computeVertexNormals();
 const mesh=new T.SkinnedMesh(geo,body.material);
 mesh.name='Workshop lower arms';
 mesh.bind(new T.Skeleton(bones,inverses),body.bindMatrix);
 mesh.frustumCulled=false;
 mesh.castShadow=body.castShadow;
 mesh.receiveShadow=body.receiveShadow;
 mesh.userData.characterSurface=true;
 spine.add(root);body.add(mesh);
 const toChest=new T.Matrix4(),elbow=new T.Vector3(),bend=new T.Quaternion(),angles=new T.Euler();
 function update(time){
  root.updateWorldMatrix(true,false);
  toChest.copy(root.matrixWorld).invert();
  for(const {s,upper,fore,wrist,twist,original,fingers} of limbs){
   // Follow the ribcage, yielding behind a swinging upper arm. All
   // angles are absolute, including on a paused or rewound animation.
   elbow.setFromMatrixPosition(original.matrixWorld).applyMatrix4(toChest);
   const swing=T.MathUtils.clamp(-elbow.z*6,-1,1);
   const back=Math.max(0,swing);
   const reach=T.MathUtils.smoothstep(Math.abs(elbow.x),.28,.39);
   const breath=Math.sin(time*2.45+s*.52);
   upper.position.set(.17*s,1.099+.003*breath,-.108-.04*back);
   upper.rotation.set(0,s*(.48+.44*back+.04*breath),-s*(.595+.049*breath-.04*reach),'YZX');
   bend.setFromEuler(angles.set(0,-s*(.99-.19*swing-.24*reach),s*(.32-.43*reach+.14*swing+.09*breath),'YZX'));
   fore.quaternion.copy(upper.quaternion).invert().multiply(bend);
   twist.rotation.x=-.40*s;
   wrist.rotation.set(-.79*s,-.22*s,s*(.08+.09*breath),'YXZ');
   for(const {bone,angle} of fingers)bone.rotation.z=angle*(1+.15*breath+.27*reach);
  }
  root.updateWorldMatrix(false,true);
 }
 return {update,dispose(){
  root.removeFromParent();mesh.removeFromParent();
  mesh.skeleton.dispose();geo.dispose();
 }};
}

export function createWorkshopArms(actor){
 let pair;
 // Unmount fully on mode changes, including from actor bounds queries.
 function dispose(){pair?.dispose();pair=null;}
 return {
  setEnabled(on){
   if(!on)return dispose();
   if(pair)return;
   const body=actor.group.getObjectByName('teacher-male300');
   if(!body?.isSkinnedMesh||!body.geometry.hasAttribute('castSkin')||!actor.bones?.Spine1)return;
   pair=build(actor,body);pair.update(0);
  },
  update(time){pair?.update(time);},
  dispose
 };
}
