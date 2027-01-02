import * as T from './vendor/three.module.js';
import {createOutlineProxy} from './item-outline.js?v=campus-280&rev=458';

// Keep the ordinary model out of both the colour pass and the shadow map.
// Each camera sees the same pose, except for its own first-person body.
const frames=new WeakMap();
export function studentRims(scene){
 const entries=[];
 frames.set(scene,entries);
 return {
  begin(){entries.length=0;},
  add(root,firstPerson=null){
   root.updateMatrixWorld(true);
   entries.push({root,firstPerson});
  },
  dispose(){entries.length=0;frames.delete(scene);}
 };
}

// The mask holds a single union of all visible body parts. Rendering a
// separate expanded shell per mesh would trace the seams around eyes,
// sleeves and hands. The nearest skin depth keeps this contour behind desks.
function makePass(){
 const actors=new T.Scene(),screen=new T.Scene(),view=new T.OrthographicCamera(-1,1,1,-1,0,1);
 const target=new T.WebGLRenderTarget(1,1,{
  format:T.RedFormat,minFilter:T.LinearFilter,magFilter:T.LinearFilter,
  depthTexture:new T.DepthTexture(1,1,T.UnsignedIntType)
 });
 target.texture.name='student-rim-coverage';
 const ink=new T.MeshBasicMaterial({color:0xffffff,toneMapped:false,side:T.DoubleSide});
 const size=new T.Vector2(),clear=new T.Color(),proxies=new WeakMap();
 const edge=new T.ShaderMaterial({
  depthTest:true,depthWrite:false,transparent:true,toneMapped:false,
  uniforms:{shape:{value:target.texture},skinDepth:{value:target.depthTexture},stepUV:{value:new T.Vector2()}},
  vertexShader:`varying vec2 at;
   void main(){at=uv;gl_Position=vec4(position.xy,0.,1.);}`,
  fragmentShader:`varying vec2 at;
   uniform sampler2D shape,skinDepth;
   uniform vec2 stepUV;
   void main(){
    float z=texture2D(skinDepth,at).r;
    if(z>=1.)discard;
    // Sample across the edge at two radii for a soft, narrow inner rim.
    float narrow=1.,wide=1.;
    for(int i=0;i<4;i++){
     vec2 v=vec2(float(i%2),float(i/2))*2.-1.;
     vec2 diag=v*stepUV*.7071;
     vec2 axis=vec2(v.x+v.y,v.x-v.y)*stepUV*.5;
     narrow=min(narrow,min(texture2D(shape,at+diag).r,texture2D(shape,at+axis).r));
     wide=min(wide,min(texture2D(shape,at+diag*1.59).r,texture2D(shape,at+axis*1.59).r));
    }
    gl_FragDepth=z;
    gl_FragColor=vec4(1.,1.,1.,.003+.176*(1.-narrow)+.072*(1.-wide));
    #include <colorspace_fragment>
   }`
 });
 const quad=new T.Mesh(new T.PlaneGeometry(2,2),edge);
 quad.frustumCulled=false;screen.add(quad);
 function addSurface(source){
  if(!source.isMesh||(!source.isSkinnedMesh&&!source.userData.characterSurface)||source.material?.visible===false)return;
  let part=proxies.get(source);
  if(!part){
   part=createOutlineProxy(source,ink);
   proxies.set(source,part);
  }
  part.matrix.copy(source.matrixWorld);
  part.matrixWorldNeedsUpdate=true;
  actors.add(part);
 }
 function draw(renderer,camera,entries){
  actors.clear();
  for(const {root,firstPerson} of entries)if(camera!==firstPerson)root.traverseVisible(addSurface);
  if(!actors.children.length)return;
  const previous=renderer.getRenderTarget(),face=renderer.getActiveCubeFace(),mip=renderer.getActiveMipmapLevel();
  if(previous)size.set(previous.width,previous.height);else renderer.getDrawingBufferSize(size);
  const w=Math.max(1,size.x),h=Math.max(1,size.y);
  if(target.width!==w||target.height!==h)target.setSize(w,h);
  const width=T.MathUtils.clamp(h/597,.84,2.63);
  edge.uniforms.stepUV.value.set(width/w,width/h);
  const auto=renderer.autoClear,alpha=renderer.getClearAlpha();
  renderer.getClearColor(clear);
  try{
   renderer.autoClear=false;
   renderer.setRenderTarget(target);renderer.setClearColor(0,0);renderer.clear();
   renderer.render(actors,camera);
   renderer.setRenderTarget(previous,face,mip);
   renderer.render(screen,view);
  }finally{
   renderer.setRenderTarget(previous,face,mip);renderer.setClearColor(clear,alpha);
   renderer.autoClear=auto;actors.clear();
  }
 }
 return {draw,dispose(){
  target.dispose();target.depthTexture?.dispose();quad.geometry.dispose();edge.dispose();ink.dispose();
 }};
}

// One mask per active view. Normal frames and a lone local user allocate
// no mask. Composite into the existing scene depth before mist and glass.
export function createStudentRimPass(){
 let pass;
 return {
  render(renderer,scene,camera){
   const entries=frames.get(scene);
   if(!entries?.length||!entries.some(entry=>entry.firstPerson!==camera))return;
   (pass??=makePass()).draw(renderer,camera,entries);
  },
  dispose(){pass?.dispose();pass=null;}
 };
}
