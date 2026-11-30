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
// Palm-space corrections measured on the source finger pads. The rigid tray
// has one grip for every topping; individual cooked pieces have different rims.
const trayGrip=[0.00017, 0.00049, -0.00167];
const biteGrips={
 beef:[-0.00419, -0.01506, 0.00898],
 cabbage:[-0.02506, -0.00793, -0.03324],
 meatball:[-0.00939, -0.01677, 0.02449],
 lotus:[-0.01585, -0.00291, 0.0008],
 luncheon:[-0.00054, -0.0063, -0.01049],
 shiitake:[-0.02097, -0.03659, -0.02974],
};
export function setHeldDish(group,dish){
 setDish(group,dish);
 const anchor=group.userData.foodStyle==='plate'?trayGrip:biteGrips[group.userData.dish];
 group.children[0].position.fromArray(anchor);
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
