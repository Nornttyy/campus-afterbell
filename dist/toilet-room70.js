import * as T from './vendor/three.module.js';
import {placeFurniture67} from './furniture-assets67.js?v=campus-99';
import {stallPoint,toiletPlanForSeats,toiletDoorPose,TOILET_STALL_SIZE,TOILET_DOOR,TOILET_CABINET,toiletCabinetDoorPose,toiletDoorSolids,toiletCabinetDoorSolids} from './toilet-layout70.js?v=campus-94&rev=186';
export * from './toilet-layout70.js?v=campus-94&rev=186';

function ellipseRing(outerX,outerZ,innerX,innerZ,height){
 const shape=new T.Shape();shape.absellipse(0,0,outerX,outerZ,0,Math.PI*2,false);const hole=new T.Path();hole.absellipse(0,0,innerX,innerZ,0,Math.PI*2,true);shape.holes.push(hole);
 const g=new T.ExtrudeGeometry(shape,{depth:height,steps:1,curveSegments:24,bevelEnabled:true,bevelThickness:.006,bevelSize:.008,bevelSegments:2});g.rotateX(-Math.PI/2);return g;
}
const getState=(source,id,fallback=false)=>{const entry=source instanceof Map?source.get(id):source?.[id];return entry==null?fallback:typeof entry==='number'?Math.max(0,Math.min(1,entry)):typeof entry==='object'?!!entry.open:!!entry;};
const damp=(from,to,dt)=>from+(to-from)*(1-Math.exp(-10*Math.max(0,Math.min(.1,Number.isFinite(dt)?dt:0))));

export function toiletFixtures({own,render,rounded,box,porcelain,seatMat,water,steel}){
 const bowlGeo=own(new T.LatheGeometry([[.10,.09],[.20,.13],[.25,.20],[.31,.33],[.325,.41],[.32,.45],[.27,.455],[.253,.39],[.21,.30],[.135,.25],[0,.24]].map(([r,y])=>new T.Vector2(r,y)),32));bowlGeo.scale(1,1,1.28);
 const pedestalGeo=own(new T.LatheGeometry([[0,0],[.18,0],[.20,.035],[.14,.11],[.12,.22],[.18,.29],[0,.29]].map(([r,y])=>new T.Vector2(r,y)),24));pedestalGeo.scale(1,1,1.18);
 const ringGeo=own(ellipseRing(.334,.425,.245,.323,.024));const lidGeo=own(new T.ExtrudeGeometry(new T.Shape().absellipse(0,0,.325,.415,0,Math.PI*2,false),{depth:.018,steps:1,curveSegments:24,bevelEnabled:true,bevelThickness:.004,bevelSize:.005,bevelSegments:1}));lidGeo.translate(0,0,-.009);
 const waterGeo=own(new T.CircleGeometry(.145,32));waterGeo.scale(1,1.20,1);
 return function place(fixture){
  const supplied=placeFurniture67(fixture,'toilet');
  if(!supplied){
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

export function createToiletRoom({parent,box,rounded,mat,texture,bakeStatic,batchHardware,finishes={},layoutSeats}){
 const plan=toiletPlanForSeats(layoutSeats);
 const group=new T.Group();group.name='toilet-classroom-furniture';parent.add(group);
 const fixed=new T.Group();fixed.name='toilet-fixed-partitions';group.add(fixed);
 const geometries=new Set(),materials=new Set(),textures=new Set(),borrowedGeometry=new Set();
 const own=g=>(geometries.add(g),g),material=(c,o={})=>{const m=mat(c,o);materials.add(m);return m;};
 const render=(g,m,p,root=fixed,r=null)=>{const mesh=new T.Mesh(g,m);mesh.position.set(...p);if(r)mesh.rotation.set(...r);mesh.castShadow=mesh.receiveShadow=true;root.add(mesh);return mesh;};
 const compactLaminate=texture(64,256,(c,w,h)=>{
  const g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,'#afb6b7');g.addColorStop(.14,'#929c9f');g.addColorStop(.79,'#879195');g.addColorStop(1,'#7b858a');c.fillStyle=g;c.fillRect(0,0,w,h);
  let seed=314;for(let i=0;i<2200;i++){seed=Math.imul(seed,1664525)+1013904223>>>0;const x=seed%w,y=(seed>>>9)%h;c.fillStyle=i%2?'rgba(88,98,104,.045)':'rgba(253,254,250,.085)';c.fillRect(x,y,1,1);}
 });textures.add(compactLaminate);
 const panel=material('#fff',{map:compactLaminate,roughness:.65}),edge=material('#303a3a',{roughness:.58}),feet=material('#784d47',{roughness:.56}),porcelain=material('#e7e7db',{roughness:.24}),seatMat=material('#f4f2e5',{roughness:.31}),inside=material('#afb5a7',{roughness:.36}),water=material('#8fa79a',{roughness:.18,metalness:.06}),steel=material('#a3aaa5',{metalness:.56,roughness:.31});
 const woodMap=texture(256,512,(c,w,h)=>{c.fillStyle='#c7bda8';c.fillRect(0,0,w,h);for(let i=0;i<85;i++){const x=(i*43.271)%w;c.strokeStyle=i%3?'rgba(101,77,45,.024)':'rgba(255,241,196,.13)';c.lineWidth=.5+(i%3)*.35;c.beginPath();c.moveTo(x,0);c.bezierCurveTo(x+Math.sin(i)*3,h*.3,x+Math.cos(i)*3,h*.7,x,h);c.stroke();}});textures.add(woodMap);const wood=material('#fff',{map:woodMap,bumpMap:woodMap,bumpScale:.0014,roughness:.60}),shelf=material('#786443',{roughness:.76});
 const floorMap=finishes.tile?.clone()||texture(512,512,(c,w,h)=>{c.fillStyle='#b3c1c3';c.fillRect(0,0,w,h);for(let y=0;y<h;y+=128)for(let x=0;x<w;x+=128){c.fillStyle=((x+y)/128)%2?'#adbdc1':'#b8c6c8';c.fillRect(x+1,y+1,126,126);c.strokeStyle='#9aaeb3';c.lineWidth=1.5;c.strokeRect(x+.5,y+.5,127,127);}});textures.add(floorMap);floorMap.wrapS=floorMap.wrapT=T.RepeatWrapping;floorMap.repeat.set(finishes.tile?11:6.75,finishes.tile?13:8);floorMap.needsUpdate=true;
 const floor=material('#a9b7c6',{map:floorMap,roughness:.57});
 const floorMesh=render(own(new T.PlaneGeometry(13.85,18.80)),floor,[.275,.007,-.60],fixed,[-Math.PI/2,0,0]);floorMesh.name='toilet-tiled-floor';floorMesh.castShadow=false;
 const wallMap=texture(256,256,(c,w,h)=>{c.fillStyle='#e3e5de';c.fillRect(0,0,w,h);c.strokeStyle='#b8c1bb';c.lineWidth=1.2;for(let p=0;p<=256;p+=64){c.beginPath();c.moveTo(p,0);c.lineTo(p,h);c.moveTo(0,p);c.lineTo(w,p);c.stroke();}});textures.add(wallMap);wallMap.wrapS=wallMap.wrapT=T.RepeatWrapping;wallMap.repeat.set(3.6,.32);const wallTile=material('#fff',{map:wallMap,roughness:.58});
 // Low tile wainscot only; the host retains existing exterior walls/windows.
 box(wallTile,[-6.615,.56,-1.825],[.025,1.1,16.25],null,fixed);box(wallTile,[.275,.56,-9.965],[13.8,1.1,.025],null,fixed);
 const placeFixture=toiletFixtures({own,render,rounded,box,porcelain,seatMat,water,steel});
 const knobGeo=own(new T.SphereGeometry(.055,12,8)),hingeGeo=own(new T.CylinderGeometry(.018,.018,.10,10));
 const signMaps=[false,true].map(occupied=>{const map=texture(256,80,(c,w,h)=>{c.fillStyle='#f1efe0';c.fillRect(0,0,w,h);c.strokeStyle='#adad9d';c.lineWidth=5;c.strokeRect(3,3,w-6,h-6);c.fillStyle=occupied?'#c84231':'#51a54c';c.fillRect(8,8,95,h-16);c.fillStyle='#fffce6';c.font='bold 27px sans-serif';c.textAlign='center';c.fillText(occupied?'有人':'无人',55,49);c.fillStyle='#343b35';c.font='23px sans-serif';c.fillText('洗手间',178,35);c.font='16px sans-serif';c.fillText('Toilet',178,58);});textures.add(map);return material('#fff',{map,roughness:.75,side:T.FrontSide});});
 const signGeo=own(new T.PlaneGeometry(.43,.134));
 const posterMap=typeof document==='undefined'||typeof Image==='undefined'?new T.Texture():new T.TextureLoader().load(new URL('./assets/toilet-notice185.webp',import.meta.url).href);
 posterMap.colorSpace=T.SRGBColorSpace;textures.add(posterMap);
 const posterMat=material('#fff',{map:posterMap,roughness:.92}),posterGeo=own(new T.PlaneGeometry(.85,1.08));
 const seats=new Map(),cabinets=new Map(),doors=new Map();
 const seatPick=own(new T.BoxGeometry(.56,.375,.69)),tankPick=own(new T.BoxGeometry(.54,.75,.41));
 const bowlMouth=own(new T.CylinderGeometry(.245,.215,.09,16)),interactionMaterial=new T.MeshBasicMaterial({visible:false});materials.add(interactionMaterial);
 for(const s of plan.stalls){
  const seat=plan.seats[s.id],point=(x,y,z)=>{const p=stallPoint(s,x,z);return [p.x,y,p.z];};
  const stall=new T.Group();stall.name='toilet-stall-'+s.id;stall.position.set(s.x,0,s.z);stall.rotation.y=s.yaw;fixed.add(stall);
  const sideTop=TOILET_STALL_SIZE.bottom+TOILET_STALL_SIZE.height,sideMiddle=TOILET_STALL_SIZE.bottom+TOILET_STALL_SIZE.height/2;
  const halfWidth=TOILET_STALL_SIZE.width/2;
  const sideEnd=s.shared?-.67:1.19,sideZ=(sideEnd-1.19)/2,sideLength=sideEnd+1.19;
  for(const x of s.col===0?[-halfWidth,halfWidth]:[halfWidth]){box(panel,[x,sideMiddle,sideZ],[.045,TOILET_STALL_SIZE.height,sideLength],null,stall);for(const z of[-1.19,sideEnd]){box(edge,[x,sideMiddle,z],[.06,TOILET_STALL_SIZE.height,.055],null,stall);box(feet,[x,.115,z],[.065,.18,.07],null,stall);}box(edge,[x,sideTop-.0225,sideZ],[.06,.045,sideLength+.05],null,stall);}
  box(panel,[0,sideMiddle,-1.19],[TOILET_STALL_SIZE.width-.045,TOILET_STALL_SIZE.height,.045],null,stall);box(edge,[0,sideTop-.0225,-1.19],[TOILET_STALL_SIZE.width-.06,.045,.055],null,stall);
  if(!s.shared)for(const x of[-halfWidth+.072,halfWidth-.072])box(panel,[x,1.035,1.19],[.096,1.71,.045],null,stall);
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
  if(!s.shared){
  const hinge=new T.Group();hinge.name='toilet-door-hinge-'+s.id;hinge.position.set(...point(TOILET_DOOR.hingeX,0,TOILET_DOOR.hingeZ));hinge.rotation.y=s.yaw;group.add(hinge);
  const door=box(panel,[TOILET_DOOR.width/2,TOILET_DOOR.bottom+TOILET_DOOR.height/2,0],[TOILET_DOOR.width,TOILET_DOOR.height,TOILET_DOOR.depth],null,hinge);door.name='toilet-door-'+s.id;door.userData={animated:true,seatId:s.id,doorId:s.id,interaction:'cubicle-door'};
  box(steel,[TOILET_DOOR.handleX,.91,0],[.098,.148,.057],null,hinge);
  for(const y of[.49,1.55])render(hingeGeo,steel,[.004,y,0],hinge);
  for(const side of[-1,1])render(knobGeo,edge,[TOILET_DOOR.handleX,.91,side*.048],hinge);
  const plaque=render(signGeo,signMaps[0],[TOILET_DOOR.width*.56,1.59,.027],hinge);
  plaque.name='toilet-occupancy-'+s.id;
  const notice=render(posterGeo,posterMat,[.70,1.07,-.027],hinge,[0,Math.PI,0]);
  notice.name='toilet-notice-'+s.id;
  hinge.traverse(o=>{o.userData.animated=true;});
  Object.assign(hinge.userData,{doorId:s.id,interaction:'cubicle-door'});
  doors.set(s.id,{group:hinge,hinge,panel:door,target:hinge,open:0,openness:0,occupied:false,solids:()=>toiletDoorSolids(s,doors.get(s.id).open)});
  }else{render(posterGeo,posterMat,[0,1.29,-1.157],stall);}
  const c=TOILET_CABINET,cabinet=new T.Group();cabinet.name='toilet-cabinet-'+s.id;cabinet.position.set(seat.cabinetX,c.bottom-.10,seat.cabinetZ);cabinet.rotation.y=seat.cabinetYaw;fixed.add(cabinet);
  box(wood,[0,.66,-.16],[.43,1.12,.028],null,cabinet);
  for(const x of[-.202,.202])box(wood,[x,.66,0],[.026,1.12,.35],null,cabinet);
  for(const y of[.113,.65,1.207])box(y===.65?shelf:wood,[0,y,0],[.405,.026,.35],null,cabinet);
  box(shelf,[0,.26,-.138],[.38,.31,.012],null,cabinet);
  const cabinetHinge=new T.Group();cabinetHinge.name='toilet-cabinet-door-hinge-'+s.id;
  const hingePose=toiletCabinetDoorPose(s);cabinetHinge.position.set(hingePose.x,hingePose.y,hingePose.z);
  cabinetHinge.rotation.set(0,hingePose.yaw,0,'YXZ');group.add(cabinetHinge);
  const cabinetDoor=box(wood,[0,-c.height/2,0],[c.width,c.height,c.doorThickness],null,cabinetHinge);
  cabinetDoor.userData={seatId:s.id,interaction:'cabinet',animated:true};cabinetDoor.name='toilet-cabinet-door-'+s.id;
  rounded(edge,[0,-c.height*.58,.034],[.19,.031,.041],.007,null,cabinetHinge);cabinetHinge.traverse(o=>o.userData.animated=true);
  const foodAnchor=new T.Group();foodAnchor.name='toilet-food-anchor-'+s.id;foodAnchor.position.set(seat.cabinetX,c.bottom+.04,seat.cabinetZ);foodAnchor.rotation.y=seat.cabinetYaw;group.add(foodAnchor);
  const foodAnchors=[0,.537].map((y,i)=>{const anchor=new T.Object3D();anchor.name='toilet-food-shelf-'+s.id+'-'+i;anchor.position.set(0,y,0);foodAnchor.add(anchor);return anchor;});
  cabinets.set(s.id,{group:cabinet,door:cabinetHinge,panel:cabinetDoor,target:cabinetDoor,foodAnchor,foodAnchors,open:0,openness:0,solids:()=>toiletCabinetDoorSolids(s,cabinets.get(s.id).open)});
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
   for(const[id,d]of doors){const doorState=getState(state.toiletDoors,id);d.open=typeof doorState==='number'?doorState:damp(d.open,doorState?1:0,dt);if(d.open!==d.openness)moved=true;d.openness=d.open;d.hinge.rotation.y=toiletDoorPose(plan.stalls[id],d.open).angle;const isOccupied=occupied.has(id);if(isOccupied!==d.occupied){d.occupied=isOccupied;d.hinge.traverse(o=>{if(o.name.startsWith('toilet-occupancy-'))o.material=signMaps[Number(isOccupied)];});}}
   for(const[id,c]of cabinets){const local=state.player?.seated&&state.player.seatId===id&&state.drawer?.open,remote=people.some(p=>p.seated&&p.seatId===id&&(p.drawerOpen??p.drawer?.open));const cabinetState=getState(state.toiletCabinets,id,local||remote);c.open=typeof cabinetState==='number'?cabinetState:damp(c.open,cabinetState?1:0,dt);if(c.open!==c.openness)moved=true;c.openness=c.open;c.door.rotation.x=toiletCabinetDoorPose(plan.stalls[id],c.open).tilt;}
   if(batch&&moved&&group.visible){batch.sync();batchReady=true;}
  },
  dynamicSolids(){return[...doors].flatMap(([id,d])=>toiletDoorSolids(plan.stalls[id],d.open)).concat([...cabinets].flatMap(([id,c])=>toiletCabinetDoorSolids(plan.stalls[id],c.open)));},
  dispose(){if(disposed)return;disposed=true;batch?.dispose();group.removeFromParent();for(const g of geometries)g.dispose();for(const m of materials)m.dispose();for(const t of textures)t.dispose();}
 };
}
