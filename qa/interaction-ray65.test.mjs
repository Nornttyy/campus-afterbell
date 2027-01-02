import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createMapView} from '../dist/map-view464.js';
import * as T from '../dist/vendor/three.module.js';
import {createDrawerPickTarget,pickDrawerItem,drawerObjectVisible} from '../dist/drawer-picking.js';
import {radioAvailable,reachesRadio} from '../dist/campus-radio93.js';
import {LIFT,mapKind} from '../dist/classroom-layout.js';
import {campusScene} from './campus-geometry54-helpers.mjs';

// Execute the production closures against real Three.js geometry without
// constructing a WebGL renderer. The hit/occlusion logic is not copied here.
const source=readFileSync(new URL('../dist/classroom.js',import.meta.url),'utf8');
const pickSource=source.slice(source.indexOf('  function pickDrawerSlot(){'),source.indexOf('  const campusTargets=campus.getTargets();'));
const interactionSource=source.slice(source.indexOf('  function getInteraction(){'),source.indexOf('  function updateItemHover(){'));
assert.ok(pickSource.startsWith('  function pickDrawerSlot(){'));
assert.ok(interactionSource.startsWith('  function getInteraction(){'));

function fixture(){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(60,1,.01,100),room=new T.Group(),teachingEnd=new T.Group(),variantGroup=new T.Group(),drawerHost=new T.Group(),drawerItems=new T.Group();
 scene.add(camera,room,teachingEnd,variantGroup,drawerHost);drawerHost.add(drawerItems);
 const gameplay={status:'playing',stage:'class',role:'student',player:{id:0,x:0,z:0,seated:false,caught:false,seatId:0},students:[],drawer:{open:false,drawnSlot:null}};
 const itemRay=new T.Raycaster(),chairTargets=new Map(),furnitureRows=new Map(),drawerSlotProps=[];
 const seenFar=[];let blockerCalls=0;const intersect=itemRay.intersectObjects.bind(itemRay);
 itemRay.intersectObjects=(...args)=>{blockerCalls++;seenFar.push(itemRay.far);return intersect(...args);};
 const scope={mapView:createMapView(),installedScale:1,canvas:{getBoundingClientRect:()=>({left:20,top:40,width:500,height:500})},mapActivityView:{targets:()=>[]},gameplay,scene,camera,itemRay,neutralPointer:new T.Vector2(),drawerFocus:1,drawerSlotProps,room,furnitureRows,drawerItems,
  variants:{cabinetFor:()=>null,seatTarget:()=>null,specialRoots:[],group:variantGroup,screens:new Map(),stations:new Map(),drawers:new Map()},campusTargets:{lockers:[],doors:[],officeChairs:[],officeDesks:[]},
  startBellModel:null,campus:{},chairTargets,surveillanceView:{targets:()=>[]},drawerRecords:new Map(),deskBooks:new Map(),deskPens:new Map(),mapVariant:'classroom',
  radioAvailable,reachesRadio,LIFT,mapKind,teachingEnd,pickDrawerItem,isObjectVisible:drawerObjectVisible};
 const api=new Function('scope',`const {${Object.keys(scope).join(',')}}=scope;\n${pickSource}\n${interactionSource}\nreturn {getInteraction,liftKeyAt,pickDrawerSlot};`)(scope);
 const mesh=(distance,parent=scene,size=.2)=>{const m=new T.Mesh(new T.BoxGeometry(size,size,size),new T.MeshBasicMaterial());m.position.z=-distance;parent.add(m);const raycast=m.raycast.bind(m);m.raycast=(r,hits)=>{seenFar.push(r.far);return raycast(r,hits);};return m;};
 return{...api,gameplay,itemRay,scene,room,camera,campus:scope.campus,chairTargets,furnitureRows,drawerRecords:scope.drawerRecords,drawerSlotProps,drawerItems,seenFar,mesh,get blockerCalls(){return blockerCalls;},
  food(distance=1.4){const m=mesh(distance,drawerItems,.1);scene.updateMatrixWorld(true);drawerSlotProps.push({pickTargets:[createDrawerPickTarget(m,0)]});Object.assign(gameplay.player,{seated:true});gameplay.drawer.open=true;return m;},
  dispose(){scene.traverse(o=>{o.geometry?.dispose();o.material?.dispose();});}};
}

test('the real lift panel distinguishes every floor and the red key, and lights only the latest selection',()=>{
 const f=fixture(),{scene,campus,dispose}=campusScene();
 try{
  f.room.add(scene);f.campus.liftPanel=campus.liftPanel;
  Object.assign(f.gameplay,{stage:'gathering',elevator:{disabled:false,phase:'idle'}});
  Object.assign(f.gameplay.player,{x:LIFT.x,z:LIFT.z});f.camera.position.set(LIFT.x,1.55,LIFT.z);
  const panel=campus.liftPanel,confirm=panel.getObjectByName('lift-confirm');
  const button=map=>panel.children.find(n=>n.userData.floorMap===map);
  const aim=mesh=>{f.camera.lookAt(mesh.getWorldPosition(new T.Vector3()));return f.getInteraction();};
  for(const key of panel.children.filter(n=>n.userData.floorMap)){
   const {floorMap:map,floor}=key.userData;
   assert.deepEqual(aim(key),{kind:'lift',map,floor,current:map==='classroom'});
  }
  assert.deepEqual(aim(confirm),{kind:'lift-confirm'});
  // Leave the crosshair on red and tap a different key in CSS pixels.
  const keyAt=mesh=>{
   const pt=mesh.getWorldPosition(new T.Vector3()).project(f.camera);
   return f.liftKeyAt(20+250*(1+pt.x),40+250*(1-pt.y));
  };
  assert.equal(keyAt(button('computer')).map,'computer');
  assert.equal(keyAt(confirm).kind,'lift-confirm');
  assert.equal(f.getInteraction().kind,'lift-confirm');
  assert.equal(f.liftKeyAt(14,80),null);
  f.gameplay.player.z=LIFT.minZ-.1;assert.equal(aim(confirm),null);
  const lit=key=>key.material.emissive.getHex()!==0;
  const preview=(selectedMap,canTravel)=>campus.setDoors({map:'classroom',elevator:{selectedMap,canTravel}});
  preview('night',false);assert.ok(lit(button('night')));assert.ok(!lit(confirm));
  preview('night',true);assert.ok(lit(confirm));
  preview('bus',true);assert.ok(!lit(button('night')));assert.ok(lit(button('bus')));
  const here=button('classroom').material.emissive,there=button('bus').material.emissive;
  assert.ok(here.r>0&&here.g>here.r*.5&&here.b<here.g*.2,'current floor stays yellow');
  assert.ok(there.r>0&&there.g<there.r*.2&&there.b<there.r*.2,'only the chosen destination is red');
  preview(undefined,true);assert.ok(!lit(button('bus')));assert.ok(!lit(confirm));assert.ok(lit(button('classroom')));
 }finally{f.room.remove(scene);dispose();f.dispose();}
});

test('centre ray still selects a nearby chair and restores its shared far distance',()=>{
 const f=fixture();try{f.chairTargets.set(3,f.mesh(1.6));assert.deepEqual(f.getInteraction(),{kind:'chair',id:3});assert.equal(f.itemRay.far,Infinity);assert.ok(f.seenFar.length>0);assert.ok(f.seenFar.every(d=>d<=2.5));assert.equal(f.blockerCalls,1);}finally{f.dispose();}
});

test('distant or just-outside-reach furniture cannot be selected and skips room occlusion work',()=>{
 for(const distance of[2.27,2.7,20]){const f=fixture();try{f.chairTargets.set(3,f.mesh(distance));assert.equal(f.getInteraction(),null);assert.equal(f.blockerCalls,0);assert.equal(f.itemRay.far,Infinity);}finally{f.dispose();}}
});

test('a solid wall still blocks a nearby target while its own geometry is allowed',()=>{
 const f=fixture();try{const chair=f.mesh(1.6);f.chairTargets.set(3,chair);f.furnitureRows.set(3,chair);assert.deepEqual(f.getInteraction(),{kind:'chair',id:3});const wall=f.mesh(.8,f.room);assert.equal(f.getInteraction(),null,'the nearer wall must win over the chair');wall.visible=false;assert.deepEqual(f.getInteraction(),{kind:'chair',id:3});assert.equal(f.itemRay.far,Infinity);}finally{f.dispose();}
});

test('preexisting shorter ray range is respected and restored',()=>{
 const f=fixture();try{f.chairTargets.set(3,f.mesh(1.6));f.itemRay.far=1;assert.equal(f.getInteraction(),null);assert.equal(f.itemRay.far,1);assert.equal(f.blockerCalls,0);}finally{f.dispose();}
});

test('empty physical targets preserve teacher and rescue fallback actions without raycasting the room',()=>{
 const rows=[['teacher',{releaseStudent:4},{kind:'release',id:4}],['teacher',{writeBoardAvailable:true},{kind:'blackboard'}],['teacher',{bindPost:2},{kind:'post',id:2}],['teacher',{teacherAim:{id:7}},{kind:'student',id:7}],['student',{rescueAim:5},{kind:'rescue',id:5}]];
 for(const[role,state,wanted]of rows){const f=fixture();try{Object.assign(f.gameplay,{role},state);assert.deepEqual(f.getInteraction(),wanted);assert.equal(f.blockerCalls,0);assert.equal(f.itemRay.far,Infinity);}finally{f.dispose();}}
 const f=fixture();try{Object.assign(f.gameplay,{stage:'gathering',role:'teacher',writeBoardAvailable:true});assert.equal(f.getInteraction(),null);assert.equal(f.blockerCalls,0);}finally{f.dispose();}
});

test('only the exposed drawer is picked, and the solid desktop occludes it',()=>{
 const f=fixture();
 try{
  Object.assign(f.gameplay.player,{seated:true,seatId:0});
  const drawer=f.mesh(1.1);f.drawerRecords.set(0,{group:drawer});
  const desk=f.mesh(.6,f.room);
  assert.equal(f.getInteraction(),null);
  desk.position.x=.55;assert.deepEqual(f.getInteraction(),{kind:'desk'});
  drawer.position.x=.55;desk.position.x=0;assert.equal(f.getInteraction(),null);
 }finally{f.dispose();}
});

test('drawer selection works directly and nested inside getInteraction without leaking the range limit',()=>{
 const f=fixture();try{f.food();assert.equal(f.pickDrawerSlot(),0);assert.equal(f.itemRay.far,Infinity);assert.deepEqual(f.getInteraction(),{kind:'item',slot:0});assert.equal(f.itemRay.far,Infinity);assert.ok(f.seenFar.every(d=>d<=2.5));}finally{f.dispose();}
});

test('drawer food remains blocked by solid furniture and cannot be taken beyond its own 2.2m reach',()=>{
 const f=fixture();try{f.food();const barrier=f.mesh(.8,f.room);assert.equal(f.pickDrawerSlot(),null);barrier.visible=false;assert.equal(f.pickDrawerSlot(),0);assert.equal(f.itemRay.far,Infinity);}finally{f.dispose();}
 const far=fixture();try{far.food(2.4);assert.equal(far.pickDrawerSlot(),null);assert.equal(far.itemRay.far,Infinity);}finally{far.dispose();}
});

test('ray range restores after a mesh raycast failure, including nested drawer picking',()=>{
 for(const drawer of[false,true]){const f=fixture();try{const m=drawer?f.food():f.mesh(1.6);if(!drawer)f.chairTargets.set(3,m);m.raycast=()=>{throw new Error('test mesh failure');};f.itemRay.far=7;assert.throws(()=>f.getInteraction(),/test mesh failure/);assert.equal(f.itemRay.far,7);}finally{f.dispose();}}
});
