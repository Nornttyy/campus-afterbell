import {shapeBody366} from './cast-body366.js?v=campus-366&rev=404';
import {shapeHair366} from './cast-hair366.js?v=campus-366&rev=404';
import {castCavities} from './cast-cavities366.js?v=campus-366&rev=405';
import {pupilProjection} from './eye-projection350.js?v=campus-350&rev=350';
import {bindTeacherFace} from './workshop-teacher-face312.js?v=campus-312&rev=312';
import {bindWorkshopHead} from './workshop-head310.js?v=campus-310&rev=404';
import {bindWorkshopUniform} from './workshop-uniform309.js?v=campus-334&rev=401';
import {BufferAttribute,Color,MathUtils,Matrix4,Quaternion,Vector3} from './vendor/three.module.js';
import {useCharacterBaseColor} from './character-materials.js?v=campus-334&rev=401';

// Fixed eye centers (x mirrored about the face, y, z) and student pupil
// radii in authored head coordinates. Lenses are a separate opaque mesh.
const eyes={
 boy:[64.25,805,115,6.025], glasses:[65.,805.7,92.7,3.25],
 girl:[62.25,804,115,8.1], ponytail:[61.3,816.8,143.6,11.75]
};
const teacherEye=[47.7,861.5,82];
// Units are the Blender pattern coordinates, stored separately from the
// bind pose so bending a wrist or folding the jacket cannot move a seam.
// Each panel retains its baked occlusion. Only filter the edge over a pixel.
function garmentShader(role){
 const boy=role==='boy',male=boy||role==='glasses';
 return `
  float panel300(float d){
    float aa=clamp(.55*fwidth(d),.45,4.);
    return smoothstep(-aa,aa,d);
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
      // Use the common neutral pattern, independent of the four bind poses.
      // The white panel continues from the chest over both shoulders.
      float front=smoothstep(1.,45.,z);
      float shoulder=${male?'557.':'mix(554.,502.+min(x,69.)*.64,front)'};
      float onSleeve=smoothstep(67.,163.,x);
      float yoke=y-mix(shoulder,518.+.105*z,onSleeve);
      cloth=mix(blue,white,panel300(yoke));
      cloth=mix(cloth,rib,panel300(x-287.));
      ${male?`
      // The side piping follows the shirt opening up to the collar.
      float w=79.-.069*max(y-380.,0.)-4.*(1.-smoothstep(340.,355.,y))
        -4.*smoothstep(590.,625.,y)-24.*smoothstep(620.,642.,y);
      float strip=x-w;
      vec3 piping=vec3(.007,.046,.232);
      vec3 shirt=mix(${boy?'vec3(.68,.672,.658)':'vec3(.911,.877,.844)'},piping,panel300(strip+2.2));
      float hem=341.5+.00038*x*x;
      cloth=mix(cloth,shirt,panel300(min(min(2.2-strip,y-hem),z-17.)));`:`
      cloth=mix(cloth,vec3(.801,.926,.935),panel300(min(min(2.-x,y-341.),z-17.)));`}
    }
    return cloth*patternCoord.w;
  }
 `;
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
 pane.userData.sceneDaylight=true;
 pane.customProgramCacheKey=()=>source.customProgramCacheKey()+'-frosted-301';
 pane.onBeforeCompile=(shader,renderer)=>{
  source.onBeforeCompile(shader,renderer);
  const vary='varying vec2 paneUV; varying float frontPane;\n';
  shader.vertexShader=vary+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   paneUV=uv-.5;`).replace('#include <project_vertex>',`#include <project_vertex>
   // Both sides are opaque. Give the inward-facing surface its own
   // reflected value. The two sides share a draw and a head bone.
   #ifdef USE_SKINNING
    vec3 paneAxis=mat3(modelViewMatrix*bindMatrixInverse*boneMatX*bindMatrix)[2];
   #else
    vec3 paneAxis=mat3(modelViewMatrix)[2];
   #endif
   frontPane=dot(normalize(paneAxis),normalize(-mvPosition.xyz));`);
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
    float angle=smoothstep(.29,.90,abs(paneNormal.z));
    vec3 paneLight=frost*light*tint;
    if(actorClassDay) paneLight*=vec3(1.382,1.277,1.231);
    if(!actorWindowsOn&&actorCoachDeck<=0.){
     // Translucent-looking ivory return on an opaque pane. The rim
     // keeps its own dark material and can still be read from the side.
     paneLight=mix(paneLight,frost*daySkyTint*vec3(1.04,1.032,.934),.49);
    }
    paneLight+=light*(sheen*.061+glint*.018)*angle*(actorWindowsOn?1.:.38);
    outgoingLight=mix(outgoingLight,paneLight,.86);
    outgoingLight*=mix(vec3(.334,.318,.261),vec3(1.),smoothstep(-.20,.13,frontPane));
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
 boy:     {face:[25,927], hair:[1735,2197], hairTone:[.015,.014,.012], windowTint:[.252,.247,.180], brow:906, eye:[64,805,49,47], tone:[.986,.943,.914], palm:[1,.99,1.01]},
 glasses: {face:[24,974], hair:[1554,1965], hairTone:[.034,.027,.021], windowTint:[.197,.176,.139], brow:869, eye:[66,806,11,7], tone:[.871,.854,.862], palm:[.99,1.01,1.04]},
 girl:    {face:[25,926], hair:[1734,2185], hairTone:[.245,.136,.239], windowTint:[.254,.161,.232], brow:879, eye:[62,804,47,41], tone:[1.023,1.061,1.018], palm:[1.035,1.10,.98]},
 ponytail:{face:[25,929], hair:[1706,2346], tailStart:2172, hairTone:[.184,.114,.068], windowTint:[.196,.147,.087], brow:880, eye:[62,826,47,47], tone:[.938,.875,.819], palm:[1.018,.977,.855]},
 male:    {face:[1773,2669], arms:[44,590], elbows:[4752,4796], hair:[1253,1609], hairTone:[.021,.014,.011], windowTint:[.025,.023,.022], brow:936, eye:[46,862,30,32], tone:[.98,.945,.949]}
};

// The visible rim of a rolled eyelid is ahead of the welded edge.
// Measure each side in head space once on the shared head. Following
// that roll avoids painting a circular socket across the brow.
function bindLidContour(geometry,mask,unit){
 const {position:p,uv}=geometry.attributes;
 const index=geometry.index.array,active=new Set(index);
 const skin=new Map(),seam=new Set(),zone=[];
 const key=i=>p.getX(i)+','+p.getY(i)+','+p.getZ(i);
 for(const i of active){
  if(mask[i])skin.set(key(i),i);
  else if(uv.getY(i)<=.5)continue;
  if(p.getY(i)>unit*714&&p.getZ(i)>unit*47)zone.push(i);
 }
 for(const i of zone)if(!mask[i]){
  const j=skin.get(key(i));
  if(j!==undefined)seam.add(j);
 }
 const edge=new Set();
 for(let k=0;k<index.length;k+=3)for(let n=k;n<k+3;n++){
  const i=index[n];
  if(!seam.has(i)||p.getY(i)<846*unit)continue;
  for(let m=k;m<k+3;m++){
   const j=index[m];
   if(p.getZ(j)>p.getZ(i)+4*unit&&p.getY(j)<p.getY(i)-unit&&
      Math.abs(p.getX(j)-p.getX(i))<3*unit)edge.add(j);
  }
 }
 for(const i of seam)if(p.getY(i)<846*unit)edge.add(i);
 const cloud=ids=>Array.from(ids,i=>new Vector3().fromBufferAttribute(p,i));
 const white=cloud(seam),lid=cloud(edge);
 const depth=new Uint8Array(p.count).fill(255),point=new Vector3();
 for(const i of zone){
  point.fromBufferAttribute(p,i);
  let d=Infinity;
  for(const b of mask[i]?lid:white)d=Math.min(d,point.distanceToSquared(b));
  depth[i]=Math.min(255,Math.round(Math.sqrt(d)*4/unit));
 }
 geometry.setAttribute('lidContour',new BufferAttribute(depth,1));
}


function bindComplexion(geometry,profile,role,unit){
 if(geometry.hasAttribute('castSkin'))return;
 const mask=new Uint8Array(geometry.attributes.position.count);
 mask.fill(1,...profile.face);
 if(profile.arms)mask.fill(1,...profile.arms);
 if(profile.elbows)mask.fill(1,...profile.elbows);
 geometry.setAttribute('castSkin',new BufferAttribute(mask,1));
 if(role==='ponytail')bindLidContour(geometry,mask,unit);
 // One normalized byte per vertex. A rest-pose bake is shared by the entire
 // class. Never reuse an occlusion buffer on a replacement with a new topology.
 const data=castCavities[role];
 if(data?.length===mask.length){
  const ao=new Uint8Array(data.length);
  for(let i=0;i<data.length;i++)ao[i]=Math.round((data.charCodeAt(i)-48)*(mask[i]?3.12:3.84));
  if(role!=='male'){
   // The eye relief is much smaller than the face-wide bake radius.
   // Keep the local contact under the lid, avoid a blurred orbit.
   const p=geometry.attributes.position;
   for(let i=profile.face[0];i<profile.face[1];i++){
    const x=Math.abs(p.getX(i)/unit),y=p.getY(i)/unit,z=p.getZ(i)/unit;
    const band=MathUtils.smoothstep(z,77,101)*MathUtils.smoothstep(y,735,774)*(1-MathUtils.smoothstep(y,852,879));
    ao[i]=Math.round(ao[i]*(1-.97*band*(1-MathUtils.smoothstep(x,103,130))));
   }
  }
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
 #endif
`;
// Soft grooves in the bangs, evaluated in the same deformed hair
// coordinates as the crown. Only compile the fringe for the current cut.
function hairLight(role,profile){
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
    vec3 key=skyLight*(1.-.46*occluded)*(1.-castInk);
    ${role==='boy'?`
     // Three tapered notches on one continuous fringe. The dark lower
     // plane turns up at the outer corner. Antialias in screen pixels
     // so the narrow edges stay together when a pupil turns or moves.
     float x=mix(pattern300.x*512.-256.,skinPoint.x,.68);
     float band=pattern300.y*256.-64.;
     float edgeIndex=pattern300.z*18.;
     float h=max(0.,(band-20.)/67.);
     float left=abs(x+63.+25.*h)-12.*(1.-1.19*h);
     float mid=abs(x-49.+31.*h)-31.*(1.-h);
     float right=abs(x-111.+20.*h)-10.*(1.-1.31*h);
     float marks=min(left,min(mid,right));
     float side=smoothstep(4.13,5.5,edgeIndex);
     float temple=smoothstep(4.,7.5,edgeIndex);
     float stroke=min(band-20.-side*(15.-temple*8.),marks);
     float width=clamp(.62*fwidth(stroke),.54,3.1);
     float dark=(1.-smoothstep(-width,width,stroke))*(1.-smoothstep(8.6,9.3,edgeIndex));
     // A single sloping return shows beneath the crown in profile.
     float turn=p.y-(927.+(p.z-73.)*.359);
     float wrap=1.-smoothstep(-1.2,1.2,turn);
     float fold=wrap*(1.-smoothstep(7.2,8.2,edgeIndex));
     dark=mix(dark,fold,fringeSheen);
     float sheen=mix(.22,.95,.47*top+.31*skyward+.22*smoothstep(858.,988.,p.y));
     vec3 bounced=key*vec3(.317,.261,.18)*sheen;
     outgoingLight=mix(.29*outgoingLight+bounced,.08*outgoingLight,dark);
    `:role==='glasses'?`
     // Diffuse charcoal on the crown with a modest warm return at the nape.
     float crownBand=smoothstep(865.,957.,p.y);
     float low=1.-smoothstep(708.,837.,p.y);
     float fringeTop=smoothstep(61.,139.,p.z)*(1.-smoothstep(903.,964.,p.y));
     outgoingLight*=.517-.059*crownBand-.082*fringeTop;
     outgoingLight+=key*(vec3(.049,.044,.033)+low*vec3(.057,.038,.026));
    `:`
     // Preserve dark ear panels and the shadow under the fringe.
     vec3 crownLight=key*${role==='girl'?'vec3(.127,.090,.122)':'vec3(.162,.116,.081)'};
     float litTop=skyward*smoothstep(823.,934.,p.y);
     outgoingLight*=${role==='girl'?'vec3(.371,.355,.348)':'vec3(.33,.261,.246)'}*(.81+.19*edge);
     outgoingLight+=crownLight*(.11+.43*litTop);
     ${role==='girl'?`
     // Let a little of the warmer classroom colour cross the fringe.
     outgoingLight*=vec3(1.07,1.12,.94);
     float bobSide=smoothstep(93.,146.,p.x)*(1.-smoothstep(761.,903.,p.y+8.*smoothstep(20.,108.,p.z)));
     outgoingLight*=mix(vec3(1.),vec3(.27,.165,.195),bobSide);
     outgoingLight*=1.-.235*smoothstep(896.,965.,p.y);
     `:''}
    `}
   }`}
   ${role==='ponytail'?`
   // Track arc length over the fringe instead of switching projections
   // at the temple. The two front divisions taper into the crown.
   float arc=atan(p.x+.001,p.z)*160.;
   float base=879.+10.*smoothstep(57.,132.,-skinPoint.x)+.00050*min(arc,208.)*arc-4.3*clamp(skinPoint.x/120.,-1.,1.)*smoothstep(42.,111.,p.z);
   float lift=clamp((p.y-base)/92.,0.,1.);
   float signedArc=sign(skinPoint.x)*arc;
   float bend=-10.*lift*lift+28.*lift;
   float part=min(abs(signedArc+98.-bend),abs(signedArc-10.+bend*.78))
              -mix(9.6,.34,lift);
   float sideLift=clamp((p.y-base)/68.,0.,1.);
   float split=abs(arc-(skinPoint.x<0.?186.:119.)+14.*sideLift)-mix(4.25,.48,sideLift);
   // The part wraps toward the ear on the lower, longer side.
   float taper=abs(signedArc-165.-8.*sideLift)-mix(4.6,-.62,sideLift);
   float edgeCut=abs(arc-218.+12.*sideLift)-mix(2.3,.56,sideLift);
   float stroke=min(part,min(taper,min(split,edgeCut)));
   float aa=clamp(.54*fwidth(stroke),.62,2.9);
   float slit=1.-smoothstep(-aa,aa,stroke);
   float localRise=mix(lift,sideLift,smoothstep(93.,115.,arc));
   float visible=smoothstep(-6.,0.,p.y-base)*(1.-smoothstep(.83,1.,localRise));
   float hem=(1.-smoothstep(.95,3.2,abs(p.y-base)))*smoothstep(74.,151.,arc)*(1.-smoothstep(216.,220.,arc));
   float tieShadow=smoothstep(91.,131.,-p.z)*smoothstep(852.,906.,p.y)*(1.-smoothstep(951.,986.,p.y));
   float browShadow=smoothstep(62.,153.,p.z)*(1.-smoothstep(909.,961.,p.y));
   if(actorClassDay&&clubJacket<.5){
    // A local shadow from the knot belongs on the crown underneath,
    // never on the free end hanging behind it.
    float loose=step(skinPoint.w,-1.5);
    float root=length(vec2((skinPoint.x-4.)/84.,(p.y-935.)/92.));
    tieShadow=smoothstep(44.,117.,-p.z)*(1.-smoothstep(.39,1.35,root))*(1.-loose);
    float edgeGlow=smoothstep(39.,123.,p.z)*(1.-smoothstep(892.,962.,p.y));
    // A broad matte face to each lock with reflected light under the
    // sides. Stop the warm reflection where the hair turns skyward.
    float liftTop=smoothstep(889.,963.,p.y)*(1.-loose);
    vec3 tied=outgoingLight;
    float roll=smoothstep(929.,976.,p.y)*(1.-smoothstep(-35.,77.,p.z));
    vec3 returnLight=vec3(.049,.045,.036)*(.91-.3*liftTop);
    outgoingLight*=vec3(.704,.631,.631)-vec3(.517,.368,.208)*liftTop;
    outgoingLight+=skyLight*(returnLight+vec3(.28,.205,.125)*roll*exposed+vec3(.03,.013,.003)*edgeGlow)*(1.-castInk);
    // Keep the light on the loose hair continuous as it curls back.
    float ball=smoothstep(-.6,.88,upHair);
    vec3 tailLight=tied*.35+skyLight*vec3(.228,.163,.105)*(.14+.88*ball)*(1.-castInk);
    float knot=(1.-smoothstep(161.,209.,-p.z))*smoothstep(842.,915.,p.y)*(1.-smoothstep(959.,982.,p.y));
    outgoingLight=mix(outgoingLight,tailLight*(1.-.968*knot)*(.19+1.02*smoothstep(949.,999.,p.y)),loose);
    outgoingLight*=1.-.269*smoothstep(115.,143.,p.x)*(1.-smoothstep(45.,103.,p.z))*(1.-smoothstep(791.,884.,p.y));
   }else{
    outgoingLight*=1.-.22*smoothstep(865.,961.,p.y)-.08*browShadow;
    if(!actorWindowsOn&&actorCoachDeck<=0.&&clubJacket<.5){
     float loose=step(skinPoint.w,-1.5);
     tieShadow*=1.-loose;
     outgoingLight+=skyLight*vec3(.046,.032,.017)*(.36+.64*crown)*(1.-castInk);
    }
   }
   outgoingLight*=(1.-.979*max(slit*visible,.62*hem))*(1.-.79*tieShadow);
   `:role==='glasses'?`
   // The shorter inner part ends over the hinge. The longer one turns
   // at the level hem above the ear. Anchor both to the actual haircut.
   float cutY=p.y-10.*smoothstep(-71.,-19.,p.z);
   float rise=clamp((cutY-859.)/85.,0.,1.);
   float part=abs(p.z+39.-7.5*rise*rise)-mix(3.3,1.25,rise);
   float split=abs(p.z-21.-3.*rise)-mix(4.3,.6,min(1.,rise*1.38));
   float cut=min(part,split);
   float fade=clamp(.54*fwidth(cut),.5,3.);
   float hem=(1.-smoothstep(1.,4.,abs(cutY-862.)))*smoothstep(-42.,-36.,p.z)*(1.-smoothstep(69.,85.,p.z));
   float side=(1.-smoothstep(-fade,fade,cut))*(1.-step(12.,p.z)*smoothstep(.57,.79,rise))*smoothstep(860.,863.,cutY)*(1.-smoothstep(.85,1.,rise));
   float seam=smoothstep(102.,124.,p.x)*max(side,hem*.83);
   float turn=atan(p.x+.001,p.z)*160.;
   // The centre part and the two outside divisions live on the same
   // curved cap. Narrow them toward the crown, away from the hairline.
   float mid=abs(skinPoint.x-2.+4.*rise)-mix(10.7,1.12,rise);
   float front=min(abs(turn-109.-15.*rise*rise)-mix(7.5,.26,rise),
                   mix(40.,mid,smoothstep(86.,119.,p.z)));
   float aa=clamp(.5*fwidth(front),.5,2.5);
   seam=max(seam,(1.-smoothstep(-aa,aa,front))*(1.-smoothstep(.84,1.,rise)));
   if(actorClassDay&&clubJacket<.5){
    float fill=smoothstep(-14.,86.,p.z)*smoothstep(831.,884.,p.y);
    outgoingLight+=skyLight*vec3(.184,.19,.185)*fill*mix(.34,1.,smoothstep(45.,129.,p.x))*(1.-castInk);
    float fringeDrop=smoothstep(104.,134.,p.x)*smoothstep(21.,78.,p.z);
    float curve=smoothstep(786.,886.,p.y)*(1.-smoothstep(886.,961.,p.y));
    outgoingLight*=vec3(1.064,1.052,1.02)*(1.-.047*fringeDrop*curve);
   }else if(!actorWindowsOn&&actorCoachDeck<=0.&&clubJacket<.5){
    float skyward=smoothstep(757.,963.,p.y)*(.57+.43*exposed);
    // The outdoor highlight belongs to the upper fringe. A weak
    // return at the back keeps the nape distinct from the lit scalp.
    float rear=1.-smoothstep(-73.,112.,p.z);
    // The upper volume catches sky and sun from different directions.
    // Keep the dark edge over the neck where both are occluded.
    float exposure=dot(normalize(classroomNormalV),mat3(viewMatrix)*campusActorSunDir);
    float lightSide=smoothstep(-.58,.79,exposure)*sunVisibility;
    float backLift=smoothstep(712.,829.,p.y);
    vec3 litHair=skyLight*vec3(.132,.118,.096)*(.29+skyward)*(.87+.25*backLift);
    litHair+=vec3(.051,.043,.028)*daySunTint*backLift*(.13+2.71*lightSide);
    outgoingLight+=litHair*(1.-castInk)*(1.-.21*rear);
    outgoingLight*=1.-vec3(.088,.096,.113)*rear;
   }
   outgoingLight*=1.-.966*seam;
   `:role==='girl'?`
   float rise=smoothstep(879.,949.,p.y);
   float groove=skinPoint.x<0.?min(abs(p.x-63.+14.*rise),abs(p.x-103.+16.*rise)):min(abs(p.x-31.+17.*rise),abs(p.x-112.+20.*rise));
   float aa=clamp(.5*fwidth(groove),.45,2.2);
   float width=mix(actorClassDay&&clubJacket<.5?4.9:5.1,1.15,rise);
   float seam=(1.-smoothstep(width-aa,width+aa+.74,groove))*smoothstep(92.,119.,p.z)*(1.-smoothstep(.6,1.,rise));
   outgoingLight*=1.-.965*seam;
   `:''}
  }`;
}

function complexionShader(shader,role,profile){
 const adult=role==='male',bangs=role==='girl'||role==='ponytail';
 const [x,y,w,h]=profile.eye;
 shader.uniforms.castSkinTone={value:new Color(...profile.tone)};
 const ponyLid=role==='ponytail';
 const varying=(ponyLid?'varying float lidArc;':'')+(role==='boy'?'varying float fringeSheen;':'')+'varying vec4 skinPoint;\n';
 // Both skin and sclera follow the same orbit in the head's bind pose.
 const orbit=`vec2 eyeSocket300(vec2 p){
  return (vec2(abs(p.x),p.y)-vec2(${x}.,${y}.))/vec2(${w}.,${h}.);
 }\n`;
 shader.vertexShader=(ponyLid?'attribute float lidContour;':'')+varying+'attribute float castSkin;\n'+shader.vertexShader.replace('#include <begin_vertex>',
  `#include <begin_vertex>
   skinPoint=vec4(position/castUnit,castSkin);
   ${ponyLid?'lidArc=lidContour*.25;':''}
   ${profile.hair?`
    #ifdef CAMPUS_DAY_LIGHT
     // Hair is a disconnected island in the indexed head. Reuse the skin
     // varying so a full class needs no extra attribute or material draw.
     if(gl_VertexID>=${profile.hair[0]}&&gl_VertexID<${profile.hair[1]})
      skinPoint.w=${profile.tailStart?`gl_VertexID>=${profile.tailStart}?-2.:-1.`:'-1.'};
    #endif`:''}`);
 if(profile.hair){
  // The dark hair islands share a material with the face and uniform.
  if(role==='boy'||role==='glasses'||adult)shader.fragmentShader='#define CAMPUS_DARK_HAIR (skinPoint.w<-.5)\n'+shader.fragmentShader;
  shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   #ifdef CAMPUS_DAY_LIGHT
    if(skinPoint.w<-.5)diffuseColor.rgb=mix(diffuseColor.rgb,vec3(${profile.hairTone.join(',')}),.88*(1.-max(0.,faceMask300.x)*castInk));
   #endif`);
 }
 shader.fragmentShader=varying+orbit+'uniform vec3 castSkinTone;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
  #ifdef CAMPUS_DAY_LIGHT
    ${role==='boy'||role==='glasses'?`
    vec3 neck398=mix(vec3(.73,.336,.17),vec3(.373,.136,.075),smoothstep(574.,615.,skinPoint.y))*localWindowFill;
    vec3 neckDye398=vec3(.445,.130,.066);`:''}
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
     float fold=smoothstep(.03,.65,cavity);
     float under=smoothstep(.22,.90,-clothUp);
     vec3 bounce=daySkyTint*mix(vec3(1.),localWindowFill,.15)*(.86+.22*sky);
     bounce*=1.-.23*fold-.25*under;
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
      vec3 fillLight=bounce*vec3(.006,.18,.469)*mix(.76,1.10,skyFacing);
      vec3 bodyLight=outgoingLight*vec3(.056,.565,.68);
      blueLight=mix(bodyLight,fillLight,.54);
      blueLight+=bounce*vec3(.0,.111,.139)*gloss;
      blueLight*=1.-.12*under;
      // The shoulders face the ceiling. Keep the deep navy visible
      // under the collar, with skylight across the outer sleeve.
      blueLight*=mix(vec3(.96,.91,.91),vec3(1.,.75,.84),sleeve*(1.-gloss));
      whiteLight=mix(whiteLight,daySkyTint*localWindowFill*vec3(.57,.54,.508),.48);
      whiteLight*=1.-.12*fold-.15*under;
      if(pattern300.y*640.<100.&&clubJacket<.5)
       outgoingLight*=mix(vec3(1.),vec3(.22,.37,.354),step(diffuseColor.r,diffuseColor.g*.48));
     }
     ${role==='glasses'||role==='ponytail'?`
     if(!actorWindowsOn&&actorCoachDeck<=0.){
      blueLight=mix(blueLight,bounce*vec3(.005,.321,.792),.32);
      whiteLight=mix(whiteLight,bounce*vec3(.762,.721,.671),.32);
     }`:''}
     outgoingLight=mix(outgoingLight,blueLight,blue*school);
     outgoingLight=mix(outgoingLight,whiteLight,ivory*school);
     ${role==='boy'||role==='glasses'?`
     if(actorClassDay){
      vec3 cut=pattern300.xyz*640.-vec3(320.,0.,128.);
      float opening=cut.y-578.-abs(cut.x)*.63;
      float cutout=min(min(opening,58.-abs(cut.x)),cut.z-37.);
      float vNeck=panel300(cutout);
      outgoingLight*=1.-.59*panel300(cutout+2.8)*school;
      outgoingLight=mix(outgoingLight,neck398,vNeck*school);
      diffuseColor.rgb=mix(diffuseColor.rgb,neckDye398,vNeck*school);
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
    // The new upper rim gets its shadow from the rolled mesh. Keep
    // contact shading narrow and mainly below the exposed white.
    float socket=(1.-smoothstep(.91,1.21,length(delta)))*front;
    ${!adult?`socket*=.10+.24*(1.-smoothstep(-.87,.07,delta.y));`:''}
    ${role==='girl'?'socket=0.;':''}
    float shade=max(max(fringe,.75*temple),.62*ear);
    ${role==='girl'?`shade*=1.-.66*front*(1.-smoothstep(845.,875.,p.y));`:''}
    ${role==='ponytail'?`
    // The side lock casts a tapered shadow on the temple, not across
    // the mid cheek. Keep a small contact edge above the ear.
    float lockEdge=1.-smoothstep(36.,91.,p.z);
    shade=max(fringe,.88*temple*lockEdge);
    shade=max(shade,.45*ear*lockEdge*smoothstep(734.,813.,p.y));`:role==='glasses'?`
    shade=max(.78*fringe,.50*temple*(1.-smoothstep(73.,120.,p.z)));
    shade=max(shade,.24*ear*smoothstep(745.,815.,p.y));`:''}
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
      ${role==='boy'?`
      float border=length(vec2(p.x*.89,max(0.,abs(p.y-721.)-4.)*1.89));
      pigments*=1.-vec3(.095,.27,.32)*front*(1.-smoothstep(24.,34.,border));
      `:''}
      pigments*=1.-vec3(.14,.195,.20)*max(shade,.6*jaw);
      ${role==='girl'?`
      // Soften the broad occlusion where the skin turns under the bob.
      // Warm floor bounce beneath the chin ends below the mouth.
      float chinLight=smoothstep(612.,650.,p.y)*(1.-smoothstep(673.,712.,p.y))*smoothstep(-6.,62.,p.z);
      outgoingLight+=vec3(.17,.095,.05)*skyLight*chinLight;
      float bobEdge=max(smoothstep(81.,133.,p.x),smoothstep(848.,891.,p.y));
      pigments=mix(pigments,vec3(1.),.48*front);
      // The short fringe sits close to the skin. Keep the soft cast edge
      // below the cut, with a smaller shadow through the centre part.
      float split=1.-smoothstep(0.,26.,p.x);
      float shelter=smoothstep(802.,871.,p.y-26.*split)*smoothstep(55.,102.,p.z);
      pigments*=1.-shelter*vec3(.56,.62,.66);
      // Warm bounce in the gap between each cheek and the side lock.
      float returnLight=smoothstep(86.,115.,p.x)*(1.-smoothstep(110.,136.,p.x))*
       smoothstep(678.,751.,p.y)*(1.-smoothstep(824.,865.,p.y))*front;
      pigments+=returnLight*vec3(.175,.23,.23);
      pigments*=1.-vec3(.01,.145,.21)*front*(1.-smoothstep(.28,1.,length(vec2(p.x/25.,(p.y-721.)/7.))));
      pigments*=1.-vec3(.08,.12,.145)*bobEdge*front;`:''}
      outgoingLight*=${role==='girl'?'vec3(1.03,.922,.765)':'vec3(.979,.862,.782)'};
      ${role==='glasses'?`
      float jawReturn=(1.-smoothstep(670.,744.,p.y))*smoothstep(608.,648.,p.y);
      pigments=mix(pigments,vec3(1.),.35*jawReturn);
      float cheekReturn=smoothstep(1.,46.,p.z)*(1.-smoothstep(73.,134.,p.z))*smoothstep(659.,737.,p.y);
      pigments=mix(pigments,vec3(1.),.33*cheekReturn);
      outgoingLight+=vec3(.22,.141,.114)*skyLight*(jawReturn+.42*cheekReturn);`:''}
      ${role==='glasses'||role==='ponytail'?`
      // Warm floor bounce on the two faces. Retain the room's light mask
      // under the jaw and allow the ears to catch some indirect light.
      float exposedFace=smoothstep(615.,697.,p.y)*(1.-.61*throat);
      ${role==='ponytail'?`
      float sidePlane=smoothstep(77.,131.,p.x);
      pigments=mix(pigments,vec3(1.),(.27+.225*sidePlane)*exposedFace);
      float eyelid=length(delta);
      float rollOff=(1.-smoothstep(.95,1.31,eyelid))*smoothstep(43.,91.,p.z);
      float upper=smoothstep(-.18,.59,delta.y)*front;
      // The lid has a narrow crease at the white and a raised light rim
      // farther along the return. Fade both down to the outer corner.
      float lidSide=smoothstep(.6,.866,delta.x);
      float lip=max(upper,lidSide*smoothstep(-.57,-.22,delta.y))*smoothstep(57.,95.,p.z);
      float roll=1.-smoothstep(1.,5.6,abs(lidArc-6.));
      pigments+=vec3(.159,.171,.168)*lip*roll;
      float root=(1.-smoothstep(.23,2.32+lidSide*1.55,lidArc))*lip;
      float corner=smoothstep(.785,.85,delta.x)*smoothstep(-.49,-.31,delta.y)*
       (1.-smoothstep(.16,.57,delta.y))*(1.-smoothstep(1.3,4.8,lidArc));
      root=max(root,corner);
      pigments*=1.-vec3(.85,.942,.916)*root;
      float earEdge=smoothstep(127.,150.,p.x)*(1.-smoothstep(23.,49.,p.z))*smoothstep(733.,816.,p.y);
      pigments*=1.-vec3(.13,.16,.15)*earEdge;
      // The ear ends just beneath the lock. A narrow shadow at its
      // attachment keeps the lobe distinct from the side of the jaw.
      float underLock=smoothstep(122.,142.,p.x)*(1.-smoothstep(153.,172.,p.x))*
        smoothstep(725.,782.,p.y)*(1.-smoothstep(810.,839.,p.y))*smoothstep(-8.,28.,p.z);
      pigments*=1.-underLock*vec3(.493,.67,.67);
      pigments*=1.-rollOff*vec3(.086,.139,.148)*(.46+.54*smoothstep(-.7,.25,delta.y));
      // Keep a warm bounce at the throat under the short chin.
      outgoingLight*=vec3(.927,.97,.932);
      outgoingLight+=skyLight*vec3(.158,.104,.055)*throat;
      outgoingLight+=skyLight*vec3(.259,.15,.069)*(.715+1.105*sidePlane)*exposedFace;
      outgoingLight*=1.-vec3(.084,.124,.146)*(1.-smoothstep(661.,733.,p.y));
      `:`
      pigments=mix(pigments,vec3(1.),.496*exposedFace);
      outgoingLight*=vec3(.959,1.043,1.025);
      float fold=1.-smoothstep(.22,1.2,length(vec2((p.z-2.)/9.4,(p.y-765.)/21.)));
      fold*=smoothstep(141.,153.,p.x)*(1.-smoothstep(165.,182.,p.x));
      outgoingLight*=1.-vec3(.406,.66,.76)*fold;
      float forehead=smoothstep(763.,820.,p.y)*smoothstep(37.,90.,p.z);
      float inset=smoothstep(112.,135.,p.x)*(1.-smoothstep(137.,157.,p.x))*
        smoothstep(692.,740.,p.y)*(1.-smoothstep(29.,49.,p.z));
      pigments*=1.-vec3(.27,.4,.41)*inset;
      outgoingLight+=skyLight*vec3(.241,.208,.134)*(.61+.39*exposedFace);
      float earBack=(1.-smoothstep(-22.,26.,p.z))*smoothstep(75.,108.,p.x)*(1.-smoothstep(126.,153.,p.x));
      // Width, not camera angle, places the soft shadow at the root
      // of the ear. It fades before the lobe reaches the outer rim.
      float join=smoothstep(135.,147.,p.x)*(1.-smoothstep(149.,169.,p.x))*
                 (1.-smoothstep(26.,53.,abs(p.z)))*smoothstep(720.,767.,p.y);
      float contact=smoothstep(113.,137.,p.x)*(1.-smoothstep(145.,177.,p.x))
        *(1.-smoothstep(-19.,9.,p.z))*smoothstep(693.,738.,p.y);
      float earTop=smoothstep(744.,791.,p.y)*smoothstep(130.,149.,p.x)*(1.-smoothstep(156.,187.,p.x))*(1.-smoothstep(18.,48.,abs(p.z)));
      float shell=smoothstep(125.,152.,p.x)*smoothstep(694.,741.,p.y)*(1.-smoothstep(798.,823.,p.y));
      outgoingLight*=1.-.152*earBack-.103*join-.18*contact-.174*earTop;
      outgoingLight+=skyLight*vec3(.235,.20,.155)*shell;
      outgoingLight+=skyLight*vec3(.434,.269,.174)*forehead;
      outgoingLight*=1.-vec3(.046,.084,.111)*smoothstep(101.,149.,p.x)
        *(1.-smoothstep(13.,54.,p.z))*smoothstep(665.,711.,p.y);
      float lower=smoothstep(624.,654.,p.y)*(1.-smoothstep(683.,725.,p.y));
      outgoingLight+=skyLight*vec3(.08,.043,.019)*lower;
      // The nape casts a soft band down the exposed skin behind the ear.
      float rearPlane=1.-smoothstep(-60.,-2.,p.z);
      float nape=smoothstep(636.,716.,p.y)*rearPlane;
      pigments*=1.-nape*vec3(.29,.39,.43);
      `}`:''}
      // A shallow red return from the cheeks lights the neck below.
      outgoingLight+=vec3(.118,.071,.051)*skyLight*throat;
     }
     ${role==='ponytail'||role==='glasses'?`
     if(!actorWindowsOn&&actorCoachDeck<=0.&&clubJacket<.5){
      // Skylight does not disappear when the wearer turns away from the sun.
      float openShade=smoothstep(605.,702.,p.y)*(1.-.71*throat)*(1.-castInk);
      outgoingLight+=skyLight*vec3(.464,.364,.204)*openShade*(1.-.50*skinWrap);
      pigments=mix(pigments,vec3(1.),.22*openShade);
      float napeShade=(1.-smoothstep(-44.,38.,p.z))*smoothstep(625.,712.,p.y);
      ${role==='glasses'?`
      outgoingLight+=skyLight*vec3(.52,.45,.29)*(1.-smoothstep(14.,71.,p.z))*smoothstep(602.,659.,p.y)*(1.-castInk);`:''}
      outgoingLight*=1.-vec3(.077,.173,.254)*napeShade;
     }`:''}
     ${role==='glasses'?`
     if(clubJacket<.5){
      // Penumbra below both lens rims, projected in head space.
      float ring=length((p.xy-vec2(67.,809.))/vec2(57.,54.));
      float rimShade=smoothstep(41.,88.,p.z)*(1.-smoothstep(.52,1.29,ring));
      float bridge=(1.-smoothstep(10.,25.,p.x))*(1.-smoothstep(4.,22.,abs(p.y-809.)));
      pigments*=1.-vec3(.16,.245,.27)*max(rimShade,bridge*smoothstep(51.,99.,p.z));
     }`:''}
    #endif`}
    ${role==='girl'?`
    // Contact follows the white when the head turns. The lower cheek
    // receives its own soft penumbra, separate from the rim of the lid.
    float orbitDistance=length(delta);
    float falloff=(1.-smoothstep(.94,1.60,orbitDistance))*smoothstep(44.,103.,p.z);
    float castDown=(1.-smoothstep(-.92,.55,delta.y))*(1.-castLids);
    // Keep the rolled upper edge lighter than the brow immediately
    // behind it. The narrow occlusion on the white follows that arc.
    float browEdge=(1.-smoothstep(.038,.165,abs(orbitDistance-1.036)))*
      smoothstep(.08,.89,delta.y)*front;
    pigments+=vec3(.085,.092,.081)*browEdge;
    pigments*=1.-falloff*(vec3(.037,.073,.081)+castDown*vec3(.095,.081,.069));`:''}
    outgoingLight*=mix(vec3(1.),pigments,1.-castInk);
    ${role==='boy'||role==='glasses'?`
    #ifdef CAMPUS_DAY_LIGHT
     if(actorClassDay&&clubJacket<.5){
      float neckJoin=(1.-smoothstep(638.,665.,p.y))*smoothstep(-10.,18.,p.z)*(1.-castInk);
      outgoingLight=mix(outgoingLight,neck398,neckJoin);
      diffuseColor.rgb=mix(diffuseColor.rgb,neckDye398,neckJoin);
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
     // Ivory sclera with a soft rim. Leave the pupil black and fixed.
     vec3 shell=${role==='girl'?'vec3(.810,.68,.518)':'vec3(.641,.561,.486)'}*(.94+.06*eyeWrap)*localWindowFill;
     ${role==='girl'?`
     // The upper lid shields the white. Leave reflected light below.
     shell*=1.-.055*smoothstep(.6,1.,dot(rim,rim))-.173*smoothstep(.54,1.,rim.y)*smoothstep(.72,.97,dot(rim,rim));`:`
     shell*=1.-.064*smoothstep(.66,1.03,dot(rim,rim));
     ${role==='ponytail'?`
     float outer=smoothstep(.637,.851,rim.x);
     float top=smoothstep(-.56*outer,.21-outer*.48,rim.y);
     float edge=(1.-smoothstep(.91,5.75+outer*2.75,lidArc))*top;
     shell*=vec3(.960,.923,1.013)*(1.-vec3(.672,.821,.788)*edge);`:''}`}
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
 material.userData.sceneDaylight=true;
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
 const cuffFit={
  girl:{drink:[.42,0],burger:[.28,0]},
  glasses:{drink:[.51,0],burger:[.67,.311]},
  ponytail:{drink:[.86,.12],burger:[.4,0]}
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
  apply(reset,dt,restrained=false,fittedItem=null){
   arms[0].apply(reset,dt,restrained,Boolean(fittedItem));
   arms[1].apply(reset,dt,restrained,false);
   for(const arm of arms)arm.driveSleeve(fittedItem);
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
 const lids={value:0},ink={value:0},owned=[];
 model.traverse(mesh=>{
  if(!mesh.isSkinnedMesh)return;
  if(!mesh.userData.cast300){
   if(mesh.name==='Lenses'){
    mesh.material=schoolGlasses(mesh.material);
    mesh.castShadow=false;
   }else if(mesh!==hands)mesh.material.userData.sceneDaylight=true;
   return;
  }
  const role=mesh.userData.cast300,eye=eyes[role];
  const center=eye??(role==='male'?teacherEye:null);
  variant=role;
  const profile=complexions[role];

  castUnit=mesh.userData.unitScale*(eye ? .00145 : role==='male' ? .00182 : .0018);
  if(profile){
   shapeBody366(mesh.geometry,role,castUnit);
   shapeHair366(mesh.geometry,role,castUnit);
   bindComplexion(mesh.geometry,profile,role,castUnit);
  }
  const joint=mesh.skeleton.bones.findIndex(b=>b.name.endsWith('Head'));
  head={bone:mesh.skeleton.bones[joint],inverse:mesh.skeleton.boneInverses[joint]};
  // An actor owns its status uniforms but reuses geometry and the compiled program.
  const source=mesh.material,material=mesh.material=source.clone();
  const wardrobe=bindWorkshopUniform(mesh,role);
  owned.push(material);
  if(eye)owned.push(bindWorkshopHead({mesh,model,role,castUnit,head,lids,ink}));
  material.defaultAttributeValues={campusOcclusion:[0]};
  material.userData.sceneDaylight=true;
  material.customProgramCacheKey=()=>source.customProgramCacheKey()+'-cast369-'+role;
  material.onBeforeCompile=(shader,renderer)=>{
   source.onBeforeCompile(shader,renderer);
   shader.uniforms.castLids=lids;shader.uniforms.castInk=ink;
   shader.uniforms.castUnit={value:castUnit};
   const vary=(role==='ponytail'?'varying float pupilAspect;':'')+(eye?'varying vec4 pattern300;\n':'')+'varying vec2 faceMask300; varying vec2 pupilRay300; varying float eyelidY300;\n';
   shader.vertexShader=pupilProjection+vary+(eye?'attribute vec4 _garment;\n':'')+'uniform float castUnit;\n'+shader.vertexShader.replace('#include <skinning_vertex>',`#include <skinning_vertex>
    faceMask300=uv;
    eyelidY300=position.y;
    pupilRay300=vec2(0.);
    ${role==='ponytail'?'pupilAspect=1.;':''}
    ${role==='boy'?`
     // Light glances off the flat front of the quiff. Use the head's
     // tangent, not the actor's heading, so the sheen follows head turns.
     fringeSheen=0.;
     #ifdef CAMPUS_DAY_LIGHT
      if(skinPoint.w<-.5){
       mat4 frame=modelViewMatrix*bindMatrixInverse*boneMatX*bindMatrix;
       vec3 across=normalize(frame[0].xyz);
       vec3 toEye=normalize(-(frame*vec4(0.,943.*castUnit,100.*castUnit,1.)).xyz);
       fringeSheen=smoothstep(.43,.91,abs(dot(across,toEye)));
      }
     #endif`:''}
    ${eye?'pattern300=_garment;':''}
    ${center?`
     if(uv.y>.5){
      vec3 center=vec3(${center[0].toFixed(3)}*sign(position.x),${center[1].toFixed(3)},${center[2].toFixed(3)});
      vec3 point=position/castUnit;
      // Eye vertices have a single full-weight head joint.
      pupilRay300=insetPupil350(modelViewMatrix*bindMatrixInverse*boneMatX*bindMatrix,point,center,castUnit);
      ${role==='ponytail'?`
      // The pupil is round head-on. The upper lid foreshortens
      // the visible mark from above, without moving the centre.
      mat4 eyeFrame=modelViewMatrix*bindMatrixInverse*boneMatX*bindMatrix;
      vec3 sight=isOrthographic?vec3(0.,0.,1.):normalize(-(eyeFrame*vec4(center*castUnit,1.)).xyz);
      float down=dot(normalize(eyeFrame[1].xyz),sight);
      pupilAspect=1.+.447*smoothstep(.092,.391,down);`:''}
      eyelidY300=point.y-center.y;
     }`:'eyelidY300=position.y/castUnit-837.;'}`);
   shader.fragmentShader=vary+(eye?garmentShader(role):'')+'uniform float castLids,castInk;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    if(faceMask300.y>.5){
     ${eye?`
     float d=length(pupilRay300);
     ${role==='ponytail'?`
     #ifdef CAMPUS_DAY_LIGHT
      if(actorClassDay&&clubJacket<.5)d=length(pupilRay300*vec2(.91,pupilAspect));
     #endif`:''}
     ${role==='girl'?`
     #ifdef CAMPUS_DAY_LIGHT
      if(actorClassDay&&clubJacket<.5)d=length(pupilRay300*vec2(.846,1.15));
     #endif`:''}
     float aa=max(.36,.55*fwidth(d));
     float pupil=1.-smoothstep(${eye[3].toFixed(4)}-aa,${eye[3].toFixed(4)}+aa,d);
     diffuseColor.rgb=mix(vec3(.93,.889,.875),vec3(.005,.003,.004),pupil);`:role==='male'?`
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
  hands.material=castPalms(hands.material,complexions[variant]);
 }
 return {
  eyes:{
   diagnostics:()=>({enabled:!!head,fixed:true,gaze:[0,0]}),
   dispose(){}
  },
  update({stunned=false,inkLeft=0}={},dt=0,reset=false){
   const target=stunned?1:0;
   lids.value=reset?target:MathUtils.damp(lids.value,target,stunned?28:12,Math.max(0,dt));
   ink.value=MathUtils.smoothstep(Math.max(0,Number(inkLeft)||0),0,1.5);
  },
  diagnostics:()=>({closed:lids.value,ink:ink.value}),
  dispose(){for(const m of owned)m.dispose();owned.length=0;}
 };
}
