import {createObserverSnackPose,isSnack} from './snack-motion196.js?v=campus-117&rev=196';
import {fitRestingHands} from './student-rest-hands184.js?v=campus-284&rev=284';
import {useStudentHandSkin,useTeacherWristSkin} from './first-person-skin112.js?v=campus-281&rev=281';
import {fitUniform} from './uniform-detail102.js?v=campus-284&rev=284';
import {servingTemplate} from './hotpot-grips206.js?v=campus-206&rev=206';
import {servingFrames} from './serving-pose206.js?v=campus-206&rev=206';
import {setHeldDish} from './hotpot-food94.js?v=campus-94&rev=206';
import {createStudentSize} from './student-size73.js?v=campus-283&rev=283';
import {createFacialEffects} from './facial-effects64.js?v=campus-284&rev=284';
import {requireModelBudget} from './model-budget64.js';
import {WRITING_PROPS} from './writing-props58.js?v=campus-83';
import {WRITING_GRIPS,PAGE_GRIPS} from './writing-grips58.js?v=campus-83&rev=200';
import {THIRD_PALM_PROFILES} from './third-palm-profiles55.js?v=campus-83';
import {createStudentHandMotion,createFingerRig,handFrame} from './hand-motion.js?v=campus-284&rev=284';
import {createCapturePose} from './capture-poses.js?v=campus-83';
import {createToiletSeatPose} from './toilet-seat78.js?v=campus-284&rev=284';
import {createCoachPassengerPose} from './coach-passenger87.js?v=campus-284&rev=284';
import {createBedPose} from './bed-pose78.js?v=campus-284&rev=284';
import {createMapActivityPose} from './map-activity-pose77.js?v=campus-284&rev=284';
import * as T from './vendor/three.module.js';
import {createDeskItem,setWasteModel,wastePoseKind,showWasteInGrip,THROWABLE_ITEM_KINDS,FOOD_ITEM_KINDS} from './game-actors.js?v=campus-284&rev=284';
import {propContact} from './prop-assets.js?v=campus-83';
import {CampusModelLoader as GLTFLoader} from './model-delivery93.js?v=campus-270&rev=270';
import {useCharacterBaseColor} from './character-materials.js?v=campus-284&rev=284';
import {createCrawlPose} from './crawl-pose.js?v=campus-284&rev=284';
import {createStudentGestures} from './student-gestures.js?v=campus-284&rev=284';
import {createSeatedHandClearance} from './seated-hand-clearance.js?v=campus-249&rev=249';
import {createWalkingArmPose} from './walking-arm-pose.js?v=campus-270&rev=270';
import {createSchoolPen,SCHOOL_PEN,createPenFingerContact,penTwirlQuaternion} from './pen-motion.js?v=campus-117&rev=191';
import {createStudentFaceShape} from './student-face-shape75.js?v=campus-284&rev=284';
import {createStudentEyes} from './student-eyes56.js?v=campus-284&rev=284';
import {createStudyBook,writingPageY} from './study-book58.js?v=campus-281&rev=281';
import {normalWalkCycleRate} from './movement55.js?v=campus-283&rev=283';
import {writingStroke,thirdPersonPenTime} from './study-motion64.js?v=campus-280&rev=280';
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
export const STUDENT_ASSETS=Object.freeze({
 boy:Object.freeze({file:'student-boy-v4',contact:'boy'}),
 girl:Object.freeze({file:'student-girl-v4',contact:'girl'}),
 glasses:Object.freeze({file:'student-glasses-v2',contact:'boy'}),
 ponytail:Object.freeze({file:'student-ponytail-v1',contact:'girl'})
});
// Resting gaze above an upright book, fitted to each rig’s brow and glasses.
const readingPitch={boy:.22,girl:.26,glasses:.24,ponytail:.27};
export function normalizeStudentVariant(value,{glasses=false}={}){
 if(glasses&&(value===undefined||value==='boy'))return 'glasses';
 return Object.hasOwn(STUDENT_ASSETS,value)?value:'boy';
}
// Surface anchors measured from the authored Snack/throw pose: the midpoint of
// the old prop's closest surfaces to the actual skinned index and thumb tips.
// Moving the replacement around that anchor preserves the original grip while
// keeping its proportions, hand animation and wrist orientation unchanged.
const heldSurface={
 boy:{snack:[-.05518,.07367,.03026],drink:[-.02955,.06281,.02890],burger:[-.05521,.05100,.05354],ink:[-.02026,.04977,.03294]},
 girl:{snack:[-.05740,.01915,.03099],drink:[-.03418,.01742,.02794],burger:[-.06268,.02983,.05301],ink:[-.02751,.01201,.03941]}
};
// Fixed hand-space contacts fitted against the new imported index/thumb skin,
// retaining the prop's real dimensions. Source measurements and residuals live
// in art-source/characters40/runtime/grip-fit.json, not in a per-frame solver.
const metricGrip={
 boy:{snack:[[.066182,.157397,-.107051],.3],drink:[[.053703,.116425,-.094486],0],burger:[[.003264,.135440,-.113577],0],ink:[[.039499,.116713,-.085633],0]},
 girl:{snack:[[.078095,.133082,-.096877],-.6],drink:[[.063957,.086544,-.073317],0],burger:[[.114134,.094834,-.099207],0],ink:[[.060694,.106770,-.066941],0]},
 glasses:{snack:[[.052249,.112558,-.091754],0],drink:[[.060168,.078741,-.060639],0],burger:[[.039447,.055429,-.060556],0],ink:[[.052156,.093239,-.056775],0]},
 ponytail:{snack:[[.073171,.117963,-.090958],-.6],drink:[[.036152,.067442,-.066014],0],burger:[[.028923,.096505,-.083670],0],ink:[[.036282,.083803,-.050635],0]}
};
const metricSmallGrip={
 boy:{smoke:[[.070452,.138667,-.090442],0],flash:[[.076819,.108710,-.101287],0],phone:[[.065590,.108071,-.116576],.45]},
 girl:{smoke:[[.064968,.061000,-.074039],0],flash:[[.059902,.058719,-.067953],0],phone:[[.045670,.117387,-.081249],-.6]},
 glasses:{smoke:[[.060446,.061000,-.061745],0],flash:[[.053070,.058786,-.069772],0],phone:[[.034405,.075000,-.088908],0]},
 ponytail:{smoke:[[.037172,.061000,-.066628],0],flash:[[.042740,.063494,-.059682],0],phone:[[.032615,.101093,-.075035],-.6]}
};
// Each writing grip is fitted to the imported thumb/index skin, then the
// unchanged pencil is aimed at the sloped page. These only apply alongside
// the matching authored writing pose, never to the older flat-palm clips.
const metricWritingPencil={
 boy:{position:[-.07466496,.14386362,-.07507658],quaternion:[.15971176,-.68762509,-.67741954,-.20680099]},
 girl:{position:[0.00357238,0.10551309,-0.10905607],quaternion:[-.62278070,.31417243,.64358707,.31501677]},
 glasses:{position:[0.00732372,0.14586900,-0.10130272],quaternion:[-.60746472,.33025672,.64622399,.32297318]},
 ponytail:{position:[-.01952132,.11594614,-.09114515],quaternion:[-.58624631,.32258945,.69039004,.27497802]}
};
// Fitted against actual skinned index/thumb surfaces. Metre-space transforms
// for the shipping four rigs; no mesh scaling or animation changes.
const novelMetricGrip={"boy":{"banana":[[0.025703,0.153425,-0.094486],[0,3.841593,-1.75]],"bananaPeel":[[0.070452,0.132667,-0.090442],[0,2.791593,0]],"garlic":[[0.070499,0.153713,-0.119633],[-0.847,0.714593,-0.022]],"gum":[[0.084499,0.145713,-0.100633],[0.7,2.374593,-1.4]],"lunch":[[-0.024736,0.16544,-0.083577],[-0.88,3.141593,0.135]],"pen":[[0.065499,0.135713,-0.115633],[0.61,1.133593,0]]},"girl":{"banana":[[0.069957,0.116544,-0.065317],[1.333,3.141593,0.18]],"bananaPeel":[[0.056968,0.102,-0.119039],[-0.7,2.441593,0]],"garlic":[[0.075694,0.12577,-0.076941],[0.62,2.069593,0]],"gum":[[0.082694,0.12277,-0.066941],[-0.588,2.441593,0.722]],"lunch":[[0.122134,0.125834,-0.129207],[0.745,2.261593,0]],"pen":[[0.060694,0.11877,-0.103941],[1.43,2.566593,0.88]]},"glasses":{"banana":[[0.030168,0.108741,-0.084639],[0.53,3.141593,0.112]],"bananaPeel":[[0.060446,0.091,-0.091745],[-0.09,2.441593,-0.52]],"garlic":[[0.082156,0.108239,-0.099775],[-1.58,3.141593,1.4]],"gum":[[0.052156,0.123239,-0.086775],[-1.05,3.311593,-0.113]],"lunch":[[0.022447,0.115429,-0.061556],[-1.422,2.463593,0]],"pen":[[0.111156,0.078239,-0.082775],[-0.619,3.311593,-0.876]]},"ponytail":{"banana":[[0.036152,0.096442,-0.096014],[-0.915,2.441593,0]],"bananaPeel":[[0.037172,0.091,-0.091628],[-0.7,2.441593,0]],"garlic":[[0.067282,0.113803,-0.080635],[-0.7,2.530593,0.022]],"gum":[[0.066282,0.113803,-0.080635],[-0.722,2.351593,-0.7]],"lunch":[[0.028923,0.081505,-0.11767],[0.022,3.141593,0.678]],"pen":[[0.072282,0.060803,-0.052635],[-0.628,2.000593,0]]}};
function fitHeldSurface(prop,kind,variant,metric=false){
 if(kind==='chips'||kind==='noodles'){
  if(metric&&prop.userData.printedAsset){
   // Pinch the lower part of the flexible pouch, leaving its print above the fingers.
   const [contact,tilt]=metricGrip[variant].snack;
   prop.position.fromArray(contact);prop.position.y+=.026;
   prop.rotation.set(tilt+.10,Math.PI+.90,0);
   return;
  }
  kind='snack';
 }
 const whole=metric&&prop.userData.propAsset&&THIRD_PALM_PROFILES[variant]?.[kind];if(whole){prop.position.fromArray(whole.position);prop.rotation.fromArray(whole.rotation);return;}
 const novel=metric&&novelMetricGrip[variant]?.[kind];
 if(novel&&(!['banana','garlic'].includes(kind)||prop.userData.propAsset)){prop.position.fromArray(novel[0]);prop.rotation.fromArray(novel[1]);return;}
 const calibrated=metric&&(prop.userData.contactFit?metricGrip[variant]?.[kind]:metricSmallGrip[variant]?.[kind]);
 if(calibrated){prop.position.fromArray(calibrated[0]);prop.rotation.set(calibrated[1],Math.PI,0);return;}
 const equivalent={banana:'drink',bananaPeel:'smoke',garlic:'ink',gum:'ink',lunch:'burger',pen:'ink'}[kind];
 if(metric&&equivalent){const fit=metricGrip[variant]?.[equivalent]||metricSmallGrip[variant]?.[equivalent];if(fit){prop.position.fromArray(fit[0]);prop.rotation.set(fit[1],Math.PI,0);return;}}
 const point=heldSurface[STUDENT_ASSETS[variant]?.contact||'boy'][kind];
 if(!point||!prop.userData.contactFit)return;
 const original=V(...point),replacement=propContact(prop,original);
 prop.position.add(original.sub(replacement).applyQuaternion(prop.quaternion));
}
function cloneSkin(source){
  const copy=source.clone(true),map=new Map();
  function pair(a,b){map.set(a,b);a.children.forEach((c,i)=>pair(c,b.children[i]));}pair(source,copy);
  source.traverse(o=>{if(o.isSkinnedMesh){const n=map.get(o);n.skeleton=o.skeleton.clone();n.skeleton.bones=o.skeleton.bones.map(b=>map.get(b));n.bindMatrix.copy(o.bindMatrix);n.bind(n.skeleton,n.bindMatrix);n.frustumCulled=false;}});return copy;
}
// The two tapered separations in the fringe bend the actual head mesh. Use
// the bind pose so the valleys remain joined to the hair through animation.
function sculptFringe(model){
 model.updateMatrixWorld(true);
 model.traverse(mesh=>{
  if(!mesh.isSkinnedMesh)return;
  const geometry=mesh.geometry,positions=geometry.attributes.position;
  const p=new T.Vector3(),inverse=mesh.matrixWorld.clone().invert();
  for(let i=0;i<positions.count;i++){
   p.fromBufferAttribute(positions,i).applyMatrix4(mesh.matrixWorld);
   if(p.z<-.10&&p.y>1.375){
    // Slim the raised tail and sweep the end back over one shoulder. The
    // empty gap between the tail and scalp widens toward its free tip.
    const crest=T.MathUtils.smoothstep(p.y,1.662,1.729);
    const split=-.347+.196*crest;
    const strand=(1-T.MathUtils.smoothstep(p.z,split-.014,split+.018))*T.MathUtils.smoothstep(p.y,1.375,1.43);
    if(strand){
     const travel=T.MathUtils.smoothstep(-p.z,.165,.390);
     p.x+=(.055*travel-.32*p.x)*strand;
     p.z-=.025*strand*travel;
     p.y+=strand*(.039*travel*(1-crest)-.012*crest);
     p.applyMatrix4(inverse);positions.setXYZ(i,p.x,p.y,p.z);
    }
    continue;
   }
   if(p.y<1.442||p.y>1.596||p.z<.179||Math.abs(p.x)>.14)continue;
   const t=(p.y-1.442)/.154;
   const left=-.063+.023*t,right=.070-.018*t;
   const distance=Math.min(Math.abs(p.x-left),Math.abs(p.x-right));
   const width=.024*(1-t)+.005;
   const cut=1-T.MathUtils.smoothstep(distance,0,width);
   if(!cut)continue;
   p.z-=.016*(1-t)*cut;p.y+=.006*cut*(1-t)*(1-t);
   p.applyMatrix4(inverse);positions.setXYZ(i,p.x,p.y,p.z);
  }
  positions.needsUpdate=true;geometry.computeBoundingSphere();
 });
}
// Shape the existing forelock and crown in bind space, once for all instances.
function sculptSweptHair(model){
 const smooth=T.MathUtils.smoothstep;
 function contour(p){
  const {x,y,z}=p;
  const crown=smooth(y,1.559,1.650);
  const front=smooth(z,.10,.29);
  // The front edge sits just outside the forehead. Bring the overshooting
  // corner in as well as the tip, so the short cut reads from the side.
  const corner=1-smooth(x,-.20,-.06);
  // Bring the square overhang in over the temple and soften its
  // leading corner. Move the existing vertices and their tangent frame.
  p.z-=crown*front*(.065+.068*corner);
  p.y+=.013*crown*front*(1-smooth(Math.abs(x),.08,.20));
  p.x-=crown*(Math.sign(x)*Math.max(0,Math.abs(x)-.166)*.65);
  p.y-=.024*smooth(y,1.66,1.795)+.013*crown*front*(1-smooth(x,-.15,.10));
  return p;
 }
 model.updateMatrixWorld(true);
 model.traverse(mesh=>{
  if(!mesh.isSkinnedMesh)return;
  const g=mesh.geometry,{position:pos,normal}=g.attributes,rest=mesh.matrixWorld;
  const inv=rest.clone().invert(),intoHead=new T.Matrix3().getNormalMatrix(rest),outOfHead=new T.Matrix3().getNormalMatrix(inv);
  const p=new T.Vector3(),next=new T.Vector3(),n=new T.Vector3(),u=new T.Vector3(),v=new T.Vector3();
  for(let i=0;i<pos.count;i++){
   p.fromBufferAttribute(pos,i).applyMatrix4(rest);
   if(p.y<=1.559)continue;
   contour(next.copy(p));
   if(normal){
    n.fromBufferAttribute(normal,i).applyMatrix3(intoHead).normalize();
    u.set(0,1,0);if(Math.abs(n.y)>.9)u.set(0,0,1);
    u.cross(n).normalize();v.crossVectors(n,u);
    contour(u.multiplyScalar(.0005).add(p)).sub(next);
    contour(v.multiplyScalar(.0005).add(p)).sub(next);
    n.crossVectors(u,v).applyMatrix3(outOfHead).normalize();
    normal.setXYZ(i,n.x,n.y,n.z);
   }
   next.applyMatrix4(inv);pos.setXYZ(i,next.x,next.y,next.z);
  }
  pos.needsUpdate=true;if(normal)normal.needsUpdate=true;g.computeBoundingBox();g.computeBoundingSphere();
 });
}
// The barrette is shared by every purple-haired student, including their night material.
let barretteTexture;
function loadBarrette(){
 if(!barretteTexture)barretteTexture=new T.TextureLoader().loadAsync(new URL('./assets/materials/student-bob-barrette251.webp',import.meta.url).href).then(map=>{
  map.colorSpace=T.SRGBColorSpace;return map;
 }).catch(()=>{barretteTexture=null;return null;});
 return barretteTexture;
}
export async function loadStudentAssets({corridorEntry=false}={}){
 const loader=new GLTFLoader(),sources={},pending=new Map();
 const handManager=new T.LoadingManager().setURLModifier(url=>url.endsWith('/shared-91f9bbacccfcbac153d1.jpg')?
   new URL('./assets/materials/teacher-hands259.webp',import.meta.url).href:url);
 const handLoader=new GLTFLoader(handManager);
 async function load(file){
  const source=file.startsWith('teacher-hand-')?handLoader:loader;
  const model=await source.loadAsync(new URL(`./assets/models/${file}.glb?v=mesh-64`,import.meta.url).href);
  requireModelBudget(model,file);return model;
 }
 function prepare(variant){
  if(sources[variant])return Promise.resolve(sources[variant]);
  if(!pending.has(variant)){
   const job=Promise.all([load(STUDENT_ASSETS[variant].file),variant==='girl'?loadBarrette():null]).then(([model,barrette])=>{
    model.barrette=barrette;
    if(variant==='ponytail')sculptFringe(model.scene);
    if(variant==='boy')sculptSweptHair(model.scene);
    fitUniform(model.scene,variant);sources[variant]=model;return model;
   }).finally(()=>pending.delete(variant));
   pending.set(variant,job);
  }
  return pending.get(variant);
 }
 const variants=Object.keys(STUDENT_ASSETS);
 const [hands]=await Promise.all([
  Promise.all(['ponytail-hand-left-v2','ponytail-hand-right-v2','teacher-hand-left-v1','teacher-hand-right-v1'].map(load)),
  Promise.all((corridorEntry?[]:variants).map(prepare))
 ]);
 return {prepare,has:variant=>Boolean(sources[variant]),prepareAll:()=>Promise.all(variants.map(prepare)),
 createStudent:(options={})=>{const variant=normalizeStudentVariant(options.variant,options),source=sources[variant];return createRiggedStudent({scene:cloneSkin(source.scene),animations:source.animations},{...options,variant,barrette:source.barrette,metric:true,motionProfile:source.parser.json.asset.extras.characters40,asset:STUDENT_ASSETS[variant].file});},createHand:(side,scale)=>createRiggedPalm(hands[side<0?0:1],side,scale),createTeacherHand:(side,scale)=>{const hand=createRiggedPalm(hands[side<0?2:3],side,scale,'teacher');hand.group.userData.characterRole='teacher';hand.group.userData.asset=side<0?'teacher-hand-left-v1':'teacher-hand-right-v1';return hand;}};
}
export function createRiggedStudent(gltf,{seated=true,seed=0,passengerSeed=seed,variant='boy',glasses=false,metric=gltf.parser?.json?.asset?.extras?.characters40?.normalized===true,motionProfile=gltf.parser?.json?.asset?.extras?.characters40||{},asset=null,referenceShape=true,barrette=null}={}){
 variant=normalizeStudentVariant(variant,{glasses});glasses=variant==='glasses';
 const group=new T.Group();group.name=`student-${variant}-tripo`;group.userData.character=variant;group.userData.asset=asset||(metric?STUDENT_ASSETS[variant].file:glasses?'student-glasses-v1':`student-${variant}-v3`);
 const model=gltf.scene;model.scale.setScalar(metric?1:1.80);group.add(model);
 const bones={};model.traverse(o=>{if(o.isBone)bones[o.name.replace(/^mixamorig[:_]?/,'')]=o;if(o.isMesh){o.castShadow=true;o.frustumCulled=false;}});
 useCharacterBaseColor(model);
 const faceShape=createStudentFaceShape(model,{variant,enabled:metric&&referenceShape});
 const eyes=createStudentEyes(model,{variant,enabled:metric});
 const faceEffects=createFacialEffects(model,{variant,barrette});let faceInkLeft=0,faceStunned=false;

 for(const name of ['Head','Hips','LeftArm','LeftForeArm','LeftHand','RightArm','RightForeArm','RightHand'])if(!bones[name])throw new Error(`${group.userData.asset}: missing ${name} bone`);

 const head=bones.Head,levelHead=head.getWorldQuaternion(new T.Quaternion());
 // The head joint's local Z runs from ear to ear on these four source rigs.
 // Fit the whole head after binding the optics so the eyes, ears and glasses
 // follow the same width through head turns and the original animations.
 if(metric)head.scale.z*=({boy:1.132,glasses:1.091,girl:1.083,ponytail:1.080})[variant];
 const snackPose=createObserverSnackPose(group,bones);
 let observerFood=true;
 const bodySize=metric?createStudentSize(group,model,bones,variant):null;
 const mixer=new T.AnimationMixer(model),actions={},weights={};
 const studentClips=metric?fitRestingHands(gltf.animations,group,bones,variant):gltf.animations;
 for(const clip of studentClips){const a=mixer.clipAction(clip);actions[clip.name]=a;a.setEffectiveWeight(0).play();a.time=(seed*.17)%clip.duration;weights[clip.name]=0;}
 for(const name of ['Idle','Walk','Sit','Write','Snack','Phone','Think','Carry','WalkCarry'])if(!actions[name])throw new Error(`${group.userData.asset}: missing ${name} clip`);
 const mapping={resting:'Sit',listening:'Sit',reading:'Sit','computer-idle':'Sit',writing:'Write',computer:'Sit',foodWaste:'Carry',hotpotBite:'Snack',hotpotPlate:'Snack',chips:'Snack',noodles:'Snack',snack:'Snack',drink:'Snack',burger:'Snack',banana:'Snack',garlic:'Snack',gum:'Snack',lunch:'Snack',pen:'Write',bananaPeel:'Sit',phone:'Phone',smoke:'Sit',flash:'Sit',ink:'Sit',thinking:'Think',chat:'Think',hero:'Think'};
 const nominalWalkSpeed=Number(motionProfile.nominalWalkSpeed)||.475;
 const coachPose=metric?createCoachPassengerPose(group,bones,variant,passengerSeed,gltf.animations):null;
 let seatDrawerOpen=false;
 let jumpHeight=0,crawling=false,seatSurface=null,mapActivity=null,onBed=false,lying=false;const toiletPose=createToiletSeatPose(group,bones,variant);const bedPose=createBedPose(group,bones,variant);const mapPose=createMapActivityPose(group,bones);
 const headLook={yaw:0,pitch:0},headTarget={yaw:null,pitch:0};
 let previousStudy=null;
 let restDesk=null,keyRow=null,activeDesk=null,freeHandDesk=null,trackRun=false,backwards=false,heldDish=null,walkRate=1,mood='resting',last=null,moving=0,held=false,heldAction=null,using=null,penWriting=false,penTwirling=false,penTwirlBlend=0,penTwirlAge=0,isSeated=seated,captivity='free',restraintStartedAt=null,foodProgress=null,throwProgress=0,throwAge=Infinity,throwBlend=0,lastThrowable=null;
 const crawlPose=createCrawlPose(group,bones),capturePose=createCapturePose(group,bones),handMotion=createStudentHandMotion(group,bones,{seed,authoredNeutral:metric,authoredTableContact:!!motionProfile.writeContact42,variant}),throwSaved=new Map(),headLookSaved=new Map();
 const digitRest=new Map(Object.entries(bones).filter(([name])=>/^LeftHand(?:Index|Middle|Ring|Pinky|Thumb)\d$/.test(name)).map(([,bone])=>[bone,bone.quaternion.clone()]));
 const grips={left:new T.Group(),right:new T.Group()};
 for(const [side,anchor]of Object.entries(grips)){
  anchor.name=side+'-student-hand';group.add(anchor);
  anchor.userData.attachments={phone:{position:[0,.075,-.035],rotation:[0,Math.PI,0]}};
  if(metric)for(const kind of ['phone']){const contact=metricSmallGrip[variant][kind];anchor.userData.attachments[kind]={position:[...contact[0]],rotation:[contact[1],Math.PI,0]};}
 }
 const gestureMotion=metric?createStudentGestures(group,bones,studentClips,Object.fromEntries(Object.entries(grips).map(([side,g])=>[side,g.userData.attachments]))):null;
 const walkingArms=metric?createWalkingArmPose(group,bones):null;
 const servingTurn=new T.Quaternion(), servingPoint=V();
 const wholeFits=THIRD_PALM_PROFILES[variant]||{};
 const fittedFingers=Object.keys(Object.values(wholeFits)[0]?.bones||{}).filter(name=>bones[name]).map(name=>{
  const rate=name.includes('Thumb')?19:name.includes('Index')?17:name.includes('Middle')?15:13;
  return {name,bone:bones[name],rate,weight:0,pose:new T.Quaternion()};
 });
 const fingerTarget=new T.Quaternion();
 function poseWholeGrip(kind,dt,reset,enabled){
  const fit=enabled?wholeFits[kind]:null;
  for(const joint of fittedFingers){
   const target=fit?.bones[joint.name],alpha=reset?1:1-Math.exp(-joint.rate*dt);
   if(target){
    fingerTarget.fromArray(target);
    if(reset)joint.pose.copy(fingerTarget);
    else{
     if(joint.weight<.0001)joint.pose.copy(joint.bone.quaternion);
     const step=Math.min(joint.pose.angleTo(fingerTarget)*alpha,7*dt);
     joint.pose.rotateTowards(fingerTarget,step);
    }
   }
   joint.weight=T.MathUtils.lerp(joint.weight,target?1:0,alpha);
   if(joint.weight<.0001)continue;
   saveThrowBone(joint.bone);
   joint.bone.quaternion.slerp(joint.pose,joint.weight);
  }
 }
 const seatedClearance=metric?createSeatedHandClearance(group,bones):null;
 const foods=Object.fromEntries(['snack','drink','burger'].map(kind=>{const prop=createDeskItem(kind);prop.position.set(0,kind==='burger'?.047:.065,-.035);prop.rotation.y=Math.PI;fitHeldSurface(prop,kind,variant,metric);prop.visible=false;grips.left.add(prop);return[kind,prop];}));
 function ensureFood(kind){if(!foods[kind]){const prop=createDeskItem(kind);prop.position.set(0,kind==='lunch'?.047:.065,-.035);prop.rotation.y=Math.PI;fitHeldSurface(prop,kind,variant,metric);prop.visible=false;grips.left.add(prop);foods[kind]=prop;}return foods[kind];}
 const throwables={};
 function ensureThrowable(kind){if(!throwables[kind]){const prop=createDeskItem(kind);prop.position.set(0,.061,-.028);prop.rotation.y=Math.PI;fitHeldSurface(prop,kind,variant,metric);prop.visible=false;grips.left.add(prop);throwables[kind]=prop;}return throwables[kind];}
 const studyBook=createStudyBook(group);
 const pencil=new T.Group();pencil.name='held-writing-pencil';
 const writingFit=metric&&motionProfile.writeContact42&&metricWritingPencil[variant];
 if(writingFit){pencil.position.fromArray(writingFit.position);pencil.quaternion.fromArray(writingFit.quaternion).normalize();}
 else{pencil.position.set(-.015,.105,.065);pencil.rotation.x=2.15;}
 grips.right.add(pencil);
 const schoolPen=createSchoolPen();schoolPen.name='school-writing-pen';schoolPen.position.y=-.129-SCHOOL_PEN.tipY;const penFit=WRITING_PROPS[variant];if(penFit){schoolPen.position.fromArray(penFit.position);schoolPen.quaternion.fromArray(penFit.quaternion);}pencil.add(schoolPen);
 const writingGrip=Object.entries(WRITING_GRIPS[variant]||{}).map(([name,q])=>({bone:bones[name],delta:new T.Quaternion().fromArray(q)}));
 const pageGrip=Object.entries(PAGE_GRIPS[variant]||{}).map(([name,delta])=>[bones[name],new T.Quaternion().fromArray(delta).normalize()]);
 const pencilRest={position:pencil.position.clone(),quaternion:pencil.quaternion.clone()},penFinger=createPenFingerContact(group,bones),penDigits=createFingerRig(group,bones,'Right');
 const seatedPenOffset=pencilRest.position.clone().add(V(0,({boy:.056,girl:.067,glasses:.069,ponytail:.068}[variant]??.06),0).applyQuaternion(pencilRest.quaternion));
 // For a standing pupil, take only the pen arm from the writing clip.
 // The hips, legs and free arm continue to use the ordinary standing/walking clip.
 const standingPenArm=[];
 for(const track of actions.Write.getClip().tracks){
  const name=track.name.replace(/^mixamorig[:_]?/,'').split('.');
  if(name[1]!=='quaternion'||!/^Right(?:Shoulder|Arm|ForeArm|Hand.*)$/.test(name[0])||!bones[name[0]])continue;
  standingPenArm.push({bone:bones[name[0]],rotation:new T.Quaternion().fromArray(track.values)});
 }
 const penHandSamples=[];model.traverse(mesh=>{if(!mesh.isSkinnedMesh)return;const {skinIndex,skinWeight}=mesh.geometry.attributes;for(let i=0;i<skinIndex.count;i++){let best=0,joint=0;for(let k=0;k<4;k++)if(skinWeight.getComponent(i,k)>best){best=skinWeight.getComponent(i,k);joint=skinIndex.getComponent(i,k);}if(mesh.skeleton.bones[joint].name.includes('RightHand'))penHandSamples.push({mesh,index:i});}});
 const pos=V(),q=new T.Quaternion(),inv=new T.Quaternion();
 function saveThrowBone(bone){if(!throwSaved.has(bone))throwSaved.set(bone,bone.quaternion.clone());}
 function aimBone(bone,child,target){
  const origin=bone.getWorldPosition(V()),from=child.getWorldPosition(V()).sub(origin).normalize(),to=target.clone().sub(origin).normalize();
  const delta=new T.Quaternion().setFromUnitVectors(from,to),parent=bone.parent.getWorldQuaternion(new T.Quaternion());saveThrowBone(bone);
  bone.quaternion.copy(parent.clone().invert().multiply(delta).multiply(bone.getWorldQuaternion(new T.Quaternion())));group.updateMatrixWorld(true);
 }
 function clearWritingTransition(){
  // Turning a flat hand into the pencil grip sweeps curved fingers through
  // the desk when all joints interpolate together. Lift only that brief
  // turn, with two-bone IK; the accepted endpoint poses remain unchanged.
  const shared=(weights.Sit||0)+(weights.Write||0)+(weights.Snack||0);
  if(!motionProfile.writeContact42||!isSeated||captivity!=='free'||shared<.995)return;
  const phase=T.MathUtils.clamp((weights.Write||0)/shared,0,1);
  const lift=({girl:.016,glasses:.010,ponytail:.024}[variant]||0)*4*phase*(1-phase);
  liftWritingHand(lift);
 }
 function liftWritingHand(lift,offset=null){
  if(lift<.00001&&!offset)return;
  group.updateMatrixWorld(true);
  const arm=bones.RightArm,fore=bones.RightForeArm,wrist=bones.RightHand;
  const root=arm.getWorldPosition(V()),middle=fore.getWorldPosition(V()),end=wrist.getWorldPosition(V()),wristRotation=wrist.getWorldQuaternion(new T.Quaternion());
  const upper=root.distanceTo(middle),lower=middle.distanceTo(end),target=end.clone().add((offset||V(0,lift,0)).applyQuaternion(group.getWorldQuaternion(new T.Quaternion())));
  const direction=target.clone().sub(root),distance=T.MathUtils.clamp(direction.length(),Math.abs(upper-lower)+.001,upper+lower-.001);direction.normalize();target.copy(root).addScaledVector(direction,distance);
  const pole=middle.clone().sub(root).addScaledVector(direction,-middle.clone().sub(root).dot(direction));
  if(pole.lengthSq()<.000001)pole.copy(V(-1,0,0).applyQuaternion(group.getWorldQuaternion(new T.Quaternion()))).addScaledVector(direction,-pole.dot(direction));
  pole.normalize();
  const along=(upper*upper+distance*distance-lower*lower)/(2*distance),height=Math.sqrt(Math.max(0,upper*upper-along*along));
  saveThrowBone(wrist);aimBone(arm,fore,root.clone().addScaledVector(direction,along).addScaledVector(pole,height));aimBone(fore,wrist,target);
  wrist.quaternion.copy(wrist.parent.getWorldQuaternion(new T.Quaternion()).invert().multiply(wristRotation));group.updateMatrixWorld(true);
 }
 const currentPenOffset=V(),eyeTarget=V(),gripTurn=new T.Quaternion();
 let pageGripWeight=0;
 function poseWritingStroke(time,enabled){
  if(!motionProfile.writeContact42||pageGripWeight<.0001)return;
  const traceWeight=enabled?T.MathUtils.smoothstep(weights.Write||0,.93,.997):0;
  const tracing=traceWeight>0;
  group.updateMatrixWorld(true);
  const {x:dx,z:dz}=writingStroke(time);
  const hand=bones.RightHand,parent=hand.parent.getWorldQuaternion(new T.Quaternion());
  const yaw=tracing?4.2*dx+2.1*dz:0;
  const actorRotation=group.getWorldQuaternion(new T.Quaternion());
  const turn=new T.Quaternion().setFromAxisAngle(V(0,1,0).applyQuaternion(actorRotation),yaw);
  // Roll the thumb side down so the grip can sit further down the barrel
  // without driving the supporting little finger through the page.
  const roll={boy:-.48,girl:-.36,glasses:-.42,ponytail:-.40}[variant]??-.40;
  turn.multiply(new T.Quaternion().setFromAxisAngle(V(0,0,1).applyQuaternion(actorRotation),roll*pageGripWeight));
  saveThrowBone(hand);
  hand.quaternion.premultiply(parent.clone().invert().multiply(turn).multiply(parent));
  hand.updateWorldMatrix(false,true);
  if(!tracing)return;
  const frame=handFrame(bones,'Right'),matrix=new T.Matrix4().makeBasis(frame.across,frame.along,frame.normal).setPosition(hand.getWorldPosition(V()));
  matrix.multiply(new T.Matrix4().compose(currentPenOffset,pencilRest.quaternion,V(1,1,1)));
  const nib=group.worldToLocal(V(0,-.129,0).applyMatrix4(matrix));
  const dy=writingPageY(nib.x+dx)-nib.y;
  const stroke=V(dx,dy,dz).multiplyScalar(traceWeight);
  liftWritingHand(0,stroke);
  return nib.add(stroke);
 }
 function posePenTwirl(dt,reset,enabled){
  if(enabled)penTwirlAge=isSeated&&!penTwirlBlend?0:penTwirlAge+dt;
  penTwirlBlend=Number(enabled);
  if(penTwirlBlend<.0001||captivity!=='free'||crawling)return;
  const phase=thirdPersonPenTime(penTwirlAge,isSeated)*Math.PI*2/1.6;
  const push=Math.sin(phase),catchBeat=.5+.5*Math.cos(phase);
  liftWritingHand(0,V(.014*push,.076+.011*Math.sin(phase-.38),.008*(1-catchBeat)).multiplyScalar(penTwirlBlend));
  for(const d of penDigits.digits){
   if(!['Index','Middle','Pinky'].includes(d.finger))continue;
   saveThrowBone(d.bone);
   const offset=d.finger==='Index'?0:d.finger==='Middle'?-.76:-1.24;
   const curl=d.finger==='Middle'?-.145:d.finger==='Index'?.095:.065;
   const amount=curl*Math.sin(phase+offset)*penTwirlBlend;
   d.bone.quaternion.multiply(new T.Quaternion().setFromAxisAngle(d.axis,amount));
  }
 }
 function poseHeadLook(dt,reset,study){
  const yaw=headTarget.yaw??0;
  const basePitch=Number.isFinite(headTarget.pitch)?headTarget.pitch:0;
  const pitch=study==='reading'?Math.max(basePitch,readingPitch[variant]??readingPitch.boy):study==='writing'?Math.max(basePitch,variant==='glasses'?.31:variant==='boy'?.34:.36):basePitch-(isSeated?.08*(weights.Phone||0):0);
  const difference=Math.atan2(Math.sin(yaw-headLook.yaw),Math.cos(yaw-headLook.yaw));
  const span=Math.max(Math.abs(difference),Math.abs(pitch-headLook.pitch));
  // A short mouse stroke ends on its target, with no exponential drift.
  const mouseTurn=isSeated&&!onBed&&captivity==='free'&&!mapActivity;
  const alpha=reset||span===0?1:mouseTurn?Math.min(1,dt*12/span):1-Math.exp(-16*dt);
  headLook.yaw+=difference*alpha;headLook.pitch=T.MathUtils.lerp(headLook.pitch,pitch,alpha);
  const character=group.getWorldQuaternion(new T.Quaternion());
  // Each upper joint shares the inclination from the collar. The writer
  // looks a little across the page towards the nib in the right hand.
  const neckShare=study==='writing'?.15:study==='reading'?.42:.32;
  for(const [name,weight] of [['Neck',neckShare],['Head',1-neckShare]]){
   const bone=bones[name];if(!bone)continue;
   headLookSaved.set(bone,bone.quaternion.clone());
   const writing=study==='writing',parent=bone.parent.getWorldQuaternion(new T.Quaternion());
   const turn=new T.Quaternion().setFromEuler(new T.Euler(headLook.pitch*weight,(headLook.yaw-(writing?.16:0))*weight,(writing?.10:0)*weight,'YXZ'));
   turn.premultiply(character).multiply(character.clone().invert());
   bone.quaternion.premultiply(parent.clone().invert().multiply(turn).multiply(parent));group.updateMatrixWorld(true);
  }
  if(activeDesk||study){
   // The Sit and Write clips already bow the head. Set the final sight line
   // once so the fringe stays above the eyes and the eyes can reach the page.
   const writing=study==='writing';
   const aim=new T.Quaternion().setFromEuler(new T.Euler(headLook.pitch,headLook.yaw-(writing?.085:0),writing?.040:0,'YXZ'));
   head.quaternion.copy(head.parent.getWorldQuaternion(new T.Quaternion()).invert().multiply(character).multiply(aim).multiply(levelHead));
   head.updateWorldMatrix(false,true);
  }
 }
 function poseThrow(dt,reset){
  const selected=THROWABLE_ITEM_KINDS.includes(heldAction||mood),releasing=lastThrowable!==null&&throwAge>=0&&throwAge<.34;
  const enabled=captivity==='free'&&(selected&&held||releasing);
  throwBlend=reset?(enabled?1:0):T.MathUtils.damp(throwBlend,enabled?1:0,14,dt);
  if(throwBlend<.001||captivity!=='free')return;
  group.updateMatrixWorld(true);
  const arm=bones.LeftArm,forearm=bones.LeftForeArm,wrist=bones.LeftHand,root=arm.getWorldPosition(V()),elbow=forearm.getWorldPosition(V()),hand=wrist.getWorldPosition(V());
  const charge=T.MathUtils.smoothstep(throwProgress,0,1)*(releasing?1-T.MathUtils.smoothstep(throwAge,0,.16):1);
  const stroke=releasing?Math.sin(Math.PI*T.MathUtils.smoothstep(throwAge,0,.34)):0;
  const localRoot=group.worldToLocal(root.clone());
  const target=group.localToWorld(localRoot.add(V(.065-.035*stroke,-.10+.14*charge+.08*stroke,.235-.105*charge+.08*stroke)));
  target.lerp(hand,1-throwBlend);
  const upper=root.distanceTo(elbow),lower=elbow.distanceTo(hand),direction=target.clone().sub(root),distance=T.MathUtils.clamp(direction.length(),.025,upper+lower-.002);direction.normalize();target.copy(root).addScaledVector(direction,distance);
  const pole=V(.82+.18*charge,-.52+.35*charge-.18*stroke,-.13*charge).applyQuaternion(group.getWorldQuaternion(new T.Quaternion()));pole.addScaledVector(direction,-pole.dot(direction)).normalize();
  const along=(upper*upper+distance*distance-lower*lower)/(2*distance),height=Math.sqrt(Math.max(0,upper*upper-along*along));
  aimBone(arm,forearm,root.clone().addScaledVector(direction,along).addScaledVector(pole,height));aimBone(forearm,wrist,target);
  // Match the visible four-finger palm basis rather than assuming Mixamo axes.
  const frame=handFrame(bones,'Left');
  const current=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(frame.across,frame.along,frame.normal));
  const release=T.MathUtils.smoothstep(throwAge,.035,.12),desiredY=V(.04,.96,.28).lerp(V(0,.18,.98),releasing?release:0).normalize(),desiredX=V(1,0,0);desiredX.addScaledVector(desiredY,-desiredX.dot(desiredY)).normalize();
  const desiredZ=V().crossVectors(desiredX,desiredY).normalize(),desired=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(desiredX,desiredY,desiredZ));
  desired.premultiply(group.getWorldQuaternion(new T.Quaternion()));const delta=desired.multiply(current.invert()),parent=wrist.parent.getWorldQuaternion(new T.Quaternion());saveThrowBone(wrist);
  const rotation=parent.clone().invert().multiply(delta).multiply(wrist.getWorldQuaternion(new T.Quaternion()));wrist.quaternion.slerp(rotation,throwBlend);
  if(releasing)for(const [bone,rest]of digitRest){
   const delay=bone.name.includes('Thumb')?0:bone.name.includes('Index')?.009:bone.name.includes('Middle')?.016:.024;
   saveThrowBone(bone);bone.quaternion.slerp(rest,.94*T.MathUtils.smoothstep(throwAge,.035+delay,.12+delay));
  }
  group.updateMatrixWorld(true);
 }
 function update(t){
  const reset=last===null||t<last,dt=reset?0:Math.min(.25,t-last);last=t;
  const studyTime=t+(isSeated?((passengerSeed*.61803399)%1)*2.7:0);
  const onCoach=isSeated&&(seatSurface==='bus-seat'||seatSurface==='bus-table')&&captivity==='free';
  if(captivity==='free'&&isSeated&&seatSurface!=='bus-seat')studyBook.update(mood==='reading'&&!penWriting&&!penTwirling&&heldAction!=='pen',dt,reset,t);else studyBook.clear();
  const bookPose=studyBook.pose(),poseMood=bookPose.active?'reading':mood;
  const isWaste=(heldAction||mood)==='foodWaste',itemKind=isWaste?wastePoseKind(heldDish):heldAction||mood,heldPen=penTwirling||isSeated&&penWriting||itemKind==='pen'&&(isSeated||held),writingPen=isSeated&&heldPen&&penWriting,idleCarry=held&&using===false&&!heldPen;
  const observerHolding=observerFood&&held&&isSnack(itemKind)&&foodProgress!==null&&captivity==='free'&&!faceStunned;
  const passengerRest=onCoach&&!held&&!heldPen&&!bookPose.active&&(seatSurface==='bus-seat'||['listening','resting','riding'].includes(mood));
  const hasDesk=seatSurface!=='toilet'&&seatSurface!=='bus-seat'&&!passengerRest;
  const study=isSeated&&hasDesk&&captivity==='free'&&!mapActivity?(bookPose.active?'reading':mood==='writing'||writingPen?'writing':null):null;
  const seatPose=study||(isSeated&&!held&&['listening','resting'].includes(mood)?'listening':null);
  const cut=seatPose!==previousStudy;
  previousStudy=seatPose;
  const onPaper=Number(Boolean(writingFit)&&study==='writing');
  pageGripWeight=reset||cut?onPaper:T.MathUtils.damp(pageGripWeight,onPaper,8,dt);
  if(Math.abs(pageGripWeight-onPaper)<.0001)pageGripWeight=onPaper;
  currentPenOffset.lerpVectors(pencilRest.position,seatedPenOffset,pageGripWeight);
  const standingPen=!isSeated&&heldPen&&captivity==='free';
  const carriesInLeft=held&&!standingPen;
  const target=passengerRest?'Idle':isSeated?(itemKind==='phone'?'Phone':heldPen?'Write':idleCarry?(THROWABLE_ITEM_KINDS.includes(itemKind)?'Sit':'Snack'):(mapping[poseMood]||'Sit')):(moving>.03?(carriesInLeft?'WalkCarry':'Walk'):(carriesInLeft?'Carry':'Idle'));
  const run=trackRun&&!isSeated&&!crawling&&captivity==='free'?T.MathUtils.smoothstep(moving,2.10,3.05):0;
  const desiredRate=metric?(1+.46*run)*normalWalkCycleRate('student',moving,nominalWalkSpeed):T.MathUtils.clamp(moving/nominalWalkSpeed,.1,3.8);walkRate=moving>.03?desiredRate:0;
  for(const [name,a]of Object.entries(actions)){
   if(reset)a.time=(seed*.17)%a.getClip().duration;
   weights[name]=name===target?1:0;a.setEffectiveWeight(weights[name]);
   // The source duration already contains cadence. Role travel speed is
   // normalized separately, never used to multiply the full gait faster.
   const fixedPose=name==='Phone'||name==='Snack'&&(idleCarry||observerHolding);
   a.setEffectiveTimeScale(name.startsWith('Walk')?(backwards?-walkRate:walkRate):fixedPose?0:1);if(fixedPose)a.time=0;
  }
  snackPose.restore();bedPose.restore();mapPose.restore();coachPose?.restore();toiletPose.restore();seatedClearance?.restore();bodySize?.restore();
  for(const [bone,rotation]of headLookSaved)bone.quaternion.copy(rotation);headLookSaved.clear();
  crawlPose.restore();
  for(const [bone,rotation]of throwSaved)bone.quaternion.copy(rotation);throwSaved.clear();
  walkingArms?.restore();gestureMotion?.restore();handMotion.restore();capturePose.restore();mixer.update(dt);const resumed=capturePose.apply(captivity==='free'&&mood==='rescuing'?'rescuing':captivity,t,dt,{startedAt:restraintStartedAt,reset});
  if((itemKind==='plunger'||FOOD_ITEM_KINDS.includes(itemKind))&&held&&captivity==='free'){const prop=ensureFood(itemKind);if(isWaste)setWasteModel(ensureFood('foodWaste'),heldDish);if(prop.userData.foodStyle)setHeldDish(prop,heldDish,variant);}
  const throwable=THROWABLE_ITEM_KINDS.includes(itemKind),handMood=bookPose.active?'reading':itemKind==='phone'?'phone':heldPen?'writing':itemKind==='plunger'||FOOD_ITEM_KINDS.includes(itemKind)||throwable?'snack':mood,gestureMood=restDesk&&mood==='computer-idle'&&!held?'resting':bookPose.active?'reading':itemKind==='phone'?'phone':heldPen?'writing':observerHolding?'snack':['chips','noodles','banana','garlic','gum','lunch'].includes(itemKind)?'snack':idleCarry?itemKind:mood;
  handMotion.apply({deskFist:Boolean(restDesk&&isSeated&&!held&&!bookPose.active&&!mapActivity&&!seatDrawerOpen&&!onBed&&captivity==='free'&&['resting','listening','computer-idle'].includes(mood)),time:t,dt:resumed?1:dt,reset:reset||cut,seated:isSeated&&!passengerRest,mood:handMood,sitWeight:weights.Sit,writeWeight:weights.Write,restraint:captivity,moving,carrying:carriesInLeft,capture:capturePose.state()});gestureMotion?.apply({keyRow,lowSnack:observerHolding,time:idleCarry?0:studyTime,dt,reset:reset||cut,seated:isSeated&&!passengerRest,mood:gestureMood,carrying:held,restraint:captivity,bookPose});
  walkingArms?.apply({jumpHeight,run,weight:(weights.Walk||0)+(weights.WalkCarry||0),seated:isSeated,crawling,restraint:captivity,mood,carrying:carriesInLeft,walkTime:actions.Walk.time,cycleDuration:actions.Walk.getClip().duration});
  if(standingPen&&!crawling){
   for(const {bone,rotation} of standingPenArm){
    saveThrowBone(bone);
    bone.quaternion.copy(rotation);
   }
  }
  for(const {bone,delta}of writingGrip){if(!bone||!isSeated||captivity!=='free'||(weights.Write||0)<.01)continue;saveThrowBone(bone);bone.quaternion.multiply(new T.Quaternion().slerp(delta,T.MathUtils.smoothstep(weights.Write,.10,.99)));}
  const schoolChair=!onBed&&!seatSurface&&!mapActivity;
  clearWritingTransition();
  const writingTip=poseWritingStroke(studyTime,captivity==='free'&&hasDesk&&isSeated&&(mood==='writing'||writingPen));
  if(pageGripWeight>.0001)for(const [joint,rotation] of pageGrip){saveThrowBone(joint);joint.quaternion.multiply(gripTurn.identity().slerp(rotation,pageGripWeight));}
  poseThrow(dt,reset);poseWholeGrip(itemKind,dt,reset,captivity==='free'&&Boolean(foods[itemKind]?.userData.propAsset)&&(held||(weights.Snack||0)>.01));posePenTwirl(dt,reset,heldPen&&!writingPen&&captivity==='free');crawlPose.apply({active:crawling&&!isSeated&&captivity==='free',time:t,dt,speed:moving,reset});
  activeDesk=isSeated&&captivity==='free'&&!held&&!heldPen&&!bookPose.active&&!mapActivity&&!seatDrawerOpen&&!onBed&&['resting','listening','computer-idle'].includes(mood)?restDesk:null;
  // A spinning pen only occupies the right hand. Keep the left on the
  // existing desk without applying the two-arm idle lean to the pen arm.
  freeHandDesk=schoolChair&&isSeated&&penTwirling&&!writingPen&&!seatDrawerOpen&&captivity==='free'?restDesk:null;
  poseHeadLook(dt,reset||cut,study);
  bodySize?.apply({restDesk:activeDesk,freeHandDesk,cutStudy:cut,seated:isSeated,crawling,restraint:captivity,dt,reset,tableSupport:hasDesk&&!FOOD_ITEM_KINDS.includes(itemKind)&&!throwable&&itemKind!=='phone',pairedHands:itemKind==='phone',schoolChair,emptyLeft:held?0:weights.Idle,emptyRight:standingPen?0:weights.Idle+weights.Carry,writingTip,studyPose:study??poseMood,lookYaw:headLook.yaw,deskArms:hasDesk&&!held&&(mood==='resting'||mood==='listening'||mood==='writing'||mood==='computer'||mood==='computer-idle')});seatedClearance?.apply({seated:isSeated&&hasDesk&&!bookPose.active,crawling,restraint:captivity,transition:1-Math.max(...Object.values(weights)),phone:itemKind==='phone',settledSupport:!cut&&Math.max(weights.Sit||0,weights.Write||0)>.999999});toiletPose.apply({active:isSeated&&seatSurface==='toilet'&&captivity==='free',carrying:held});
  coachPose?.apply({surface:seatSurface,seated:isSeated,captivity,resting:passengerRest,carrying:held,twoHands:bookPose.active||itemKind==='phone'||heldPen,drawerOpen:seatDrawerOpen&&!held,time:t,dt,reset});
  mapPose.apply(mapActivity);bedPose.apply({onBed,lying,time:t,dt,reset,carrying:held,using});group.updateMatrixWorld(true);group.getWorldQuaternion(inv).invert();
  const serving=held&&captivity==='free'&&foods[itemKind]?.userData.foodStyle
   ?servingFrames[servingTemplate(itemKind+'-'+foods[itemKind].userData.dish)]:null;
  if(serving){
   saveThrowBone(bones.LeftHand);bones.LeftHand.quaternion.multiply(servingTurn.fromArray(serving.wrist));
   for(const [name,angles] of Object.entries(serving.joints)){
    const joint=bones['LeftHand'+name],rest=digitRest.get(joint);
    if(rest){saveThrowBone(joint);joint.quaternion.copy(rest).multiply(servingTurn.fromArray(angles));}
   }
   bones.LeftHand.updateWorldMatrix(true,true);
  }
  snackPose.apply(observerHolding?itemKind+(isSeated?'-sit':'-stand'):null,!isWaste&&using,foodProgress);
  for(const [side,a]of Object.entries(grips)){
   const b=bones[side==='left'?'LeftHand':'RightHand'];b.getWorldPosition(pos);a.position.copy(group.worldToLocal(pos));const prefix=side==='left'?'Left':'Right',center=bones[prefix+'HandMiddle1'].getWorldPosition(V()),index=bones[prefix+'HandIndex1'].getWorldPosition(V()),pinky=bones[prefix+'HandPinky1'].getWorldPosition(V());
   const y=center.sub(b.getWorldPosition(V())).normalize(),x=index.sub(pinky),thumb=bones[prefix+'HandThumb1'].getWorldPosition(V()).sub(bones[prefix+'HandMiddle1'].getWorldPosition(V()));thumb.addScaledVector(y,-thumb.dot(y));if(x.dot(thumb)<0)x.negate();x.multiplyScalar(side==='left'?1:-1).addScaledVector(y,-x.dot(y)).normalize();const z=V().crossVectors(x,y).normalize();q.setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,z));a.quaternion.copy(inv).multiply(q);a.userData.gripWeight=(weights.Phone||0)+(weights.Carry||0)+(weights.WalkCarry||0);
  }
  if(itemKind==='phone'&&captivity==='free')gestureMotion?.restThumbOnPhone(grips.left);
  for(const [kind,prop]of Object.entries(foods))prop.visible=captivity==='free'&&itemKind===kind&&((weights.Snack||0)>.6||held);
  if(serving){
   const prop=foods[itemKind],socket=grips.left;
   // Frame is centered on the wrist and measured in this student's palm lengths.
   socket.updateWorldMatrix(true,false);
   const span=socket.worldToLocal(bones.LeftHandMiddle1.getWorldPosition(servingPoint)).length();
   prop.position.fromArray(serving.position).multiplyScalar(span);
   prop.quaternion.fromArray(serving.orientation);prop.scale.fromArray(serving.scale).multiplyScalar(span);
  }
  if(isWaste&&held&&foods[itemKind]?.visible)showWasteInGrip(foods.foodWaste,foods[itemKind]);
  if(throwable&&held&&captivity==='free')ensureThrowable(itemKind);
  for(const [kind,prop]of Object.entries(throwables))prop.visible=captivity==='free'&&itemKind===kind&&held&&throwBlend>.6&&!(throwAge>=0&&throwAge<.34);
  pencil.position.copy(currentPenOffset);pencil.quaternion.copy(pencilRest.quaternion);
  if(penTwirlBlend>.0001&&heldPen){
   group.updateMatrixWorld(true);const spin=grips.right.getWorldQuaternion(new T.Quaternion()).invert().multiply(group.getWorldQuaternion(new T.Quaternion())).multiply(penTwirlQuaternion(thirdPersonPenTime(penTwirlAge,isSeated))).multiply(schoolPen.quaternion.clone().invert()),contact=V(-SCHOOL_PEN.gripRadius,SCHOOL_PEN.gripY,0).applyQuaternion(schoolPen.quaternion).add(schoolPen.position),index=grips.right.worldToLocal(penFinger());
   pencil.position.lerp(index.sub(contact.applyQuaternion(spin)),penTwirlBlend);pencil.quaternion.slerp(spin,penTwirlBlend);
   if(penTwirlBlend>.65){
    // Seat the rotating shaft against the upper surface of the fingers.
    group.updateMatrixWorld(true);const center=schoolPen.getWorldPosition(V()),up=V(0,1,0).applyQuaternion(group.getWorldQuaternion(new T.Quaternion())),axis=V(0,1,0).transformDirection(schoolPen.matrixWorld),across=V().crossVectors(axis,up).normalize(),updated=new Set();let lift=-Infinity;
    for(const {mesh,index}of penHandSamples){if(!updated.has(mesh.skeleton)){mesh.skeleton.update();updated.add(mesh.skeleton);}const offset=mesh.getVertexPosition(index,V()).applyMatrix4(mesh.matrixWorld).sub(center),along=offset.dot(axis),side=offset.dot(across),radius=along<-.016?SCHOOL_PEN.gripRadius:.0094;if(Math.abs(along)>.082||Math.abs(side)>radius)continue;lift=Math.max(lift,offset.dot(up)+Math.sqrt(radius*radius-side*side)-.00035);}
    if(Number.isFinite(lift))pencil.position.add(up.multiplyScalar(lift*T.MathUtils.smoothstep(penTwirlBlend,.65,.99)).applyQuaternion(grips.right.getWorldQuaternion(new T.Quaternion()).invert()));
   }
  }
  pencil.visible=!bookPose.active&&captivity==='free'&&(heldPen||isSeated&&hasDesk&&mood==='writing'&&(weights.Write||0)>.6);

  if(eyes.setGaze){
   let target=null;
   if(study==='writing'&&pencil.visible)target=schoolPen.localToWorld(eyeTarget.set(0,SCHOOL_PEN.tipY,0));
   else if(study==='reading')target=studyBook.pageCenter(eyeTarget);
   eyes.setGaze(headLook.yaw,headLook.pitch,target);
  }
  faceEffects.update({stunned:faceStunned||captivity==='stunned',inkLeft:faceInkLeft},dt,reset);
 }
 update(0);return{group,head,bones,update,seated,typingContact:gestureMotion?.typingContact,deskRestHeight:side=>{
  const surface=activeDesk||(side==='Left'&&freeHandDesk);
  return surface?group.getWorldPosition(pos).y+surface.top:null;
 },setStudyBook:source=>studyBook.setSource(source),studyBookVisible:()=>studyBook.visible(),setMood:m=>{mood=m;if(THROWABLE_ITEM_KINDS.includes(m))lastThrowable=m;},setMotion:({observerFood:observed=true,restDesk:desk=null,keyRow:row=null,dish=null,jumpHeight:lift=0,seatSurface:surface=null,drawerOpen:open=false,onBed:bed=false,lying:reclined=false,mapActivity:activity=null,inkLeft=0,stunLeft=0,crawling:prone=false,seated=isSeated,speed=moving,trackRun:onField=false,backwards:retreating=false,carrying=held,heldAction:heldKind=null,using:isUsing=null,penWriting:writing=false,penTwirling:twirling=false,lookYaw:headYaw=null,lookPitch:headPitch=0,restraint='free',restraintStartedAt:startedAt=null,throwProgress:progress=null,throwAge:age=Infinity}={})=>{observerFood=observed;restDesk=desk;keyRow=row;heldDish=dish;trackRun=onField;backwards=retreating;jumpHeight=lift;seatSurface=surface;seatDrawerOpen=Boolean(open);onBed=Boolean(bed);lying=onBed&&reclined;mapActivity=activity;faceInkLeft=inkLeft;faceStunned=stunLeft>0;crawling=Boolean(prone);captivity=restraint;restraintStartedAt=Number.isFinite(startedAt)?startedAt:null;isSeated=seated;moving=Math.max(0,speed);held=carrying;heldAction=heldKind;using=isUsing;penWriting=Boolean(writing);penTwirling=Boolean(twirling);headTarget.yaw=Number.isFinite(headYaw)?headYaw:null;headTarget.pitch=Number(headPitch)||0;if(THROWABLE_ITEM_KINDS.includes(heldAction))lastThrowable=heldAction;foodProgress=Number.isFinite(progress)?T.MathUtils.clamp(progress,0,1):null;throwProgress=foodProgress??0;throwAge=Number.isFinite(age)?age:Infinity;},getHand:s=>grips[s],dispose(){studyBook.dispose();faceEffects.dispose();eyes.dispose();faceShape.dispose();mixer.stopAllAction();mixer.uncacheRoot(model);},diagnostics:()=>({coach:coachPose?.diagnostics()??null,bed:bedPose.diagnostics(),faceShape:faceShape.diagnostics(),proportions:bodySize?.diagnostics(),clips:Object.keys(actions),weights:{...weights},asset:group.userData.asset,glasses,heldAction,using,headLook:{...headLook},eyes:eyes.diagnostics(),face:faceEffects.diagnostics(),pen:{writing:penWriting,twirling:penTwirling,blend:penTwirlBlend,time:penTwirlAge},studyBook:studyBook.diagnostics(),animation:{time:mixer.time,walkRate,nominalWalkSpeed},hands:handMotion.diagnostics(),crawl:crawlPose.state(),gestures:gestureMotion?.diagnostics(),clearance:seatedClearance?.diagnostics(),capture:capturePose.state(),throwing:{kind:lastThrowable,blend:throwBlend,progress:throwProgress,age:throwAge}})};
}
export function createRiggedPalm(gltf,side,scale=1,role='student'){
 const group=new T.Group();group.name=side<0?'left-desk-hand':'right-desk-hand';group.userData.asset='tripo-palm-only';group.userData.fingersPerHand=4;
 group.userData.shortForearm=Boolean(gltf.parser?.json?.asset?.extras?.characters40?.shortForearm);
 if(group.userData.shortForearm)group.userData.asset='tripo-hand-short-forearm';
 group.userData.firstPersonScale=gltf.parser?.json?.asset?.extras?.characters40?.parts?.includes('palm')?.60:1;
 group.userData.ponytailGrip=role==='student'&&!!gltf.parser?.json?.asset?.extras?.characters40?.continuousWrist;
 const model=cloneSkin(gltf.scene);group.add(model);group.scale.setScalar(scale);
 const bones={};let mesh;
 model.traverse(o=>{if(o.isBone)bones[o.name.replace(/^mixamorig[:_]?/,'')]=o;if(o.isMesh){if(!mesh||o.geometry.attributes.position.count>mesh.geometry.attributes.position.count)mesh=o;o.castShadow=false;o.frustumCulled=false;}});
 for(const bone of Object.values(bones))bone.quaternion.normalize();
 if(role==='student'&&!gltf.parser?.json?.asset?.extras?.characters40?.continuousWrist)model.traverse(o=>{if(o.isMesh)useStudentHandSkin(o,side);});
 if(role==='teacher')model.traverse(o=>{if(o.isSkinnedMesh)useTeacherWristSkin(o);});
 useCharacterBaseColor(model);
 // The hand pass uses basic materials, the seated and outdoor passes
 // use the lit variant. Carry the same palm-specific falloff across both.
 model.traverse(o=>{if(o.isMesh)for(const material of [o.material].flat()){
  material.defines={...material.defines,CAMPUS_PALM:1};
 }});
 group.updateMatrixWorld(true);const prefix=side<0?'Left':'Right',rig=createFingerRig(group,bones,prefix),rest=new Map();
 for(const b of Object.values(bones))rest.set(b,b.quaternion.clone());
 // Use the actual skinned fingertip as the contact point, rather than a proxy.
 const positions=mesh.geometry.attributes.position,indices=mesh.geometry.attributes.skinIndex,weights=mesh.geometry.attributes.skinWeight;
 const boneIndex=mesh.skeleton.bones.indexOf(bones[prefix+'HandIndex3']);let tipVertex=0,best=-Infinity;
 const along=rig.frame.along.clone();
 mesh.skeleton.update();
 for(let i=0;i<positions.count;i++){let w=0;for(let j=0;j<4;j++)if(indices[['getX','getY','getZ','getW'][j]](i)===boneIndex)w+=weights[['getX','getY','getZ','getW'][j]](i);if(w>.30){const p=mesh.getVertexPosition(i,V()).applyMatrix4(mesh.matrixWorld);const projected=p.dot(along);if(projected>best){best=projected;tipVertex=i;}}}
 let curl=.1;
 function bend(finger,amount){for(const d of rig.digits)if(d.finger===finger)d.bone.quaternion.copy(d.rest).multiply(new T.Quaternion().setFromAxisAngle(d.axis,amount*[.62,.87,.62][d.n-1]));}
 function setCurl(a){curl=T.MathUtils.clamp(a,0,1);poseCurl(curl);}
 // A one-frame study pose is restored after rendering. Keep the authored curl.
 function poseCurl(amount){
  for(const f of ['Index','Middle','Ring','Pinky'])bend(f,amount);
  // Opposition turns the thumb base below. Its two distal joints still need
  // their own flexion, otherwise the whole visible thumb acts like one stick.
  for(const d of rig.digits)if(d.finger==='Thumb')d.bone.quaternion.copy(rest.get(d.bone)).multiply(new T.Quaternion().setFromAxisAngle(d.axis,amount*[0,.36,.28][d.n-1]));
 }
 // Zero curl in the downloaded bind pose is still a claw, especially the
 // thumb. Fit a separate desk pose to the actual two segments of each digit.
 function openPose(upright){
  const joints=[];
  const outward=-side;
  for(const finger of ['Index','Middle','Ring','Pinky','Thumb']){
   const chain=rig.digits.filter(d=>d.finger===finger);
   for(let j=0;j<chain.length-1;j++){
    const bone=chain[j].bone,next=chain[j+1].bone;
    const lateral=finger==='Index'?.08:finger==='Pinky'?-.14:finger==='Ring'?-.06:0;
    const curl={Index:.27,Middle:.44,Ring:.57,Pinky:.68}[finger];
    let target;
    if(finger==='Thumb'){
     target=upright?V(outward*(j?.30:.44),j?.82:.76,j?-.34:-.13):V(outward*(j?.64:.72),j?.75:.66,j?.12:.18);
    }else{
     target=V(outward*lateral,1,upright?-curl*(j?1:.40):j?-.05:.015);
    }
    const from=next.getWorldPosition(V()).sub(bone.getWorldPosition(V())).normalize();
    const delta=new T.Quaternion().setFromUnitVectors(from,target.normalize().applyQuaternion(group.getWorldQuaternion(new T.Quaternion())));
    const parentQ=bone.parent.getWorldQuaternion(new T.Quaternion());
    bone.quaternion.premultiply(parentQ.clone().invert().multiply(delta).multiply(parentQ));
    joints.push({finger,bone,target:bone.quaternion.clone()});
   }
  }
  for(const d of rig.digits)d.bone.quaternion.copy(d.rest);
  return joints;
 }
 const flatJoints=role==='student'?openPose(false):[];
 const uprightJoints=role==='student'?openPose(true):[];
 function layFlat(weight=1,finger=null){
  for(const joint of flatJoints)if(!finger||joint.finger===finger)joint.bone.quaternion.slerp(joint.target,weight);
 }
 function relaxUpright(weight){
  for(const joint of uprightJoints)joint.bone.quaternion.slerp(joint.target,weight);
 }
 function setFingerCurl(finger,a){if(['Index','Middle','Ring','Pinky','Thumb'].includes(finger))bend(finger,T.MathUtils.clamp(a,0,1));}
 function pointIndex(a=1){bend('Index',curl*(1-T.MathUtils.clamp(a,0,1)));}
 function indexTip(){group.updateMatrixWorld(true);mesh.skeleton.update();const p=V().fromBufferAttribute(positions,tipVertex);mesh.applyBoneTransform(tipVertex,p);mesh.localToWorld(p);return group.worldToLocal(p);}
 function aimThumb(target,amount=1){
  const root=bones[prefix+'HandThumb1'],end=bones[prefix+'HandThumb3'];group.updateMatrixWorld(true);
  const h=group.worldToLocal(root.getWorldPosition(V())),tip=group.worldToLocal(end.getWorldPosition(V()));
  const from=tip.sub(h).normalize(),to=target.clone().sub(h).normalize();
  const delta=new T.Quaternion().setFromUnitVectors(from,to),limited=new T.Quaternion().slerp(delta,Math.min(.8,amount));
  const parentQ=root.parent.getWorldQuaternion(new T.Quaternion()),groupQ=group.getWorldQuaternion(new T.Quaternion());
  const worldDelta=groupQ.clone().multiply(limited).multiply(groupQ.clone().invert());
  root.quaternion.premultiply(parentQ.clone().invert().multiply(worldDelta).multiply(parentQ));
 }
 function opposeThumb(amount=1){aimThumb(indexTip().add(V(side*.01,-.008,.012)),amount);}
 // The body grip anchor's origin is the wrist and its axes follow the actual fingers.
 function matchPalmFrame(anchor){
  const wrist=bones[prefix+'Hand'],frame=handFrame(bones,prefix);
  if(!anchor||!wrist||!frame)return;
  const current=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(frame.across,frame.along,frame.normal));
  const desired=anchor.getWorldQuaternion(new T.Quaternion()).multiply(current.invert()).multiply(group.getWorldQuaternion(new T.Quaternion()));
  group.quaternion.copy(group.parent.getWorldQuaternion(new T.Quaternion()).invert().multiply(desired));
  const target=group.parent.worldToLocal(anchor.getWorldPosition(V()));
  group.position.add(target.sub(group.parent.worldToLocal(wrist.getWorldPosition(V()))));
  group.updateWorldMatrix(false,true);
 }
 setCurl(.1);return{group,setCurl,poseCurl,matchPalmFrame,relaxUpright:uprightJoints.length?relaxUpright:null,layFlat:flatJoints.length?layFlat:null,setFingerCurl,pointIndex,indexTip,aimThumb,opposeThumb,diagnostics:()=>({fingerChains:[...new Set(rig.digits.map(d=>d.finger))],curl,dorsal:handFrame(bones,prefix)?.normal.toArray()})};
}
