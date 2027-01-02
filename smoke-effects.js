import {sampleSelector} from './render-budget67.js?v=campus-83&rev=458';
import * as T from './vendor/three.module.js';
import {createStudentRimPass} from './student-rim458.js?v=campus-458&rev=458';
import {ALCOVE_ALPHA} from './daylight-picture415.js?v=campus-415&rev=421';
import {SHADED_FACE_ALPHA} from './surface-contact281.js?v=campus-294&rev=424';
import {OFFICE,clearWallSegment} from './classroom-layout.js?v=campus-334&rev=458';
import {DORM_ROOMS,DORM_ROOM_RECTS} from './dorm-layout70.js?v=campus-299&rev=458';

function inside(p,area){
  return p.x>=area.minX&&p.x<=area.maxX&&p.z>=area.minZ&&p.z<=area.maxZ;
}
// The same scattering response is used in the world and the monitor feed.
// Keep the range and opacity independent of whether the smoke is illuminated.
function setSmokeLight(u,cloud,state,torch,layout){
  u.lamp.value.w=0;
  const room=state?.map;
  if(room!=='night'&&room!=='dorm'){u.sky.value.set(1,1,1);return;}
  if(inside(cloud,OFFICE)){u.sky.value.set(.72,.682,.59);return;}
  if(room==='dorm'){
    // The walkable rectangles include a short threshold out in the hall.
    // A room switch controls only the interior side of its door.
    const i=DORM_ROOM_RECTS.findIndex((area,index)=>{
      if(!inside(cloud,area))return false;
      const {x,z,yaw}=DORM_ROOMS[index];
      return (cloud.x-x)*Math.sin(yaw)+(cloud.z-z)*Math.cos(yaw)>=0;
    });
    const lit=i>=0&&(state.dormLights&(1<<(DORM_ROOMS[i].id-1)));
    if(lit)u.sky.value.set(.51,.489,.426);
    else u.sky.value.set(.018,.020,.027);
  }else u.sky.value.set(.013,.027,.049);
  if(!torch?.visible||!(torch.intensity>0)||!clearWallSegment(torch.position,cloud,layout))return;
  const {position:p,target,angle,penumbra}=torch;
  u.lamp.value.set(p.x,p.y,p.z,torch.distance||17);
  u.aim.value.subVectors(target.position,p).normalize();
  const edge=Math.cos(angle);
  u.cone.value.set(edge,Math.max(edge+1e-5,Math.cos(angle*(1-penumbra))));
}

// Half-resolution volume integration, clipped by the real classroom depth.
// Each cloud is a 3D density field: no billboard circles or screen-wide fog wash.
export function createSmokeEffects(renderer,{width=0,height=0,samples=4,glassInView=null,dayPicture=null,mobile=false}={}){
  const size=new T.Vector2(),volumeScene=new T.Scene(),screenScene=new T.Scene();
  const rims=createStudentRimPass();
  const screenCamera=new T.OrthographicCamera(-1,1,1,-1,0,1);
  const colourType=renderer.extensions?.has('EXT_color_buffer_float')===false?T.UnsignedByteType:T.HalfFloatType;
  const opaque=new T.WebGLRenderTarget(1,1,{type:colourType,depthBuffer:true});
  const gl=renderer.getContext?.();
  // MSAA must be supported by both attachments. Prefer 4 samples under
  // normal load, allow 8 on desktop ultra when the buffer has room.
  const choose=sampleSelector(gl,colourType===T.HalfFloatType?gl?.RGBA16F:gl?.RGBA8,samples);
  const normalSamples=choose(samples),extraSamples=samples===4?choose(8):normalSamples;
  opaque.samples=normalSamples;
  opaque.depthTexture=new T.DepthTexture(1,1,T.UnsignedIntType);
  // Low quality usually draws straight to the canvas. Some GPUs silently
  // decline canvas MSAA. In that case reuse the glass pass for edge AA.
  const directAA=gl?.getContextAttributes?.()?.antialias!==false;
  const singleSampleAA=samples>0?.91:0;
  const glassOnly=new T.WebGLRenderTarget(1,1,{type:colourType,depthBuffer:true});
  const glassSamples=samples?choose(2):0;
  glassOnly.depthTexture=new T.DepthTexture(1,1,T.UnsignedIntType);
  const mist=new T.WebGLRenderTarget(1,1,{depthBuffer:false,minFilter:T.LinearFilter,magFilter:T.LinearFilter});
  const data=new Uint8Array(32**3);let seed=17831;
  for(let i=0;i<data.length;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;data[i]=seed>>>24;}
  const noise=new T.Data3DTexture(data,32,32,32);noise.format=T.RedFormat;noise.type=T.UnsignedByteType;
  noise.minFilter=noise.magFilter=T.LinearFilter;noise.wrapS=noise.wrapT=noise.wrapR=T.RepeatWrapping;noise.unpackAlignment=1;noise.needsUpdate=true;
  const bounds=new T.BoxGeometry(2,2,2),pool=[],inverse=new T.Matrix4(),clearColor=new T.Color();
  const vertex=`out vec3 world;
    void main(){vec4 p=modelMatrix*vec4(position,1.);world=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`;
  const fragment=`precision highp sampler3D;
    uniform sampler3D noiseField;uniform sampler2D sceneDepth;
    uniform mat4 inverseVP;uniform vec2 resolution;
    uniform vec3 sky,aim;uniform vec4 lamp;uniform vec2 cone;
    uniform vec3 center,extent,boxMin,boxMax;uniform float clock,life,density,baseY,seedOffset;
    in vec3 world;out vec4 fragColor;
    float field(vec3 w){
      vec3 p=(w-center)/extent*1.22;
      vec3 advect=w+vec3(sin(clock*.6+w.y)*.13,-clock*.22,cos(clock*.45+w.x)*.12)+seedOffset;
      float broad=texture(noiseField,advect*.045).r;
      float curls=texture(noiseField,(advect+vec3(broad,-broad,broad))*.15).r;
      float fine=texture(noiseField,advect*.32).r;
      float n=broad*.58+curls*.30+fine*.12;
      float lobes=min(length(p-vec3(-.21,-.14,.1)),min(length((p-vec3(.24,-.12,-.15))*vec3(1.,1.1,1.)),length((p-vec3(-.05,.22,-.1))*vec3(1.16,1.,1.12))));
      // Connect the expanding cloud to the landed canister, not a floating ball.
      lobes=min(lobes,length(vec3(p.x*2.2,(p.y+.65)*.72,p.z*2.2)));
      float edge=1.-smoothstep(.38,.85,lobes+(n-.5)*.95);
      float floorFade=smoothstep(baseY-.06,baseY+.14,w.y);
      return edge*floorFade*(.08+smoothstep(.22,.76,n)*1.35)*density;
    }
    void main(){
      vec2 uv=gl_FragCoord.xy/resolution;
      vec3 ray=normalize(world-cameraPosition),safeRay=ray+vec3(1e-7);
      vec3 t0=(boxMin-cameraPosition)/safeRay,t1=(boxMax-cameraPosition)/safeRay;
      vec3 mn=min(t0,t1),mx=max(t0,t1);
      float begin=max(0.,max(mn.x,max(mn.y,mn.z))),end=min(mx.x,min(mx.y,mx.z));
      float depth=texture(sceneDepth,uv).r;
      vec4 surface=inverseVP*vec4(uv*2.-1.,depth*2.-1.,1.);surface/=surface.w;
      end=min(end,dot(surface.xyz-cameraPosition,ray));
      if(end<=begin)discard;
      float stride=(end-begin)/40.;
      // Stable spatial jitter avoids ray bands without temporal sparkling.
      float jitter=fract(sin(dot(floor(gl_FragCoord.xy),vec2(12.9898,78.233)))*43758.5453);
      vec4 sum=vec4(0.);vec3 lightDir=normalize(vec3(-.8,.72,-.22));
      for(int i=0;i<40;i++){
        vec3 w=cameraPosition+ray*(begin+(float(i)+jitter)*stride);
        float d=field(w);
        if(d>.012){
          float shade=exp(-field(w+lightDir*.38)*2.6-field(w+lightDir*.85)*1.4);
          float height=clamp((w.y-baseY)/2.7,0.,1.);
          vec3 color=mix(vec3(.25,.28,.32),vec3(.95,.95,.93),.18+shade*.62+height*.18);
          color*=sky;
          if(lamp.w>0.){
            vec3 toSample=w-lamp.xyz;
            float range=max(.001,length(toSample));
            float beam=smoothstep(cone.x,cone.y,dot(toSample,aim)/range);
            beam*=1.-smoothstep(min(1.,lamp.w*.5),lamp.w,range);
            color+=vec3(.88,.78,.59)*beam*(.38+.62*shade);
          }
          float alpha=1.-exp(-d*stride*9.0);
          sum.rgb+=(1.-sum.a)*color*alpha;sum.a+=(1.-sum.a)*alpha;
          if(sum.a>.998)break;
        }
      }
      if(sum.a<.002)discard;fragColor=vec4(sum.rgb/sum.a,sum.a);
    }`;
  function makeCloud(){
    const material=new T.ShaderMaterial({glslVersion:T.GLSL3,transparent:true,depthTest:false,depthWrite:false,side:T.BackSide,toneMapped:false,
      uniforms:{sky:{value:new T.Vector3(1,1,1)},lamp:{value:new T.Vector4(0,0,0,0)},aim:{value:new T.Vector3()},cone:{value:new T.Vector2()},
        noiseField:{value:noise},sceneDepth:{value:opaque.depthTexture},inverseVP:{value:inverse},resolution:{value:new T.Vector2()},center:{value:new T.Vector3()},extent:{value:new T.Vector3()},boxMin:{value:new T.Vector3()},boxMax:{value:new T.Vector3()},clock:{value:0},life:{value:0},density:{value:0},baseY:{value:0},seedOffset:{value:0}},vertexShader:vertex,fragmentShader:fragment});
    const mesh=new T.Mesh(bounds,material);mesh.frustumCulled=false;volumeScene.add(mesh);pool.push(mesh);return mesh;
  }
  const composite=new T.ShaderMaterial({depthTest:false,depthWrite:false,toneMapped:true,
    uniforms:{colorMap:{value:opaque.texture},smokeMap:{value:mist.texture},depthMap:{value:opaque.depthTexture},projectionInverse:{value:new T.Matrix4()},projection:{value:new T.Matrix4()},screenSize:{value:new T.Vector2()},smokeActive:{value:0},edgeAA:{value:singleSampleAA},contactStrength:{value:.52},frostedGlass:{value:false},paneTaps:{value:12}},
    vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:`uniform sampler2D colorMap,smokeMap,depthMap;uniform mat4 projectionInverse,projection;uniform vec2 screenSize;uniform float smokeActive,contactStrength,edgeAA;uniform bool frostedGlass;uniform int paneTaps;varying vec2 v;
      vec3 surface(vec2 uv){float d=texture2D(depthMap,clamp(uv,vec2(.001),vec2(.999))).r;vec2 xy=(uv*2.-1.)*vec2(projectionInverse[0][0],projectionInverse[1][1])+projectionInverse[3].xy;
        float w=projectionInverse[2][3]*(d*2.-1.)+projectionInverse[3][3];
        return vec3(xy,projectionInverse[3][2])/w;}
      float contactShade(float coverage,bool fixedAlcove){
        // Normals reconstructed from a one-pixel depth difference flip at
        // the old eye sockets. Use the material's curved eye and cheek
        // shading there, retaining depth contact on hair, clothing and props.
        float strength=(fixedAlcove||coverage<.94)?contactStrength:contactStrength*smoothstep(${SHADED_FACE_ALPHA.toFixed(3)},.998,coverage);
        if(strength<.001||texture2D(depthMap,v).r>.9999)return 1.;
        vec2 pixel=1./screenSize;vec3 p=surface(v);
        vec3 l=surface(v-vec2(pixel.x,0.)),r=surface(v+vec2(pixel.x,0.));
        vec3 d=surface(v-vec2(0.,pixel.y)),u=surface(v+vec2(0.,pixel.y));
        vec3 dx=abs(l.z-p.z)<abs(r.z-p.z)?p-l:r-p,dy=abs(d.z-p.z)<abs(u.z-p.z)?p-d:u-p;
        vec3 n=normalize(cross(dx,dy));if(dot(n,-p)<0.)n=-n;
        float radius=.32,occlusion=0.;vec2 footprint=vec2(projection[0][0],projection[1][1])*radius/max(-p.z,.1)*.5;
        for(int i=0;i<16;i++){
          float a=float(i)*2.39996323;float ring=sqrt((float(i)+.5)/16.);
          vec3 delta=surface(v+vec2(cos(a),sin(a))*footprint*ring)-p;float dist=length(delta);
          float horizon=max(dot(n,delta)/max(dist,.001)-.075,0.);
          occlusion+=horizon*(1.-smoothstep(radius*.15,radius,dist))*smoothstep(.003,.018,dist);
        }
        return 1.-clamp(occlusion*(3.0/16.)*strength,0.,.42);
      }
      vec3 diffusePane(vec3 centre){
        // Scatter in a disk in screen space. Renormalize at the seals so
        // a bright window cannot wash out a mullion or a nearby face.
        vec2 radius=min(6.5,screenSize.y*.0065)/screenSize;
        vec3 sum=centre;float weights=1.;
        for(int i=0;i<paneTaps;i++){
          float r2=(float(i)+.5)/float(paneTaps);
          float a=float(i)*2.39996323;
          vec2 offset=vec2(cos(a),sin(a))*sqrt(r2)*radius;
          vec4 tap=texture2D(colorMap,clamp(v+offset,vec2(0.),vec2(1.)));
          float w=(1.-smoothstep(.08,.85,tap.a))*(1.-.75*r2);
          sum+=w*tap.rgb;weights+=w;
        }
        return sum/weights;
      }
      // Directional antialiasing in the existing resolve pass. Sample along
      // contrasting diagonals only. Keep straight lines and low-contrast
      // textures intact, and never blend the glass or skin coverage channel.
      float lightness(vec3 c){return sqrt(max(dot(c,vec3(.2126,.7152,.0722)),0.));}
      vec3 smoothEdge(vec3 center){
        vec2 px=1./screenSize;
        float mid=lightness(center);
        vec3 west=texture2D(colorMap,v-vec2(px.x,0.)).rgb;
        vec3 east=texture2D(colorMap,v+vec2(px.x,0.)).rgb;
        vec3 south=texture2D(colorMap,v-vec2(0.,px.y)).rgb;
        vec3 north=texture2D(colorMap,v+vec2(0.,px.y)).rgb;
        float l=lightness(west),r=lightness(east),b=lightness(south),t=lightness(north);
        float peak=max(mid,max(max(l,r),max(b,t)));
        float valley=min(mid,min(min(l,r),min(b,t)));
        float span=peak-valley;
        float threshold=max(.028,.068*peak);
        if(span<=threshold)return center;

        // At a thin rail or a specular point, blend along the flatter axis.
        // A continuous wire has the same colour on both sides along it and
        // is left intact. Include the gaps between successive highlights.
        float crestX=max(0.,max(mid-max(l,r),min(l,r)-mid));
        float crestY=max(0.,max(mid-max(b,t),min(b,t)-mid));
        float crest=max(crestX,crestY);
        float ridge=smoothstep(.20,.62,crest/span);
        vec3 acrossX=(west+east)*.5,acrossY=(north+south)*.5;
        float vertical=smoothstep(-.15,.15,(crestX-crestY)/span);
        vec3 pair=mix(acrossX,acrossY,vertical);
        float coverage=.64*ridge;

        // Smooth each stair step along its tangent, retaining both sides
        // of straight edges. The alpha channel carries glass and face tags.
        vec2 along=vec2(t-b,l-r);
        float gradient=length(along);
        if(gradient>threshold&&ridge<.99){
          along/=gradient;
          float diagonal=2.*abs(along.x*along.y);
          float turn=smoothstep(.018,.55,diagonal);
          if(turn>.001){
            vec2 stepUV=along*px*(1.10-.31*diagonal);
            vec3 a=texture2D(colorMap,v+stepUV).rgb;
            vec3 b1=texture2D(colorMap,v-stepUV).rgb;
            pair=mix((a+b1)*.5,pair,ridge);
            coverage+=turn*(1.-ridge);
          }
        }
        if(coverage<=.001)return center;
        float e=smoothstep(threshold,threshold*2.4,span);
        float change=abs(lightness(pair)-mid);
        float weight=edgeAA*coverage*e*min(1.,(.39*span+.008)/max(change,.001));
        vec3 result=mix(sqrt(max(center,vec3(0.))),sqrt(max(pair,vec3(0.))),weight);
        return result*result;
      }
      void main(){
        vec4 base=texture2D(colorMap,v);
        bool fixedAlcove=abs(base.a-${ALCOVE_ALPHA.toFixed(7)})<.0015;
        float pane=frostedGlass?1.-smoothstep(.05,.94,base.a):0.;
        vec3 scene=edgeAA>0.&&pane<=.01?smoothEdge(base.rgb):base.rgb;
        if(pane>.01)scene=mix(scene,diffusePane(scene),pane);else scene*=contactShade(base.a,fixedAlcove);
        vec4 smoke=smokeActive>.5?texture2D(smokeMap,v):vec4(0.);gl_FragColor=vec4(scene*(1.-smoke.a)+smoke.rgb,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }`});
  dayPicture?.bindMaterial(composite,true);
  const quad=new T.Mesh(new T.PlaneGeometry(2,2),composite);screenScene.add(quad);
  let active=0;
  function update(smokes=[],state=null,torch=null,layout=null){
    active=smokes.length;while(pool.length<active)makeCloud();
    for(let i=0;i<pool.length;i++){
      const mesh=pool[i],s=smokes[i];mesh.visible=Boolean(s);if(!s)continue;
      const radius=s.radius||.22,h=radius*.83+.15,u=mesh.material.uniforms;
      mesh.position.set(s.x,s.y+h*.86,s.z);mesh.scale.set(radius*1.28,h,radius*1.28);
      u.center.value.copy(mesh.position);u.extent.value.copy(mesh.scale);u.baseY.value=s.y;
      const lo=u.boxMin.value.subVectors(mesh.position,mesh.scale),hi=u.boxMax.value.addVectors(mesh.position,mesh.scale);
      setSmokeLight(u,s,state,torch,layout);
      if(s.clip){
        const [left,right,back,front,top,bottom]=s.clip;
        if(bottom!=null)lo.y=Math.max(lo.y,bottom);
        lo.x=Math.max(lo.x,left);hi.x=Math.min(hi.x,right);
        lo.z=Math.max(lo.z,back);hi.z=Math.min(hi.z,front);hi.y=Math.min(hi.y,top);
        mesh.position.lerpVectors(lo,hi,.5);mesh.scale.subVectors(hi,lo).multiplyScalar(.5);
      }
      u.clock.value=s.age;u.life.value=s.remaining;u.density.value=s.density??1;u.seedOffset.value=s.id*3.137;
    }
  }
  function render(scene,camera,quality='high',beams=null,daylight=false){
    camera.updateMatrixWorld();
    const frost=Boolean(glassInView?.(camera)),low=quality==='low';
    const showBeams=beams?.visibleFrom(camera),hasVolume=active>0||showBeams;
    if(!hasVolume&&low&&!frost&&(directAA||samples===0)){
      renderer.render(scene,camera);rims.render(renderer,scene,camera);return;
    }
    const colourTarget=!hasVolume&&low?glassOnly:opaque;
    // Monitor feeds have physical render-target dimensions, independent of
    // the main canvas pixel ratio. Keep their buffers small and persistent.
    if(width>0&&height>0)size.set(width,height);else renderer.getDrawingBufferSize(size);
    if(colourTarget===opaque&&extraSamples>normalSamples){
      const n=quality==='ultra'&&!mobile&&size.x*size.y<=3700000?extraSamples:normalSamples;
      if(opaque.samples!==n){
        // A resolution change also invalidates the attachments via setSize.
        if(opaque.width===size.x&&opaque.height===size.y)opaque.dispose();
        opaque.samples=n;
      }
    }
    if(colourTarget===glassOnly)glassOnly.samples=size.x*size.y<=1440000?glassSamples:0;
    if(colourTarget.width!==size.x||colourTarget.height!==size.y)colourTarget.setSize(size.x,size.y);
    const ratio=quality==='low'?.35:.5,w=Math.max(1,Math.floor(size.x*ratio)),h=Math.max(1,Math.floor(size.y*ratio));
    if(hasVolume&&(mist.width!==w||mist.height!==h))mist.setSize(w,h);
    inverse.multiplyMatrices(camera.matrixWorld,camera.projectionMatrixInverse);
    composite.uniforms.colorMap.value=colourTarget.texture;composite.uniforms.depthMap.value=colourTarget.depthTexture;
    composite.uniforms.frostedGlass.value=frost;
    // Keep the original six reads on low quality and small monitor feeds.
    composite.uniforms.paneTaps.value=low||samples===0?6:12;
    composite.uniforms.edgeAA.value=colourTarget.samples>=4?(quality==='ultra'?.73:.65):
      colourTarget.samples>0?.80:singleSampleAA;
    composite.uniforms.projectionInverse.value.copy(camera.projectionMatrixInverse);composite.uniforms.projection.value.copy(camera.projectionMatrix);composite.uniforms.screenSize.value.copy(size);composite.uniforms.smokeActive.value=hasVolume?1:0;
    // Deepen narrow contacts at fixtures and furniture without widening
    // the sampling radius or lifting the existing occlusion cap.
    // Evaluate natural occlusion before deciding which tones may change.
    composite.uniforms.contactStrength.value=low?0:(daylight?.76:.52);
    for(const mesh of pool)if(mesh.visible)mesh.material.uniforms.resolution.value.set(w,h);
    const target=renderer.getRenderTarget(),face=renderer.getActiveCubeFace?.()||0,mip=renderer.getActiveMipmapLevel?.()||0,auto=renderer.autoClear,alpha=renderer.getClearAlpha();renderer.getClearColor(clearColor);
    try{
      renderer.autoClear=true;renderer.setRenderTarget(colourTarget);renderer.render(scene,camera);
      rims.render(renderer,scene,camera);
      if(hasVolume){
        renderer.setRenderTarget(mist);renderer.setClearColor(0x000000,0);renderer.clear();renderer.autoClear=false;
        if(showBeams)beams.render(renderer,camera,colourTarget.depthTexture,w,h);
        if(active)renderer.render(volumeScene,camera);
        renderer.autoClear=true;
      }
      renderer.setClearColor(clearColor,alpha);renderer.setRenderTarget(target,face,mip);renderer.render(screenScene,screenCamera);
    }finally{renderer.setClearColor(clearColor,alpha);renderer.setRenderTarget(target,face,mip);renderer.autoClear=auto;}
  }
  return{update,render,dispose(){rims.dispose();opaque.dispose();opaque.depthTexture.dispose();glassOnly.dispose();glassOnly.depthTexture.dispose();mist.dispose();noise.dispose();bounds.dispose();for(const m of pool)m.material.dispose();quad.geometry.dispose();composite.dispose();}};
}
