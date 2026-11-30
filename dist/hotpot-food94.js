import {oldEnvelopes,servingMeshOffset} from './serving-pose206.js?v=campus-206&rev=206';
import * as T from './vendor/three.module.js';
import {dishMeshes} from './hotpot-mesh199.js?v=campus-199&rev=199';

export const dishLabels={beef:'肥牛',cabbage:'白菜',meatball:'牛肉丸',lotus:'藕片',luncheon:'午餐肉',shiitake:'香菇'};
const fallback={plate:0x4b4847,beef:0xdf7d76,cabbage:0xaad771,meatball:0xe0c4a0,lotus:0xf3dacb,luncheon:0xe3a99c,shiitake:0x9d704c};
const geometries=new Map(),materials=new Map(),prototypes=new Map();
const finishes={
 raw:{file:'hotpot-raw200.webp',texture:null},
 cooked:{file:'hotpot-mala200.webp',texture:null}
};
function material(kind,cooked){
 const key=kind+(cooked?'-cooked':'');
 if(materials.has(key))return materials.get(key);
 const finish=cooked?finishes.cooked:finishes.raw;
 const mat=new T.MeshStandardMaterial({color:cooked?0xc98959:fallback[kind],roughness:kind==='plate'?.59:cooked?.48:.82});
 mat.userData.finish=cooked?'cooked':'raw';
 function attach(){mat.map=finish.texture;mat.color.setHex(0xffffff);mat.needsUpdate=true;}
 if(finish.texture)attach();
 else mat.onBeforeRender=()=>{
  if(finish.loading||Date.now()<(finish.retryAt||0)||typeof document==='undefined')return;
  finish.loading=true;
  new T.TextureLoader().load(new URL('./assets/materials/'+finish.file,import.meta.url).href,texture=>{
   texture.colorSpace=T.SRGBColorSpace;finish.texture=texture;
   for(const m of materials.values())if(finishes[m.userData.finish]===finish){m.map=texture;m.color.setHex(0xffffff);m.needsUpdate=true;m.onBeforeRender=()=>{};}
  },undefined,()=>{finish.loading=false;finish.retryAt=Date.now()+30000;});
 };
 materials.set(key,mat);return mat;
}
function geometry(kind){
 if(geometries.has(kind))return geometries.get(kind);
 const [position,normal,uv,index]=dishMeshes[kind].map(s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer);
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.BufferAttribute(Float32Array.from(new Int16Array(position),v=>v/100000),3));
 geo.setAttribute('normal',new T.BufferAttribute(new Int8Array(normal),3,true));
 geo.setAttribute('uv',new T.BufferAttribute(new Uint16Array(uv),2,true));
 geo.setIndex(new T.BufferAttribute(new Uint16Array(index),1));
 geo.computeBoundingBox();geo.computeBoundingSphere();geometries.set(kind,geo);return geo;
}
// Positions describe individual pieces resting inside the same shallow serving tray.
const portions={
 beef:[[-.028,0,0,0],[.028,0,0,0],[0,.038,0,0]],
 cabbage:[[-.012,0,-.026,1.44],[0,.004,0,1.55],[.014,.008,.026,1.69]],
 meatball:[[-.043,0,-.004,0],[.043,0,.004,2.1]],
 lotus:[[-.044,0,-.01,-.18],[0,.005,.005,.68],[.044,.010,-.004,1.51]],
 luncheon:[[0,0,0,.025]],
 shiitake:[[-.041,0,-.030,-.4],[-.020,0,.029,2.15],[.051,0,.006,.75]]
};
function prototype(dish,style){
 const key=style+'-'+dish;
 if(prototypes.has(key))return prototypes.get(key);
 const group=new T.Group();
 if(style==='plate'){
  const tray=new T.Mesh(geometry('plate'),material('plate',false));tray.name='serving-tray';group.add(tray);
  for(const [x,y,z,yaw] of portions[dish]){
   const food=new T.Mesh(geometry(dish),material(dish,false));
   food.position.set(x,y+.0055,z);food.rotation.y=yaw;group.add(food);
  }
 }else{
  group.add(new T.Mesh(geometry(dish),material(dish,style==='cooked')));
 }
 prototypes.set(key,group);return group;
}
// Fit the replacement mesh inside the original editor model's footprint.
const heldFits=new Map();
export function setHeldDish(group,dish,variant='view'){
 setDish(group,dish);
 const plate=group.userData.foodStyle==='plate',id=(plate?'hotpotPlate-':'hotpotBite-')+group.userData.dish;
 const mesh=group.children[0];
 if(mesh.userData.fittedServing===id)return;
 let fit=heldFits.get(id);
 if(!fit){
  const [center,size]=oldEnvelopes[id],source=plate?mesh.children[0]:mesh;
  const box=new T.Box3().setFromObject(source.clone(true),true);
  const dims=box.getSize(new T.Vector3()),turn=!plate&&((dims.x>dims.z)!==(size[0]>size[2]))?Math.PI/2:0;
  const scale=Math.max(size[0],size[2])/Math.max(dims.x,dims.z);
  const rotation=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),turn);
  const position=new T.Vector3().fromArray(center).sub(box.getCenter(new T.Vector3()).applyQuaternion(rotation).multiplyScalar(scale));
  fit={position,rotation,scale};heldFits.set(id,fit);
 }
 mesh.position.fromArray(servingMeshOffset[variant]?.[id]??servingMeshOffset.view[id]).add(fit.position);mesh.quaternion.copy(fit.rotation);mesh.scale.setScalar(fit.scale);mesh.userData.fittedServing=id;
}
export function hotpotFood(style,dish='beef'){
 const g=new T.Group();setDish(g,dish,style);return g;
}
export function setDish(g,dish,style=g?.userData.foodStyle){
 if(!style||!g)return;
 if(!Object.hasOwn(dishLabels,dish))dish='beef';
 if(g.userData.dish===dish&&g.userData.foodStyle===style)return;
 g.clear();g.add(prototype(dish,style).clone(true));g.userData.foodStyle=style;g.userData.dish=dish;
}
