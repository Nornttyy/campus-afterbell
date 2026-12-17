// Ground-floor excursion stop. The driver's partition, stair opening and each
// seat originate from the same measurements used by both room authorities.
import * as T from './vendor/three.module.js';
import {instanceRigidProps} from './rigid-instances.js?v=campus-83';
import {coachDistanceAt,COACH_BRAKE_SECONDS,ROAD_SECTION_LENGTH,sectionRandom} from './excursion-journey91.js?v=campus-93';
import {createExcursionRoad} from './excursion-road91.js?v=campus-93';
import {END_ORIGIN} from './campus-ends.js?v=campus-101&rev=189';
import {BUS,BUS_LIFT_OFFSET,BUS_RESTROOM,BUS_SEATS,BUS_DECK_SLABS,COACH_CUSHION} from './bus-layout86.js?v=campus-291&rev=291';
import {seatPads,stationBay,stationFrost,stationSunlight,coachSunlight,queuePrint} from './coach-finish93.js?v=campus-291&rev=291';
import {paintCityBays,paintFoliage} from './excursion-city93.js?v=campus-93';
import {createToiletRoom} from './toilet-room70.js?v=campus-290&rev=290';

export function createBusRoom({scene,box,rounded,mat,texture,bakeStatic,stationDoorModel,roleLocker,schoolBell,hallLamp,boardInk,stationFloor,fluorescents,finishes={}}){
 const group=new T.Group();group.name='excursion-ground-floor';scene.add(group);group.visible=false;
 const shells=[],chairs=new Map(),cabinets=new Map(),lockers=[],owned=[],ownedTextures=[],leaves=[],wheels=[];
 const world=new T.Group(),vehicle=new T.Group();world.name='excursion-route-world';vehicle.name='excursion-moving-coach';group.add(world);world.add(vehicle);
 const liftDock=new T.Group();liftDock.name='station-lift-mount';
 let road=null,restroom=null;
 let stop=null,batches=null,built=false,bell=null,driverGate=null,stationLeaf=null,sky=null,doorAmount=1,driverAmount=1,disposed=false;
 function build(){
  if(built)return;built=true;
  const coach=new T.Group();stop=new T.Group();stop.name='excursion-origin-station';world.add(stop);vehicle.add(coach);shells.push(stop,coach);let fixed=stop;
  const C=(color,rough=.75,extra={})=>mat(color,{roughness:rough,...extra});
  const paint=C('#e3a710',.32,{metalness:.27}),edge=C('#cfa944',.51),night=C('#293442',.55),tire=C('#28272c',.93);
  const iron=C('#94a1a3',.36,{metalness:.61}),cream=C('#ddd6c4',.59),lip=C('#596c65',.66),amber=C('#be5b26');
  const red=C('#ae3e33',.34,{metalness:.24}),white=C('#f0eedd'),cab=C('#c9c2b3',.56),rubber=C('#505963',.92);
  const glass=C('#85abba',.19,{transparent:true,opacity:.19,depthWrite:false}),lit=C('#fff7d6',.38,{emissive:'#ffefb2',emissiveIntensity:.5});
  const plaster=C('#ece4ce',.88,{map:finishes.wall||null});
  const B=(m,x,y,z,w,h,d,parent=fixed,rot=null)=>box(m,[x,y,z],[w,h,d],rot,parent);
  const R=(m,x,y,z,w,h,d,bevel=.04,parent=fixed,rot=null)=>rounded(m,[x,y,z],[w,h,d],bevel,rot,parent);
  function shape(geo,m,x,y,z,parent=fixed){owned.push(geo);const o=new T.Mesh(geo,m);o.position.set(x,y,z);o.castShadow=!m.transparent;o.receiveShadow=true;parent.add(o);return o;}
  function rod(m,a,b,r,parent=fixed,n=8){const start=new T.Vector3(...a),end=new T.Vector3(...b),v=end.clone().sub(start),o=shape(new T.CylinderGeometry(r,r,v.length(),n),m,...start.clone().lerp(end,.5).toArray(),parent);o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());return o;}
  function label(words,bg,ink,size=80){return C('#ffffff',.85,{map:texture(640,256,(c,w,h)=>{if(bg){c.fillStyle=bg;c.fillRect(0,0,w,h);}c.fillStyle=ink;c.textAlign='center';c.textBaseline='middle';c.font='bold '+size+'px "PingFang SC","Microsoft YaHei",sans-serif';c.fillText(words,w/2,h/2,w*.94);}),transparent:!bg,depthWrite:!!bg});}
  function sign(m,x,y,z,w,h,angle=0,parent=fixed){const face=shape(new T.PlaneGeometry(w,h),m,x,y,z,parent);face.rotation.y=angle;face.castShadow=false;return face;}
  function groundPrint(map,x,y,z,w,d,parent=fixed){
   const m=new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,toneMapped:false});owned.push(m);
   const face=shape(new T.PlaneGeometry(w,d).rotateX(-Math.PI/2),m,x,y,z,parent);face.castShadow=false;return face;
  }
  function tiledSlab(material,x,y,z,w,h,d,tile){
   const geometry=new T.BoxGeometry(w,h,d),{position,normal,uv}=geometry.attributes;
   for(let i=0;i<position.count;i++){
    const xx=x+position.getX(i),yy=y+position.getY(i),zz=z+position.getZ(i);
    uv.setXY(i,(Math.abs(normal.getX(i))>.5?zz:xx)/tile,(Math.abs(normal.getY(i))>.5?zz:yy)/tile);
   }
   return shape(geometry,material,x,y,z);
  }
  const wall=(x,y,z,w,h,d)=>tiledSlab(plaster,x,y,z,w,h,d,1.05);
  function art(name){const tex=new T.TextureLoader().load(new URL('./assets/posters/'+name,import.meta.url).href,t=>{if(disposed)t.dispose();});tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;ownedTextures.push(tex);return tex;}
  const felt=C(finishes.upholstery?'#fff1df':'#b76831',.93,{map:finishes.upholstery||null,vertexColors:true});
  felt.userData.campusReflection=.085;
  const grain=texture(256,256,(c,w,h)=>{
   c.fillStyle='#484c4e';c.fillRect(0,0,w,h);
   const random=sectionRandom(210,3);
   for(let i=0;i<9000;i++){
    const size=.6+random()*1.6;c.fillStyle=i%3?'rgba(15,23,29,.21)':'rgba(179,186,179,.29)';
    c.fillRect(random()*w,random()*h,size,size*.81);
   }
  });
  grain.wrapS=grain.wrapT=T.RepeatWrapping;
  const asphalt=C('#fff',.96,{map:grain}),floor=C('#d3dce5',.88,{metalness:0});
  const tread=texture(192,192,(c,w,h)=>{
   c.fillStyle='#9ba8ac';c.fillRect(0,0,w,h);
   for(let y=-12;y<h+12;y+=24)for(let x=-12;x<w+12;x+=24){
    const dx=x+(y%48===12?12:0);c.fillStyle='#94a1a7';c.beginPath();c.ellipse(dx,y,4.5,2,-.61,0,Math.PI*2);c.fill();
    c.strokeStyle='#a8b4b7';c.lineWidth=1;c.beginPath();c.ellipse(dx,y-.35,4.1,1.8,-.61,Math.PI,Math.PI*1.87);c.stroke();
   }
  });tread.wrapS=tread.wrapT=T.RepeatWrapping;tread.repeat.set(1,1);floor.map=tread;
  const emboss=texture(192,192,(c,w,h)=>{
   c.fillStyle='#505050';c.fillRect(0,0,w,h);
   for(let y=-12;y<h+12;y+=24)for(let x=-12;x<w+12;x+=24){
    const dx=x+(y%48===12?12:0);
    c.fillStyle='#999';c.beginPath();c.ellipse(dx,y,5.2,2.8,-.61,0,Math.PI*2);c.fill();
    c.fillStyle='#ddd';c.beginPath();c.ellipse(dx,y,3.9,1.6,-.61,0,Math.PI*2);c.fill();
   }
  });emboss.wrapS=emboss.wrapT=T.RepeatWrapping;emboss.colorSpace=T.NoColorSpace;
  floor.bumpMap=emboss;floor.bumpScale=.0015;
  const body=BUS.body,L=BUS.low,U=BUS.high;
  // Station, painted skirting, glazed bays and triangular paper garlands.
  const floorStart=-6.905,floorEnd=BUS.station.maxZ-.10;
  tiledSlab(stationFloor||plaster,9.82,-.08,(floorStart+floorEnd)/2,5.24,.16,floorEnd-floorStart,1.6);
  const hallRoofY=3.63,hallRoofDepth=15.97,hallRoofThickness=.13;
  const ceilingTile=texture(256,256,(c,w,h)=>{
   c.fillStyle='#d5d6cc';c.fillRect(0,0,w,h);
   const random=sectionRandom(210,8);
   for(let i=0;i<5800;i++){c.fillStyle=i%3?'rgba(74,78,76,.11)':'rgba(255,255,249,.32)';c.fillRect(random()*w,random()*h,1,1);}
   for(const y of [0,h/2]){c.fillStyle='#abb2ab';c.fillRect(0,y,w,1.6);c.fillStyle='#e2e3db';c.fillRect(0,y+1.6,w,1);}
   c.fillStyle='#abb2ab';c.fillRect(0,0,1.6,h);c.fillStyle='#e2e3db';c.fillRect(1.6,0,1,h);
  });
  ceilingTile.wrapS=ceilingTile.wrapT=T.RepeatWrapping;
  const ceiling=C('#fff',.93,{map:ceilingTile});
  tiledSlab(ceiling,9.82,hallRoofY,1.02,5.34,hallRoofThickness,hallRoofDepth,1.2);
  const sx=BUS.station;
  groundPrint(texture(384,1024,stationSunlight),(sx.minX+sx.maxX)/2,.007,(floorStart+floorEnd)/2,sx.maxX-sx.minX,floorEnd-floorStart);
  const meadow=texture(768,160,(c,w,h)=>{const wash=c.createLinearGradient(0,0,0,h);wash.addColorStop(0,'#cda53e');wash.addColorStop(.10,'#e3bf54');wash.addColorStop(.73,'#ebc652');wash.addColorStop(1,'#d5b44b');c.fillStyle=wash;c.fillRect(0,0,w,h);c.fillStyle='#80aa3c';c.beginPath();c.moveTo(0,h);for(let i=0;i<=w;i+=4)c.lineTo(i,124+11*Math.sin(i*Math.PI/128)+5*Math.sin(i*Math.PI/48));c.lineTo(w,h);c.fill();for(let i=0;i<22;i++){const x=(i*101)%w,y=141+Math.sin(i*2)*8;c.fillStyle='#fffcda';for(let j=0;j<5;j++){c.beginPath();c.arc(x+3*Math.cos(j*1.26),y+3*Math.sin(j*1.26),2,0,7);c.fill();}c.fillStyle='#eeb337';c.fillRect(x-1,y-1,2,2);}});
  meadow.wrapS=T.RepeatWrapping;meadow.repeat.x=(3.13/.75)/(768/160);
  const flower=C('#ffffff',.81,{map:meadow});
  const frost=texture(1536,208,stationFrost);
  const windows=C('#f3f5f1',.43,{map:frost,metalness:.045});
  const glazing=C('#b3cacf',.39,{transparent:true,opacity:.76,depthWrite:false});
  const seal=C('#495956',.87);
  // Station meshes are batched in the stop's local coordinates. The shade
  // against the cove and the skirting must travel with the stop on arrival.
  for(const m of [plaster,flower,ceiling]){
   m.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 vHallPoint;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvHallPoint=position;');
    shader.fragmentShader='varying vec3 vHallPoint;\n'+shader.fragmentShader.replace('#include <aomap_fragment>',`#include <aomap_fragment>
     float sideDist=max(0.,min(vHallPoint.x-7.24,12.38-vHallPoint.x));
     float endDist=max(0.,min(vHallPoint.z+6.85,8.70-vHallPoint.z));
     float rim=1.-smoothstep(0.,.48,min(sideDist,endDist));
     float junction=(1.-smoothstep(0.,.37,3.565-vHallPoint.y))*rim;
     float corners=(1.-smoothstep(0.,.42,sideDist))*(1.-smoothstep(0.,.48,endDist));
     float base=1.-smoothstep(.08,.34,vHallPoint.y);
     reflectedLight.indirectDiffuse*=1.-max(max(.29*junction,.23*corners),.25*base);`);
   };
   m.customProgramCacheKey=()=>'station-junctions-210';
  }
  const frame=C('#587274',.40,{metalness:.29}),edgeLight=C('#a0afaa',.39,{metalness:.45}),groundFloor=label('G',null,'#375a79',211);
  const posters=['trip190.webp','journal190.webp'].map(file=>C('#fff',.85,{map:art(file)}));
  function excursionPoster(side,x,z,which){
   B(cream,x,2.05,z,.036,1.29,.704);
   sign(posters[which],x+side*.022,2.05,z,.654,.654*1.5,side*Math.PI/2);
  }
  for(const [side,x]of [[1,7.18],[-1,12.45]]){
   const bands=side===1?[[-6.96,BUS.stationDoor.minZ],[BUS.stationDoor.maxZ,8.86]]:[[-6.96,8.86]];
   for(const [a,b] of bands){
    wall(x,.54,(a+b)/2,.14,1.08,b-a);B(lip,x+side*.069,.072,(a+b)/2,.035,.14,b-a);
   }wall(x,3.37,.95,.14,.45,15.82);
   B(frame,x+side*.064,3.47,.95,.16,.135,15.87);
   for(let i=0;i<5;i++){const {z}=stationBay(i);
    if(side===1&&i===0){
     const d=BUS.stationDoor;
     for(const [a,b] of [[z-1.555,d.minZ],[d.maxZ,z+1.555]])wall(x,2.10,(a+b)/2,.14,2.08,b-a);
     for(const jamb of [d.minZ,d.maxZ])B(frame,x,1.54,jamb,.18,3.08,.055);
     B(frame,x,3.08,z,.18,.09,1.65);wall(x,3.14,z,.14,.04,1.60);
     stationLeaf=stationDoorModel.clone(true);stationLeaf.name='station-corridor-door';
     stationLeaf.position.set(x,0,d.maxZ);stationLeaf.rotation.y=0;stationLeaf.visible=true;
     stop.add(stationLeaf);continue;
    }
    sign(flower,x+side*.071,.48,z,3.13,.75,side*Math.PI/2);B(edge,x+side*.08,.88,z,.085,.065,3.15);
    const {wide,opening,centre}=stationBay(i);
    const a=z-1.555,b=z+1.555;
    for(const [j,k] of [[a,centre-opening/2],[centre+opening/2,b]])if(k-j>.005)wall(x,2.10,(j+k)*.5,.14,2.10,k-j);
    const pane=new T.BoxGeometry(.055,2.09,opening),uv=pane.attributes.uv,pos=pane.attributes.position;
    for(let k=0;k<pos.count;k++){
     const u=(centre+pos.getZ(k)+6.95)/15.82;
     uv.setXY(k,side>0?u:1-u,.5+pos.getY(k)/2.09);
    }
    shape(pane,windows,x,2.10,centre);
    for(const j of [-.5,0,.5])B(seal,x+side*.033,2.10,centre+opening*j,.036,2.10,j===0?.075:.099);
    for(const y of [1.09,2.71,3.12])B(seal,x+side*.033,y,centre,.036,.105,opening);
    B(frame,x+side*.127,1.84,centre,.034,.16,.038);
    B(edgeLight,x+side*.150,1.84,centre-.025,.025,.037,.081);
    for(const j of [-.5,0,.5])B(frame,x+side*.034,2.10,centre+opening*j,.14,2.16,j===0?.050:.074);
    for(const y of [1.07,2.71,3.14]){B(frame,x+side*.034,y,centre,.14,.079,opening+.07);B(edgeLight,x+side*.108,y+.017,centre,.014,.018,opening+.05);}
    B(edgeLight,x+side*.081,1.02,centre,.26,.052,opening+.12);
    if(!wide){const pier=a+.408;excursionPoster(side,x+side*.09,pier,(i+(side<0?1:0))%2);}
   }
  }
  const mural=art('bus-excursion86.webp');
  wall(9.815,1.79,-6.91,5.37,3.58,.12);
  const muralInk=C('#fff',.9,{map:mural,transparent:true,depthWrite:false});
  muralInk.onBeforeCompile=shader=>{
   shader.uniforms.paperColor={value:new T.Color(0xfef2c9)};
   shader.fragmentShader='uniform vec3 paperColor;\n'+shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
     diffuseColor.a*=smoothstep(.06,.19,distance(diffuseColor.rgb,paperColor));`);
  };
  sign(muralInk,9.82,1.19,-6.835,2.94,2.94*683/1024);sign(label('秋游出发站',null,'#211f18',106),9.82,2.38,-6.817,2.83,.94);
  const flags=[C('#f4c934'),C('#a9bd4b'),C('#f5dd67')];
  for(const z of [-5.50,-1.60,2.50,6.40])for(let i=0;i<11;i++){
   const x=7.23+i*.468,y0=3.47-.20*Math.sin(Math.PI*i/11),y1=3.47-.20*Math.sin(Math.PI*(i+1)/11);
   rod(lip,[x,y0,z],[x+.468,y1,z],.009);const geo=new T.BufferGeometry();
   geo.setAttribute('uv',new T.Float32BufferAttribute([0,1,1,1,.5,0],2));geo.setAttribute('position',new T.Float32BufferAttribute([x+.026,y0,z,x+.44,y1,z,x+.225,(y0+y1)/2-.25,z+.025],3));geo.computeVertexNormals();
   const m=flags[i%3];m.side=T.DoubleSide;shape(geo,m,0,0,0);
  }
  const stationLamps=[];
  for(const z of [-3.65,2.0,7.3]){
   if(hallLamp){const fitting=hallLamp.clone(true);fitting.position.set(9.83,-.94,z);fitting.rotation.y=Math.PI/2;fixed.add(fitting);}
   else {B(lip,9.83,3.46,z,.38,.10,1.39);B(lit,9.83,3.393,z,.31,.045,1.31);}
   stationLamps.push({x:9.83,y:hallLamp?hallLamp.userData.tubeHeight-.94:3.393,z});
  }
  fluorescents?.registerStation({...BUS.station,height:hallRoofY-hallRoofThickness/2,lamps:stationLamps,power:8.6});
  const car=BUS.lift,doorZ=BUS.station.maxZ,carX=(car.minX+car.maxX)/2,carW=car.maxX-car.minX;
  const hallTop=hallRoofY-hallRoofThickness/2;
  for(const [a,b] of [[7.18,car.minX],[car.maxX,12.48]])
   wall((a+b)/2,hallTop/2,doorZ,b-a,hallTop,.20);
  wall(carX,(3.12+hallTop)/2,doorZ,carW,hallTop-3.12,.20);
  sign(groundFloor,8.36,2.10,doorZ-.11,.65,.62,Math.PI);
  // The school cabin stays at full scale. This mount is the same end-room
  // frame on G, translated only along the corridor to meet the station wall.
  liftDock.position.set(END_ORIGIN.x,0,END_ORIGIN.z+BUS_LIFT_OFFSET);
  liftDock.rotation.y=Math.PI;stop.add(liftDock);
  if(schoolBell){
   bell=schoolBell.clone(true);bell.position.set(7.275-6.02,0,-4-2.60);bell.visible=true;stop.add(bell);
  }else{bell=R(red,7.32,1.52,-4,.13,.37,.37,.067,stop);bell.userData.animated=true;B(cream,7.25,1.52,-4,.12,.48,.48);}
  bell.traverse(o=>{if(o.isMesh)o.userData.animated=true;});
  if(roleLocker){const locker=roleLocker.clone(true);locker.position.set(12.08,0,BUS.lockerZ+.44);
   stop.add(locker);locker.traverse(o=>{if(o.isMesh)o.userData.animated=true;});lockers.push({id:'role',object:locker});
  }
  // The yard and a continuous road beyond the coach windows.
  tiledSlab(asphalt,3.4,-.10,-13.15,38,.19,12.60,1);
  tiledSlab(asphalt,-.65,-.103,-2.06,15.88,.19,10.43,1);
  for(const x of [-7.9,-3.65,.6,4.85]){
   B(edge,x,.002,-3.21,.054,.012,4.21);
   const start=x-.035,end=Math.min(x+3.835,BUS.forecourt.maxX-.10);
   B(edge,(start+end)/2,.003,-1.14,end-start,.013,.056);
  }
  for(const x of [-7.99,-3.75,.51,4.75])R(iron,x+.2,.17,3.22,2.03,.35,.44,.052);
  sign(label('候车区','#f9e79c','#385a46',103),-7.77,1.88,-6.20,.99,.38);
  rod(iron,[-7.77,0,-6.23],[-7.77,1.99,-6.23],.043);
  const waitingMark=texture(224,352,queuePrint);
  for(const z of [-8.65,-7.39])for(const x of [-.50,1.02,2.54,4.06,5.58,7.10])groundPrint(waitingMark,x,.018,z,1.26,.93);
  for(const [a,b]of [[-8.5,8.92],[11.15,15.35]])B(edge,(a+b)*.5,.009,-9.88,b-a,.014,.095);
  const cityAtlas=texture(1024,256,paintCityBays);cityAtlas.anisotropy=8;
  const roadGrain=grain.clone();roadGrain.repeat.set(ROAD_SECTION_LENGTH,15.4);ownedTextures.push(roadGrain);
  road=createExcursionRoad(world,{asphalt:C('#fff',.96,{map:roadGrain}),facade:finishes.facade,cityAtlas,leaves:texture(256,256,paintFoliage)});
  road.update(0,0);
  const coachShell=new T.Group();coachShell.name='coach-shell-and-passenger-cabin';coach.add(coachShell);fixed=coachShell;
  // Wheel arches, laminated glass, sloping cab windscreen and double belt line.
  const min=body.minX,max=body.maxX,near=body.maxZ,far=body.minZ,midZ=(near+far)/2;
  B(night,3.35,.43,midZ,19.58,.32,4.69);tiledSlab(floor,3.35,L-.085,midZ,20.09,.17,5.04,.72);
  groundPrint(texture(1280,384,coachSunlight),(min+max)/2,L+.005,midZ,max-min-.06,near-far-.08,coachShell);
  const tintGlass=C('#32314a',.48,{transparent:true,opacity:.66,side:T.FrontSide,depthWrite:false}),gasket=C('#30333c',.66),belt=C('#32313b',.61),skirt=C('#3d4950',.67);
  function skirtPanel(a,b,z,dir){
   if(b-a<.02)return;const outline=new T.Shape();outline.moveTo(a,1.22);outline.lineTo(b,1.22);outline.lineTo(b,.45);
   const arches=[11.72,-4.83].filter(x=>x+.66>=a&&x-.66<=b);
   for(const x of arches){outline.lineTo(Math.min(b,x+.66),.45);for(let k=0;k<=20;k++){
    const angle=k*Math.PI/20,px=x+.66*Math.cos(angle);if(px<a||px>b)continue;outline.lineTo(px,.48+.68*Math.sin(angle));
   }}
   outline.lineTo(a,.45);outline.closePath();const geo=new T.ExtrudeGeometry(outline,{depth:.056,bevelEnabled:false});
   shape(geo,paint,0,0,z+(dir<0?-.066:.010));for(const x of arches){
    const arch=new T.TorusGeometry(.626,.044,6,26,Math.PI);shape(arch,skirt,x,.53,z+dir*.077);
   }
  }
  for(const z of [far+.04,near-.04]){const dir=z<-13?-1:1,segments=dir>0?[[min,9.15],[10.95,max]]:[[min,max]];
   for(const [a,b]of segments){
    skirtPanel(a,b,z,dir);B(paint,(a+b)/2,1.47,z,b-a,.55,.13);
    B(belt,(a+b)/2,1.54,z+dir*.080,b-a,.116,.031);B(belt,(a+b)/2,1.34,z+dir*.080,b-a,.049,.027);
    let start=a;for(const wheel of [-4.83,11.72,b+.73]){
     const end=Math.min(b,wheel-.73);
     if(end>start)B(skirt,(start+end)/2,.53,z+dir*.074,end-start,.16,.032);
     start=Math.max(start,wheel+.73);
    }
    B(cream,(a+b)/2,1.24,z-dir*.086,b-a,1.01,.042);B(edgeLight,(a+b)/2,1.731,z-dir*.111,b-a,.046,.12);
    for(let x=a+1.10;x<b-.50;x+=2.23){if([-4.83,11.72].some(wheel=>Math.abs(x-wheel)<.86))continue;B(amber,x,.81,z+dir*.071,.015,.56,.012);B(belt,x+.15,1.12,z+dir*.080,.16,.036,.018);}
   }
   for(const [a,b]of (dir>0?[[min,9.15],[10.95,12.58]]:[[min,12.58]])){const n=Math.ceil((b-a)/2.65);B(night,(a+b)/2,1.75,z,b-a,.12,.15);B(night,(a+b)/2,3.055,z,b-a,.12,.15);
    for(let i=0;i<n;i++){const x0=a+(b-a)*i/n,x1=a+(b-a)*(i+1)/n;B(gasket,x0+.039,2.4,z,.094,1.35,.15);B(glass,(x0+x1)/2,2.41,z,x1-x0-.08,1.23,.035);
     sign(tintGlass,(x0+x1)/2,2.41,z+dir*.061,x1-x0-.082,1.23,dir>0?0:Math.PI);
    }B(night,b-.037,2.4,z,.075,1.34,.15);}
   B(paint,(min+12.62)/2,3.22,z,12.62-min,.31,.18);
   for(const wheelX of [-4.83,11.72]){
    const hub=new T.Group();hub.position.set(wheelX,.55,z);vehicle.add(hub);wheels.push(hub);
    rod(tire,[0,0,-dir*.18],[0,0,dir*.16],.60,hub,24);rod(night,[0,0,dir*.161],[0,0,dir*.172],.457,hub,24);rod(red,[0,0,dir*.173],[0,0,dir*.19],.38,hub,22);
    rod(iron,[0,0,dir*.19],[0,0,dir*.205],.165,hub,16);
    for(let k=0;k<6;k++){const a=k*Math.PI/3,dx=.257*Math.sin(a),dy=.257*Math.cos(a);rod(night,[dx,dy,dir*.19],[dx,dy,dir*.207],.035,hub);}
    bakeStatic(hub);
   }
  }
  B(paint,min+.03,1.25,midZ,.12,1.40,5.03);B(glass,min+.04,2.36,midZ,.08,1.28,4.72);B(cream,min+.13,2.42,midZ,.10,1.42,1.05);
  // Both sides of the cowl share the sloped windscreen and roof edge.
  const roofNose=new T.Shape();roofNose.moveTo(12.60,3.375);roofNose.lineTo(12.90,3.32);
  roofNose.lineTo(max+.02,2.83);roofNose.lineTo(max+.02,2.64);roofNose.lineTo(12.60,3.065);roofNose.closePath();
  shape(new T.ExtrudeGeometry(roofNose,{depth:.16,bevelEnabled:false}),paint,0,0,far-.036);
  shape(new T.ExtrudeGeometry(roofNose,{depth:.16,bevelEnabled:false}),paint,0,0,near-.124);
  B(paint,max-.04,1.19,midZ,.13,1.0,4.98);B(night,max+.031,.76,midZ,.04,.16,4.72);
  B(glass,max-.37,2.39,midZ,.085,1.61,4.81,fixed,[0,0,.43]);
  const windshield=shape(new T.PlaneGeometry(4.77,1.59),tintGlass,max-.314,2.40,midZ);windshield.rotation.order='ZYX';windshield.rotation.set(0,Math.PI/2,.43);
  for(const z of [far+.12,near-.12]){rod(paint,[max-.02,1.65,z],[max-.72,3.16,z],.105);
   const pane=new T.BufferGeometry();pane.setAttribute('position',new T.Float32BufferAttribute([max-.83,1.73,z,max-.08,1.73,z,max-.76,3.04,z],3));pane.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,.12,1],2));pane.computeVertexNormals();glass.side=T.DoubleSide;shape(pane,glass,0,0,0);
   rod(night,[max-.82,1.68,z],[max-.82,3.12,z],.065);}
  for(const z of [far+.24,near-.24]){B(red,min-.055,1.27,z,.055,.29,.21);B(lit,min-.057,.98,z,.055,.12,.21);}
  for(const z of [far+.42,near-.42])B(lit,max+.032,1.21,z,.07,.20,.49);
  B(paint,max-.17,1.72,midZ,.53,.15,4.93);B(night,max+.04,1.18,midZ,.07,.28,1.49);B(edge,max+.09,.92,midZ,.025,.17,.51);
  for(const z of [far-.19,near+.19]){rod(night,[max-.91,2.89,z],[max-.54,2.92,z+(z<midZ?-.18:.18)],.035);R(night,max-.53,2.80,z+(z<midZ?-.19:.19),.25,.29,.12,.035);}
  for(const v of BUS_DECK_SLABS){B(cream,(v.minX+v.maxX)/2,(v.minY+v.maxY-.012)/2,(v.minZ+v.maxZ)/2,v.maxX-v.minX,v.maxY-v.minY-.012,v.maxZ-v.minZ);tiledSlab(floor,(v.minX+v.maxX)/2,U-.006,(v.minZ+v.maxZ)/2,v.maxX-v.minX,.012,v.maxZ-v.minZ,.72);}
  const linerPrint=texture(512,256,(c,w,h)=>{
   const arch=c.createLinearGradient(0,0,0,h);
   for(const [stop,color] of [[0,'#8e8c83'],[.055,'#c6beaf'],[.16,'#e5ddcd'],[.38,'#f2ebdc'],[.62,'#f2ebdc'],[.84,'#e5ddcd'],[.945,'#c6beaf'],[1,'#8e8c83']])arch.addColorStop(stop,color);
   c.fillStyle=arch;c.fillRect(0,0,w,h);
   for(const y of [h*.145,h*.855]){
    c.fillStyle='#8e887a';c.fillRect(0,y-1,w,1.5);c.fillStyle='#f5efe2';c.fillRect(0,y+1,w,2.5);
   }
   c.fillStyle='#b4ac9f';c.fillRect(0,0,2,h);c.fillStyle='#f8f1e6';c.fillRect(2,0,2,h);
  });
  linerPrint.wrapS=T.RepeatWrapping;
  const liner=C('#fffdf9',.74,{map:linerPrint,emissive:'#fbf5e9',emissiveMap:linerPrint,emissiveIntensity:.15});
  const seam=C('#b8b1a1',.7),hatch=C('#e4ddce',.71,{emissive:'#c6beaf',emissiveIntensity:.12});
  for(const slab of BUS_DECK_SLABS){
   const x=(slab.minX+slab.maxX)*.5,z=(slab.minZ+slab.maxZ)*.5,w=slab.maxX-slab.minX,d=slab.maxZ-slab.minZ,ceiling=slab.minY-.008;
   const skin=new T.PlaneGeometry(w,d).rotateX(Math.PI*.5),pos=skin.attributes.position,uv=skin.attributes.uv;
   for(let i=0;i<pos.count;i++)uv.setXY(i,(x+pos.getX(i)-min)/2.2,(z+pos.getZ(i)-far)/(near-far));
   shape(skin,liner,x,ceiling,z).castShadow=false;
   for(const bayX of [-3.55,.85,5.25,9.65]){
    if(bayX-.32<slab.minX||bayX+.32>slab.maxX||midZ-.20<slab.minZ||midZ+.20>slab.maxZ)continue;
    B(seam,bayX,ceiling-.014,midZ,.61,.021,.37);B(hatch,bayX,ceiling-.026,midZ,.585,.010,.343);
    B(seam,bayX+.18,ceiling-.032,midZ,.058,.004,.013);
   }
   for(const sideZ of [far+.76,near-.76])if(sideZ>slab.minZ+.09&&sideZ<slab.maxZ-.09){
    B(iron,x,ceiling-.028,sideZ,w-.02,.046,.145);B(lit,x,ceiling-.051,sideZ,w-.038,.013,.093);
   }
  }
  function bentRail(a,b,z){
   const r=.117,y=U+.82,path=new T.CurvePath(),V=(x,h)=>new T.Vector3(x,h,z);
   path.add(new T.LineCurve3(V(a,U+.40),V(a,y-r)));path.add(new T.QuadraticBezierCurve3(V(a,y-r),V(a,y),V(a+r,y)));
   path.add(new T.LineCurve3(V(a+r,y),V(b-r,y)));path.add(new T.QuadraticBezierCurve3(V(b-r,y),V(b,y),V(b,y-r)));
   path.add(new T.LineCurve3(V(b,y-r),V(b,U+.40)));shape(new T.TubeGeometry(path,28,.044,7,false),red,0,0,0);
  }
  for(const z of [far+.13,near-.13]){for(let i=0;i<10;i++){const x=min+.26+i*1.98;bentRail(x,x+1.84,z);}
   B(paint,(min+max)/2,U+.209,z,max-min-.08,.447,.149);B(edgeLight,(min+max)/2,U+.439,z,max-min-.10,.035,.157);}
  for(const x of [min+.15,max-.16]){B(paint,x,U+.209,midZ,.156,.447,near-far-.13);for(const h of [.446,.79])rod(red,[x,U+h,far+.13],[x,U+h,near-.13],h>.6?.049:.029);}
  // Every visible tread rests on the ramp used for foot and camera support.
  const ribbedTread=texture(256,96,(c,w,h)=>{
   c.fillStyle='#444b4b';c.fillRect(0,0,w,h);
   for(let i=3;i<w;i+=18){c.fillStyle='#293233';c.fillRect(i,0,4,h);c.fillStyle='#637070';c.fillRect(i+4,0,2,h);}
  });
  const stepRubber=C('#f0f2ed',.94,{map:ribbedTread});
  const stepNose=C('#cca857',.74);
  for(const S of BUS.flights){
   const bottom=S.rise>0?S.minX:S.maxX,run=(S.maxX-S.minX)*S.rise,z=(S.minZ+S.maxZ)/2,count=15;
   for(let i=0;i<count;i++){
    const t=(i+.5)/count,x=bottom+run*t,h=L+(U-L)*t;
    B(stepRubber,x,h-.08,z,Math.abs(run)/count+.003,.16,S.maxZ-S.minZ);
    B(stepNose,x-run/count*.46,h+.006,z,.044,.013,S.maxZ-S.minZ);
   }
   for(const edge of [S.minZ,S.maxZ]){
    rod(iron,[bottom,L+.75,edge],[bottom+run,U+.75,edge],.05);
    for(let i=0;i<=4;i++){const t=i/4,x=bottom+t*run,h=L+t*(U-L);rod(iron,[x,h,edge],[x,h+.74,edge],.039);}
    const side=new T.Shape();side.moveTo(bottom,L+.033);side.lineTo(bottom,L+.29);side.lineTo(bottom+run,U+.29);side.lineTo(bottom+run,U-.10);
    // The visible side of the first flight meets the cab bulkhead. Cover
    // the void under the treads without closing the aisle or the top exit.
    if(S.rise>0&&edge===S.maxZ)side.lineTo(bottom+run,L);
    side.closePath();
    shape(new T.ExtrudeGeometry(side,{depth:.038,bevelEnabled:false}),cream,0,0,edge-.019);
   }
  }
  for(let i=0;i<4;i++){const z=-9.82-i*.24;B(rubber,10.05,.081+i*.087,z,1.74,.16+i*.175,.25);B(stepNose,10.05,.163+i*.174,z+.10,1.70,.014,.037);}
  for(const side of [-1,1]){
   const jamb=new T.Group(),knuckle=new T.Group(),half=.45;
   jamb.position.set(10.05+side*.90,L-.35,near+.015);knuckle.position.x=-side*half;jamb.add(knuckle);vehicle.add(jamb);
   for(const hinge of [jamb,knuckle]){
    const leaf=new T.Group(),x=-side*half*.5;hinge.add(leaf);
    B(paint,x,.27,0,half-.012,.45,.067,leaf);
    for(const dx of [-1,1])B(gasket,x+dx*(half*.5-.020),1.37,0,.040,2.23,.077,leaf);
    for(const y of [.49,1.0,2.51])B(gasket,x,y,0,half-.006,.050,.079,leaf);
    B(glass,x,1.73,0,half-.070,1.46,.028,leaf);B(glass,x,.75,0,half-.070,.45,.028,leaf);
    bakeStatic(leaf);
   }
   leaves.push({o:jamb,knuckle,side});
   for(const y of [.37,1.10])rod(iron,[10.05+side*.91,y,-9.80],[10.05+side*.91,y+.42,near-.06],.028);
  }
  // Keep the driver's compartment as a separate assembly inside the coach.
  // Its door remains a movable module while the surrounding shell stays fixed.
  const cockpit=new T.Group();cockpit.name='coach-driver-cockpit-assembly';coach.add(cockpit);
  const pads=[seatPads(COACH_CUSHION['bus-seat'],false),seatPads(COACH_CUSHION['bus-table'],true)],ivory=C('#f3d9a7',.55);
  const partition=BUS.cab,stairEdge=BUS.flights[0].maxZ;
  const {doorX,half,z:wallZ}=partition;
  B(cream,partition.minX,L+1.29,(stairEdge+wallZ)/2,.11,2.58,wallZ-stairEdge,cockpit);
  for(const [a,b] of [[partition.minX,doorX-half],[doorX+half,partition.maxX]]){
   B(cream,(a+b)/2,L+1.29,wallZ,b-a,2.58,.11,cockpit);
  }
  for(const edge of [doorX-half,doorX+half])B(frame,edge,L+1.29,wallZ,.046,2.58,.133,cockpit);
  driverGate=new T.Group();driverGate.name='coach-driver-partition-door';
  driverGate.position.set(doorX,L,wallZ-.148);driverGate.rotation.y=Math.PI/2;vehicle.add(driverGate);
  const driverLabel=label('驾驶室','#edf4fa','#244f85',103),staffOnly=label('非工作人员勿入','#efece2','#34414a',76);
  for(const [a,b]of [[-half-.036,-.57],[.57,half+.036]])B(cream,0,1.14,(a+b)/2,.11,2.28,b-a,driverGate);
  B(cream,0,.58,0,.11,1.16,1.14,driverGate);B(cream,0,2.14,0,.11,.29,1.14,driverGate);
  for(const z of [-half,half,-.58,.58])B(edgeLight,0,1.58,z,.14,Math.abs(z)===half?1.41:.94,.049,driverGate);
  B(glazing,0,1.575,0,.054,.807,1.10,driverGate);for(const y of [1.158,2.0])B(edgeLight,0,y,0,.14,.052,1.20,driverGate);
  sign(driverLabel,-.068,1.005,0,.92,.29,-Math.PI/2,driverGate);sign(staffOnly,-.069,.822,0,.74,.116,-Math.PI/2,driverGate);
  for(let i=0;i<7;i++)B(lip,-.064,.20+i*.039,0,.022,.011,1.02,driverGate);
  for(const z of [-.55,.55]){B(iron,-.064,.959,z,.023,.21,.055,driverGate);B(night,-.079,.959,z,.012,.163,.027,driverGate);}
  const doorBlue=C('#668ca5',.43,{metalness:.08}),doorTrim=C('#dce6e5',.49,{metalness:.12});
  B(doorBlue,-.066,.49,0,.018,.48,.98,driverGate);B(doorBlue,.066,.49,0,.018,.48,.98,driverGate);
  B(doorTrim,-.079,.49,0,.012,.035,1.0,driverGate);B(doorTrim,.079,.49,0,.012,.035,1.0,driverGate);
  R(iron,-.088,.83,.405,.028,.145,.045,.012,driverGate);R(iron,.088,.83,-.405,.028,.145,.045,.012,driverGate);
  B(frame,doorX,L+2.31,wallZ,2*half,.10,.14,cockpit);B(glazing,doorX,L+2.47,wallZ,2*half,.22,.07,cockpit);
  bakeStatic(driverGate);
  // Reuse the same shaped upholstery and piping as passenger seats, then add
  // a proper pedestal and arm supports instead of assembling the seat from boxes.
  const driverSeat=new T.Group();driverSeat.name='driver-seat-module';driverSeat.position.set(12.26,L,-14.69);driverSeat.rotation.y=Math.PI/2;cockpit.add(driverSeat);
  const driverPads=seatPads({top:.55,width:.66,depth:.64,centerZ:0},false);
  for(const [part,geo]of Object.entries(driverPads))shape(geo,part==='piping'?ivory:felt,0,0,0,driverSeat);
  R(night,0,.078,0,.46,.075,.43,.04,driverSeat);
  shape(new T.CylinderGeometry(.055,.086,.29,14),iron,0,.265,0,driverSeat);
  for(const side of [-1,1]){
   B(iron,side*.17,.115,0,.045,.035,.38,driverSeat);
   R(night,side*.365,.655,-.005,.105,.065,.43,.025,driverSeat);
   B(iron,side*.365,.525,-.175,.035,.215,.045,driverSeat);
  }
  // Layered fascia, framed gauges and reachable controls make the front cabin
  // read as one assembled station instead of unrelated primitive props.
  const dash=C('#39484c',.66),controls=new T.Group();controls.name='driver-instrument-and-controls';cockpit.add(controls);
  const dx=12.26,dz=-14.69;
  R(dash,12.97,L+.84,midZ,.64,.35,near-far-.44,.09,controls);
  R(gasket,12.80,L+1.08,dz,.43,.22,1.16,.055,controls);
  const instruments=texture(512,160,(c,w,h)=>{
   c.fillStyle='#263135';c.fillRect(0,0,w,h);
   for(const [cx,ratio] of [[101,.38],[250,.55],[409,.27]]){
    const cy=83,r=65;c.strokeStyle='#b4c1bd';c.lineWidth=3;c.beginPath();c.arc(cx,cy,r,0,Math.PI*2);c.stroke();
    for(let i=0;i<=12;i++){const a=2.35+i*4.7/12;c.lineWidth=i%3?2:4;c.beginPath();c.moveTo(cx+Math.cos(a)*57,cy+Math.sin(a)*57);c.lineTo(cx+Math.cos(a)*(i%3?51:47),cy+Math.sin(a)*(i%3?51:47));c.stroke();}
    const a=2.35+4.7*ratio;c.strokeStyle='#f88d57';c.lineWidth=4;c.beginPath();c.moveTo(cx,cy);c.lineTo(cx+Math.cos(a)*43,cy+Math.sin(a)*43);c.stroke();
   }
  });
  for(const side of [-1,1]){
   B(night,12.568,L+1.10,dz+side*.555,.035,.315,.038,controls);
   B(iron,12.568,L+1.10,dz+side*.526,.038,.255,.018,controls);
  }
  B(night,12.568,L+1.267,dz,.035,.035,1.13,controls);B(night,12.568,L+.933,dz,.035,.035,1.13,controls);
  sign(C('#fff',.58,{map:instruments}),12.576,L+1.10,dz,1.01,.209,-Math.PI/2,controls);
  for(const ventZ of [dz-.89,dz+.89]){
   R(night,12.63,L+1.10,ventZ,.12,.18,.32,.025,controls);
   for(let i=0;i<3;i++)B(iron,12.565,L+1.045+i*.052,ventZ,.025,.012,.24,controls);
  }
  const wheelGroup=new T.Group();wheelGroup.name='steering-wheel-module';wheelGroup.position.set(12.46,L+1.04,dz);wheelGroup.rotation.z=-.55;controls.add(wheelGroup);
  const rim=shape(new T.TorusGeometry(.237,.025,8,32),night,0,0,0,wheelGroup);rim.rotation.y=Math.PI/2;
  rod(skirt,[.23,0,0],[0,0,0],.041,wheelGroup);
  for(const a of [-1.57,.48,2.66])rod(night,[0,0,0],[0,.23*Math.sin(a),.23*Math.cos(a)],.020,wheelGroup);
  R(night,-.016,0,0,.072,.111,.136,.025,wheelGroup);
  for(const [i,z] of [-14.96,-14.65].entries())B(skirt,12.64,L+.16,z,.11,.05,i?.12:.16,controls,[0,0,-.33]);
  for(let i=0;i<5;i++)R(i===4?red:night,12.84,L+1.032,-13.72+i*.094,.11,.033,.068,.012,controls);
  for(const z of [-14.15,-12.21]){rod(gasket,[13.27,L+1.09,z],[12.99,L+1.72,z-.48],.016,controls);rod(night,[13.08,L+1.55,z-.67],[12.91,L+1.92,z-.36],.023,controls);}
  R(night,12.59,L+.18,dz+.57,.20,.15,.23,.035,controls);
  rod(iron,[12.59,L+.245,dz+.57],[12.52,L+.50,dz+.57],.024,controls,10);
  R(night,12.52,L+.535,dz+.57,.083,.075,.085,.03,controls);
  R(night,12.79,L+.04,dz,.46,.045,.59,.018,controls);
  for(const pedalZ of [dz-.19,dz+.19])R(iron,12.78,L+.13,pedalZ,.18,.045,.105,.018,controls,[0,0,-.18]);
  const boardFace=C('#285647',.94),board=BUS.board;
  B(iron,board.x,L+1.36,board.faceZ-.045,2.09,1.09,.07,cockpit);
  sign(boardFace,board.x,L+1.36,board.faceZ-.004,2.04,1.01);
  if(boardInk)sign(boardInk,board.x,L+1.36,board.faceZ,2.01,.99);
  const cabinetFace=C('#476366',.69),cabinetFrame=C('#42494c',.62);
  // Side-window skylight reaches the upper seat backs before it reaches the
  // footwell. Height and cross-coach distance are stable while the bus travels.
  for(const material of [felt,ivory,cab]){
   material.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec2 vCoachYZ;\n'+shader.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
     vec4 seatPoint=vec4(transformed,1.0);
     #ifdef USE_INSTANCING
      seatPoint=instanceMatrix*seatPoint;
     #endif
     vCoachYZ=(modelMatrix*seatPoint).yz;`);
    shader.fragmentShader='varying vec2 vCoachYZ;\n'+shader.fragmentShader.replace('#include <aomap_fragment>',`#include <aomap_fragment>
     if(vCoachYZ.x<${U.toFixed(3)}){
      float sill=smoothstep(${(L+.25).toFixed(3)},1.92,vCoachYZ.x);
      float nearGlass=smoothstep(.14,2.35,abs(vCoachYZ.y-(${midZ.toFixed(3)})));
      reflectedLight.indirectDiffuse*=mix(vec3(.53,.57,.64),vec3(1.02,1.035,1.045),sill*(.62+.38*nearGlass));
     }`);
   };
   material.customProgramCacheKey=()=>'coach-window-light211';
  }
  for(const s of BUS_SEATS){const h=s.busDeck?U:L,g=new T.Group();g.position.set(s.x,h,s.z);g.rotation.y=s.yaw;vehicle.add(g);chairs.set(s.id,g);
   const cushion=COACH_CUSHION[s.surface],set=pads[Number(s.surface==='bus-table')],headY=s.busDeck?1.052:1.224;
   for(const [part,geo]of Object.entries(set))shape(geo,part==='piping'?ivory:felt,0,0,0,g);
   for(const side of [-1,1]){
    rod(ivory,[side*(cushion.width*.5-.035),cushion.top+.07,-.225],[side*(cushion.width*.5-.035),s.busDeck?.89:1.057,-.298],.018,g);
    rod(ivory,[side*(cushion.width*.5-.092),headY-.08,-.299],[side*(cushion.width*.5-.10),headY+.079,-.312],.014,g);
   }
   B(skirt,0,(cushion.top-.108)/2,cushion.centerZ,.114,cushion.top-.108,.16,g);R(night,0,.025,cushion.centerZ,.30,.05,.24,.016,g);
   bakeStatic(g);
   const tableSeat=s.surface==='bus-table',inset=tableSeat?.14:0;const boxX=s.deskX-Math.sin(s.yaw)*inset;const cabinet=new T.Group();cabinet.position.set(boxX,h,s.deskZ-Math.cos(s.yaw)*inset);cabinet.rotation.y=s.yaw;vehicle.add(cabinet);
   const height=tableSeat?.42:.83,bottom=tableSeat?.33:.05,top=bottom+height;
   for(const side of [-1,1])B(cab,side*.267,(bottom+top)/2,0,.042,height,.39,cabinet);
   B(cab,0,top,0,.57,.045,.39,cabinet);B(cab,0,bottom,0,.57,.04,.39,cabinet);B(s.busDeck?cab:cabinetFrame,0,(top+bottom)/2,.185,.57,height,.035,cabinet);if(!s.busDeck)B(cabinetFace,0,(top+bottom)/2,.205,.535,height-.035,.008,cabinet);
   const shelf=bottom+height*.36;
   B(cab,0,shelf,0,.52,.035,.38,cabinet);B(cab,0,(shelf+bottom)/2,-.197,.53,shelf-bottom-.025,.043,cabinet);
   B(night,0,bottom+height*.24,-.231,.16,.032,.021,cabinet);B(amber,0,shelf+.018,.02,.49,.009,.29,cabinet);
   B(cream,0,top+.018,-.014,.60,.028,.409,cabinet);B(skirt,0,bottom+.017,-.188,.53,.024,.050,cabinet);bakeStatic(cabinet);
   const drawer=new T.Group();drawer.position.set(0,shelf,-.205);cabinet.add(drawer);
   const doorHeight=top-shelf-.025;B(s.busDeck?cab:cabinetFrame,0,doorHeight/2,0,.53,doorHeight,.036,drawer);if(!s.busDeck)B(cabinetFace,0,doorHeight/2,-.019,.496,doorHeight-.034,.006,drawer);B(iron,0,doorHeight-.057,-.025,.124,.020,.021,drawer);bakeStatic(drawer);
   const anchor=new T.Group();anchor.position.set(0,shelf+.03,-.058);cabinet.add(anchor);cabinets.set(s.id,{target:cabinet,drawer,foodAnchor:anchor,open:0});
  }
  const table=BUS.table;
  const oak=C(finishes.veneer?'#ead5b2':'#bc8e52',.54,{map:finishes.veneer||null});
  const tableTop=R(oak,table.x,U+table.top-table.thickness/2,table.z,table.size,table.thickness,table.size,.024);
  // Extruded bevels have different default UVs on every edge; project the
  // veneer from the same sheet on the top and along the cut edge.
  const topGeo=tableTop.geometry.clone(),topPos=topGeo.attributes.position,topUV=topGeo.attributes.uv,topN=topGeo.attributes.normal;
  for(let i=0;i<topPos.count;i++){
   const x=topPos.getX(i),y=topPos.getY(i),z=topPos.getZ(i);
   topUV.setXY(i,(Math.abs(topN.getX(i))>.7?z:x)/1.58,(Math.abs(topN.getY(i))>.7?z:y)/.79);
  }
  tableTop.geometry=topGeo;owned.push(topGeo);
  const legInset=table.size/2-.09,legHeight=table.top-table.thickness;
  for(const dx of [-legInset,legInset])for(const dz of [-legInset,legInset])B(iron,table.x+dx,U+legHeight/2,table.z+dz,.043,legHeight,.043);
  fixed=stop;
  for(const [x,z] of [[-7.45,-10.38],[-7.45,-9.63],[13.93,-10.03]]){B(tire,x,.031,z,.33,.06,.33);shape(new T.ConeGeometry(.121,.60,12),red,x,.36,z);rod(white,[x,.33,z],[x,.39,z],.067);}
  // A blue zenith, bright horizon and sparse summer clouds stay outside all
  // shadow casters. Distant buildings drift only after the door actually closes.
  const skyTex=new T.TextureLoader().load(new URL('./assets/materials/outing-sky119.webp',import.meta.url).href);skyTex.colorSpace=T.SRGBColorSpace;ownedTextures.push(skyTex);
  const skyM=new T.MeshBasicMaterial({map:skyTex,side:T.BackSide,fog:false,depthWrite:false,toneMapped:false});sky=shape(new T.SphereGeometry(151,50,24),skyM,2,0,-10,group);sky.castShadow=false;sky.receiveShadow=false;sky.renderOrder=-100;
  bakeStatic(stop);bakeStatic(coachShell);bakeStatic(cockpit);fluorescents?.bind(stop);
  restroom=createToiletRoom({parent:vehicle,box,rounded,mat,texture,bakeStatic,finishes,plan:BUS_RESTROOM,standaloneFloor:false});
  restroom.group.position.y=L;
  const furniture=[...chairs.values(),...[...cabinets.values()].map(c=>c.target)];
  shells.push(...furniture);batches=instanceRigidProps(furniture,vehicle);
 }
 function setActive(active){if(active)build();group.visible=active;if(active)batches?.sync();}
 function update(state,dt){
  if(!group.visible)return;
  restroom.update(state,dt);
  const approach=(x,target,speed)=>T.MathUtils.damp(x,target,speed,Math.min(dt,.15));
  doorAmount=approach(doorAmount,state.busDeparted?0:(state.doorMotion?.front?.amount??(state.frontDoorClosed?0:1)),8);driverAmount=approach(driverAmount,state.officeDoorClosed??state.officeLocked?0:1,8);
  stationLeaf.rotation.y=-Math.PI/2*(state.doorMotion?.rear?.amount??(state.rearDoorClosed?0:1));
  for(const {o,side,knuckle}of leaves){
   o.rotation.y=-side*doorAmount*1.48;knuckle.rotation.y=-2*o.rotation.y;
  }
  driverGate.position.x=BUS.cab.doorX+driverAmount*(BUS.cab.half*2+.05);
  // The station and road have fixed route coordinates; the coach and all its
  // furniture travel on +X. The render origin follows the coach so interaction
  // rays, remote players and cameras keep metre precision on long journeys.
  const distance=coachDistanceAt(state.sceneElapsed,state.busDepartureAt,state.busBrakeAt);
  vehicle.position.x=distance;
  world.position.x=-distance;
  for(const wheel of wheels)wheel.rotation.z=-(distance/.60)%(2*Math.PI);
  stop.position.x=Number.isFinite(state.busBrakeAt)?coachDistanceAt(state.busBrakeAt+COACH_BRAKE_SECONDS,state.busDepartureAt,state.busBrakeAt):0;
  stop.visible=Math.abs(stop.position.x-distance)<150;
  fluorescents?.setStationOffset(stop.position.x-distance);
  road.update(distance,state.busRouteSeed??state.layoutSeed??0,stop.position.x);
  const openIds=new Set((state.students||[]).filter(p=>p.drawerOpen&&p.seated).map(p=>p.seatId));if(state.drawer?.open&&state.player?.seated)openIds.add(state.player.seatId);
  let movingDrawer=false;
  for(const [id,rec]of cabinets){const target=openIds.has(id)?1:0;if(rec.open===target)continue;const next=approach(rec.open,target,13);rec.open=Math.abs(target-next)<.001?target:next;rec.drawer.rotation.x=-rec.open*Math.PI*.49;rec.foodAnchor.position.z=-.058-rec.open*.15;movingDrawer=true;}
  if(movingDrawer)batches.sync();
 }
 function dispose(){disposed=true;restroom?.dispose();road?.dispose();batches?.dispose();for(const geo of owned)geo.dispose();for(const t of ownedTextures)t.dispose();sky?.material.dispose();group.removeFromParent();}
 return {group,setActive,update,dispose,chairs,cabinets,lockers,shells,get restroom(){return restroom;},get bell(){return bell;},liftDock};
}
