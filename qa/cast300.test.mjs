import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as T from '../dist/vendor/three.module.js';
import {GLTFLoader} from '../dist/vendor/addons/loaders/GLTFLoader.js';
import {STUDENT_ASSETS,createRiggedStudent} from '../dist/student-assets.js';
import {chalkStroke,alignChalkInView} from '../dist/teacher-hand-pose278.js';
import {loadTeacherModel} from '../dist/imported-actors.js';
import {mountDoubao} from '../dist/teacher-effects129.js';
import {setCharacterNight} from '../dist/character-materials.js';

// Keep the shipping materials, alpha, morphs and all skin primitives. These
// GLBs have vertex colours and require no browser image decoder.
async function loadGLB(url){
 const bytes=await readFile(new URL(url));
 return new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');
}
const skins=root=>root.getObjectsByProperty('isSkinnedMesh',true);
const vertices=mesh=>new Set(mesh.geometry.index?.array??mesh.geometry.attributes.position.array.keys().filter(i=>i<mesh.geometry.attributes.position.count));

function validatePose(root){
 root.updateWorldMatrix(true,true);
 const point=new T.Vector3(),extent=new T.Box3(),weights=new Map();
 for(const mesh of skins(root)){
  mesh.skeleton.update();
  const {skinIndex,skinWeight}=mesh.geometry.attributes;
  for(const i of vertices(mesh)){
   mesh.getVertexPosition(i,point).applyMatrix4(mesh.matrixWorld);
   assert.ok(Number.isFinite(point.x+point.y+point.z),mesh.name+' invalid posed vertex '+i);
   extent.expandByPoint(point);
   let sum=0;
   for(let j=0;j<4;j++){
    const w=skinWeight.getComponent(i,j);
    assert.ok(w>=0&&w<=1);
    sum+=w;
    if(!w)continue;
    const bone=mesh.skeleton.bones[skinIndex.getComponent(i,j)];
    assert.ok(bone?.isBone);
    const part=bone.name.replace(/^mixamorig[:_]?/,'').replace(/\d+$/,'');
    weights.set(part,(weights.get(part)||0)+w);
   }
   assert.ok(Math.abs(sum-1)<1e-4,'skin weights must be normalized');
  }
 }
 assert.ok(!extent.isEmpty()&&extent.max.y-extent.min.y>.8);
 // A wrist can animate even if the palm faces have gone missing. Check for
 // real, indexed surface area controlled by each palm and finger chain.
 for(const side of ['Left','Right']){
  const wrist=side+'Hand';
  for(const finger of ['','Thumb','Index','Middle','Pinky']){
   assert.ok(weights.get(wrist+finger)>1,'missing skin for '+wrist+finger);
  }
 }
}


// Check the material islands against the actual exports. A mesh rebuild
// which moves an island must not silently put a cheek shadow on the uniform.
function checkComplexion(root,role,shader){
 const body=skins(root).find(m=>m.userData.cast300===role);
 const {castSkin,position,uv,color,_garment}=body.geometry.attributes;
 if(role==='doubao'){assert.equal(castSkin,undefined);return;}
 assert.equal(castSkin.count,position.count);
 let marked=0;
 for(let i=0;i<position.count;i++){
  const r=color.getX(i),g=color.getY(i),b=color.getZ(i);
  const z=position.getZ(i)/shader.uniforms.castUnit.value;
  // Independent check based on the original vertex pigments and face tags.
  const skin=role==='male'?r>.39&&g-b>.11&&r-g>.116:
    uv.getX(i)>.5&&uv.getY(i)<.5&&r-g>.18&&(z<94||r>.415);
  assert.equal(castSkin.getX(i),Number(skin),role+' material at '+i);
  if(!skin)continue;
  marked++;
  assert.ok(uv.getY(i)<.5&&!_garment?.getW(i));
 }
 assert.ok(marked>850);
 assert.ok(shader.uniforms.castSkinTone.value.isColor);
 assert.match(shader.fragmentShader,/#ifdef CAMPUS_DAY_LIGHT[^#]*castSkinTone[^#]*#endif/);
 assert.match(shader.fragmentShader,/#ifdef CAMPUS_DAY_LIGHT[^#]*eyeLight[^#]*castLids[^#]*castInk[^#]*#endif/);
 // One fixed outline shades both sides of the eye/skin junction. A moving
 // pupil must not pull this shadow along with it, even during a close-up.
 assert.match(shader.fragmentShader,/delta=eyeSocket300\(p\.xy\)/);
 assert.match(shader.fragmentShader,/#ifdef CAMPUS_DAY_LIGHT[^#]*underEye[^#]*castLids[^#]*#endif/);
 assert.match(shader.fragmentShader,/#ifdef CAMPUS_DAY_LIGHT[^#]*eyeSky[^#]*sunVisibility[^#]*rim=eyeSocket300\(skinPoint\.xy\)[^#]*#endif/);
 const orbit=shader.fragmentShader.match(/vec2 eyeSocket300\([^}]*\}/)[0];
 assert.doesNotMatch(orbit,/castGaze|pupilRay|cameraPosition/);
 if(role==='male'){
  // The face and white use different attributes along the entire rim.
  // Verify both copies stay together after the rest surface is reshaped.
  const point=i=>[position.getX(i),position.getY(i),position.getZ(i)].join(',');
  const rim=new Map();
  for(let i=0;i<position.count;i++)if(castSkin.getX(i))rim.set(point(i),i);
  const sides=[0,0];
  for(let i=0;i<position.count;i++){
   if(uv.getY(i)<.5)continue;
   const j=rim.get(point(i));
   if(j===undefined)continue;
   for(const attr of [body.geometry.attributes.skinIndex,body.geometry.attributes.skinWeight]){
    for(let k=0;k<4;k++)assert.equal(attr.getComponent(i,k),attr.getComponent(j,k),'socket skinning seam');
   }
   sides[Number(position.getX(i)>0)]++;
  }
  assert.equal(sides[0]+sides[1],366,'no open edges between white and face');
  assert.ok(sides.every(n=>n>160));
 }
 assert.match(shader.vertexShader,/position\/castUnit,castSkin/);
 assert.match(shader.fragmentShader,/skinPoint\.w/);
 const hands=root.getObjectByName('Hands');
 if(hands){
  assert.ok(hands.material.customProgramCacheKey().includes('cast-palms304'));
  assert.ok(hands.material.color.g>0&&hands.material.color.b>0);
  const palm={...T.ShaderLib.lambert,uniforms:{}};
  hands.material.onBeforeCompile(palm);
  assert.ok(palm.uniforms.castSkinTone.value.equals(shader.uniforms.castSkinTone.value));
  assert.match(palm.fragmentShader,/#ifdef CAMPUS_DAY_LIGHT[^#]*castSkinTone[^#]*#endif/);
 }
}

// Feed the material the engine's shader chunks. The uniforms exposed here
// must still drive the shader after changing floors.
function faceUniforms(root,role,night){
 setCharacterNight(root,night,!night);
 const body=skins(root).find(m=>m.userData.cast300===role);
 assert.ok(body,'missing body for '+role);
 for(const mesh of skins(root)){
  const material=mesh.material;
  assert.ok(material.vertexColors);
  assert.equal(Boolean(material.defines?.CAMPUS_NIGHT),night);
  assert.equal(Boolean(material.defines?.CAMPUS_SCENE_DAYLIGHT),!night);
 }
 const material=body.material;
 const {vertexShader,fragmentShader}=T.ShaderLib[material.isMeshLambertMaterial?'lambert':'basic'];
 const shader={uniforms:{},vertexShader,fragmentShader};
 material.onBeforeCompile(shader);
 for(const key of ['castInk','castLids']){
  assert.ok(shader.fragmentShader.split(key).length>=3,key+' must affect the fragment colour');
 }
 return shader;
}

// The seams inherit exactly the same pattern, normals and skinning on
// both sides, even after the body sits down or the elbow bends.
function checkGarment(body,shader){
 const {position,normal,skinIndex,skinWeight,_garment:cloth}=body.geometry.attributes;
 assert.equal(cloth.itemSize,4);
 assert.equal(cloth.count,position.count);
 assert.ok(cloth.normalized);
 assert.match(shader.vertexShader,/pattern300\s*=\s*_garment/);
 assert.match(shader.fragmentShader,/uniform300\(pattern300\)/);
 const at=(a,i)=>Array.from({length:a.itemSize},(_,k)=>a.getComponent(i,k));
 const seen=new Map();
 let joined=0;
 for(const i of vertices(body)){
  if(!cloth.getW(i))continue;
  const key=at(position,i).join(',');
  const j=seen.get(key);
  if(j===undefined){seen.set(key,i);continue;}
  for(const a of [cloth,skinIndex,skinWeight,normal,...body.geometry.morphAttributes.position]){
   assert.deepEqual(at(a,i),at(a,j),'split uniform seam at '+key);
  }
  joined++;
 }
 assert.ok(joined>50,'colour boundaries covered');
 const index=body.geometry.index;
 for(let i=0;i<index.count;i+=3){
  const group=k=>cloth.getW(index.getX(i+k))>0;
  assert.ok(group(0)===group(1)&&group(1)===group(2),'partial pattern on face or collar');
 }
}

function checkGlasses(root){
 const [body,lenses]=[skins(root).find(m=>m.userData.cast300==='glasses'),root.getObjectByName('Lenses')];
 assert.ok(lenses&&lenses.material.vertexColors);
 assert.equal(lenses.material.transparent,false,'warm lenses must obscure the eyes');
 assert.equal(lenses.material.opacity,1);
 assert.equal(lenses.material.depthWrite,true);
 assert.equal(lenses.castShadow,false);
 // Both sides of each lens follow the 16-segment rim in the selected model.
 assert.equal(lenses.geometry.index.count / 3,2 * 2 * 16,'16 triangles per lens face');
 const {vertexShader,fragmentShader}=T.ShaderLib[lenses.material.isMeshLambertMaterial?'lambert':'basic'];
 const pane={uniforms:{},vertexShader,fragmentShader};
 lenses.material.onBeforeCompile(pane);
 assert.match(pane.vertexShader,/paneUV\s*=\s*uv/);
 assert.match(pane.fragmentShader,/#ifdef CAMPUS_DAY_LIGHT[^#]*paneLight[^#]*#endif/,'reflections only in daylight');
 // The lenses share vertex buffers with the face. Inspect only the vertices
 // referenced by each separate draw call, on each side of the face.
 for(const side of [-1,1]){
  const white=new T.Box3(),black=new T.Box3(),glass=new T.Box3(),p=new T.Vector3(),rgb=new T.Vector3();
  const paneBounds=new T.Box2(),coord=new T.Vector2();
  for(const mesh of [body,lenses]){
   const {position,color,uv,skinIndex}=mesh.geometry.attributes;
   for(const i of vertices(mesh)){
    p.fromBufferAttribute(position,i);
    if(side*p.x<=0||mesh===body&&uv.getY(i)<.5)continue;
    assert.match(mesh.skeleton.bones[skinIndex.getX(i)].name,/Head$/);
    rgb.fromBufferAttribute(color,i);
    if(mesh===lenses){
     glass.expandByPoint(p);
     paneBounds.expandByPoint(coord.fromBufferAttribute(uv,i));
     assert.ok(Math.min(rgb.x,rgb.y,rgb.z)>.60,'neutral base for indoor lenses');
     continue;
    }
    if(Math.min(rgb.x,rgb.y,rgb.z)>.65)white.expandByPoint(p);
    if(Math.max(rgb.x,rgb.y,rgb.z)<.05)black.expandByPoint(p);
   }
  }
  assert.ok(!white.isEmpty()&&!black.isEmpty()&&!glass.isEmpty());
  paneBounds.getSize(coord);
  assert.ok(coord.x>.95&&coord.y>.95,'each lens needs its own reflection coordinates');
  const size=white.getSize(p);
  assert.ok(size.x>.02&&size.x<.10&&size.y>.02&&size.z>.01,'small convex white eye');
  assert.ok(black.getSize(rgb).x>0&&rgb.x<size.x*.6,'small black pupil');
  black.getCenter(p);
  assert.ok(p.x>white.min.x&&p.x<white.max.x&&p.y>white.min.y&&p.y<white.max.y);
  assert.ok(p.x>glass.min.x&&p.x<glass.max.x&&p.y>glass.min.y&&p.y<glass.max.y&&p.z<glass.min.z,'pupil behind lens');
 }
}

// Look down the viewing line from either side of the actual GLB. Keeping
// the pupil on the front cap would put it at the rim in the oblique view.
function checkInsetEyes(root,role,shader){
 const body=skins(root).find(m=>m.userData.cast300===role);
 const {position,skinIndex,skinWeight,uv}=body.geometry.attributes;
 const unit=shader.uniforms.castUnit.value;
 const anchor=shader.vertexShader.match(/vec3 center=vec3\(([\d.]+)\*sign\(position.x\),([\d.]+),([\d.]+)\);/);
 assert.ok(anchor,'fixed head-space coordinates');
 const [x,y,z]=anchor.slice(1).map(Number);
 assert.match(shader.vertexShader,/pupilRay300=insetPupil350\(modelViewMatrix\*bindMatrixInverse\*boneMatX\*bindMatrix,point,center,castUnit\)/);
 assert.match(shader.vertexShader,/eyelidY300=point.y-center.y/);
 assert.doesNotMatch(shader.vertexShader,/castGaze|cameraPosition|\btime\b/);
 assert.ok(!('castGaze' in shader.uniforms));
 for(const side of [-1,1]){
  const points=[];
  for(const i of vertices(body)){
   if(uv.getY(i)<=.5||position.getX(i)*side<=0)continue;
   assert.match(body.skeleton.bones[skinIndex.getX(i)].name,/Head$/);
   assert.ok(skinWeight.getX(i)>.999);
   points.push(new T.Vector3().fromBufferAttribute(position,i).divideScalar(unit));
  }
  const center=new T.Vector3(side*x,y,z);
  const box=new T.Box3().setFromPoints(points);
  assert.ok(box.containsPoint(center)&&box.max.z-z>10,role+' pupil must be behind the white');
  if(role==='glasses')continue; // Opaque lenses cover the small eyes.
  for(const yaw of [0,side*Math.PI/4]){
   const right=new T.Vector3(Math.cos(yaw),0,-Math.sin(yaw));
   const offsets=points.map(p=>p.dot(right)-center.dot(right));
   const lo=Math.min(...offsets),hi=Math.max(...offsets);
   assert.ok(Math.abs((hi+lo)/2)<.15*(hi-lo),role+' pupil off center at '+yaw);
  }
 }
}

for(const variant of ['boy','girl','glasses','ponytail'])test(variant+' cast: uniform, hands, fixed pupils and face effects across floors',async()=>{
 const source=await loadGLB(new URL('../dist/assets/models/'+STUDENT_ASSETS[variant].file+'.glb',import.meta.url));
 const actor=createRiggedStudent(source,{variant,seated:true}),root=source.scene;
 const page=new T.Group(),world=new T.Group();
 world.position.set(-2,0,4);world.rotation.y=.83;world.add(actor.group,page);
 let frame=0;
 function settle(){for(let i=0;i<24;i++)actor.update(++frame/30);world.updateMatrixWorld(true);}
 try{
  const day=faceUniforms(root,variant,false);
  function checkPupil(shader){
   checkInsetEyes(root,variant,shader);
   assert.match(shader.fragmentShader,/length\(pupilRay300\)/);
  }
  checkPupil(day);
  if(variant==='glasses')checkGlasses(root);
  const body=skins(root).find(m=>m.userData.cast300===variant);
  checkComplexion(root,variant,day);
  checkGarment(body,day);
  const jacket=body.morphTargetDictionary?.SeatedJacket;
  const delta=body.geometry.morphAttributes.position?.[jacket];
  assert.ok(delta&&body.geometry.morphTargetsRelative);
  assert.ok(delta.array.every(Number.isFinite)&&delta.array.some(v=>Math.abs(v)>.005),'jacket actually folds');
  const fixed=()=>assert.deepEqual(actor.diagnostics().eyes.gaze,[0,0]);
  page.position.set(-.26,.89,.76);actor.setStudyBook(page);actor.setMotion({seated:true});actor.setMood('reading');settle();
  assert.ok(body.morphTargetInfluences[jacket]>.95);
  fixed();
  page.position.x=.26;settle();fixed();
  actor.setMood('writing');settle();fixed();
  assert.ok(actor.group.getObjectByName('held-writing-pencil').visible);
  const pose=actor.head.getWorldQuaternion(new T.Quaternion());
  actor.setMood('riding');
  actor.setMotion({seatSurface:'bus-seat',seated:true,lookYaw:.62,lookPitch:.1});settle();fixed();
  assert.ok(pose.angleTo(actor.head.getWorldQuaternion(new T.Quaternion()))>.3,'head turns freely');
  validatePose(root);
  actor.setMood('resting');actor.setMotion({seated:false,speed:1.2});settle();
  fixed();assert.ok(body.morphTargetInfluences[jacket]<.01,'standing releases jacket');
  validatePose(root);
  const night=faceUniforms(root,variant,true);checkPupil(night);
  if(variant==='glasses')checkGlasses(root);
  actor.setMotion({seated:false,speed:0,inkLeft:2,stunLeft:2});settle();
  assert.ok(night.uniforms.castInk.value>.99&&night.uniforms.castLids.value>.99);
  const restored=faceUniforms(root,variant,false);
  assert.ok(restored.uniforms.castInk.value>.99&&restored.uniforms.castLids.value>.99);
  actor.setMotion({seated:false,inkLeft:0,stunLeft:0});settle();
  assert.ok(restored.uniforms.castInk.value<.01&&restored.uniforms.castLids.value<.01);
 }finally{actor.dispose();}
});

test('both teacher GLBs keep weighted palms, posed vertices and individual face states',async t=>{
 // Use the actual loading paths, replacing just the browser file transport.
 t.mock.method(GLTFLoader.prototype,'loadAsync',loadGLB);
 const actor=await loadTeacherModel();
 try{
  const skin=mountDoubao(actor.group,undefined,actor.alignAppearance);
  const roots={male:actor.group.children[0],doubao:await skin.prepare()};
  let tick=0;
  for(const [appearance,root] of Object.entries(roots)){
   function pose(phase,inkLeft=0){
    const teacher={appearance,variant:'male',phase,inkLeft,speed:phase==='watching'?1.2:0};
    for(let i=0;i<24;i++){actor.update(++tick/30,teacher);skin({teacher},1/30);}
    assert.ok(root.visible);
   }
   const day=faceUniforms(root,appearance,false);
   checkComplexion(root,appearance,day);
   pose('watching');validatePose(root);
   pose('board');validatePose(root);
   const night=faceUniforms(root,appearance,true);
   pose('stunned',2);
   assert.ok(night.uniforms.castInk.value>.99&&night.uniforms.castLids.value>.99);
   faceUniforms(root,appearance,false);pose('watching');
   assert.ok(day.uniforms.castInk.value<.01&&day.uniforms.castLids.value<.01);
  }
 }finally{actor.dispose();}
});

// The imported rigs have different bind dimensions. Compare actual visible
// silhouettes, not bone scales or the unused vertices outside the index.
test('four students share a hand silhouette range and keep their palm size across poses',async()=>{
 const widths=[],lengths=[],point=new T.Vector3();
 for(const [variant,{file}] of Object.entries(STUDENT_ASSETS)){
  const source=await loadGLB(new URL('../dist/assets/models/'+file+'.glb',import.meta.url));
  const actor=createRiggedStudent(source,{variant,seated:false});
  let time=0;
  const pose=(mood,state)=>{
   actor.setMood(mood);actor.setMotion(state);
   for(let frame=0;frame<30;frame++)actor.update(time+=1/30);
   actor.group.updateMatrixWorld(true);
  };
  const span=side=>actor.bones[side+'Hand'].getWorldPosition(new T.Vector3())
   .distanceTo(actor.bones[side+'HandMiddle1'].getWorldPosition(new T.Vector3()));
  try{
   pose('resting',{seated:false,carrying:false,speed:0});
   const body=new T.Box3(),hands={Left:new T.Box3(),Right:new T.Box3()};
   for(const mesh of skins(source.scene)){
    mesh.skeleton.update();
    const {skinIndex,skinWeight}=mesh.geometry.attributes;
    for(const i of vertices(mesh)){
     mesh.getVertexPosition(i,point).applyMatrix4(mesh.matrixWorld);
     body.expandByPoint(point);
     if(mesh.name!=='Hands')continue;
     const weights={Left:0,Right:0};
     for(let j=0;j<4;j++){
      const name=mesh.skeleton.bones[skinIndex.getComponent(i,j)].name;
      const side=name.match(/(Left|Right)Hand/)?.[1];
      if(side)weights[side]+=skinWeight.getComponent(i,j);
     }
     for(const side of Object.keys(hands))if(weights[side]>=.5)hands[side].expandByPoint(point);
    }
   }
   const height=body.max.y-body.min.y;
   const idle={Left:span('Left'),Right:span('Right')};
   for(const [side,box] of Object.entries(hands)){
    const size=box.getSize(new T.Vector3());
    const width=size.x/height,length=size.y/height;
    assert.ok(width>.05&&width<.064,variant+' '+side+' hand width '+width);
    assert.ok(length>.098&&length<.116,variant+' '+side+' hand length '+length);
    widths.push(width);lengths.push(length);
   }
   for(const [mood,state] of [
    ['resting',{seated:false,speed:1.5}],
    ['writing',{seated:true,speed:0}],
    ['drink',{seated:true,carrying:true,heldAction:'drink'}]
   ]){
    pose(mood,state);
    for(const side of Object.keys(idle))
     assert.ok(Math.abs(idle[side]-span(side))<.0001,variant+' '+side+' palm changed size in '+mood);
   }
  }finally{actor.dispose();}
 }
 assert.ok(Math.max(...widths)-Math.min(...widths)<.007,'inconsistent hand widths');
 assert.ok(Math.max(...lengths)-Math.min(...lengths)<.009,'inconsistent hand lengths');
});

// Measure roll around the actual forearm relative to each skeleton's bind pose.
function armMeter(actor,side,joint='Hand'){
 const rig=skins(actor.group)[0].skeleton;
 const bind=bone=>new T.Quaternion().setFromRotationMatrix(new T.Matrix4().extractRotation(
    rig.boneInverses[rig.bones.indexOf(bone)].clone().invert()));
 const wrist=actor.bones[side+joint],axis=wrist.position.clone().normalize();
 const inverse=bind(wrist).invert().multiply(bind(wrist.parent));
 return ()=>{
  const q=wrist.quaternion.clone().multiply(inverse);
  const roll=2*Math.atan2(Math.abs(axis.dot(new T.Vector3(q.x,q.y,q.z))),Math.abs(q.w));
  const bend=axis.angleTo(axis.clone().applyQuaternion(q));
  return {roll,bend};
 };
}

test('active teacher: chalk points into the slate in both passes and wrist stays aligned through release',async t=>{
 t.mock.method(GLTFLoader.prototype,'loadAsync',loadGLB);
 const actor=await loadTeacherModel();
 const meter=armMeter(actor,'Right');
 const view=new T.PerspectiveCamera(55,1.7,.01,40),parent=new T.Group(),palm=new T.Group(),prop=new T.Group();
 parent.add(palm);palm.add(prop);prop.scale.set(.007,.073,.007);prop.rotation.z=.8;
 prop.position.set(-.032,.093,.075);parent.rotation.y=.34;
 const dir=o=>new T.Vector3().setFromMatrixColumn(o.matrixWorld,1).normalize();
 const board={bottom:1,top:3,z:.623,left:-3,right:3};
 view.position.set(0,2.23,-.65);view.rotation.set(-.19,Math.PI,0,'YXZ');view.updateMatrixWorld();
 try{
  const shader=faceUniforms(actor.group.children[0],'male',false);
  checkInsetEyes(actor.group.children[0],'male',shader);
  assert.match(shader.fragmentShader,/abs\(pupilRay300\)\/vec2\(13.8,28.45\)/);
  for(let i=0;i<96;i++){
   actor.update(i/60,{speed:0,phase:'board',board});
   const tip=actor.chalk.localToWorld(new T.Vector3(0,.055,0));
   const axis=dir(actor.chalk);
   assert.ok(axis.z>.79&&Math.abs(axis.y)<.28,'chalk must lean into the slate');
   assert.ok(tip.distanceTo(chalkStroke(i/60,board,0).tip)<.001);
   palm.quaternion.copy(actor.getHand('right').getWorldQuaternion(new T.Quaternion()));
   alignChalkInView(palm,prop,actor.chalk,view);
   assert.ok(dir(prop).dot(axis)>.99999,'viewmodel shaft diverged from the teacher');
   const {roll,bend}=meter();
   assert.ok(roll<1.32&&bend<1.16,'board wrist over-rotated');
  }
  for(let i=1;i<=60;i++){
   actor.castChalk(i/60);
   actor.update(2+i/60,{speed:0,phase:'watching'});
   assert.ok(meter().bend<.5,'release folded the throwing wrist');
  }
 }finally{actor.dispose();}
});

test('all four students keep the walk within the idle arm span and release both wrists on sitting down',async()=>{
 for(const [variant,{file}] of Object.entries(STUDENT_ASSETS)){
  const source=await loadGLB(new URL('../dist/assets/models/'+file+'.glb',import.meta.url));
  const actor=createRiggedStudent(source,{variant,seated:false,seed:0});
  try{
   const measure=['Left','Right'].map(side=>armMeter(actor,side));
   const x=side=>actor.bones[side+'Hand'].getWorldPosition(new T.Vector3()).x;
   actor.setMood('resting');actor.setMotion({seated:false,speed:0});actor.update(0);
   const idle={Left:x('Left'),Right:x('Right')};
   actor.setMotion({speed:1.8});
   for(let i=1;i<=68;i++){
    actor.update(i/60);
    for(const side of Object.keys(idle))assert.ok(Math.abs(x(side)-idle[side])<.028,variant+' arm spread');
   }
   actor.setMotion({speed:0,restraint:'carried'});
   for(let i=69;i<=100;i++)actor.update(i/60);
   const restDesk={top:.875,wristZ:.406,spread:.26975};
   for(const writing of [false,true]){
    actor.setMood(writing?'writing':'listening');
    actor.setMotion({seated:true,restraint:'free',restDesk,penWriting:writing,heldAction:writing?'pen':null});
    for(let i=0;i<61;i++){
     actor.update((101+(writing?61:0)+i)/60);
     assert.equal(actor.diagnostics().capture.weight,0);
     for(const arm of measure){
      const {roll,bend}=arm();
      assert.ok(roll<.85&&bend<1.17,variant+' wrist '+[roll,bend]);
     }
    }
   }
   // Track all three joints. A stable hand tip alone can hide a full
   // twist of the forearm skin during continuous capture and release.
   const arms=['Left','Right'].map(side=>{
    const at=part=>actor.bones[side+part].getWorldPosition(new T.Vector3());
    const chain=['Arm','ForeArm','Hand'].map(part=>actor.bones[side+part]);
    const rotations=()=>chain.map(b=>b.getWorldQuaternion(new T.Quaternion()));
    const forearmRoll=armMeter(actor,side,'ForeArm'),wristRoll=armMeter(actor,side);
    let previous;
    return first=>{
     assert.ok(forearmRoll().roll<1.05&&wristRoll().roll<1.2,variant+' '+side+' axial twist');
     const current=rotations();
     if(!first)current.forEach((q,j)=>assert.ok(q.angleTo(previous[j])<.62,variant+' '+chain[j].name+' flipped'));
     previous=current;
     const palm=at('HandMiddle1').sub(at('Hand'));
     assert.ok(palm.angleTo(at('Hand').sub(at('ForeArm')))<1.05,variant+' '+side+' folded wrist');
    };
   });
   actor.setMood('resting');
   let time=4;
   for(const restraint of ['carried','bound','free']){
    actor.setMotion({restraint,seated:false,penWriting:false,speed:0});
    for(let frame=0;frame<130;frame++){
     actor.update(time+=1/60);
     for(const check of arms)check(frame===0&&restraint==='carried');
    }
   }
  }finally{actor.dispose();}
 }
});

for(const variant of ['male','boy','glasses','girl','ponytail'])test(variant+': weighted corrective bones follow the final pose without moving hands or feet',async t=>{
 const teacher=variant==='male';
 t.mock.method(GLTFLoader.prototype,'loadAsync',loadGLB);
 const actor=teacher?await loadTeacherModel():createRiggedStudent(
  await loadGLB(new URL('../dist/assets/models/'+STUDENT_ASSETS[variant].file+'.glb',import.meta.url)),
  {variant,seated:false,seed:0});
 try{
  const body=skins(actor.group).find(m=>m.userData.cast300===variant);
  const rig=body.skeleton,{skinWeight,skinIndex}=body.geometry.attributes;
  const weighted=new Set();
  for(const i of vertices(body)){
   for(let j=0;j<4;j++)if(skinWeight.getComponent(i,j)>.01)weighted.add(rig.bones[skinIndex.getComponent(i,j)]);
  }
  const bind=bone=>new T.Quaternion().setFromRotationMatrix(new T.Matrix4().extractRotation(
   rig.boneInverses[rig.bones.indexOf(bone)].clone().invert()));
  const checks=['Left','Right'].map(side=>{
   const b=actor.bones,fore=b[side+'ForeArm'],hand=b[side+'Hand'],twist=b[side+'ForeArmTwist'];
   const shin=b[side+'Leg'],foot=b[side+'Foot'],knee=b[side+'KneeSupport'];
   assert.ok(hand.parent===fore&&foot.parent===shin);
   assert.ok(twist?.parent===fore&&weighted.has(twist));
   assert.ok(twist.position.distanceTo(hand.position.clone().multiplyScalar(.48))<1e-5);
   if(!teacher)assert.ok(knee?.parent===shin&&weighted.has(knee)&&knee.position.length()<1e-6);
   const wristInverse=bind(hand).invert().multiply(bind(fore));
   const rest=bind(shin.parent).invert().multiply(bind(shin));
   const axis=hand.position.clone().normalize();
   return ()=>{
    const q=hand.quaternion.clone().multiply(wristInverse);
    const roll=2*Math.atan2(Math.sign(q.w)*axis.dot(new T.Vector3(q.x,q.y,q.z)),Math.abs(q.w));
    assert.ok(twist.quaternion.angleTo(new T.Quaternion().setFromAxisAngle(axis,.68*roll))<1e-4);
    if(!teacher){
     const delta=shin.quaternion.clone().invert().multiply(rest).normalize();
     const flex=variant==='ponytail'?1-T.MathUtils.smoothstep(Math.abs(delta.w),Math.cos(68*Math.PI/180),.5):0;
     const expected=new T.Quaternion().slerp(delta,.5+.27*flex);
     assert.ok(knee.quaternion.angleTo(expected)<1e-4);
    }
    return Math.abs(roll);
   };
  });
  let maxRoll=0;
  for(let i=0;i<(teacher?90:120);i++){
   const walking=i<30,writing=i>=60&&i<90;
   const motion={speed:walking?1.8:0,seated:!walking,onBed:i>=90,phase:writing?'board':'watching',
    board:{bottom:1,top:3,z:.623,left:-3,right:3},restDesk:{top:.875,wristZ:.406,spread:.26975},
    penWriting:writing,heldAction:writing?'pen':null};
   if(!teacher){
    actor.setMotion(motion);
    actor.setMood(writing?'writing':'resting');
   }
   actor.update(i/60,motion);
   if(teacher&&i>=30&&!writing)actor.gripNeck(new T.Vector3(.18,1.45,.46),true);
   for(const check of checks)maxRoll=Math.max(maxRoll,check());
   if(i%30===29)validatePose(actor.group);
  }
  assert.ok(maxRoll>.1,'test must include a turning wrist');
 }finally{actor.dispose();}
});
