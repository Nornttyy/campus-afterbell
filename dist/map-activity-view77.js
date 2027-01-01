import {placeShaftHand,SHAFT_RADIUS} from './held-tools439.js?v=campus-439&rev=443';
import * as T from './vendor/three.module.js';
import {PLAYGROUND_LAYOUT} from './playground-layout70.js?v=campus-299&rev=429';
import {TOILET_STALLS} from './toilet-layout70.js?v=campus-299&rev=390';
import {toiletBowl} from './map-activities77.js?v=campus-334&rev=443';
import {broomPalm,shaftContact,activityHandTargets,plungerPose,plungerOrigin} from './map-activity-pose77.js?v=campus-334&rev=443';
import {handFrame} from './hand-motion.js?v=campus-337&rev=443';
import {createDeskItem,setWasteModel} from './game-actors.js?v=campus-334&rev=443';
import {BUS_RESTROOM} from './bus-layout86.js?v=campus-299&rev=424';
import {POOL_SEATS} from './pool-layout.js?v=campus-117&rev=180';
import {setDish} from './hotpot-food94.js?v=campus-94&rev=206';
const handRigs=new WeakMap();
function frameQuaternion(along,dorsal){const y=along.clone().normalize(),z=dorsal.clone().addScaledVector(y,-dorsal.dot(y)).normalize(),x=new T.Vector3().crossVectors(y,z);return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,z));}
// Both passes use this frame's actor pose. The view hands are posed
// before the world meshes are updated, so last frame's matrix would lag.
function toolOrigin(a,actor){
 const p=plungerOrigin(a);
 if(a.kind==='carry-plunger'&&actor.crouched)p.y=Math.max(p.y,(actor.supportHeight||0)+.015);
 return p;
}
export function createMapActivityView(scene){
 const root=new T.Group();root.name='map-activities77';scene.add(root);const geometries=new Set(),materials=new Set(),plungers=new Map(),bars=new Map(),wrappers=new Map(),carried=new Map();
 const geo=g=>(geometries.add(g),g),mat=(color,extra={})=>{const m=new T.MeshStandardMaterial({color,...extra});materials.add(m);return m;};
 const wood=mat('#b37a3b',{roughness:.54}),rubber=mat('#b13227',{roughness:.78});
 const pickMaterial=new T.MeshBasicMaterial({visible:false});materials.add(pickMaterial);
 const flushModels=new Map();
 const pickHandle=geo(new T.BoxGeometry(.18,.78,.18));
 const handle=geo(new T.CylinderGeometry(.018,.022,.70,12)),cup=geo(new T.LatheGeometry([[.02,.15],[.045,.11],[.07,.085],[.11,.05],[.14,.018],[.145,0],[.126,0],[.10,.036],[.055,.065],[.018,.10]].map(p=>new T.Vector2(...p)),20));
 const mesh=(g,m,parent,x=0,y=0,z=0)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;parent.add(o);return o;};
 const heldHandle=geo(new T.CylinderGeometry(SHAFT_RADIUS,SHAFT_RADIUS,.77,24));
 function sizeTool(g,held){
  const [head,shaft]=g.children;
  head.scale.setScalar(held?1.11:1);
  shaft.geometry=held?heldHandle:handle;
  shaft.position.y=held?.525:.49;
 }
 const toilets=[...BUS_RESTROOM.stalls,...TOILET_STALLS,...POOL_SEATS.filter(s=>s.surface==='toilet'&&!TOILET_STALLS.some(t=>t.id===s.id))];
 for(const s of toilets){const b=toiletBowl(s.id)||toiletBowl(s.id,'pool')||toiletBowl(s.id,'bus'),g=new T.Group();g.name='toilet-plunger-'+s.id;root.add(g);mesh(cup,rubber,g);mesh(handle,wood,g,0,.49,0);mesh(pickHandle,pickMaterial,g,0,.49,0);const wrapper=new T.Group();wrapper.position.set(b.x,.31,b.z);wrapper.rotation.y=s.id*.9;root.add(wrapper);wrapper.visible=false;wrappers.set(s.id,wrapper);plungers.set(s.id,g);}
 for(const b of PLAYGROUND_LAYOUT.bars){const object=mesh(geo(new T.BoxGeometry(.13,.13,b.width-.16)),pickMaterial,root,b.x,b.height,b.z);object.name=b.id+'-grip-target';bars.set(b.id,object);}
 let state=null;
 return{
  targets(s){if(s.map==='playground')return[...bars].map(([id,object])=>({id,object,kind:'sports-bar'}));return[];},
  target(kind,id){return(kind==='sports-bar'?bars:plungers).get(id);},
  carriedTool(id){return carried.get(id);},
  update(s){state=s;for(const g of carried.values())g.visible=false;const people=[...(s?.students||[]),...(s?.player?[s.player]:[])];
   for(const actor of people){
    const local=actor===s.player;
    const a=plungerPose(actor,local?s.selected==='plunger'&&s.drawer?.drawnSlot!=null:undefined);
    if(a?.kind!=='carry-plunger')continue;
    let g=carried.get(actor.id);if(!g){g=plungers.get(0).clone();g.name='held-plunger-'+actor.id;root.add(g);carried.set(actor.id,g);}
    sizeTool(g,local);
    g.visible=true;g.position.copy(local?toolOrigin(a,actor):plungerOrigin(a));g.rotation.set(0,a.bodyYaw,0);
   }
   for(const[id,g]of plungers){const b=s?.seats?s.seats[id]?.surface==='toilet'?s.seats[id]:null:toiletBowl(id,s?.map);g.visible=Boolean(b&&['pool','toilet','bus'].includes(s?.map));if(!g.visible){wrappers.get(id).visible=false;continue;}const actor=people.find(a=>a.mapActivity?.kind==='plunge'&&a.mapActivity.id===id);g.visible=!!actor;g.position.set(b.x+.40,0,b.z+.05);g.rotation.set(0,0,-.12);
    sizeTool(g,Boolean(actor&&actor.id===s.player?.id));
    if(actor){g.position.copy(plungerOrigin(actor.mapActivity));g.rotation.set(0,actor.mapActivity.bodyYaw||0,0);}
    const wrapper=wrappers.get(id),flush=s?.toiletFlushes?.[id],remaining=flush?Math.max(0,flush.end-s.elapsed):0;
    wrapper.position.x=b.x;wrapper.position.z=b.z;wrapper.visible=Boolean(s.toiletClogs?.[id]||remaining>0);
    if(wrapper.visible){const progress=remaining>0?1-Math.min(1,remaining):1;
     wrapper.rotation.y=id*.9+progress*5.2;wrapper.position.y=(b.supportHeight||0)+.31+(1-progress)*.17-(s.toiletClogs?.[id]?0:.19*progress)-(actor?.mapActivity?.progress||0)*.035;
     const kind=flush?.item||'foodWaste',key=kind+'/'+(flush?.dish||'');
     if(wrapper.userData.itemKey!==key){
      if(!flushModels.has(key)){
       const model=createDeskItem(kind);
       if(kind==='foodWaste')setWasteModel(model,flush?.dish);
       if(model.userData.foodStyle)setDish(model,flush?.dish);
       flushModels.set(key,model);
      }
      wrapper.clear();wrapper.add(flushModels.get(key).clone(true));wrapper.userData.itemKey=key;
     }
    }
   }
   for(const o of bars.values())o.visible=s?.map==='playground';
  },
  updateFirstPerson(s,hands){const a=s?.player?.mapActivity||s?.player?.broomPose||plungerPose(s?.player,s?.selected==='plunger'&&s?.drawer?.drawnSlot!=null),targets=activityHandTargets(a);if(!targets||s.role==='teacher')return;hands.group.updateWorldMatrix(true,true);
   for(const[side,target]of Object.entries(targets)){const hand=hands.getHand(side.toLowerCase());if(!hand)continue;
    if(a.kind!=='hang'){
     const origin=a.kind==='broom'?null:toolOrigin(a,s.player);
     if(placeShaftHand(hands,hand,side,a,target,origin))continue;
    }
    let bones=handRigs.get(hand);if(!bones){bones={};hand.group.traverse(o=>{if(o.isBone)bones[o.name.replace(/^mixamorig[:_]?/,'')]=o;});handRigs.set(hand,bones);}
    hand.setCurl(.95);hand.group.updateWorldMatrix(true,true);const frame=handFrame(bones,side),wrist=bones[side+'Hand'];if(!frame||!wrist)continue;
    const along=a.kind==='hang'?new T.Vector3(0,1,0):new T.Vector3(side==='Left'?1:-1,0,0),dorsal=a.kind==='hang'?new T.Vector3(-1,0,0):new T.Vector3(0,0,1);
    if(a.kind!=='hang'){const up=new T.Vector3(0,1,0);along.applyAxisAngle(up,a.bodyYaw||0);dorsal.applyAxisAngle(up,a.bodyYaw||0);}
    if(a.kind==='broom'){const grip=broomPalm(a,side);along.copy(grip.along);dorsal.copy(grip.back);hand.opposeThumb?.(.76);}
    const delta=frameQuaternion(along,dorsal).multiply(frameQuaternion(frame.along,frame.normal).invert()),parent=hand.group.parent.getWorldQuaternion(new T.Quaternion());
    hand.group.quaternion.copy(parent.clone().invert().multiply(delta).multiply(hand.group.getWorldQuaternion(new T.Quaternion())));hand.group.updateWorldMatrix(true,true);
    const destination=target.clone();if(a.kind==='hang')destination.add(new T.Vector3(-.05,-.01,0));
    const grasp=wrist.getWorldPosition(new T.Vector3());
    if(a.kind==='broom')grasp.copy(shaftContact(bones,side));
    const offset=destination.sub(grasp),position=hand.group.getWorldPosition(new T.Vector3()).add(offset);hand.group.position.copy(hand.group.parent.worldToLocal(position));if(a.kind!=='broom')hand.opposeThumb?.(.75);
    if(a.kind!=='hang'&&a.kind!=='broom')hands.applyItemGrip?.('plunger',side.toLowerCase());
   }
   hands.group.updateMatrixWorld(true);
  },
  dispose(){root.removeFromParent();for(const g of geometries)g.dispose();for(const m of materials)m.dispose();}
 };
}
