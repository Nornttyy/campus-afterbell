import * as T from './vendor/three.module.js';
import {attacks} from './teacher-attacks129.js?v=campus-334&rev=378';
import {GLTFLoader} from './vendor/addons/loaders/GLTFLoader.js';
import {TEACHER_PROPORTIONS} from './teacher-proportions73.js?v=campus-83&rev=372';

import {cloneCharacter} from './clone-character57.js?v=campus-83';
import {prepareCast300} from './cast300.js?v=campus-334&rev=378';
let template;

// Both exports use the same bone axes. Keep each one's rest lengths and copy
// only the motion on top of them, including the final chalk / collar IK pose.
function teacherPosePairs(source,body){
 const skin=source.getObjectsByProperty('isSkinnedMesh',true)[0].skeleton,bones=new Map();
 skin.bones.forEach((bone,i)=>bones.set(bone.name,{bone,bind:skin.boneInverses[i].clone().invert()}));
 const pairs=[];
 body.updateMatrixWorld(true);
 body.traverse(dst=>{
  if(!dst.isBone)return;
  const entry=bones.get(dst.name);
  if(!entry)return;
  const parent=bones.get(dst.parent.name)?.bind||dst.parent.matrixWorld;
  const rest=parent.clone().invert().multiply(entry.bind);
  const offset=dst.position.clone().sub(new T.Vector3().setFromMatrixPosition(rest));
  pairs.push({src:entry.bone,dst,offset});
 });
 return pairs;
}

export function mountDoubao(group,onReady,alignAppearance){
 const male=group.children[0],rig={};
 let body,face,pairs,loading,failed=false;
 function prepare(){
  if(loading)return loading;
  failed=false;
  template??=new GLTFLoader().loadAsync(new URL('./assets/models/teacher-homeroom300.glb',import.meta.url).href).catch(error=>{template=null;throw error;});
  loading=template.then(asset=>{
   const clone=cloneCharacter(asset.scene);
   pairs=teacherPosePairs(male,clone);
   for(const {dst} of pairs)rig[dst.name.replace(/^mixamorig[:_]?/,'')]=dst;
   face=prepareCast300(clone);
   clone.scale.multiplyScalar(TEACHER_PROPORTIONS.height/TEACHER_PROPORTIONS.sourceHeight);
   clone.traverse(o=>{if(o.isSkinnedMesh){o.frustumCulled=false;o.castShadow=true;}});
   clone.visible=false;
   group.add(clone);
   onReady?.(clone);
   body=clone;
   return body;
  }).catch(error=>{loading=null;failed=true;throw error;});
  return loading;
 }
 function update({teacher:t},dt=0){
  const wanted=t.appearance==='doubao'||t.variant==='doubao';
  if(wanted&&!loading&&!failed)prepare().catch(error=>console.error('豆包老师模型加载失败',error));
  group.userData.teacherAppearance=wanted&&body?'doubao':'male';
  if(!body)return;
  male.visible=!wanted;body.visible=wanted;
  if(!wanted)return;
  for(const {src,dst,offset} of pairs){
   dst.position.copy(src.position).add(offset);
   dst.quaternion.copy(src.quaternion);
   dst.scale.copy(src.scale);
  }
  face.update({stunned:t.phase==='stunned',inkLeft:t.inkLeft},dt);
  alignAppearance?.(rig,t.carriedId!=null&&t.phase!=='stunned');
 }
 update.prepare=prepare;
 return update;
}

// Rounded leading edge and a translucent swept tail. The crown rises above
// the sheet, keeping its silhouette readable even looking directly along it.
function waveGeometry(vertical){
 const vertices=[],uv=[],indices=[];
 const section=[[0,0],[.075,.066],[.22,.052],[.52,.018],[1,0],[.42,-.025],[.09,-.055],[0,0]];
 for(let i=0;i<=40;i++){
  const x=i/20-1,taper=Math.pow(Math.max(0,1-x*x),.72);
  for(let j=0;j<section.length;j++){
   const [trail,h]=section[j];
   if(vertical){
    // The upright blade has a straight spine and pointed ends in its own plane.
    const width=1-Math.abs(x);
    vertices.push(h*width,x,(.06-.37*trail)*width);
   }else vertices.push(x,(.26-.18*trail)*(1-x*x)+h*taper,.59*(1-x*x)-.46*trail*taper);
   uv.push(trail,x);
   if(i&&j){const n=i*section.length+j,k=n-section.length;indices.push(k-1,k,n,k-1,n,n-1);}
  }
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(indices);return g;
}
function waveMaterial(){
 return new T.ShaderMaterial({side:T.DoubleSide,transparent:true,depthWrite:false,uniforms:{strength:{value:1}},
  vertexShader:`varying vec2 edge;void main(){edge=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec2 edge;uniform float strength;void main(){
   float coverage=(1.-smoothstep(.16,1.,edge.x))*(1.-smoothstep(.83,1.,abs(edge.y)));
   gl_FragColor=vec4(vec3(1.0),coverage*strength);
   #include <colorspace_fragment>
  }`});
}
export function teacherProjectiles(parent){
 const waves={vertical:waveGeometry(true),horizontal:waveGeometry(false)};
 const felt=new T.MeshStandardMaterial({color:0x454648}),wood=new T.MeshStandardMaterial({color:0xdca96b});
 const block=new T.BoxGeometry(.22,.075,.12),chalk=new T.CylinderGeometry(.012,.012,.11,8),white=new T.MeshStandardMaterial({color:0xfff9e7});
 const pools=new Map(),up=new T.Vector3(0,1,0),velocity=new T.Vector3();
 return entries=>{
  const used=new Map();
  for(const c of entries){
   if(c.windup>0||c.dead)continue;
   const kind=c.kind||'chalk',n=used.get(kind)||0;used.set(kind,n+1);
   if(!pools.has(kind))pools.set(kind,[]);
   const pool=pools.get(kind);let m=pool[n];
   if(!m){
    if(kind==='eraser'){m=new T.Mesh(block,felt);const lid=new T.Mesh(block,wood);lid.position.y=.046;lid.scale.y=.30;m.add(lid);}
    else if(kind==='chalk')m=new T.Mesh(chalk,white);
    else{m=new T.Group();const arc=new T.Mesh(waves[kind],waveMaterial());m.add(arc);}
    parent.add(m);pool[n]=m;
   }
   m.visible=true;m.position.set(c.x,c.y,c.z);
   if(kind==='chalk')m.quaternion.setFromUnitVectors(up,velocity.set(c.vx,c.vy,c.vz).normalize());
   else if(kind==='eraser')m.rotation.set(c.age*9,c.yaw,c.age*4);
   else{
    const vertical=kind==='vertical',spec=attacks[kind];
    const arc=m.children[0];
    m.rotation.y=c.yaw;
    arc.position.y=.22;
    arc.rotation.z=vertical?0:.085;
    arc.rotation.x=vertical?0:-.18;
    arc.scale.set(vertical?1:spec.width,vertical?spec.height:1,.8);
    arc.material.uniforms.strength.value=.98*(1-T.MathUtils.smoothstep(c.fadeAge??0,0,spec.fade));
   }
  }
  for(const [kind,pool] of pools)for(let i=used.get(kind)||0;i<pool.length;i++)pool[i].visible=false;
 };
}
