import {createWallFinish} from './wall-finish190.js?v=campus-296&rev=296';
import * as T from './vendor/three.module.js';
import {DORM_BUNKS,DORM_BEDS,DORM_SEATS,DORM_SOLIDS,DORM_WALK_SOLIDS,DORM_PILLOW,DORM_CABINET,DORM_ROOM_BOUNDS,DORM_ROOMS,DORM_SHELL_SOLIDS,DORM_CORRIDOR_SOLIDS,DORM_CEILINGS,DORM_HALL_CABINETS,DORM_TABLE_Z,DORM_BUNK_ROWS,dormDoorPose,dormDoorSolids,dormPoint,dormCabinetDoorPose,dormCabinetDoorSolids} from './dorm-layout70.js?v=campus-293&rev=293';
export * from './dorm-layout70.js?v=campus-293&rev=293';

const stateValue=(source,id,fallback)=>{const entry=source instanceof Map?source.get(id):source?.[id];return entry==null?fallback:typeof entry==='number'?Math.max(0,Math.min(1,entry)):typeof entry==='object'?!!entry.open:!!entry;};
const damp=(a,b,dt)=>a+(b-a)*(1-Math.exp(-10*Math.max(0,Math.min(.1,Number.isFinite(dt)?dt:0))));
export function createDormRoom({parent,box,rounded,mat,texture,bakeStatic,finishes={}}){
 const group=new T.Group();group.name='dorm-classroom-furniture';parent.add(group);
 const fixed=new T.Group();fixed.name='dorm-fixed-furniture';group.add(fixed);
 const geometries=new Set(),materials=new Set(),textures=new Set(),borrowed=new Set();
 const own=g=>(geometries.add(g),g),material=(c,o={})=>{const m=mat(c,o);materials.add(m);return m;};
 const render=(g,m,p,root=fixed,r=null)=>{const o=new T.Mesh(g,m);o.position.set(...p);if(r)o.rotation.set(...r);o.castShadow=o.receiveShadow=true;root.add(o);return o;};
 // BV1KPCyzhEmT 06:41, 07:29. The bed frames are pale beside the warmer tabletop.
 const woodMap=texture(256,512,(c,w,h)=>{c.fillStyle='#d8cbb7';c.fillRect(0,0,w,h);for(let i=0;i<96;i++){const x=(i*37.71)%w;c.strokeStyle=i%4?'rgba(74,44,21,.10)':'rgba(246,211,150,.15)';c.lineWidth=.7+(i%3)*.4;c.beginPath();c.moveTo(x,0);c.bezierCurveTo(x+Math.sin(i)*4,h*.3,x+Math.cos(i)*5,h*.7,x,h);c.stroke();}});textures.add(woodMap);
 const plaidMap=finishes.cloth||texture(512,512,(c,w,h)=>{c.fillStyle='#839699';c.fillRect(0,0,w,h);for(let i=0;i<4;i++){const n=i*128;c.fillStyle='rgba(204,204,180,.42)';c.fillRect(n+8,0,49,h);c.fillRect(0,n+8,w,49);c.fillStyle='rgba(25,46,53,.68)';c.fillRect(n+72,0,24,h);c.fillRect(0,n+72,w,24);c.fillStyle='rgba(9,27,36,.80)';c.fillRect(n+101,0,5,h);c.fillRect(0,n+101,w,5);c.fillStyle='rgba(220,221,198,.72)';c.fillRect(n+111,0,3,h);c.fillRect(0,n+111,w,3);}for(let y=0;y<h;y+=4){c.fillStyle=y%8?'rgba(230,230,213,.045)':'rgba(15,34,38,.055)';c.fillRect(0,y,w,1);}});if(!finishes.cloth)textures.add(plaidMap);
 const tableWood=material('#ba987c',{map:finishes.veneer||woodMap,roughness:.48});
 const wood=material('#fff',{map:woodMap,roughness:.62}),endWood=material('#b9ab97',{roughness:.71}),recess=material('#594a36',{roughness:.82}),bracket=material('#55594f',{metalness:.38,roughness:.55}),mattressMat=material('#d7e6ff',{map:plaidMap,roughness:.94}),pillowMat=material('#dbdad0',{roughness:.98}),pipingMat=material('#516268',{roughness:.91});
 // A separate enclosed dormitory, not the classroom shell with beds pasted in.
 const floorMap=texture(512,512,(c,w,h)=>{c.fillStyle='#929d9e';c.fillRect(0,0,w,h);let seed=801;const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);for(let i=0;i<2400;i++){const x=rand()*w,y=rand()*h,size=1+rand()*3;c.fillStyle=['#b7bdb8','#748282','#c4c6bc','#818d8b'][i%4];c.beginPath();c.moveTo(x,y);c.lineTo(x+size,y+.4);c.lineTo(x+size*.4,y+size);c.closePath();c.fill();}c.strokeStyle='#7e8988';c.lineWidth=1;c.strokeRect(.5,.5,w-1,h-1);});textures.add(floorMap);floorMap.wrapS=floorMap.wrapT=T.RepeatWrapping;floorMap.repeat.set(4,9);
 const plasterMap=texture(256,256,(c,w,h)=>{c.fillStyle='#dfdaca';c.fillRect(0,0,w,h);for(let i=0;i<1800;i++){c.fillStyle=i%2?'rgba(95,95,81,.035)':'rgba(255,255,245,.05)';c.fillRect((i*83.7)%w,(i*37.41)%h,1+i%3,1);}});textures.add(plasterMap);
 const plaster=material('#fff',{map:plasterMap,roughness:.92}),trim=material('#5b7f79',{roughness:.72}),paint=material('#a8bdb9',{roughness:.62}),steel=material('#a2b0a6',{metalness:.28,roughness:.55}),blue=material('#497d83',{roughness:.68}),curtainMat=material('#43878b',{roughness:.96,side:T.DoubleSide});
 const doors=new Map();
 const b=DORM_ROOM_BOUNDS,w=b.maxX-b.minX,d=b.maxZ-b.minZ;
 // BV1LsWj6eEEU 30:00 and 30:40. Lighter upward-facing rails and cloth
 // catch the window return. Keep the lower bunks and the ceiling in shade.
 // Resolve the mirrored rooms after static batching, including the moving
 // cabinet doors. No extra light or shadow maps are needed.
 const xs=DORM_ROOMS.map(room=>room.x),zs=DORM_ROOMS.map(room=>room.z);
 const portals=new T.Vector4(Math.min(...xs),Math.max(...xs),Math.min(...zs),Math.max(...zs));
 function roomBounce(surface,table=false){
  surface.onBeforeCompile=shader=>{
   shader.uniforms.dormPortals={value:portals};
   shader.vertexShader='varying vec3 dormLocal; uniform vec4 dormPortals;\n'+shader.vertexShader.replace('#include <worldpos_vertex>',`#include <worldpos_vertex>
    vec3 pos=(modelMatrix*vec4(transformed,1.)).xyz;
    vec2 bank=step(.5*(dormPortals.xz+dormPortals.yw),pos.xz);
    vec2 delta=pos.xz-mix(dormPortals.xz,dormPortals.yw,bank);
    float side=2.*bank.x-1.;
    dormLocal=vec3(-side*delta.y,pos.y,side*delta.x);`);
   shader.fragmentShader='varying vec3 dormLocal;\n'+shader.fragmentShader.replace('#include <aomap_fragment>',`#include <aomap_fragment>
    float upwards=clamp(dot(normal,viewMatrix[1].xyz),0.,1.);
    float windowSide=smoothstep(.7,${d},dormLocal.z);
    float high=smoothstep(.18,1.92,dormLocal.y)*(1.-smoothstep(2.9,3.48,dormLocal.y));
    vec3 bounce=vec3(.043,.029,.009)*(.34+.65*high+.88*upwards);
    bounce+=vec3(.011,.021,.036)*windowSide*(.15+.85*upwards);
    ${table?`
     vec2 point=dormLocal.xz-vec2(0.,${DORM_TABLE_Z});
     vec2 extent=point/vec2(.51,.72);
     float pool=1.-smoothstep(.02,1.63,dot(extent,extent));
     bounce+=vec3(.109,.059,.020)*pool*upwards;
     float flask=length(point-vec2(-.24,-.28));
     float cup=min(length(point-vec2(.12,-.17)),length(point-vec2(.30,-.17)));
     float contact=min(smoothstep(.076,.177,flask),smoothstep(.027,.080,cup));
     float occlusion=mix(.26,1.,contact);
     reflectedLight.directDiffuse*=occlusion;
     reflectedLight.indirectDiffuse*=occlusion;
     bounce*=occlusion;`:''}
    reflectedLight.indirectDiffuse+=diffuseColor.rgb*bounce;`);
  };
  surface.customProgramCacheKey=()=>table?'dorm-table-bounce':'dorm-window-bounce';
 }
 for(const surface of [wood,endWood,mattressMat,pillowMat,plaster,paint,curtainMat])roomBounce(surface);
 roomBounce(tableWood,true);
 const glassMap=texture(64,128,(c,w,h)=>{
  const sky=c.createLinearGradient(0,0,0,h);
  sky.addColorStop(0,'#52778c');sky.addColorStop(.26,'#96bfd2');sky.addColorStop(.86,'#6892af');sky.addColorStop(1,'#435e70');
  c.fillStyle=sky;c.fillRect(0,0,w,h);
  const edge=c.createLinearGradient(0,0,w,0);
  for(const [x,a] of [[0,.48],[.08,.05],[.5,0],[.92,.05],[1,.48]])edge.addColorStop(x,`rgba(12,30,48,${a})`);
  c.fillStyle=edge;c.fillRect(0,0,w,h);
 });textures.add(glassMap);
 const sashMat=material('#385567',{roughness:.47});
 const floorGeo=own(new T.PlaneGeometry(w,d)),floorMat=material('#fff',{map:floorMap,roughness:.88}),ceilingMat=material('#677371',{roughness:.96}),pane=material('#cedee8',{map:glassMap,roughness:.34,emissive:'#526d8e',emissiveMap:glassMap,emissiveIntensity:.33});
 // Use room-local metres for the feet of the table and the two opposing bunk rows.
 const rowX=Math.abs(DORM_BUNKS[0].z-DORM_ROOMS[0].z);
 floorMap.repeat.set(4,6);
 floorMat.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <aomap_fragment>',`#include <aomap_fragment>
   vec2 roomUV=vMapUv/vec2(4.,6.);
   vec2 localXZ=vec2(abs(roomUV.x-.5)*${w},(1.-roomUV.y)*${d});
   vec2 desk=vec2(localXZ.x,abs(localXZ.y-${DORM_TABLE_Z}));
   vec2 bunk=vec2(abs(localXZ.x-${rowX}),min(abs(localXZ.y-${DORM_BUNK_ROWS[0]}),abs(localXZ.y-${DORM_BUNK_ROWS[1]})));
   float foot=min(length(desk-vec2(.445,.65)),length(bunk-vec2(.65,1.22)));
   float tableEdge=length(max(vec2(0.),desk-vec2(.34,.56)));
   float bedEdge=length(max(vec2(0.),bunk-vec2(.57,1.12)));
   float contact=(.36+.64*smoothstep(.02,.17,foot))*(.74+.26*smoothstep(.0,.46,min(tableEdge,bedEdge)));
   float lightEnd=1.-smoothstep(.04,.64,roomUV.y);
   float sash=(1.-smoothstep(.29,.48,abs(roomUV.x-.5)))*smoothstep(.018,.07,abs(roomUV.x-.5));
   reflectedLight.indirectDiffuse+=diffuseColor.rgb*(vec3(.015,.011,.003)+vec3(.016,.029,.043)*lightEnd*sash);
   reflectedLight.indirectDiffuse*=contact*mix(.74,1.0,smoothstep(.06,.28,min(roomUV.x,1.-roomUV.x)));
   reflectedLight.directDiffuse*=contact;`);
 };floorMat.customProgramCacheKey=()=> 'dorm-window-on-floor91';
 const hallPaint=material('#fff',{map:plasterMap,roughness:.92});
 const finish=createWallFinish(textures);finish.set('dorm');finish.bind(hallPaint);
 for(const wall of [...DORM_SHELL_SOLIDS,...DORM_CORRIDOR_SOLIDS,...DORM_CEILINGS]){
  const mesh=box(wall.id.includes('ceiling')?ceilingMat:wall.id.startsWith('dorm-hall-')||wall.id.includes('-entry-')?hallPaint:plaster,[(wall.minX+wall.maxX)/2,(wall.minY+wall.maxY)/2,(wall.minZ+wall.maxZ)/2],[wall.maxX-wall.minX,wall.maxY-wall.minY,wall.maxZ-wall.minZ],null,fixed);mesh.name=wall.id;
 }
 // Separate numbered rooms share the corridor; no shared walls across a doorway.
 for(const wall of DORM_CORRIDOR_SOLIDS.filter(v=>v.minY===0)){
  const x=wall.id.includes('left')?7.415:12.425,z=(wall.minZ+wall.maxZ)/2;
  box(trim,[x,.09,z],[.03,.18,wall.maxZ-wall.minZ],null,fixed);
 }
 // Keep the notices clear of the numbers and the door trim.
 const noticeZ=6.4;
 for(const [index,key] of ['dormclean','dormday'].entries()){
  const map=typeof Image==='undefined'?new T.Texture():new T.TextureLoader().load(new URL('./assets/posters/'+key+'190.webp',import.meta.url).href);
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;textures.add(map);
  render(own(new T.PlaneGeometry(.55,.55*1.5)),material('#fff',{map,roughness:.96}),[7.408,1.98,noticeZ+(index-.5)*.65],fixed,[0,Math.PI/2,0]).name='dorm-hall-print-'+index;
 }
 const hallWood=material('#884830',{roughness:.68}),inset=material('#733c29',{roughness:.75});
 for(const cab of DORM_HALL_CABINETS){
  const x=(cab.minX+cab.maxX)/2,z=(cab.minZ+cab.maxZ)/2,w=cab.maxX-cab.minX,d=cab.maxZ-cab.minZ;
  const cabinet=new T.Group();cabinet.name=cab.id;fixed.add(cabinet);
  cabinet.position.set(x,0,z);cabinet.rotation.y=w>d?Math.PI:-Math.PI/2;
  const length=Math.max(w,d),depth=Math.min(w,d),step=length/4;
  box(inset,[0,.49,0],[length,.94,depth],null,cabinet);
  box(hallWood,[0,.955,0],[length+.03,.05,depth+.028],null,cabinet);
  for(const [i,n] of [-1.5,-.5,.5,1.5].entries()){
   const u=step*n;
   box(hallWood,[u,.401,depth/2],[step-.014,.63,.018],null,cabinet);
   box(hallWood,[u,.825,depth/2],[step-.014,.17,.018],null,cabinet);
   box(bracket,[u,.825,depth/2+.02],[.122,.023,.028],null,cabinet);
   box(bracket,[u+(i%2?-.12:.12),.59,depth/2+.02],[.026,.12,.022],null,cabinet);
  }
 }
 const cups=[material('#bf645c',{roughness:.58}),material('#637d97',{roughness:.58})];
 const turned=profile=>own(new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),20));
 const bottleGeo=turned([[0,0],[.087,0],[.095,.01],[.095,.027],[.091,.033],[.091,.29],[.088,.305],[.074,.326],[.072,.34],[0,.34]]);
 const capGeo=turned([[.074,.322],[.083,.331],[.083,.347],[.066,.35],[.062,.373],[.048,.383],[.048,.397],[.044,.405],[0,.405]]);
 const enamel=material('#c9d6cf',{roughness:.33}),aqua=material('#337ca5',{roughness:.42,metalness:.12});
 for(const surface of [enamel,aqua,...cups])roomBounce(surface);
 const handle=own(new T.TorusGeometry(.07,.012,5,12,Math.PI)),cupGeo=own(new T.CylinderGeometry(.046,.038,.073,12,1,true)),cupBaseGeo=own(new T.CylinderGeometry(.037,.037,.006,12));
 const doorPaint=material('#91b8bb',{roughness:.7}),doorDark=material('#466e75',{roughness:.68}),doorMetal=material('#b2beb6',{roughness:.44,metalness:.5}),numberGeo=own(new T.PlaneGeometry(.57,.57));
 for(const room of DORM_ROOMS){
  const interior=new T.Group();interior.name='dorm-interior-'+room.id;interior.position.set(room.x,0,room.z);interior.rotation.y=room.yaw;fixed.add(interior);
  const floor=render(floorGeo,floorMat,[0,.009,d/2],interior,[-Math.PI/2,0,0]);floor.name='dorm-terrazzo-floor-'+room.id;floor.castShadow=false;
  // Fill the thickness of the portal with the same floor material.
  box(floorMat,[0,-.015,-.1],[1.6,.04,.2],null,interior);
  for(const x of[-3.085,3.085])box(trim,[x,.09,d/2],[.03,.18,d],null,interior);
  box(trim,[0,.09,d-.015],[w,.18,.03],null,interior);
  for(const x of[-1.95,1.95]){box(trim,[x,.09,.015],[2.3,.18,.03],null,interior);}
  for(const x of[-.835,.835])box(blue,[x,1.53,-.1],[.07,3.06,.25],null,interior);box(blue,[0,3.065,-.1],[1.74,.07,.25],null,interior);
  const windowGroup=new T.Group();windowGroup.name='dorm-end-window-'+room.id;windowGroup.position.set(0,1.99,d-.13);interior.add(windowGroup);
  box(blue,[0,0,0],[4.56,2.21,.12],null,windowGroup);
  for(const x of[-1.65,-.55,.55,1.65]){
   box(pane,[x,-.27,-.073],[1.045,1.51,.025],null,windowGroup);
   box(pane,[x,.795,-.073],[1.045,.47,.025],null,windowGroup);
  }
  for(const x of[-1.1,0,1.1])box(sashMat,[x,0,-.103],[.045,2.12,.04],null,windowGroup);
  box(sashMat,[0,.523,-.106],[4.47,.045,.045],null,windowGroup);
  box(paint,[0,-1.126,-.03],[4.70,.07,.28],null,windowGroup);
  for(const x of[-2.34,2.34]){const g=own(new T.PlaneGeometry(.58,2.48,18,1)),a=g.attributes.position;for(let i=0;i<a.count;i++)a.setZ(i,.042*Math.cos(a.getX(i)*57));g.computeVertexNormals();render(g,curtainMat,[x,-.08,-.18],windowGroup);}
  box(steel,[0,1.24,-.16],[5.39,.035,.035],null,windowGroup);
  const table=new T.Group();table.name='dorm-centre-table-'+room.id;table.position.set(0,0,DORM_TABLE_Z);interior.add(table);
  rounded(tableWood,[0,.7575,0],[1.02,.045,1.44],.009,null,table);
  for(const x of[-.445,.445])for(const z of[-.65,.65])box(paint,[x,.3675,z],[.044,.735,.044],null,table);
  for(const x of[-.445,.445])box(paint,[x,.19,0],[.04,.035,1.30],null,table);
  render(bottleGeo,enamel,[-.24,.78,-.28],table);
  render(capGeo,aqua,[-.24,.78,-.28],table);
  render(handle,aqua,[-.325,.98,-.28],table,[0,0,Math.PI/2]);
  for(const [i,x] of [.12,.30].entries()){render(cupGeo,cups[i],[x,.817,-.17],table);render(cupBaseGeo,cups[i],[x,.784,-.17],table);}
  rounded(paint,[-2.96,2.97,DORM_BUNK_ROWS[0]],[.25,.39,1.16],.03,null,interior).name='dorm-air-conditioner-'+room.id;
  for(let k=0;k<5;k++)box(trim,[-2.827,2.84+k*.019,DORM_BUNK_ROWS[0]],[.012,.009,.94],null,interior);
  for(const x of[-1.03,1.03]){box(paint,[x,3.405,d/2],[.23,.07,1.29],null,interior);box(pillowMat,[x,3.362,d/2],[.115,.016,1.12],null,interior);}
  // Number plaque stays on the wall when the door swings, as in the reference.
  const numberMap=texture(256,256,(c,w,h)=>{c.clearRect(0,0,w,h);c.fillStyle='#edf0e2';c.beginPath();c.arc(w/2,h/2,116,0,Math.PI*2);c.fill();c.strokeStyle='#788d8c';c.lineWidth=8;c.stroke();c.fillStyle='#49636a';c.font='bold 166px sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(String(room.id),w/2,h/2+5);});textures.add(numberMap);
  render(numberGeo,material('#fff',{map:numberMap,transparent:true,roughness:.84,depthWrite:false}),[1.22,2.33,-.214],interior,[0,Math.PI,0]).name='dorm-number-'+room.id;
  const pose=dormDoorPose(room.id),hinge=new T.Group();hinge.name='dorm-room-door-hinge-'+room.id;hinge.position.set(pose.x,pose.y,pose.z);hinge.rotation.y=pose.angle;group.add(hinge);
  const panel=box(doorPaint,[.8,1.52,0],[1.6,3.04,.05],null,hinge);panel.name='dorm-room-door-'+room.id;
  for(const side of[-1,1]){
   box(doorDark,[.8,2.12,side*.029],[1.08,1.15,.018],null,hinge);box(pane,[.8,2.12,side*.041],[.94,1.01,.012],null,hinge);
   box(doorDark,[.8,.53,side*.029],[1.19,.57,.016],null,hinge);box(doorPaint,[.8,.53,side*.042],[1.06,.44,.012],null,hinge);
   rounded(doorMetal,[1.42,1.12,side*.063],[.06,.25,.06],.012,null,hinge);rounded(doorDark,[1.34,1.16,side*.10],[.2,.035,.04],.009,null,hinge);
  }
  hinge.traverse(o=>{o.userData.animated=true;o.userData.interaction='dorm-door';o.userData.roomId=room.id;});
  doors.set(room.id,{group:hinge,panel,target:hinge,open:1});
 }
 const screwGeo=own(new T.CylinderGeometry(.018,.018,.008,8)),pickGeo=own(new T.BoxGeometry(2.27,.10,1.18)),pickMaterial=new T.MeshBasicMaterial({visible:false});materials.add(pickMaterial);
 const beds=new Map(),cabinets=new Map();
 for(const b of DORM_BUNKS){
  const frame=new T.Group();frame.name='dorm-bunk-'+b.id;frame.position.set(b.x,0,b.z);frame.rotation.y=b.yaw;fixed.add(frame);
  // Stack the two personal cupboards on a continuous wooden pedestal, as
  // seen beside the bunks; the upper cupboard must not float in the gap.
  box(wood,[DORM_CABINET.x,DORM_CABINET.bottom/2,DORM_CABINET.z],[DORM_CABINET.width,DORM_CABINET.bottom,DORM_CABINET.depth],null,frame);
  box(wood,[DORM_CABINET.x,2.21,DORM_CABINET.z],[DORM_CABINET.width,.54,DORM_CABINET.depth],null,frame);
  for(const x of[-1.22,1.22])for(const z of[-.65,.65]){box(wood,[x,1.5175,z],[.12,2.985,.10],null,frame);box(endWood,[x,.05,z],[.125,.10,.105],null,frame);}
  for(const level of[0,1]){
   const bed=DORM_BEDS[b.id*2+level],base=bed.supportHeight-.64;
   for(const z of[-.65,.65])box(wood,[0,.445+base,z],[2.46,.15,.075],null,frame);
   for(const x of[-1.22,1.22]){box(wood,[x,.445+base,0],[.10,.15,1.30],null,frame);box(wood,[x,.955+base,0],[.10,.11,1.30],null,frame);box(endWood,[x,.76+base,0],[.065,.07,1.25],null,frame);}
   box(endWood,[0,.402+base,0],[2.34,.04,1.23],null,frame);
   rounded(mattressMat,[0,.55+base,0],[2.34,.18,1.23],.025,null,frame).name='dorm-mattress-'+bed.id;
   const p=DORM_PILLOW,cy=bed.supportHeight+p.aboveMattress;
   rounded(pillowMat,[p.x,cy,p.z],[p.width,p.height,p.depth],.06,null,frame).name='dorm-pillow-'+bed.id;
   for(const end of [-1,1])rounded(pipingMat,[p.x,cy-.002,p.z+end*.455],[.419,.011,.012],.004,null,frame);
   rounded(pipingMat,[p.x,cy-.047,p.z],[.50,.022,.945],.01,null,frame);
   const target=new T.Group();target.name='dorm-bed-target-'+bed.id;target.userData={animated:true,bedId:bed.id,seatId:bed.id,interaction:'bed',kind:'dorm'};group.add(target);
   const mattressTarget=render(pickGeo,pickMaterial,[b.x,bed.supportHeight-.05,b.z],target);mattressTarget.rotation.y=b.yaw;
   // The visible ladder provides aisle access to the upper bunk; the solid
   // platform otherwise correctly occludes a target inside the mattress.
   if(level){const ladder=dormPoint(b,.885,.86),access=render(own(new T.BoxGeometry(.52,1.38,.13)),pickMaterial,[ladder.x,1.42,ladder.z],target);access.rotation.y=b.yaw;access.name='dorm-upper-ladder-target-'+bed.id;access.userData={...target.userData};}
   const seatTarget=new T.Object3D();seatTarget.name='dorm-seat-anchor-'+bed.id;seatTarget.position.set(bed.x,bed.supportHeight,bed.z);group.add(seatTarget);
   const lieTarget=new T.Object3D();lieTarget.position.set(bed.lieX,bed.supportHeight,bed.lieZ);lieTarget.rotation.y=bed.lieYaw;group.add(lieTarget);
   const exitTarget=new T.Object3D();exitTarget.position.set(bed.exitX,0,bed.exitZ);group.add(exitTarget);
   beds.set(bed.id,{...bed,group:frame,target,bed:target,seatTarget,lieTarget,exitTarget});
  }
  box(wood,[0,2.785,-.65],[2.44,.11,.07],null,frame);box(wood,[-.34,2.785,.65],[1.76,.11,.07],null,frame);
  for(const x of[-1.22,-.54,.54,1.22])box(wood,[x,2.625,-.65],[.055,.30,.06],null,frame);
  for(const x of[-1.22,-.54,.50])box(wood,[x,2.625,.65],[.055,.30,.06],null,frame);
  for(const x of[.63,1.14])box(wood,[x,1.44,.80],[.07,2.83,.09],[-.038,0,0],frame);
  for(let n=0;n<8;n++)box(endWood,[.885,.25+n*.31,.80],[.50,.07,.12],null,frame);
  if(b.row!==1){const towelGeo=own(new T.PlaneGeometry(.35,.53,8,10)),p=towelGeo.attributes.position;for(let i=0;i<p.count;i++)p.setZ(i,.014*Math.cos(p.getX(i)*38)+.01*Math.sin(p.getY(i)*10));towelGeo.computeVertexNormals();render(towelGeo,curtainMat,[-.74,2.13,.70],frame);}
  for(const z of[-.705,.705])for(const x of[-1.22,1.22])for(const y of[1.015,2.265,2.785])render(screwGeo,bracket,[x,y,z],frame,[Math.PI/2,0,0]);
 }
 for(const bed of DORM_BEDS){
  const c=DORM_CABINET,y=bed.cabinetY,cabinet=new T.Group();cabinet.name='dorm-cabinet-'+bed.id;cabinet.position.set(bed.cabinetX,y,bed.cabinetZ);cabinet.rotation.y=bed.cabinetYaw;fixed.add(cabinet);
  box(wood,[0,c.height/2,-c.depth/2+.017],[c.width,c.height,.034],null,cabinet);
  for(const x of[-c.width/2+.017,c.width/2-.017])box(wood,[x,c.height/2,0],[.034,c.height,c.depth],null,cabinet);
  for(const shelfY of[.017,c.height-.017])box(wood,[0,shelfY,0],[c.width,.034,c.depth],null,cabinet);
  // The open interior stays genuinely hollow; the source shows food on this shelf.
  box(recess,[0,.039,0],[c.width-.07,.008,c.depth-.06],null,cabinet);
  const pose=dormCabinetDoorPose(bed.id),door=new T.Group();door.name='dorm-cabinet-hinge-'+bed.id;door.position.set(pose.x,pose.y,pose.z);door.rotation.y=pose.angle;group.add(door);
  const panel=box(wood,[c.width/2,c.height/2,0],[c.width,c.height,.035],null,door);panel.name='dorm-cabinet-door-'+bed.id;panel.userData={animated:true,bedId:bed.id,seatId:bed.id,cabinetId:bed.id,interaction:'cabinet'};
  for(const x of[.04,c.width-.04])box(endWood,[x,c.height/2,.020],[.025,c.height-.05,.009],null,door);
  rounded(bracket,[c.width-.14,c.height*.53,.041],[.13,.025,.035],.008,null,door);
  door.traverse(o=>{o.userData.animated=true;});
  const foodAnchor=new T.Group();foodAnchor.name='dorm-food-anchor-'+bed.id;foodAnchor.position.set(bed.cabinetX,bed.foodY,bed.cabinetZ);foodAnchor.rotation.y=bed.cabinetYaw;group.add(foodAnchor);
  cabinets.set(bed.id,{group:cabinet,door,panel,target:panel,foodAnchor,foodAnchors:[foodAnchor],open:0,openness:0,bedId:bed.id,solids:()=>dormCabinetDoorSolids(bed.id,cabinets.get(bed.id).open)});
 }
 fixed.traverse(o=>{if(o.isMesh&&!geometries.has(o.geometry))borrowed.add(o.geometry);});
 if(bakeStatic){bakeStatic(fixed);fixed.traverse(o=>{if(o.isMesh&&!borrowed.has(o.geometry))geometries.add(o.geometry);});}
 let disposed=false;
 return{group,beds,seats:beds,cabinets,doors,solids:DORM_SOLIDS,walkSolids:DORM_WALK_SOLIDS,
  update(state={},dt=0){
   if(disposed)return;const people=[...(state.students||[]),...(state.player?[state.player]:[])];
   for(const[id,door]of doors){door.open=stateValue(state.dormDoors,id,1);door.group.rotation.y=dormDoorPose(id,door.open).angle;}
   for(const[id,c]of cabinets){const local=(state.player?.bedId??state.player?.seatId)===id&&state.player?.seated&&state.drawer?.open,remote=people.some(p=>(p.bedId??p.seatId)===id&&p.seated&&(p.drawerOpen??p.drawer?.open));const cabinetState=stateValue(state.dormCabinets,id,!!(local||remote));c.open=typeof cabinetState==='number'?cabinetState:damp(c.open,cabinetState?1:0,dt);c.openness=c.open;c.door.rotation.y=dormCabinetDoorPose(id,c.open).angle;}
  },
  dynamicSolids(){return[...[...cabinets].flatMap(([id,c])=>dormCabinetDoorSolids(id,c.open)),...[...doors].flatMap(([id,d])=>dormDoorSolids(id,d.open))];},
  dispose(){if(disposed)return;disposed=true;group.removeFromParent();for(const g of geometries)g.dispose();for(const m of materials)m.dispose();for(const t of textures)t.dispose();}
 };
}
