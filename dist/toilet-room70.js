import {drawWashroomTiles} from './wall-finish190.js?v=campus-296&rev=373';
import * as T from './vendor/three.module.js';
import {surfaceDetail} from './surface-detail330.js?v=campus-330&rev=330';
import {placeFurniture67} from './furniture-assets67.js?v=campus-99';
import {TOILET_BOUNDS,stallPoint,stallFrontZ,stallHeight,stallDoorHeight,hasLeftPanel,hasRightPanel,stallWidth,stallDoor,stallPiers,toiletPlanForSeats,toiletDoorPose,TOILET_STALL_SIZE,TOILET_CABINET,TOILET_SHELVES,TOILET_TRACK,toiletCabinetDoorPose,toiletDoorSolids,toiletCabinetDoorSolids} from './toilet-layout70.js?v=campus-299&rev=373';
export * from './toilet-layout70.js?v=campus-299&rev=373';

function ellipseRing(outerX,outerZ,innerX,innerZ,height){
 const shape=new T.Shape();shape.absellipse(0,0,outerX,outerZ,0,Math.PI*2,false);const hole=new T.Path();hole.absellipse(0,0,innerX,innerZ,0,Math.PI*2,true);shape.holes.push(hole);
 const g=new T.ExtrudeGeometry(shape,{depth:height,steps:1,curveSegments:24,bevelEnabled:true,bevelThickness:.006,bevelSize:.008,bevelSegments:2});g.rotateX(-Math.PI/2);return g;
}
function getState(source,id,fallback=false){
 const entry=source instanceof Map?source.get(id):source?.[id];
 const value=entry&&typeof entry==='object'?entry.openness??entry.open:entry;
 return value==null?fallback:typeof value==='number'?Math.max(0,Math.min(1,value)):Boolean(value);
}
const damp=(from,to,dt)=>from+(to-from)*(1-Math.exp(-10*Math.max(0,Math.min(.1,Number.isFinite(dt)?dt:0))));

export function toiletFixtures({own,render,rounded,box,porcelain,seatMat,water,steel}){
 const bowlGeo=own(new T.LatheGeometry([[.10,.09],[.20,.13],[.25,.20],[.31,.33],[.325,.41],[.32,.45],[.27,.455],[.253,.39],[.21,.30],[.135,.25],[0,.24]].map(([r,y])=>new T.Vector2(r,y)),32));bowlGeo.scale(1,1,1.28);
 const pedestalGeo=own(new T.LatheGeometry([[0,0],[.18,0],[.20,.035],[.14,.11],[.12,.22],[.18,.29],[0,.29]].map(([r,y])=>new T.Vector2(r,y)),24));pedestalGeo.scale(1,1,1.18);
 const ringGeo=own(ellipseRing(.334,.425,.245,.323,.024));const lidGeo=own(new T.ExtrudeGeometry(new T.Shape().absellipse(0,0,.325,.415,0,Math.PI*2,false),{depth:.018,steps:1,curveSegments:24,bevelEnabled:true,bevelThickness:.004,bevelSize:.005,bevelSegments:1}));lidGeo.translate(0,0,-.009);
 const waterGeo=own(new T.CircleGeometry(.145,32));waterGeo.scale(1,1.20,1);
 return function place(fixture){
  const supplied=placeFurniture67(fixture,'toilet');
  if(supplied){
   // The imported porcelain has its own normal and glaze maps. Use their
   // variation with a dielectric reflection, including in the bus washroom.
   supplied.traverse(o=>{if(o.isMesh)for(const m of [o.material].flat()){
    m.metalness=.08;m.userData.campusReflection=.72;
   }});
  }else{
  render(pedestalGeo,porcelain,[0,0,0],fixture);render(bowlGeo,porcelain,[0,0,0],fixture);render(ringGeo,seatMat,[0,.46,0],fixture);
  const surface=render(waterGeo,water,[0,.252,-.015],fixture,[-Math.PI/2,0,0]);surface.castShadow=false;
  rounded(porcelain,[0,.66,-.47],[.61,.42,.28],.045,null,fixture);rounded(seatMat,[0,.875,-.47],[.64,.035,.31],.012,null,fixture);
  render(lidGeo,seatMat,[0,.90,-.295],fixture);
  for(const x of[-.13,.13])box(steel,[x,.485,-.30],[.055,.025,.08],null,fixture);
  rounded(steel,[.23,.84,-.31],[.07,.026,.04],.006,null,fixture);fixture.scale.setScalar(.76);
  }
  fixture.scale.x*=1.22;fixture.scale.z*=1.22;
 };
}

export function createToiletRoom({daylight,parent,box,rounded,mat,texture,bakeStatic,batchHardware,finishes={},layoutSeats,plan=toiletPlanForSeats(layoutSeats),standaloneFloor=true}){
 const stallsById=new Map(plan.stalls.map(s=>[s.id,s]));
 const group=new T.Group();group.name='toilet-classroom-furniture';parent.add(group);
 const fixed=new T.Group();fixed.name='toilet-fixed-partitions';group.add(fixed);
 const geometries=new Set(),materials=new Set(),textures=new Set(),borrowedGeometry=new Set();
 const own=g=>(geometries.add(g),g),material=(c,o={})=>{const m=mat(c,o);materials.add(m);return m;};
 const render=(g,m,p,root=fixed,r=null)=>{const mesh=new T.Mesh(g,m);mesh.position.set(...p);if(r)mesh.rotation.set(...r);mesh.castShadow=mesh.receiveShadow=true;root.add(mesh);return mesh;};
 const leaf=stallDoor(plan.stalls[0]);
 const coach=plan.pattern==='coach-washroom';
 // Only the height gradient uses panel UVs. The finish below is metered
 // independently so the speckle stays round on the full-width back wall.
 const compactLaminate=texture(1,256,(c,w,h)=>{
  // BV18CWa6iE7r 00:36 and 01:21. Daylight already shades the lower
  // panels so keep the laminate pale all the way down to its bottom edge.
  const g=c.createLinearGradient(0,0,0,h);
  g.addColorStop(0,coach?'#fffef9':'#f3f5f5');
  g.addColorStop(.20,coach?'#f1f1ef':'#eceff1');
  g.addColorStop(.77,coach?'#e2e5e6':'#e8ecf0');
  g.addColorStop(1,coach?'#c4cdda':'#d7dde4');
  c.fillStyle=g;c.fillRect(0,0,w,h);
 });textures.add(compactLaminate);
 const panel=material('#fff',{map:compactLaminate,roughness:.73,metalness:0}),edge=material('#303a3a',{roughness:.58}),feet=material('#784d47',{roughness:.56}),porcelain=material('#e7e7db',{roughness:.24}),seatMat=material('#f4f2e5',{roughness:.31}),inside=material('#afb5a7',{roughness:.36}),water=material('#8fa79a',{roughness:.18,metalness:.06}),steel=material('#a3aaa5',{metalness:.56,roughness:.31});
 if(!coach){
  panel.color.set('#dbe0e0');
  panel.roughness=.68;
  edge.color.set('#35353a');
  feet.color.copy(edge.color);
 }
 daylight?.bind(panel,standaloneFloor?'toiletPanel':'fixture');
 for(const m of [porcelain,seatMat,steel])daylight?.bind(m,'fixture');
 surfaceDetail(panel,'enamel',coach?1.24:.64);
 surfaceDetail(edge,'polymer');
 surfaceDetail(feet,'rubber');
 surfaceDetail(steel,'steel',1.12,.64);
 // These are the local fallback materials. The supplied toilet meshes
 // keep their own glaze, normals and roughness in both washrooms.
 surfaceDetail(porcelain,'ceramic');
 surfaceDetail(seatMat,'polymer',.55);
 const woodMap=texture(256,512,(c,w,h)=>{c.fillStyle='#c7bda8';c.fillRect(0,0,w,h);for(let i=0;i<85;i++){const x=(i*43.271)%w;c.strokeStyle=i%3?'rgba(101,77,45,.024)':'rgba(255,241,196,.13)';c.lineWidth=.5+(i%3)*.35;c.beginPath();c.moveTo(x,0);c.bezierCurveTo(x+Math.sin(i)*3,h*.3,x+Math.cos(i)*3,h*.7,x,h);c.stroke();}});textures.add(woodMap);const wood=material('#fff',{map:woodMap,bumpMap:woodMap,bumpScale:.0014,roughness:.60}),shelf=material('#786443',{roughness:.76});
 if(standaloneFloor){
  // BV1LsWj6eEEU 23:00, 25:00. Small cool tiles with a low-contrast
  // mineral joint. Keep the channel-packed relief registered to the glaze.
  const {minX,maxX,minZ,maxZ}=TOILET_BOUNDS;
  const width=maxX-minX,depth=maxZ-minZ,step=.25;
  const tile=relief=>{
   const map=texture(512,512,(c,w,h)=>drawWashroomTiles(c,w,h,relief));
   if(relief)map.colorSpace=T.NoColorSpace;
   map.wrapS=map.wrapT=T.RepeatWrapping;
   map.repeat.set(width/(8*step),depth/(8*step));
   textures.add(map);return map;
  };
  // Bake contact only for stationary dividers and feet. The door still
  // casts a moving shadow. Keep this pass off the shared coach fixtures.
  const contact=texture(384,512,(c,w,h)=>{
   c.fillStyle='#fff';c.fillRect(0,0,w,h);
   c.scale(w/width,h/depth);c.translate(-minX,-minZ);
   const stamp=(x,z,r,strength)=>{
    const gradient=c.createRadialGradient(x,z,0,x,z,r);
    gradient.addColorStop(0,`rgba(0,0,0,${strength})`);
    gradient.addColorStop(1,'rgba(0,0,0,0)');
    c.fillStyle=gradient;c.fillRect(x-r,z-r,2*r,2*r);
   };
   for(const s of plan.stalls){
    c.save();c.translate(s.x,s.z);c.rotate(-s.yaw);
    const end=stallFrontZ(s);
    stamp(-.18,-.48,.61,.35);
    stamp(-.18,-.48,.315,.70);
    for(const x of [-.415,.80])stamp(x,end,.17,.52);
    // The fixed jambs lift clear of the tiles. Keep the opening free
    // of a painted shadow when its moving door swings into the aisle.
    for(const [a,b] of stallPiers(s)){
     const shadow=c.createLinearGradient(0,end-.32,0,end+.32);
     shadow.addColorStop(0,'#0000');shadow.addColorStop(.5,'#0005');shadow.addColorStop(1,'#0000');
     c.fillStyle=shadow;c.fillRect(a,end-.32,b-a,.64);
    }
    for(const side of [-1,1]){
     if(!(side===1?hasRightPanel(s):hasLeftPanel(s)))continue;
     const x=side*TOILET_STALL_SIZE.width/2;
     const strip=c.createLinearGradient(x-.32,0,x+.32,0);
     strip.addColorStop(0,'rgba(0,0,0,0)');strip.addColorStop(.5,'rgba(0,0,0,.21)');strip.addColorStop(1,'rgba(0,0,0,0)');
     c.fillStyle=strip;c.fillRect(x-.32,-1.19,.64,end+1.19);
     for(const z of [-1.19,end])stamp(x,z,.16,.56);
    }
    c.restore();
   }
  });
  contact.colorSpace=T.NoColorSpace;textures.add(contact);
  const joints=tile(true);
  const floor=material('#c6c5c6',{map:tile(false),bumpMap:joints,bumpScale:.00057,roughnessMap:joints,roughness:.83,aoMap:contact});
  floor.userData.campusReflection=.14;
  daylight?.bind(floor,'toiletFloor');
  const floorMesh=render(own(new T.PlaneGeometry(width,depth)),floor,[(maxX+minX)/2,.007,(maxZ+minZ)/2],fixed,[-Math.PI/2,0,0]);
  floorMesh.name='toilet-tiled-floor';floorMesh.castShadow=false;
 }
 const placeFixture=toiletFixtures({own,render,rounded,box,porcelain,seatMat,water,steel});
 const knobGeo=own(coach?new T.SphereGeometry(.055,12,8):
  new T.LatheGeometry([[0,0],[.023,0],[.032,.012],[.046,.021],[.051,.027],[.051,.042],[.046,.052],[.032,.058],[0,.06]].map(p=>new T.Vector2(...p)),16).rotateX(Math.PI/2)),
  latchGeo=coach?null:own(new T.CylinderGeometry(.055,.055,.057,16).rotateX(Math.PI/2)),hingeGeo=own(new T.CylinderGeometry(.018,.018,.10,10));
 // Register the hardware shade in leaf UVs, so its occlusion follows
 // both faces of a swinging door. The inside faces away from the aisle.
 let doorFinish,leafGeometry,backFinish,waterLabel,sideLabel;
 if(!coach){
  // Keep the two faces on separate halves of the tile. U runs from hinge
  // to latch on both faces, so there is exactly one knob shadow per side.
  leafGeometry=own(new T.BoxGeometry(1,1,1));
  const {position,normal,uv}=leafGeometry.attributes;
  for(let i=0;i<uv.count;i++){
   const inside=normal.getZ(i)>.9;
   uv.setX(i,((inside?1:0)+.005+.99*(position.getX(i)+.5))*.5);
  }
  const map=texture(512,320,(c,w,h)=>{
   for(let i=0;i<2;i++){
    const g=c.createLinearGradient(0,0,0,h);
    g.addColorStop(0,i?'#e0e6ed':'#ffffff');
    g.addColorStop(.26,i?'#c6cdd4':'#fafbfd');g.addColorStop(1,i?'#919da7':'#f1f4f7');
    c.fillStyle=g;c.fillRect(i*w/2,0,w/2,h);
    const x=(i+leaf.handleX/leaf.width)*w/2,y=h*(1-(1.05-leaf.bottom)/leaf.height)+3;
    const shadow=c.createRadialGradient(x,y,2,x,y,21);
    shadow.addColorStop(0,'#20263598');shadow.addColorStop(.42,'#34425238');shadow.addColorStop(1,'#34425200');
    c.fillStyle=shadow;c.fillRect(x-21,y-21,42,42);
   }
  });textures.add(map);
  doorFinish=material('#dee2e4',{map,roughness:.77});
  daylight?.bind(doorFinish,'toiletPanel');
  surfaceDetail(doorFinish,'enamel',.52);
  // Ambient falloff at the rear, authored in unit-bay rather than full
  // row coordinates so different banks have the same reflection scale.
  const backMap=texture(192,256,(c,w,h)=>{
   const g=c.createLinearGradient(0,0,0,h);
   g.addColorStop(0,'#e3ebef');g.addColorStop(.22,'#cad2d9');g.addColorStop(.81,'#a3aebc');g.addColorStop(1,'#85919e');
   c.fillStyle=g;c.fillRect(0,0,w,h);
   const edge=c.createLinearGradient(0,0,w,0);
   for(const [at,alpha] of [[0,.20],[.095,.03],[.28,0],[.72,0],[.915,.03],[1,.20]])edge.addColorStop(at,'rgba(35,49,63,'+alpha+')');
   c.fillStyle=edge;c.fillRect(0,0,w,h);
  });
  textures.add(backMap);backFinish=material('#e0e2e3',{map:backMap,roughness:.78});
  daylight?.bind(backFinish,'toiletPanel');surfaceDetail(backFinish,'enamel',.38);
  // Small in-world prints on the cistern wall and the inside return.
  function enamelSign(w,h,draw){
   const t=texture(w,h,draw);textures.add(t);
   return material('#e3e7ee',{map:t,roughness:.85});
  }
  waterLabel=enamelSign(240,92,(c,w,h)=>{
   c.fillStyle='#1f98bc';c.fillRect(0,0,w,h);
   c.fillStyle='#ecf9ff';c.fillRect(5,5,w-10,h-10);
   c.fillStyle='#0989c2';c.beginPath();c.moveTo(43,11);c.bezierCurveTo(41,21,19,44,19,57);c.arc(43,57,24,Math.PI,0,true);c.lineTo(43,11);c.fill();
   c.fillStyle='#194c77';c.font='bold 29px sans-serif';c.fillText('节约用水',90,42);
   c.font='21px sans-serif';c.fillText('请随手冲水',94,70);
  });
  sideLabel=enamelSign(192,288,(c,w,h)=>{
   c.fillStyle='#f4fafb';c.fillRect(0,0,w,h);c.textAlign='center';c.fillStyle='#162e46';c.font='bold 26px sans-serif';
   c.fillText('文明如厕',96,35);c.fillText('爱护公物',96,66);
   c.fillStyle='#34bbcd';c.fillRect(16,81,96,179);c.fillStyle='#d6eff7';c.fillRect(23,88,82,165);
   c.fillStyle='#14375a';c.fillRect(108,183,45,55);c.fillRect(105,230,16,33);c.fillRect(135,230,16,33);
   c.fillStyle='#4da0e8';c.fillRect(105,175,48,48);c.fillRect(77,183,37,14);
   for(const [x,y,r,color] of [[127,148,38,'#242932'],[122,158,33,'#efb17e'],[107,158,7,'white'],[126,158,7,'white'],[105,158,3,'#212531'],[124,158,3,'#212531']]){
    c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();
   }
   c.fillStyle='#4d9e67';c.fillRect(0,258,w,30);c.fillStyle='#fff';c.font='bold 18px sans-serif';c.fillText('共建美好校园',96,280);
  });
 }
 const plate=coach?null:own(new T.PlaneGeometry(.385,.148));
 const print=coach?null:own(new T.PlaneGeometry(.435,.653));
 const signMaps=[false,true].map(occupied=>{
  const map=texture(256,80,(c,w,h)=>{
   c.textAlign='center';
   if(coach){
    c.fillStyle='#f1efe0';c.fillRect(0,0,w,h);c.strokeStyle='#adad9d';c.lineWidth=5;c.strokeRect(3,3,w-6,h-6);
    c.fillStyle=occupied?'#c84231':'#51a54c';c.fillRect(8,8,95,h-16);
    c.fillStyle='#fffce6';c.font='bold 27px sans-serif';c.fillText(occupied?'有人':'无人',55,49);
   }else{
    // The sliding indicator exposes opposite ends in the two states (00:56, 01:21).
    const capsule=(x,y,width,height,color)=>{
     c.fillStyle=color;c.beginPath();c.roundRect(x,y,width,height,height/2);c.fill();
    };
    capsule(0,0,w,h,'#b57a39');
    capsule(5,5,w-10,h-10,occupied?'#e8281f':'#63da40');
    capsule(occupied?104:5,5,147,h-10,'#fffdf6');
    c.fillStyle=occupied?'#ffffff':'#133626';c.font='bold 32px sans-serif';
    c.fillText(occupied?'有人':'无人',occupied?58:198,51);
   }
   const label=coach||occupied?178:78;
   c.fillStyle='#343b35';c.font=coach?'23px sans-serif':'bold 23px sans-serif';c.fillText('洗手间',label,35);
   c.font='16px sans-serif';c.fillText('Toilet',label,58);
  });
  textures.add(map);return material('#fff',{map,roughness:.75,side:T.FrontSide,alphaTest:coach?0:.46});
 });
 // 23:40 and 24:30. The slider is centred just below the top of
 // the leaf, with an amber capsule projecting into the aisle.
 const signGeo=own(coach?new T.PlaneGeometry(.43,.134):new T.PlaneGeometry(.55,.198));
 const footGeo=coach?null:own(new T.CylinderGeometry(.036,.053,.20,8));
 let sliderGeo,sliderMat;
 if(!coach){
  const shell=new T.Shape();
  shell.absarc(-.176,0,.099,Math.PI/2,Math.PI*1.5);
  shell.absarc(.176,0,.099,-Math.PI/2,Math.PI/2);
  shell.closePath();
  sliderGeo=own(new T.ExtrudeGeometry(shell,{depth:.026,bevelEnabled:false,curveSegments:8}));
  sliderMat=material('#c98228',{roughness:.57});
 }
 // A pending texture samples black. Leave the door surface visible until
 // the image arrives, including when all signs share an instanced material.
 const canLoadNotice=typeof document!=='undefined'&&typeof Image!=='undefined';
 const posterMat=material('#fff',{roughness:.92,visible:coach||!canLoadNotice});
 const posterMap=canLoadNotice?new T.TextureLoader().load(new URL('./assets/toilet-notice185.webp',import.meta.url).href,
  ()=>{posterMat.visible=true;}):new T.Texture();
 posterMap.colorSpace=T.SRGBColorSpace;textures.add(posterMap);
 posterMat.map=posterMap;
 // Centre the full-size sign in the unobstructed part of the inside face.
 // The hinge-local X axis already follows either door handedness.
 // The coach uses a sphere and the school uses a turned handle. Both
 // need a measured clearance from the notice, including the latch rose.
 const fitting=latchGeo||knobGeo;
 fitting.computeBoundingBox();
 const noticeX=coach?(leaf.handleX-fitting.boundingBox.max.x)/2:leaf.width*.495;
 const noticeWidth=coach?.85:.705;
 const posterGeo=own(new T.PlaneGeometry(noticeWidth,noticeWidth*560/437));
 const seats=new Map(),cabinets=new Map(),doors=new Map();
 const seatPick=own(new T.BoxGeometry(.56,.375,.69)),tankPick=own(new T.BoxGeometry(.54,.75,.41));
 const bowlMouth=own(new T.CylinderGeometry(.245,.215,.09,16)),interactionMaterial=new T.MeshBasicMaterial({visible:false});materials.add(interactionMaterial);
 // All cubicles use the same pair of recessed guides and folded black pull.
 // Construct each section in the XZ plane and run it vertically. The back
 // of the pull is open so only its two returns touch the sliding leaf.
 function cabinetSection(points,height){
  const path=new T.Shape(points.map(([x,z])=>new T.Vector2(x,-z)));
  path.closePath();
  const geo=own(new T.ExtrudeGeometry(path,{depth:height,bevelEnabled:false}));
  geo.rotateX(-Math.PI/2);
  return geo;
 }
 const c=TOILET_CABINET,track=TOILET_TRACK,edgeX=c.width/2-c.shelfThickness;
 const slot=c.doorThickness/2+.001;
 const guides=[-1,1].map(side=>cabinetSection([
  [.012,-.017],[0,-.017],[0,.021],[.007,.021],[.012,.016],
  [.012,slot],[.001,slot],[.001,-slot],[.012,-slot]
 ].map(([inset,z])=>[side*(edgeX-inset),track.z+z]),c.height-c.shelfThickness));
 const pull=cabinetSection([
  [-.072,.006],[-.072,.015],[-.064,.021],[.064,.021],[.072,.015],[.072,.006],
  [.059,.006],[.059,.013],[-.059,.013],[-.059,.006]
 ],.025);
 // Dark recess behind each shelf. This is cavity shading, so it stays on
 // the inside wall and does not move along with the sliding door.
 const cubbyMap=texture(128,64,(ctx,w,h)=>{
  const fill=ctx.createLinearGradient(0,0,0,h);
  fill.addColorStop(0,'#483321');fill.addColorStop(.6,'#826443');fill.addColorStop(1,'#59402b');
  ctx.fillStyle=fill;ctx.fillRect(0,0,w,h);
  const edge=ctx.createLinearGradient(0,0,w,0);
  edge.addColorStop(0,'#29190888');edge.addColorStop(.14,'#29190800');
  edge.addColorStop(.86,'#29190800');edge.addColorStop(1,'#29190888');
  ctx.fillStyle=edge;ctx.fillRect(0,0,w,h);
 });textures.add(cubbyMap);
 const cubbyBack=material('#fff',{map:cubbyMap,roughness:.81});
 surfaceDetail(wood,'enamel',.8,.85);
 for(const m of [shelf,cubbyBack])surfaceDetail(m,'oak',1.1,.68);
 for(const [index,s] of plan.stalls.entries()){
  const seat=plan.seats[index],point=(x,y,z)=>{const p=stallPoint(s,x,z);return [p.x,y,p.z];};
  const stall=new T.Group();stall.name='toilet-stall-'+s.id;stall.position.set(s.x,0,s.z);stall.rotation.y=s.yaw;fixed.add(stall);
  const height=stallHeight(s),doorHeight=stallDoorHeight(s);
  const sideTop=TOILET_STALL_SIZE.bottom+height,sideMiddle=TOILET_STALL_SIZE.bottom+height/2;
  const halfWidth=stallWidth(s)/2;
  const sideEnd=stallFrontZ(s),sideZ=(sideEnd-1.19)/2,sideLength=sideEnd+1.19;
  for(const x of [...(hasLeftPanel(s)?[-halfWidth]:[]),...(hasRightPanel(s)?[halfWidth]:[])]){
   box(panel,[x,sideMiddle,sideZ],[.045,height,sideLength],null,stall);
   for(const z of[-1.19,sideEnd]){
    box(edge,[x,sideMiddle,z],[.06,height,.055],null,stall);
    box(feet,[x,coach ? .115 : .1025,z],[.065,coach ? .18 : .205,.07],null,stall);
   }
   box(edge,[x,sideTop-.0225,sideZ],[.06,.045,sideLength+.05],null,stall);
  }
  if(!coach){
   if(!s.sharedBack)box(backFinish,[0,sideMiddle,-1.198],[2*halfWidth,height,.045],null,stall);
   const label=render(plate,waterLabel,[-.18,1.10,-1.171],stall);
   label.castShadow=false;label.name='toilet-cistern-label';
   if(hasRightPanel(s)){
    const note=render(print,sideLabel,[halfWidth-.026,1.20,-.535],stall,[0,-Math.PI/2,0]);
    note.castShadow=false;note.name='toilet-side-print';
   }
  }
  if(hasLeftPanel(s)&&!s.sharedBack){
   const rowWidth=stallWidth(s)*(s.runLength||plan.columns),midX=rowWidth/2-halfWidth;
   if(coach)box(panel,[midX,sideMiddle,-1.198],[rowWidth,height,.045],null,stall);
   box(edge,[midX,sideTop-.015,-1.198],[rowWidth,.035,.057],null,stall);
  }
  // At 25:00 the front returns are capped individually. Stop the trim
  // at the hinged leaf, including where two stalls share an interior.
  for(const [a,b] of stallPiers(s)){
   const cap=coach?0:.045;
   box(panel,[(a+b)/2,sideMiddle-cap/2,sideEnd],[b-a,height-cap,.045],null,stall);
   if(cap){
    const start=a===-halfWidth&&hasLeftPanel(s)?a+.03:a;
    const end=b===halfWidth&&hasRightPanel(s)?b-.03:b;
    box(edge,[(start+end)/2,sideTop-cap/2,sideEnd],[end-start,cap,.051],null,stall);
    // A slim return at the jamb preserves the closed seam without
    // creating a sight line through the join or widening the collider.
    const jamb=a<0?b-.005:a+.005;
    // Pairs of short, tapered feet under every leaf, even in shared stalls.
    const footX=jamb+(a<0?-.042:.02);
    if(a<0||!hasRightPanel(s)){
     render(footGeo,feet,[footX,.107,sideEnd],stall);
    }
    box(edge,[jamb,leaf.bottom+doorHeight/2,sideEnd],[.009,doorHeight,.049],null,stall);
   }
  }
  const fixture=new T.Group();fixture.name='toilet-fixture-'+s.id;fixture.position.set(-.18,0,-.48);stall.add(fixture);
  placeFixture(fixture);
  // Non-rendered anchors survive baking; callers raycast/seat against these
  // specific fixture targets rather than an ordinary chair or desktop.
  const seatTarget=new T.Object3D();seatTarget.name='toilet-seat-target-'+s.id;seatTarget.position.set(seat.x,.36,seat.z);group.add(seatTarget);
  const exitTarget=new T.Object3D();exitTarget.position.set(seat.exitX,0,seat.exitZ);group.add(exitTarget);
  const pick=render(seatPick,interactionMaterial,point(-.18,.188,-.49),group);pick.rotation.y=s.yaw;render(tankPick,interactionMaterial,[0,.19,-.40],pick);pick.name='toilet-seat-pick-'+s.id;pick.userData={animated:true,seatId:s.id,interaction:'sit',kind:'toilet'};
  const mouth=render(bowlMouth,interactionMaterial,point(-.18,.50,-.38),group);
  mouth.scale.set(1.22,1,1.22);mouth.name='toilet-bowl-opening-'+s.id;mouth.castShadow=mouth.receiveShadow=false;
  seats.set(s.id,{group:stall,toilet:pick,target:pick,fixture,mouth,seatTarget,exitTarget,...seat});
  {
  const hinge=new T.Group();hinge.name='toilet-door-hinge-'+s.id;const closed=toiletDoorPose(s,0);
  hinge.position.set(closed.x,0,closed.z);hinge.rotation.y=closed.angle;group.add(hinge);
  const outside=s.hingeAtEnd?-1:1;
  const door=box(coach?panel:doorFinish,[leaf.width/2,leaf.bottom+doorHeight/2,0],[leaf.width,doorHeight,leaf.depth],null,hinge);door.name='toilet-door-'+s.id;door.userData={animated:true,seatId:s.id,doorId:s.id,interaction:'cubicle-door'};
  if(!coach)door.geometry=leafGeometry;
  const handleY=coach?.91:1.05;
  if(coach)box(steel,[leaf.handleX,handleY,0],[.098,.148,.057],null,hinge);
  else render(latchGeo,edge,[leaf.handleX,handleY,0],hinge);
  // Put each hinge barrel on the outside of the panel. At the leaf
  // centre it was entirely buried in the 45 mm laminate.
  for(const y of coach?[.49,Math.min(1.55,doorHeight+.105)]:[.54,1.78])render(hingeGeo,coach?steel:edge,[.004,y,coach?0:.024*outside],hinge);
  for(const side of[-1,1]){
   const grip=render(knobGeo,edge,[leaf.handleX,handleY,side*(coach?.048:.027)],hinge,coach||side===1?null:[0,Math.PI,0]);
   grip.name='toilet-grip-'+s.id+'-'+side;
  }
  const signX=leaf.width*(coach?.56:.5),signY=coach?doorHeight-.06:leaf.bottom+doorHeight-.137;
  const facing=[0,s.hingeAtEnd?Math.PI:0,0];
  if(!coach)render(sliderGeo,sliderMat,[signX,signY,.0225*outside],hinge,facing);
  const plaque=render(signGeo,signMaps[0],[signX,signY,(coach?.027:.050)*outside],hinge,facing);
  plaque.name='toilet-occupancy-'+s.id;
  const notice=render(posterGeo,posterMat,[noticeX,leaf.bottom+doorHeight*.5+.005,-.027*outside],hinge,[0,s.hingeAtEnd?0:Math.PI,0]);
  notice.name='toilet-notice-'+s.id;
  hinge.traverse(o=>{o.userData.animated=true;});
  Object.assign(hinge.userData,{doorId:s.id,interaction:'cubicle-door'});
  doors.set(s.id,{group:hinge,hinge,panel:door,target:hinge,open:0,openness:0,occupied:false,solids:()=>toiletDoorSolids(s,doors.get(s.id).open)});
  }
  const cabinet=new T.Group();cabinet.name='toilet-cabinet-'+s.id;cabinet.position.set(seat.cabinetX,c.bottom,seat.cabinetZ);cabinet.rotation.y=seat.cabinetYaw;fixed.add(cabinet);
  box(wood,[0,c.height/2,-.16],[c.width,c.height,.028],null,cabinet);
  for(const x of[-.202,.202])box(wood,[x,c.height/2,0],[.026,c.height,c.depth],null,cabinet);
  for(const [index,y] of TOILET_SHELVES.entries()){
   const front=index===2?c.depth/2:TOILET_TRACK.shelfFront,depth=c.depth/2+front;
   box(index===1?shelf:wood,[0,y+c.shelfThickness/2,front-depth/2],[.405,c.shelfThickness,depth],null,cabinet);
  }
  const backingHeight=c.height-c.shelfThickness-c.doorHeight;
  box(wood,[0,c.doorHeight+backingHeight/2,TOILET_TRACK.shelfFront-.007],[.378,backingHeight,.014],null,cabinet);
  for(const guide of guides)render(guide,shelf,[0,0,0],cabinet).name='toilet-cabinet-guide';
  for(const [bottom,top] of [[c.shelfThickness,TOILET_SHELVES[1]],[TOILET_SHELVES[1]+c.shelfThickness,c.doorHeight]]){
   box(cubbyBack,[0,(bottom+top)/2,-.138],[.378,top-bottom,.012],null,cabinet);
  }
  const slider=new T.Group();slider.name='toilet-cabinet-slider-'+s.id;
  const hingePose=toiletCabinetDoorPose(s);slider.position.set(hingePose.x,hingePose.y,hingePose.z);
  slider.rotation.set(0,hingePose.yaw,0,'YXZ');group.add(slider);
  const cabinetDoor=box(wood,[0,-c.doorHeight/2,0],[TOILET_TRACK.width,c.doorHeight,c.doorThickness],null,slider);
  cabinetDoor.userData={seatId:s.id,interaction:'cabinet',animated:true};cabinetDoor.name='toilet-cabinet-door-'+s.id;
  render(pull,edge,[-.064,-c.doorHeight*.37,0],slider).name='toilet-cabinet-pull';
  slider.traverse(o=>o.userData.animated=true);
  const foodAnchor=new T.Group();foodAnchor.name='toilet-food-anchor-'+s.id;foodAnchor.position.set(seat.cabinetX,c.bottom+.04,seat.cabinetZ);foodAnchor.rotation.y=seat.cabinetYaw;group.add(foodAnchor);
  const foodAnchors=TOILET_SHELVES.slice(0,-1).map((y,i)=>{const anchor=new T.Object3D();anchor.name='toilet-food-shelf-'+s.id+'-'+i;anchor.position.set(0,y,0);foodAnchor.add(anchor);return anchor;});
  cabinets.set(s.id,{group:cabinet,door:slider,panel:cabinetDoor,target:cabinetDoor,foodAnchor,foodAnchors,open:0,openness:0,solids:()=>toiletCabinetDoorSolids(s,cabinets.get(s.id).open)});
 }
 // Remember helper-owned meshes before batching, so disposal never frees a
 // geometry still shared with the main classroom or another map.
 fixed.traverse(o=>{if(o.isMesh&&!geometries.has(o.geometry))borrowedGeometry.add(o.geometry);});
 if(bakeStatic){bakeStatic(fixed);fixed.traverse(o=>{if(o.isMesh&&!borrowedGeometry.has(o.geometry))geometries.add(o.geometry);});}
 // Door panels still provide the individual pick targets. Occupancy signs
 // change material independently, so keep them out of the rigid batches.
 const fittings=[...doors.values()].flatMap(d=>d.hinge.children.filter(m=>!m.name.startsWith('toilet-occupancy-')));
 for(const c of cabinets.values())fittings.push(...c.door.children);
 const batch=batchHardware?.(fittings,group);
 let disposed=false,batchReady=false;
 return{group,seats,cabinets,doors,solids:plan.solids,pattern:plan.pattern,
  update(state={},dt=0){
   if(disposed)return;const people=[...(state.students||[]),...(state.player?[state.player]:[])];const occupied=new Set(people.filter(p=>p.seated&&!p.caught&&!p.officeChair).map(p=>p.seatId));
   let moved=!batchReady;
   for(const[id,d]of doors){const doorState=getState(state.toiletDoors,id);d.open=typeof doorState==='number'?doorState:damp(d.open,doorState?1:0,dt);if(d.open!==d.openness)moved=true;d.openness=d.open;d.hinge.rotation.y=toiletDoorPose(stallsById.get(id),d.open).angle;const isOccupied=occupied.has(id);if(isOccupied!==d.occupied){d.occupied=isOccupied;d.hinge.traverse(o=>{if(o.name.startsWith('toilet-occupancy-'))o.material=signMaps[Number(isOccupied)];});}}
   for(const[id,c]of cabinets){const local=state.player?.seated&&state.player.seatId===id&&state.drawer?.open,remote=people.some(p=>p.seated&&p.seatId===id&&(p.drawerOpen??p.drawer?.open));const cabinetState=getState(state.toiletCabinets,id,local||remote);c.open=typeof cabinetState==='number'?cabinetState:damp(c.open,cabinetState?1:0,dt);if(c.open!==c.openness)moved=true;c.openness=c.open;c.door.position.y=toiletCabinetDoorPose(stallsById.get(id),c.open).y;}
   if(batch&&moved&&group.visible){batch.sync();batchReady=true;}
  },
  dynamicSolids(){return[...doors].flatMap(([id,d])=>toiletDoorSolids(stallsById.get(id),d.open)).concat([...cabinets].flatMap(([id,c])=>toiletCabinetDoorSolids(stallsById.get(id),c.open)));},
  dispose(){if(disposed)return;disposed=true;batch?.dispose();group.removeFromParent();for(const g of geometries)g.dispose();for(const m of materials)m.dispose();for(const t of textures)t.dispose();}
 };
}
