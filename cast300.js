import {facePrint439,loadSupplySurface} from './supply-models439.js?v=campus-439&rev=449';
import {finishCastSurface} from './cast-lighting409.js?v=campus-409&rev=409';
import {shapeBody366} from './cast-body366.js?v=campus-366&rev=414';
import {shapeHair366,PONYTAIL_START,fitPostTail} from './cast-hair366.js?v=campus-366&rev=443';
import {castCavities} from './cast-cavities366.js?v=campus-366&rev=406';
import {pupilProjection} from './eye-projection350.js?v=campus-350&rev=350';
import {bindTeacherFace} from './workshop-teacher-face312.js?v=campus-312&rev=312';
import {bindWorkshopHead} from './workshop-head310.js?v=campus-310&rev=449';
import {bindWorkshopUniform} from './workshop-uniform309.js?v=campus-334&rev=449';
import {BufferAttribute,Color,MathUtils,Matrix4,Quaternion,Vector3,Vector4} from './vendor/three.module.js';
import {useCharacterBaseColor} from './character-materials.js?v=campus-334&rev=449';

// Fixed eye centers (x mirrored about the face, y, z) and student pupil
// radii in authored head coordinates. Lenses are a separate opaque mesh.
const eyes={
 boy:[64.25,805,115,6.025], glasses:[64.25,805,117.5,4.2],
 girl:[62.25,804,115,8.1], ponytail:[63,807,115,11.3]
};
const teacherEye=[47.7,861.5,82];
// Units are the Blender pattern coordinates, stored separately from the
// bind pose so bending a wrist or folding the jacket cannot move a seam.
// Each panel retains its baked occlusion. Only filter the edge over a pixel.
function garmentShader(role){
 const boy=role==='boy',male=boy||role==='glasses';
 const sleeveHeight={boy:518,glasses:511,girl:513,ponytail:495}[role];
 return `
  float panel300(float d){
    float aa=clamp(.74*fwidth(d),.76,18.);
    return smoothstep(-aa,aa,d);
  }
  // An edge on each side of the stripe keeps its pixel coverage stable
  // even when the stripe is narrower than a pixel. Differentiate the
  // signed coordinate before folding it down the centre of the garment.
  float stitch300(float u,float width){
    float aa=clamp(.74*fwidth(u),.76,30.);
    return smoothstep(-aa,aa,u+width)-smoothstep(-aa,aa,u-width);
  }
  // Signed height above the bottom edge in the unfolded uniform.
  float jacketLevel300(vec3 p){
    return p.y-(342.+.00022*p.x*p.x);
  }
  vec3 uniform300(vec4 patternCoord){
    vec3 p=patternCoord.xyz*640.-vec3(320.,0.,128.);
    float x=abs(p.x),y=p.y,z=p.z;
    vec3 blue=${boy?'vec3(.0,.223,.701)':'vec3(.001,.289,.811)'};
    vec3 rib=${boy?'vec3(.001,.061,.326)':male?'vec3(.002,.091,.495)':'vec3(.002,.192,.616)'};
    vec3 white=${boy?'vec3(.672,.687,.716)':'vec3(.98,.971,.953)'};
    #ifdef CAMPUS_DAY_LIGHT
     blue=vec3(.001,.253,.803);
     white=vec3(.555,.554,.574);
     rib=vec3(.009,.137,.49);
    #endif
    vec3 cloth;
    if(y<205.){
      vec3 sole=${boy?'vec3(.776,.761,.73)':'vec3(.964,.925,.91)'};
      vec3 shoe=${boy?'vec3(.61,.0075,.023)':male?'vec3(.716,.012,.025)':'vec3(.001,.25,.193)'};
      #ifdef CAMPUS_DAY_LIGHT
       shoe=${male?'vec3(.639,.005,.017)':'vec3(.032,.415,.348)'};
      #endif
      ${male?`
      float side=54.-z+.25*(y-13.);
      float top=y-59.;
      float corner=max(0.,14.-abs(top-side));
      float edge=max(top,side)+corner*corner/56.;
      shoe=mix(sole,shoe,panel300(edge));`:''}
      cloth=mix(sole,shoe,panel300(y-13.));
      cloth=mix(cloth,white,panel300(y-96.));
      cloth=mix(cloth,rib,panel300(y-107.));
      cloth=mix(cloth,blue,panel300(y-118.));
    }else{
      // The 2D sleeve chart is still in a T pose, while the stitched
      // jacket hangs down. Share one stripe across the facing panels.
      float front=smoothstep(-3.,45.,chartPoint.z);
      float lateral=abs(chartPoint.x);
      float shoulder=${male?'564.':'mix(552.,505.+min(lateral,77.)*.62,front)'};
      float outer=smoothstep(${male?'62.':'75.'},149.,lateral);
      float seam=mix(shoulder,${sleeveHeight}.,outer);
      float seamBody=chartPoint.y-seam;
      float cap=${male?'172.':'176.'}-x;
      float blend=smoothstep(112.,174.,x)*smoothstep(12.,54.,abs(chartPoint.y-skinPoint.y));
      float yoke=min(mix(seamBody,cap,blend),cap);
      #ifdef CAMPUS_DAY_LIGHT
       if(actorClassDay){
        // Raising an elbow folds the arm across the chest anchor. Follow
        // the cut of the cloth here so a second white seam cannot appear
        // below the armpit. Blend with the same weight as the seat fold.
        float face=smoothstep(8.,58.,z);
        float innerLine=${male?'560.':'mix(562.,507.+min(x,77.)*.62,face)'};
        float band=mix(innerLine,589.,smoothstep(76.,150.,x));
        ${role==='girl'?'band-=18.*(1.-face)*(1.-smoothstep(72.,134.,x));':''}
        ${role==='ponytail'?'band+=mix(12.,-9.,smoothstep(52.,142.,x))*(1.-face);':''}
        float stripe=min(y-band,166.-x+.29*(y-581.));
        yoke=mix(yoke,stripe,chartPoint.w*smoothstep(398.,473.,y));
       }
      #endif
      // The bottom edge belongs to the jacket, even when seated. Use
      // one continuous height around the hips in the cutting pattern.
      float level=jacketLevel300(p);
      float body=panel300(min(level,z-17.));
      cloth=mix(blue,white,panel300(yoke));
      cloth=mix(cloth,rib,panel300(x-287.));
      ${male?`
      // The side piping follows the shirt opening up to the collar.
      float w=79.-.069*max(y-380.,0.)-4.*(1.-smoothstep(340.,355.,y))
        -4.*smoothstep(590.,625.,y)-24.*smoothstep(620.,642.,y);
      float strip=x-w;
      vec3 piping=vec3(.007,.046,.232);
      cloth=mix(cloth,${boy?'vec3(.68,.672,.658)':'vec3(.911,.877,.844)'},body*panel300(-strip));
      cloth=mix(cloth,piping,body*stitch300(strip,2.2));`:`
      cloth=mix(cloth,vec3(.801,.926,.935),body*stitch300(p.x,2.));`}
    }
    // The turned-down collar can intersect the shoulder. Continue
    // its dye a little way under the fold instead of exposing a white gap.
    float fold=skinPoint.y-${male?'610.':'606.'}-.00086*skinPoint.x*skinPoint.x;
    ${male?'fold=min(fold,max(abs(skinPoint.x)-57.+.28*(skinPoint.y-611.),12.-z));':''}
    cloth=mix(cloth,rib,panel300(fold));
    return cloth*patternCoord.w;
  }
 `;
}

function markCastMaterial(material){
 material.userData.sceneDaylight=true;
 material.userData.smoothCastShadow=true;
}

// The frame, lens and eye are separate meshes. A milky pane should block
// the pupil from the front and still leave the side of the eye visible.
const paneMaterials=new WeakMap();
function schoolGlasses(source){
 let pane=paneMaterials.get(source);
 if(pane)return pane;
 pane=source.clone();
 pane.defaultAttributeValues=source.defaultAttributeValues;
 pane.transparent=false;pane.opacity=1;pane.depthWrite=true;
 markCastMaterial(pane);
 pane.customProgramCacheKey=()=>source.customProgramCacheKey()+'-frosted-301';
 pane.onBeforeCompile=(shader,renderer)=>{
  source.onBeforeCompile(shader,renderer);
  const vary='varying vec2 paneUV;\n';
  shader.vertexShader=vary+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   paneUV=uv-.5;`);
  shader.fragmentShader=vary+shader.fragmentShader.replace('#include <opaque_fragment>',`
   #ifdef CAMPUS_DAY_LIGHT
    // Use the room's daylight, window bounce and any actual sun occlusion.
    // Keep the two panes individually lit without a glow on dark floors.
    vec3 paneNormal=normalize(classroomNormalV);
    float key=dot(paneNormal,mat3(viewMatrix)*campusActorSunDir);
    float beam=sunVisibility*smoothstep(-.42,.86,key)*(1.-skyShare);
    vec3 frost=diffuseColor.rgb;
    vec3 light=skyLight+beam*daySunTint*vec3(.83,.78,.65);
    vec3 tint=actorWindowsOn?vec3(1.165,1.19,1.145):vec3(.895,.85,.737);
    float offset=paneUV.y-.43*paneUV.x+.12+.075*paneNormal.x;
    float spread=clamp(.65*fwidth(offset),.009,.08);
    float sheen=1.-smoothstep(.064-spread,.064+spread,abs(offset));
    float glint=1.-smoothstep(.018-spread,.018+spread,abs(offset+.138));
    float angle=smoothstep(.14,.90,abs(paneNormal.z));
    vec3 paneLight=frost*light*tint;
    paneLight+=light*(sheen*.061+glint*.018)*angle*(actorWindowsOn?1.:.38);
    outgoingLight=mix(outgoingLight,paneLight,.86);
   #endif
   #include <opaque_fragment>`);
 };
 paneMaterials.set(source,pane);
 return pane;
}

// Material islands exported from the Blender meshes. The shell, teeth, eyes,
// lips and hair share a draw with the skin. Mark only skin vertices once on
// the shared geometry, never by matching the lit colour of a pixel.
const complexions={
 // Face and hair are half-open vertex ranges. Hair tones are linear daylight pigments.
 boy:     {face:[25,927], hair:[1735,2197], hairTone:[.015,.014,.012], windowTint:[.252,.247,.180], brow:908, eye:[64,805,45,44], tone:[.986,.943,.914], palm:[1,.99,1.01]},
 glasses: {face:[24,974], hair:[1554,1965], hairTone:[.034,.027,.021], windowTint:[.197,.176,.139], brow:869, eye:[66,805,55,54], tone:[.871,.854,.862], palm:[.99,1.01,1.04]},
 girl:    {face:[25,926], hair:[1734,2185], hairTone:[.245,.136,.239], windowTint:[.254,.161,.232], brow:879, eye:[62,804,47,44], tone:[1.023,1.061,1.018], palm:[1.035,1.10,.98]},
 ponytail:{face:[25,929], hair:[1706,2346], hairTone:[.184,.114,.068], windowTint:[.196,.147,.087], brow:880, eye:[63,807,44,44], tone:[.938,.875,.819], palm:[1.018,.977,.855]},
 male:    {face:[1773,2669], arms:[44,590], elbows:[4752,4796], hair:[1253,1609], hairTone:[.021,.014,.011], windowTint:[.025,.023,.022], brow:936, eye:[46,862,30,32], tone:[.98,.945,.949]}
};

function bindComplexion(geometry,profile,role){
 if(geometry.hasAttribute('castSkin'))return;
 const mask=new Uint8Array(geometry.attributes.position.count);
 mask.fill(1,...profile.face);
 if(profile.arms)mask.fill(1,...profile.arms);
 if(profile.elbows)mask.fill(1,...profile.elbows);
 geometry.setAttribute('castSkin',new BufferAttribute(mask,1));
 // One normalized byte per vertex. A rest-pose bake is shared by the entire
 // class. Never reuse an occlusion buffer on a replacement with a new topology.
 const data=castCavities[role];
 if(data?.length===mask.length){
  const ao=new Uint8Array(data.length);
  for(let i=0;i<data.length;i++)ao[i]=Math.round((data.charCodeAt(i)-48)*(mask[i]?3.12:3.84));
  geometry.setAttribute('campusOcclusion',new BufferAttribute(ao,1,true));
 }
}

// Use the map's shaded result, including real occlusion and the blackout.
// No emission, camera-facing highlights or second directional sun.
const softSkin=`
 #ifdef CAMPUS_DAY_LIGHT
  vec3 skinN=normalize(classroomNormalV);
  float skinUp=dot(skinN,viewMatrix[1].xyz);
  float skinKey=dot(skinN,mat3(viewMatrix)*campusActorSunDir);
  // Broad diffuse response on rounded cheeks and fingers. Keep the room's
  // actual sun shadow and window fill, including the colour of late daylight.
  float skinWrap=smoothstep(-.87,1.04,skinKey+.39*skinUp);
  // Upward planes catch sky, while the reflected colour is softer under
  // the cheeks. Both responses use the floor's actual window and sun mask.
  vec3 skinSky=skyLight*mix(vec3(.96,1.02,1.05),vec3(1.62,1.77,1.72),skinWrap);
  vec3 skinSun=daySunTint*(1.-skyShare)*sunVisibility*skinWrap;
  vec3 softDiffuse=diffuseColor.rgb*(skinSky+vec3(1.65,1.48,1.29)*skinSun);
  // Warm bounce from the floor is strongest on the unlit cheek.
  softDiffuse+=skyLight*vec3(.145,.088,.059)*(1.-.61*skinWrap)*smoothstep(.01,.2,diffuseColor.r);
  outgoingLight=mix(outgoingLight,softDiffuse,.55);
  outgoingLight*=castSkinTone*mix(vec3(1.04,.985,.957),vec3(1.026,1.047,1.04),skinWrap);
  outgoingLight*=mix(vec3(1.),vec3(.82,.695,.618),smoothstep(.10,.99,-skinUp));
  // Keep warm sunlight without tinting both lit and shaded skin solid orange.
  float lateSun=smoothstep(.25,.54,daySunTint.r-daySunTint.b);
  outgoingLight*=mix(vec3(1.),vec3(.90,1.112,1.29),lateSun);
  if(actorClassDay){
   // Warm indirect light reaches shaded ears, hands and the nape.
   // Keep the return diffuse so turning the camera cannot move a highlight.
   float backLight=(1.-skinWrap)*(.75+.25*sunVisibility);
   vec3 stone=dayGroundTint*localWindowFill*classroomReturn;
   outgoingLight+=stone*vec3(.25,.205,.145)*backLight;
   outgoingLight*=mix(vec3(1.),vec3(.89,.90,.926),classroomShade);
  }
 #endif
`;
// Soft grooves in the bangs, evaluated in the same deformed hair
// coordinates as the crown. Only compile the fringe for the current cut.
function hairLight(role,profile){
 const grooves={
  glasses:'abs(p.x-(skinPoint.x<0.?45.:41.)+4.*rise)',
  ponytail:'min(abs(p.x-(skinPoint.x<0.?35.:38.)+4.*rise),abs(p.x-(skinPoint.x<0.?87.:97.)+5.*rise))',
  girl:'skinPoint.x<0.?min(abs(p.x-37.),abs(p.x-72.)):abs(p.x-47.)'
 };
 const v=grooves[role];
 const start=role==='glasses'?869:879;
 return `if(skinPoint.w<-.5){
   vec3 p=vec3(abs(skinPoint.x),skinPoint.yz);
   float top=smoothstep(${role==='male'?'900.,989.':role==='boy'?'893.,982.':'862.,967.'},p.y);
   // The window return wraps around the cut, but does not reach
   // beneath the fringe. Keep the response fixed to the surface as
   // the camera moves, and leave the unlit and night shaders alone.
   float upHair=dot(normalize(classroomNormalV),viewMatrix[1].xyz);
   float exposed=smoothstep(-.95,.35,upHair);
   float crown=.58*exposed+.42*top;
   float room=actorWindowsOn?1.:(actorCoachDeck>0. ? .26 : 0.);
   float fringe=smoothstep(${role==='male'?'12.,74.':'16.,128.'},p.z);
   float edge=smoothstep(${role==='girl'?'668.,742.':role==='male'?'795.,910.':'714.,802.'},p.y);
   float diffuse=mix(.31,.83,crown);
   // A narrow overhang stays dark when the top catches window light.
   float spread=(.52+.48*exposed)*(.18+.82*edge);
   spread*=1.-fringe*${role==='boy'||role==='glasses'?'.88':'.28'};
   outgoingLight*=vec3(1.,.95,.97)*diffuse;
   vec3 windowColor=skyLight*vec3(${profile.windowTint.join(',')});
   outgoingLight+=windowColor*room*spread*(1.-castInk);
   ${role==='girl'||role==='ponytail'?`
   // Keep the sunlit side from turning pink or straw-coloured.
   float high=smoothstep(.16,.62,outgoingLight.r);
   outgoingLight*=1.-.31*high;
   `:''}
   ${role==='male'?'':`
   if(actorClassDay&&clubJacket<.5){
    // Separate the broad return across the crown from the undercut.
    // Both move with the hair shell, independently of the viewing ray.
    float skyward=smoothstep(-.14,.92,upHair);
    float occluded=smoothstep(.04,.62,cavity);
    float keyFacing=dot(normalize(classroomNormalV),mat3(viewMatrix)*campusActorSunDir);
    float sideLight=smoothstep(-.74,1.,keyFacing+.24*upHair);
    // Broad wall bounce keeps the back of the cut legible. Use the
    // diffuse field, with a gentler roll-off than the sun on fabric.
    float skyWeight=smoothstep(.855,1.19,localWindowFill.g);
    float matte=mix(1.23,.86,skyWeight);
    vec3 key=skyLight*(1.-.46*occluded)*(1.-castInk);
    key*=matte*mix(vec3(.85,.82,.79),vec3(1.13,1.10,1.06),sideLight*(.62+.38*sunVisibility));
    ${role==='boy'?`
     // Three uneven tips turn down across the forehead. Their roots
     // stay attached to the hair in head coordinates when looking down.
     // Project along the swept crest so the same cut cannot show up
     // again as a thin disconnected line on the upper surface.
     float tipHeight=clamp((p.y-921.-.69*(p.z-141.))/48.,0.,1.);
     float lockX=skinPoint.x+32.*tipHeight;
     float gap=min(min(abs(lockX-4.)*.68,abs(lockX+78.)),abs(lockX-81.));
     float rootEdge=138.+30.*clamp((p.y-923.)/60.,0.,1.);
     float lockEdge=gap-23.*(1.-tipHeight)+.8;
     float aa=clamp(.65*fwidth(lockEdge),2.6,8.);
     float rake=(1.-smoothstep(-aa,aa,lockEdge))*(1.-smoothstep(.85,1.,tipHeight));
     float underside=smoothstep(rootEdge-7.,rootEdge+2.,p.z);
     float brow=1.-smoothstep(930.,943.,p.y);
     float dark=max(underside*brow,rake*smoothstep(91.,127.,p.z));
     dark=max(dark,smoothstep(93.,119.,p.z)*brow);
     float crownKey=mix(.54,1.,smoothstep(836.,972.,p.y));
     float skyCut=(1.-dark)*mix(.12,.94,.64*top+.24*skyward+.12*tipHeight)*crownKey;
     // The swept front is dark against the glass. Keep the broader
     // reflection on the back of the head and the turn into the aisle.
     float canopy=smoothstep(-42.,86.,p.z);
     vec3 reflected=key*vec3(.26,.229,.178)*skyCut;
     outgoingLight=outgoingLight*mix(.43,.10,dark)+reflected;
     outgoingLight+=vec3(.193,.205,.174)*floorReturn*matte*exposed*(1.-dark)*(1.-occluded*.45)*(1.-castInk);
     outgoingLight*=mix(vec3(1.14,1.11,1.10),vec3(.60,.56,.497),canopy);
    `:role==='glasses'?`
     outgoingLight*=vec3(.96,1.016,1.025)*(.67+.062*skyward);
     outgoingLight+=vec3(.158,.157,.141)*floorReturn*matte*exposed*edge*(1.-fringe*.67)*(1.-castInk);
    `:`
     // Preserve dark ear panels and the shadow under the fringe.
     vec3 crownLight=key*${role==='girl'?'vec3(.127,.090,.122)':'vec3(.162,.116,.081)'};
     float litTop=skyward*smoothstep(823.,934.,p.y);
     outgoingLight*=${role==='girl'?'vec3(.371,.355,.348)':'vec3(.34,.275,.252)'}*(.81+.19*edge);
     outgoingLight+=crownLight*(.253+.486*litTop);
     vec3 floorTint=${role==='girl'?'vec3(.206,.110,.176)':'vec3(.147,.118,.080)'};
     // The floor faces the underside of the cut. Do not apply sky occlusion
     // a second time around the curved nape.
     vec3 softReturn=floorTint*((.309+.842*floorReturn)*matte)*(.74+.26*exposed)*(1.-occluded*.63)*(1.-castInk);
     ${role==='girl'?`
     // Ease the side shade around the curved back of the bob. Two
     // straight, independent fades made a rectangular patch at the corner.
     float bobSide=smoothstep(53.,170.,p.x-.35*max(0.,p.y-758.))*
       (1.-smoothstep(753.,897.,p.y+.17*(147.-p.x)));
     outgoingLight*=mix(vec3(1.),vec3(.405,.257,.325),bobSide);
     outgoingLight*=1.-.15*smoothstep(896.,965.,p.y);
     softReturn*=1.-.32*bobSide*(.61+.39*fringe);
     `:''}
     outgoingLight=outgoingLight*mix(1.19,.90,skyWeight)+softReturn;
     outgoingLight*=1.-.32*classroomShade;
     float roomFacing=smoothstep(-.58,.79,keyFacing+.18*upHair);
     outgoingLight*=mix(${role==='girl'?'vec3(1.061,1.069,1.06),vec3(.897,.896,.908)':'vec3(1.073,1.09,1.052),vec3(.787,.792,.765)'},roomFacing*skyWeight);
     outgoingLight+=key*vec3(.012,.012,.01)*floorReturn*litTop;
     ${role==='ponytail'?`
      outgoingLight*=vec3(.897,.906,.922);
      if(skinPoint.w<-1.5){
       float tie=1.-smoothstep(962.,973.,p.y-.13*(p.z+106.)+2.*max(-p.z-130.,0.));
       outgoingLight*=mix(vec3(1.),vec3(.077,.056,.08),tie);
      }
     `:''}
    `}
   }`}
   ${v?`
   float rise=smoothstep(${start}.,${start+70}.,p.y);
   float groove=${v};
   float aa=clamp(.5*fwidth(groove),.45,2.2);
   float width=mix(actorClassDay&&clubJacket<.5?6.1:5.1,1.15,rise);
   float seam=(1.-smoothstep(width-aa,width+aa+1.9,groove))*smoothstep(92.,119.,p.z)*(1.-rise*rise);
   outgoingLight*=1.-.91*seam;
   `:''}
  }`;
}

// The painted V and the bottom of the neck touch in bind space. Both
// sides of that junction need the same falloff, even on a head turn.
const throatShader=`void shadeThroat(float height,vec3 fillLight,float weight,
 inout vec3 light,inout vec3 pigment,inout vec3 n){
 vec3 tint=mix(vec3(.63,.293,.181),vec3(.385,.144,.092),smoothstep(580.,610.,height));
 light=mix(light,tint*fillLight,weight);
 // Ceiling lamps read the albedo and normal after this pass. The painted
 // opening and the real neck should both reflect skin, with the upright
 // normal of a throat. Project in world space so looking down cannot
 // turn the highlight. Keep the existing neck shadow above the join.
 pigment=mix(pigment,vec3(.827,.443,.293),weight);
 vec3 up=viewMatrix[1].xyz;
 vec3 around=n-up*dot(n,up);
 n=mix(n,around*inversesqrt(max(.01,dot(around,around))),weight);
}
`;
function complexionShader(shader,role,profile){
 const adult=role==='male',bangs=role==='girl'||role==='ponytail';
 const [x,y,w,h]=profile.eye;
 shader.uniforms.castSkinTone={value:new Color(...profile.tone)};
 const varying='varying vec4 skinPoint;\n';
 // Both skin and sclera follow the same orbit in the head's bind pose.
 const orbit=`vec2 eyeSocket300(vec2 p){
  return (vec2(abs(p.x),p.y)-vec2(${x}.,${y}.))/vec2(${w}.,${h}.);
 }\n`;
 shader.vertexShader=varying+'attribute float castSkin;\n'+shader.vertexShader.replace('#include <begin_vertex>',
  `#include <begin_vertex>
   skinPoint=vec4(position/castUnit,castSkin);
   ${profile.hair?`
    #ifdef CAMPUS_DAY_LIGHT
     // Hair is a disconnected island in the indexed head. Reuse the skin
     // varying so a full class needs no extra attribute or material draw.
     if(gl_VertexID>=${profile.hair[0]}&&gl_VertexID<${profile.hair[1]})skinPoint.w=-1.;
     ${role==='ponytail'?`if(gl_VertexID>=${PONYTAIL_START}&&gl_VertexID<${profile.hair[1]})skinPoint.w=-2.;`:''}
    #endif`:''}`);
 if(profile.hair){
  // The dark hair islands share a material with the face and uniform.
  if(role==='boy'||role==='glasses'||adult)shader.fragmentShader='#define CAMPUS_DARK_HAIR (skinPoint.w<-.5)\n'+shader.fragmentShader;
  shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   #ifdef CAMPUS_DAY_LIGHT
    if(skinPoint.w<-.5)diffuseColor.rgb=mix(diffuseColor.rgb,vec3(${profile.hairTone.join(',')}),.88*(1.-max(0.,faceMask300.x)*castInk));
   #endif`);
 }
 shader.fragmentShader=varying+orbit+((role==='boy'||role==='glasses')?throatShader:'')+'uniform vec3 castSkinTone;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
  #ifdef CAMPUS_DAY_LIGHT
   ${adult?'':`
   // The lit strip of stone between the banks reflects skylight back onto
   // the pupils. Let the same solar ray set the falloff under the sill.
   float floorReturn=0.;
   if(actorClassDay&&clubJacket<.5){
    floorReturn=classroomReturn*(.83+.17*sunVisibility);
   }`}
   ${hairLight(role,profile)}
   ${adult?`
    if(abs(skinPoint.w)<.5 && skinPoint.y>105. && skinPoint.y<700.){
     if(skinPoint.y>400.){
      float collar=smoothstep(607.,688.,skinPoint.y)*(1.-smoothstep(19.,94.,abs(skinPoint.x)));
      vec3 shirtN=normalize(classroomNormalV);
      float key=dot(shirtN,mat3(viewMatrix)*campusActorSunDir)+.26*dot(shirtN,viewMatrix[1].xyz);
      vec3 clothLight=mix(vec3(.48,.53,.60),vec3(.79,.81,.84),smoothstep(-.75,.95,key));
      outgoingLight*=mix(vec3(1.),clothLight*(1.-.33*collar),smoothstep(400.,440.,skinPoint.y));
     }
     // Neutral cotton and cooler charcoal trousers. Only the light
     // panels receive the cotton tint, leaving the tie and pen alone.
     float cotton=smoothstep(.20,.50,diffuseColor.g);
     vec3 tint=mix(vec3(.74,.87,1.01),vec3(.855,.895,.925),cotton);
     outgoingLight*=mix(vec3(1.),tint,max(cotton,1.-smoothstep(445.,480.,skinPoint.y)));
    }`:`
    if(pattern300.w>0.){
     float shoulder=smoothstep(510.,619.,skinPoint.y)*(1.-smoothstep(44.,115.,abs(skinPoint.x)));
     vec3 clothNormal=normalize(classroomNormalV);
     float facing=dot(clothNormal,mat3(viewMatrix)*campusActorSunDir);
     float clothUp=dot(clothNormal,viewMatrix[1].xyz);
     float sky=smoothstep(-.84,1.,facing+.32*clothUp);
     outgoingLight*=mix(vec3(.63,.68,.79),vec3(1.05,1.06,1.045),sky)*(1.-.3*shoulder);
     // The pattern moves with the garment. Keep the ankle trim, shoes
     // and workshop costumes out of the daylight fabric adjustment.
     float school=(1.-clubJacket)*(1.-max(0.,faceMask300.x)*castInk)*smoothstep(118.,123.,pattern300.y*640.);
     float windowShare=actorWindowsOn?1.:(actorCoachDeck>0. ? .42 : 0.);
     vec3 dye=diffuseColor.rgb/max(pattern300.w,.001);
     float blue=smoothstep(.49,.78,dye.b-dye.r);
     float ivory=smoothstep(.23,.53,dye.r);
     // Sky reflected off the terrazzo softens dark patches at the desk.
     // Leave the cuffs darker and keep directional contrast outdoors.
     float seam=smoothstep(539.,617.,skinPoint.y)*(1.-smoothstep(60.,117.,abs(skinPoint.x)));
     float fold=max(smoothstep(.025,.53,cavity),.84*seam);
     float under=smoothstep(.22,.90,-clothUp);
     vec3 bounce=daySkyTint*mix(vec3(1.),localWindowFill,actorClassDay?.69:.15)*(.86+.22*sky);
     bounce*=1.-.41*fold-.34*under;
     vec3 blueLight=mix(outgoingLight*vec3(.56,.77,.93),
       mix(outgoingLight,bounce*vec3(.077,.469,.984),vec3(.88,.59,.61)),windowShare);
     vec3 whiteLight=mix(outgoingLight*vec3(.91,.88,.84),
       mix(outgoingLight*vec3(1.016,.970,.920),bounce*vec3(.78,.738,.722),.28),windowShare);
     if(actorClassDay){
      // A cobalt base in shade, cyan on the parts of the sleeve that
      // face the windows. The fabric keeps the baked shoulder contacts.
      float skyFacing=smoothstep(-.36,1.,facing+.42*clothUp);
      float sleeve=smoothstep(114.,174.,abs(pattern300.x*640.-320.));
      float gloss=skyFacing*skyFacing*(.28+.72*sleeve);
      vec3 fillLight=bounce*vec3(.006,.18,.469)*mix(.935,1.08,skyFacing);
      vec3 bodyLight=outgoingLight*vec3(.056,.565,.68);
      blueLight=mix(bodyLight,fillLight,.54);
      blueLight+=bounce*vec3(.0,.111,.139)*gloss;
      blueLight*=1.-.26*fold-.16*under;
      // The shoulders face the ceiling. Keep the deep navy visible
      // under the collar, with skylight across the outer sleeve.
      blueLight*=mix(vec3(.99,.95,.935),vec3(1.,.86,.88),sleeve*(1.-gloss));
      // Skylight on the blue weave. Keep the darker seams and cuffs.
      blueLight+=bounce*(vec3(.066,.171,.25)+vec3(.047,.119,.172)*floorReturn)*(1.-.55*under);
      // Curved sleeves turn away from the glass sooner than the
      // broad back panel. Retain the blue dye on the shaded forearm.
      float elbow=sleeve*(1.-.76*gloss)*(.81+.19*fold);
      blueLight*=mix(vec3(1.22,1.13,1.06),vec3(.49,.662,.731),elbow);
      // The shaded dye stays cobalt below the white shoulder panel.
      // Keep skylight on the sleeve ridge, even beside a dark wall.
      float sideShade=classroomShade*(1.-.49*gloss);
      blueLight*=mix(vec3(.898,1.082,1.145),vec3(.498,.341,.498),sideShade);
      // Indirect sky reaches into a folded sleeve. The seams still turn
      // away from the glass, so keep the knitted cuff distinct.
      float elbowLight=sleeve*(1.-gloss)*(1.-under);
      blueLight+=vec3(.009,.064,.092)*elbowLight*(1.-.76*sideShade)*localWindowFill;
      whiteLight=mix(whiteLight,daySkyTint*localWindowFill*vec3(.57,.54,.508),.48);
      whiteLight*=1.-.192*fold-.112*under;
      float neckRib=smoothstep(592.,613.,skinPoint.y)*(1.-smoothstep(58.,128.,abs(skinPoint.x)));
      blueLight+=bounce*vec3(.028,.156,.215)*neckRib;
      whiteLight*=vec3(1.066,1.043,1.)+.14*sideShade;
      if(pattern300.y*640.<100.&&clubJacket<.5){
       float greenShoe=smoothstep(-.045,.045,diffuseColor.g*.48-diffuseColor.r);
       vec3 canvas=outgoingLight*vec3(.29,.453,.427)+bounce*vec3(.079,.311,.258)*floorReturn;
       outgoingLight=mix(outgoingLight,canvas,greenShoe);
      }
     }
     outgoingLight=mix(outgoingLight,blueLight,blue*school);
     outgoingLight=mix(outgoingLight,whiteLight,ivory*school);
     outgoingLight*=1.-(actorClassDay?.11:.19)*seam*school;
     // The jacket shades the top of the trousers. Stay in the garment
     // chart so the shade follows the hem when bending at the hips.
     float edge=jacketLevel300(pattern300.xyz*640.-vec3(320.,0.,128.));
     float lip=smoothstep(-19.,-3.,edge)*(1.-smoothstep(-3.,2.,edge));
     float band=smoothstep(-1.,3.,edge)*(1.-smoothstep(9.,14.,edge));
     float crease=smoothstep(9.,13.,edge)*(1.-smoothstep(13.,24.,edge));
     outgoingLight*=1.-(.39*lip+blue*(.09*band+.19*crease))*school;
     ${role==='boy'||role==='glasses'?`
     if(actorClassDay){
      vec3 cut=pattern300.xyz*640.-vec3(320.,0.,128.);
      float opening=cut.y-578.-abs(cut.x)*.63;
      float cutout=min(min(opening,58.-abs(cut.x)),cut.z-25.);
      float vNeck=panel300(cutout);
      // Fade the neckline into the base of the neck where the two meet.
      float neckBase=smoothstep(593.,626.,cut.y);
      outgoingLight*=1.-.59*panel300(cutout+2.8)*school*(1.-neckBase);
      shadeThroat(skinPoint.y,localWindowFill,vNeck*school,outgoingLight,diffuseColor.rgb,normal);
     }`:''}
    }`}
  #endif
  if(skinPoint.w>.5){
   ${softSkin}
   // Local coordinates follow the head, even as it turns or nods. The
   // temples and ears lose light where the hair actually overlaps them.
   vec3 p=vec3(abs(skinPoint.x),skinPoint.yz);
   ${adult?`
   #ifdef CAMPUS_DAY_LIGHT
    // The edge of the short sleeve stays at x=178 in T-pose space.
    // Carry its narrow contact shadow with the upper arm as it swings.
    float cuff=(1.-smoothstep(175.,203.,p.x))*smoothstep(125.,154.,p.x);
    outgoingLight*=1.-cuff*vec3(.25,.31,.34);
   #endif`:''}
   if(p.y>${adult?'680.':'590.'}){
    float front=smoothstep(${adult?'25.,66.':'48.,110.'},p.z);
    float fringe=smoothstep(${profile.brow-(adult?20:37)}.,${profile.brow+4}.,p.y)*front;
    float temple=smoothstep(${adult?'54.,83.':bangs?'83.,118.':'98.,136.'},p.x)*
     smoothstep(${adult?'850.,913.':bangs?'686.,751.':'775.,851.'},p.y);
    float ear=(1.-smoothstep(${adult?'4.,16.,abs(p.x-84.)':'7.,29.,abs(p.x-137.)'}))*
     (1.-front)*smoothstep(${adult?'772.,817.':'716.,764.'},p.y);
    vec2 delta=eyeSocket300(p.xy);
    float socket=(1.-smoothstep(.91,1.21,length(delta)))*front;
    float shade=max(max(fringe,.75*temple),.62*ear);
    float side=smoothstep(${adult?'32.,86.':'55.,137.'},p.x)*front;
    float cheek=side*(1.-smoothstep(.12,1.58,abs(delta.y+1.10)));
    float jaw=(1.-smoothstep(${adult?'706.,761.':'642.,707.'},p.y))*front;
    vec3 pigments=vec3(1.)-shade*vec3(.405,.55,.59);
    pigments*=1.-socket*vec3(.216,.317,.368);
    #ifdef CAMPUS_DAY_LIGHT
     // Cast a little more shade below the shell, fading out on the cheek.
     // Local shadow falls across the throat under the projecting chin,
     // with a warm return toward the collar. The neck is behind the jaw.
     float throat=(1.-smoothstep(${adult?'27.,64.':'57.,105.'},p.z))
      *smoothstep(${adult?'673.,727.':'601.,646.'},p.y)
      *(1.-smoothstep(${adult?'733.,754.':'659.,695.'},p.y));
     pigments*=1.-throat*vec3(.31,.445,.48);
     float underEye=1.-smoothstep(-.85,.47,delta.y);
     pigments*=1.-socket*underEye*vec3(.12,.22,.24)*(1.-castLids);
    #endif
    pigments*=1.-jaw*${adult?'vec3(.089,.152,.194)':'vec3(.098,.17,.198)'};
    pigments*=1.-side*vec3(.182,.216,.245)+cheek*vec3(.063,.041,.043);
    ${adult?'':`
    #ifdef CAMPUS_DAY_LIGHT
     if(actorClassDay&&clubJacket<.5){
      // The small upper eyelid sits in warm shade. A broad bounce under
      // the eye keeps the cheek continuous, even at a steep desk angle.
      ${role==='boy'?`
      float border=length(vec2(p.x*.89,max(0.,abs(p.y-719.)-3.)*1.89));
      pigments*=1.-vec3(.095,.27,.32)*front*(1.-smoothstep(23.,35.,border));
      // A fine warm fold above the upper half of the eye. Limit contrast
      // at distance once the crease is narrower than a screen pixel.
      float arc=length(vec2(delta.x,delta.y+.055));
      float aa=clamp(fwidth(arc),.013,.22);
      float fold=(1.-smoothstep(.01,.048+aa,abs(arc-1.14)))*(.047/(.047+aa));
      pigments*=1.-vec3(.33,.58,.68)*fold*smoothstep(.15,.65,delta.y)*front;
      `:''}
      float upperLid=smoothstep(.06,.81,delta.y)*(1.-smoothstep(.87,1.23,length(delta)))*front;
      pigments*=1.-vec3(.19,.36,.40)*upperLid;
      pigments*=1.-vec3(.14,.195,.20)*max(shade,.6*jaw);
      ${role==='girl'?`
      // Soften the broad occlusion where the skin turns under the bob.
      float bobEdge=max(smoothstep(81.,133.,p.x),smoothstep(848.,891.,p.y));
      pigments=mix(pigments,vec3(1.),.36*front);
      pigments*=1.-vec3(.01,.145,.21)*front*(1.-smoothstep(.28,1.,length(vec2(p.x/25.,(p.y-721.)/7.))));
      pigments*=1.-vec3(.125,.216,.28)*bobEdge*front;`:''}
      outgoingLight*=${role==='girl'?'vec3(1.06,1.01,.92)':'vec3(.985,.898,.824)'};
      // A shallow red return from the cheeks lights the neck below.
      outgoingLight+=vec3(.118,.071,.051)*skyLight*throat;
      // The shaded nape and ears also receive the warm return from
      // the floor. Fade this out before the front of the face.
      float nape=(1.-front)*smoothstep(626.,702.,p.y);
      float skylight=smoothstep(.09,.58,classroomReturn);
      outgoingLight*=mix(vec3(1.),vec3(.878,.954,.973),front*floorReturn);
      outgoingLight*=mix(vec3(.955,.935,.889),vec3(.984,1.064,1.077),skylight);
      outgoingLight*=mix(vec3(1.),vec3(1.056,1.115,1.029),nape);
      pigments=mix(pigments,vec3(1.),.42*nape);
      outgoingLight+=dayGroundTint*localWindowFill*vec3(.315,.299,.216)*nape
       *(.62+classroomReturn)*(1.-castInk);
     }
    #endif`}
    outgoingLight*=mix(vec3(1.),pigments,1.-castInk);
    ${role==='girl'?`
    #ifdef CAMPUS_DAY_LIGHT
     if(actorClassDay&&clubJacket<.5&&p.z<-30.){
      // The bob overhangs the nape. When the chin lifts the underside
      // shades the back of the neck, even where there is no sunbeam.
      float fringeShadow=(1.-smoothstep(-60.,-30.,p.z))*smoothstep(624.,674.,p.y+.09*p.x);
      vec3 lining=(daySkyTint*localWindowFill+dayGroundTint*classroomReturn)*vec3(.071,.027,.060);
      outgoingLight=mix(outgoingLight,lining,.93*fringeShadow*(1.-castInk));
     }
    #endif`:''}
    ${role==='boy'||role==='glasses'?`
    #ifdef CAMPUS_DAY_LIGHT
     if(actorClassDay&&clubJacket<.5&&p.y<656.){
      float blend=(1.-smoothstep(631.,656.,p.y))*smoothstep(-8.,15.,p.z);
      shadeThroat(p.y,localWindowFill,blend*(1.-castInk),outgoingLight,diffuseColor.rgb,normal);
     }
    #endif`:''}
   }
  }
  #ifdef CAMPUS_DAY_LIGHT
   // The exposed white follows the same light without picking up a sharp
   // band of ground colour. Blink and ink still use the base material.
   if(faceMask300.y>.5){
    vec3 eyeN=normalize(classroomNormalV);
    float eyeSide=dot(eyeN,mat3(viewMatrix)*campusActorSunDir);
    float eyeUp=dot(eyeN,viewMatrix[1].xyz);
    float eyeWrap=smoothstep(-1.,1.,eyeSide+.39*eyeUp);
    vec3 eyeSky=mix(vec3(.95,.92,.89),vec3(1.60,1.58,1.50),
     smoothstep(-.95,.66,eyeUp+.16*eyeSide));
    vec3 eyeLight=skyLight*eyeSky+
     daySunTint*(1.-skyShare)*sunVisibility*(.09+.91*eyeWrap);
    vec2 rim=eyeSocket300(skinPoint.xy);
    eyeLight*=1.-vec3(.136,.19,.227)*smoothstep(.57,1.,dot(rim,rim));
    ${adult?'':`
    if(actorClassDay&&clubJacket<.5){
     // Ivory sclera with a soft rim. Keep the pupil black as the eye turns.
     vec3 shell=${role==='girl'?'vec3(.712,.562,.437)':'vec3(.641,.561,.486)'}*(.94+.06*eyeWrap)*localWindowFill;
     shell*=1.-.064*smoothstep(.66,1.03,dot(rim,rim));
     eyeLight=mix(eyeLight,shell,.90);
    }`}
    outgoingLight=mix(outgoingLight,diffuseColor.rgb*eyeLight,
     ${adult?'.81':'(actorClassDay&&clubJacket<.5?.97:.81)'}*(1.-castLids)*(1.-castInk));
   }
  #endif
  #include <opaque_fragment>`);
}
// The hand program is shared by the class. Keep the tint in a uniform
// so each skin does not compile another program just for the palms.
const palmMaterials=new WeakMap();
function castPalms(source,profile){
 let material=palmMaterials.get(source);
 if(material)return material;
 material=source.clone();
 material.defaultAttributeValues=source.defaultAttributeValues;
 markCastMaterial(material);
 material.color.multiply(new Color(...profile.palm));
 material.customProgramCacheKey=()=>source.customProgramCacheKey()+'-cast-palms304';
 material.onBeforeCompile=(shader,renderer)=>{
  source.onBeforeCompile(shader,renderer);
  shader.uniforms.castSkinTone={value:new Color(...profile.tone)};
  shader.fragmentShader='uniform vec3 castSkinTone;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',softSkin+`
   #ifdef CAMPUS_DAY_LIGHT
    if(actorClassDay){
     float crease=smoothstep(.065,.53,cavity);
     outgoingLight*=mix(vec3(.80,.65,.57),vec3(1.12,1.10,1.01),smoothstep(-.28,.65,skinUp));
     outgoingLight*=mix(vec3(1.),vec3(.41,.22,.17),crease);
    }
   #endif
   #include <opaque_fragment>`);
 };
 palmMaterials.set(source,material);
 return material;
}

// Share axial rotation along the arm. Rotating a parent about the line
// to its child, then undoing the same turn on that child, preserves both
// the joint centres and the entire hand frame (including held props).
export function createCastDeformation(model,bones,variant){
 // Cuff gathers are local to the twist helper, away from the palm. Each
 // pair specifies cloth contraction and axial retreat in forearm lengths.
 // Only part of each sleeve vertex follows this helper (at most 48%).
 // A negative gather opens the fabric around the bent supporting wrist.
 const cuffFit={
  girl:{drink:[.42,0],burger:[.28,0],paper:[-.17,.24]},
  glasses:{drink:[.51,0],burger:[.92,-.07]},
  ponytail:{drink:[.86,.12],burger:[.4,0],paper:[-.12,.15]}
 }[variant];
 const rig=model.getObjectByProperty('isSkinnedMesh',true).skeleton;
 const bind=bone=>{
  const world=rig.boneInverses[rig.bones.indexOf(bone)].clone().invert();
  return new Quaternion().setFromRotationMatrix(new Matrix4().extractRotation(world));
 };
 const q=new Quaternion(),turn=new Quaternion();
 function joint(bone){
  const axis=bone.position.clone().normalize(),parent=bone.parent;
  const inverse=bind(bone).invert().multiply(bind(parent));
  return {
   twist(){
    q.copy(bone.quaternion).multiply(inverse);
    const dot=axis.x*q.x+axis.y*q.y+axis.z*q.z;
    return 2*Math.atan2(q.w<0?-dot:dot,Math.abs(q.w));
   },
   pass(angle){
    turn.setFromAxisAngle(axis,angle);
    parent.quaternion.multiply(turn);
    bone.quaternion.premultiply(turn.invert());
   }
  };
 }
 // Keep the knee ring halfway between the thigh and shin, around the
 // shin pivot. The helper is a sibling of the foot and cannot move it.
 const knees=[];
 for(const side of ['Left','Right']){
  const support=bones[side+'KneeSupport'];
  if(!support)continue;
  const leg=support.parent;
  const rest=bind(leg.parent).invert().multiply(bind(leg));
  knees.push({support,leg,rest});
 }
 const arms=['Left','Right'].map(side=>{
  const arm=bones[side+'Arm'],fore=bones[side+'ForeArm'],hand=bones[side+'Hand'];
  const wrist=joint(hand),elbow=joint(fore);
  const helper=bones[side+'ForeArmTwist'];
  // A separate skin branch leaves the hand frame unchanged.
  // Read final wrist roll relative to the inverse bind pose. The teacher's
  // elbow-to-wrist vector is oblique in forearm space, so use the true axis.
  const origin=helper?.position.clone();
  function driveSleeve(item){
   if(!helper)return;
   const angle=wrist.twist()*helper.userData.twistRatio;
   helper.quaternion.setFromAxisAngle(foreAxis,angle);
   const fit=side==='Left'&&cuffFit?.[item];
   if(fit){
    const [gather,retreat]=fit;
    helper.scale.setScalar(1-gather);
    helper.position.copy(origin).lerp(hand.position,gather).addScaledVector(hand.position,-retreat);
   }else{
    helper.position.copy(origin);
    helper.scale.setScalar(1);
   }
   helper.updateWorldMatrix(true,false);
  }
  const a=new Quaternion(),b=new Quaternion(),c=new Quaternion();
  const foreAxis=hand.position.clone().normalize(),palmAxis=bones[side+'HandMiddle1'].position.clone().normalize();
  const along=new Vector3(),lastHand=new Quaternion();
  let applied=false,last=0,upperRoll=0,lowerRoll=0,following=false;
  function follow(previous,target,limit){
   const delta=target-previous,arc=Math.atan2(Math.sin(delta),Math.cos(delta));
   return Math.abs(arc)<=limit?target:previous+Math.sign(arc)*limit;
  }
  return {
   driveSleeve,
   restore(){
    if(helper){helper.quaternion.identity();helper.scale.setScalar(1);helper.position.copy(origin);}
    if(!applied)return;
    arm.quaternion.copy(a);fore.quaternion.copy(b);hand.quaternion.copy(c);
    applied=false;
   },
   apply(reset,dt,restrained,lock){
    if(lock){following=false;last=upperRoll=lowerRoll=0;return;}
    a.copy(arm.quaternion);b.copy(fore.quaternion);c.copy(hand.quaternion);
    if(restrained){
     // During capture the post target can move behind the elbow before
     // the palm turns. Limit flexion in forearm space, independent of yaw.
     if(following&&!reset)hand.quaternion.copy(lastHand.rotateTowards(hand.quaternion,dt*10));
     along.copy(palmAxis).applyQuaternion(hand.quaternion);
     const bend=along.angleTo(foreAxis);
     if(bend>.86){
      turn.setFromUnitVectors(along,foreAxis);
      hand.quaternion.premultiply(q.identity().slerp(turn,1-.86/bend));
     }
     // A free palm can turn with a struggle, but it cannot keep turning
     // through the back of the forearm. Constrain the input to the roll
     // split, so a half-turn cannot be hidden by opposite joint twists.
     const pronation=wrist.twist();
     if(Math.abs(pronation)>1.42){
      turn.setFromAxisAngle(foreAxis,MathUtils.clamp(pronation,-1.42,1.42)-pronation);
      hand.quaternion.premultiply(turn);
     }
     lastHand.copy(hand.quaternion);
    }
    following=restrained;
    const w=wrist.twist(),e=elbow.twist();
    const weight=MathUtils.smoothstep(Math.max(Math.abs(w),Math.abs(e)),.52,1.15);
    let total=Math.atan2(Math.sin(e+w),Math.cos(e+w));
    if(!reset&&Math.abs(total-last)>Math.PI&&Math.abs(total)>2.45)total-=Math.sign(total)*Math.PI*2;
    last=weight?total:0;
    // The two compensating rotations have distinct wrap points. Follow
    // each on its shortest arc, including when a correction fades to zero.
    const limit=reset?Infinity:13*dt;
    lowerRoll=follow(lowerRoll,(w-.41*total)*weight,limit);
    upperRoll=follow(upperRoll,.41*total*weight,limit);
    if(!restrained&&!lowerRoll&&!upperRoll)return;
    wrist.pass(lowerRoll);
    elbow.pass(upperRoll);
    arm.updateWorldMatrix(true,true);
    applied=true;
   }
  };
 });
 return {
  restore(){
   for(const arm of arms)arm.restore();
   for(const knee of knees)knee.support.quaternion.identity();
  },
  syncGripTwist(){arms[0].driveSleeve();},
  apply(reset,dt,restrained=false,fittedItem=null,onPaper=false){
   arms[0].apply(reset,dt,restrained,Boolean(fittedItem));
   arms[1].apply(reset,dt,restrained,false);
   for(const arm of arms)arm.driveSleeve(fittedItem??(onPaper?'paper':null));
   for(const {support,leg,rest} of knees){
    q.copy(leg.quaternion).invert().multiply(rest).normalize();
    // At deep flexion the fitted trouser fold needs to rotate
    // closer to the thigh. Ease in over 120–136 degrees of bend.
    const flex=variant==='ponytail'?1-MathUtils.smoothstep(Math.abs(q.w),Math.cos(68*Math.PI/180),.5):0;
    support.quaternion.identity().slerp(q,.5+.27*flex);
    support.updateWorldMatrix(true,false);
   }
  }
 };
}


export function prepareCast300(model){
 useCharacterBaseColor(model);
 let head,castUnit,variant;
 const hands=model.getObjectByName('Hands');
 const lids={value:0},ink={value:0},foodMark={value:0},owned=[];
 const look={value:new Vector4(0,0,0,0)},lidTilt={value:0};
 model.traverse(mesh=>{
  if(!mesh.isSkinnedMesh)return;
  if(!mesh.userData.cast300){
   if(mesh.name==='Lenses'){
    mesh.material=schoolGlasses(mesh.material);
    mesh.castShadow=false;
   }else if(mesh!==hands)markCastMaterial(mesh.material);
   return;
  }
  const role=mesh.userData.cast300,eye=eyes[role];
  const center=eye??(role==='male'?teacherEye:null);
  variant=role;
  const profile=complexions[role];
  const jacketSlot=eye ? mesh.morphTargetDictionary?.SeatedJacket : undefined;

  castUnit=mesh.userData.unitScale*(eye ? .00145 : role==='male' ? .00182 : .0018);
  if(profile){
   shapeBody366(mesh.geometry,role,castUnit,jacketSlot);
   shapeHair366(mesh.geometry,role,castUnit,jacketSlot);
   bindComplexion(mesh.geometry,profile,role);
   finishCastSurface(mesh.geometry,role,castUnit,profile);
   if(role==='ponytail')fitPostTail(mesh,castUnit);
  }
  const joint=mesh.skeleton.bones.findIndex(b=>b.name.endsWith('Head'));
  head={bone:mesh.skeleton.bones[joint],inverse:mesh.skeleton.boneInverses[joint]};
  // An actor owns its status uniforms but reuses geometry and the compiled program.
  const source=mesh.material,material=mesh.material=source.clone();
  const wardrobe=bindWorkshopUniform(mesh,role);
  owned.push(material);
  if(eye)owned.push(bindWorkshopHead({mesh,model,role,castUnit,head,lids,ink}));
  material.defaultAttributeValues={campusOcclusion:[0]};
  markCastMaterial(material);
  // Only the jacket uses moving seam anchors. Include joint indices
  // in the key so the shader can be shared safely between skeletons.
  const anchorIndex=name=>eye?mesh.skeleton.bones.findIndex(b=>b.name.endsWith(name)):-1;
  const chest=anchorIndex('Spine2'),hips=anchorIndex('Hips');
  material.customProgramCacheKey=()=>source.customProgramCacheKey()+'-cast369-'+role+'-cloth413-'+chest+'-'+hips+'-'+jacketSlot;
  material.onBeforeCompile=(shader,renderer)=>{
   source.onBeforeCompile(shader,renderer);
   shader.uniforms.castLids=lids;shader.uniforms.castInk=ink;
   shader.uniforms.castUnit={value:castUnit};
   if(eye){
    shader.uniforms.castGestureLook=look;
    shader.uniforms.foodMark=foodMark;shader.uniforms.foodPrint=facePrint439;
    shader.uniforms.castLidTilt=lidTilt;
    // Flatten only the exposed cap during a full blink, following the
    // cheek's curvature. Preserve the white/skin seam and the rest mesh.
    shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
     if(uv.y>.5&&castGestureLook.z>.55){
      float x=position.x/castUnit;
      float cap=(131.-.00275*x*x)*castUnit;
      transformed.z-=max(0.,transformed.z-cap)*.92*smoothstep(.55,1.,castGestureLook.z);
     }`);
   }
   const vary=(eye?'uniform vec4 castGestureLook;\nvarying vec4 chartPoint; varying vec4 pattern300;\n':'')+'varying vec2 faceMask300; varying vec2 pupilRay300; varying float eyelidY300;\n';
   shader.vertexShader=pupilProjection+vary+(eye?'attribute vec4 _garment;\n':'')+'uniform float castUnit;\n'+shader.vertexShader.replace('#include <skinning_vertex>',`#include <skinning_vertex>
    faceMask300=uv;
    eyelidY300=position.y;
    pupilRay300=vec2(0.);
    ${eye?`pattern300=_garment;

    chartPoint=vec4(skinPoint.xyz,0.);
    ${Number.isInteger(jacketSlot)?`
    #ifdef USE_MORPHTARGETS
     chartPoint.w=morphTargetInfluences[${jacketSlot}];
    #endif`:''}
    // Express the posed seam in chest or hip coordinates. Removing
    // the anchor translation and rotation keeps a turn from moving the
    // print. UV islands, joint weights and the silhouette stay intact.
    #if defined(USE_SKINNING) && ${chest>=0&&hips>=0?1:0}
     if(_garment.w>0.&&skinPoint.y>212.){
      mat4 anchor=bindMatrixInverse*getBoneMatrix(_garment.y*640.>449.?${chest}.:${hips}.)*bindMatrix;
      vec3 local=(transformed-anchor[3].xyz)*mat3(anchor);
      chartPoint.xyz=local/(castUnit*max(dot(anchor[1].xyz,anchor[1].xyz),1.e-6));
     }
    #endif`:''}
    ${center?`
     if(uv.y>.5){
      vec3 center=vec3(${center[0].toFixed(3)}*sign(position.x),${center[1].toFixed(3)},${center[2].toFixed(3)});
      vec3 point=position/castUnit;
      ${eye?`center.xy+=castGestureLook.xy-vec2(sign(position.x)*castGestureLook.w,0.);`:''}
      // Eye vertices have a single full-weight head joint.
      pupilRay300=insetPupil350(modelViewMatrix*bindMatrixInverse*boneMatX*bindMatrix,point,center,castUnit);
      eyelidY300=point.y-center.y;
     }`:'eyelidY300=position.y/castUnit-837.;'}`);
   shader.fragmentShader=vary+(eye?'uniform sampler2D foodPrint; uniform float foodMark,castLidTilt;\n'+garmentShader(role):'')+'uniform float castLids,castInk;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    if(faceMask300.y>.5){
     ${eye?`
     float d=length(pupilRay300);
     ${role==='girl'?`
     #ifdef CAMPUS_DAY_LIGHT
      if(actorClassDay&&clubJacket<.5){
       vec2 axes=mix(vec2(.846,1.15),vec2(1.),smoothstep(0.,.046,castGestureLook.z));
       d=length(pupilRay300*axes);
      }
     #endif`:''}
     d*=1.+.19*smoothstep(0.,.046,castGestureLook.z);
     float aa=max(.36,.55*fwidth(d));
     float pupil=1.-smoothstep(${eye[3].toFixed(4)}-aa,${eye[3].toFixed(4)}+aa,d);
     diffuseColor.rgb=mix(vec3(.93,.889,.875),vec3(.005,.003,.004),pupil);
     // Anchor the lid to the convex white, independently of the pupil.
     // Both margins meet on a single curved crease at full closure.
     if(castGestureLook.z>0.){
      vec2 uvEye=eyeSocket300(skinPoint.xy);
      float k=castGestureLook.z;
      float edge=uvEye.y-(.13*uvEye.x*uvEye.x-.086)*k;
      float upper=1.26*pow(max(0.,1.-k),2.75)+castLidTilt*uvEye.x;
      float lower=-1.23*(1.-k*k*k);
      float width=max(.019,.62*fwidth(edge));
      float cover=1.-smoothstep(-width,width,min(upper-edge,edge-lower));
      float lash=(1.-smoothstep(.008,.046+width,abs(edge-upper)))
       *(1.-smoothstep(.55,.88,abs(uvEye.x)))*min(1.,.11/width);
      vec3 fold=vec3(.985,.555,.358)*castSkinTone;
      fold=mix(fold,vec3(.18,.072,.04),lash*mix(.45,.76,smoothstep(.65,.96,k)));
      diffuseColor.rgb=mix(diffuseColor.rgb,fold,max(max(cover,lash),smoothstep(.94,1.,k)));
     }`:role==='male'?`
     // One rounded outline across both the pupil and white.
     vec2 q=abs(pupilRay300)/vec2(13.8,28.45);
     float d=sqrt(.39*dot(q,q)+.61*length(q*q));
     float aa=clamp(.55*fwidth(d),.01,.38);
     diffuseColor.rgb=mix(vec3(.936,.899,.876),vec3(.003,.001,.003),1.-smoothstep(1.-aa,1.+aa,d));`:''}
     float crease=1.-smoothstep(1.,3.,abs(eyelidY300));
     diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(1.,.68,.47),vec3(.05,.02,.01),crease),castLids);
    }
    ${eye?`
    if(pattern300.w>0.)diffuseColor.rgb=uniform300(pattern300);`:''}
    // Project the two masked prints in the unposed face coordinates.
    // No card in front of the lips, and no extra body pass per occupant.
    ${eye?`
    if(foodMark>0.&&skinPoint.z>66.&&faceMask300.y<.5){
     vec2 local=(skinPoint.xy-vec2(0.,${({boy:721,glasses:722,girl:724,ponytail:719})[role]}.))/vec2(162.,133.)+.5;
     if(all(greaterThan(local,vec2(.02)))&&all(lessThan(local,vec2(.98)))){
      vec2 edge=min(local,1.-local);
      float rim=smoothstep(.025,.073,min(edge.x,edge.y));
      vec2 markUV=local/vec2(3.,6.);
      float berry=foodMark!=2.?texture2D(foodPrint,markUV).r:0.;
      float powder=foodMark>=2.?texture2D(foodPrint,markUV+vec2(1./3.,0.)).r:0.;
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.091,.040,.018),.93*rim*powder);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.346,.002,.010),.99*rim*berry);
     }
    }`:''}
    // workshop-fabric-slot
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.002,.002,.003),max(0.,faceMask300.x)*castInk);`);
   if(profile)complexionShader(shader,role,profile);
   wardrobe(shader);
  };
  if(role==='male')bindTeacherFace(mesh);
 });
 if(hands&&complexions[variant]?.palm){
  // The hands are separate skinned meshes and each student has their
  // own topology. Share the bake across every instance of this mesh.
  const g=hands.geometry,encoded=castCavities[variant+'Palm'];
  if(!g.hasAttribute('campusOcclusion')&&encoded?.length===g.attributes.position.count){
   const ao=Uint8Array.from(encoded,c=>Math.round((c.charCodeAt(0)-48)*255/63));
   g.setAttribute('campusOcclusion',new BufferAttribute(ao,1,true));
  }
  finishCastSurface(g,variant,castUnit);
  hands.material=castPalms(hands.material,complexions[variant]);
 }
 return {
  eyes:{
   diagnostics:()=>({enabled:!!head,fixed:look.value.lengthSq()===0,gaze:[look.value.x,look.value.y]}),
   dispose(){}
  },
  update({stunned=false,inkLeft=0,gestureLook,faceMark}={},dt=0,reset=false){
   lidTilt.value=gestureLook&&!stunned?(gestureLook[4]??0):0;
   if(gestureLook&&!stunned)look.value.fromArray(gestureLook);
   else look.value.set(0,0,0,0);
   const target=stunned?1:0;
   lids.value=reset?target:MathUtils.damp(lids.value,target,stunned?28:12,Math.max(0,dt));
   if(faceMark&&!facePrint439.value)loadSupplySurface();
   foodMark.value=faceMark==='dragonFruit'?1:faceMark==='coconutPowder'?2:faceMark==='mixed'?3:0;
   ink.value=MathUtils.smoothstep(Math.max(0,Number(inkLeft)||0),0,1.5);
  },
  diagnostics:()=>({closed:lids.value,ink:ink.value}),
  dispose(){for(const m of owned)m.dispose();owned.length=0;}
 };
}
