import * as T from './vendor/three.module.js';

// Height of the lower fringe over the forehead in the original bind pose.
export const STUDENT_FRINGE_Y=Object.freeze({boy:1.555,girl:1.554,ponytail:1.448,glasses:1.555});

// Eye dimensions are measured in the authored bind pose, before gameplay scaling.
export const STUDENT_EYE_REGIONS = Object.freeze({
 boy: [
  {center:[-.108,1.443,.213], radius:[.082,.075], front:[.232,.273]},
  {center:[ .104,1.443,.213], radius:[.082,.075], front:[.232,.273]}
 ],
 girl: [
  {center:[-.105,1.442,.188], radius:[.078,.072], front:[.202,.242]},
  {center:[ .103,1.442,.191], radius:[.078,.072], front:[.204,.244]}
 ],
 ponytail: [
  {center:[-.106,1.382,.162], radius:[.074,.068], front:[.173,.213]},
  {center:[ .101,1.382,.163], radius:[.074,.068], front:[.173,.213]}
 ]
});
const smooth=(a,b,x)=>{const t=T.MathUtils.clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);};
export function eyeSurfaceWeight(point,region){
 const [x,y]=region.center,[rx,ry]=region.radius;
 const r=Math.hypot((point.x-x)/rx,(point.y-y)/ry);
 return (1-smooth(.78,1.10,r))*smooth(...region.front,point.z);
}
const geometryCache=new WeakMap();
// Sclera curvature measured on the ring 24–50 mm around each old pupil,
// excluding the raised black mesh. z = a + bx + cy + dx² + exy + fy²,
// where x/y are offsets from the old pupil divided by 50 mm. Only the small
// old pupil cap is repaired; the outside eye silhouette and UV atlas stay intact.
const SCLERA_PATCHES={
 boy:[[-.108,1.427,[.2822579514,.0000388158,-.0002413579,-.0146130331,.0002103991,-.0147186454]],
      [.103,1.428,[.2820567285,-.0011893837,-.0009193112,-.0143577315,-.0003606693,-.0144745694]]],
 girl:[[-.102,1.434,[.2498868218,.0038492490,-.0014707851,-.0129853674,-.0003089654,-.0134635139]],
       [.095,1.435,[.2528206396,-.0039233651,-.0021115136,-.0138677735,.0001339006,-.0136287255]]],
 ponytail:[[-.102,1.371,[.2220822585,.0103657331,.0004752270,-.0105302385,-.0005955867,-.0123597565]],
           [.094,1.370,[.2222629082,-.0095294672,.0009520317,-.0100726589,.0002528328,-.0122947233]]]
};
function repairPupilCaps(geometry,restFromLocal,variant){
 const position=geometry.attributes.position,normal=geometry.attributes.normal;
 const localFromRest=restFromLocal.clone().invert(),point=new T.Vector3(),n=new T.Vector3();
 const normalToLocal=new T.Matrix3().getNormalMatrix(localFromRest);
 for(let i=0;i<position.count;i++){
  point.fromBufferAttribute(position,i).applyMatrix4(restFromLocal);
  for(const [e,[cx,cy,a]] of SCLERA_PATCHES[variant].entries()){
   const dx=point.x-cx,dy=point.y-cy,d=Math.hypot(dx,dy);
   if(d>=.027||point.z<STUDENT_EYE_REGIONS[variant][e].front[1]-.012)continue;
   const x=dx/.05,y=dy/.05,w=1-smooth(.019,.027,d);
   const z=a[0]+a[1]*x+a[2]*y+a[3]*x*x+a[4]*x*y+a[5]*y*y;
   point.z=T.MathUtils.lerp(point.z,z,w);point.applyMatrix4(localFromRest);
   position.setXYZ(i,point.x,point.y,point.z);
   if(normal){
    n.set(-(a[1]+2*a[3]*x+a[4]*y)/.05,-(a[2]+a[4]*x+2*a[5]*y)/.05,1).applyMatrix3(normalToLocal).normalize();
    n.lerp(new T.Vector3().fromBufferAttribute(normal,i),1-w).normalize();
    normal.setXYZ(i,n.x,n.y,n.z);
   }
   break;
  }
 }
 position.needsUpdate=true;if(normal)normal.needsUpdate=true;
 geometry.computeBoundingBox();geometry.computeBoundingSphere();
}
// Fit the original white, its coloured rim and the cheek immediately around
// it together. Leaving the rim at scan size produces a second outline when
// the head turns. Relative sizes were compared at equal head width in play.
// Apertures and pigment offsets share the model's bind-space units. The
// bob has rounder whites and a lower resting gaze than the brown ponytail.
const eyeFit={
 boy:{
  rx:.083,ry:.074,rz:.051,inset:.003,outset:.012,
  ink:0x211a16,fringeShelter:.18,
  pupilOutset:-.0030,pupilRadius:.0115,pupilDepth:.027,gazeX:-.002,gazeY:-.001,lookX:0,lookY:0
 },
 girl:{
  rx:.070,ry:.071,rz:.046,inset:.002,outset:.005,
  ink:0x261c18,fringeShelter:.88,
  pupilOutset:-.004,pupilRadius:.0131,pupilDepth:.024,gazeX:.001,gazeY:-.003,lookX:.007,lookY:.009
 },
 ponytail:{
  rx:.071,ry:.066,rz:.044,inset:.002,outset:.006,
  ink:0x241915,fringeShelter:.45,
  pupilOutset:-.004,pupilRadius:.0123,pupilDepth:.021,gazeX:-.001,gazeY:.001,lookX:.030,lookY:.018
 }
};
function fittedEyeX(variant,side,x){
 const shift=eyeFit[variant].outset??0;
 return x+(side?shift:-shift);
}
function shapeSclera(geometry,points,restFromLocal,variant,weights){
 const positions=geometry.attributes.position,normal=geometry.attributes.normal,ao=geometry.attributes.campusOcclusion;
 const inverse=restFromLocal.clone().invert(),toRest=new T.Matrix3().getNormalMatrix(restFromLocal),toLocal=new T.Matrix3().getNormalMatrix(inverse);
 const [bobStart,bobEnd]=geometry.userData.bobVertexRange||[0,0];
 const {rx,ry,rz,inset}=eyeFit[variant],fitted=new T.Vector3(),direction=new T.Vector3();
 const fittedX=SCLERA_PATCHES[variant].map(([x],side)=>fittedEyeX(variant,side,x));
 const n=new T.Vector3(),bulbNormal=new T.Vector3(),cheekNormal=new T.Vector3();
 for(let i=0;i<points.length;i++){
  if(i>=bobStart&&i<bobEnd)continue;
  const p=points[i],side=Number(p.x>0),[cx,cy,cap]=SCLERA_PATCHES[variant][side];
  const cz=cap[0]-.087;
  direction.set((p.x-cx)/.092,(p.y-cy)/.086,(p.z-cz)/.087);
  const ring=Math.hypot(direction.x,direction.y);
  const weight=(1-smooth(1.12,1.56,ring))*smooth(cz-.084,cz-.044,p.z)*smooth(.002,.019,Math.abs(p.x));
  if(weight<=0)continue;
  weights[2*i+side]=Math.max(weights[2*i+side],weight);
  // The authored globe carries the pupil, atlas and animation. Ease small
  // bumps onto its fitted curvature before scaling the complete socket.
  const length=direction.length();
  const surface=smooth(.70,.89,length)*(1-smooth(1.12,1.31,length))*smooth(cz-.052,cz-.020,p.z);
  const exposed=surface*smooth(cz-.012,cz+.019,p.z);
  const radiusScale=1+T.MathUtils.clamp(1/Math.max(length,.001)-1,-.13,.13)*surface;
  fitted.set(fittedX[side]+direction.x*rx*radiusScale,cy+direction.y*ry*radiusScale,cz-inset+direction.z*rz*radiusScale);
  fitted.lerp(p,1-weight).applyMatrix4(inverse);
  positions.setXYZ(i,fitted.x,fitted.y,fitted.z);
  if(normal){
   n.fromBufferAttribute(normal,i).applyMatrix3(toRest);
   n.set(n.x/(1+weight*(rx/.092-1)),n.y/(1+weight*(ry/.086-1)),n.z/(1+weight*(rz/.087-1))).normalize();
   cheekNormal.set(4.8*p.x,3.2*(p.y-cy),1).normalize();
   n.lerp(cheekNormal,.83*weight*(1-exposed));
   bulbNormal.set(direction.x/rx,direction.y/ry,direction.z/rz).normalize();
   n.lerp(bulbNormal,.94*weight*exposed).applyMatrix3(toLocal).normalize();
   normal.setXYZ(i,n.x,n.y,n.z);
  }
  if(ao)ao.setX(i,ao.getX(i)*(1-weight*(.60+.33*exposed)));
 }
 // The scanned bridge has its own baked occlusion. Match the swatch of
 // the forehead patch so the animated fringe can shade both continuously.
 if(variant==='girl'&&ao){
  for(let i=0;i<bobStart;i++){
   fitted.fromBufferAttribute(positions,i).applyMatrix4(restFromLocal);
   const skin=smooth(1.449,1.481,fitted.y)*(1-smooth(1.557,1.59,fitted.y))*
    smooth(.094,.127,fitted.z)*(1-smooth(.156,.191,Math.abs(fitted.x)));
   if(skin>0)ao.setX(i,T.MathUtils.lerp(ao.getX(i),.043,skin));
  }
 }
 positions.needsUpdate=true;if(normal)normal.needsUpdate=true;
 geometry.computeBoundingBox();geometry.computeBoundingSphere();
}
// Reuse the authored eye surface for the corneal optics.
// The rest of the head stays in the normal opaque pass. Shared positions,
// skinning and UVs keep the material boundary welded even while the head turns.
function prepareEyeShell(source,restFromLocal,variant){
 const regions=STUDENT_EYE_REGIONS[variant],body=source.clone();
 repairPupilCaps(body,restFromLocal,variant);
 const pos=body.attributes.position,weights=new Float32Array(pos.count*2),p=new T.Vector3();
 const points=Array.from({length:pos.count},(_,i)=>p.fromBufferAttribute(pos,i).applyMatrix4(restFromLocal).clone());
 for(let i=0;i<points.length;i++)for(let e=0;e<2;e++)weights[i*2+e]=eyeSurfaceWeight(points[i],regions[e]);
 shapeSclera(body,points,restFromLocal,variant,weights);
 body.setAttribute('studentEyeWeights',new T.BufferAttribute(weights,2));
 const outer=[],opaque=[],idx=body.index.array;
 const [bobStart,bobEnd]=source.userData.bobVertexRange||[0,0];
 const rim=(v,r)=>Math.hypot((v.x-r.center[0])/r.radius[0],(v.y-r.center[1])/r.radius[1])<1.68&&v.z>r.center[2]-.132;
 for(let i=0;i<idx.length;i+=3){
  const a=idx[i],b=idx[i+1],c=idx[i+2];
  if(a>=bobStart&&a<bobEnd){opaque.push(a,b,c);continue;}
  const eyeFace=regions.some(r=>[a,b,c].some(v=>rim(points[v],r)))||
    regions.some(r=>eyeSurfaceWeight(p.copy(points[a]).add(points[b]).add(points[c]).multiplyScalar(1/3),r)>0);
  (eyeFace?outer:opaque).push(a,b,c);
 }
 if(!outer.length){body.dispose();return null;}
 const shell=new T.BufferGeometry();
 for(const [name,attribute] of Object.entries(body.attributes))shell.setAttribute(name,attribute);
 shell.setIndex(outer);body.setIndex(opaque);
 return {body,shell,count:new Set(outer).size,refs:0};
}
function eyeShellMaterial(source,variant,rest,optics){
 const {fringeShelter}=eyeFit[variant];
 const mat=source.clone();mat.name='student-milky-eye-wall';mat.transparent=false;
 // The shell includes adjacent skin triangles. Writing depth keeps the far eye
 // and skin behind the near sclera when their silhouettes overlap.
 mat.depthWrite=true;mat.side=T.FrontSide;mat.userData.opticalShell=true;
 mat.onBeforeCompile=function(shader,renderer){
  source.onBeforeCompile.call(this,shader,renderer);
  Object.assign(shader.uniforms,optics);
  shader.uniforms.eyeRestFromLocal={value:rest};
  // The UV islands continue down the sides of the scanned sockets. Their
  // outer ends sit behind the equator and belong to the cheek, seen side-on.
  const seam=SCLERA_PATCHES[variant].map(([, ,cap])=>cap[0]-.087-eyeFit[variant].inset);
  shader.uniforms.eyeJoin={value:new T.Vector2(...seam)};
  const {rx,ry,rz}=eyeFit[variant];
  shader.uniforms.eyeDepth={value:rz};
  for(const [i,[x,y]] of SCLERA_PATCHES[variant].entries()){
   shader.uniforms['eyeSocket'+i]={value:new T.Vector4(fittedEyeX(variant,i,x),y,rx,ry)};
  }
  shader.vertexShader='uniform mat4 eyeRestFromLocal; varying vec3 eyeRest;\n'+shader.vertexShader;
  shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\neyeRest=(eyeRestFromLocal*vec4(position,1.)).xyz;');
  shader.fragmentShader=`varying vec3 eyeRest;
   uniform vec4 eyeBall0,eyeBall1; uniform vec3 pupilColor;
   uniform vec3 eyeViewer; uniform vec2 eyeGaze;
   uniform vec4 eyeSocket0,eyeSocket1;
   uniform vec2 eyeJoin;
   uniform float eyeDepth;
   // A fixed, shallow pigment disc is visible through an opening in the
   // face. The thickness gives the dot its rounded outline at three quarters.
   float pupilCoverage(vec4 pupil,vec3 surface){
    vec3 ray=normalize(surface-eyeViewer);
    vec3 axisScale=vec3(1.,1.,1./.64);
    vec3 offset=(pupil.xyz-surface)*axisScale;
    vec3 direction=normalize(ray*axisScale);
    float travel=dot(offset,direction);
    float distanceToInk=length(offset-direction*travel);
    float aa=max(fwidth(distanceToInk)*.65,.00045);
    float disc=1.-smoothstep(pupil.w-aa,pupil.w+aa,distanceToInk);
    return disc*step(0.,travel)*smoothstep(.10,.30,-ray.z);
   }
   `+shader.fragmentShader;
  shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
   float eyeFinish=0.,eyeHeight=0.,socketContact=0.;
   vec3 eyeGradient=vec3(0.,0.,1.);
   {
   bool left=eyeRest.x<0.;
   vec4 socket=left?eyeSocket0:eyeSocket1;
   float join=left?eyeJoin.x:eyeJoin.y;
   vec2 xy=(eyeRest.xy-socket.xy)/socket.zw;
   float r=length(xy);
   // Intersect the reshaped eye with a lid plane. One continuous edge on
   // the skin replaces the irregular border baked into the scanned atlas.
   float lid=join+eyeDepth*(.15+.08*xy.y*xy.y-.15*sign(socket.x)*xy.x);
   // Stay inside the curved cap on both UV islands. Use the same
   // ellipse for the edge and light gradient, including its side view.
   float edge=min((.954-r)*min(socket.z,socket.w),eyeRest.z-lid+.002);
   eyeGradient=vec3(xy*(eyeDepth/socket.zw),sqrt(max(.055,1.-dot(xy,xy))));
   float feather=max(fwidth(edge)*.70,.0012);
   vec3 pigment=diffuseColor.rgb;
   float hair=(1.-smoothstep(.045,.19,max(pigment.r,pigment.g)))*smoothstep(.50,.82,xy.y);
   float sclera=smoothstep(-feather,feather,edge)*(1.-hair);
   float atlasWhite=(1.-smoothstep(.085,.235,pigment.r-pigment.b))*smoothstep(.13,.39,min(pigment.g,pigment.b));
   float oldPatch=(1.-smoothstep(1.22,1.60,r))*smoothstep(join-.100,join-.078,eyeRest.z);
   vec3 skin=mix(vec3(.905,.470,.255),vec3(.958,.566,.336),smoothstep(1.21,1.48,eyeRest.y));
   // The scanned rim contains isolated dark texels as well as pale ones.
   // Behind the new aperture this entire short side wall is cheek.
   float socketWall=(1.-smoothstep(1.04,1.21,r))*smoothstep(join-.060,join-.032,eyeRest.z)*(1.-hair);
   diffuseColor.rgb=mix(diffuseColor.rgb,skin,max(socketWall,atlasWhite*oldPatch)*(1.-sclera));
   eyeHeight=clamp(xy.y,-1.,1.);
   vec3 ivory=mix(vec3(.943,.861,.797),vec3(.998,.980,.951),smoothstep(-.90,.70,eyeHeight));
   diffuseColor.rgb=mix(diffuseColor.rgb,ivory,sclera);
   // A globe shelters the cheek below it. Let that shadow fade into the
   // skin outside the white instead of outlining the entire eye.
   float underEye=length(xy+vec2(0.,.083));
   socketContact=(1.-sclera)*(1.-hair)*(1.-smoothstep(.88,1.155,underEye))*
                 smoothstep(join-.088,join-.04,eyeRest.z)*(1.-smoothstep(-.70,.51,xy.y));
   vec4 pupil=left?eyeBall0:eyeBall1;
   pupil.xy+=eyeGaze;
   float pupilMask=pupilCoverage(pupil,eyeRest)*sclera;
   diffuseColor.rgb=mix(diffuseColor.rgb,pupilColor,pupilMask);
   eyeFinish=sclera*(1.-pupilMask);
   }
  `);
  // The photographed whites have a warm, broad underside. The blue cloth
  // lighting produces a steely crescent here. Use the map sun and its shadow
  // for the whites, with local skin bounce and shelter under long bangs.
  shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
   #if defined(CAMPUS_DAY_LIGHT) && defined(CAMPUS_SCENE_DAYLIGHT)
    // Preserve the same incident light as the cheek. A matte shoulder
    // rolls off bright whites without painting over the pupils or eyelids.
    {
    float exposure=max(outgoingLight.r,max(outgoingLight.g,outgoingLight.b));
    float softWhite=1./(1.+.34*max(0.,exposure-.70));
    float fringe=1.-smoothstep(.015,.163,abs(eyeRest.y-${STUDENT_FRINGE_Y[variant].toFixed(3)}));
    float browShade=fringe*smoothstep(-.62,.86,eyeHeight)*${fringeShelter.toFixed(2)};
    vec3 reflected=mix(vec3(1.,.951,.916),vec3(1.),smoothstep(-.80,.40,eyeHeight));
    // Scatter the light that reaches the eye over its small round cap.
    // The same scene irradiance tints it indoors and outside. Keep the
    // iris and closed lid out of the diffuse white.
    vec3 pearl=outgoingLight*softWhite*reflected;
    vec3 returnLight=vec3(1.,.981,.996)*campusHemisphereTint(.61)
                     *(1.01+.17*sunVisibility)*mix(.84,1.,smoothstep(-1.,.31,eyeHeight));
    // Broad diffuse whites with a narrow falloff under the fringe.
    // Restrict the transition to the perimeter so the surface never
    // reads as a small glowing lamp in side light.
    float edgeShade=1.-smoothstep(.22,.83,eyeGradient.z);
    pearl=mix(pearl,returnLight,.58)*(1.-.19*browShade-.061*edgeShade);
    outgoingLight=mix(outgoingLight,pearl,eyeFinish*(1.-faceClosed)*(1.-faceInk));
    }
   #elif defined(CAMPUS_DAY_LIGHT)
    float exposedWhite=eyeFinish*smoothstep(.53,.82,min(diffuseColor.b,diffuseColor.g));
    if(exposedWhite>0.){
     float up=smoothstep(-.86,.65,eyeHeight);
     float towardsSun=smoothstep(-1.,.95,dot(normal,mat3(viewMatrix)*campusActorSunDir));
     vec3 litWhite=mix(vec3(.996,.866,.795),vec3(1.042,1.025,1.002),.58*up+.42*towardsSun);
     // Shade under a desk or behind a classmate still receives open sky.
     // Skin bounce colours the sunlit part under the fringe, only once.
     vec3 shade=vec3(1.020,.950,.902)*(.92+.28*skyShare)*(.94+.06*up);
     float fringeDistance=abs(eyeRest.y-${STUDENT_FRINGE_Y[variant].toFixed(3)});
     float shelter=(1.-smoothstep(.015,.163,fringeDistance))*(.40+.60*up)*${fringeShelter.toFixed(2)};
     vec3 light=mix(shade*campusHemisphereTint(up),litWhite*mix(campusHemisphereTint(up),daySunTint,1.-skyShare),sunVisibility);
     vec3 matte=diffuseColor.rgb*light*mix(vec3(1.),vec3(.96,.845,.730),shelter);
     outgoingLight=mix(outgoingLight,matte,.95*exposedWhite);
    }
   #endif
   #include <opaque_fragment>`);
 };
 mat.customProgramCacheKey=()=>source.customProgramCacheKey()+'-eye-aperture285-'+variant;
 return mat;
}
// Bind-space centres share the head pose with the scanned whites.
function createInteriors(head,variant){
 const geometry=new T.SphereGeometry(1,12,8);
 const material=new T.MeshBasicMaterial({color:eyeFit[variant].ink,toneMapped:false,fog:false});
 const eyes=new T.InstancedMesh(geometry,material,2);eyes.name='student-eye-interiors';
 eyes.userData.characterSurface=true;eyes.frustumCulled=false;eyes.matrixAutoUpdate=false;
 eyes.matrix.copy(head.matrixWorld).invert();head.add(eyes);
 const optics={eyeViewer:{value:new T.Vector3()},pupilColor:{value:material.color},eyeBall0:{value:new T.Vector4()},eyeBall1:{value:new T.Vector4()}};
 const transform=new T.Matrix4();
 const {rz,inset,pupilRadius,pupilOutset,pupilDepth,gazeX,gazeY}=eyeFit[variant];
 for(const [i,[cx,cy,profile]] of SCLERA_PATCHES[variant].entries()){
  const x=fittedEyeX(variant,i,cx)+(i?1:-1)*pupilOutset+gazeX;
  const y=cy+gazeY;
  const z=profile[0]-.087-inset+rz-pupilDepth;
  transform.makeScale(pupilRadius,pupilRadius,pupilRadius).setPosition(x,y,z);
  eyes.setMatrixAt(i,transform);optics['eyeBall'+i].value.set(x,y,z,pupilRadius);
 }
 eyes.visible=false;eyes.instanceMatrix.needsUpdate=true;
 const eyeCenter=new T.Vector3();
 eyeCenter.set((optics.eyeBall0.value.x+optics.eyeBall1.value.x)*.5,
  (optics.eyeBall0.value.y+optics.eyeBall1.value.y)*.5,(optics.eyeBall0.value.z+optics.eyeBall1.value.z)*.5);
 return {optics,directionTo(target,result){
  return eyes.worldToLocal(result.copy(target)).sub(eyeCenter).normalize();
 },updateViewer(camera){
  eyes.worldToLocal(optics.eyeViewer.value.setFromMatrixPosition(camera.matrixWorld));
 },dispose(){eyes.removeFromParent();eyes.dispose();geometry.dispose();material.dispose();}};
}

export function createStudentEyes(model,{variant='boy',enabled=true}={}){
 const regions=enabled&&STUDENT_EYE_REGIONS[variant],entries=[];let disposed=false;
 if(!regions)return {dispose(){},diagnostics:()=>({enabled:false,reason:variant==='glasses'?'opaque-original-lenses':'unsupported-legacy-model',fixed:true,vertices:0})};
 const gaze={value:new T.Vector2()},fit=eyeFit[variant],focusDirection=new T.Vector3();
 model.updateWorldMatrix(true,true);
 const targets=[];model.traverse(mesh=>{if(mesh.isSkinnedMesh)targets.push(mesh);});
 for(const mesh of targets){
  const source=mesh.geometry,rest=mesh.matrixWorld.clone(),key=variant+':'+rest.elements.join(',');
  let cache=geometryCache.get(source);if(!cache){cache=new Map();geometryCache.set(source,cache);}
  let part=cache.get(key);if(!part){part=prepareEyeShell(source,rest,variant);if(!part)continue;cache.set(key,part);}
  const head=mesh.skeleton.bones.find(b=>/Head$/.test(b.name));
  const interiors=createInteriors(head,variant);
  const material=eyeShellMaterial(mesh.material,variant,rest,{...interiors.optics,eyeGaze:gaze});
  const shell=new T.SkinnedMesh(part.shell,material);shell.name='student-sclera-shell';
  shell.onBeforeRender=(_renderer,_scene,camera)=>interiors.updateViewer(camera);
  shell.bindMode=mesh.bindMode;shell.bind(mesh.skeleton,mesh.bindMatrix);
  shell.frustumCulled=false;shell.castShadow=mesh.castShadow;shell.userData.characterSurface=true;
  mesh.add(shell);mesh.geometry=part.body;part.refs++;
  entries.push({mesh,source,cache,key,part,shell,material,interiors});
 }
 return {
  // Both pupils use the direction the character is actually looking in.
  // A spectator moving around a stationary head never changes this offset.
  setGaze(yaw,pitch,target=null){
   gaze.value.set(fit.lookX*Math.sin(yaw),-fit.lookY*Math.sin(pitch));
   if(!target||!entries.length)return;
   // Resolve the point on the actual paper in the posed head's coordinates.
   // Both pupils take the same displacement; the spectator never enters here.
   const ray=entries[0].interiors.directionTo(target,focusDirection);
   const attention=(1-T.MathUtils.smoothstep(Math.abs(yaw),.20,.67))*T.MathUtils.smoothstep(ray.z,.02,.38);
   gaze.value.x=T.MathUtils.lerp(gaze.value.x,ray.x*fit.rx*.55,attention);
   gaze.value.y=T.MathUtils.lerp(gaze.value.y,ray.y*fit.ry*.49,attention);
  },
  diagnostics:()=>({enabled:!!entries.length,fixed:true,vertices:entries.reduce((n,e)=>n+e.part.count,0),geometry:'matte-inset-pupil'}),
  dispose(){if(disposed)return;disposed=true;for(const e of entries){
   e.interiors.dispose();e.mesh.geometry=e.source;e.shell.removeFromParent();e.material.dispose();
   if(--e.part.refs===0){e.part.body.dispose();e.part.shell.dispose();e.cache.delete(e.key);}
  }entries.length=0;}
 };
}
