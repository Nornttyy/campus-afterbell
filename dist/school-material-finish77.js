import * as T from './vendor/three.module.js';

// Broad shapes reflected by fixtures. The two long rows of coach windows and
// the open sky over the track read differently even on the same painted steel.
const rooms={
 school:{sky:'#747d80',ceiling:'#e6f0ec',window:'#bcdbe4',opposite:'#6e7770',end:'#ede2ba',floor:'#574b39',windowWidth:3,windowHeight:4},
 tiled:{sky:'#8b989a',ceiling:'#e0e6e3',window:'#d5e3ea',opposite:'#838f97',end:'#a9b3b1',floor:'#839399',windowWidth:5,windowHeight:2},
 coach:{sky:'#697676',ceiling:'#dbd7c7',window:'#c4e2ef',opposite:'#b7d6e4',end:'#a49379',floor:'#64707a',windowWidth:7,windowHeight:1.6},
 dining:{sky:'#928577',ceiling:'#e4e0d4',window:'#d4e6e6',opposite:'#b89c7c',end:'#a77a58',floor:'#837468',windowWidth:5,windowHeight:3},
 field:{sky:'#badbeb',ceiling:'#e3f1f8',floor:'#84935c'}
};
const roomFor={toilet:'tiled',bus:'coach',cafeteria:'dining',hotpot:'dining',playground:'field'};

export function createSchoolMaterialFinish(renderer,roots,sharedCabin){
 const probes=new Map(),activeMaterials=new Map(),cabinMaterials=new Set();
 sharedCabin?.traverse(o=>{if(o.isMesh)for(const m of [o.material].flat())cabinMaterials.add(m);});
 let activeMap=null;
 function probeFor(key){
  if(probes.has(key))return probes.get(key);
  const room=rooms[key],studio=new T.Scene();studio.background=new T.Color(room.sky);
  function panel(color,w,h,x,y,z,rx=0,ry=0){
   const plane=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color,side:T.DoubleSide}));
   plane.position.set(x,y,z);plane.rotation.set(rx,ry,0);studio.add(plane);
  }
  panel(room.ceiling,7,4,0,5,0,Math.PI/2);
  if(room.window){
   panel(room.window,room.windowWidth,room.windowHeight,-4,2,0,0,Math.PI/2);
   panel(room.opposite,key==='coach'?7:6,key==='coach'?1.6:4,4,2,0,0,-Math.PI/2);
   panel(room.end,5,2,0,2,-4);
  }
  panel(room.floor,8,8,0,-2,0,-Math.PI/2);
  const generator=new T.PMREMGenerator(renderer);
  const target=generator.fromScene(studio,.035,.1,30,{size:key==='school'?256:64});
  generator.dispose();for(const o of studio.children){o.geometry.dispose();o.material.dispose();}
  probes.set(key,target);return target;
 }
 function restore(){
  for(const [m,previous] of activeMaterials){
   m.envMap=previous.env;m.envMapIntensity=previous.intensity;m.needsUpdate=true;
  }
  activeMaterials.clear();
 }
 function update(map){
  if(activeMap===map)return;
  restore();activeMap=map;
  for(const root of roots){
   if(!root.visible)continue;
   root.traverseVisible(o=>{
    for(const m of Array.isArray(o.material)?o.material:[o.material]){
     if(!m?.isMeshStandardMaterial||cabinMaterials.has(m)||activeMaterials.has(m))continue;
     activeMaterials.set(m,{env:m.envMap,intensity:m.envMapIntensity});
     m.envMap=probeFor(roomFor[map]||'school').texture;
     m.envMapIntensity=m.userData.campusReflection??(root.name.includes('dorm')?.055:m.metalness>.4?.69:.14);
     m.needsUpdate=true;
    }
   });
  }
 }
 return {update,invalidate(){activeMap=null;},dispose(){restore();for(const target of probes.values())target.dispose();}};
}
