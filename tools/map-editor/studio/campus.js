import * as T from '../game/vendor/three.module.js';
import {CAMPUS_SITES,BUILDING_FLOORS} from '../game/campus-world267.js';
import {createSoloRound} from '../game/solo-round.js';
import {MAPS} from './document.js';

// Freeze the real floor variants into one editable coordinate system. Reuse
// geometries and textures, but keep material values as they were on that floor.
export async function assembleCampus(source,seed,loads,progress){
  const scene=new T.Scene(),world=source.campusWorld,rooms=new Map(),plinths=new Map(),materials=new Set(),bounds=new T.Box3();
  const neutral=new T.HemisphereLight(0xfff7e7,0xb3b7a8,1.9);
  const sun=new T.DirectionalLight(0xfff1da,2.6);sun.position.set(-40,65,20);
  scene.add(neutral,sun);scene.background=new T.Color('#a9dfe9');
  function snapshot(node,cache,force=false){
    if(!force&&!node.visible||node.isCamera||node.isBone||node.isSprite||node.isLine||node.isPoints||
      node.isDirectionalLight||node.isHemisphereLight||node.isAmbientLight||node.renderOrder< -5)return null;
    if(node.isMesh&&node.material?.visible===false)return null;
    function material(m){
      if(!cache.has(m)){
        const copy=m.clone();copy.onBeforeCompile=m.onBeforeCompile;copy.customProgramCacheKey=m.customProgramCacheKey.bind(m);
        cache.set(m,copy);materials.add(copy);
      }
      return cache.get(m);
    }
    let item;
    if(node.isMesh){
      const m=Array.isArray(node.material)?node.material.map(material):material(node.material);
      if(node.isInstancedMesh){
        item=new T.InstancedMesh(node.geometry,m,node.count);item.instanceMatrix=node.instanceMatrix.clone();
        if(node.instanceColor)item.instanceColor=node.instanceColor.clone();
      }else item=new T.Mesh(node.geometry,m);
      item.castShadow=node.castShadow;item.receiveShadow=node.receiveShadow;
    }else if(node.isLight)item=node.clone(false);
    else item=new T.Group();
    item.position.copy(node.position);item.quaternion.copy(node.quaternion);item.scale.copy(node.scale);item.name=node.name;item.renderOrder=node.renderOrder;
    if(node.userData.campusOverviewOnly)item.userData.campusOverviewOnly=true;
    for(const child of node.children){const part=snapshot(child,cache);if(part)item.add(part);}
    return item.isMesh||item.isLight||item.children.length?item:null;
  }
  try{
    const yard=new T.Group(),yardMaterials=new Map();yard.name='楼外地面与外墙';scene.add(yard);
    const owners=new Map([...world.plinths].map(([id,base])=>[base,id]));
    for(const child of world.foundation.children){
      const copy=snapshot(child,yardMaterials,true);if(!copy)continue;
      yard.add(copy);if(owners.has(child))plinths.set(owners.get(child),copy);
    }
    bounds.setFromObject(yard);
    for(const id of BUILDING_FLOORS){
      progress('正在装入'+MAPS[id]+'…');await new Promise(done=>requestAnimationFrame(done));
      const round=createSoloRound({role:'student',map:id,seed});round.reset(seed);round.start();
      source.prepare(round.snapshot(),{groupDesks:false});await loads.ready();
      const site=world.levels.get(id),skin=world.envelopes.get(id),cache=new Map(),floor=new T.Group(),detail=new T.Group();
      floor.name=MAPS[id];floor.position.fromArray(CAMPUS_SITES[id]);scene.add(floor);
      const envelope=skin?snapshot(skin,cache,true):null;if(envelope){envelope.name='远景外墙';floor.add(envelope);floor.updateWorldMatrix(true,false);bounds.expandByObject(envelope);}
      detail.name='场景与设施';floor.add(detail);rooms.set(id,{floor,detail,envelope,plinth:plinths.get(id)});
      const attach=(node,parent)=>{const copy=snapshot(node,cache);if(copy)parent.add(copy);};
      for(const node of site.children){
        if(node===skin)continue;
        if(node.name.startsWith('campus-structure-')){attach(node,floor);continue;}
        attach(node,detail);
      }
      for(const node of source.scene.children)if(node!==world.root)attach(node,detail);
    }
  }catch(error){for(const m of materials)m.dispose();throw error;}
  return {scene,rooms,materials,bounds};
}
