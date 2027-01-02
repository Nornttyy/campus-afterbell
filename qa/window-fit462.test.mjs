import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.js';
import {CLASSROOM,DOORS,createSeatLayout,floorTiles,teachingRoomHeight} from '../dist/classroom-layout.js';
import {OPEN_CAMPUS_MAPS} from '../dist/campus-destinations.js';
import {campusScene} from './campus-geometry54-helpers.mjs';
import {hotpotHelpers} from './hotpot70-helpers.mjs';
import {createDormRoom} from '../dist/dorm-room70.js';
import {createBusRoom} from '../dist/bus-room86.js';
import {applyDayMapLighting} from '../dist/room-lighting58.js';
import {readFile} from 'node:fs/promises';
import {applyClassShape} from '../dist/model-delivery93.js';
import {loadGeometry} from './gltf-geometry.mjs';
import {createToiletRoom} from '../dist/toilet-room70.js';
import {BUS,BUS_RESTROOM} from '../dist/bus-layout86.js';

const eps=2e-5;
const near=(x,y)=>Math.abs(x-y)<eps;
const extent=o=>new T.Box3().setFromObject(o,true);
const center=b=>b.getCenter(new T.Vector3());
const gap=(a,b,axis)=>Math.min(a.max[axis],b.max[axis])-Math.max(a.min[axis],b.min[axis]);
const named=(list,pattern)=>list.filter(o=>pattern.test(o.name));
const boxes=(list,pattern)=>named(list,pattern).map(extent);
function visible(scene){
 scene.updateMatrixWorld(true);
 const out=[];
 scene.traverseVisible(o=>{if(o.isMesh)out.push(o);});
 return out;
}
function show(f,map){
 f.campus.setMap(map);
 return visible(f.scene);
}
// Only test rectangular sections in their installed position. A rebate,
// bevel or hollow profile can legitimately enclose another trim's bounds.
function separate(list,label){
 const items=list.map(o=>({name:o.name,box:extent(o)})).sort((a,b)=>a.box.min.x-b.box.min.x);
 for(let i=0;i<items.length;i++){
  const a=items[i];
  for(let j=i+1;j<items.length&&items[j].box.min.x<a.box.max.x-eps;j++){
   const b=items[j];
   if(['x','y','z'].every(k=>gap(a.box,b.box,k)>eps))
    assert.fail(label+' '+a.name+' meets '+b.name+' at '+center(a.box.intersect(b.box)).toArray());
  }
 }
}
function framed(pane,edges,axis,along,label){
 for(const [tip,end] of [['min','max'],['max','min']]){
  const mid=center(pane)[along];
  assert.ok(edges.some(b=>near(pane[tip][axis],b[end][axis])&&b.min[along]<mid&&mid<b.max[along]),
   label+' missing '+tip+axis+' at '+center(pane).toArray());
 }
}
const schoolMaps=OPEN_CAMPUS_MAPS.filter(m=>!['dorm','bus'].includes(m));

test('actual classroom and corridor panes meet their own sash on all four edges after switching floors',t=>{
 const f=campusScene();t.after(f.dispose);
 for(const map of [...schoolMaps,'classroom']){
  const list=show(f,map);
  const parts=named(list,/^(window-(outer-rail|outer-jamb|transom|mullion|sash-(stile|bead|crosspiece)|plaster-(apron|header)|jamb-cover|head-cover|sill-edge|sill-fold|drip)|school-(window-sill|sill-seat)|clear-exterior-pane|pale-blue-interior-pane)$/);
  separate(parts,map);
  const panes=boxes(parts,/^(clear-exterior-pane|pale-blue-interior-pane)$/);
  const stiles=boxes(parts,/^window-sash-stile$/),rails=boxes(parts,/^window-sash-crosspiece$/);
  assert.ok(panes.length,map);
  for(const p of panes){
   if(map==='toilet'&&p.max.x<0)continue;
   const sameTrack=b=>gap(p,b,'x')>0;
   framed(p,stiles.filter(b=>sameTrack(b)&&near(center(b).x,center(p).x)),'z','y',map);
   framed(p,rails.filter(sameTrack),'y','z',map);
  }
 }
});

test('each stair plan clears the exterior sills, drip lips and glazing',t=>{
 const f=campusScene();t.after(f.dispose);
 const list=show(f,'tiered'),plans=new Set();
 const parts=boxes(list,/^(window-drip|school-window-sill|window-sill-fold|clear-exterior-pane)$/).filter(p=>p.max.x<0);
 assert.ok(parts.some(b=>b.min.z>0&&b.min.y>1.26));
 for(const seed of [73,74,75]){
  const seats=createSeatLayout(seed,null,'tiered');plans.add(seats[0].tierPlan);
  for(const tile of floorTiles('tiered',seats)){
   for(const p of parts)if(gap(p,{min:{x:tile.minX},max:{x:tile.maxX}},'x')>eps&&p.min.z<tile.maxZ&&p.max.z>tile.minZ)
    assert.ok(p.min.y>tile.height,'tread at '+tile.height+' cuts sill at '+p.min.y);
  }
 }
 assert.equal(plans.size,3);
});

test('high bathroom glazing is behind the bars, and the short sports landing window fills both tracks',t=>{
 const f=campusScene();t.after(f.dispose);
 const high=show(f,'toilet');
 const panes=boxes(high,/^clear-exterior-pane$/).filter(b=>b.max.x<0);
 assert.equal(panes.length,6);
 separate(named(high,/^(high-window-|clear-exterior-pane)/),'washroom');
 const posts=boxes(high,/^high-window-post$/),bars=boxes(high,/^high-window-transom$/);
 for(const pane of panes){
  for(const member of [...posts,...bars].filter(b=>gap(pane,b,'z')>eps))
   assert.ok(near(member.min.x,pane.max.x));
  framed(pane,boxes(high,/^high-window-jamb$/),'z','y','washroom');
  framed(pane,boxes(high,/^high-window-rail$/),'y','z','washroom');
 }
 const field=show(f,'playground'),glass=boxes(field,/^landing-glass$/);
 assert.equal(glass.length,6);
 separate(named(field,/^landing-(glass|window-(reveal|jamb|mullion)|sash|sill-seat|sill|sill-edge)$/),'field');
 for(const pane of glass){
  framed(pane,boxes(field,/^landing-window-(jamb|mullion)$/),'z','y','field');
  framed(pane,boxes(field,/^landing-sash$/),'y','z','field');
 }
});

test('office glazing and all eight dorm curtains clear the sill while attached to their rail',t=>{
 const f=campusScene();t.after(f.dispose);
 const office=show(f,'classroom');
 assert.equal(named(office,/^office-window-pane$/).length,5);
 separate(named(office,/^office-window-(pane|stile|bar|bed|head|track|guide)$/),'staff room');
 const helpers=hotpotHelpers(new T.Group()),room=createDormRoom(helpers);room.group.visible=true;
 t.after(()=>{room.dispose();helpers.dispose()});
 const dorm=visible(room.group);
 for(const [parts,fabric,sill,runner,count] of [
  [office,/^office-pleated-green-curtain$/,/^office-sill$/,/^office-curtain-track$/,2],
  [dorm,/^dorm-curtain-\d+-[lr]$/,/^dorm-sill-\d+$/,/^dorm-curtain-track$/,8]
 ]){
  const cloth=boxes(parts,fabric);assert.equal(cloth.length,count);
  const ledges=boxes(parts,sill),tracks=boxes(parts,runner);
  for(const c of cloth){
   const same=b=>gap(b,c,'x')>0&&gap(b,c,'z')>0;
   assert.ok(ledges.some(b=>same(b)&&c.min.y-b.max.y>.008&&c.min.y-b.max.y<.032));
   assert.ok(tracks.some(b=>same(b)&&c.max.y>b.min.y-.01&&c.max.y<=b.max.y+eps));
  }
 }
});

test('door transoms use the opening above the header, on both high and low floors',t=>{
 const f=campusScene();t.after(f.dispose);
 for(const map of schoolMaps){
  const list=show(f,map);
  const parts=named(list,/^(school-entry-(head|jamb|stop)|school-light-(head|header|jamb)|upper-door-light|school-door-transom)$/);
  separate(parts,map);
  const panes=boxes(parts,/^(upper-door-light|school-door-transom)$/);
  assert.equal(panes.length,DOORS.length,map);
  if(map!=='playground'){
   const top=teachingRoomHeight(map);
   for(const o of parts)if(o.name!=='school-light-header')assert.ok(extent(o).max.y<top,map+' door light crosses its ceiling');
   const ledges=named(list,/^(school-window-sill|window-plaster-apron|washroom-skirt|washroom-dado-(rail|edge)|lower-wall-(skirting|edge)|partition-base-trim)$/);
   separate(ledges,map+' wall returns');
  }
  for(const p of panes){
   framed(p,boxes(parts,/^school-light-jamb$/),'z','y',map);
   framed(p,boxes(parts,/^(school-light-head|school-entry-head)$/),'y','z',map);
  }
 }
});

test('all moving lift sections clear the steel reveals and park inside two actual wall pockets on both landings',t=>{
 const f=campusScene(),{scene,campus}=f;
 const helpers=hotpotHelpers(scene);
 const bus=createBusRoom({...helpers,scene,stationDoorModel:new T.Group(),bakeStatic:()=>{}});
 t.after(()=>{bus.dispose();helpers.dispose();f.dispose()});
 for(const map of ['classroom','bus','classroom']){
  bus.setActive(map==='bus');
  campus.setMap(map,map==='bus'?bus.liftDock:undefined);
  const supports=map==='bus'?'station-lift-pier':'lift-entry-(left|right)-pier';
  scene.updateMatrixWorld(true);
  const parts=named(visible(map==='bus'?bus.group:campus.enclosure),new RegExp('^('+supports+'|lift-pocket-(liner|cap|end))$'));
  assert.equal(parts.length,8,map);
  const phases=new Set();
  for(const closed of [true,false]){
   for(let i=0;i<48;i++){
    campus.update({elevator:{doorClosed:closed}},.01);
    const moving=visible(campus.lift);
    const doors=named(moving,/^lift-(outer-panel|leading-panel|meeting-edge|entry-header-return|cabin-sill)$/);
    const seals=named(moving,/^lift-entry-brush$/);
    const fixed=named(moving,/^lift-entry-steel-reveal$/);
    assert.equal(doors.length,8);
    assert.equal(fixed.length,4);
    separate([...parts,...doors,...fixed,...seals],map+' lift '+i);
    const amount=campus.liftDoors[0].userData.openAmount;
    if(amount===1)assert.equal(seals.length,2);
    if(amount<.89)assert.equal(seals.length,0);
    phases.add(amount===0?'closed':amount===1?'open':'moving');
   }
  }
  assert.equal(phases.size,3);
 }
});

test('fifteen coach panes terminate at rubber seals, cab returns follow the rake, stairs end within both deck cuts',t=>{
 const scene=new T.Group(),helpers=hotpotHelpers(scene);
 const bus=createBusRoom({...helpers,scene,stationDoorModel:new T.Group(),bakeStatic:()=>{}});
 t.after(()=>{bus.dispose();helpers.dispose()});
 bus.setActive(true);
 const parts=visible(scene),glass=boxes(parts,/^coach-side-glass$/);
 assert.equal(glass.length,15);
 separate(named(parts,/^coach-(window-(post|rail)|vertical-seal|horizontal-seal|rail-bead|rear-(return|seal|post))$/),'coach windows');
 for(const p of glass){
  const same=b=>b.min.z<p.min.z&&b.max.z>p.max.z;
  framed(p,boxes(parts,/^coach-vertical-seal$/).filter(same),'x','y','side glass');
  framed(p,boxes(parts,/^coach-horizontal-seal$/).filter(same),'y','x','side glass');
 }
 const cabs=named(parts,/^coach-cab-glass$/);
 assert.equal(cabs.length,2);
 for(const pane of cabs){
  const p=extent(pane),other=named(parts,/^coach-cab-return$/).find(o=>gap(p,extent(o),'z')>=-eps);
  const a=pane.geometry.attributes.position,b=other.geometry.attributes.position;
  const vertices=Array.from({length:b.count},(_,j)=>other.localToWorld(new T.Vector3().fromBufferAttribute(b,j)));
  for(const i of [1,2]){
   const v=pane.localToWorld(new T.Vector3().fromBufferAttribute(a,i));
   assert.ok(vertices.some(t=>near(v.x,t.x)&&near(v.y,t.y)));
  }
 }
 const steps=boxes(parts,/^coach-step-tread$/),sides=boxes(parts,/^coach-stair-stringer$/);
 const risers=named(parts,/^coach-step-riser$/),backing=named(parts,/^coach-stair-soffit$/);
 assert.equal(risers.length,steps.length);
 assert.equal(backing.length,BUS.flights.length);
 const stop=sweepStops([...risers,...named(parts,/^coach-step-tread$/)]);
 for(const b of backing)checkSwing(b,stop,'coach stair');
 assert.equal(sides.length,4);
 for(const flight of BUS.flights){
  const run=steps.filter(b=>b.min.x>=flight.minX-eps&&b.max.x<=flight.maxX+eps);
  assert.equal(run.length,flight.treads);
  for(const side of sides.filter(b=>b.min.x>=flight.minX-eps&&b.max.x<=flight.maxX+eps)){
   assert.ok(side.min.z>=flight.minZ-eps&&side.max.z<=flight.maxZ+eps);
   for(const step of run)if(gap(side,step,'x')>eps)assert.ok(near(gap(step,side,'z'),0));
  }
 }
});

test('daylight on boards and terrazzo shares the correct fitted aperture, including the raised rear sill',t=>{
 const f=campusScene();t.after(f.dispose);
 const {campus,scene}=f;
 const material=scene.getObjectByName('classroom-maple-landing').material;
 const shader={uniforms:{},vertexShader:T.ShaderLib.standard.vertexShader,fragmentShader:T.ShaderLib.standard.fragmentShader};
 material.onBeforeCompile(shader);
 const at=(z,y)=>{
  const {data,width,height}=campus.daylight.windowMask.image;
  return data[4*(Math.floor((z-CLASSROOM.minZ)*width/(CLASSROOM.maxZ-CLASSROOM.minZ))+width*Math.floor(y*height/4.51))+1];
 };
 for(const map of ['tiered','night','classroom','tiered']){
  const list=show(f,map);
  campus.setDaylight(map!=='night');campus.daylight.setOrdinary(map!=='night',map==='classroom');
  assert.equal(shader.uniforms.mapleDay.value,map!=='night');
  assert.equal(shader.uniforms.campusWindow94.value,campus.daylight.windowMask);
  if(map!=='tiered')continue;
  const panes=boxes(list,/^clear-exterior-pane$/).filter(p=>p.max.x<0&&p.min.z>0&&p.min.y<2);
  assert.ok(panes.length>=2);
  for(const p of panes){
   const z=center(p).z;
   assert.equal(at(z,p.min.y-.061),0);
   assert.equal(at(z,p.min.y+.061),255);
   assert.equal(at(p.min.z-.041,center(p).y),0);
  }
 }
});
// A rotated slab's bounding box intersects its jamb long before its corner
// does. Test installed triangles against the inside of each rectangular return.
function checkSwing(root,returns,label){
 const triangle=new T.Triangle();
 root.traverse(part=>{
  if(!part.isMesh)return;
  const aabb=extent(part);
  const {index,attributes:{position}}=part.geometry;
  for(const [name,box] of returns){
   if(!aabb.intersectsBox(box))continue;
   for(let i=0;i<(index||position).count;i+=3){
    triangle.setFromAttributeAndIndices(position,index?index.getX(i):i,index?index.getX(i+1):i+1,index?index.getX(i+2):i+2);
    for(const p of [triangle.a,triangle.b,triangle.c])p.applyMatrix4(part.matrixWorld);
    assert.ok(!box.intersectsTriangle(triangle),label+' '+(part.name||part.material.name)+' through '+name);
   }
  }
 });
}
const sweepStops=parts=>parts.map(o=>[o.name,extent(o).expandByScalar(-eps)]);

test('classroom, dorm and staff door edges clear both reveals over their whole swing',t=>{
 const f=campusScene(),helpers=hotpotHelpers(new T.Group()),dorm=createDormRoom(helpers);
 t.after(()=>{f.dispose();dorm.dispose();helpers.dispose()});
 const campus=show(f,'classroom');
 const frames=named(campus,/^(hinge-jamb(-return)?|office-(entry-.*-pier|header(-stile|-jamb)?)|staffroom-transom|school-entry-(jamb|head|stop)|school-partition)$/);
 separate(frames,'fronts');
 const stops=sweepStops(frames);
 dorm.group.visible=true;
 const bedrooms=named(visible(dorm.group),/^(hinge-jamb(-return)?|dorm-strike-(stop|jamb)|dorm-header(-jamb)?|dorm-room-[1-4]-entry-(left|right)(-inside)?)$/);
 separate(bedrooms,'bedrooms');
 const reveals=sweepStops(bedrooms);
 assert.equal(dorm.doors.size,4);
 assert.equal(named(bedrooms,/^hinge-jamb$/).length,4);
 const hinged=DOORS.map(d=>f.scene.getObjectByName('classroom-'+d.id+'-door'));
 const angles=[0,.5,1,1.35,2,2.15,...Array.from({length:30},(_,i)=>3+i*3),90];
 for(const degrees of angles){
  const amount=degrees/90;
  const doorMotion=Object.fromEntries(['office',...DOORS.map(d=>d.id)].map(id=>[id,{amount,target:amount}]));
  f.campus.setDoors({doorMotion});
  f.scene.updateMatrixWorld(true);
  for(const root of [...hinged,...f.campus.officeDoors]){
   assert.ok(near(Math.abs(root.rotation.y),amount*Math.PI/2));
   checkSwing(root,stops,root.name+' '+degrees);
  }
  const [a,b]=f.campus.officeDoors.map(o=>extent(o.getObjectByName('staffroom-door-lower-panel'))).sort((a,b)=>a.min.x-b.min.x);
  assert.ok(a.max.x<=b.min.x+eps,'meeting edges at '+degrees);
  if(!degrees)assert.ok(near(a.max.x,b.min.x));
  dorm.update({doorSwing:Object.fromEntries([...dorm.doors.keys()].map(id=>[id,amount]))});
  dorm.group.updateMatrixWorld(true);
  for(const {group} of dorm.doors.values())checkSwing(group,reveals,group.name+' '+degrees);
 }
});


test('distance haze begins beyond a teaching room, the full coach and the sprint straight',()=>{
 const lights={ambient:new T.HemisphereLight(),sun:new T.DirectionalLight(),fill:new T.DirectionalLight(),teachingFill:new T.DirectionalLight(),ceilingMaterial:{color:new T.Color()}};
 const diagonal=b=>Math.hypot(b.maxX-b.minX,b.maxZ-b.minZ);
 for(const map of OPEN_CAMPUS_MAPS.filter(m=>!['night','dorm'].includes(m))){
  const {mistStart=28,mistEnd=55}=applyDayMapLighting(map,lights);
  const clear=map==='playground'?90:map==='bus'?diagonal(BUS.body):diagonal(CLASSROOM);
  assert.ok(mistStart>=clear&&mistEnd>mistStart,map);
 }
});

test('station glass stops at each gasket, the landing trims clear the lift and rear door',t=>{
 const f=campusScene(),scene=new T.Group(),helpers=hotpotHelpers(scene);
 const bus=createBusRoom({...helpers,scene,stationDoorModel:f.campus.doors.get('front'),bakeStatic:()=>{}});
 t.after(()=>{bus.dispose();helpers.dispose();f.dispose()});
 bus.setActive(true);
 const station=scene.getObjectByName('excursion-origin-station');
 const parts=visible(station);
 const solids=named(parts,/^(station-(cornice|lift-pier|side-wall|end-wall|window-.+|door-(jamb|head|stop))|lift-pocket-(cap|end|liner))$/);
 const glazing=named(parts,/^station-glazing$/);
 assert.equal(glazing.length,2);
 assert.equal(named(solids,/^station-window-post$/).length,10);
 separate(solids,'station');
 const edges=boxes(parts,/^station-window-rubber$/);
 assert.equal(edges.length,64);
 for(const glass of glazing){
  checkSwing(glass,sweepStops(solids),'station');
  const pos=glass.geometry.attributes.position;
  const vertices=24; // four corners per box face in the merged pane mesh
  assert.equal(pos.count,8*vertices);
  for(let i=0;i<pos.count;i+=vertices){
   const pane=new T.Box3();
   for(let k=0;k<vertices;k++)pane.expandByPoint(glass.localToWorld(new T.Vector3().fromBufferAttribute(pos,i+k)));
   const side=edges.filter(p=>gap(p,pane,'x')>0);
   framed(pane,side,'y','z','station');
   framed(pane,side,'z','y','station');
  }
 }
 const door=station.getObjectByName('station-corridor-door');
 const stops=sweepStops([...solids,...named(parts,/^station-(meadow|cap|base)$/)]);
 for(const angle of [0,.5,1,1.35,2,2.15,...Array.from({length:30},(_,i)=>3+i*3)]){
  bus.update({sceneElapsed:0,students:[],doorMotion:{rear:{amount:angle/90}}},.016);
  station.updateMatrixWorld(true);
  assert.ok(near(door.rotation.y,-angle*Math.PI/180));
  checkSwing(door,stops,'station '+angle);
 }
});


test('bathroom and coach cabinet shelves fit inside their cases',t=>{
 for(const plan of [undefined,BUS_RESTROOM]){
  const scene=new T.Scene(),tools=hotpotHelpers(scene);
  const room=createToiletRoom({...tools,...(plan?{plan,standaloneFloor:false}:{})});
  t.after(()=>{room.dispose();tools.dispose();});
  const parts=named(visible(scene),/^toilet-cabinet-(back|side|shelf)$/);
  assert.ok(parts.some(o=>o.name==='toilet-cabinet-shelf'));
  separate(parts,plan?'coach':'bathroom');
 }
});

// A triangle mirrored on the wood atlas makes the desk front shimmer as
// the view moves. The simplified mesh has to preserve its UV islands.
test('the delivered office desk keeps the source UV outline without folds or collapsed triangles',async()=>{
 const data=await readFile(new URL('../dist/assets/models/class-shapes103.bin',import.meta.url));
 const offset=data.readUInt32LE(0),parts=JSON.parse(data.toString('utf8',4,offset));
 const model=await loadGeometry('office-desk-v67.glb');
 const g=model.scene.getObjectByName('office-desk-body').geometry;
 const {position,uv}=g.attributes;
 const boundary=index=>{
  const edges=new Set();
  const tri=new T.Triangle(),a=new T.Vector2(),b=new T.Vector2(),c=new T.Vector2();
  for(let k=0;k<index.count;k+=3){
   const x=index.getX(k),y=index.getX(k+1),z=index.getX(k+2);
   tri.setFromAttributeAndIndices(position,x,y,z);
   assert.ok(tri.getArea()>0,'collapsed face '+k/3);
   a.fromBufferAttribute(uv,x);b.fromBufferAttribute(uv,y);c.fromBufferAttribute(uv,z);
   assert.ok(b.sub(a).cross(c.sub(a))<0,'folded wood UV at face '+k/3);
   for(const [s,t] of [[x,y],[y,z],[z,x]]){
    const key=s*position.count+t,back=t*position.count+s;
    if(!edges.delete(back))edges.add(key);
   }
  }
  return edges;
 };
 const authored=boundary(g.index),size=g.index.count;
 applyClassShape(model,parts['office-desk-v67'],new Uint16Array(data.buffer,data.byteOffset+offset,(data.length-offset)/2));
 assert.ok(g.index.count<size);
 assert.deepEqual(boundary(g.index),authored);
});
