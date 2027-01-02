import {SCHOOL_PEN} from './pen-motion.js?v=campus-117&rev=191';
import * as T from './vendor/three.module.js';
import {TEXTBOOK,writingPageY} from './study-book58.js?v=campus-281&rev=465';

// One receiver batch for the class. Derive contact from the posed fingers and
// elbow each frame so shadows follow the paper even on devices without shadow maps.
export function createDeskHandShadows(limit){
 // The desk and the two sloping leaves share a draw call. The page
 // receivers are active only for an open book resting on this desk.
 const geometry=new T.BufferGeometry();
 const width=TEXTBOOK.leafWidth*Math.cos(TEXTBOOK.leafYaw),depth=TEXTBOOK.leafHeight;
 const xyz=[],indices=[];
 function panel(x0,x1,z0,z1,y0,y1){
  const i=xyz.length/3;
  xyz.push(x0,y0,z0,x0,y0,z1,x1,y1,z1,x1,y1,z0);
  indices.push(i,i+1,i+2,i,i+2,i+3);
 }
 const boardX=.59,boardZ=.415;
 panel(-boardX,boardX,-boardZ,boardZ,0,0);
 for(const sign of [-1,1]){
  const x0=sign<0?-width:0,x1=sign<0?0:width;
  panel(x0,x1,0,depth,writingPageY(x0)-.875,writingPageY(x1)-.875);
 }
 geometry.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
 geometry.setIndex(indices);
 const page=new T.InstancedBufferAttribute(new Float32Array(limit*2),2).setUsage(T.DynamicDrawUsage);
 geometry.setAttribute('pageOrigin',page);
 const joints=['LeftHandMiddle2','LeftForeArm','RightHandMiddle2','RightForeArm'];
 const attributes=joints.map((_,i)=>{
  const attribute=new T.InstancedBufferAttribute(new Float32Array(limit*3),3);
  attribute.setUsage(T.DynamicDrawUsage);geometry.setAttribute('joint'+i,attribute);return attribute;
 });
 const material=new T.ShaderMaterial({transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,
  vertexShader:`attribute vec3 joint0,joint1,joint2,joint3;
   attribute vec2 pageOrigin;
   varying vec3 a,b,c,d,desk;
   void main(){
    a=joint0;b=joint1;c=joint2;d=joint3;desk=position;
    if(position.y>0.){
     if(pageOrigin.y<.5){gl_Position=vec4(2.,2.,2.,1.);return;}
     desk.z+=pageOrigin.x;
    }
    gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(desk,1.);}`,
  fragmentShader:`varying vec3 a,b,c,d,desk;
   float shade(vec3 hand,vec3 wrist){
    vec2 delta=wrist.xz-hand.xz;
    float s=clamp(dot(desk.xz-hand.xz,delta)/max(.00001,dot(delta,delta)),0.,1.);
    vec3 p=mix(hand,wrist,s);float h=max(0.,p.y-desk.y);
    vec2 v=desk.xz-(p.xz+vec2(.22,.07)*h);
    float radius=.048+.017*s+.22*h;
    float r2=dot(v,v)/(radius*radius);
    float soft=.23*exp(-.38*r2)+.34*exp(-1.5*r2);
    return soft*(1.-smoothstep(.027,.28,h));
   }
   void main(){
    float coverage=max(shade(a,b),shade(c,d));
    // Let the contact fade before the bevel, including for a wrist
    // resting directly over the near edge of a turned desk.
    vec2 edge=vec2(${boardX},${boardZ})-abs(desk.xz);
    coverage*=smoothstep(0.,.058,min(edge.x,edge.y));
    gl_FragColor=vec4(.075,.060,.049,coverage);
    #include <colorspace_fragment>
   }`});
 const mesh=new T.InstancedMesh(geometry,material,limit),basis=new T.Object3D(),point=new T.Vector3();
 mesh.name='tabletop-hand-shadows';mesh.count=0;mesh.frustumCulled=false;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
 const local=new T.Matrix4(),tip=new T.Vector3();
 let viewer=-1;
 return {mesh,begin(){mesh.count=0;viewer=-1;},add(actor,seat,top,book=null,firstPerson=false){
  if(!seat||!actor.bones?.LeftHandMiddle2||mesh.count>=limit)return;
  const i=mesh.count++,yaw=seat.yaw||0,c=Math.cos(yaw),s=Math.sin(yaw);
  if(firstPerson)viewer=i;
  const flat=!firstPerson&&book?.visible&&Math.abs(book.rotation.x-Math.PI/2)<.001;
  const reach=flat?(book.position.z-seat.deskZ)*c+(book.position.x-seat.deskX)*s:0;
  const unit=seat.unit??1;
  page.setXY(i,reach/unit,flat?1:0);
  basis.scale.set(unit,1,unit);
  basis.position.set(seat.deskX,top+.0008,seat.deskZ);basis.rotation.y=yaw;basis.updateMatrix();mesh.setMatrixAt(i,basis.matrix);
  joints.forEach((joint,k)=>{
   actor.bones[joint].getWorldPosition(point);
   const x=point.x-seat.deskX,z=point.z-seat.deskZ;
   point.set((x*c-z*s)/unit,point.y-top,(x*s+z*c)/unit);
   // Interpolate only for peers, whose second sample is the forearm.
   if(k%2===1)point.lerp(tip.fromBufferAttribute(attributes[k-1],i),.62);
   attributes[k].setXYZ(i,point.x,point.y,point.z);
  });
 },end(pads=null){
  // The local hands have their own pose. Use the same fingertip and wrist
  // samples as the printed page; the observer rig only supplies the fallback.
  if(viewer>=0&&pads){
   mesh.getMatrixAt(viewer,local);local.invert();
   for(let k=0;k<4;k++){
    point.copy(pads[k]).applyMatrix4(local);
    attributes[k].setXYZ(viewer,point.x,point.y,point.z);
   }
  }
  mesh.visible=mesh.count>0;
  if(mesh.visible){
   mesh.instanceMatrix.needsUpdate=true;page.needsUpdate=true;
   for(const a of attributes)a.needsUpdate=true;
  }
 }};
}

// The desk receiver sits under the paper. Sample the posed local hands on
// the paper itself so a finger at the seam casts one continuous soft shadow.
// Other desks share these materials; reject them before evaluating the pads.
export function createPageContact(left,right){
 const points=Array.from({length:4},()=>new T.Vector3());
 const active={value:false},hasPen={value:false};
 const shaft={value:[new T.Vector3(),new T.Vector3()]};
 // A loose exam sheet has no binding. Only its local copy needs the shader.
 for(const material of right?[left,right]:[left]){
  const compile=material.onBeforeCompile,previous=material.customProgramCacheKey();
  material.customProgramCacheKey=()=>previous+'-page-contact353-'+(!right?'exam':material===left?'left':'right');
  material.onBeforeCompile=function(shader,renderer){
   compile.call(this,shader,renderer);
   shader.uniforms.deskContactOn=active;
   shader.uniforms.deskPads={value:points};
   shader.uniforms.deskPenOn=hasPen;
   shader.uniforms.deskShaft=shaft;
   shader.fragmentShader=`uniform bool deskContactOn;
    uniform vec3 deskPads[4];
    uniform bool deskPenOn;
    uniform vec3 deskShaft[2];
    float penContact(vec3 p){
     vec3 axis=deskShaft[1]-deskShaft[0];
     vec2 projected=axis.xz+axis.y*vec2(.16,.045);
     vec2 start=deskShaft[0].xz+max(0.,deskShaft[0].y-p.y)*vec2(.16,.045);
     float t=clamp(dot(p.xz-start,projected)/max(.00001,dot(projected,projected)),0.,1.);
     float h=max(0.,deskShaft[0].y+t*axis.y-p.y);
     vec2 v=p.xz-start-projected*t;
     float radius=.0045+.19*h;
     return exp(-dot(v,v)/(radius*radius))*(1.-smoothstep(.0,.105,h));
    }
    float pageContact(vec3 p,vec3 fingertip,vec3 wrist){
     vec3 axis=wrist-fingertip;
     float s=clamp(dot(p.xz-fingertip.xz,axis.xz)/max(.00001,dot(axis.xz,axis.xz)),0.,1.);
     vec3 hand=fingertip+s*axis;
     float h=max(0.,hand.y-p.y);
     vec2 v=p.xz-hand.xz-vec2(.16,.045)*h;
     float radius=.041+.031*s+.21*h;
     return exp(-dot(v,v)/(radius*radius))*(1.-smoothstep(.01,.21,h));
    }
   `+shader.fragmentShader.replace('#include <opaque_fragment>',`
    ${right?`#ifdef USE_MAP
     // Facing pages meet at the binding. The inner margin receives less
     // bounced light, on both the desk copy and the book in the reader's hands.
     float binding=${material===left?'1.-vMapUv.x':'vMapUv.x'};
     float fold=1.-smoothstep(.0,.108,binding);
     float soft=1.-smoothstep(.0,.41,binding);
     outgoingLight*=1.-vec3(.24,.265,.30)*fold-.085*soft;
    #endif`:''}
    if(deskContactOn){
     vec3 p=cameraPosition-vViewPosition*mat3(viewMatrix);
     vec3 separation=p-.5*(deskPads[0]+deskPads[2]);
     if(dot(separation,separation)<.62){
      float shade=max(pageContact(p,deskPads[0],deskPads[1]),pageContact(p,deskPads[2],deskPads[3]));
      if(deskPenOn)shade=max(shade,penContact(p));
      outgoingLight*=1.-vec3(.64,.62,.57)*shade;
     }
    }
    #include <opaque_fragment>`);
  };
 }
 return function update(alignment,pen){
  active.value=Boolean(alignment?.samplePads(points));
  hasPen.value=active.value&&Boolean(pen?.visible);
  if(hasPen.value){
   pen.updateWorldMatrix(true,false);
   shaft.value[0].set(0,SCHOOL_PEN.tipY,0).applyMatrix4(pen.matrixWorld);
   shaft.value[1].set(0,-SCHOOL_PEN.tipY,0).applyMatrix4(pen.matrixWorld);
  }
  return active.value?points:null;
 };
}
