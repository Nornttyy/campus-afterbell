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
 // Invisibility stays between the completed world and the DOM HUD.
 // No scene copy, refraction of the aim point or second world render.
 const veil=new T.ShaderMaterial({
  transparent:true,depthTest:false,depthWrite:false,toneMapped:false,
  uniforms:{time:{value:0},extent:{value:new T.Vector2()}},
  vertexShader:material.vertexShader,
  fragmentShader:`varying vec2 v;uniform vec2 extent;uniform float time;
   void main(){
    // Distance from a rounded perimeter in fractions of each screen axis.
    // Give wide phones the same coverage at the sides as a desktop, while
    // keeping a clear central window on every aspect ratio.
    vec2 p=2.*v-1.;
    vec2 p2=p*p;
    float d=.5*(1.-sqrt(sqrt(dot(p2,p2)+.36*p2.x*p2.y)));
    if(d>=.352)discard;
    vec2 uv=(v-.5)*min(extent,vec2(2.35));
    float a=uv.x+.67*uv.y,b=uv.y-.79*uv.x;
    float drift=sin(9.*a+1.4*time+1.3*sin(8.*b-.9*time));
    float eddy=sin(15.*b-1.7*time+1.1*drift);
    // Moving toward the centre increases d. Both trains have negative
    // time phase, so the smaller trailing wake travels inwards too.
    // Break up the highlight into travelling ripples. Keep the
    // underlying blue veil continuous where two fronts separate.
    float flow=sin(5.8*a-6.4*b+1.2*time+.92*eddy);
    float front=d+.027*drift+.015*eddy+.011*flow;
    float wave=cos(41.*front-4.6*time);
    float wake=cos(65.*(d+.01*drift-.008*eddy)-6.4*time);
    float crest=smoothstep(-.42,1.,wave)*(.52+.21*eddy+.21*flow);
    float foam=crest*smoothstep(.16,1.,wake);
    float energy=crest+.24*smoothstep(.38,1.,wake);
    float fade=1.-smoothstep(.035,.352,d);
    vec3 tint=mix(vec3(.01,.54,.88),vec3(.008,.801,.99),smoothstep(-.07,.205,front));
    vec3 color=mix(tint,vec3(.22,.97,1.),min(.84,.56*energy+.48*foam));
    float opacity=fade*(.474+.198*energy+.039*drift);
    gl_FragColor=vec4(color,opacity*smoothstep(0.,.26,time));
   }`
 });
 function draw(pass){
  const auto=renderer.autoClear;renderer.autoClear=false;quad.material=pass;
  try{renderer.render(scene,camera);}finally{renderer.autoClear=auto;quad.material=material;}
 }
 return{
  render(snapshot,dt){
   if(snapshot?.role==='student'&&snapshot.status==='playing'&&snapshot.player?.invisible){
    intensity=0;
    const u=veil.uniforms;
    if(!snapshot.paused){
     // All oscillators share a 20-pi period. A second dose extends the
     // effect, so wrap beyond the entrance fade without triggering it again.
     u.time.value+=Math.max(0,dt||0);
     if(u.time.value>20*Math.PI+1)u.time.value-=20*Math.PI;
    }
    // Leave the drone feed clear while the player's wave keeps time.
    if(snapshot.flight)return;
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
