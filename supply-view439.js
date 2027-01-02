import {createDartPowder} from './dart-powder454.js?v=campus-454&rev=456';
import {radarAnchor} from './surveillance54.js?v=campus-334&rev=461';
import * as T from './vendor/three.module.js';
import {flightBody,dartModel,supplyModel,receiverBody} from './supply-models439.js?v=campus-439&rev=461';

// Pool by type. A participant leaving the room, a round ending or an
// expired dart removes the visual immediately, even on an empty packet.
function pool(scene,make) {
  const all=[],active=new Map(),free=[];
  let stamp=0,template=null;
  const attitude=new T.Quaternion(),angles=new T.Euler(0,0,0,'YXZ');
  function update(list,dt,own){
    if(!active.size&&!list?.length)return;
    stamp++;
    if(list)for(const state of list){
      let model=active.get(state.id);
      const fresh=!model;
      if(fresh){
        model=free.pop();
        if(!model){
          model=template?template.clone():make();
          if(!template)template=model;
          scene.add(model);all.push(model);
        }
        active.set(state.id,model);
      }
      model.userData.seen=stamp;
      model.visible=!(own?.near&&own.id===state.id&&state.owner!=null);
      const flying=state.owner!=null;
      if(fresh||!flying||state.id===own?.id){
        model.position.copy(state);
      }else{
        const rate=1-Math.exp(-dt*26);
        model.position.lerp(state,rate);
      }
      const heading=flying&&state.id===own?.id?own:state;
      if(flying){
        // The gimbal tracks the reticle independently of the shell. Smooth
        // packet boundaries on the shortest arc, even across ±pi.
        attitude.setFromEuler(angles.set(heading.pitch*.16+(state.lean||0),state.bodyYaw??heading.yaw,state.bank||0));
        model.quaternion.slerp(attitude,fresh?1:1-Math.exp(-dt*21));
      }else model.rotation.set(heading.pitch,heading.yaw,0,'YXZ');
      if(flying)for(const rotor of model.children){
        if(rotor.userData.sign)rotor.rotation.y=(rotor.rotation.y+rotor.userData.sign*dt*74)%(Math.PI*2);
      }
    }
    for(const [id,model] of active)if(model.userData.seen!==stamp){
      model.visible=false;free.push(model);active.delete(id);
    }
  }
  function dispose(){
    for(const model of all)model.removeFromParent();
    if(template){
      const parts=new Set();
      template.traverse(m=>{if(m.geometry)parts.add(m.geometry);});
      for(const g of parts)g.dispose();
    }
    active.clear();all.length=0;free.length=0;template=null;
  }
  return {update,dispose};
}

export function createSupplyView(world,anchor){
  const drones=pool(world,flightBody),darts=pool(world,dartModel),powder=createDartPowder(world);
  const sight=new T.Group();
  sight.name='student-tool-sight';
  sight.visible=false;sight.matrixAutoUpdate=false;
  anchor.add(sight);
  let tube=null,receiver=null,led=null,lastMap=null;
  let receiverMesh,solid,preview;
  function receiverView(state){
    const active=state?.radar?.active;
    const planning=state?.role==='teacher'&&state.radar?.ready;
    if(!active&&!planning){
      if(receiver)receiver.visible=false;
      return;
    }
    if(lastMap!==state.map||!receiver){
      const a=radarAnchor(state.map);
      if(!a){if(receiver)receiver.visible=false;return;}
      if(!receiver){
        receiver=receiverBody();
        led=receiver.getObjectByName('receiver-light');
        receiverMesh=receiver.getObjectByName('receiver');
        solid=receiverMesh.material;
        preview=new T.MeshBasicMaterial({color:0xb0d8ff,transparent:true,opacity:.65,depthWrite:false});
        world.add(receiver);
      }
      lastMap=state.map;
      receiver.position.set(a.x,a.y,a.z);
      receiver.rotation.y=a.yaw;receiver.scale.setScalar(a.scale);
      receiver.userData.deck=a.busDeck;
    }
    const {player:p}=state;
    const near=(receiver.userData.deck==null||receiver.userData.deck===(p?.busDeck??0))&&
      p&&Math.hypot(receiver.position.x-p.x,receiver.position.z-p.z)<=2;
    receiver.visible=active||Boolean(near);
    receiverMesh.material=active?solid:preview;
    receiverMesh.castShadow=receiverMesh.receiveShadow=led.visible=Boolean(active);
  }
  function update(state,dt){
    receiverView(state);
    drones.update(state?.flights,dt,state?.flight);
    darts.update(state?.darts,dt);powder.update(state,dt);
    sight.visible=false;
  }
  function frame(state,camera,hands,dt,time,motion){
    if(!hands.visible||state?.role!=='student'||state.flight||state.player.caught||
      state.player.clampedBy!=null||state.drawer?.drawnSlot==null||state.drawer.open)return false;
    const tool=state.selected;
    if(tool!=='blowpipe')return false;
    // Only the tube replaces the regular hand view when sighting.
    camera.updateWorldMatrix(true,false);anchor.updateWorldMatrix(true,false);
    sight.matrix.copy(anchor.matrixWorld).invert().multiply(camera.matrixWorld);
    sight.matrixWorldNeedsUpdate=true;
    sight.visible=true;hands.visible=false;
    const fov=Math.tan(camera.fov*Math.PI/360);
    const span=Math.min(1.78,Math.max(.80,camera.aspect));
    const walk=(motion?.amount||0)*(state.aiming?.16:1);
    const rise=.0028*walk*Math.sin(2*(motion?.phase||0))+.0006*Math.sin(time*2);
    const sway=.004*walk*Math.cos(motion?.phase||0);
    if(!tube){tube=supplyModel('blowpipe');sight.add(tube);}
    const tip=.394,tilt=state.aiming?.025:.065;
    tube.position.set(sway,-tip*fov*.364-.145*Math.sin(tilt)+rise,-tip+.145*Math.cos(tilt));
    tube.rotation.set(-Math.PI/2+tilt,.002+sway,0,'YXZ');
    return true;
  }
  function dispose(){
    drones.dispose();darts.dispose();powder.dispose();
    sight.removeFromParent();
    if(receiver){
      receiver.removeFromParent();
      receiver.traverse(m=>m.geometry?.dispose());
      led.material.dispose();preview.dispose();
    }
  }
  return {update,frame,emit:powder.emit,dispose,get radar(){return receiver?.visible?receiver:null;}};
}
