import * as T from './vendor/three.module.js';

// One tile per finish, shared across the campus. R is a signed change in
// reflectance, G modulates roughness. Neither channel contains baked lighting.
// [metres per tile, diffuse gain, roughness gain]
const finishes={
 enamel:[.41,.105,.12],fabric:[.32,.28,.1],steel:[.56,.19,.14],
 oak:[.84,.265,.085],polymer:[.28,.137,.11],ceramic:[.58,.075,.068],
 rubber:[.23,.185,.09],stone:[.72,.245,.14],paper:[.23,.10,.06]
};
const tiles=new Map(),bound=new WeakMap();
const size=256,turn=Math.PI*2;
function makeTile(kind){
 // Periodic noise fields with independent pitches along each axis. Even
 // the long grain is continuous across the repeat boundaries.
 let seed=330;
 function sample(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2147483648-1;}
 function noise(nx,ny=nx){
  const grid=Float32Array.from({length:nx*ny},sample);
  return (u,v)=>{
   const x=u*nx+nx,y=v*ny+ny,i=Math.floor(x),j=Math.floor(y);
   const l=i%nx,r=(i+1)%nx,a=j%ny*nx,b=(j+1)%ny*nx;
   const dx=x-i,dy=y-j,s=dx*dx*(3-2*dx),t=dy*dy*(3-2*dy);
   return ((1-s)*grid[a+l]+s*grid[a+r])*(1-t)+((1-s)*grid[b+l]+s*grid[b+r])*t;
  };
 }
 const cloud=noise(6),dapple=noise(24),grain=noise(78),line=noise(5,152),warp=noise(96,4),flow=noise(3,5);
 const data=new Uint8Array(size*size*2);
 let total=0;
 for(let y=0,i=0;y<size;y++)for(let x=0;x<size;x++){
  const u=x/size,v=y/size,base=cloud(u,v),mid=dapple(u,v),fine=grain(u,v),dot=sample();
  let light;
  switch(kind){
   case 'enamel':light=.21*base+.19*mid+.40*fine+.42*dot+.11*warp(u,v);break;
   case 'steel':light=.63*line(u,v)+.26*flow(u,v)+.27*dot+.18*mid;break;
   case 'oak':{
    const h=v+.022*flow(u,v)+.028*Math.sin(turn*u)+.002*mid;
    const grainPhase=turn*13*h+1.22*base;
    const ring=Math.sin(grainPhase);
    const fineRing=Math.sin(3*grainPhase+.71*ring);
    const streak=line(u,h),vessels=Math.max(0,-streak-.42);
    light=.14*base+.34*ring+.16*fineRing-.46*Math.pow(.5-.5*ring,6)+.32*streak-.46*vessels+.13*dot;
    break;
   }
   case 'fabric':{
    const a=Math.cos(turn*x/4),b=Math.cos(turn*y/4);
    const yarn=((x>>2)^(y>>2))&1;
    light=.26*base+.24*warp(u,v)+.21*line(u,v)+.13*dot+.38*(yarn?a:b)+.11*(yarn?b:a);break;
   }
   case 'polymer':light=.2*mid+.24*base+.47*fine+.48*dot-.24*Math.max(0,fine+dot-.8);break;
   case 'ceramic':light=.44*base+.26*mid+.18*fine+.24*dot;break;
   case 'rubber':light=.28*mid+.43*dot+.39*fine-.42*Math.max(0,Math.cos(turn*(x+y)/8)-.42);break;
   case 'stone':light=.35*base+.32*mid+.18*fine+.19*dot+(fine<-.5?-.54:fine>.6?.45:0);break;
   case 'paper':light=.31*line(u,v)+.26*warp(u,v)+.39*dot+.23*mid+.2*fine;break;
  }
  total+=data[i++]=Math.round(127.5+Math.max(-1,Math.min(1,light))*127);
  data[i++]=Math.round(127.5+Math.max(-1,Math.min(1,.48*fine+.32*dot-.52*light))*127);
 }
 // Keep the average colour constant when minified to a single pixel.
 const bias=Math.round(total/(size*size)-127.5);
 for(let i=0;i<data.length;i+=2)data[i]=Math.min(255,Math.max(0,data[i]-bias));
 const tile=new T.DataTexture(data,size,size,T.RGFormat);
 tile.name='campus-detail-'+kind;tile.wrapS=tile.wrapT=T.RepeatWrapping;
 tile.magFilter=T.LinearFilter;tile.minFilter=T.LinearMipmapLinearFilter;
 tile.generateMipmaps=true;tile.anisotropy=2;tile.needsUpdate=true;
 return tile;
}
const varyings='varying vec3 vSurfacePoint330;\nvarying vec3 vSurfaceAxes330;\n';
const vertex=`
 #include <project_vertex>
 mat3 basis330=mat3(modelMatrix);
 #ifdef USE_INSTANCING
  basis330=basis330*mat3(instanceMatrix);
 #endif
 vec3 span330=max(vec3(0.00001),vec3(length(basis330[0]),length(basis330[1]),length(basis330[2])));
 vSurfacePoint330=transformed*span330;
 vSurfaceAxes330=objectNormal/span330;
`;
const fragment=`
 #include <roughnessmap_fragment>
 vec3 p330=vSurfacePoint330*surfaceResponse330.x;
 vec3 axes330=normalize(vSurfaceAxes330);
 axes330*=axes330;
 axes330*=axes330;
 axes330/=max(0.00001,axes330.x+axes330.y+axes330.z);
 vec2 finish330=(texture2D(surfaceTile330,p330.zy).rg*axes330.x+
                 texture2D(surfaceTile330,p330.xz).rg*axes330.y+
                 texture2D(surfaceTile330,p330.xy).rg*axes330.z)*2.0-1.0;
 diffuseColor.rgb*=1.0+finish330.r*surfaceResponse330.y;
 roughnessFactor=clamp(roughnessFactor+finish330.g*surfaceResponse330.z,0.045,1.0);
`;
// Preserve authored colour maps and the school's existing daylight shaders.
// Object coordinates follow opening doors. Column lengths undo nonuniform
// scaling of shared unit boxes without moving the marks as a door rotates.
export function surfaceDetail(material,kind,strength=1,scale=1){
 if(!material?.isMeshStandardMaterial||bound.has(material))return material;
 const [metres,diffuse,roughness]=finishes[kind];
 if(!tiles.has(kind))tiles.set(kind,{map:makeTile(kind),users:0});
 const record=tiles.get(kind);
 record.users++;bound.set(material,record);
 const previous=material.onBeforeCompile,key=material.customProgramCacheKey();
 const response=new T.Vector3(1/(metres*scale),strength*diffuse,strength*roughness);
 material.onBeforeCompile=function(shader,renderer){
  previous.call(this,shader,renderer);
  shader.uniforms.surfaceTile330={value:record.map};
  shader.uniforms.surfaceResponse330={value:response};
  shader.vertexShader=varyings+shader.vertexShader.replace('#include <project_vertex>',vertex);
  shader.fragmentShader=varyings+'uniform sampler2D surfaceTile330;\nuniform vec3 surfaceResponse330;\n'+
   shader.fragmentShader.replace('#include <roughnessmap_fragment>',fragment);
 };
 material.customProgramCacheKey=()=>key+'-surface330';
 material.addEventListener('dispose',function release(){
  material.removeEventListener('dispose',release);
  if(--record.users===0){record.map.dispose();tiles.delete(kind);}
 });
 material.needsUpdate=true;
 return material;
}
