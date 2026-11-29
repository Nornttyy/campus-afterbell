import {TextureLoader,Texture,NoColorSpace} from './vendor/three.module.js';

// Each character in the atlas stores its writing order in the red channel
// and its chalk grain in alpha. The GPU reveals the strokes on the existing
// enamel without uploading a new full-board texture on every frame.
export function createBoardInk({mat}){
 const atlas=typeof Image==='undefined'?new Texture():new TextureLoader().load(new URL('./assets/chalk-lessons196.webp',import.meta.url).href);
 atlas.colorSpace=NoColorSpace;
 atlas.repeat.set(1/3,1/4);
 const progress={value:0};
 const ink=mat('#f1f1df',{map:atlas,transparent:true,opacity:0,depthWrite:false,roughness:.96});
 ink.onBeforeCompile=shader=>{
  shader.uniforms.inkProgress=progress;
  shader.fragmentShader='uniform float inkProgress;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
   vec4 chalk = texture2D(map, vMapUv);
   diffuseColor.a *= chalk.a * smoothstep(chalk.r, chalk.r + 0.037, inkProgress);
  `);
 };
 ink.customProgramCacheKey=()=>'chalk-lesson-196';
 ink.addEventListener('dispose',()=>atlas.dispose());
 return {material:ink,update(teacher){
  const lesson=teacher?.boardLesson??0;
  atlas.offset.set(lesson%3/3,(3-Math.floor(lesson/3))/4);
  progress.value=teacher?.boardAmount||0;
  ink.opacity=teacher?.boardOpacity||0;
 }};
}
