import {applyAnswer} from './answer-card439.js?v=campus-439&rev=454';
import {CART} from './playground-layout70.js?v=campus-299&rev=464';
import {surfaceDetail} from './surface-detail330.js?v=campus-330&rev=330';
import * as T from './vendor/three.module.js';
import {GROUND_ITEM_ANCHOR} from './ground-item-size191.js?v=campus-274&rev=274';
import {coolerPoint,GROUND_ITEM_SCALE} from './field-items116.js?v=campus-337&rev=465';
import {createDeskItem,setWasteModel} from './game-actors.js?v=campus-334&rev=465';
import {restDeskItem} from './prop-assets.js?v=campus-83';
import {setDish} from './hotpot-food94.js?v=campus-94&rev=206';

function stockModel(kind,dish,onGround=false,scale=GROUND_ITEM_SCALE,packet=null){
 const mesh=packet?.clone()||createDeskItem(kind);
 if(kind==='foodWaste'){setWasteModel(mesh,dish);kind=dish==='banana'?'bananaPeel':mesh.userData.wasteKind;}
 if(mesh.userData.foodStyle&&dish)setDish(mesh,dish);
 if(packet||['gum','chips','noodles'].includes(kind))mesh.rotation.x=Math.PI/2;
 else if(!['plunger','burger','lunch','hotpotPlate','hotpotBite','steamedBun','cakeSlice','friedChicken'].includes(kind))mesh.rotation.x=-Math.PI/2;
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

// A small target at the physics anchor fills the gap inside the curved
// peel or the pliers, and the sliver just above a thin horizontal pipe.
// Report the actual depth; never extend reach or pick through cabinet doors.
const pickupCentre=new T.Vector3();
function pickCentreGap(caster,hits){
 pickupCentre.setFromMatrixPosition(this.matrixWorld);
 if(caster.ray.distanceSqToPoint(pickupCentre)>.034**2)return;
 const point=caster.ray.closestPointToPoint(pickupCentre,new T.Vector3());
 const distance=point.distanceTo(caster.ray.origin);
 if(distance>0&&distance>=caster.near&&distance<=caster.far)hits.push({object:this,point,distance});
}

export function looseItemView(scene,lightModel,fieldPackets){
 const roots=new Map(),templates=new Map(),group=new T.Group();scene.add(group);
 return {
  get:id=>roots.get(id)?.root,
  update(items=[],map){
   const present=new Set();
   for(const item of items){
    present.add(item.id);
    // Mounted school plungers already have the dimensions of the hand tool.
    const scale=map==='toilet'&&item.action==='plunger'?1:GROUND_ITEM_SCALE;
    const packet=map==='playground'?fieldPackets?.()?.get(item.action):null;
    const crescent=map==='playground'&&item.action==='banana';
    const key=(item.looseServing?'serving:':packet||crescent?'field:':'')+item.action+':'+(item.dish??item.question??'')+':'+scale;let record=roots.get(item.id);
    if(record?.key!==key){
     record?.root.removeFromParent();
     if(!templates.has(key)){
      const template=stockModel(item.action,item.dish,true,scale,packet);
      if(item.looseServing){
       const tray=template.getObjectByName('serving-tray');
       // Throw the contents, not a spinning porcelain dish. A miss leaves
       // a single recoverable serving with exactly the same ingredients.
       tray?.removeFromParent();
      }
      if(item.action==='examKey')applyAnswer(template,item.question);
      if(crescent)template.traverse(o=>{
       if(!o.isMesh||!o.material.map)return;
       // Keep the baked stem detail visible under the dispenser canopy.
       o.material=o.material.clone();o.material.color.multiplyScalar(1.58);
      });
      lightModel?.(template);templates.set(key,template);
     }
     const root=new T.Group();root.name='loose-'+item.action;root.add(templates.get(key).clone(true));group.add(root);
     if(crescent||item.action==='tongs'||item.action==='blowpipe')root.raycast=pickCentreGap;
     record={root,key};roots.set(item.id,record);
     if(item.looseServing){
      record.pieces=[];
      root.traverse(o=>{if(o.isMesh)record.pieces.push({mesh:o,at:o.position.clone(),rotation:o.rotation.clone()});});
     }
    }
    if(record.pieces){
     const progress=item.tossed ? item.tossPhase||0 : 0;
     const spread=4*progress*(1-progress);
     for(const [i,part] of record.pieces.entries()){
      const m=part.mesh,side=i-(record.pieces.length-1)*.5;
      m.position.copy(part.at);m.rotation.copy(part.rotation);
      m.position.x+=side*.088*spread;m.position.y+=.068*(i%2)*spread;
      m.rotation.z+=side*spread;m.rotation.x+=.42*spread;
     }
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
  [base,.033,'#bbad94'],[base+.008,.019,'#e3dcc9'],[base+.024,.012,'#eee9d9'],
  [rim-.023,0,'#fff9ec'],[rim-.005,.002,'#fffbee'],[rim,.007,'#fffdf6'],
  [rim,.018,'#fffbee'],[rim-.006,.024,'#e5d5be'],[rim-.021,.025,'#f4e8d0'],
  [floor+.154,.038,'#e3d4ba'],[floor+.03,.042,'#c9b599'],[floor+.01,.052,'#a89072'],
  [floor,.074,'#b69e80'],[floor,.125,'#d7c4a4']
 ];
 const positions=[],uv=[],colors=[],indices=[],perRing=20,c=new T.Color();
 for(const [i,[y,inset,color]] of rings.entries()){
  c.set(color);
  const r=Math.max(.014,.06-inset*.79),x=half-inset-r,z=depth/2-inset-r;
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

// Keep pellet size independent of the panel dimensions. A single tile and
// box projection are shared by both moving lids and the moulded shells.
function foamFinish(material,tile){
 surfaceDetail(material,'polymer',.47);
 if(!tile)return;
 const previous=material.onBeforeCompile,key=material.customProgramCacheKey();
 material.onBeforeCompile=function(shader,renderer){
  previous.call(this,shader,renderer);
  shader.uniforms.uFoamTile={value:tile};
  shader.fragmentShader='uniform sampler2D uFoamTile;\n'+shader.fragmentShader.replace('#include <metalnessmap_fragment>',`
   vec3 foamPoint=vSurfacePoint330*2.27;
   float cells=dot(axes330,vec3(texture2D(uFoamTile,foamPoint.zy).r,
    texture2D(uFoamTile,foamPoint.xz).r,texture2D(uFoamTile,foamPoint.xy).r));
   diffuseColor.rgb*=.73+.309*cells;
   roughnessFactor=clamp(roughnessFactor+.23*(.8-cells),.72,1.);
   #include <metalnessmap_fragment>`);
 };
 material.customProgramCacheKey=()=>key+'-moulded-foam';
}

// Shade the insert in its own coordinates, so the contact patch rotates
// with each packet. Taking one item clears just its patch in the same tick.
function coolerContacts(material,cart,slots,cover){
 const basis=new T.Vector2(Math.cos(cart.yaw),Math.sin(cart.yaw));
 const feet=slots.map(()=>new T.Vector4());
 const axes=slots.map(r=>{
  const a=r.rotation.y-cart.yaw;
  return new T.Vector2(Math.cos(a),-Math.sin(a));
 });
 const previous=material.onBeforeCompile,key=material.customProgramCacheKey();
 material.onBeforeCompile=function(shader,renderer){
  previous.call(this,shader,renderer);
  shader.uniforms.uCartBasis={value:basis};
  shader.uniforms.uCartOpen=cover;
  shader.uniforms.uCartFeet={value:feet};
  shader.uniforms.uCartAxes={value:axes};
  const lightPass=T.ShaderChunk.lights_fragment_begin.replace(
   /(directLight\.color \*= )([^;]*getShadow\( directionalShadowMap\[ i \][^;]*);/,
   'cartSunVisible = $2; directLight.color *= cartSunVisible;'
  );
  shader.fragmentShader=shader.fragmentShader.replace('#include <lights_fragment_begin>',
   'float cartSunVisible=1.;\n'+lightPass);
  shader.fragmentShader=`uniform vec2 uCartBasis;
   uniform float uCartOpen;
   uniform vec4 uCartFeet[3];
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
    diffuseColor.rgb*=1.-.79*shade;
   }`).replace('#include <opaque_fragment>',`
   // Project the aperture along the sun into the box. Ambient fill from
   // the yard cannot pass through its insulated sides. Leave the outer
   // skin, rim and deck exposed to normal scene lighting.
   vec3 pCart=vSurfacePoint330;
   vec2 rimCart=vec2(${CART.half},${CART.depth/2});
   float depthCart=max(0.,${CART.rim}-pCart.y);
   // Rounded outside corners reach inside the rectangular bounds too.
   // Only inward-facing walls and the upward-facing insert receive shade.
   float interior=max(step(dot(vSurfaceAxes330.xz,pCart.xz),-.006),
    (1.-step(.008,abs(pCart.y-${CART.floor})))*step(.1,vSurfaceAxes330.y));
   vec2 clearance=rimCart-abs(pCart.xz);
   float inner=interior*smoothstep(.014,.024,min(clearance.x,clearance.y))*smoothstep(.0,.025,depthCart);
   vec2 slope=vec2(.54,.79);
   #if NUM_DIR_LIGHTS > 0
    vec3 lightCart=directionalLights[0].direction*mat3(viewMatrix);
    slope=vec2(dot(lightCart.xz,uCartBasis*vec2(1.,-1.)),dot(lightCart.xz,uCartBasis.yx))/max(.3,lightCart.y);
    slope=normalize(slope+vec2(.0001))*min(length(slope),.75);
   #endif
   vec2 edgeCart=rimCart-.024-abs(pCart.xz+slope*depthCart);
   float directCart=smoothstep(-.016,.017,min(edgeCart.x,edgeCart.y));
   float wallCart=1.-smoothstep(.10,.72,vSurfaceAxes330.y);
   float fillCart=mix(.49,mix(.007,.195,wallCart),smoothstep(.0,.44,depthCart));
   float litCart=mix(fillCart,1.-smoothstep(.02,.50,depthCart)*.34,directCart)*mix(.012,1.,uCartOpen);
   // Open sky illuminates a lid. Inside, the high walls block that fill
   // when a visitor or the lip interrupts the direct sun.
   #if NUM_DIR_LIGHT_SHADOWS > 0
    litCart*=mix(1.,mix(mix(.16,.39,wallCart),1.,smoothstep(.28,.68,cartSunVisible)),smoothstep(.035,.255,depthCart));
   #endif
   vec3 bounce=mix(vec3(1.),vec3(1.,.84,.66),smoothstep(.0,.43,depthCart));
   // Light returned from the cream insert preserves the material grain
   // on vertical faces. It fades at the rim and at the base of the box.
   float indirectCart=(.004+.084*wallCart)*smoothstep(.006,.10,depthCart)
    *(1.-.5*smoothstep(.39,.51,depthCart))*uCartOpen;
   outgoingLight=mix(outgoingLight,(outgoingLight*litCart+diffuseColor.rgb*indirectCart)*bounce,inner);
   #include <opaque_fragment>`);

 };
 material.customProgramCacheKey=()=>key+'-cooler-contacts';
 return (i,size)=>{
  const f=feet[i],r=slots[i];
  if(!size){f.w=0;return;}
  const dx=r.position.x-cart.x,dz=r.position.z-cart.z,c=Math.cos(cart.yaw),s=Math.sin(cart.yaw);
  f.set(c*dx-s*dz,s*dx+c*dz,1/(size.x*.56+.014),1/(size.z*.56+.014));
 };
}

export function mountCooler(parent,{box,rounded,mat,bakeStatic},cart,id,sign,tile,packets){
 const root=new T.Group();root.name='ice-cream-pushcart';root.position.set(cart.x,0,cart.z);root.rotation.y=cart.yaw;parent.add(root);
 const {half,depth,base,rim,tilt}=CART,hinge=cart.hinge;
 const enamel=mat('#f4efdf',{roughness:.54,metalness:.13}),tire=mat('#45433d');
 const foam=mat('#ffffff',{vertexColors:true,roughness:.93}),cream=mat('#f2e7d1',{roughness:.91});
 const plank=mat('#e1a051',{roughness:.63});
 foamFinish(foam,tile);foamFinish(cream,tile);surfaceDetail(plank,'oak');
 const shell=new T.Mesh(coolerShell(),foam);shell.castShadow=shell.receiveShadow=true;root.add(shell);
 // Two light rectangular rails and a honey-coloured deck under the cooler.
 rounded(plank,[0,base-.034,0],[2*half-.038,.068,depth-.025],.009,null,root);
 const foot=half-.086,rail=depth/2-.076;
 for(const side of [-1,1]){
  for(const y of [.143,.275]){
   box(enamel,[0,y,side*rail],[2*foot-.035,.039,.038],null,root);
   box(enamel,[side*foot,y,0],[.038,.039,2*rail-.035],null,root);
  }
  for(const z of [-rail,rail]){
   const x=side*foot;
   rounded(enamel,[x,.168,z],[.052,.272,.052],.005,null,root);
   const wheel=new T.Mesh(new T.CylinderGeometry(.024,.024,.031,12),tire);
   wheel.rotation.x=Math.PI/2;wheel.position.set(x,.024,z);root.add(wheel);
  }
 }
 // Printed film sits on the slightly drafted face, flush to the foam.
 const decal=mat('#fff',{map:sign,roughness:.8});
 const face=new T.Mesh(new T.PlaneGeometry(.835,.405),decal);
 face.position.set(0,(base+rim)/2,depth/2-.004);
 face.rotation.x=.023;face.receiveShadow=true;root.add(face);
 bakeStatic(root);shell.geometry.dispose();face.geometry.dispose();
 const lid=new T.Group();lid.name='cooler-lid-'+id;
 lid.position.set(hinge*half,rim+CART.lid/2,0);root.add(lid);
 rounded(cream,[-hinge*half,0,0],[2*half+.012,CART.lid,depth+.009],.037,null,lid);
 bakeStatic(lid);
 const slots=Array.from({length:3},(_,i)=>{
  const r=new T.Group(),p=coolerPoint(id*3+i);
  r.position.set(p.x,p.y,p.z);r.rotation.y=p.yaw;r.visible=false;parent.add(r);
  return r;
 });
 const cover={value:0},templates=new Map(),contact=coolerContacts(foam,cart,slots,cover);
 let fraction=0;
 return {root,slots,lid,update(kinds=[],open=false,dt=0){
  // Fold over the short side, then hang just below horizontal. Keep the
  // same path on a quick reversal and never rotate the stock with the lid.
  fraction=T.MathUtils.clamp(fraction+dt*(open?1/.43:-1/.36),0,1);
  const swing=fraction*fraction*(3-2*fraction);
  // A brief, shallow overshoot as the light lid meets its side stop.
  // Both directions use the same curve to allow an immediate reversal.
  const stop=T.MathUtils.smoothstep(fraction,.75,1);
  lid.rotation.z=-hinge*((Math.PI+tilt)*swing+.087*Math.sin(Math.PI*stop));
  cover.value=T.MathUtils.smoothstep(swing,.005,.41);
  slots.forEach((r,i)=>{
   const k=kinds[i]||null;
   r.visible=fraction>.02&&!!k;
   if(r.userData.kind===k)return;
   if(!k){r.clear();r.userData.kind=null;contact(i,null);return;}
   if(!r.visible)return;
   if(!templates.has(k)){
    const packet=packets?.get(k);
    // The puffed bag is broadside, the two flat packets sit end-on.
    // Stock dimensions are local to this chest, separate from desk items.
    const scale=packet?({chips:2.48,snack:2.02,noodles:1.835}[k]||1.45):1.45;
    const mesh=stockModel(k,null,true,scale,packet);
    if(packet)mesh.scale.x*=k==='noodles'?1.14:1.08;
    const size=new T.Box3().setFromObject(mesh,true).getSize(new T.Vector3());
    templates.set(k,{mesh,size});
   }
   const {mesh,size}=templates.get(k);
   r.userData.kind=k;r.clear();r.add(mesh.clone(true));contact(i,size);
  });
 }};
}
