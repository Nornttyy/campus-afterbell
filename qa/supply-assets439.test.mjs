import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as T from '../dist/vendor/three.module.js';
import {createDeskHands,loadPropAssets} from '../dist/game-actors.js';
import {CLASSROOM_PROP_SOURCES} from '../dist/prop-assets.js?v=campus-83';
import {createStudentViewPose} from '../dist/student-view279.js';
import {createRiggedPalm} from '../dist/student-assets.js';
import {studentCarryFits,servingFits} from '../dist/student-carry338.js';
import {createHandAnimationRuntime} from '../dist/hand-animation-runtime59.js';
import {PUBLISHED_HAND_ANIMATIONS} from '../dist/published-hand-animations61.js';
import {loadGeometry} from './gltf-geometry.mjs';
import {handSamplingRig,propSurface,countGripIntersections} from './whole-palm-geometry54.mjs';
import {modelTriangles,MODEL_TRIANGLE_LIMIT} from '../dist/model-budget64.js';
import {createMapActivityView} from '../dist/map-activity-view77.js';
import {broomFrame} from '../dist/map-activity-pose77.js';
import {heldBroomGeometry,SHAFT_RADIUS} from '../dist/held-tools439.js';
import {looseItemView} from '../dist/field-fixtures116.js';
import {GROUND_ITEM_ANCHOR} from '../dist/ground-item-size191.js';
import {supplyModel,handSupply,flightBody,dartModel,presentSupply} from '../dist/supply-models439.js';
import {BELL_FACE} from '../dist/start-bell431.js';
import {CLIPS,createSupplySound} from '../dist/supply-sound439.js';
import {SUPPLY_IDS,EXTRA_FOODS} from '../dist/supply-list439.js';

// Follow the shipping imports. A stale hard-coded revision creates a second
// geometry cache in Node even if all three browser imports match.
function bellModule(file){
 const source=new URL('../dist/'+file,import.meta.url);
 const ref=readFileSync(source,'utf8').match(/from\s*['"](\.\/bell-hardware439\.js\?[^'"]+)['"]/);
 assert.ok(ref,'missing bell import in '+file);
 return new URL(ref[1],source).href;
}
const hardware=bellModule('supply-models439.js');
assert.equal(bellModule('classroom.js'),hardware);
assert.equal(bellModule('bus-room86.js'),hardware);
const {mountBell,pressBell}=await import(hardware);

const files={...CLASSROOM_PROP_SOURCES};
delete files.garlic;
const models=await loadPropAssets(files,{loader:{loadAsync:url=>loadGeometry(new URL(url).pathname.split('/').pop())}});
assert.deepEqual(models.failed,[]);
const skins=await Promise.all(['left','right'].map(side=>loadGeometry('student-hand-'+side+'-317.glb')));
const bounds=o=>new T.Box3().setFromObject(o,true);
const size=o=>bounds(o).getSize(new T.Vector3());
const close=(actual,expected,eps=1e-6)=>assert.ok(Math.abs(actual-expected)<eps,actual+' != '+expected);

test('portable supplies, the flying drone and dart have complete geometry within the model budget',()=>{
  assert.equal(SUPPLY_IDS.length,14);
  for(const prop of [...SUPPLY_IDS.map(supplyModel),handSupply('tongs'),flightBody(),dartModel()]){
    const n=modelTriangles(prop);
    assert.ok(n>0&&n<=MODEL_TRIANGLE_LIMIT,prop.name+' triangles '+n);
    assert.ok(size(prop).toArray().every(v=>v>.0001&&v<1),prop.name);
    prop.traverse(o=>{
      if(!o.isMesh)return;
      const attrs=o.geometry.attributes;
      for(const key of ['position','normal','uv']){
        assert.equal(attrs[key]?.count,attrs.position.count,prop.name+' '+key);
        assert.ok(attrs[key].array.every(Number.isFinite),prop.name+' '+key);
      }
      assert.ok(o.material.isMaterial);
    });
  }
  const atlas=readFileSync(new URL('../dist/assets/materials/supplies439.webp',import.meta.url));
  assert.equal(atlas.toString('ascii',8,12),'WEBP');
  assert.throws(()=>supplyModel('unlisted'),/Unknown supply/);
});

test('the two bells share gray hardware but pressure only moves the individual red cap',()=>{
  const wall=new T.Group(),cap=mountBell(wall,1.52);
  const pocket=supplyModel('fakeBell'),copy=supplyModel('fakeBell');
  const name='school-start-button',button=pocket.getObjectByName(name);
  const plate=wall.getObjectByName('school-bell-plate');
  assert.equal(plate.material.color.getHex(),0x898989);
  for(const part of wall.children){
    const other=pocket.getObjectByName(part.name);
    assert.equal(part.geometry,other.geometry);
    assert.equal(part.material,other.material);
    assert.notEqual(part,other);
  }
  const origin=plate.position.clone(),rim=pocket.getObjectByName('school-bell-bezel');
  for(const p of [0,.12,.24,.6,1,0]){
    pressBell(pocket,p);
    assert.equal(copy.getObjectByName(name).position.x,BELL_FACE.capX);
    assert.equal(cap.position.x,BELL_FACE.capX);
    assert.ok(plate.position.equals(origin));
    assert.ok(button.position.x+button.scale.y/2>rim.position.x+rim.scale.y/2);
    if(p===0||p>=.24)close(button.position.x,p===0?BELL_FACE.capX:BELL_FACE.pressedX);
  }
});

test('controller has a tall gray antenna and the red cap clears its rim at full travel',()=>{
  const prop=supplyModel('drone'),proxy=new T.Group(),button=prop.getObjectByName('drone-button');
  const body=prop.getObjectByName('drone-body');
  const rgb=new T.Color(),pos=body.geometry.attributes.position,colors=body.geometry.attributes.color;
  let antenna=0,shell=0;
  for(let i=0;i<pos.count;i++){
    rgb.fromBufferAttribute(colors,i);
    if(pos.getY(i)>.12&&rgb.r>.12&&Math.abs(rgb.r-rgb.g)<.025)antenna++;
    if(Math.abs(pos.getY(i))<.06&&Math.max(rgb.r,rgb.g,rgb.b)<.025)shell++;
  }
  assert.ok(antenna>0&&shell>0);
  rgb.fromBufferAttribute(button.geometry.attributes.color,0);
  assert.ok(rgb.r>rgb.g*5&&rgb.r>rgb.b*5);
  const home=body.position.clone();
  for(const holding of [false,true,false]){
    proxy.visible=true;
    presentSupply(prop,proxy,{holding,progress:.5},false);
    assert.ok(body.position.equals(home));
    close(button.position.z,holding?.0137:.0195);
    button.geometry.computeBoundingBox();
    assert.ok(button.position.z+button.geometry.boundingBox.max.z>.0226);
  }
});

test('each dropped supply rests on the floor and has a bounded pickup target',()=>{
  const scene=new T.Scene(),view=looseItemView(scene),y=GROUND_ITEM_ANCHOR;
  for(const action of SUPPLY_IDS){
    view.update([{action,id:1,x:0,y,z:0,settled:true,question:5}],'classroom');
    scene.updateMatrixWorld(true);
    const root=view.get(1),box=bounds(root);
    close(box.min.y,0);
    const caster=new T.Raycaster(new T.Vector3(0,1,0),new T.Vector3(0,-1,0),0,1.5);
    assert.ok(caster.intersectObject(root,true).length>0,action);
    if(action==='blowpipe'||action==='tongs'){
      const hit=(x,far)=>{
        const hits=[];
        root.raycast(new T.Raycaster(new T.Vector3(x,y,1),new T.Vector3(0,0,-1),0,far),hits);
        return hits;
      };
      close(hit(0,1.1)[0].distance,1);
      assert.equal(hit(.035,1.1).length,0);
      assert.equal(hit(0,.99).length,0);
    }
  }
  view.update([]);
  assert.equal(view.get(1),undefined);
});

const waste=['chips','snack','burger','banana','drink','lunch','noodles','hotpotBite','dragonFruit','coconutPowder'];
const physical=[...Object.keys(studentCarryFits),...Object.keys(servingFits),...SUPPLY_IDS,...waste.map(k=>'foodWaste-'+k)];
const orbs=['energySmall','energyMedium','energyLarge'];
function fixture(t){
  const hands=createDeskHands({studentView:createStudentViewPose(),createHand:(s,k)=>createRiggedPalm(skins[s<0?0:1],s,k)});
  const left=hands.getHand('left'),palm=left.group,right=hands.getHand('right').group;
  const skin=handSamplingRig(left,{samples:Infinity});
  const motion=createHandAnimationRuntime({fallbackDocument:PUBLISHED_HAND_ANIMATIONS,bodyRelativeStanding:true,storage:null,eventTarget:null});
  t.after(()=>motion.dispose());
  let time=0;
  function sample(key,extra={},frames=5){
    const [action,mealDish]=key.split('-');
    const state={action,mealDish,cardQuestion:6,role:'student',character:'boy',carrying:true,freeLook:true,seated:false,viewPitch:1.21,...extra};
    for(let i=0;i<frames;i++){
      time+=.044;
      state.animationPose=motion.sample(state,time);
      hands.update(time,state);
    }
    hands.group.updateMatrixWorld(true);
    const prop=hands.getProp(action);
    assert.ok(prop?.visible,key);
    return prop;
  }
  return {hands,palm,right,skin,sample,motion};
}

// Test the actual visible triangles, including child transforms and the
// nonuniform thickness of packets. A nearby point alone can be inside a mesh.
test('four pads meet each physical item and no visible triangle crosses the hand',t=>{
  const {palm,skin,sample}=fixture(t),scale=palm.scale.clone();
  for(const key of physical){
    const prop=sample(key,{},12),visible=new T.Group();
    assert.equal(countGripIntersections(palm,prop),0,key+' intersects');
    assert.ok(palm.scale.equals(scale),key+' resized the hand');
    prop.traverseVisible(mesh=>{
      if(!mesh.isMesh)return;
      const part=new T.Mesh(mesh.geometry,mesh.material);
      part.matrixAutoUpdate=false;
      part.matrix.copy(mesh.matrixWorld);
      visible.add(part);
    });
    const surface=propSurface(visible);
    for(const digit of ['Thumb','Index','Middle','Pinky']){
      let gap=Infinity;
      for(const v of skin.points(digit))if(v.pad)gap=Math.min(gap,surface.query(v.applyMatrix4(palm.matrixWorld)).distance);
      assert.ok(gap<.002,key+' '+digit+' gap '+gap);
    }
  }
});

test('pickup, walking, crawling, use and release keep rigid mounts and clearance on both hands',t=>{
  const {palm,right,sample}=fixture(t),drawer={amount:1,lip:.811,floor:.659,centerX:0,centerZ:-.30,handle:{slide:1}};
  const phases=[
    {seated:true,drawerOpen:true,drawer:{...drawer,pickup:{x:-.16,y:.70,z:-.28}}},
    {movement:1,walkPhase:2.4},
    {movement:1,crouched:true,crawlBlend:1,crawlPhase:.82,walkPhase:.82},
    {holding:true,eating:true,progress:.52},
    {holding:false,progress:0}
  ];
  for(const key of [...physical,...orbs]){
    let first;
    for(const [i,state] of phases.entries()){
      const prop=sample(key,state);
      assert.equal(countGripIntersections(palm,prop),0,key+' left '+i);
      if(right.visible&&right.parent.visible&&bounds(right).intersectsBox(bounds(prop)))
        assert.equal(countGripIntersections(right,prop),0,key+' right '+i);
      const rel=palm.matrixWorld.clone().invert().multiply(prop.matrixWorld);
      if(!first)first=rel;
      else if(!orbs.includes(key))assert.ok(rel.elements.every((x,j)=>Math.abs(x-first.elements[j])<1e-6),key+' slipped '+i);
    }
  }
});

test('larger buttons and thick packets are confined to the view hand',t=>{
  const {sample}=fixture(t);
  const localSize=(key,child)=>{
    const prop=sample(key),holder=new T.Group();
    prop.updateMatrixWorld(true);
    const inverse=prop.matrixWorld.clone().invert();
    const root=child?prop.getObjectByName(child):prop;
    root.traverseVisible(m=>{
      if(!m.isMesh)return;
      const part=new T.Mesh(m.geometry,m.material);
      part.matrixAutoUpdate=false;
      part.matrix.multiplyMatrices(inverse,m.matrixWorld);
      holder.add(part);
    });
    holder.scale.copy(prop.scale);
    return size(holder);
  };
  const before=size(supplyModel('fakeBell'));
  const bell=localSize('fakeBell','school-start-button');
  const remote=localSize('drone','drone-button');
  assert.ok(bell.x>.105&&bell.x<.113);
  assert.ok(remote.x>.037&&remote.x<.041);
  assert.ok(localSize('chips').z>.04&&localSize('noodles').z>.03&&localSize('snack').z>.028);
  assert.ok(localSize('drink').x>.076);
  close(before.distanceTo(size(supplyModel('fakeBell'))),0);
});

test('a moving right index meets the actual red surface without clipping the cap, case or gripping hand',t=>{
  const {hands,palm,right,sample}=fixture(t);
  const skin=handSamplingRig(hands.getHand('right'),{side:'Right',samples:Infinity});
  for(const key of ['fakeBell','drone']){
    const bell=key==='fakeBell';
    for(const crouched of [false,true]){
      const step={movement:1,crouched,crawlBlend:Number(crouched)};
      for(const phase of [0,.05,.095,.12,.14,.15,.2,.26,.48,.75,.85,.88,.9,.96,1]){
        const title=key+' '+(crouched?'crawl ':'walk ')+phase;
        const prop=sample(key,{...step,walkPhase:phase*16,crawlPhase:phase*18,holding:true,progress:phase},2);
        assert.equal(countGripIntersections(right,prop),0,title+' case');
        assert.equal(countGripIntersections(right,palm),0,title+' left');
        if(phase<.15||phase>.85)continue;
        const button=prop.getObjectByName(bell?'school-start-button':'drone-button');
        const surface=propSurface(button);
        const matrix=button.matrixWorld.clone().invert().multiply(right.matrixWorld);
        const scale=button.getWorldScale(new T.Vector3());
        let gap=Infinity;
        for(const v of skin.points('Index'))if(v.pad){
          const local=v.applyMatrix4(matrix),hit=surface.query(local);
          gap=Math.min(gap,local.sub(hit.point).multiply(scale).length());
        }
        assert.ok(gap<.0014,title+' pad missed the red surface '+gap);
      }
    }
  }
});

test('the map tool shaft meets each finger in this frame, including the first sweep and plunger stroke',async t=>{
  const {hands,palm,right,skin,motion}=fixture(t);
  const other=handSamplingRig(hands.getHand('right'),{side:'Right',samples:Infinity});
  const scene=new T.Scene(),tools=createMapActivityView(scene);
  const broom=(await loadGeometry('cleanup-broom215.glb')).scene;
  broom.scale.setScalar(1.38);
  broom.updateMatrixWorld(true);
  const before=size(broom);
  broom.traverse(o=>{if(o.isMesh)o.geometry=heldBroomGeometry(o);});
  close(size(broom).distanceTo(before),0);
  const anchor=new T.Group();
  anchor.position.set(-.328,1.26,1.52);
  anchor.rotation.y=2.25;
  anchor.add(hands.group);
  scene.add(anchor,broom);
  let time=0;
  for(const kind of ['carry','plunge','broom','sweep']){
    const wet=kind==='carry'||kind==='plunge';
    for(const angle of [.15,1.1,-.84,2.68]){
      const actor={x:1,z:3,yaw:angle,id:0,crouched:kind==='carry'&&angle<0,captivity:'free',visible:true};
      const pose={age:time,bodyYaw:angle};
      if(kind==='plunge')actor.mapActivity={...pose,kind,id:0,bowl:{x:1.35,z:3.38}};
      if(!wet)actor.broomPose={...pose,kind:'broom',x:1,z:3,target:kind==='sweep'?{x:1.31,z:3.66}:null};
      const state={map:wet?'toilet':'cleanup',role:'student',player:actor,selected:wet?'plunger':null,drawer:{drawnSlot:wet?0:null},students:[]};
      const walk={seated:false,carrying:false,freeLook:true,character:'boy',role:'student',movement:1,walkPhase:angle};
      time+=.087;
      hands.update(time,{...walk,animationPose:motion.sample(walk,time)});
      // Match the real render order. Posing the hands after moving the
      // world object would mask a one-frame lag when turning.
      tools.updateFirstPerson(state,hands);
      tools.update(state);
      const tool=wet?(kind==='plunge'?tools.target('plunger',0):tools.carriedTool(0)):broom;
      if(wet){
        // Invisible selection volume, deliberately wider than the pole.
        tool.children.find(o=>o.material.visible===false).visible=false;
        assert.ok(bounds(tool).min.y>=0);
      }else{
        const f=broomFrame(actor.broomPose);
        tool.position.copy(f.origin);
        tool.quaternion.copy(f.rotation);
      }
      scene.updateMatrixWorld(true);
      assert.equal(countGripIntersections(palm,right),0,kind+' hands');
      for(const [hand,rig] of [[palm,skin],[right,other]]){
        if(kind==='broom'&&hand===right)continue;
        assert.equal(countGripIntersections(hand,tool),0,kind+' intersects '+hand.name);
        const scale=tool.getWorldScale(new T.Vector3());
        const m=tool.matrixWorld.clone().invert().multiply(hand.matrixWorld);
        for(const digit of ['Thumb','Index','Middle','Pinky','Palm']){
          let d=Infinity;
          for(const v of rig.points(digit))if(v.pad){
            v.applyMatrix4(m).multiply(scale);
            d=Math.min(d,Math.hypot(v.x,v.z));
          }
          assert.ok(d>SHAFT_RADIUS&&d<SHAFT_RADIUS+.002,kind+' '+hand.name+' '+digit+' '+d);
        }
      }
    }
  }
});

const pcm=readFileSync(new URL('../dist/assets/audio/supplies439.wav',import.meta.url));
test('sound bank contains 14 distinct bounded, non-silent mono cues',()=>{
  assert.equal(pcm.toString('ascii',0,4),'RIFF');
  assert.equal(pcm.toString('ascii',8,12),'WAVE');
  const fmt=pcm.indexOf('fmt ')+8,start=pcm.indexOf('data')+8;
  assert.equal(pcm.readUInt16LE(fmt),1);
  assert.equal(pcm.readUInt16LE(fmt+2),1);
  const hz=pcm.readUInt32LE(fmt+4);
  assert.equal(hz,24000);
  assert.equal(pcm.readUInt16LE(fmt+14),16);
  assert.equal(Object.keys(CLIPS).length,14);
  let last=0;
  for(const [name,[offset,duration]] of Object.entries(CLIPS)){
    assert.ok(offset>=last&&duration>0,name);
    last=offset+duration;
    const end=start+2*Math.round(hz*last);
    assert.ok(end<=pcm.length,name);
    let peak=0;
    for(let i=start+2*Math.round(hz*offset);i<end;i+=2)peak=Math.max(peak,Math.abs(pcm.readInt16LE(i)));
    assert.ok(peak>64,name);
  }
});

test('supplies never layer bites over the shared recording and still stop the paper and rotor cues',async t=>{
  const played=[],gain={setTargetAtTime(){}};
  const context={currentTime:1,state:'running',decodeAudioData:async()=>({duration:9.217}),
    createGain:()=>({gain,connect(){},disconnect(){}}),
    createBufferSource(){
      const src={connect(){},disconnect(){},playbackRate:{setTargetAtTime(){}},start(...args){played.push({src,args});},stop(at){src.stopAt=at;}};
      return src;
    }
  };
  t.mock.method(globalThis,'fetch',async()=>({ok:true,arrayBuffer:async()=>pcm}));
  const audio={context,fx:{}},sounds=createSupplySound(audio);
  await sounds.warm().ready;
  const state={status:'playing',selected:'fries',actionProgress:.2,player:{x:0,z:0,eating:true,moving:true}};
  for(const selected of ['snack','drink',...EXTRA_FOODS]){
    state.selected=selected;
    for(const progress of [.01,.1,.48,.61,.97]){
      state.actionProgress=progress;
      sounds.update(state,true);
    }
    sounds.event({type:'complete',action:selected,studentId:1},{id:1});
    sounds.update(state,false);
    assert.equal(played.length,0,selected);
  }
  state.selected='examKey';
  state.player.eating=false;
  sounds.update(state,true);
  sounds.update(state,true);
  assert.equal(played.length,1);
  close(played[0].args[1],CLIPS.paper[0]);
  sounds.update(state,false);
  assert.ok(played[0].src.stopAt<1.04);
  state.flights=[{x:1,z:0}];
  context.currentTime=2;
  sounds.update(state,false);
  assert.equal(played[1].src.loop,true);
  close(played[1].src.loopStart,CLIPS.propeller[0]);
  state.flights=[];
  sounds.update(state,false);
  assert.ok(played[1].src.stopAt<2.16);
  sounds.stop();
});
test('the two hands follow separate tong handles through pickup, walking, pitch, grip and release',t=>{
  const {hands,skin,motion}=fixture(t);
  const camera=new T.PerspectiveCamera(70,16/9,.01,150);
  hands.group.userData.viewCamera=camera;
  const left=hands.getHand('left'),right=hands.getHand('right');
  const checks=[{sign:1,hand:left,rig:skin},{sign:-1,hand:right,rig:handSamplingRig(right,{side:'Right',samples:Infinity})}];
  const neck=new T.Object3D(),hip=new T.Object3D();
  hip.position.set(0,1,-1);neck.position.set(0,1.3,-1);
  const rotations=[];
  for(let i=0;i<=90;i++){
    const time=i/60,clamping=i>=30&&i<63;
    const state={action:'tongs',role:'student',character:'boy',seated:false,freeLook:true,
      carrying:true,viewPitch:1.17*Math.sin(time*2),movement:.6,walkPhase:time*7,clamping};
    camera.aspect=i<28?4/3:16/9;camera.updateProjectionMatrix();
    camera.position.set(.05,1.5,.3);camera.rotation.set(-state.viewPitch,.12,0);
    camera.updateMatrixWorld(true);
    hands.update(time,{...state,animationPose:motion.sample(state,time)});
    assert.ok(hands.frameTongs(camera,clamping?{Neck:neck,Hips:hip}:null));
    hands.group.updateMatrixWorld(true);
    const prop=hands.getProp('tongs');
    assert.ok(prop.visible&&!hands.getProp('drink').visible);
    for(const c of checks){
      const arm=prop.children.find(v=>v.userData.sign===c.sign);
      const palm=c.hand.group;
      assert.ok(palm.visible&&palm.parent.visible);
      const inv=arm.matrixWorld.clone().invert(),relative=inv.clone().multiply(palm.matrixWorld);
      c.initial??=relative.clone();
      relative.elements.forEach((n,j)=>close(n,c.initial.elements[j]));
      if(c.sign===1)rotations.push(arm.rotation.z);
      if(![1,25,32,60,64,89].includes(i))continue;
      // Test the rendered half in its own coordinate space. The nearest
      // touch for every digit and the palm must be on the long red sleeve.
      const surface=propSurface(arm),scale=arm.getWorldScale(new T.Vector3()).x;
      for(const digit of ['Thumb','Index','Middle','Pinky','Palm']){
        let gap=Infinity;
        for(const pt of c.rig.points(digit)){
          if(!pt.pad)continue;
          pt.applyMatrix4(relative);
          if(pt.y<-.178||pt.y>-.079||Math.sign(pt.x)!==-c.sign)continue;
          gap=Math.min(gap,surface.query(pt).distance*scale);
        }
        assert.ok(gap<.002,c.sign+' '+digit+' '+gap);
      }
      assert.equal(countGripIntersections(palm,prop),0,'fingers intersect tongs');
    }
  }
  assert.ok(rotations[29]===0&&rotations[30]>0&&rotations[32]>rotations[30]&&rotations[60]>.12);
  assert.ok(rotations[64]<rotations[63]&&rotations[89]<.0001);
  hands.update(2,{role:'student',action:'snack',carrying:true,seated:false});
  assert.ok(!hands.frameTongs(camera)&&!hands.getProp('tongs').visible&&hands.getProp('snack').visible);
});
