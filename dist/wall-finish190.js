import * as T from './vendor/three.module.js';

const finishes={toilet:'tile',cafeteria:'canteen',hotpot:'wood',dorm:'dorm'};

// One repeat spans two metres on both the aisle and teaching platform.
export function drawWashroomTiles(c,w,h,relief=false){
 const pitch=w/8,inset=.0075*pitch;
 c.fillStyle=relief?'#56ff00':'#949eae';c.fillRect(0,0,w,h);
 for(let y=0;y<8;y++)for(let x=0;x<8;x++){
  const tone=(x*47+y*19+x*y*13+x*x*31+y*y*53)%11;
  c.fillStyle=relief?`rgb(192,${179+tone*3},0)`:`rgb(${163+tone},${172+tone},${182+tone})`;
  c.fillRect(x*pitch+inset,y*pitch+inset,pitch-2*inset,pitch-2*inset);
 }
}

// The image is measured in metres. Projecting onto the existing shell keeps
// grout lines and painted bands continuous across panels and around corners.
export function createWallFinish(ownedTextures,limits=null,room=null){
 // The indoor room shell also shares a material with the lift and office.
 const bounds={value:limits?new T.Vector4(limits.minX,limits.minZ,limits.maxX,limits.maxZ):new T.Vector4(-1e4,-1e4,1e4,1e4)};
 const washroom={value:false},inside={value:room?new T.Vector4(room.minX-.005,room.minZ-.005,room.maxX+.005,room.maxZ+.005):bounds.value};
 const cache=new Map(),image={value:null},active={value:0};
 return {
  set(map){
   washroom.value=map==='toilet';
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
    shader.uniforms.washroomFinish=washroom;shader.uniforms.washroomBounds=inside;
    shader.vertexShader='varying vec3 wallFinishPosition;\n'+shader.vertexShader.replace('#include <worldpos_vertex>',
     '#include <worldpos_vertex>\nwallFinishPosition=(modelMatrix*vec4(transformed,1.)).xyz;');
    shader.fragmentShader='uniform vec4 wallFinishBounds,washroomBounds;\nuniform bool washroomFinish;\nuniform sampler2D wallFinishImage;\nuniform float wallFinishActive;\nvarying vec3 wallFinishPosition;\n'+shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
     vec2 washroomEdge=min(wallFinishPosition.xz-washroomBounds.xy,washroomBounds.zw-wallFinishPosition.xz);
     if(washroomFinish && min(washroomEdge.x,washroomEdge.y)>=0. && min(washroomEdge.x,washroomEdge.y)<.045){
      float y=wallFinishPosition.y;
      if(y<1.145){
       // Eight 125 mm courses, mirrored at the middle joint of the dado.
       // Stay inside the opaque four-row band of the existing tile atlas.
       float r=clamp(y-.14,0.,1.);
       float u=wallFinishPosition.x+wallFinishPosition.z;
       vec2 tileUV=vec2(u*2.,.04+.64*(1.-abs(2.*r-1.)));
       vec3 glaze=texture2D(wallFinishImage,tileUV).rgb;
       float tint=fract(dot(floor(vec2(u,r)*8.),vec2(.341,.731)));
       float shade=.78+.045*tint-.22*smoothstep(1.03,1.14,y);
       diffuseColor.rgb=glaze*vec3(1.065,.942,.977)*shade;
      }else{
       diffuseColor.rgb*=vec3(1.015,.96,.895)*(1.-.27*smoothstep(3.60,4.04,y));
      }
     }else if(wallFinishActive>1.5){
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
