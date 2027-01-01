import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.js';
import {BUS} from '../dist/bus-layout86.js';
import {CLASSROOM,CORRIDOR,HALL_WINDOW,DOORS,OFFICE_DESKS,START_BELL_POSITION} from '../dist/classroom-layout.js';
import {createPlaygroundRoom} from '../dist/playground-room70.js';
import {setCharacterClassroomDay,setCharacterNight} from '../dist/character-materials.js';
import {campusScene} from './campus-geometry54-helpers.mjs';
import {createRiggedTeacher} from '../dist/imported-actors.js';
import {loadGeometry} from './gltf-geometry.mjs';
import {toiletPlan,stallPoint,toiletCrossing} from '../dist/toilet-layout70.js';
import {hotpotLayout} from '../dist/hotpot-layout70.js';

test('the teacher receives classroom lighting once and returns to the original night material',async()=>{
 const actor=createRiggedTeacher(await loadGeometry('teacher-v2.glb'));
 try{
  const body=actor.group.getObjectByProperty('isSkinnedMesh',true);
  setCharacterNight(actor.group,true);
  const night=body.material;
  assert.ok(night.defines.CAMPUS_NIGHT&&!night.defines.CAMPUS_SCENE_DAYLIGHT);
  setCharacterNight(actor.group,false,true);
  assert.ok(body.material.defines.CAMPUS_SCENE_DAYLIGHT&&body.receiveShadow);
  setCharacterNight(actor.group,true);
  assert.equal(body.material,night);
 }finally{actor.dispose();}
});

test('a moving character uses the current classroom window field and releases it on other floors',()=>{
 const {campus,dispose}=campusScene(),daylight=campus.daylight;
 const body=new T.Mesh(new T.BoxGeometry(),new T.MeshBasicMaterial());
 const original=body.material;body.userData.characterSurface=true;
 try{
  setCharacterNight(body,false,true);
  const shader={uniforms:{},vertexShader:T.ShaderLib.lambert.vertexShader,fragmentShader:T.ShaderLib.lambert.fragmentShader};
  body.material.onBeforeCompile(shader);
  const u=shader.uniforms;
  for(const map of ['classroom','tiered','classroom']){
   daylight.setWindowPlan(map);setCharacterClassroomDay(true,null,null,daylight);
   assert.equal(u.actorWindowMap.value,daylight.map);
   const {width,height,data}=daylight.map.image,uv=u.actorWindowUV.value;
   function eyeLight(x,z){
    return data[4*(Math.floor((uv.y*z+uv.w)*height)*width+Math.floor((uv.x*x+uv.z)*width))+1];
   }
   assert.ok(eyeLight(CLASSROOM.minX+.65,0)>eyeLight(1,0)+50,'a student by the windows receives more sky than one across the room');
   assert.ok(u.actorRoom.value.z<CORRIDOR.minX);
  }
  setCharacterClassroomDay(true,null,null,null,BUS);
  const b=BUS.body;
  assert.equal(u.actorCoachDeck.value,BUS.high);
  assert.deepEqual(u.actorCoachBounds.value.toArray(),[b.minX,b.minZ,b.maxX,b.maxZ]);
  assert.equal(u.actorWindowsOn.value,false);
  setCharacterClassroomDay(true,null,null);
  assert.equal(u.actorCoachDeck.value,0);
  assert.equal(u.actorWindowsOn.value,false);assert.equal(u.actorWindowMap.value,null);
  setCharacterClassroomDay(false,null,null,daylight);
  assert.equal(u.actorWindowsOn.value,false);assert.equal(u.actorWindowMap.value,null);
 }finally{setCharacterClassroomDay(false);body.geometry.dispose();original.dispose();dispose();}
});

test('ordinary classroom floor shade follows the physical desk and chair when a layout changes',()=>{
 const {campus,dispose}=campusScene();
 try{
  const {setSeats,seatShade}=campus.daylight,{data,width,height}=seatShade.image;
  const sample=(x,z)=>data[Math.floor((z-CLASSROOM.minZ)/(CLASSROOM.maxZ-CLASSROOM.minZ)*height)*width+
    Math.floor((x-CLASSROOM.minX)/(CLASSROOM.maxX-CLASSROOM.minX)*width)];
  setSeats([{deskX:-2,deskZ:1,x:-2.78,z:1,yaw:Math.PI/2}]);
  assert.ok(sample(-2,1)>95&&sample(-2.78,1)>75);
  assert.equal(sample(1,1),0);
  setSeats([{deskX:2,deskZ:-2,x:2,z:-2.78,yaw:0}]);
  assert.equal(sample(-2,1),0);
  assert.ok(sample(2,-2)>95&&sample(2,-2.78)>75);
  setSeats([{deskX:2,deskZ:-2,x:2,z:-2.78,yaw:0,standing:true}]);
  assert.ok(sample(2,-2)>95);
  assert.equal(sample(2,-2.78),0,'no chair shadow in the cleared aisle');
 }finally{dispose();}
});

test('partition, table and screen shadows use the selected plan and clear on room changes',()=>{
 const {campus,dispose}=campusScene();
 try{
  const {setSeats,seatShade}=campus.daylight,{data,width,height}=seatShade.image;
  function sample({x,z}){
   const col=Math.floor((x-CLASSROOM.minX)/(CLASSROOM.maxX-CLASSROOM.minX)*width);
   const row=Math.floor((z-CLASSROOM.minZ)/(CLASSROOM.maxZ-CLASSROOM.minZ)*height);
   return data[row*width+col];
  }
  for(const seed of [0,1,2]){
   const plan=toiletPlan(seed),s=plan.stalls[0];
   setSeats(plan.seats);
   assert.ok(sample(plan.seats[0])>120);
   assert.equal(sample({x:-3.06,z:0}),0);
   assert.equal(sample({x:3.61,z:0}),0);
   assert.ok(sample({x:.275,z:-.52})>0);
   assert.equal(sample({x:.275,z:(toiletCrossing.minZ+toiletCrossing.maxZ)/2}),0);
   assert.equal(sample(stallPoint(s,.84,0))>83,s.groupSize===1);
  }
  for(const turned of [true,false])for(const seed of [0,1]){
   const plan=hotpotLayout(seed,turned);
   setSeats(plan.seats);
   for(const table of plan.tables)assert.ok(sample(table)>190);
   for(const screen of plan.screens)assert.ok(sample(screen)>130);
  }
  setSeats([]);
  assert.ok(data.every(x=>x===0));
 }finally{dispose();}
});

test('daylight comes through real openings and follows both rows of hall fixtures',()=>{
 const {campus,dispose}=campusScene();
 try{
  const {data,width,height}=campus.daylight.map.image,margin=.44;
  function at(x,z){
   const col=Math.floor(width*(x-CLASSROOM.minX+margin)/(CORRIDOR.maxX-CLASSROOM.minX+2*margin));
   const row=Math.floor(height*(z-CORRIDOR.minZ+margin)/(CORRIDOR.maxZ-CORRIDOR.minZ+2*margin));
   const offset=(row*width+col)*4;
   return data.subarray(offset,offset+4);
  }
  assert.ok(at(-6,.8)[1]>at(0,.8)[1]+90,'the courtyard window lights the nearest desk');
  const between=at(0,-.70)[2];
  for(const tube of campus.classroomLamps)assert.ok(at(tube.x,tube.z)[2]>between+160);
  const light=at(12.3,(HALL_WINDOW.start+HALL_WINDOW.end)/2)[0];
  assert.ok(light>at(12.3,-6)[0]+90,'the exterior window lights the hall floor');
  assert.ok(light>at(12.3,CORRIDOR.maxZ-6.7)[0]+90,'the solid return by the lift remains shaded');
  const mid=(CORRIDOR.minX+CORRIDOR.maxX)/2,z=CORRIDOR.minZ+3+4.5;
  for(const x of [mid-1.16,mid+1.16]){
   assert.ok(at(x,z)[2]>at(mid,z)[2]+70);
   assert.ok(at(x,z)[2]>at(x,z+2.25)[2]+90);
  }
  assert.equal(at(0,.8)[2],0,'hall lamps stay outside the classroom');
 }finally{dispose();}
});

test('school and courtyard glass scatter only when visible and restore normal blending outside daylight',()=>{
 const {scene,campus,dispose}=campusScene();
 try{
  const panes=[
   scene.getObjectByName('pale-blue-interior-pane').material,
   scene.getObjectByName('clear-exterior-pane').material,
   scene.getObjectsByProperty('isMesh',true).find(o=>o.material?.name==='staffroom-window-glass').material
  ];
  const lights=scene.getObjectByName('daytime-paired-hall-lights'),single=scene.getObjectByName('single-row-hall-lights');
  const panels=scene.getObjectByName('corridor-lower-wall-panels');
  const camera=new T.PerspectiveCamera(45,1.66,.08,70);
  camera.position.set(0,1.65,0);
  function seesGlass(x,y=1.65){
   camera.lookAt(x,y,0);camera.updateMatrixWorld();
   return campus.daylight.glassInView(camera);
  }
  for(let repeat=0;repeat<2;repeat++){
   campus.setDaylight(true);
   assert.equal(seesGlass(7.3),true);
   assert.equal(seesGlass(-6.65),true);
   assert.equal(seesGlass(0,0),false,'looking at the floor should not run the glass pass');
   for(const pane of panes){
    assert.equal(pane.blending,T.CustomBlending);
    assert.equal(pane.blendDstAlpha,T.ZeroFactor);
   }
   assert.equal(lights.visible,true);assert.equal(single.visible,false);assert.equal(panels.visible,false);
   campus.setDaylight(false);
   assert.equal(seesGlass(7.3),false);
   assert.equal(seesGlass(-6.65),false);
   for(const pane of panes){
    assert.equal(pane.blending,T.NormalBlending);
    assert.equal(pane.blendDstAlpha,null);
   }
   assert.equal(lights.visible,false);assert.equal(single.visible,true);assert.equal(panels.visible,true);
  }
 }finally{dispose();}
});

test('office doors stay opaque and classroom doors match their corridor windows across floors and lighting modes',()=>{
 const {scene,campus,dispose}=campusScene();
 try{
  for(const map of ['classroom','night','playground','tiered','computer','toilet','hotpot','cafeteria','exam','cleanup','classroom']){
   campus.setMap(map);campus.setNight(map==='night');campus.setDaylight(map!=='night');
   scene.updateMatrixWorld(true);
   const office=[],lower=[],upper=[];
   scene.traverseVisible(o=>{
    if(o.material?.name==='staffroom-window-glass'&&!o.name.startsWith('staffroom-'))office.push(o.material);
    if(o.name==='pale-blue-interior-pane'){
     const bounds=new T.Box3().setFromObject(o);
     (bounds.min.y<2.3?lower:upper).push(o.material);
    }
   });
   assert.equal(office.length,5,map);
   assert.ok(lower.length&&upper.length,map);
   for(const [panes,opacity] of [[office,.54],[lower,.67],[upper,.57]]){
    for(const m of panes){
     assert.equal(m.opacity,opacity,map);
     assert.ok(m.transparent&&!m.depthWrite,map);
    }
   }
   assert.equal(campus.officeDoors.length,2);
   for(const door of campus.officeDoors){
    const material=door.getObjectByName('staffroom-door-glass').material;
    assert.ok(!office.includes(material),map);
    assert.equal(material.transparent,false,map);
    assert.equal(material.opacity,1,map);
    assert.ok(material.depthWrite&&material.depthTest,map);
    assert.equal(material.blending,T.NormalBlending,map);
    assert.ok(scene.getObjectsByProperty('name','staffroom-transom').every(p=>p.material===material),map);
   }
   assert.equal(campus.doors.size,2);
   for(const door of campus.doors.values()){
    const material=door.getObjectByName('classroom-door-glass').material;
    assert.ok(lower.every(m=>m===material),map);
   }
  }
 }finally{dispose();}
});

test('a shared desk material keeps its imported shader and follows the day switch without recompilation',()=>{
 const {campus,dispose}=campusScene(),wood=new T.MeshStandardMaterial();
 try{
  let called=0;
  wood.onBeforeCompile=()=>{called++;};wood.customProgramCacheKey=()=>'imported-desk';
  campus.daylight.bind(wood,'furniture');campus.daylight.bind(wood,'furniture');
  const shader={uniforms:{},vertexShader:T.ShaderLib.standard.vertexShader,fragmentShader:T.ShaderLib.standard.fragmentShader};
  wood.onBeforeCompile(shader);
  assert.doesNotMatch(shader.fragmentShader,/--\d/,'signed wall coordinates must compile on the shadow-map-free path');
  const shaderKey=wood.customProgramCacheKey(),version=wood.version;
  assert.equal(called,1);assert.equal(shader.uniforms.campusBounce88.value,campus.daylight.map);
  for(const active of [true,false,true]){
   campus.setDaylight(active);
   assert.equal(shader.uniforms.campusDay88.value,active);
   assert.equal(wood.customProgramCacheKey(),shaderKey);assert.equal(wood.version,version);
  }
 }finally{wood.dispose();dispose();}
});

test('ordinary classroom prints occupy opposite solid window piers and the hall notice clears the bell',()=>{
 const {scene,campus,artwork,dispose}=campusScene();try{
  const near=scene.getObjectByName('classroom-pillar-notice'),far=scene.getObjectByName('classroom-window-notice'),sign=scene.getObjectByName('corridor-conduct-poster');
  assert.equal(near.material.map,artwork.daily);assert.equal(far.material.map,artwork.study);assert.equal(sign.material.map,artwork.nospar);
  assert.ok(near.position.x>7&&far.position.x<-6.6&&near.rotation.y<0&&far.rotation.y>0);
  for(const print of [near,far,sign]){
   const uv=print.geometry.attributes.uv;assert.deepEqual([...new Set(Array.from({length:uv.count},(_,i)=>uv.getX(i)))].sort(),[0,1]);
  }
  const door=DOORS.find(d=>d.id==='front');assert.ok(sign.position.z-sign.geometry.parameters.width/2>door.maxZ);
  assert.ok(Math.abs(sign.position.z-START_BELL_POSITION.z)>1);
  campus.setMap('classroom');assert.equal(far.parent.visible,true);campus.setMap('computer');assert.equal(far.parent.visible,true);campus.setMap('tiered');assert.equal(far.parent.visible,false);
 }finally{dispose();}
});

test('filtered field shadows stay on the four playing surfaces and leave the skyline and interior alone',()=>{
 const field=createPlaygroundRoom({includeSky:false});
 const {campus,dispose}=campusScene();
 try{
  const materials=new Set();
  field.group.traverse(o=>{if(o.isMesh&&!Array.isArray(o.material))materials.add(o.material);});
  const receivers=[...materials].filter(m=>m.customProgramCacheKey().includes('field-sun'));
  assert.equal(receivers.length,4);
  for(const material of receivers){
   const shader={uniforms:{},vertexShader:T.ShaderLib.standard.vertexShader,fragmentShader:T.ShaderLib.standard.fragmentShader};
   material.onBeforeCompile(shader);
   assert.equal(shader.fragmentShader.match(/getShadow\( directionalShadowMap\[ i \]/g)?.length,1);
   assert.match(shader.fragmentShader,/directLight\.color \*= fieldSunVisibility/);
  }
  for(const stage of ['playground','classroom','night']){
   campus.setMap(stage);
   campus.enclosure.traverse(o=>{
    if(o.isMesh)for(const m of [o.material].flat())assert.doesNotMatch(m.customProgramCacheKey(),/field-sun/);
   });
  }
 }finally{field.dispose();dispose();}
});

test('powered corridor and staffroom tubes light the facing wall and desk, with shelter below the desk',()=>{
 const {campus,dispose}=campusScene(),m=new T.MeshStandardMaterial(),target=new T.Mesh(new T.BoxGeometry(),m);
 try{
  campus.fluorescents.bind(target);
  const shader={uniforms:{},fragmentShader:T.ShaderLib.standard.fragmentShader};
  m.onBeforeCompile(shader);
  const u=shader.uniforms;
  campus.fluorescents.activate(true,'classroom');
  const {image}=u.schoolTubeField.value;
  function probe(x,y,z){
   const p=new T.Vector3(x,y,z).multiply(u.schoolTubeStep.value).add(u.schoolTubeBias.value);
   const i=4*((Math.floor(p.z*image.depth)*image.height+Math.floor(p.y*image.height))*image.width+Math.floor(p.x*image.width));
   return image.data.subarray(i,i+4);
  }
  const mid=(CORRIDOR.minX+CORRIDOR.maxX)/2,z=CORRIDOR.minZ+7.5;
  assert.ok(probe(mid+1.16,2.7,z)[3]>probe(mid+1.16,2.7,z+2.25)[3]+25);
  assert.ok(probe(CORRIDOR.minX+.05,1.8,z)[0]>160&&probe(CORRIDOR.maxX-.05,1.8,z)[0]<95,'incident light reaches opposite walls from opposite directions');
  const desk=OFFICE_DESKS[0];
  assert.ok(probe(desk.x,1.1,desk.z)[3]>probe(desk.x,.2,desk.z)[3]+35,'desktop shelters the floor');
  assert.ok(probe(desk.x,.2,desk.z+1.65)[3]>probe(desk.x,.2,desk.z)[3]+20,'light reaches the floor beside the same desk');
  assert.ok(u.schoolTubeRoomA.value.x>CLASSROOM.maxX,'the bright corridor ends at the actual wall');
  assert.ok(u.schoolTubeHeights.value.y<u.schoolTubeHeights.value.x,'the lower staffroom ceiling closes its volume');
 }finally{target.geometry.dispose();m.dispose();dispose();}
});

test('all six classroom fittings brighten the desks and floor below their actual ceiling positions',()=>{
 const {campus,dispose}=campusScene(),m=new T.MeshStandardMaterial(),target=new T.Mesh(new T.BoxGeometry(),m);
 try{
  const lights=campus.fluorescents;lights.bind(target);
  const shader={uniforms:{},fragmentShader:T.ShaderLib.standard.fragmentShader};m.onBeforeCompile(shader);
  const u=shader.uniforms;
  campus.setMap('classroom');lights.activate(true,'classroom',campus.ceilingRig.position.y);
  const field=u.schoolTubeField.value,{data,width,height,depth}=field.image;
  function intensity(x,y,z){
   const p=new T.Vector3(x,y-u.schoolClassLift.value,z).multiply(u.schoolTubeStep.value).add(u.schoolTubeBias.value);
   const i=(Math.floor(p.z*depth)*height+Math.floor(p.y*height))*width+Math.floor(p.x*width);
   return data[4*i+3];
  }
  assert.equal(campus.classroomLamps.length,6);
  for(const {x,z} of campus.classroomLamps){
   assert.ok(intensity(x,.02,z)>intensity(0,.02,z)+4,'light reaches the floor under each fitting');
   assert.ok(intensity(x,.85,z)>intensity(0,.85,z)+12,'the space between the two rows is less bright at desk height');
   assert.ok(intensity(x,2.9,z)>intensity(x,.85,z)+60,'illumination grows toward the fitting');
  }
  assert.ok(u.schoolClassBounds.value.z<CORRIDOR.minX);
  const ordinaryLift=u.schoolClassLift.value;
  campus.setMap('tiered');lights.activate(true,'tiered',campus.ceilingRig.position.y);
  assert.ok(u.schoolClassLift.value>ordinaryLift);assert.equal(u.schoolTubeField.value,field);
  lights.activate(true,'playground',null);assert.ok(u.schoolClassBounds.value.x>u.schoolClassBounds.value.z);
  lights.activate(false,'night',ordinaryLift);assert.equal(u.schoolTubesOn.value,false);
 }finally{target.geometry.dispose();m.dispose();dispose();}
});

test('tube lighting follows the excursion station and switches off on unpowered floors',()=>{
 const {campus,dispose}=campusScene(),m=new T.MeshLambertMaterial(),target=new T.Mesh(new T.BoxGeometry(),m);
 try{
  const lights=campus.fluorescents;lights.bind(target);lights.bind(target);
  const shader={uniforms:{},fragmentShader:T.ShaderLib.lambert.fragmentShader};
  m.onBeforeCompile(shader);const u=shader.uniforms;
  lights.activate(true,'classroom');const campusField=u.schoolTubeField.value;
  lights.registerStation({minX:7.2,maxX:12.44,minZ:-6.9,maxZ:8.9,height:3.57,power:8.6,lamps:[{x:9.83,y:3.20,z:2}]});
  lights.activate(true,'bus');assert.notEqual(u.schoolTubeField.value,campusField);
  lights.setStationOffset(-31);assert.equal(u.schoolStationOffset.value,-31);
  lights.activate(false,'night');assert.equal(u.schoolTubesOn.value,false);
  lights.activate(true,'classroom');assert.equal(u.schoolTubesOn.value,true);
  assert.equal(u.schoolTubeField.value,campusField);assert.equal(u.schoolStationOffset.value,0);
  lights.activate(false,'dorm');assert.equal(u.schoolTubesOn.value,false);
  assert.equal((shader.fragmentShader.match(/texture\(schoolTubeField/g)||[]).length,1);
 }finally{target.geometry.dispose();m.dispose();dispose();}
});

test('the shade under actors follows each raised platform and clears in the next room',async()=>{
 const {createSeatLayout,floorHeight}=await import('../dist/classroom-layout.js');
 const {campus,dispose}=campusScene();
 try{
  const {setSeats,legShade}=campus.daylight;
  const {data,width,height}=legShade.image;
  for(const seed of [72,73,74]){
   const seats=createSeatLayout(seed,null,'tiered');
   setSeats(seats);
   for(const s of seats){
    const col=Math.floor(width*(s.deskX-CLASSROOM.minX)/(CLASSROOM.maxX-CLASSROOM.minX));
    const row=Math.floor(height*(s.deskZ-CLASSROOM.minZ)/(CLASSROOM.maxZ-CLASSROOM.minZ));
    const i=2*(row*width+col);
    assert.ok(data[i]>100);
    assert.ok(Math.abs(data[i+1]/160-floorHeight(s.x,s.z,'tiered',0,s))<.004);
   }
  }
  setSeats(createSeatLayout(72,null,'classroom'));
  assert.ok(data.every((v,i)=>i%2===0||v===0));
  setSeats([]);
  assert.ok(data.every(v=>v===0));
 }finally{dispose();}
});
