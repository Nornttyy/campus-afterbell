import test from 'node:test';
import assert from 'node:assert/strict';
import {alignChalkInView} from '../dist/teacher-hand-pose278.js';
import {SCHOOL_PEN} from '../dist/pen-motion.js';
import * as T from '../dist/vendor/three.module.js';
import {createDeskHands,loadPropAssets} from '../dist/game-actors.js';
import {CLASSROOM_PROP_SOURCES} from '../dist/prop-assets.js?v=campus-83';
import {loadGeometry} from './gltf-geometry.mjs';
import {handSamplingRig,countGripIntersections} from './whole-palm-geometry54.mjs';
import {createRiggedPalm} from '../dist/student-assets.js';
import {createStudentViewPose} from '../dist/student-view279.js';
import {teacherGripProps,aimHandTorch,gripTeacherTool} from '../dist/grip-tools.js';
import {applyTeacherThrow} from '../dist/teacher-throw313.js';
import {createHandAnimationRuntime} from '../dist/hand-animation-runtime59.js';
import {PUBLISHED_HAND_ANIMATIONS} from '../dist/published-hand-animations61.js';
const files={...CLASSROOM_PROP_SOURCES};delete files.garlic;
await loadPropAssets(files,{loader:{loadAsync:url=>loadGeometry(new URL(url).pathname.split('/').pop())}});

async function rigFor(role){
  const skins=await Promise.all(['left','right'].map(side=>loadGeometry(role+'-hand-'+side+'-317.glb')));
  const hands=createDeskHands({
    studentView:role==='student'?createStudentViewPose():undefined,
    createHand:(s,k)=>{
      const hand=createRiggedPalm(skins[s<0?0:1],s,k,role);
      hand.group.userData.characterRole=role;
      return hand;
    }
  });
  const left=hands.getHand('left'),right=hands.getHand('right');
  const materials={};
  const mesh=geo=>(m,pos,size,rot,parent)=>{
    const part=new T.Mesh(geo,new T.MeshBasicMaterial());
    part.position.fromArray(pos);
    part.scale.fromArray(size);
    if(rot)part.rotation.fromArray(rot);
    parent.add(part);
    return part;
  };
  const gear=role==='teacher'?teacherGripProps({
    box:mesh(new T.BoxGeometry()),cylinder:mesh(new T.CylinderGeometry(1,1,1,12)),
    materials,leftPalm:left.group,rightPalm:right.group
  }):{};
  const motion=createHandAnimationRuntime({fallbackDocument:PUBLISHED_HAND_ANIMATIONS,
    bodyRelativeStanding:true,storage:null,eventTarget:null,fadeDuration:0});
  const pads=new Map([left,right].map(hand=>[hand,handSamplingRig(hand,{
    side:hand===left?'Left':'Right',samples:Infinity
  })]));
  function update(time,pose={}){
    const state={role,freeLook:true,seated:false,carrying:false,movement:0,...pose};
    state.animationPose=motion.sample(state,time);
    hands.update(time,state);
    for(const prop of Object.values(gear))prop.visible=false;
  }
  function mount(kind,light){
    const prop=gear[kind],hand=kind==='torch'?left:right;
    prop.visible=true;
    assert.ok(gripTeacherTool(hands,kind,prop));
    if(light)aimHandTorch(prop,light);
    hands.applyItemGrip(kind,hand===left?'left':'right',prop);
    return prop;
  }
  function check(hand,prop,label,fingers=[]){
    assert.ok(prop.visible,label);
    // Refresh the SkinnedMesh bind inverse just as the renderer does.
    hands.group.updateMatrixWorld(true);
    const skin=hand.group.getObjectByProperty('isSkinnedMesh',true);
    skin.skeleton.update();
    // Tools are children of the palm. Testing the group against the prop
    // would compare the tool to its own triangles.
    assert.equal(countGripIntersections(skin,prop),0,label);
    if(fingers.length){
      const gaps=contacts(pads.get(hand),prop,fingers);
      for(const finger of fingers)
        assert.ok(gaps[finger]<2.3,label+' '+finger+' gap '+gaps[finger].toFixed(2)+' mm');
    }
  }
  return {hands,left,right,mount,check,update,pads};
}

// Use world space for the pad distances. A scaled box has a different
// conversion on each axis and a local nearest point may be misleading.
function contacts(rig,prop,fingers){
  const faces=[],pt=()=>new T.Vector3();
  prop.traverseVisible(mesh=>{
    if(!mesh.isMesh)return;
    const geo=mesh.geometry;
    for(let i=0;i<(geo.index?.count||geo.attributes.position.count);i+=3){
      const pts=[i,i+1,i+2].map(j=>mesh.getVertexPosition(geo.index?geo.index.getX(j):j,pt()).applyMatrix4(mesh.matrixWorld));
      faces.push(new T.Triangle(...pts));
    }
  });
  const pos=pt(),nearest=pt(),out={};
  for (const finger of fingers){
    let best=Infinity;
    for(const {mesh,i,pad} of rig.groups[finger]){
      if(!pad)continue;
      mesh.getVertexPosition(i,pos).applyMatrix4(mesh.matrixWorld);
      for(const triangle of faces)best=Math.min(best,triangle.closestPointToPoint(pos,nearest).distanceToSquared(pos));
    }
    out[finger]=Math.sqrt(best)*1000;
  }
  return out;
}

const pinch=['Thumb','Index','Middle'],wrap=[...pinch,'Pinky'];
const vec=()=>new T.Vector3();

test('the larger pen keeps a tripod on the page and rolls on the thumb through the full turn',async()=>{
  const {hands,update,right,check}=await rigFor('student');
  const pen=hands.getProp('pen');
  const pose={character:'boy',action:'pen',carrying:true,holding:true,seated:true,penWriting:true,viewPitch:1.1};
  for(let i=0;i<32;i++)update(i/60,pose);
  assert.ok(pen.userData.propAsset&&pen.userData.tripod);
  assert.ok(pen.scale.x>1.09&&pen.scale.y>1.09);
  for(let i=32;i<64;i++){
    const answer={x:.14+.02*Math.sin(i/6),y:.888,z:-.82};
    update(i/60,i%2?pose:{...pose,examPen:answer});
    check(right,pen,'writing '+i,i%4?[]:pinch);
    if(!(i%2)){
      const nib=pen.localToWorld(new T.Vector3(0,SCHOOL_PEN.tipY,0));
      assert.ok(nib.distanceTo(new T.Vector3(answer.x,answer.y-1.43,answer.z))<.0001);
    }
  }
  for(let i=64;i<160;i++){
    update(i/60,{...pose,penWriting:false,seated:i<112,movement:i<112?0:.7,walkPhase:i*.1});
    check(right,pen,'spin '+i,['Thumb']);
  }
});

test('the chalk stays pinched while its end follows the strokes on the board',async()=>{
  const {update,check,mount,right}=await rigFor('teacher');
  const camera=new T.PerspectiveCamera(),world=new T.Group();
  world.position.set(.41,1.8,-2.2);
  world.rotation.x=-1.2;
  camera.position.set(.15,1.63,-.45);
  const board={top:2.2,bottom:.95,left:-2,right:2};
  for(let i=0;i<=32;i++){
    update(i/60,{holding:true});
    const chalk=mount('chalk');
    alignChalkInView(right.group,chalk,world,camera,board,i/32);
    check(right,chalk,'stroke '+i,i%8?[]:pinch);
    assert.ok(Math.abs(chalk.getWorldScale(vec()).y-.086)<1e-6);
    const tip=chalk.localToWorld(new T.Vector3(0,.5,0));
    assert.ok(Math.abs(tip.distanceTo(camera.position)-.78)<1e-5);
  }
});

test('the larger eraser clears the fingers throughout wind-up and releases at 160 ms',async()=>{
  const {update,check,mount,right}=await rigFor('teacher');
  for(let age=0;age<=200;age+=5){
    update(age/1000);
    const cast=applyTeacherThrow({player:{},teacher:{attackKind:'eraser',attackAge:age/1000}},right);
    assert.equal(cast.held,age<160);
    if(!cast.held)continue;
    const eraser=mount('eraser');
    check(right,eraser,'wind-up '+age,age%50?[]:wrap);
    assert.ok(Math.abs(eraser.getWorldScale(vec()).x-.16)<1e-6);
  }
});

test('turning the torch toward its actual light keeps all digits wrapped around the handle',async()=>{
  const {hands,update,mount,check,left}=await rigFor('teacher');
  const root=new T.Group(),light=new T.SpotLight();
  root.position.set(-1.7,1.43,2.8);
  root.add(hands.group);
  for(let i=0;i<32;i++){
    root.rotation.set(-.92*i/32,.34+i*.11,0,'YXZ');
    root.updateMatrixWorld(true);
    update(i/60,{movement:.6,walkPhase:.1*i});
    root.localToWorld(light.target.position.set(.1,-.33,-2.1-i*.12));
    const target=light.target.position.clone(),lamp=mount('torch',light);
    check(left,lamp,'aim '+i,i%8?[]:wrap);
    const lens=lamp.children[2].getWorldPosition(vec()),origin=lamp.getWorldPosition(vec());
    assert.deepEqual(light.target.position,target);
    assert.ok(lens.sub(origin).normalize().dot(target.sub(origin).normalize())>.99999);
    assert.ok(Math.abs(lamp.children[0].getWorldScale(vec()).x-.027)<1e-6);
  }
});

test('lifting an exam slip keeps the pinch on the corner at different desk and viewing angles',async()=>{
  const {createUpperFloorView}=await import('../dist/upper-floor-view85.js');
  const {hands,left,check,update}=await rigFor('student');
  const view=createUpperFloorView({scene:new T.Scene(),box(){},
    mat:(color,opts)=>new T.MeshBasicMaterial({color,map:opts?.map??null}),texture:()=>new T.Texture()});
  const seat={id:0,deskX:1,deskZ:2,yaw:.78};
  const state={player:{seated:true,seatId:0},students:[],
    exam:{mode:'card',card:0,cards:[0,1]},drawer:{open:true}};
  try{
    view.setMap('exam');
    view.setSeats([seat]);
    for(let i=0;i<6;i++){
      state.player.yaw=seat.yaw+[0,.6,-.5,-1,1,0][i];
      state.exam.card=i%2;
      view.update(state);
      let anchor;
      for(let j=0;j<4;j++){
        update(i+j/60,{answerCard:true,seated:true,bookAmount:.6,viewPitch:1.1});
        hands.group.position.set(1,1.43,2);
        hands.group.rotation.y=state.player.yaw+j*.12;
        const slip=view.gripAnswerSlip(left,hands.wrapShaft);
        hands.applyItemGrip('answerCard','left',slip);
        check(left,slip,'answer slip '+i+'/'+j,j?[]:wrap);
        const corner=slip.localToWorld(new T.Vector3(-.125,-.20,0));
        anchor??=corner;
        assert.ok(corner.distanceTo(anchor)<1e-6,'free look must not drag the paper');
      }
    }
    state.exam.mode=null;
    view.update(state);
    assert.equal(left.group.getObjectByName('answer-card-in-hand').visible,false);
  }finally{view.dispose();}
});

test('torch on, off and in motion leave the free hand alone and return the left wrist to the normal animation',async()=>{
  const {hands,left,right,update,mount,check}=await rigFor('teacher');
  const root=new T.Group(),light=new T.SpotLight();
  root.add(hands.group);
  const pose=o=>[...o.position.toArray(),...o.quaternion.toArray(),...o.scale.toArray()];
  function handPose(o){
    const values=pose(o);
    o.traverse(n=>{if(n.isBone)values.push(...pose(n));});
    return values;
  }
  for(let i=0;i<36;i++){
    root.rotation.set(-i*.035,.16*i,0,'YXZ');
    root.updateMatrixWorld(true);
    update(i/60,{movement:i<12?0:.87,sprinting:i>=24,walkPhase:i*.21});
    const rightBefore=handPose(right.group),leftBefore=pose(left.group);
    const weight=[0,0,.25,.66,1,1,.5,0,0][i%9];
    light.visible=weight>0;
    root.localToWorld(light.target.position.set(.14,-.18,-3.7));
    const lamp=mount('torch');
    aimHandTorch(lamp,light,weight,i%2?4/3:844/390);
    assert.deepEqual(rightBefore,handPose(right.group));
    if(weight===0)assert.deepEqual(leftBefore,pose(left.group));
    check(left,lamp,'toggle '+i,i%9===0?wrap:[]);
  }
});

test('the opposed thumb crosses the near face of the flashlight and releases with the prop',async()=>{
  const {left,right,update,mount,check,pads}=await rigFor('teacher');
  const skin=left.group.getObjectByProperty('isSkinnedMesh',true);
  const index=skin.morphTargetDictionary.TorchWrap;
  assert.equal(skin.morphTargetInfluences[index],0);
  assert.equal(skin.geometry.index.count/3,2624);
  assert.equal(right.group.getObjectByProperty('isSkinnedMesh',true).morphTargetDictionary?.TorchWrap,undefined);
  update(.1);
  const lamp=mount('torch');
  check(left,lamp,'wrap',wrap);
  assert.equal(skin.morphTargetInfluences[index],1);
  const inverse=lamp.matrixWorld.clone().invert().multiply(skin.matrixWorld);
  const points=Array.from({length:skin.geometry.attributes.position.count},
    (_,i)=>skin.getVertexPosition(i,vec()).applyMatrix4(inverse).multiplyScalar(lamp.getWorldScale(vec()).x));
  const pad=finger=>{
    const sample=pads.get(left).groups[finger].filter(p=>p.pad);
    return sample.reduce((sum,p)=>sum.add(points[p.i]),vec()).divideScalar(sample.length);
  };
  // In grip space the light points up Y. A thumb along the outside of
  // the tube also meets the radius test above, but doesn't oppose the pads.
  const thumb=pad('Thumb'),fore=pad('Index'),middle=pad('Middle'),little=pad('Pinky');
  assert.ok(Math.abs(thumb.x)<.014&&thumb.z<-.032);
  assert.ok(thumb.y>middle.y&&thumb.y<fore.y);
  assert.ok([fore,middle,little].every(p=>p.x<-.024&&p.z<0));
  assert.ok(middle.y>little.y&&little.y>lamp.children[3].position.y*lamp.getWorldScale(vec()).x);
  const {position}=skin.geometry.attributes;
  for(let k=0;k<skin.geometry.index.count;k+=3)for(let j=0;j<3;j++){
    const a=skin.geometry.index.getX(k+j),b=skin.geometry.index.getX(k+(j+1)%3);
    const rest=vec().fromBufferAttribute(position,a).distanceTo(vec().fromBufferAttribute(position,b));
    const ratio=points[a].distanceTo(points[b])/(rest*skin.getWorldScale(vec()).x);
    assert.ok(ratio>.45&&ratio<2.1,'thumb web stretch '+ratio);
  }
  lamp.visible=false;
  update(.14,{carrying:true});
  assert.equal(skin.morphTargetInfluences[index],0,'carry must use the normal left hand');
});

test('a lit torch follows pitch below the sight line on both patrol maps and on wide screens',async()=>{
  const {hands,update,mount,check,left}=await rigFor('teacher');
  const root=new T.Group(),light=new T.SpotLight();
  root.add(hands.group);
  const cam=new T.PerspectiveCamera(56,16/9,.05,80);
  for(const dorm of [true,false])for(const aspect of [4/3,16/9,844/390]){
    let previous;
    cam.aspect=aspect;cam.updateProjectionMatrix();
    for(const pitch of [0,.25,.56,.94,1.34,1.52]){
      update(.5+pitch);
      const handSpace=left.group.parent;
      root.rotation.y=.8+pitch;
      root.updateMatrixWorld(true);
      handSpace.localToWorld(cam.position.set(0,.085,0));
      cam.rotation.set(-pitch,root.rotation.y,0,'YXZ');
      cam.updateMatrixWorld(true);
      const range=dorm?3:6/Math.cos(pitch);
      cam.localToWorld(light.target.position.set(0,0,-range));
      const goal=light.target.position.clone(),lamp=mount('torch');
      aimHandTorch(lamp,light,1,aspect,pitch);
      check(left,lamp,'patrol '+pitch);
      const lens=lamp.children[2].getWorldPosition(vec()),base=lamp.children[4].getWorldPosition(vec());
      assert.ok(lens.clone().sub(base).normalize().dot(goal.sub(base).normalize())>.99999);
      base.project(cam);lens.project(cam);
      assert.ok(lens.x>-.62&&lens.x<-.16&&lens.y<-.1&&lens.y>-.79);
      assert.ok(base.x<lens.x&&base.y<lens.y&&base.y>-1.25);
      if(previous)assert.ok(lens.distanceTo(previous)<.24);
      previous=lens;
    }
  }
});
