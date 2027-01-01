import * as T from './vendor/three.module.js';
import {smoothFatigue} from './view-tuning55.js?v=campus-281&rev=411';

// Copy the completed world frame, including hands, on the GPU. DOM HUD/text
// remain sharp. No second world render, screen capture or per-frame image read.
export function createStaminaVision(renderer){
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,0,1),size=new T.Vector2();
 const material=new T.ShaderMaterial({depthTest:false,depthWrite:false,toneMapped:false,uniforms:{image:{value:null},amount:{value:0},aspect:{value:1}},vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:`uniform sampler2D image;uniform float amount,aspect;varying vec2 v;
 void main(){
  vec2 offset=v-vec2(.5);float radius=length(offset*vec2(aspect,1.));
  float edge=smoothstep(.10,.68,radius);float spread=amount*edge*.17;
  vec3 color=texture2D(image,v).rgb*.22;float weight=.22;
  for(int i=1;i<=12;i++){float t=float(i)/12.;float w=(1.-t*.65)*.11;vec2 p=clamp(v-offset*spread*t,vec2(.001),vec2(.999));color+=texture2D(image,p).rgb*w;weight+=w;}
  gl_FragColor=vec4(color/weight,1.);
 }`});
 const quad=new T.Mesh(new T.PlaneGeometry(2,2),material);scene.add(quad);let image=null,intensity=0;
 // Render just the local student's outline in display colours, over the
 // finished 3D view but under the HUD. No scene copy or colour grading.
 const veil=new T.ShaderMaterial({
  transparent:true,depthTest:false,depthWrite:false,toneMapped:false,
  uniforms:{time:{value:0},extent:{value:new T.Vector2()}},
  vertexShader:material.vertexShader,
  fragmentShader:`varying vec2 v;uniform vec2 extent;uniform float time;
   void main(){
    vec2 sides=min(v,1.-v)*extent;
    // A rounded distance field keeps the flowing bands joined at corners.
    float d=sides.x*sides.y/max(length(sides),.00001);
    if(d>.175)discard;
    vec2 uv=(v-.5)*extent;
    float a=uv.x+uv.y,b=uv.x-uv.y;
    float flow=.010*sin(12.*a-1.7*time)+.005*sin(22.*b+2.1*time);
    float t=d+flow;
    float crest=sin(139.*t-3.6*time+1.2*sin(5.*b-.9*time));
    float echo=sin(94.*(d-flow)+2.3*time+sin(13.*a+1.2*time));
    float band=smoothstep(.53,1.,crest)*.72+smoothstep(.76,1.,echo)*.35;
    float fade=1.-smoothstep(.008,.156,t);
    vec3 blue=mix(vec3(.035,.31,.99),vec3(.11,.65,1.),smoothstep(0.,.08,d));
    vec3 color=mix(blue,vec3(.50,.95,1.),band);
    gl_FragColor=vec4(color,fade*(.40+.30*band+.05*echo));
   }`
 });
 function draw(pass){
  const auto=renderer.autoClear;renderer.autoClear=false;quad.material=pass;
  try{renderer.render(scene,camera);}finally{renderer.autoClear=auto;quad.material=material;}
 }
 return{
  render(snapshot,dt){
   if(snapshot?.role==='student'&&snapshot.status==='playing'&&snapshot.player?.invisible&&!snapshot.flight){
    intensity=0;
    const u=veil.uniforms;
    if(!snapshot.paused)u.time.value=(u.time.value+Math.max(0,dt||0))%(20*Math.PI);
    renderer.getDrawingBufferSize(size);
    u.extent.value.copy(size).divideScalar(Math.max(1,Math.min(size.x,size.y)));
    draw(veil);return;
   }
   veil.uniforms.time.value=0;
   const active=snapshot?.role==='teacher'&&snapshot.status==='playing'&&!snapshot.workshop;
   const stamina=active?(snapshot.teacher?.stamina??snapshot.player?.stamina??100):100;
   intensity=active?smoothFatigue(intensity,stamina,snapshot.paused?0:dt):0;
   if(intensity<.001){if(stamina>=15)intensity=0;return;}
   renderer.getDrawingBufferSize(size);
   // The default framebuffer already contains display-encoded RGBA pixels.
   // Keep the copy RGBA8 and output it unchanged; SRGB8 copies from the default
   // buffer are not portable across WebGL drivers and can yield a black image.
   if(!image||image.image.width!==size.x||image.image.height!==size.y){image?.dispose();image=new T.FramebufferTexture(size.x,size.y);image.colorSpace=T.NoColorSpace;image.minFilter=image.magFilter=T.LinearFilter;material.uniforms.image.value=image;}
   material.uniforms.amount.value=intensity;material.uniforms.aspect.value=size.x/size.y;
   renderer.copyFramebufferToTexture(image);draw(material);
  },
  reset(){intensity=0;veil.uniforms.time.value=0;},diagnostics:()=>({intensity}),
  dispose(){image?.dispose();veil.dispose();material.dispose();quad.geometry.dispose();}
 };
}
