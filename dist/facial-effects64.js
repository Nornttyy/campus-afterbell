import * as T from './vendor/three.module.js';
import {SHADED_FACE_ALPHA} from './surface-contact281.js?v=campus-294&rev=328';
import {sculptStudentFace} from './student-face-shape75.js?v=campus-285&rev=285';
import {uniformCrestCenter} from './uniform-detail102.js?v=campus-300&rev=300';
import {STUDENT_EYE_REGIONS,STUDENT_FRINGE_Y} from './student-eyes56.js?v=campus-297&rev=297';

// Masks use the original model's metre-space rest pose, before skinning. They
// therefore follow the head through sitting, struggling and floor stuns without
// placing a flat sticker in front of the face or tinting the shared shirt atlas.
const profiles={
 boy:{cheekCenter:1.370,skin:'#ffc8a5',fringeCover:.35,bounds:[1.16,1.65,.32,-.025]},
 girl:{cheekCenter:1.370,skin:'#ffd1b2',fringeCover:1,bounds:[1.16,1.64,.32,-.025]},
 ponytail:{cheekCenter:1.315,skin:'#fbc9a4',fringeCover:.83,bounds:[1.12,1.59,.31,-.025]},
 glasses:{cheekCenter:1.370,skin:'#ffc8a5',fringeCover:.70,bounds:[1.16,1.65,.32,-.025]},
 teacher:{bounds:[1.48,2.04,.36,-.025],skin:'#ffdc71',eyes:[{center:[-.116,1.827,.219],radius:[.089,.107]},{center:[.114,1.827,.219],radius:[.089,.107]}]}
};
// The centre of each resting mouth, sampled on the front of its source mesh.
const mouthAnchors={boy:[1.288,.247],glasses:[1.285,.278],girl:[1.295,.220],ponytail:[1.250,.214]};
const hairPalette={boy:'#403b34',girl:'#a1859a',ponytail:'#6c4b39',glasses:'#423d38'};
// Rest-pose heights of the white shoulder yokes and midtones sampled on each
// imported jacket. The sewn panels keep their shape when an arm is raised.
// Linear dye response sampled from jackets in the same field shot. The
// open navy jacket, light blue open jacket and two zipped tops keep their
// own blue in both the illuminated sleeve and the shadowed side.
const fabricDye={boy:[.037,.55,.69],glasses:[.050,1.04,.86],girl:[.043,.76,.84],ponytail:[.025,1.32,.93]};
const jackets={
 boy:[1.009,'#298ef9'],girl:[1.018,'#3187fb'],
 ponytail:[.990,'#1e6cf5'],glasses:[.954,'#2d84f9']
};
// These small emblems cross UV cuts. Reconstruct their silhouette after texture
// sampling on the reduced classroom mesh, using the same bind-pose anchors as
// the full-resolution artwork. fwidth keeps the shapes stable a desk away.
function garmentDetailFragment(variant){
 if(variant==='teacher')return `
 vec2 uv=p.xy-vec2(.101,1.235);
 if(abs(uv.x)<.080&&abs(uv.y)<.110&&p.z>0.0){
  float pigmentCover=(1.-smoothstep(.062,.080,abs(uv.x)))*(1.-smoothstep(.094,.110,abs(uv.y)))*smoothstep(.001,.033,p.z)*cloth;
  vec3 paint=mix(vec3(.685,.748,.620),vec3(.723,.781,.669),smoothstep(-.085,.09,uv.y));
  // Rounded bottom, straight sides and a folded opening.
  vec2 pocket=vec2(abs(uv.x)-.046,abs(uv.y+.002)-.052);
  float outline=length(max(pocket,0.))+min(max(pocket.x,pocket.y),0.)-.006;
  paint=mix(paint,vec3(.35,.415,.30),characterStroke(abs(outline)-.00145)*.80);
  float lip=max(abs(uv.x)-.050,abs(uv.y-.051)-.00165);
  paint=mix(paint,vec3(.35,.415,.30),characterStroke(lip)*.78);
  float shaft=uv.x-.005-.08*(uv.y-.053);
  float pen=max(abs(shaft)-.0043,abs(uv.y-.066)-.0225);
  float clip=max(abs(shaft+.0045)-.0015,abs(uv.y-.046)-.013);
  paint=mix(paint,vec3(.046,.051,.044),characterStroke(min(pen,clip)));
  diffuseColor.rgb=mix(diffuseColor.rgb,paint,pigmentCover);
 }`;
 const center=uniformCrestCenter(variant);
 if(!center)return '';
 return `
 vec2 uv=p.xy-vec2(${center.join(',')});
 if(abs(uv.x)<.058&&abs(uv.y)<.050&&p.z>0.0){
  float pigmentCover=(1.-smoothstep(.042,.058,abs(uv.x)))*(1.-smoothstep(.039,.050,abs(uv.y)))*smoothstep(.005,.032,p.z)*cloth;
  uv*=1.59;
  float shield=max(abs(uv.x)-(.019-.012*(1.-smoothstep(-.020,-.009,uv.y))),max(uv.y-.021+.18*abs(uv.x),-.024+.42*abs(uv.x)-uv.y));
  float pageY=uv.y-.005-.35*abs(uv.x);
  float pages=max(max(abs(uv.x)-.0115,.0013-abs(uv.x)),max(pageY-.002,-.012-pageY));
  // Apply the emblem on top of the finished yoke. A second, flat
  // yoke beneath it would leave a triangular patch on the moving sleeve.
  vec3 yoke=diffuseColor.rgb;
  vec3 paint=mix(yoke,vec3(.926,.610,.069),characterStroke(shield));
  paint=mix(paint,vec3(.034,.157,.352),characterStroke(pages));
  diffuseColor.rgb=mix(diffuseColor.rgb,paint,pigmentCover);
 }`;
}
function garmentFragment(variant){
 if(variant==='teacher')return `
 // Repair colour transferred from the arms onto the exposed shirt side.
 // The original buttons, collar and pen sit on the front of the torso.
 float sideCloth=cloth*smoothstep(.095,.15,abs(p.x))*(1.-smoothstep(.215,.255,abs(p.x)))*(1.-smoothstep(.09,.15,abs(p.z)));
 float shirt=sideCloth*smoothstep(.86,.91,p.y)*(1.-smoothstep(1.32,1.39,p.y));
 float gold=smoothstep(.035,.12,c.r-c.b);
 float dirty=max(gold,1.-smoothstep(.26,.52,min(c.r,c.g)));
 diffuseColor.rgb=mix(c,uniformTone*(.95+.05*smoothstep(.86,1.32,p.y)),shirt*dirty);`;
 return `
 float ax=abs(p.x);
 float sideCloth=cloth*smoothstep(.103,.161,ax)*(1.-smoothstep(.082,.148,abs(p.z)));
 float yoke=uniformYoke-.12*max(0.,ax-.22);
 float flank=sideCloth*smoothstep(.672,.694,p.y)*(1.-smoothstep(yoke-.041,yoke-.008,p.y));
 float shade=.90+.10*smoothstep(-.13,.11,p.z);
 diffuseColor.rgb=mix(c,uniformTone*shade,flank);
 float shoulder=cloth*smoothstep(.080,.146,ax)*smoothstep(yoke-.028,yoke+.002,p.y)*(1.-smoothstep(1.15,1.19,p.y));
 float blueDye=smoothstep(.18,.48,c.b-c.r)*smoothstep(.08,.23,c.g-c.r);
 float badge=smoothstep(.10,.24,c.r-c.b)*smoothstep(.035,.085,p.z);
 vec3 whiteCloth=vec3(.995,.990,1.)*clamp(dot(c,vec3(.30,.59,.11)),.912,.997);
 diffuseColor.rgb=mix(diffuseColor.rgb,whiteCloth,shoulder*(1.-max(blueDye,badge)));
 // A single cut of white cloth crosses the top of each outer sleeve. Its
 // edge follows the shoulder instead of the irregular source UV islands.
 float outer=cloth*smoothstep(.162,.234,ax)*smoothstep(.86,.90,p.y)*(1.-smoothstep(1.13,1.16,p.y));
 float seamY=uniformYoke-.32*max(0.,ax-.20)+.045*p.z;
 float aa=max(fwidth(p.y-seamY),.0014);
 float panel=smoothstep(-aa,aa,p.y-seamY);
 vec3 sleeve=mix(uniformTone*(.94+.07*smoothstep(-.10,.09,p.z)),vec3(.957,.954,.949),panel);
 diffuseColor.rgb=mix(diffuseColor.rgb,sleeve,outer);
 float back=(1.-smoothstep(-.042,.034,p.z))*(1.-smoothstep(.19,.24,ax));
 float yokeBack=cloth*back*smoothstep(.886,.91,p.y)*(1.-smoothstep(1.117,1.154,p.y));
 diffuseColor.rgb=mix(diffuseColor.rgb,sleeve,yokeBack);
 ${variant==='girl'||variant==='ponytail'?`
 // The zipped jackets have one continuous V-shaped yoke. Paint its narrow
 // boundary in bind space so separate atlas islands cannot leave little
 // blue teeth in the white cloth. Keep the central zip and the fitted crest.
 float chestFront=cloth*smoothstep(.018,.074,p.z)*(1.-smoothstep(.190,.253,ax));
 float chestSeam=uniformYoke-.048+.34*min(ax,.18)-.36*max(0.,ax-.18)+.045*p.z;
 float seamDistance=p.y-chestSeam;
 float seamBand=smoothstep(.681,.742,p.y)*(1.-smoothstep(1.091,1.132,p.y));
 float zipEdge=smoothstep(.010,.014,abs(p.x));
 float seamAA=max(fwidth(seamDistance)*.8,.0010);
 vec3 chestPanel=mix(uniformTone,vec3(.957,.954,.949),smoothstep(-seamAA,seamAA,seamDistance));
 diffuseColor.rgb=mix(diffuseColor.rgb,chestPanel,chestFront*seamBand*zipEdge);
 // Follow the arc of the zipped collar in bind space. The blue hem
 // bridges the two atlas islands at the shoulder, even during a head turn.
 float bandBase=${variant==='girl'?'1.106':'1.074'};
 float collarCut=p.y-bandBase-1.85*p.x*p.x;
 float collarAA=max(.0013,fwidth(collarCut)*.72);
 float collarEdge=smoothstep(-collarAA,collarAA,collarCut);
 float bib=smoothstep(bandBase-.038,bandBase-.017,p.y)*
  (1.-smoothstep(bandBase+.058,bandBase+.078,p.y))*
  (1.-smoothstep(.089,.126,ax))*smoothstep(-.018,.048,p.z)*smoothstep(.27,.65,garmentWeight);
 float binding=1.-smoothstep(.001,.006,abs(collarCut-.001));
 vec3 knit=uniformTone*vec3(.73,.86,.90)*(1.-.22*binding);
 vec3 fabric=mix(vec3(.957,.954,.949)*(1.-.18*binding),knit,collarEdge);
 // The narrow zip opening and metal pull retain their own highlights.
 float tape=characterStroke(abs(p.x)-.009);
 float pull=step(bandBase+.008,p.y)*smoothstep(.098,.112,p.z);
 fabric=mix(fabric,vec3(.872,.861,.817),tape);
 diffuseColor.rgb=mix(diffuseColor.rgb,fabric,bib*(1.-pull));`:''}
 ${variant==='boy'||variant==='glasses'?`
 // A broad cotton T-shirt between the open jacket edges. The source scan
 // has directional crease shadows painted across this otherwise plain panel.
 float lower=1.-smoothstep(.68,1.14,p.y);
 // Define the jacket opening, shoulder inset and binding from the
 // same coordinates on both sides of the original atlas cuts.
 float halfShirt=mix(.109,.146,lower);
 float frontShell=cloth*smoothstep(-.025,.035,p.z)*smoothstep(.645,.683,p.y)*
                   (1.-smoothstep(1.095,1.137,p.y))*smoothstep(halfShirt-.017,halfShirt,ax);
 float shoulderEdge=uniformYoke+.018-.031*smoothstep(.139,.186,ax)-.046*smoothstep(.201,.235,ax);
 float rolled=p.y-shoulderEdge;
 float sleeveAA=max(.0014,.64*fwidth(rolled));
 vec3 shellTone=mix(uniformTone,vec3(.970,.964,.942),smoothstep(-sleeveAA,sleeveAA,rolled));
 diffuseColor.rgb=mix(diffuseColor.rgb,shellTone,frontShell);
 float edge=halfShirt-ax;
 float shirtFace=cloth*smoothstep(.051,.106,p.z)*smoothstep(.641,.655,p.y)*
                 (1.-smoothstep(1.108+.36*ax,1.129+.36*ax,p.y));
 shirtFace*=1.-smoothstep(1.061,1.108,p.y)*smoothstep(.065,.205,c.r-c.b);
 float shirtEdge=characterStroke(-edge);
 vec3 cotton=mix(vec3(.865,.849,.815),vec3(.953,.940,.913),smoothstep(.047,.159,p.z));
 float stitch=characterStroke(abs(edge-.0025)-.0029);
 float edging=characterStroke(abs(edge+.0035)-.004);
 diffuseColor.rgb=mix(diffuseColor.rgb,uniformTone*.49,shirtFace*edging);
 vec3 jacketFront=mix(cotton,vec3(.120,.194,.227),.85*stitch);
 diffuseColor.rgb=mix(diffuseColor.rgb,jacketFront,shirtFace*shirtEdge);`:''}`;
}
export function createFacialEffects(model,{variant='boy',barrette=null}={}){
 const profile=profiles[variant]||profiles.boy,rawEyes=profile.eyes||STUDENT_EYE_REGIONS[variant]||[],owned=[];
 // Gaze regions deliberately cover only the pupil/front. A closed eyelid must
 // cover the full sclera, including its bottom rim and curved side surface.
 const eyeRegions=rawEyes.map(eye=>({center:[eye.center[0],eye.center[1]-(variant==='teacher'?.003:.012),eye.center[2]],radius:eye.radius.map(v=>v*(variant==='teacher'?1.12:1.38))}));
 const palette=hairPalette[variant],mouthAnchor=mouthAnchors[variant];
 let mouthHeight=mouthAnchor?.[0];
 if(mouthAnchor&&model.getObjectByProperty('isSkinnedMesh',true)?.geometry.userData.studentFace75){
  mouthHeight=sculptStudentFace(new T.Vector3(0,...mouthAnchor),variant).y;
 }
 const uniforms={...(palette?{hairTone:{value:new T.Color(palette)}}:{}),...(barrette?{barretteMap:{value:barrette}}:{}),faceClosed:{value:0},faceInk:{value:0},faceBounds:{value:new T.Vector4(...profile.bounds)},faceSkin:{value:new T.Color(profile.skin)},faceEyeL:{value:new T.Vector4(...(eyeRegions[0]?[...eyeRegions[0].center.slice(0,2),...eyeRegions[0].radius]:[0,0,0,0]))},faceEyeR:{value:new T.Vector4(...(eyeRegions[1]?[...eyeRegions[1].center.slice(0,2),...eyeRegions[1].radius]:[0,0,0,0]))}};
 model.updateWorldMatrix(true,true);
 model.traverse(mesh=>{
  if(!mesh.isSkinnedMesh)return;
  const hair=palette;
  const clip=hair&&barrette&&!mesh.material.userData?.opticalShell;
  const joints=mesh.skeleton.bones;
  const index=name=>joints.findIndex(b=>b.name.replace(/^mixamorig[:_]?/,'')===name);
  const garmentBones=new T.Vector4(index('Spine'),index('LeftForeArm'),index('RightShoulder'),index('RightForeArm'));
  const rest=mesh.matrixWorld.clone(),normalFromLocal=new T.Matrix3().getNormalMatrix(rest);
  const paintPosition=mesh.geometry.hasAttribute('campusPaintPosition')?'campusPaintPosition':'position';
  // xyz locates the original atlas mark. The spare component follows the
  // finished cheek, so flattening a scanned lip cannot kink the new line.
  const facePosition=`faceRestPosition=faceRestFromLocal*vec4(${paintPosition},1.);`+
   (variant==='girl'?`{
     // The bridge and the re-fitted brow meet at a UV cut. Shade both
     // with the final surface height so the fringe casts one soft edge.
     vec3 surface=(faceRestFromLocal*vec4(position,1.)).xyz;
     float join=smoothstep(1.416,1.46,surface.y)*(1.-smoothstep(1.56,1.625,surface.y));
     faceRestPosition.xyz=mix(faceRestPosition.xyz,surface,join);
    }`:'')+
   (mouthAnchor?`faceRestPosition.w=(faceRestFromLocal*vec4(position,1.)).y-${mouthHeight.toFixed(5)};`:'');
  const patch=source=>{
   const material=source.clone(),previous=source.onBeforeCompile,cache=source.customProgramCacheKey.bind(source);
   // The teacher and pupils share the same diffuse light at the board.
   material.userData.sceneDaylight=true;
   // All student skin and uniforms are closed outer surfaces. Casting from
   // the back faces removes triangle-shaped self-shadow acne on their fronts.
   if(variant!=='teacher')material.shadowSide=T.BackSide;
   material.onBeforeCompile=shader=>{
    previous.call(source,shader);Object.assign(shader.uniforms,uniforms,{faceRestFromLocal:{value:rest},hairNormalFromLocal:{value:normalFromLocal},garmentBones:{value:garmentBones},uniformTone:{value:new T.Color(jackets[variant]?.[1]||'#dce5d1')},uniformYoke:{value:jackets[variant]?.[0]||0}});
    shader.vertexShader=(paintPosition==='position'?'':'attribute vec3 campusPaintPosition;\n')+'uniform vec4 garmentBones; varying float garmentWeight; varying vec4 faceRestPosition; varying vec3 hairNormal;\nuniform mat4 faceRestFromLocal; uniform mat3 hairNormalFromLocal;\n'+shader.vertexShader;
    shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvec4 armBones=step(garmentBones.x-.5,skinIndex)*(1.-step(garmentBones.y+.5,skinIndex))+step(garmentBones.z-.5,skinIndex)*(1.-step(garmentBones.w+.5,skinIndex));garmentWeight=dot(armBones+vec4(1.)-step(vec4(.5),skinIndex),skinWeight);'+facePosition+'hairNormal=hairNormalFromLocal*normal;');
    shader.fragmentShader=`varying float garmentWeight; uniform vec3 uniformTone; uniform float uniformYoke; varying vec4 faceRestPosition; varying vec3 hairNormal;
${hair?'uniform vec3 hairTone;':''}
${clip?'uniform sampler2D barretteMap;':''}
uniform float faceClosed;uniform float faceInk;uniform vec4 faceBounds;
uniform vec4 faceEyeL;uniform vec4 faceEyeR;uniform vec3 faceSkin;
float characterStroke(float distanceToEdge){
 float aa=max(fwidth(distanceToEdge)*.65,.00025);
 return 1.-smoothstep(-aa,aa,distanceToEdge);
}
vec2 lidMask(vec4 eye){
 if(eye.z<.001)return vec2(0.);
 vec2 p=(faceRestPosition.xy-eye.xy)/eye.zw;
 float disc=1.-smoothstep(.90,1.04,length(p));
 float slit=(1.-smoothstep(.035,.09,abs(p.y+.12-.16*p.x*p.x)))*(1.-smoothstep(.72,.88,abs(p.x)));
 return vec2(disc,slit);
}
`+shader.fragmentShader;
    shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
 vec3 p=faceRestPosition.xyz,c=diffuseColor.rgb;
 float cloth=smoothstep(.58,.93,garmentWeight);
 { ${garmentFragment(variant)} }
 { ${garmentDetailFragment(variant)} }
 ${hair?`c=diffuseColor.rgb;
 // The dark hair in the existing atlas shares a material with brows, lenses,
 // pupils and skin. Restrict the change to the cranium and side/back locks.
 float crown=smoothstep(${variant==='ponytail'?'1.428,1.455':'1.485,1.52'},faceRestPosition.y);
 float backHair=1.-smoothstep(.035,.105,faceRestPosition.z);
 float lock=smoothstep(.18,.23,abs(faceRestPosition.x))*step(faceRestPosition.z,.15);
 float head=smoothstep(${variant==='girl'?'1.01,1.09':'1.17,1.24'},faceRestPosition.y)*max(crown,max(backHair,lock));
 float skinReject=1.-smoothstep(.10,.29,c.r-c.b);
 float hairMask=head*skinReject*(1.-smoothstep(.18,.33,c.g));
 ${variant==='girl'?`float violet=smoothstep(.018,.065,c.r-c.g)*smoothstep(.007,.05,c.b-c.g);
 hairMask=violet*smoothstep(.96,1.04,faceRestPosition.y);`:''}
 hairMask*=1.-smoothstep(.055,.18,c.b-1.6*c.r);
 ${variant==='girl'?`float nape=smoothstep(1.21,1.27,p.y)*(1.-smoothstep(.00,.07,p.z));
 hairMask=max(hairMask,nape*(1.-smoothstep(.12,.26,c.g))*skinReject);
 #ifdef USE_MAP
  // All panels of the rebuilt bob use the same hair swatch. The ear and pin
  // have their own pigment, independent of shadow or the atlas purple hue.
  float bobSwatch=1.-smoothstep(.0003,.0012,distance(vMapUv,vec2(.2280826,.0921907)));
  hairMask=max(hairMask,bobSwatch);
 #endif`:''}
 hairMask*=1.-cloth;
 ${variant==='glasses'?'hairMask=max(hairMask,smoothstep(1.565,1.590,p.y)*(1.-cloth));':''}
 float value=dot(c,vec3(.30,.59,.11));
 float crownLight=smoothstep(1.37,1.68,faceRestPosition.y+.20*faceRestPosition.z-.17*faceRestPosition.x);
 float shade=.56+.37*crownLight+.17*smoothstep(.001,.052,value);
 ${variant==='ponytail'?`float t=clamp((faceRestPosition.y-1.442)/.154,0.,1.);
 float notch=min(abs(faceRestPosition.x+.063-.023*t),abs(faceRestPosition.x-.070+.018*t));
 float width=.015*(1.-t);
 float crease=(1.-smoothstep(width*.5,width+.0025,notch))*smoothstep(.17,.205,faceRestPosition.z)*smoothstep(1.435,1.448,faceRestPosition.y)*(1.-smoothstep(.88,1.,t));
 shade*=1.-.53*crease;`:''}
 vec3 hairColor=hairTone*shade;
 vec3 n=normalize(hairNormal);
 ${variant==='boy'?`// The raised forelock shades its underside; the swept crown shares a
 // continuous warm plane with the temples in the classroom reference.
 vec3 dome=normalize((p-vec3(0.,1.50,-.020))/vec3(.25,.23,.28));
 vec3 flow=normalize(mix(n,dome,.36));
 float upper=smoothstep(-.56,.90,dot(flow,normalize(vec3(.40,.82,-.27))));
 float crest=smoothstep(.105,.252,p.z+.12*p.x)*smoothstep(1.48,1.62,p.y);
 float underside=1.-smoothstep(-.58,.65,n.y);
 hairColor=mix(vec3(.012,.009,.009),vec3(.078,.058,.047),upper);
 #ifdef CAMPUS_SCENE_DAYLIGHT
  hairColor=mix(vec3(.020,.024,.023),vec3(.072,.081,.074),upper);
 #endif
 hairColor*=1.-crest*(.25+.44*underside);`:''}
 ${variant==='girl'||variant==='ponytail'?`float plane=smoothstep(-.45,.85,dot(n,normalize(vec3(.36,.83,.25))));
 hairColor*=.71+.32*plane;`:''}
 ${variant==='ponytail'?`#ifdef CAMPUS_DAY_LIGHT
  // The broad brown fringe in the shared desk shot keeps a muted midtone.
  float midtone=dot(hairColor,vec3(.72,.19,.09));
  hairColor=mix(hairColor,vec3(midtone),.48);
 #endif`:''}
 ${variant==='girl'?`// Leave 60% of the old #623357 pigment against white (display sRGB #a1859a).
 float topLight=smoothstep(1.29,1.71,p.y);
 // The fringe turns under above the eyes. Keep its lower edge darker than
 // the broad side lock while using exactly the same pigment on both panels.
 float angle=abs(atan(p.x,p.z+.046));
 float fringeShade=(1.-smoothstep(.81,1.00,angle))*(1.-smoothstep(1.555,1.702,p.y));
 float sidePlane=smoothstep(.85,1.24,angle)*(1.-smoothstep(1.66,2.40,angle))*smoothstep(1.26,1.49,p.y);
 hairColor=hairTone*mix(.81,1.08,topLight)*(1.-.64*fringeShade)*(1.+.10*sidePlane);
 #ifdef CAMPUS_DAY_LIGHT
  vec3 plum=mix(vec3(.122,.033,.095),hairTone,.53+.16*topLight);
  hairColor=plum*mix(.91,1.01,topLight)*(1.-.34*fringeShade)*(1.+.03*sidePlane);
 #endif
 // Three tapered splits align with the actual cuts in the lower fringe.
 float az=atan(p.x,p.z+.046);
 float rise=clamp((p.y-(1.551-.009*sin(az)))/.108,0.,1.);
 float slit=min(abs(az+.541-.092*rise),min(abs(az+.140-.044*rise),abs(az-.384+.061*rise)));
 float width=.049*(1.-rise)*(1.-.24*rise);
 float aa=max(fwidth(slit)*.64,.002);
 float split=(1.-smoothstep(width-aa,width+aa,slit))*(1.-smoothstep(.79,1.,rise));
 hairColor*=1.-.64*split*(1.-smoothstep(.79,.93,angle));`:''}
 diffuseColor.rgb=mix(c,hairColor,hairMask);
 // Unify the clay skin midtone and keep the small folds from the original atlas.
 float complexion=smoothstep(.105,.28,c.r-c.g)*smoothstep(.045,.13,c.g-c.b)*smoothstep(.33,.65,c.r);
 vec3 warmSkin=mix(c,vec3(.990,.640,.435),.25);
 diffuseColor.rgb=mix(diffuseColor.rgb,warmSkin,complexion*(1.-hairMask));
 // The imported eye and lip had different skin swatches along their UV cuts.
 // Carry a single cheek pigment across these cuts; actual lights shape the face.
 float faceSkinMask=smoothstep(.07,.18,c.r-c.g)*smoothstep(.025,.11,c.g-c.b)*smoothstep(.22,.52,c.r);
 float cheekFront=smoothstep(.032,.105,p.z)*smoothstep(faceBounds.x-.008,faceBounds.x+.075,p.y)*
                  (1.-smoothstep(1.53,1.59,p.y))*(1.-smoothstep(.196,.260,abs(p.x)));
 ${variant==='girl'?`// The replacement brow and the original temple carry different
 // skin samples. Give them a common material up to the actual hairline.
 float browBand=smoothstep(1.465,1.488,p.y)*(1.-smoothstep(1.549,1.58,p.y))*
  (1.-smoothstep(.154,.186,abs(p.x)))*smoothstep(.109,.136,p.z)*(1.-hairMask);
 ${source.userData.opticalShell?'browBand*=1.-eyeFinish;':''}
 faceSkinMask=max(faceSkinMask,browBand);`:''}
 float cheekHeight=p.y;
 #ifdef CAMPUS_DAY_LIGHT
  cheekHeight+=1.370-${profile.cheekCenter.toFixed(3)};
 #endif
 vec3 cheekTint=mix(vec3(.905,.470,.255),vec3(.958,.566,.336),smoothstep(1.21,1.48,cheekHeight));
 #ifdef CAMPUS_DAY_LIGHT
  // One complexion pigment for the cheek, its socket and the skin around
  // the mouth. Sunlight and reflected light are properties of the map.
  cheekTint*=(faceSkin/faceSkin.r)/vec3(1.,.584,.376);
  #ifdef CAMPUS_SCENE_DAYLIGHT
   cheekTint=faceSkin;
  #endif
 #endif
 float blendSkin=.95*faceSkinMask*cheekFront*(1.-hairMask);
 ${variant==='girl'?'blendSkin=max(blendSkin,browBand);':''}
 diffuseColor.rgb=mix(diffuseColor.rgb,cheekTint,blendSkin);
 // Hair and the projecting cheek cast narrow contact shadows. They follow
 // the head through its poses, including when the player faces away from the sun.
 float underJaw=(1.-smoothstep(faceBounds.x+.022,faceBounds.x+.111,p.y))*
                smoothstep(faceBounds.x-.023,faceBounds.x+.009,p.y);
 float belowFringe=(1.-smoothstep(.004,.086,abs(p.y-${STUDENT_FRINGE_Y[variant].toFixed(3)})))*
                   (1.-smoothstep(.140,.230,abs(p.x)))*smoothstep(.082,.164,p.z);
 float edgeWrap=smoothstep(.104,.222,abs(p.x))*(1.-smoothstep(faceBounds.x+.092,faceBounds.x+.22,p.y));
 float faceArea=smoothstep(faceBounds.x-.024,faceBounds.x+.010,p.y)*(1.-smoothstep(1.56,1.64,p.y))*smoothstep(-.018,.099,p.z);
 float chinTurn=smoothstep(.12,.86,-normalize(hairNormal).y)*(1.-smoothstep(1.28,1.39,p.y));
 float cheekShelter=(1.-hairMask)*faceArea*clamp(.46*underJaw+.27*belowFringe+.18*edgeWrap+.29*chinTurn,0.,.70);
 #ifdef CAMPUS_SCENE_DAYLIGHT
  // Keep only contact colour under the fringe; the room lights supply the
  // broad cheek/chin gradient instead of painting a second shadow into skin.
  cheekShelter*=.24;
 #endif
 diffuseColor.rgb*=mix(vec3(1.),vec3(.56,.373,.291),faceSkinMask*cheekShelter);
 ${variant==='glasses'?`// Only the front discs get this finish. Keep the frame, bridge and arms.
 float lensFront=smoothstep(.132,.194,p.z)*smoothstep(1.332,1.363,p.y)*(1.-smoothstep(1.52,1.558,p.y));
 float lens= lensFront*smoothstep(.21,.51,min(c.r,min(c.b,c.g)))*(1.-smoothstep(.038,.13,c.r-c.b));
 // Continue the cheek pigment between the lenses. The atlas has a painted
 // highlight and nostril shadow here even after the protruding vertices move.
 float noseWidth=.057-.017*smoothstep(1.37,1.405,p.y);
 float noseSkin=(1.-smoothstep(noseWidth-.015,noseWidth,abs(p.x)))*smoothstep(1.306,1.334,p.y)*
                (1.-smoothstep(1.396,1.413,p.y))*smoothstep(.213,.239,p.z);
 diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.939,.541,.327),vec3(.965,.605,.393),smoothstep(1.318,1.385,p.y)),noseSkin);
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.701,.646,.502),lens);
 float t=clamp((p.y-1.535)/.18,0.,1.);
 float gap=min(abs(p.x+.111-.031*t),abs(p.x-.035+.025*t));
 float part=(1.-smoothstep(.001,.004+.009*(1.-t),gap))*(1.-smoothstep(.50,1.,t))*smoothstep(.12,.19,p.z);
 diffuseColor.rgb*=1.-.61*part*hairMask;`:''}
 ${variant==='boy'||variant==='glasses'?`
 // Place the expression on the skinned face so it turns and is occluded
 // with the lip. Feather into the surrounding skin beyond the scanned mouth.
 float mx=p.x+.0035,my=p.y-${variant==='boy'?'1.288':'1.285'};
 float lipPatch=(1.-smoothstep(.071,.086,abs(mx)))*(1.-smoothstep(.014,.028,abs(my)))*smoothstep(.10,.16,p.z);
 vec3 lipSkin=cheekTint*mix(vec3(1.),vec3(.56,.373,.291),cheekShelter);
 diffuseColor.rgb=mix(diffuseColor.rgb,lipSkin,lipPatch);
 ${variant==='boy'?`
 // The open mouth is wide and shallow. Its upper edge and the three
 // rounded tooth tips rise together towards the centre of the face.
 float u=mx/.056;
 float mouthY=faceRestPosition.w-(.0025-.0028*u*u);
 float opening=(pow(pow(abs(u),3.)+pow(abs(mouthY/.0169),3.),1./3.)-1.)*.0142;
 float toothX=mx-clamp(floor(mx/.0345+.5),-1.,1.)*.0345;
 vec2 tooth=vec2(toothX/.0176,(mouthY-.0110)/.0118);
 float teeth=(length(tooth)-1.)*.0141;
 vec3 mouthInk=mix(vec3(.024,.010,.010),vec3(.95,.88,.79),characterStroke(teeth));
 diffuseColor.rgb=mix(diffuseColor.rgb,mouthInk,lipPatch*characterStroke(opening));`:`
 float u=mx/.064;
 float curve=.0110*u*u+.018*mx;
 float smile=length(vec2(max(abs(mx)-.064,0.),faceRestPosition.w-curve))-.0046;
 diffuseColor.rgb=mix(diffuseColor.rgb,lipSkin*vec3(.54,.46,.40),lipPatch*characterStroke(smile));`}`:''}
 ${variant==='girl'||variant==='ponytail'?`
 float mouthX=p.x+.004;
 float oldMouthY=${variant==='girl'?'1.303':'1.250'};
 float lipZone=(1.-smoothstep(.053,.071,abs(mouthX)))*(1.-smoothstep(.012,.023,abs(p.y-oldMouthY)))*smoothstep(.09,.13,p.z);
 // Restore the cheek across the whole old atlas mark. Replacing only its
 // darker texels leaves a light rectangle above the new pale mouth.
 vec3 lipSkin=cheekTint*mix(vec3(1.),vec3(.56,.373,.291),cheekShelter);
 diffuseColor.rgb=mix(diffuseColor.rgb,lipSkin,lipZone);
 ${variant==='girl'?`
 // The bob-haired student's resting mouth is a short, pale peach arc.
 float u=mouthX/.033;
 float lipDist=length(vec2(max(abs(mouthX)-.033,0.),faceRestPosition.w+.0044*u*u))-.0032;
 vec3 lipInk=diffuseColor.rgb*vec3(.99,.615,.46);`:`
 // The ponytailed student's dark line spans most of the distance between her eyes.
 float u=mouthX/.086;
 float lipDist=length(vec2(max(abs(mouthX)-.086,0.),faceRestPosition.w+.0008*u*u))-.0045;
 vec3 lipInk=vec3(.205,.065,.029);`}
 float lipAA=max(fwidth(lipDist)*.65,.0012);
 float stroke=(1.-smoothstep(-lipAA,lipAA,lipDist))*(1.-.20*smoothstep(.78,1.,abs(u)));
 diffuseColor.rgb=mix(diffuseColor.rgb,lipInk,smoothstep(.09,.13,p.z)*stroke);`:''}
 ${variant==='girl'&&clip?`// Project the tiny printed clip around the right temple in bind space.
 // The same pixel follows the head through all animation and lighting states.
 float arc=atan(p.x,p.z+.046);
 vec2 clipUv=vec2(.5+(arc-.74)/.63,.5+(p.y-1.682+.016*(arc-.74))/.047);
 // A transparent gutter lets the sampler interpolate through the decal edge.
 vec4 clipPaint=texture2D(barretteMap,clipUv);
 float clipCoverage=clipPaint.a*hairMask;
 #ifdef CAMPUS_DAY_LIGHT
  vec2 clipMargin=min(clipUv,1.-clipUv);
  clipCoverage*=smoothstep(0.,.028,min(clipMargin.x,clipMargin.y));
 #endif
 diffuseColor.rgb=mix(diffuseColor.rgb,clipPaint.rgb,clipCoverage);
 float stud=length(vec2((arc-1.14)*.285,p.y-1.485));
 float backing=characterStroke(stud-.013);
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.59,.32,.13),hairMask*backing);
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.99,.85,.64),hairMask*characterStroke(stud-.008));`:''}`:''}
 ${variant==='boy'||variant==='girl'?`
 float sole=smoothstep(.024,.041,p.y);
 float shoeTop=1.-smoothstep(.120+.052*(1.-smoothstep(.015,.130,p.z)),.142+.054*(1.-smoothstep(.015,.130,p.z)),p.y);
 float foot=sole*shoeTop*smoothstep(.045,.071,abs(p.x));
 float instep=smoothstep(.097,.137,p.y)*(1.-smoothstep(.056,.14,p.z));
 float fabric=1.-instep*(1.-smoothstep(.015,.068,c.b-c.r));
 float toe=smoothstep(.135,.162,p.z);
 vec3 shoeTone=${variant==='boy'?'vec3(.596,.031,.028)':'vec3(.027,.370,.301)'};
 diffuseColor.rgb=mix(diffuseColor.rgb,shoeTone*(.83+.17*smoothstep(.025,.122,p.y)),foot*fabric);
 ${variant==='boy'?'diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.94,.921,.87),foot*toe);':''}`:''}
 ${variant==='teacher'?`float axis=1.680+.73*p.x*p.x;
 float band=(1.-smoothstep(.017,.024,abs(p.y-axis)))*(1.-smoothstep(.163,.188,abs(p.x)))*smoothstep(.142,.162,p.z);
 float stain=1.-smoothstep(.54,.96,c.r);
 vec3 skin=mix(vec3(.965,.63,.15),vec3(.89,.56,.13),smoothstep(.03,.19,abs(p.x)));
 diffuseColor.rgb=mix(diffuseColor.rgb,skin,band*stain);
 float tri=1.-4.*abs(fract((p.x+.006)/.022)-.5);
 float taper=1.-smoothstep(.105,.177,abs(p.x));
 float d=abs(p.y-axis-tri*(.002+.0054*taper))-(.0015+.0019*taper);
 float aa=max(fwidth(d)*.63,.0005);
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.035,.023,.013),(1.-smoothstep(-aa,aa,d))*band);`:''}
 vec2 lids=max(lidMask(faceEyeL),lidMask(faceEyeR));
 float front=smoothstep(.07,.16,faceRestPosition.z);
 diffuseColor.rgb=mix(diffuseColor.rgb,mix(faceSkin,vec3(.035,.022,.014),lids.y),lids.x*front*faceClosed);
 float face=smoothstep(faceBounds.x,faceBounds.x+.02,faceRestPosition.y)*(1.-smoothstep(faceBounds.y-.025,faceBounds.y,faceRestPosition.y));
 face*=1.-smoothstep(faceBounds.z-.025,faceBounds.z,abs(faceRestPosition.x));
 face*=smoothstep(faceBounds.w,faceBounds.w+.025,faceRestPosition.z);
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.002,.0025,.003),face*faceInk);
`);
   if(hair){
    // Use the underlying cheek curvature for daylight. The imported normals
    // turn towards the bulging eyeball even on skin just outside its socket.
    const glasses=variant==='glasses';
    const varying='#ifdef CAMPUS_DAY_LIGHT\nvarying vec3 cheekNormalV;\n'+(glasses?'varying vec3 paneNormalV;\n':'')+'#endif\n#ifdef CAMPUS_SCENE_DAYLIGHT\nvarying mat3 cheekFrameV;\n#endif\n';
    shader.vertexShader=varying+shader.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
     #ifdef CAMPUS_DAY_LIGHT
      mat3 headToView=transpose(mat3(faceRestFromLocal));
      #ifdef USE_SKINNING
       headToView=mat3(skinMatrix)*headToView;
      #endif
      headToView=normalMatrix*headToView;
      vec3 cheek=faceRestPosition.xyz-vec3(0.,${profile.cheekCenter.toFixed(3)},-.030);
      // Below eye level the jaw turns under the projecting cheek. Above it
      // the normal is continuous across the scanned sockets and mouth seam.
      float jawTurn=1.-smoothstep(-.110,.012,cheek.y);
      // Interpolate the unnormalised surface gradient. Normalising at the
      // sparse scan vertices first leaves triangle-shaped light transitions.
      cheekNormalV=headToView*vec3(cheek.x*(5.8+.7*jawTurn),
       cheek.y*(4.9+2.2*jawTurn)-.067*jawTurn,cheek.z*3.45);
      #ifdef CAMPUS_SCENE_DAYLIGHT
       cheekFrameV=headToView;
      #endif
      ${glasses?'paneNormalV=normalize(headToView*vec3(sign(faceRestPosition.x)*.65,.09,1.));':''}
     #endif`);
    shader.fragmentShader=varying+shader.fragmentShader;
    shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
     #ifdef CAMPUS_SCENE_DAYLIGHT
      float faceNormalWeight=faceSkinMask*(1.-hairMask)*(1.-cloth)*
       smoothstep(faceBounds.x-.016,faceBounds.x+.026,p.y)*(1.-smoothstep(1.565,1.64,p.y))*smoothstep(-.105,.045,p.z);
      faceNormalWeight=max(faceNormalWeight,${variant==='boy'||glasses?'lipPatch':'lipZone'});
      ${glasses?'faceNormalWeight*=1.-lens;':''}
      // Evaluate the jaw curve per fragment; interpolating its nonlinear
      // bend at sparse scan vertices produces diagonal lighting bands.
      vec3 cheekAtPixel=p-vec3(0.,${profile.cheekCenter.toFixed(3)},-.030);
      float jawAtPixel=1.-smoothstep(-.110,.012,cheekAtPixel.y);
      vec3 cheekGradient=vec3(cheekAtPixel.x*(5.8+.7*jawAtPixel),
       cheekAtPixel.y*(4.9+2.2*jawAtPixel)-.067*jawAtPixel,cheekAtPixel.z*3.45);
      normal=normalize(mix(normal,normalize(cheekFrameV*cheekGradient),faceNormalWeight));
      ${source.userData.opticalShell?`// The eyes are fitted to a sparse scan. Shade the whole white using the
      // fitted curvature, without a second crescent from the old socket.
      float showWhite=eyeFinish*(1.-faceClosed)*(1.-faceInk);
      normal=normalize(mix(normal,normalize(cheekFrameV*eyeGradient),showWhite));`:''}
     #endif`);
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
     #ifdef CAMPUS_SCENE_DAYLIGHT
      {
      vec3 sunDir=mat3(viewMatrix)*campusActorSunDir;
      float lightSide=smoothstep(-.32,.83,dot(normal,sunDir));
      float skySide=smoothstep(-.80,.78,dot(normal,viewMatrix[1].xyz));
      float key=lightSide*(.26+.74*sunVisibility);
      float cavityShade=smoothstep(.06,.72,cavity);
      // The cloth has a different dye response for each school jacket.
      // Keep the lighter band over the shoulders and the zip neutral.
      float blueFabric=smoothstep(.11,.34,diffuseColor.b-diffuseColor.r)*smoothstep(.15,.40,diffuseColor.b);
      float uniformArea=smoothstep(.135,.19,p.y)*(1.-smoothstep(1.130,1.19,p.y));
      float blueArea=blueFabric*uniformArea;
      float underCollar=smoothstep(.90,1.09,p.y)*(1.-smoothstep(1.10,1.18,p.y))*
        (1.-smoothstep(.084,.195,abs(p.x)))*smoothstep(.04,.112,p.z);
      float whiteArea=cloth*smoothstep(.55,.91,min(diffuseColor.r,diffuseColor.g));
      vec3 dye=vec3(${fabricDye[variant].join(',')});
      vec3 dyed=outgoingLight;
      dyed.r=dyed.r*.72+dye.r*dyed.b*.34;
      // Sky still reaches the top of a sleeve in the shadow of the head.
      // Ease the change from open sky to direct sun on curved cloth.
      float clothLight=key*(.58+.42*key);
      dyed.gb*=mix(vec2(.67,.55),vec2(1.17,1.0),clothLight)*mix(vec2(1.),dye.gb,.83);
      dyed.g+=outgoingLight.b*(.027*skySide+.051*clothLight);
      dyed*=1.-.19*cavityShade;
      outgoingLight=mix(outgoingLight,dyed,blueArea);
      outgoingLight*=mix(vec3(1.),mix(vec3(.95,.93,.93),vec3(1.,.99,.968),key)*(.79+.18*skySide),whiteArea);
      // A hem casts onto the top of the trousers. The shirt receives
      // bounce at the waist but is shaded in the fold below the chin.
      float hemLine=1.-smoothstep(.603,.683,p.y);
      float overlap=hemLine*smoothstep(.504,.612,p.y)*(1.-smoothstep(.161,.26,abs(p.x)));
      outgoingLight*=1.-.33*underCollar*cloth-.31*overlap*blueFabric;
      // This is a contact shadow, fixed to the cheek, below the brow,
      // the lower edge of the eyeball and the chin. No screen-space mask.
      float visibleSkin=faceNormalWeight*(1.-faceInk)*(1.-faceClosed);
      float shelter=clamp(.56*underJaw+.24*edgeWrap+.45*chinTurn,0.,1.);
      float brow=belowFringe*${profile.fringeCover.toFixed(2)};
      ${variant==='girl'?'brow*=1.-.28*smoothstep(.095,.155,abs(p.x));':''}
      float shade=max(.46*shelter,brow);
      ${source.userData.opticalShell?'shade=max(shade,socketContact*.62);':''}
      vec3 cheek=outgoingLight*mix(vec3(1.105,1.035,.985),vec3(1.04,1.,.97),key);
      cheek*=mix(vec3(.975,.955,.931),vec3(1.06,1.035,1.),skySide);
      cheek*=mix(vec3(1.),vec3(.75,.57,.49),shade);
      outgoingLight=mix(outgoingLight,cheek,visibleSkin);
      float neckSkin=faceSkinMask*(1.-hairMask)*(1.-cloth)*(1.-smoothstep(.090,.155,abs(p.x)))*
        smoothstep(1.065,1.12,p.y)*(1.-smoothstep(faceBounds.x+.016,faceBounds.x+.075,p.y));
      outgoingLight*=mix(vec3(1.),vec3(.62,.48,.40),neckSkin);
      // A broad, warm sheen follows the rounded crown and the map's sun.
      vec3 halfway=sunDir+normalize(vViewPosition);
      vec3 crownNormal=normalize(mix(normal,normalize(cheekNormalV),.28));
      float sheen=smoothstep(.58,.99,dot(crownNormal,halfway*inversesqrt(max(dot(halfway,halfway),.0001))));
      float hairCoverage=hairMask*(1.-faceInk)*(1.-smoothstep(.40,.80,max(diffuseColor.r,diffuseColor.g)));
      vec3 hairLit=outgoingLight*mix(vec3(.80,.75,.80),vec3(.98,.90,.90),key);
      hairLit+=(diffuseColor.rgb*.32+vec3(.018,.014,.011))*sheen*sheen*sunVisibility*daySunTint;
      outgoingLight=mix(outgoingLight,hairLit,hairCoverage);
      }
     #endif
     ${glasses?`#ifndef CAMPUS_NIGHT
      vec3 paneColor=diffuseColor.rgb*.96;
      #ifdef CAMPUS_DAY_LIGHT
       float direct=smoothstep(-.35,.83,dot(normalize(paneNormalV),mat3(viewMatrix)*campusActorSunDir));
       vec3 indirect=skyLight*vec3(1.045,1.095,1.10);
       vec3 beam=daySunTint*((1.-skyShare)*sunVisibility*direct)*vec3(.50,.44,.23);
       // Diffuse ivory lenses stay opaque, including from a grazing angle.
       paneColor=vec3(.85,.84,.71)*(indirect+beam)+vec3(.044,.039,.030)*localWindowFill;
      #endif
      outgoingLight=mix(outgoingLight,paneColor,lens*(1.-faceInk));
     #endif`:''}
     #include <opaque_fragment>
     #ifdef CAMPUS_SCENE_DAYLIGHT
      // The cheek, eye and lid already share a fitted light gradient.
      // Mark the central face in the opaque pass only. The hair keeps its
      // normal contact shading and the compositor outputs alpha one.
      float faceCoverage=smoothstep(faceBounds.x+.026,faceBounds.x+.080,p.y)*
       (1.-smoothstep(.160,.220,abs(p.x)))*smoothstep(.055,.11,p.z)*(1.-hairMask);
      gl_FragColor.a=mix(gl_FragColor.a,${SHADED_FACE_ALPHA.toFixed(3)},faceCoverage);
     #endif`);
   }

   };
   material.customProgramCacheKey=()=>cache()+'-'+paintPosition+'-face285-'+variant+(clip?'-barrette':'');owned.push(material);return material;
  };
  mesh.material=Array.isArray(mesh.material)?mesh.material.map(patch):patch(mesh.material);
 });
 let disposed=false;
 return{update({stunned=false,inkLeft=0}={},dt=0,reset=false){
  const goal=stunned?1:0;uniforms.faceClosed.value=reset?goal:T.MathUtils.damp(uniforms.faceClosed.value,goal,stunned?28:12,Math.max(0,dt));
  uniforms.faceInk.value=T.MathUtils.smoothstep(Math.max(0,Number(inkLeft)||0),0,1.5);
 },diagnostics:()=>({closed:uniforms.faceClosed.value,ink:uniforms.faceInk.value}),dispose(){if(disposed)return;disposed=true;owned.forEach(m=>m.dispose());}};
}
