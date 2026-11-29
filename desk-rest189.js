import {Vector3} from './vendor/three.module.js';
import {createSkinContact} from './skin-contact68.js';

// Furniture dimensions in metres relative to the seated actor's floor.
// The heel of each wrist lies beyond the near edge. The book and keyboard
// occupy the middle of the surface, leaving room for a hand on either side.
const school=Object.freeze({top:.875,wristZ:.416,spread:.26975});
const lab=Object.freeze({top:.8625,wristZ:.426,spread:.23725});
const office=Object.freeze({top:.985,wristZ:.488,spread:.1755});
export function deskRestSurface(map,officeChair=false){
 if(officeChair)return office;
 if(map==='computer')return lab;
 return ['classroom','night','tiered','exam','cafeteria','hotpot'].includes(map)?school:null;
}

// A resting finger usually keeps the same lowest vertex for many frames.
// Refit that contact if its joint turns, including on the way into the pose.
export function createDeskSkinSupport(root,side){
 let patches;
 const point=new Vector3(),up=new Vector3();
 return function lowest(){
  if(!patches){
   patches=[];
   root.traverse(mesh=>{
    if(!mesh.isSkinnedMesh)return;
    const {skinIndex,skinWeight}=mesh.geometry.attributes,byJoint=new Map();
    for(let i=0;i<skinIndex.count;i++){
     let channel=0;
     for(let k=1;k<4;k++)if(skinWeight.getComponent(i,k)>skinWeight.getComponent(i,channel))channel=k;
     const joint=skinIndex.getComponent(i,channel),bone=mesh.skeleton.bones[joint];
     if(!bone.name.replace(/^mixamorig[:_]?/,'').startsWith(side+'Hand'))continue;
     let patch=byJoint.get(joint);
     if(!patch){patch={mesh,bone,indices:[],direction:new Vector3(),sample:null};byJoint.set(joint,patch);patches.push(patch);}
     patch.indices.push(i);
    }
   });
  }
  let y=Infinity;
  for(const patch of patches){
   const e=patch.bone.matrixWorld.elements;
   up.set(e[1],e[5],e[9]).normalize();
   if(up.dot(patch.direction)<.999){
    patch.direction.copy(up);let index=patch.indices[0],bottom=Infinity;
    for(const i of patch.indices){
     const height=patch.mesh.getVertexPosition(i,point).applyMatrix4(patch.mesh.matrixWorld).y;
     if(height<bottom){bottom=height;index=i;}
    }
    patch.sample=createSkinContact(patch.mesh,index);
   }
   y=Math.min(y,patch.sample(point).y);
  }
  return y;
 };
}
