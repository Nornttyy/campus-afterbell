import * as T from './vendor/three.module.js';
import {setCharacterNight} from './character-materials.js?v=campus-334&rev=334';
import {inks,makeCutArt} from './workshop-cut-art312.js?v=campus-312&rev=334';

// One offscreen bust and one compositing pass in the existing WebGL context.
// Screen UVs use the lower-left origin, and stay clear of the centre reticle.
const vertexShader=`varying vec2 screenUV;
void main(){
 screenUV=uv;
 gl_Position=vec4(position.xy,0.,1.);
}`;
const fragmentShader=`varying vec2 screenUV;
 uniform sampler2D pose,plate,title;
 uniform float aspect,progress,still,texel;
 uniform vec3 accent;
 float hash(float x){return fract(sin(x*765.71)*187.45);}
 void main(){
  vec2 p=screenUV;
  float t=mix(progress,.48,still);
  float fade=smoothstep(0.,.08,progress)*(1.-smoothstep(.77,1.,progress));
  float entry=1.-pow(1.-smoothstep(.0,.23,t),2.);
  float exitTime=smoothstep(.77,1.,t);
  float width=min(1.06,1.84/aspect);
  float height=clamp(width*aspect*.165,.17,.294);
  float x=(p.x-.5)/width+.5;
  float y=(p.y-.706)/height+.5-(x-.5)*.246;
  float edge=floor(x*780.);
  float grain=.009*hash(edge)+.007*hash(floor(edge*.23));
  float l=.025+.090*(1.-y)-.07*hash(floor(y*88.));
  float r=.918+.07*y+.09*hash(floor(y*125.));
  float sweep=1.40*entry-.13+y*.1;
  float cut=min(min(r-x,x-l),min(sweep-x,x+ .05-1.2*exitTime));
  if(y<-.08||y>1.49||cut<-.035)discard;
  float lip=.487-abs(y-.5)-grain;
  float opacity=smoothstep(-.01,.003,cut)*smoothstep(-.009,.004,lip);
  vec3 ink=texture2D(plate,vec2(x+.022*(t-.5),y)).rgb;
  float ridge=abs(lip-.029);
  ink=mix(ink,vec3(.023,.009,.063),1.-smoothstep(.013,.02,lip));
  ink=mix(ink,accent,1.-smoothstep(.004,.012,ridge));
  float flick=fract(x*.98+hash(floor(y*160.))*4.-t*1.53);
  ink+=accent*.52*smoothstep(.77,.99,flick)*smoothstep(.23,.46,abs(y-.5));
  // The portrait crosses the top ink seam. Stroke the 3D silhouette in light.
  float size=height*1.54;
  float cx=.353-.14*(1.-entry)+.042*t+.15*exitTime;
  vec2 q=vec2((x-cx)*width*aspect,p.y-.73)/size+.5;
  if(min(q.x,q.y)>0.&&max(q.x,q.y)<1.){
   vec4 face=texture2D(pose,q);
   vec2 d=vec2(texel*2.,0.);
   float rim=max(max(texture2D(pose,q-d).a,texture2D(pose,q+d).a),
                 max(texture2D(pose,q-d.yx).a,texture2D(pose,q+d.yx).a));
   float gate=smoothstep(.01,.04,y)*smoothstep(0.,.05,cut);
   float alpha=face.a*gate;
   vec3 skin=pow(max(vec3(0.),face.rgb/max(face.a,.01)),vec3(.4545));
   ink=mix(ink,accent,rim*gate);
   ink=mix(ink,skin,alpha);
   opacity=max(opacity,max(rim*gate,alpha));
  }
  float lettering=min(.454,.91*height/(width*aspect)*2.66);
  vec2 v=vec2((x-.68-.17*(1.-entry)+.018*t)/lettering,
             (y-.51)*height*2.66/(lettering*width*aspect))+.5;
  if(min(v.x,v.y)>0.&&max(v.x,v.y)<1.){
   vec4 type=texture2D(title,v);
   ink=mix(ink,type.rgb,type.a*smoothstep(.025,.17,t));
  }
  ink+=accent*.44*max(0.,1.-abs(x-sweep+.051)*9.);
  float scratch=1.-smoothstep(.0,.012,abs(lip+.014));
  opacity=max(opacity,scratch*smoothstep(.02,.15,cut)*step(.53,hash(floor(x*62.))));
  gl_FragColor=vec4(ink,opacity*fade);
 }`;

const smooth=T.MathUtils.smoothstep;
export function createWorkshopCut(renderer,createActor){
 const stage=new T.Scene(),overlay=new T.Scene(),camera=new T.PerspectiveCamera(31,1,.05,10);
 const lens=new T.Camera(),clear=new T.Color(),size=new T.Vector2();
 const key=new T.DirectionalLight('#ffebdf',2.7),rim=new T.DirectionalLight('#ffffff',4);
 key.position.set(-3,4,4);rim.position.set(3,3,-2);
 stage.add(key,rim,new T.HemisphereLight(0xfffaff,0x8a81a6,1.56));
 const uniforms={
  plate:{value:null},title:{value:null},pose:{value:null},progress:{value:0},still:{value:0},
  accent:{value:new T.Color()},aspect:{value:1},texel:{value:0}
 };
 const mat=new T.ShaderMaterial({vertexShader,fragmentShader,uniforms,transparent:true,depthWrite:false,depthTest:false,toneMapped:false});
 const quad=new T.Mesh(new T.PlaneGeometry(2,2),mat);
 quad.frustumCulled=false;overlay.add(quad);
 let actor,art,target,kit,stamp=-1,startTime=null,active=false;
 function clearActor(){
  if(actor){actor.group.removeFromParent();actor.dispose?.();actor=null;}
  art?.dispose();art=null;
 }
 function setup(id){
  clearActor();
  actor=createActor(id);
  if(!actor)return;
  kit=id;
  setCharacterNight(actor.group,true);
  actor.group.traverse(o=>{if(o.isMesh){o.receiveShadow=false;o.castShadow=false;}});
  stage.add(actor.group);
  actor.setMood?.('resting');
  const [,energy,edge]=inks[kit];
  rim.color.set(energy);uniforms.accent.value.set(edge).convertLinearToSRGB();
  art=makeCutArt(kit);
  uniforms.plate.value=art.plate;uniforms.title.value=art.title;
 }
 function draw(now,reduced){
  if(startTime==null)startTime=now;
  const progress=Math.max(0,(now-startTime)/(reduced?920:1420));
  if(progress>=1){active=false;return;}
  renderer.getDrawingBufferSize(size);
  const side=Math.round(T.MathUtils.clamp(size.y*.62,320,768));
  if(!target){
   target=new T.WebGLRenderTarget(side,side,{samples:renderer.capabilities.maxSamples>=2?2:0});
   uniforms.pose.value=target.texture;
  }else target.setSize(side,side);
  uniforms.texel.value=1/side;
  uniforms.progress.value=progress;
  uniforms.still.value=reduced?1:0;
  uniforms.aspect.value=size.x/Math.max(size.y,1);
  const u=reduced?.48:progress;
  const turn=1-(1-smooth(u,.025,.36))**2;
  const ease=smooth(u,.08,.86);
  const teacher=kit==='teacher',sign=kit==='girl'?-1:1;
  const yaw=sign*(-.48+.78*turn-.13*ease);
  actor.group.rotation.y=yaw;
  const pitch=.12*(1-turn)-.025;
  if(teacher)actor.update(u*1.4,{phase:'watching',lookYaw:-yaw*.48,lookPitch:pitch});
  else{
   actor.setMotion({seated:false,speed:0,lookYaw:-yaw*.45,lookPitch:pitch});
   actor.update(u*1.4);
  }
  const y=teacher?2.06:kit==='glasses'?1.408:1.354;
  const span=(teacher?1.23:kit==='glasses'?1.12:1.02)*(.99+.19*(1-turn)-.03*ease);
  camera.position.set(.15*(1-turn),y-.075,span/(2*Math.tan(T.MathUtils.degToRad(camera.fov*.5))));
  camera.lookAt(0,y,0);
  camera.rotateZ(.048+.045*(1-turn));
  const oldTarget=renderer.getRenderTarget(),auto=renderer.autoClear,alpha=renderer.getClearAlpha();
  renderer.getClearColor(clear);
  try{
   renderer.autoClear=false;
   renderer.setRenderTarget(target);
   renderer.setClearColor(0,0);renderer.clear();
   renderer.render(stage,camera);
   renderer.setRenderTarget(oldTarget);
   renderer.render(overlay,lens);
  }finally{
   renderer.setRenderTarget(oldTarget);
   renderer.setClearColor(clear,alpha);renderer.autoClear=auto;
  }
 }
 return {
  start(event,state){
   if(!Object.hasOwn(inks,event.kit)||event.at<=stamp||state.elapsed-event.at>1.25||state.paused)return;
   stamp=event.at;
   if(!actor||kit!==event.kit)setup(event.kit);
   startTime=null;active=!!actor;
  },
  render(state,now,motion){
   if(!active)return;
   if(state?.paused||state?.status!=='playing'||state?.workshop?.kit!==kit||document.hidden){
    active=false;return;
   }
   draw(now,!motion||matchMedia('(prefers-reduced-motion: reduce)').matches);
  },
  dispose(){
   active=false;
   clearActor();target?.dispose();mat.dispose();quad.geometry.dispose();
  }
 };
}
