import * as T from './vendor/three.module.js';
import {GROUND_ITEM_ANCHOR} from './ground-item-size191.js?v=campus-274&rev=274';
import {coolerPoint,GROUND_ITEM_SCALE} from './field-items116.js?v=campus-337&rev=375';
import {createDeskItem,setWasteModel} from './game-actors.js?v=campus-334&rev=362';
import {restDeskItem} from './prop-assets.js?v=campus-83';
import {setDish} from './hotpot-food94.js?v=campus-94&rev=206';

function stockModel(kind,dish,onGround=false,scale=GROUND_ITEM_SCALE){
 const mesh=createDeskItem(kind);
 if(kind==='foodWaste'){setWasteModel(mesh,dish);kind=dish==='banana'?'bananaPeel':mesh.userData.wasteKind;}
 if(mesh.userData.foodStyle&&dish)setDish(mesh,dish);
 if(['gum','chips','noodles'].includes(kind))mesh.rotation.x=Math.PI/2;
 else if(!['plunger','burger','lunch','hotpotPlate','hotpotBite'].includes(kind))mesh.rotation.x=-Math.PI/2;
 if(onGround){
  mesh.scale.multiplyScalar(scale);
  if(kind==='plunger'&&scale===1){
   // Show the outside of the rubber bell, including the thin flared lip.
   const bell=mesh.children.find(o=>o.geometry?.type==='LatheGeometry');
   if(bell){
    bell.material=bell.material.clone();
    bell.material.side=T.DoubleSide;
    bell.material.color.set('#cb393c');
   }
  }
  mesh.updateMatrixWorld(true);
  const bounds=new T.Box3().setFromObject(mesh,true);
  mesh.position.x-=(bounds.min.x+bounds.max.x)/2;mesh.position.z-=(bounds.min.z+bounds.max.z)/2;
  mesh.position.y+=-GROUND_ITEM_ANCHOR-bounds.min.y;
 }else restDeskItem(mesh,-.075);
 mesh.updateMatrixWorld(true);
 return mesh;
}

export function looseItemView(scene,lightModel){
 const roots=new Map(),templates=new Map(),group=new T.Group();scene.add(group);
 return {
  get:id=>roots.get(id)?.root,
  update(items=[],map){
   const present=new Set();
   for(const item of items){
    present.add(item.id);
    // Mounted school plungers already have the dimensions of the hand tool.
    const scale=map==='toilet'&&item.action==='plunger'?1:GROUND_ITEM_SCALE;
    const key=item.action+':'+(item.dish||'')+':'+scale;let record=roots.get(item.id);
    if(record?.key!==key){
     record?.root.removeFromParent();
     if(!templates.has(key)){
      const template=stockModel(item.action,item.dish,true,scale);lightModel?.(template);templates.set(key,template);
     }
     const root=new T.Group();root.name='loose-'+item.action;root.add(templates.get(key).clone(true));group.add(root);
     record={root,key};roots.set(item.id,record);
    }
    record.root.position.set(item.x,item.y,item.z);
    if(item.rotation)record.root.quaternion.fromArray(item.rotation);
    else record.root.rotation.set(item.settled?0:item.spinX||0,item.yaw||0,item.settled?0:item.spinZ||0,'YXZ');
   }
   for(const [id,record] of roots)if(!present.has(id)){record.root.removeFromParent();roots.delete(id);}
  }
 };
}

export function mountCooler(parent,{box,rounded,mat,bakeStatic},cart,id,sign){
 const root=new T.Group();root.name='ice-cream-pushcart';root.position.set(cart.x,0,cart.z);root.rotation.y=cart.yaw;parent.add(root);
 const enamel=mat('#fffaf1'),rim=mat('#a8c7c6'),liner=mat('#c2dddc'),tire=mat('#383d41'),steel=mat('#809095');
 rounded(enamel,[0,.445,0],[1.50,.48,.73],.038,null,root);
 for(const z of [-.345,.345])rounded(enamel,[0,.808,z],[1.50,.30,.04],.012,null,root);
 for(const x of [-.73,.73])rounded(enamel,[x,.808,0],[.04,.30,.66],.012,null,root);
 for(const x of [-.59,.59])for(const z of [-.24,.24]){
  box(steel,[x,.195,z],[.046,.15,.05],null,root);
  const wheel=new T.Mesh(new T.CylinderGeometry(.108,.108,.055,14),tire);wheel.rotation.x=Math.PI/2;wheel.position.set(x,.11,z);root.add(wheel);
 }
 for(const z of [-.22,.22])box(steel,[.84,.68,z],[.23,.034,.034],null,root);
 box(steel,[.95,.68,0],[.035,.035,.47],null,root);
 box(liner,[0,.78,0],[1.43,.03,.65],null,root);
 for(const x of [-.73,-.22,.22,.73])box(rim,[x,.848,0],[.035,.226,.68],null,root);
 for(const z of [-.35,.35])box(rim,[0,.91,z],[1.49,.11,.035],null,root);
 for(const x of [-.49,.49])rounded(steel,[x,.965,-.35],[.15,.055,.065],.018,null,root);
 box(mat('#fff',{map:sign}),[0,.52,.369],[1.14,.38,.008],null,root);
 bakeStatic(root);
 const lid=new T.Group();lid.position.set(0,.975,-.36);root.add(lid);
 rounded(enamel,[0,.05,.36],[1.53,.10,.75],.035,null,lid);
 for(const x of [-.13,.13])box(steel,[x,.125,.62],[.04,.07,.045],null,lid);
 rounded(steel,[0,.17,.62],[.31,.037,.043],.014,null,lid);
 box(liner,[0,-.003,.36],[1.40,.016,.64],null,lid);
 const slots=Array.from({length:3},(_,i)=>{const r=new T.Group(),p=coolerPoint(id*3+i);r.position.set(p.x,p.y,p.z);parent.add(r);return r;});
 const templates=new Map();
 return {slots,lid,update(kinds=[],open=false,dt=0){
  const target=open?-1.36:0;
  lid.rotation.x=T.MathUtils.damp(lid.rotation.x,target,11,dt);

  slots.forEach((r,i)=>{const k=open&&lid.rotation.x<-.75?kinds[i]||null:null;if(r.userData.kind===k)return;r.userData.kind=k;r.clear();r.visible=!!k;if(!k)return;
   if(!templates.has(k))templates.set(k,stockModel(k,null));r.add(templates.get(k).clone(true));});
 }};
}
