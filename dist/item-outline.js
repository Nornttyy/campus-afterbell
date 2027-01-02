import {sampleSelector} from './render-budget67.js?v=campus-83&rev=458';
import * as T from './vendor/three.module.js';

// A regular Mesh would outline a captured pupil's unposed bind geometry.
// Share the real skeleton, without cloning or mutating the character's joints.
export function createOutlineProxy(source,material){
  const proxy=source.isSkinnedMesh?new T.SkinnedMesh(source.geometry,material):new T.Mesh(source.geometry,material);
  if(source.isSkinnedMesh){proxy.bindMode=source.bindMode;proxy.bind(source.skeleton,source.bindMatrix);proxy.bindMatrixInverse.copy(source.bindMatrixInverse);}
  if(source.morphTargetInfluences)proxy.morphTargetInfluences=source.morphTargetInfluences;
  proxy.matrixAutoUpdate=false;proxy.frustumCulled=false;return proxy;
}
export function syncOutlineProxy(source,proxy){source.updateWorldMatrix(true,false);proxy.matrix.copy(source.matrixWorld);proxy.updateMatrixWorld(true);}

// Render only the selected object's silhouette, then draw a constant-width edge.
// The object geometry, materials and dimensions are never modified.
export function createItemOutline(renderer,{mobile=false}={}){
  const gl=renderer.getContext?.(),choose=sampleSelector(gl,gl?.RG8);
  const four=choose(4),two=choose(2);
  const maskScene=new T.Scene(),screenScene=new T.Scene(),screenCamera=new T.OrthographicCamera(-1,1,1,-1,0,1);
  const mask=new T.WebGLRenderTarget(1,1,{format:T.RGFormat,minFilter:T.LinearFilter,magFilter:T.LinearFilter,depthBuffer:true});
  mask.texture.name='selection-coverage';
  mask.resolveDepthBuffer=false;
  // One depth test for both silhouettes. Only red can grow a rim. Green
  // prevents the rim crossing the fingers, without outlining the fingers.
  const selectedMaterial=new T.MeshBasicMaterial({color:0xff0000,side:T.DoubleSide,toneMapped:false});
  const handMaterial=new T.MeshBasicMaterial({color:0x00ff00,side:T.DoubleSide,toneMapped:false});
  // Black writes depth without producing its own rim. This lets the lip
  // of an open drawer hide the part of a packet that sits behind it.
  const occluderMaterial=new T.MeshBasicMaterial({color:0x000000,side:T.DoubleSide,toneMapped:false});
  const shapes=new T.Group(),covers=new T.Group(),handProxies=new WeakMap();
  maskScene.add(shapes,covers);
  const material=new T.ShaderMaterial({
    transparent:true,depthTest:false,depthWrite:false,toneMapped:false,
    uniforms:{mask:{value:mask.texture},pixel:{value:new T.Vector2(1,1)},texel:{value:new T.Vector2(1,1)}},
    vertexShader:`varying vec2 uv0;void main(){uv0=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader:`
      uniform sampler2D mask;
      uniform vec2 pixel,texel;
      varying vec2 uv0;
      void main(){
        vec2 center=texture2D(mask,uv0).rg;
        if(center.g>.999)discard;
        // Subpixel coverage on the inside, then grow a disk around the
        // silhouette. The old square dilation had wider, jagged diagonals.
        vec2 inside=center*.5;
        float rim=0.;
        for(int i=0;i<4;i++){
          vec2 axis=vec2(float(i%2),float(i/2))*2.-1.;
          inside+=.125*texture2D(mask,uv0+axis*texel*.5).rg;
          vec2 a=vec2(axis.x+axis.y,axis.y-axis.x)*.5*pixel;
          vec2 d=axis*.707107*pixel;
          rim=max(rim,max(texture2D(mask,uv0+a).r,texture2D(mask,uv0+d).r));
          rim=max(rim,max(texture2D(mask,uv0+a*2.).r,texture2D(mask,uv0+d*2.).r));
          rim=max(rim,texture2D(mask,uv0+pixel*axis*vec2(1.848,.765)).r);
          rim=max(rim,texture2D(mask,uv0+pixel*axis*vec2(.765,1.848)).r);
        }
        float outside=1.-min(1.,inside.r+inside.g);
        if(rim<.01)discard;
        gl_FragColor=vec4(.61,.86,1.,rim*outside*.95);
      }`
  });
  const quad=new T.Mesh(new T.PlaneGeometry(2,2),material);screenScene.add(quad);
  let selected=null,occluders=null;const pairs=[],size=new T.Vector2(),clearColor=new T.Color();
  function addMask(root,paint){
    root.traverse(o=>{
      if(!o.isMesh||!o.visible&&!o.userData.rigidInstanceSource)return;
      for(let p=o;p&&p!==root;p=p.parent){
        if(p===selected||p.name==='player-drawer-items'||p.userData.stockAction||!p.visible&&!p.userData.rigidInstanceSource)return;
      }
      const proxy=createOutlineProxy(o,paint);
      shapes.add(proxy);pairs.push([o,proxy]);
    });
  }
  function select(object,blockers=null){
    if(selected===object&&occluders===blockers)return;
    selected=object;occluders=blockers;shapes.clear();pairs.length=0;
    if(!selected)return;
    addMask(selected,selectedMaterial);
    if(occluders)for(const root of occluders)addMask(root,occluderMaterial);
  }
  function coverHand(source){
    if(!source.isMesh||source.material?.visible===false||source===selected)return;
    let proxy=handProxies.get(source);
    if(!proxy){
      proxy=createOutlineProxy(source,handMaterial);
      handProxies.set(source,proxy);
    }
    covers.add(proxy);
    syncOutlineProxy(source,proxy);
  }
  function render(camera,foreground=null){
    if(!selected||!pairs.length)return;
    renderer.getSize(size);
    material.uniforms.pixel.value.set(1/size.x,1/size.y);
    renderer.getDrawingBufferSize?.(size);
    if(mask.width!==size.x||mask.height!==size.y){
      // This second mask is only needed during an interaction. Bound its
      // memory separately since the main HDR framebuffer stays allocated.
      const area=size.x*size.y;
      mask.samples=mobile?(area<=820000?two:0):area<=2200000?four:area<=3900000?two:0;
      mask.setSize(size.x,size.y);
      material.uniforms.texel.value.set(1/size.x,1/size.y);
    }
    for(const [source,proxy] of pairs)syncOutlineProxy(source,proxy);
    covers.clear();
    foreground?.traverseVisible(coverHand);
    const previous=renderer.getRenderTarget(),auto=renderer.autoClear,alpha=renderer.getClearAlpha();renderer.getClearColor(clearColor);
    renderer.setRenderTarget(mask);renderer.setClearColor(0x000000,0);renderer.clear();renderer.render(maskScene,camera);
    renderer.setRenderTarget(previous);renderer.setClearColor(clearColor,alpha);renderer.autoClear=false;renderer.render(screenScene,screenCamera);renderer.autoClear=auto;
  }
  return{select,render,dispose(){mask.dispose();selectedMaterial.dispose();handMaterial.dispose();occluderMaterial.dispose();material.dispose();quad.geometry.dispose();}};
}
