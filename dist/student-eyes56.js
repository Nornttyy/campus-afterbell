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
const eyeFit={
 boy:{rx:.0845,ry:.0818,rz:.066,inset:.003,outset:.010,pupilOutset:-.0032,pupilRadius:.0132,pupilRecess:.060},
 girl:{rx:.085,ry:.076,rz:.073,inset:.002,pupilOutset:0,pupilRadius:.0164,pupilRecess:.055},
 ponytail:{rx:.083,ry:.074,rz:.071,inset:.002,pupilOutset:.0037,pupilRadius:.0201,pupilRecess:.0535}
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
 const regions=STUDENT_EYE_REGIONS[variant];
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
  const {rx,ry}=eyeFit[variant];
  for(const [i,r] of regions.entries()){
   const [x,y]=SCLERA_PATCHES[variant][i];
   shader.uniforms['eyeSocket'+i]={value:new T.Vector4(fittedEyeX(variant,i,x),y,rx,ry)};
   shader.uniforms['eyeArea'+i]={value:new T.Vector4(fittedEyeX(variant,i,r.center[0]),r.center[1],...r.radius)};
   shader.uniforms['eyeFront'+i]={value:new T.Vector2(...r.front)};
  }
  shader.vertexShader='uniform mat4 eyeRestFromLocal; varying vec3 eyeRest,eyeView;\n'+shader.vertexShader;
  shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\neyeRest=(eyeRestFromLocal*vec4(position,1.)).xyz;');
  shader.vertexShader=shader.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\neyeView=mvPosition.xyz;');
  shader.fragmentShader=`varying vec3 eyeRest,eyeView;
   uniform mat4 eyeBindFromView;
   uniform vec4 eyeBall0,eyeBall1; uniform vec3 pupilColor;
   // Sample the fixed sphere through the cornea. The refracted side view
   // must use the sphere at its actual depth, even when skin lies behind it.
   float pupilCoverage(vec4 sphere,vec3 origin,vec3 incident){
    // In the recorded turns the near pupil stays near the middle while the
    // far white narrows. Fit the ray through the fixed, recessed pupil.
    float facing=-incident.z;
    // In the last part of a turn the remaining dot crosses the leading
    // edge of the white. Let that rim clip the dot before the back view.
    float ratio=mix(.58,.92,smoothstep(.105,.34,facing));
    vec3 direction=refract(incident,vec3(0.,0.,1.),ratio);
    vec3 offset=sphere.xyz-origin;
    float t=dot(offset,direction);
    vec3 closest=offset-direction*t;
    float d=length(closest);
    float aa=max(fwidth(d)*.68,sphere.w*.085);
    float disc=1.-smoothstep(sphere.w-aa,sphere.w+aa,d);
    // At grazing yaw the bridge covers the far pupil from its inner edge.
    // The near pupil remains visible alone until its own white turns away.
    float side=sign(sphere.x);
    float rim=sphere.w*mix(1.25,-1.25,smoothstep(.90,.975,incident.x*side));
    float visible=1.-smoothstep(rim-aa,rim+aa,closest.x*side);
    return disc*visible*step(0.,t)*smoothstep(.015,.095,facing);
   }
   uniform vec4 eyeArea0,eyeArea1; uniform vec2 eyeFront0,eyeFront1,eyeJoin;
   uniform vec4 eyeSocket0,eyeSocket1;
   `+shader.fragmentShader;
  shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
   float eyeFinish=0.,eyeHeight=0.,eyeContact=0.,socketContact=0.;
   {
   // The skin and the projecting whites meet in the source atlas. Recolour
   // the white texels on that surface, preserving the same edge from every
   // angle. Only the old painted pupil at the centre needs a pigment repair.
   vec4 area=eyeRest.x<0.?eyeArea0:eyeArea1;
   vec2 front=eyeRest.x<0.?eyeFront0:eyeFront1;
   vec2 offset=(eyeRest.xy-area.xy)/area.zw;
   float radius=length(offset);
   vec3 pigment=diffuseColor.rgb;
   float ivory=(1.-smoothstep(.085,.235,pigment.r-pigment.b))*
               smoothstep(.12,.43,min(pigment.r,min(pigment.g,pigment.b)));
   float repair=(1.-smoothstep(.38,.56,radius))*smoothstep(front.x-.005,front.x+.010,eyeRest.z);
   float rim=(1.-smoothstep(1.31,1.59,radius))*smoothstep(front.x-.139,front.x-.112,eyeRest.z);
   float lidHeight=clamp((eyeRest.y-area.y+.014)/area.w,-1.,1.);
   float seam=(eyeRest.x<0.?eyeJoin.x:eyeJoin.y)-.009+.018*lidHeight*lidHeight;
   float aa=max(fwidth(eyeRest.z)*.66,.0016);
   float globe=smoothstep(seam-aa,seam+aa,eyeRest.z);
   float nativeWhite=ivory*rim;
   float sclera=max(repair,nativeWhite*globe);
   vec3 skin=mix(vec3(.905,.470,.255),vec3(.958,.566,.336),smoothstep(1.21,1.48,eyeRest.y));
   // Cover the light antialiased edge as well as the ivory centre of the
   // stale UV patch. The dark sideburns and fringe keep their pigment.
   float cheek=rim*smoothstep(.105,.26,max(pigment.g,pigment.b))*(1.-globe);
   diffuseColor.rgb=mix(diffuseColor.rgb,skin,cheek);
   vec3 ivoryColor=mix(vec3(.936,.900,.881),vec3(.995,.982,.967),smoothstep(-.90,.65,offset.y));
   diffuseColor.rgb=mix(diffuseColor.rgb,ivoryColor,sclera);
   // Contact belongs to bare skin at the equator of the fitted eye. Carry
   // it past the cheek pigment repair so that repair cannot erase the rim.
   vec4 socket=eyeRest.x<0.?eyeSocket0:eyeSocket1;
   vec2 eyeXY=(eyeRest.xy-socket.xy)/socket.zw;
   float ring=length(eyeXY);
   socketContact=(1.-sclera)*(1.-smoothstep(.94,1.145,ring))*smoothstep(.66,.90,ring)*
                 smoothstep(seam-.079,seam-.025,eyeRest.z)*(.68+.32*smoothstep(-.7,.7,eyeXY.y));
   ${variant==='boy'?`
   // A narrow fold of skin sits just outside each white in the frontal view.
   // Shade the socket in bind space so it stays on the face as the head turns.
   float skinFold=1.-smoothstep(.02,.17,abs(ring-1.));
   skinFold*=(1.-sclera)*smoothstep(seam-.074,seam-.030,eyeRest.z)*smoothstep(.09,.23,pigment.g);
   diffuseColor.rgb*=mix(vec3(1.),vec3(.58,.43,.36),skinFold);
   `:''}
   vec3 origin=(eyeBindFromView*vec4(eyeView,1.)).xyz;
   vec3 ray=normalize(mat3(eyeBindFromView)*(isOrthographic?vec3(0.,0.,-1.):normalize(eyeView)));
   vec4 pupil=abs(eyeRest.x-eyeArea0.x)<abs(eyeRest.x-eyeArea1.x)?eyeBall0:eyeBall1;
   float pupilMask=pupilCoverage(pupil,origin,ray)*sclera;
   diffuseColor.rgb=mix(diffuseColor.rgb,pupilColor,pupilMask);
   eyeFinish=sclera*(1.-pupilMask);eyeHeight=lidHeight;
   eyeContact=(1.-smoothstep(.0015,.0215,eyeRest.z-seam))*(.67-.33*lidHeight);
   }
  `);
  // The photographed whites have a warm, broad underside. The blue cloth
  // lighting produces a steely crescent here. Use the map sun and its shadow
  // for the whites, with local skin bounce and shelter under long bangs.
  shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
   #ifdef CAMPUS_DAY_LIGHT
    float exposedWhite=eyeFinish*smoothstep(.53,.82,min(diffuseColor.b,diffuseColor.g));
    if(exposedWhite>0.){
     float up=smoothstep(-.86,.65,eyeHeight);
     float towardsSun=smoothstep(-1.,.95,dot(normal,mat3(viewMatrix)*campusActorSunDir));
     vec3 litWhite=mix(vec3(.765,.627,.549),vec3(1.099,1.043,1.014),.58*up+.42*towardsSun);
     // Shade under a desk or behind a classmate still receives open sky.
     // Skin bounce colours the sunlit part under the fringe, only once.
     vec3 shade=vec3(.91,.875,.83)*(.86+.28*skyShare)*(.94+.06*up);
     float fringeDistance=abs(eyeRest.y-${STUDENT_FRINGE_Y[variant].toFixed(3)});
     float shelter=(1.-smoothstep(.005,.113,fringeDistance))*smoothstep(.08,.80,eyeHeight);
     litWhite*=mix(vec3(1.),vec3(.92,.82,.70),shelter);
     vec3 light=mix(shade*campusHemisphereTint(up),litWhite*mix(campusHemisphereTint(up),daySunTint,1.-skyShare),sunVisibility);
     vec3 matte=diffuseColor.rgb*light;
     matte*=mix(vec3(1.),vec3(.865,.79,.72),eyeContact);
     outgoingLight=mix(outgoingLight,matte,.95*exposedWhite);
    }
   #endif
   #include <opaque_fragment>`);
 };
 mat.customProgramCacheKey=()=>source.customProgramCacheKey()+'-matte-eye258-'+variant;
 return mat;
}
// The pupils sit at the rear of the eye sockets. Their actual mesh centres
// drive the optical mask, so a turn of either the head or the camera produces
// parallax without moving a dot on the white surface.
function createInteriors(head,variant){
 const boy=variant==='boy';
 const geometry=new T.SphereGeometry(1,12,8);
 const material=new T.MeshBasicMaterial({color:boy?0x211a16:0x2b221e,toneMapped:false,fog:false});
 const eyes=new T.InstancedMesh(geometry,material,2);eyes.name='student-eye-interiors';
 eyes.userData.characterSurface=true;eyes.frustumCulled=false;eyes.matrixAutoUpdate=false;
 eyes.matrix.copy(head.matrixWorld).invert();head.add(eyes);
 const optics={pupilColor:{value:material.color},eyeBindFromView:{value:new T.Matrix4()},eyeBall0:{value:new T.Vector4()},eyeBall1:{value:new T.Vector4()}};
 const transform=new T.Matrix4();
 const {rz,inset,pupilRadius,pupilRecess,pupilOutset}=eyeFit[variant];
 for(const [i,[cx,cy,profile]] of SCLERA_PATCHES[variant].entries()){
  // In the boy's straight-on, resting gaze the dots sit just inside the
  // centres of the whites. Keep those centres fixed in the head's bind pose.
  const x=fittedEyeX(variant,i,cx)+(i?1:-1)*pupilOutset;
  const y=cy+(boy?.001:.003);
  // Keep the front of the dark sphere recessed even on the larger pupils.
  const whiteTip=profile[0]-.087-inset+rz,z=whiteTip-pupilRecess-pupilRadius;
  transform.makeScale(pupilRadius,pupilRadius,pupilRadius).setPosition(x,y,z);
  eyes.setMatrixAt(i,transform);optics['eyeBall'+i].value.set(x,y,z,pupilRadius);
 }
 eyes.visible=false;eyes.instanceMatrix.needsUpdate=true;
 return {optics,beforeDraw(camera){
  optics.eyeBindFromView.value.copy(eyes.matrixWorld).invert().multiply(camera.matrixWorld);
 },dispose(){eyes.removeFromParent();eyes.dispose();geometry.dispose();material.dispose();}};
}

export function createStudentEyes(model,{variant='boy',enabled=true}={}){
 const regions=enabled&&STUDENT_EYE_REGIONS[variant],entries=[];let disposed=false;
 if(!regions)return {dispose(){},diagnostics:()=>({enabled:false,reason:variant==='glasses'?'opaque-original-lenses':'unsupported-legacy-model',fixed:true,vertices:0})};
 model.updateWorldMatrix(true,true);
 const targets=[];model.traverse(mesh=>{if(mesh.isSkinnedMesh)targets.push(mesh);});
 for(const mesh of targets){
  const source=mesh.geometry,rest=mesh.matrixWorld.clone(),key=variant+':'+rest.elements.join(',');
  let cache=geometryCache.get(source);if(!cache){cache=new Map();geometryCache.set(source,cache);}
  let part=cache.get(key);if(!part){part=prepareEyeShell(source,rest,variant);if(!part)continue;cache.set(key,part);}
  const head=mesh.skeleton.bones.find(b=>/Head$/.test(b.name));
  const interiors=createInteriors(head,variant),material=eyeShellMaterial(mesh.material,variant,rest,interiors.optics);
  const shell=new T.SkinnedMesh(part.shell,material);shell.name='student-sclera-shell';
  shell.bindMode=mesh.bindMode;shell.bind(mesh.skeleton,mesh.bindMatrix);
  shell.frustumCulled=false;shell.castShadow=mesh.castShadow;shell.userData.characterSurface=true;
  shell.onBeforeRender=(_renderer,_scene,camera)=>interiors.beforeDraw(camera);
  mesh.add(shell);mesh.geometry=part.body;part.refs++;
  entries.push({mesh,source,cache,key,part,shell,material,interiors});
 }
 return {
  diagnostics:()=>({enabled:!!entries.length,fixed:true,vertices:entries.reduce((n,e)=>n+e.part.count,0),geometry:'two-inner-spheres-behind-milky-sclera'}),
  dispose(){if(disposed)return;disposed=true;for(const e of entries){
   e.interiors.dispose();e.mesh.geometry=e.source;e.shell.removeFromParent();e.material.dispose();
   if(--e.part.refs===0){e.part.body.dispose();e.part.shell.dispose();e.cache.delete(e.key);}
  }entries.length=0;}
 };
}
