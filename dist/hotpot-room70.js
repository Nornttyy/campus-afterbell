import {POT_MOUTH} from './hotpot-rules94.js?v=campus-296&rev=296';
import {hotpotFood,setDish} from './hotpot-food94.js?v=campus-94&rev=206';
import * as T from './vendor/three.module.js';

import {CORRIDOR} from './classroom-layout.js?v=campus-296&rev=296';
import {diningPlanForSeats} from './hotpot-layout70.js?v=campus-293&rev=293';
export {HOTPOT_TABLE_SIZE,HOTPOT_TABLE_HEIGHT,HOTPOT_TABLES,HOTPOT_SEATS,HOTPOT_SCREENS,HOTPOT_SOLIDS} from './hotpot-layout70.js?v=campus-293&rev=293';
function chamferedSlab(width,depth,height,cut){
 const x=width/2,z=depth/2,s=new T.Shape();s.moveTo(-x+cut,-z);s.lineTo(x-cut,-z);s.lineTo(x,-z+cut);s.lineTo(x,z-cut);s.lineTo(x-cut,z);s.lineTo(-x+cut,z);s.lineTo(-x,z-cut);s.lineTo(-x,-z+cut);s.closePath();
 const g=new T.ExtrudeGeometry(s,{depth:height,bevelEnabled:true,bevelThickness:.008,bevelSize:.008,bevelSegments:1,steps:1,curveSegments:1});g.translate(0,0,-height/2);g.rotateX(-Math.PI/2);return g;
}
// Both faces are visible in the aisle (10:40 and 27:16). Three stiles run
// through to the frame, the other three stop short at both ends of the leaf.
function buildScreen(p,root,box,rounded,frame,slats){
 const leaf=new T.Group();leaf.name='hotpot-screen-'+p.id;
 leaf.position.set(p.x,0,p.z);leaf.rotation.y=p.yaw;root.add(leaf);
 const {width:w,height:h,depth:d}=p,border=.044,inner=w-2*border;
 for(const sign of [-1,1])rounded(frame,[sign*(w-border)/2,h/2,0],[border,h,d],.005,null,leaf);
 for(const y of [border/2,h-border/2])box(frame,[0,y,0],[inner,border,d],null,leaf);
 const inset=h*.126;
 for(const y of [inset,h/2,h-inset])box(frame,[0,y,0],[inner,.014,.018],null,leaf);
 for(let i=1;i<=6;i++){
  const x=inner*(i/7-.5),end=i<=3?inset:border;
  box(slats,[x,h/2,0],[.045,h-2*end,.034],null,leaf);
 }
}
// The metal reflects the dark contact area and the honey-coloured table
// below its lip. Keep the tint in the lathe's local space before batching.
function bowlGeometry(){
 const profile=[[0,0],[.58,0],[.65,.027],[.72,.13],[.765,.245],[.761,.265],[.735,.265],[.705,.135],[.63,.055],[.56,.028],[0,.028]];
 const geo=new T.LatheGeometry(profile.map(([x,y])=>new T.Vector2(x,y)),48);
 const points=geo.getAttribute('position'),colors=new T.BufferAttribute(new Float32Array(points.count*3),3);
 for(let i=0;i<points.count;i++){
  const t=T.MathUtils.smoothstep(points.getY(i),0,.25);
  colors.setXYZ(i,.52+.48*t,.39+.61*t,.31+.69*t);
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

export function createHotpotRoom({daylight,parent,box,rounded,mat,texture,bakeStatic,finishes={},menus=null,seats=null}){
 const plan=diningPlanForSeats(seats);
 const group=new T.Group();group.name='hotpot-classroom-furniture';parent.add(group);
 const fixed=new T.Group();fixed.name='hotpot-fixed-furniture';group.add(fixed);
 const ownedGeometries=new Set(),ownedMaterials=new Set(),ownedTextures=new Set();
 const ownGeometry=g=>(ownedGeometries.add(g),g),material=(color,extra={})=>{const m=mat(color,extra);ownedMaterials.add(m);return m;};
 const render=(geo,m,p,root=fixed,rotation=null)=>{const mesh=new T.Mesh(geo,m);mesh.position.set(...p);if(rotation)mesh.rotation.set(...rotation);mesh.castShadow=true;mesh.receiveShadow=true;root.add(mesh);return mesh;};
 const grain=texture(512,256,(c,w,h)=>{c.fillStyle='#dda63e';c.fillRect(0,0,w,h);for(let i=0;i<112;i++){const y=(i*37.71)%h;c.strokeStyle=i%3?'rgba(126,64,19,.085)':'rgba(255,226,142,.16)';c.lineWidth=.5+(i%4)*.36;c.beginPath();c.moveTo(0,y);c.bezierCurveTo(w*.25,y+Math.sin(i)*4,w*.7,y+Math.cos(i)*5,w,y+Math.sin(i*.7)*3);c.stroke();}});ownedTextures.add(grain);grain.wrapS=grain.wrapT=T.RepeatWrapping;
 const wood=material(finishes.veneer?'#fff0be':'#ffffff',{map:finishes.veneer||grain,roughness:.46}),edge=material('#a35d21',{roughness:.56}),pedestal=material('#7e321e',{roughness:.61});
 const screenWood=material('#763919',{roughness:.58}),screenLight=material('#8e4821',{roughness:.57});
 const potEnamel=material('#e5e2dd',{metalness:.38,roughness:.33,vertexColors:true}),silver=material('#d3cfc0',{metalness:.68,roughness:.29});
 const broth=material(finishes.broth?'#bc5875':'#860712',{map:finishes.broth||null,roughness:.36,metalness:0});
 // The slab's upper UVs are in metres around its own centre, before batching.
 // The bowl base has a .58 m radius. Soften its shadow out past the flared rim.
 wood.defines={...wood.defines,USE_UV:1};
 wood.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <aomap_fragment>',`#include <aomap_fragment>
   float diningTop=smoothstep(.42,.94,dot(normal,viewMatrix[1].xyz));
   float potDistance=length(vUv);
   float potOcclusion=.43+.57*smoothstep(.55,.88,potDistance);
   vec3 returned=mix(vec3(.77,.65,.57),vec3(1.14,1.19,1.22)*potOcclusion,diningTop);
   reflectedLight.indirectDiffuse*=returned;
   reflectedLight.directDiffuse*=returned;
  `);
 };
 wood.customProgramCacheKey=()=> 'dining-slab-contact290';
 potEnamel.userData.campusReflection=1.10;
 silver.userData.campusReflection=1.06;
 broth.userData.campusReflection=.32;
 // The oil film changes the reflection at the edge of the red broth.
 if(finishes.broth){broth.bumpMap=finishes.broth;broth.bumpScale=.0014;}
 const soupTime={value:0};broth.onBeforeCompile=shader=>{shader.uniforms.hotpotTime=soupTime;shader.vertexShader='uniform float hotpotTime;\n'+shader.vertexShader;shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n transformed.z += .0016 * sin(uv.x*19. + hotpotTime*1.5) * cos(uv.y*17. - hotpotTime);');};broth.customProgramCacheKey=()=> 'hotpot-broth70';
 for(const m of [wood,edge,pedestal,screenWood,screenLight,potEnamel,silver,broth])daylight?.bind(m,'fixture');
 const tops=new Map(plan.tables.map(t=>t.size).filter((s,i,a)=>a.indexOf(s)===i).map(size=>[size,ownGeometry(chamferedSlab(size-.016,size-.016,.040,.13))]));
 const footGeo=ownGeometry(chamferedSlab(1.40,1.40,.10,.24)),capGeo=ownGeometry(chamferedSlab(.98,.98,.14,.17)),neckGeo=ownGeometry(new T.CylinderGeometry(.49,.64,.54,8));
 const bowlGeo=ownGeometry(bowlGeometry()),rimGeo=ownGeometry(new T.TorusGeometry(.748,.015,6,48)),soupGeo=ownGeometry(new T.CircleGeometry(.728,48));
 const steamGeo=ownGeometry(new T.PlaneGeometry(.65,1.18,1,1));const steamMaterial=new T.ShaderMaterial({transparent:true,depthWrite:false,depthTest:true,side:T.DoubleSide,uniforms:{uTime:{value:0}},vertexShader:steamVertex,fragmentShader:steamFragment});ownedMaterials.add(steamMaterial);
 const steam=[],targets=[],pieces=new Map();
 const pickGeometry=ownGeometry(new T.CircleGeometry(POT_MOUTH.radius,48)),pickMaterial=new T.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false,colorWrite:false,side:T.DoubleSide});ownedMaterials.add(pickMaterial);
 for(const t of plan.tables){
  const table=new T.Group();table.name='hotpot-table-'+t.id;table.position.set(t.x,0,t.z);fixed.add(table);
  render(tops.get(t.size),wood,[0,.847,0],table);
  // Keep four real drawer openings under the shared top, not a solid apron
  // passing through the imported sliding drawers (whose top is .8104m).
  for(const side of[-1,1])for(const corner of[-t.size/2+.135,t.size/2-.135]){box(edge,[corner,.767,side*(t.size/2-.065)],[.24,.11,.06],null,table);box(edge,[side*(t.size/2-.065),.767,corner],[.06,.11,.24],null,table);}render(footGeo,pedestal,[0,.061,0],table);render(neckGeo,pedestal,[0,.370,0],table);render(capGeo,edge,[0,.700,0],table);box(edge,[0,.801,0],[.84,.052,.84],null,table);
  const pot=new T.Group();pot.name='hotpot-pot-'+t.id;pot.position.y=.875;table.add(pot);render(bowlGeo,potEnamel,[0,0,0],pot);render(rimGeo,silver,[0,.257,0],pot,[Math.PI/2,0,0]);const soup=render(soupGeo,broth,[0,.214,0],pot,[-Math.PI/2,0,0]);soup.userData.animated=true;
  const target=render(pickGeometry,pickMaterial,[t.x,POT_MOUTH.height,t.z],group,[-Math.PI/2,0,0]);target.castShadow=target.receiveShadow=false;targets.push(target);
  const plume=render(steamGeo,steamMaterial,[t.x,1.70,t.z],group);plume.name='hotpot-steam-'+t.id;plume.castShadow=false;plume.receiveShadow=false;plume.userData.animated=true;plume.renderOrder=2;steam.push(plume);
 }
 for(const p of plan.screens)buildScreen(p,fixed,box,rounded,screenWood,screenLight);
 const rebate=material('#683f2e',{roughness:.64});
 const hall=new T.Group();hall.name='hotpot-corridor-wainscot';fixed.add(hall);
 if(menus){

  for(const [i,z] of [-5.3,.02].entries()){
   const frame=new T.Group();frame.name='hotpot-corridor-menu-'+i;frame.position.set(CORRIDOR.maxX-.056,2.15,z);frame.rotation.y=-Math.PI/2;hall.add(frame);
   box(rebate,[0,0,0],[1.04,1.57,.046],null,frame);
   box(silver,[0,0,.025],[.979,1.51,.012],null,frame);
   const g=ownGeometry(new T.PlaneGeometry(.945,.945*1.5));
   const print=material('#fff',{map:menus[i],roughness:.86});
   render(g,print,[0,0,.034],frame);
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
   const spread=Math.min(.44,.10+.055*Math.sqrt(pot.pieces.length));
   for(const p of pot.pieces){
    const key=pot.id+':'+p.id;seen.add(key);let mesh=pieces.get(key);
    const style=p.readyAt<=time+1e-6?'cooked':'raw';
    if(!mesh){mesh=hotpotFood(style,p.dish);mesh.name='hotpot-food-'+key;group.add(mesh);pieces.set(key,mesh);}
    else setDish(mesh,p.dish,style);
    const angle=p.id*2.39996+pot.id*.62,r=spread*Math.sqrt(((p.id*13+7)%47)/47);
    mesh.position.set(table.x+r*Math.cos(angle),1.081+.003*Math.sin(time*2+p.id),table.z+r*Math.sin(angle));mesh.rotation.y=angle;mesh.scale.setScalar(2.5);
   }
  }
  for(const [key,mesh] of pieces)if(!seen.has(key)){mesh.removeFromParent();pieces.delete(key);}
 }
 return{group,targets,update(time,pots=[]){if(disposed)return;const t=Number.isFinite(time)?time:0;soupTime.value=t;steamMaterial.uniforms.uTime.value=t;showPieces(pots,t);},dispose(){if(disposed)return;disposed=true;group.removeFromParent();for(const g of ownedGeometries)g.dispose();for(const m of ownedMaterials)m.dispose();for(const t of ownedTextures)t.dispose();},tables:plan.tables,seats:plan.seats,solids:plan.solids,pattern:plan.pattern};
}
