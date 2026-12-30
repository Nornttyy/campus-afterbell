import {CART} from './playground-layout70.js?v=campus-299&rev=425';
import {surfaceDetail} from './surface-detail330.js?v=campus-330&rev=330';
import * as T from './vendor/three.module.js';
import {GROUND_ITEM_ANCHOR} from './ground-item-size191.js?v=campus-274&rev=274';
import {coolerPoint,GROUND_ITEM_SCALE} from './field-items116.js?v=campus-337&rev=425';
import {createDeskItem,setWasteModel} from './game-actors.js?v=campus-334&rev=424';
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

// A continuous return around the lip keeps the corners of the insulated
// chest closed. The inner faces darken gradually towards the bottom seam.
function coolerShell(){
 const {half,depth,base,rim,floor}=CART;
 const rings=[
  [base,.028,'#b3a48b'],[base+.008,.012,'#e0d6c1'],[base+.024,.003,'#f0e7d4'],
  [rim-.02,0,'#fff9ec'],[rim-.005,.004,'#fffbee'],[rim,.013,'#fffdf5'],
  [rim,.041,'#fff9eb'],[rim-.009,.052,'#f0e4cc'],[rim-.028,.054,'#e5d5b8'],
  [floor+.15,.063,'#c7b495'],[floor+.026,.065,'#988670'],[floor,.084,'#8c7a63'],
  [floor,.135,'#ae9d80']
 ];
 const positions=[],uv=[],colors=[],indices=[],perRing=20,c=new T.Color();
 for(const [i,[y,inset,color]] of rings.entries()){
  c.set(color);
  const r=Math.max(.016,.042-inset*.42),x=half-inset-r,z=depth/2-inset-r;
  for(let j=0;j<perRing;j++){
   const q=Math.floor(j/5),a=(1-q-(j%5)/4)*Math.PI/2;
   const px=(q<2?x:-x)+r*Math.cos(a),pz=(q===0||q===3?z:-z)+r*Math.sin(a);
   positions.push(px,y,pz);uv.push(px,pz+y);colors.push(c.r,c.g,c.b);
   if(i){
    const u=(i-1)*perRing+j,v=(i-1)*perRing+(j+1)%perRing;
    indices.push(u,v,u+perRing,v,v+perRing,u+perRing);
   }
  }
 }
 const end=(rings.length-1)*perRing;
 for(let j=1;j<perRing-1;j++)indices.push(0,j+1,j,end,end+j,end+j+1);
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 g.setIndex(indices);g.computeVertexNormals();
 return g;
}

// Shade the insert in its own coordinates, so the contact patch rotates
// with each packet. Taking one item clears just its patch in the same tick.
function coolerContacts(material,cart,slots){
 const feet=slots.map(()=>new T.Vector4());
 const axes=slots.map(r=>{
  const a=r.rotation.y-cart.yaw;
  return new T.Vector2(Math.cos(a),-Math.sin(a));
 });
 const previous=material.onBeforeCompile,key=material.customProgramCacheKey();
 material.onBeforeCompile=function(shader,renderer){
  previous.call(this,shader,renderer);
  shader.uniforms.uCartFeet={value:feet};
  shader.uniforms.uCartAxes={value:axes};
  shader.fragmentShader=`uniform vec4 uCartFeet[3];
   uniform vec2 uCartAxes[3];\n`+shader.fragmentShader.replace('#include <metalnessmap_fragment>',`
   #include <metalnessmap_fragment>
   if(vSurfacePoint330.y<${(CART.floor+.024).toFixed(3)}){
    float shade=0.;
    for(int i=0;i<3;i++){
     vec4 f=uCartFeet[i];
     if(f.w<=0.)continue;
     vec2 d=vSurfacePoint330.xz-f.xy,a=uCartAxes[i];
     vec2 q=vec2(dot(d,a),dot(d,vec2(-a.y,a.x)))*f.zw;
     shade=max(shade,1.-smoothstep(.18,1.46,dot(q,q)));
    }
    diffuseColor.rgb*=1.-.67*shade;
   }`);
 };
 material.customProgramCacheKey=()=>key+'-cooler-contacts';
 return (i,size)=>{
  const f=feet[i],r=slots[i];
  if(!size){f.w=0;return;}
  const dx=r.position.x-cart.x,dz=r.position.z-cart.z,c=Math.cos(cart.yaw),s=Math.sin(cart.yaw);
  f.set(c*dx-s*dz,s*dx+c*dz,1/(size.x*.56+.014),1/(size.z*.56+.014));
 };
}

export function mountCooler(parent,{box,rounded,mat,bakeStatic},cart,id,sign){
 const root=new T.Group();root.name='ice-cream-pushcart';root.position.set(cart.x,0,cart.z);root.rotation.y=cart.yaw;parent.add(root);
 const {half,depth,base,rim,tilt}=CART,hinge=cart.hinge;
 const enamel=mat('#f4efdf',{roughness:.54,metalness:.13}),tire=mat('#45433d');
 const foam=mat('#ffffff',{vertexColors:true,roughness:.93}),cream=mat('#fff9ea',{roughness:.91});
 const plank=mat('#e1a051',{roughness:.63});
 surfaceDetail(foam,'polymer',.88);surfaceDetail(cream,'polymer',.91);surfaceDetail(plank,'oak');
 const shell=new T.Mesh(coolerShell(),foam);shell.castShadow=shell.receiveShadow=true;root.add(shell);
 // Two light rectangular rails and a honey-coloured deck under the cooler.
 rounded(plank,[0,base-.042,0],[1.445,.084,.695],.012,null,root);
 for(const side of [-1,1]){
  for(const y of [.127,.255]){
   box(enamel,[0,y,side*.305],[1.33,.045,.045],null,root);
   box(enamel,[side*.685,y,0],[.045,.045,.59],null,root);
  }
  for(const z of [-.305,.305]){
   const x=side*.685;
   rounded(enamel,[x,.162,z],[.052,.242,.052],.006,null,root);
   const wheel=new T.Mesh(new T.CylinderGeometry(.035,.035,.032,12),tire);
   wheel.rotation.x=Math.PI/2;wheel.position.set(x,.036,z);root.add(wheel);
  }
 }
 box(mat('#fff',{map:sign,roughness:.72}),[0,(base+rim)/2,depth/2+.002],[1.025,.342,.005],null,root);
 bakeStatic(root);shell.geometry.dispose();
 const lid=new T.Group();lid.name='cooler-lid-'+id;
 lid.position.set(hinge*half,rim+CART.lid/2,0);root.add(lid);
 rounded(cream,[-hinge*half,0,0],[2*half+.012,CART.lid,depth+.009],.028,null,lid);
 rounded(cream,[-hinge*half,-CART.lid/2-.012,0],[1.375,.032,.603],.014,null,lid);
 bakeStatic(lid);
 const slots=Array.from({length:3},(_,i)=>{
  const r=new T.Group(),p=coolerPoint(id*3+i);
  r.position.set(p.x,p.y,p.z);r.rotation.y=p.yaw;r.visible=false;parent.add(r);
  return r;
 });
 const templates=new Map(),contact=coolerContacts(foam,cart,slots);
 let fraction=0;
 return {slots,lid,update(kinds=[],open=false,dt=0){
  // Fold over the short side, then hang just below horizontal. Keep the
  // same path on a quick reversal and never rotate the stock with the lid.
  fraction=T.MathUtils.clamp(fraction+dt*(open?1/.43:-1/.36),0,1);
  lid.rotation.z=-hinge*(Math.PI+tilt)*fraction*fraction*(3-2*fraction);
  slots.forEach((r,i)=>{
   const k=kinds[i]||null;
   r.visible=fraction>.02&&!!k;
   if(r.userData.kind===k)return;
   if(!k){r.clear();r.userData.kind=null;contact(i,null);return;}
   if(!r.visible)return;
   if(!templates.has(k)){
    const mesh=stockModel(k,null,true,1.45);
    const size=new T.Box3().setFromObject(mesh,true).getSize(new T.Vector3());
    templates.set(k,{mesh,size});
   }
   const {mesh,size}=templates.get(k);
   r.userData.kind=k;r.clear();r.add(mesh.clone(true));contact(i,size);
  });
 }};
}
