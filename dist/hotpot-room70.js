import {hallPrintUV} from './hall-signs448.js?v=campus-448&rev=450';
import {POT_MOUTH,POUR_PROFILE,STOCK_LEVEL} from './hotpot-rules94.js?v=campus-334&rev=464';
import {hotpotFood,setDish} from './hotpot-food94.js?v=campus-94&rev=206';
import * as T from './vendor/three.module.js';
import {surfaceDetail} from './surface-detail330.js?v=campus-330&rev=330';

import {CORRIDOR,ROLE_LOCKER} from './classroom-layout.js?v=campus-334&rev=464';
import {diningPlanForSeats,HOTPOT_BRACE,diningBrace,HOTPOT_TABLE_HEIGHT} from './hotpot-layout70.js?v=campus-298&rev=424';
export {HOTPOT_TABLE_SIZE,HOTPOT_TABLE_HEIGHT,HOTPOT_TABLES,HOTPOT_SEATS,HOTPOT_SCREENS,HOTPOT_SOLIDS} from './hotpot-layout70.js?v=campus-298&rev=424';
// Trace each joinery section around the cut corners. The top's UVs are
// distances from its centre in metres. Uprights carry the grain lengthwise.
function moulding(w,d,cut,profile,upright=false){
 const points=[],colors=[],uvs=[],indices=[];
 function point(x,y,z,tone,u,v){
  points.push(x,y,z);colors.push(tone,tone,tone);uvs.push(u,v);
 }
 function ring(inset){
  const x=w*.5-inset,z=d*.5-inset,c=Math.min(x,z,Math.max(.0001,cut-inset*(2-Math.SQRT2)));
  return [[-x+c,-z],[x-c,-z],[x,-z+c],[x,z-c],[x-c,z],[-x+c,z],[-x,z-c],[-x,-z+c]];
 }
 for(let k=1;k<profile.length;k++){
  const [y0,r0,t0]=profile[k-1],[y1,r1,t1]=profile[k],a=ring(r0),b=ring(r1);
  let u=0;
  for(let i=0;i<8;i++){
   const j=(i+1)%8,n=points.length/3;
   const end=u+Math.hypot(a[j][0]-a[i][0],a[j][1]-a[i][1]);
   const corner=([x,z],y,v,t)=>point(x,y,z,t,upright?y:v,upright?v:y);
   corner(a[i],y0,u,t0);corner(b[i],y1,u,t1);corner(b[j],y1,end,t1);corner(a[j],y0,end,t0);
   indices.push(n,n+1,n+2,n,n+2,n+3);
   u=end;
  }
 }
 for(const top of [false,true]){
  const [y,r,t]=top?profile.at(-1):profile[0],n=points.length/3;
  for(const [x,z]of ring(r))point(x,y,z,t,x,z);
  for(let i=1;i<7;i++)indices.push(n,n+i+(top?1:0),n+i+(top?0:1));
 }
 const g=new T.BufferGeometry();
 for(const [key,data,size] of [['position',points,3],['color',colors,3],['uv',uvs,2]])g.setAttribute(key,new T.Float32BufferAttribute(data,size));
 g.setIndex(indices);g.computeVertexNormals();return g;
}
// Folding panels have recessed transoms and one hinge per joint.
function buildScreens(plan,root,render,own,frame,slats,metal){
 const {width:w,height:h,depth:d}=plan.screens[0],border=.036,inner=w-2*border,inset=h*.126;
 const rail=(width,depth,length)=>own(moulding(width,depth,.004,[
  [0,.002,.54],[.003,0,.76],[.035,0,1],[length-.035,0,1],[length-.003,0,.76],[length,.002,.54]
 ],true));
 const post=rail(border,d,h),cap=rail(border,d-.005,inner),cross=rail(.019,.026,inner);
 const barStart=inset+.019/2,slat=rail(.036,.032,h-2*barStart);
 // A pair of folded leaves shares a vertical bisector at its hinge.
 // Mitre only the meeting edges. Keep the outer ends square, and the
 // pin position, opening and overall width of each leaf unchanged.
 const mitres=new Map();
 function meetingPost(side,yaw){
  const slope=Math.tan(yaw),key=side+':'+Math.sign(slope);
  if(!mitres.has(key)){
   const joint=own(post.clone()),v=joint.attributes.position;
   for(let i=0;i<v.count;i++){
    const weight=.5+side*v.getX(i)/border;
    v.setX(i,v.getX(i)-slope*v.getZ(i)*weight);
   }
   joint.computeVertexNormals();mitres.set(key,joint);
  }
  return mitres.get(key);
 }
 const pin=own(new T.CylinderGeometry(.012,.012,.095,8));
 for(const p of plan.screens){
  const leaf=new T.Group();leaf.name='hotpot-screen-'+p.id;
  leaf.position.set(p.x,0,p.z);leaf.rotation.y=p.yaw;root.add(leaf);
  for(const sign of [-1,1]){
   const end=p.id%4===(sign<0?0:3);
   render(end?post:meetingPost(sign,p.yaw),frame,[sign*(w-border)/2,0,0],leaf).name='hotpot-screen-post';
  }
  // The long bars in the aisle view run uninterrupted between
  // two short transoms. Leave the centre of each leaf open.
  for(const y of [border/2,inset,h-inset,h-border/2]){
   render(y===inset||y===h-inset?cross:cap,frame,[-inner/2,y,0],leaf,[0,0,-Math.PI/2]);
  }
  for(let i=1;i<=5;i++)render(slat,slats,[inner*(i/6-.5),barStart,0],leaf);
  if(p.id%4!==3)for(const y of [inset,h-inset]){
   const side=Math.sign(Math.sin(p.yaw));
   render(pin,metal,[w/2-.019,y,-side*.033],leaf);
  }
 }
}
// A narrow contact band follows the foot. The wider gradient is the
// tabletop's diffuse occlusion on the floor. Both share a single draw call.
function floorShade(size,cut,centreScale){
 // The square tops throw light round their corners differently from
 // the larger octagons. Use distance to each edge, including the chamfer.
 const radius=size/2,corner=2*radius-cut;
 const g=new T.RingGeometry(.56*centreScale,Math.hypot(radius,radius-cut)+.48,48,14).rotateX(-Math.PI/2);
 const pos=g.attributes.position,color=new T.BufferAttribute(new Float32Array(pos.count*4),4);
 for(let i=0;i<pos.count;i++){
  const x=Math.abs(pos.getX(i)),z=Math.abs(pos.getZ(i));
  const contact=Math.max(x-.71*centreScale,z-.71*centreScale,(x+z-1.17*centreScale)*Math.SQRT1_2);
  const top=Math.max(x-radius,z-radius,(x+z-corner)*Math.SQRT1_2);
  const ambient=.57*(1-T.MathUtils.smoothstep(top,-.67,.39));
  const edge=.36*(1-T.MathUtils.smoothstep(contact,-.02,.16));
  color.setXYZW(i,1,1,1,ambient+edge);
 }
 g.setAttribute('color',color);return g;
}
// A spun basin with a rolled lip and a shallow foot. The dark lower band
// reflects the wood and the inner wall picks up red at the stock line.
function bowlGeometry(){
 const profile=[
  [0,0,.24],[.545,0,.24],[.56,.008,.27],[.565,.017,.33],
  [.613,.022,.19],[.661,.042,.28],[.698,.071,.38],[.727,.11,.48],
  [.746,.15,.59],[.758,.209,.76],[.761,.251,.84],[.765,.267,.53],
  [.766,.275,.94],[.742,.275,.94],[.738,.264,.8],[.728,.214,.45],[.696,.13,.45],[.64,.077,.43],[.55,.042,.35],[0,.042,.32]
 ];
 const geo=new T.LatheGeometry(profile.map(([x,y])=>new T.Vector2(x,y)),64);
 const points=geo.getAttribute('position'),colors=new T.BufferAttribute(new Float32Array(points.count*3),3);
 // Feed the spinning marks by distance along the lathe profile. The rolled
 // lip is a few millimetres wide, while the wall below it is several cm.
 const arc=[0];
 for(let i=1;i<profile.length;i++)arc.push(arc[i-1]+Math.hypot(profile[i][0]-profile[i-1][0],profile[i][1]-profile[i-1][1]));
 for(let i=0;i<points.count;i++){
  const row=i%profile.length,v=profile[row][2],warm=1-v;
  colors.setXYZ(i,v,v*(1-.26*warm),v*(1-.48*warm));
  geo.attributes.uv.setY(i,arc[row]/.32);
 }
 geo.setAttribute('color',colors);return geo;
}
// Each burner drives its own two rising wisps, all from one shader and one quad per pot.
const steamVertex=`uniform float uTime; varying vec2 vUv; varying float phase;
 void main(){
  vUv=uv; phase=dot(modelMatrix[3].xz,vec2(2.73,1.19));
  vec4 center=modelViewMatrix*vec4(0.,0.,0.,1.);
  vec2 sheet=position.xy;
  sheet.x+=uv.y*uv.y*.083*sin(uTime*.87+phase+uv.y*3.);
  center.xy+=sheet; gl_Position=projectionMatrix*center;
 }`;
const steamFragment=`uniform float uTime; varying vec2 vUv; varying float phase;
 float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
 float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y);}
 void main(){
  float h=vUv.y,t=uTime+phase;
  float curl=.075*sin(h*9.-t*1.1)+.05*sin(h*14.-t*.8);
  float width=.065+.17*h;
  vec2 offsets=(vec2(vUv.x-.36,vUv.x-.62)+vec2(curl,-curl*.78)*h)/width;
  vec2 ribbons=exp(-offsets*offsets);
  float cloud=noise(vec2(vUv.x*7.+phase,h*6.-t*.9));
  float fade=smoothstep(0.,.09,h)*(1.-smoothstep(.44,1.,h));
  gl_FragColor=vec4(.94,.94,.91,dot(ribbons,vec2(.23,.18))*fade*(.18+cloud));
 }`;

export function createHotpotRoom({daylight,parent,box,mat,texture,bakeStatic,finishes={},dining=null,outing=null,vegetables=null,seats=null}){
 const plan=diningPlanForSeats(seats);
 const group=new T.Group();group.name='hotpot-classroom-furniture';parent.add(group);
 const fixed=new T.Group();fixed.name='hotpot-fixed-furniture';group.add(fixed);
 const ownedGeometries=new Set(),ownedMaterials=new Set(),ownedTextures=new Set();
 const ownGeometry=g=>(ownedGeometries.add(g),g),material=(color,extra={})=>{const m=mat(color,extra);ownedMaterials.add(m);return m;};
 const render=(geo,m,p,root=fixed,rotation=null)=>{const mesh=new T.Mesh(geo,m);mesh.position.set(...p);if(rotation)mesh.rotation.set(...rotation);mesh.castShadow=true;mesh.receiveShadow=true;root.add(mesh);return mesh;};
 const veneer=finishes.veneer?.clone()||texture(512,256,(c,w,h)=>{c.fillStyle='#fff9f3';c.fillRect(0,0,w,h);for(let i=0;i<112;i++){const y=(i*37.71)%h;c.strokeStyle=i%3?'rgba(126,64,19,.085)':'rgba(255,226,142,.16)';c.lineWidth=.5+(i%4)*.36;c.beginPath();c.moveTo(0,y);c.bezierCurveTo(w*.25,y+Math.sin(i)*4,w*.7,y+Math.cos(i)*5,w,y+Math.sin(i*.7)*3);c.stroke();}});
 // Both maple sheets are 2:1. The joinery is unwrapped in metres, including
 // the uprights on each leaf. Leave the shared classroom veneer untouched.
 ownedTextures.add(veneer);veneer.wrapS=veneer.wrapT=T.RepeatWrapping;
 veneer.repeat.set(.5,1);veneer.anisotropy=4;
 const wood=material(finishes.veneer?'#ffe6b7':'#dda63e',{map:veneer,roughness:.42,vertexColors:true});
 const pedestal=material(finishes.veneer?'#934644':'#8a3c22',{map:veneer,roughness:.55,vertexColors:true});
 const screenWood=material(finishes.veneer?'#925969':'#96482b',{map:veneer,roughness:.51,vertexColors:true}),screenLight=material(finishes.veneer?'#ad7688':'#ae5939',{map:veneer,roughness:.57,vertexColors:true});
 // A single monochrome strip wraps the entire bowl. Lighter bands scatter
 // the window reflection a little more than the polished grooves between.
 const spun=texture(1,128,(ctx,w,h)=>{
  for(let i=0;i<h;i++){
   const tone=Math.round(227+10*Math.cos(2*Math.PI*i*5/h)+15*Math.sin(2*Math.PI*i*49/h));
   ctx.fillStyle=`rgb(${tone},${tone},${tone})`;ctx.fillRect(0,i,w,1);
  }
 });
 spun.colorSpace=T.NoColorSpace;spun.wrapT=T.RepeatWrapping;ownedTextures.add(spun);
 const potSteel=material('#afa7a1',{map:spun,roughnessMap:spun,metalness:.65,roughness:.34,vertexColors:true}),silver=material('#c6bfbc',{metalness:.68,roughness:.29});
 const broth=material(finishes.broth?'#a8405a':'#760510',{map:finishes.broth||null,roughness:.46,metalness:0});
 // The slab's upper UVs are in metres around its own centre, before batching.
 // The bowl base has a .55 m radius. Soften its shadow out past the flared rim.
 wood.defines={...wood.defines,USE_UV:1};
 wood.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <aomap_fragment>',`#include <aomap_fragment>
   float diningTop=smoothstep(.42,.94,dot(normal,viewMatrix[1].xyz));
   float potDistance=length(vUv);
   float potOcclusion=.13+.87*smoothstep(.55,1.09,potDistance);
   vec3 returned=mix(vec3(.57,.43,.35),vec3(1.135,1.159,1.14)*potOcclusion,diningTop);
   reflectedLight.indirectDiffuse*=returned;
   reflectedLight.directDiffuse*=returned;
  `);
 };
 wood.customProgramCacheKey=()=> 'dining-slab-contact456';
 potSteel.userData.campusReflection=.93;
 silver.userData.campusReflection=1.06;
 broth.userData.campusReflection=.18;
 // The oil film changes the reflection at the edge of the red broth.
 if(finishes.broth){broth.bumpMap=finishes.broth;broth.bumpScale=.0014;}
 // A thin dark meniscus at the steel wall, leaving reflected light
 // on the oil in the centre. Use the unscaled circle UV on both layouts.
 broth.defines={...broth.defines,USE_UV:1};
 const soupTime={value:0};
 broth.onBeforeCompile=shader=>{
  shader.uniforms.hotpotTime=soupTime;
  if(shader.fragmentShader)shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
   float wall=smoothstep(.425,.5,length(vUv-.5));
   diffuseColor.rgb*=mix(vec3(1.08,.85,.78),vec3(.36,.25,.21),wall);`)
   .replace('#include <aomap_fragment>',`#include <aomap_fragment>
    // Suppress the broad white hotspot at the window reflection. The
    // polished rim is separate and still catches the full highlight.
    // Limit the peak of the sun glint, retaining the much smaller
    // highlights from the oil and the warmer reflected room light.
    vec3 glint=reflectedLight.directSpecular;
    float peak=max(glint.r,max(glint.g,glint.b));
    reflectedLight.directSpecular=glint*vec3(.20,.155,.12)/(1.+3.4*peak);
    reflectedLight.indirectSpecular*=vec3(.66,.55,.49);`);
  shader.vertexShader='uniform float hotpotTime;\n'+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   transformed.z += .0016 * sin(uv.x*19. + hotpotTime*1.5) * cos(uv.y*17. - hotpotTime);`);
 };
 broth.customProgramCacheKey=()=> 'hotpot-broth456';
 for(const m of [wood,pedestal,screenWood,screenLight,potSteel,silver,broth])daylight?.bind(m,'fixture');
 for(const m of [wood,pedestal,screenWood,screenLight])surfaceDetail(m,'polymer',.68);
 surfaceDetail(silver,'steel',1.05,.67);
 const shadeMaterial=new T.MeshBasicMaterial({color:'#291f17',vertexColors:true,transparent:true,depthWrite:false});
 ownedMaterials.add(shadeMaterial);
 const tops=new Map(),shades=new Map();
 for(const {size,cut,centreScale} of plan.tables)if(!tops.has(size)){
  shades.set(size,ownGeometry(floorShade(size,cut,centreScale)));
  // The shallow lower rebate stays above the drawer at full travel.
  tops.set(size,ownGeometry(moulding(size,size,cut,[
   [.819,.015,.45],[.823,.006,.67],[.829,.005,.83],[.831,.005,.56],
   [.833,.001,.74],[.839,0,.91],[.865,0,1],[.872,.003,1.03],[.875,.012,1]
  ])));
 }
 // One stepped plinth and a flared, chamfered column. Preserve the original
 // foot, knee clearance and apron heights on both dining layouts.
 const brace=ownGeometry(moulding(HOTPOT_BRACE.width,HOTPOT_BRACE.depth,.008,[
  [HOTPOT_BRACE.bottom,.006,.58],[HOTPOT_BRACE.bottom+.008,0,.75],[HOTPOT_BRACE.top,0,.54]
 ],true));
 const footGeo=ownGeometry(moulding(1.416,1.416,.243,[
  [.003,.054,.34],[.026,.054,.46],[.032,.016,.61],[.041,0,.77],[.079,0,1],
  [.091,.009,.98],[.111,.043,.94],[.119,.095,.77],[.119,.15,.58]
 ]));
 const neckGeo=ownGeometry(moulding(1.28,1.28,.375,[
  [.119,.07,.61],[.144,.075,.8],[.217,.138,.9],[.481,.205,1],
  [.551,.202,.86],[.61,.166,.61],[.622,.158,.42]
 ],true));
 const capGeo=ownGeometry(moulding(.996,.996,.176,[
  [.622,.04,.57],[.651,.01,.75],[.667,0,.92],[.764,0,.73],[.778,.021,.51],[.778,.079,.49],[.819,.079,.39]
 ]));
 const bowlGeo=ownGeometry(bowlGeometry()),rimGeo=ownGeometry(new T.TorusGeometry(.753,.016,8,64)),soupGeo=ownGeometry(new T.CircleGeometry(.730,64));
 const steamGeo=ownGeometry(new T.PlaneGeometry(.65,1.18,1,1));const steamMaterial=new T.ShaderMaterial({transparent:true,depthWrite:false,depthTest:true,side:T.DoubleSide,uniforms:{uTime:{value:0}},vertexShader:steamVertex,fragmentShader:steamFragment});ownedMaterials.add(steamMaterial);
 const steam=[],targets=[],pourTargets=[],pieces=new Map();
 // Align the four seat axes with the middle of a triangle. A ray exactly
 // on a radial edge can miss both neighbours after the world transform.
 const pickGeometry=ownGeometry(new T.CircleGeometry(POT_MOUTH.radius,48,Math.PI/48));
 const hull=ownGeometry(new T.LatheGeometry([[0,POUR_PROFILE[0][1]],...POUR_PROFILE,[0,0]].map(([r,y])=>new T.Vector2(r,y)),48,Math.PI/48));
 const pickMaterial=new T.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false,colorWrite:false,side:T.DoubleSide});pickMaterial.visible=false;ownedMaterials.add(pickMaterial);
 for(const t of plan.tables){
  const shade=render(shades.get(t.size),shadeMaterial,[t.x,.003,t.z]);shade.castShadow=shade.receiveShadow=false;
  const table=new T.Group();table.name='hotpot-table-'+t.id;table.position.set(t.x,0,t.z);fixed.add(table);
  render(tops.get(t.size),wood,[0,0,0],table);
  for(let side=0;side<t.sides;side++){
   const p=diningBrace(t.size,t.sides,side);
   render(brace,pedestal,[p.x,0,p.z],table,[0,p.angle,0]);
  }
  const scale=t.centreScale;
  for(const geometry of [footGeo,neckGeo,capGeo])render(geometry,pedestal,[0,0,0],table).scale.set(scale,1,scale);
  const pot=new T.Group();pot.name='hotpot-pot-'+t.id;pot.position.y=HOTPOT_TABLE_HEIGHT;pot.scale.set(scale,1,scale);table.add(pot);
  render(bowlGeo,potSteel,[0,0,0],pot);render(rimGeo,silver,[0,.276,0],pot,[Math.PI/2,0,0]);const soup=render(soupGeo,broth,[0,STOCK_LEVEL,0],pot,[-Math.PI/2,0,0]);soup.userData.animated=true;
  const target=render(pickGeometry,pickMaterial,[t.x,POT_MOUTH.height,t.z],group,[-Math.PI/2,0,0]);target.scale.set(scale,scale,1);target.castShadow=target.receiveShadow=false;targets.push(target);
  const pour=render(hull,pickMaterial,[t.x,POT_MOUTH.height,t.z],group);
  pour.scale.set(scale,1,scale);pour.castShadow=pour.receiveShadow=false;pourTargets.push(pour);
  const plume=render(steamGeo,steamMaterial,[t.x,1.70,t.z],group);plume.name='hotpot-steam-'+t.id;plume.castShadow=false;plume.receiveShadow=false;plume.userData.animated=true;plume.renderOrder=2;steam.push(plume);
 }
 buildScreens(plan,fixed,render,ownGeometry,screenWood,screenLight,silver);
 const rebate=surfaceDetail(material('#683f2e',{roughness:.64}),'oak');
 const hall=new T.Group();hall.name='hotpot-corridor-wainscot';fixed.add(hall);
 function wallMenu(name,x,y,z,angle,w,h,image,printKey=null){
  const frame=new T.Group();
  frame.name=name;frame.position.set(x,y,z);
  frame.rotation.y=angle;hall.add(frame);
  box(rebate,[0,0,0],[w+.14,h+.14,.046],null,frame);
  box(silver,[0,0,.025],[w+.055,h+.055,.012],null,frame);
  const g=ownGeometry(new T.PlaneGeometry(w,h));
  if(printKey)hallPrintUV(g,printKey);
  const print=surfaceDetail(material('#fff',{map:image,roughness:.86}),'paper',.65);
  render(g,print,[0,0,.034],frame).name=name+'-print';
 }
 // The two red prints share a frame by the phone. The single greens
 // print by the window clears both the bell and its lettering.
 if(dining)wallMenu('hotpot-corridor-menu',CORRIDOR.maxX-.026,2.35,ROLE_LOCKER.z+1.98+.52+1.545,-Math.PI/2,3.09,2.00,dining,'menu');
 if(vegetables)wallMenu('hotpot-window-menu',CORRIDOR.minX+.026,2.87,-1.32,Math.PI/2,1.01,1.515,vegetables);
 if(outing){
  for(const [key,x] of [['greens',CORRIDOR.minX+.65],['beef',CORRIDOR.maxX-.65]]){
   wallMenu('hotpot-office-'+key,x,2.32,CORRIDOR.minZ+.027,0,.90,1.39,outing,key);
  }
 }
 if(bakeStatic){bakeStatic(fixed);fixed.traverse(o=>{if(o.isMesh)ownedGeometries.add(o.geometry);});}
 let disposed=false;
 function showPieces(pots,time){
  const seen=new Set();
  for(const pot of pots){
   const table=plan.tables[pot.id];if(!table)continue;
   // At 00:07 the stock is clear. By 00:19 the servings gather in the
   // middle, with a free ring of broth even around the larger slices.
   const spread=Math.min(.44,.10+.055*Math.sqrt(pot.pieces.length))*table.centreScale;
   for(const p of pot.pieces){
    const key=pot.id+':'+p.id;seen.add(key);let mesh=pieces.get(key);
    const style=p.readyAt<=time+1e-6?'cooked':'raw';
    if(!mesh){
     mesh=hotpotFood(style,p.dish);mesh.name='hotpot-food-'+key;
     // The pot owns the hit area. A slice that bobs above the soup
     // must not occlude that same area when aiming at the food.
     mesh.raycast=()=>false;
     group.add(mesh);pieces.set(key,mesh);
    }
    else setDish(mesh,p.dish,style);
    const angle=p.id*2.39996+pot.id*.62,r=spread*Math.sqrt(((p.id*13+7)%47)/47);
    mesh.position.set(table.x+r*Math.cos(angle),1.081+.003*Math.sin(time*2+p.id),table.z+r*Math.sin(angle));mesh.rotation.y=angle;mesh.scale.setScalar(2.5);
   }
  }
  for(const [key,mesh] of pieces)if(!seen.has(key)){mesh.removeFromParent();pieces.delete(key);}
 }
 return{group,targets,pourTargets,update(time,pots=[]){if(disposed)return;const t=Number.isFinite(time)?time:0;soupTime.value=t;steamMaterial.uniforms.uTime.value=t;showPieces(pots,t);},dispose(){if(disposed)return;disposed=true;group.removeFromParent();for(const g of ownedGeometries)g.dispose();for(const m of ownedMaterials)m.dispose();for(const t of ownedTextures)t.dispose();},tables:plan.tables,seats:plan.seats,solids:plan.solids,pattern:plan.pattern};
}
