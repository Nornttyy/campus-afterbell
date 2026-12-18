import * as T from './vendor/three.module.js';

const finishes={toilet:'tile',cafeteria:'canteen',hotpot:'wood',dorm:'dorm'};

// The image is measured in metres. Projecting onto the existing shell keeps
// grout lines and painted bands continuous across panels and around corners.
export function createWallFinish(ownedTextures,limits=null){
 // The indoor room shell also shares a material with the lift and office.
 const bounds={value:limits?new T.Vector4(limits.minX,limits.minZ,limits.maxX,limits.maxZ):new T.Vector4(-1e4,-1e4,1e4,1e4)};
 const cache=new Map(),image={value:null},active={value:0};
 return {
  set(map){
   const finish=finishes[map];active.value=map==='computer'?2:finish?1:0;
   if(!finish)return;
   if(!cache.has(finish)){
    const path=new URL('./assets/materials/wall-'+finish+'190.png',import.meta.url);
    const t=typeof Image==='undefined'?new T.Texture():new T.TextureLoader().load(path.href);
    t.wrapS=T.RepeatWrapping;t.wrapT=T.ClampToEdgeWrapping;t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;
    cache.set(finish,t);ownedTextures.add(t);
   }
   image.value=cache.get(finish);
  },
  bind(material){
   const prior=material.onBeforeCompile,key=material.customProgramCacheKey();
   material.onBeforeCompile=function(shader,renderer){
    prior.call(this,shader,renderer);
    shader.uniforms.wallFinishBounds=bounds;shader.uniforms.wallFinishImage=image;shader.uniforms.wallFinishActive=active;
    shader.vertexShader='varying vec3 wallFinishPosition;\n'+shader.vertexShader.replace('#include <worldpos_vertex>',
     '#include <worldpos_vertex>\nwallFinishPosition=(modelMatrix*vec4(transformed,1.)).xyz;');
    shader.fragmentShader='uniform vec4 wallFinishBounds;\nuniform sampler2D wallFinishImage;\nuniform float wallFinishActive;\nvarying vec3 wallFinishPosition;\n'+shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
     if(wallFinishActive>1.5){
      // The lab's painted base continues across the window piers. Stop at
      // the classroom face of the corridor partition on shared materials.
      if(wallFinishPosition.y>=0.0 && wallFinishPosition.y<1.14 &&
         wallFinishPosition.x<7.30 &&
         all(greaterThanEqual(wallFinishPosition.xz,wallFinishBounds.xy)) &&
         all(lessThanEqual(wallFinishPosition.xz,wallFinishBounds.zw))){
       diffuseColor.rgb=vec3(.011,.47,.72)*mix(.76,1.0,diffuseColor.g);
      }
     }else if(wallFinishActive>.5){
      vec2 coord=vec2((wallFinishPosition.x+wallFinishPosition.z)/0.96,clamp(wallFinishPosition.y/1.5,0.0,1.0));
      vec4 printColor=texture2D(wallFinishImage,coord);
      if(wallFinishPosition.y>=0.0 && wallFinishPosition.y<1.5 &&
         all(greaterThanEqual(wallFinishPosition.xz,wallFinishBounds.xy)) &&
         all(lessThanEqual(wallFinishPosition.xz,wallFinishBounds.zw))){
       diffuseColor.rgb=mix(diffuseColor.rgb,printColor.rgb,printColor.a);
      }
     }`);
   };
   material.customProgramCacheKey=()=>key+'-wall-print190';
  }
 };
}
