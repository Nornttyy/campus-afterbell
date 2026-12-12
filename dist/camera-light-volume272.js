import * as T from './vendor/three.module.js';
import {CAMERA_TRAP,rayFraction} from './surveillance54.js?v=campus-282&rev=282';

const range=CAMERA_TRAP.range,outerSlope=Math.tan(CAMERA_TRAP.halfAngle),aperture=.034;
const spread=outerSlope-aperture/range,gridSize=13;

const vertexShader=`
  out vec3 beamPoint;
  flat out vec3 observer;
  void main(){
    beamPoint=position;
    observer=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  }`;

// Work in lens space. A pixel receives light from the segment of its view ray
// inside the cone, up to the first opaque surface visible to the observer.
const fragmentShader=`
  uniform sampler2D sceneDepth,lightReach;
  uniform mat4 projectionInverse;
  uniform vec2 resolution;
  uniform vec3 shape;
  uniform float alert;
  in vec3 beamPoint;
  flat in vec3 observer;
  out vec4 color;

  bool interval(vec3 ray,inout float start,inout float end){
    float k=shape.y,z=observer.z+shape.x/k;
    if(abs(ray.z)>.00001){
      vec2 caps=(vec2(0.,shape.z)-observer.z)/ray.z;
      start=max(start,min(caps.x,caps.y));end=min(end,max(caps.x,caps.y));
    }else if(observer.z<0.||observer.z>shape.z)return false;
    float a=dot(ray.xy,ray.xy)-k*k*ray.z*ray.z;
    float b=dot(observer.xy,ray.xy)-k*k*z*ray.z;
    float c=dot(observer.xy,observer.xy)-k*k*z*z;
    if(abs(a)<.00001){
      if(abs(b)<.00001){if(c>0.)return false;}
      else if(b<0.)start=max(start,-.5*c/b);
      else end=min(end,-.5*c/b);
    }else{
      float disc=b*b-a*c;
      if(disc<0.){if(a>0.)return false;}
      else{
        float root=sqrt(disc);
        vec2 t=(-b+vec2(-root,root))/a;
        float lo=min(t.x,t.y),hi=max(t.x,t.y);
        if(a>0.){start=max(start,lo);end=min(end,hi);}
        else if(ray.z>0.)start=max(start,hi);
        else end=min(end,lo);
      }
    }
    return end>start+.0001;
  }

  // Compare before filtering so a nearby bed rail and a distant wall
  // cast separate shadows instead of blending into a fictitious surface.
  float lightVisibility(vec3 p){
    ivec2 last=textureSize(lightReach,0)-ivec2(1);
    float slope=shape.y+shape.x/shape.z;
    vec2 f=clamp(.5+.5*p.xy/(max(p.z,.015)*slope),0.,1.)*vec2(last);
    ivec2 i=ivec2(f),j=min(i+ivec2(1),last);
    vec4 reach=vec4(texelFetch(lightReach,i,0).r,texelFetch(lightReach,ivec2(j.x,i.y),0).r,
                    texelFetch(lightReach,ivec2(i.x,j.y),0).r,texelFetch(lightReach,j,0).r)*shape.z;
    vec4 visible=smoothstep(vec4(-.065),vec4(.035),reach-p.z);
    vec2 w=fract(f);
    return mix(mix(visible.x,visible.y,w.x),mix(visible.z,visible.w,w.x),w.y);
  }
  float radialProfile(vec3 p){
    float r=length(p.xy)/(shape.x+max(0.,p.z)*shape.y);
    return (1.-smoothstep(.76,1.,r))*(1.-.48*min(r*r,1.));
  }
  float distanceFade(vec3 p){return 1.-smoothstep(shape.z*.75,shape.z,length(p));}

  void main(){
    vec2 uv=gl_FragCoord.xy/resolution;
    float depth=texture(sceneDepth,uv).r;
    vec4 surface=projectionInverse*vec4(uv*2.-1.,depth*2.-1.,1.);
    float surfaceDistance=length(surface.xyz/surface.w);
    vec3 ray=normalize(beamPoint-observer);
    float start=0.,exitDistance=length(beamPoint-observer);
    float end=min(exitDistance,surfaceDistance);
    if(!interval(ray,start,end))discard;

    const int steps=10;
    float stride=(end-start)/float(steps),mass=0.;
    for(int i=0;i<steps;i++){
      vec3 p=observer+ray*(start+(float(i)+.5)*stride);
      float radius=shape.x+p.z*shape.y;
      mass+=radialProfile(p)*distanceFade(p)*lightVisibility(p)*stride/(.45+radius);
    }
    float opacity=(1.-exp(-mass*mix(.83,1.21,alert)))*mix(.77,.86,alert);
    // The camera can be inside the beam. Preserve visibility of nearby objects.
    if(observer.z>0.&&observer.z<shape.z){
      float interior=clamp(1.-length(observer.xy)/(shape.x+observer.z*shape.y),0.,1.);
      opacity*=1.-.37*smoothstep(0.,.45,interior);
    }
    if(depth<.999999&&surfaceDistance<exitDistance){
      vec3 p=observer+ray*surfaceDistance;
      float spot=radialProfile(p)*distanceFade(p)*lightVisibility(p);
      opacity+=(1.-opacity)*spot*mix(.24,.35,alert);
    }
    if(opacity<.003)discard;
    color=vec4(mix(vec3(1.,.021,.012),vec3(1.,.037,.017),alert),opacity);
  }`;

export function createCameraBeamPass(){
  const scene=new T.Scene(),frustum=new T.Frustum(),viewProjection=new T.Matrix4();
  scene.name='surveillance-light-cones';
  const hull=new T.CylinderGeometry(aperture,range*outerSlope,range,40,1,false);
  hull.rotateX(-Math.PI/2);hull.translate(0,0,range/2);hull.computeBoundingSphere();

  function add(id){
    const data=new Uint8Array(gridSize*gridSize).fill(255);
    const reach=new T.DataTexture(data,gridSize,gridSize,T.RedFormat,T.UnsignedByteType);
    reach.unpackAlignment=1;reach.needsUpdate=true;
    const material=new T.ShaderMaterial({glslVersion:T.GLSL3,vertexShader,fragmentShader,
      side:T.BackSide,transparent:true,depthWrite:false,depthTest:false,toneMapped:false,
      uniforms:{sceneDepth:{value:null},lightReach:{value:reach},resolution:{value:new T.Vector2()},
        projectionInverse:{value:new T.Matrix4()},shape:{value:new T.Vector3(aperture,spread,range)},alert:{value:0}}});
    const mesh=new T.Mesh(hull,material);
    mesh.name='camera-light-'+id;mesh.visible=false;mesh.rotation.order='YXZ';
    scene.add(mesh);
    return mesh;
  }

  function update(mesh,eye,yaw,pitch,solids,floor,time,alarm){
    mesh.position.set(eye.x,eye.y,eye.z);mesh.rotation.set(pitch,yaw,0,'YXZ');
    mesh.material.uniforms.alert.value=alarm?1:0;
    const prev=mesh.userData;
    if(prev.solids===solids&&prev.floor===floor&&time>=prev.time){
      const movement=(prev.x-eye.x)**2+(prev.y-eye.y)**2+(prev.z-eye.z)**2;
      const change=Math.abs(yaw-prev.yaw)+Math.abs(pitch-prev.pitch);
      if(change<.001&&movement<.000001)return;
      if(time-prev.time<1/22&&change<.05&&movement<.000225)return;
    }
    Object.assign(prev,{solids,floor,time,yaw,pitch,x:eye.x,y:eye.y,z:eye.z});
    const endX=eye.x+range*eye.dx,endY=eye.y+range*eye.dy,endZ=eye.z+range*eye.dz;
    const rim=range*outerSlope;
    const minX=Math.min(eye.x,endX-rim),maxX=Math.max(eye.x,endX+rim);
    const minY=Math.min(eye.y,endY-rim),maxY=Math.max(eye.y,endY+rim);
    const minZ=Math.min(eye.z,endZ-rim),maxZ=Math.max(eye.z,endZ+rim);
    const near=solids.filter(b=>b.maxX>=minX&&b.minX<=maxX&&b.maxY>=minY&&b.minY<=maxY&&b.maxZ>=minZ&&b.minZ<=maxZ);
    const sy=Math.sin(yaw),cy=Math.cos(yaw),sp=Math.sin(pitch),cp=Math.cos(pitch);
    const texture=mesh.material.uniforms.lightReach.value,data=texture.image.data,end={x:0,y:0,z:0};
    for(let y=0;y<gridSize;y++)for(let x=0;x<gridSize;x++){
      const u=rim*(2*x/(gridSize-1)-1),v=rim*(2*y/(gridSize-1)-1);
      end.x=endX+cy*u+sy*sp*v;end.y=endY+cp*v;end.z=endZ-sy*u+cy*sp*v;
      data[y*gridSize+x]=Math.round(255*rayFraction(eye,end,near,floor));
    }
    texture.needsUpdate=true;
  }
  function visibleFrom(camera){
    if(!scene.children.some(m=>m.visible))return false;
    scene.updateMatrixWorld();
    frustum.setFromProjectionMatrix(viewProjection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    return scene.children.some(m=>m.visible&&frustum.intersectsObject(m));
  }
  function render(renderer,camera,depth,width,height){
    for(const mesh of scene.children)if(mesh.visible){
      const u=mesh.material.uniforms;u.sceneDepth.value=depth;u.resolution.value.set(width,height);
      u.projectionInverse.value.copy(camera.projectionMatrixInverse);
    }
    renderer.render(scene,camera);
  }
  function clear(){
    for(const mesh of scene.children){mesh.material.uniforms.lightReach.value.dispose();mesh.material.dispose();}
    scene.clear();
  }
  return {add,update,visibleFrom,render,clear,dispose(){clear();hull.dispose();}};
}
