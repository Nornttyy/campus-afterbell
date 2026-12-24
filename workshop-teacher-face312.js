import {CanvasTexture,SRGBColorSpace} from './vendor/three.module.js';

// One half-face per expression. The centre seam is shared, so the brush
// strokes meet cleanly when reflected across the teacher's nose.
function teacherPaint(){
 const canvas=document.createElement('canvas');
 canvas.width=canvas.height=768;
 const ctx=canvas.getContext('2d'),black='#110e15';
 function paint(d,color=black){
  const path=new Path2D(d);
  ctx.fillStyle=color;ctx.fill(path);
  return path;
 }
 for(const closed of [false,true]){
  ctx.save();
  ctx.setTransform(closed?-4:4,0,0,-4,closed?768:0,944*4);
  // A split pen nib over the bridge, with two tails at each brow.
  paint('M0 929 L14 914 L5 900 L0 886 L0 898 L3 908 L0 914 Z');
  paint('M15 922 L25 912 L18 897 L27 900 L22 894 L9 890 L19 911 Z');
  paint('M52 916 Q59 920 67 917 L59 910 L70 899 L52 907 Z');
  paint('M57 898 L72 893 L77 880 L69 889 Z');
  // Swept cheek stroke. It passes between the mouth and the existing
  // convex eye, then splits towards the temple.
  paint('M36 824 Q66 829 81 859 L86 869 L86 853 L83 847 L91 849 L82 837 Q66 828 36 824 Z');
  paint('M92 842 Q88 827 80 822 L90 827 L86 816 L86 822 L69 815 Q82 824 92 842 Z');
  if(!closed){
   paint('M42 824 Q66 838 85 845 Q77 811 42 824 Z');
   const white=ctx.createLinearGradient(68,835,73,822);
   white.addColorStop(0,'#dfa694');white.addColorStop(.45,'#fff5ec');white.addColorStop(1,'#fff9f6');
   const sclera=paint('M48 824.5 Q69 835 81.5 841.5 Q73 815 48 824.5 Z',white);
   ctx.save();ctx.clip(sclera);
   ctx.beginPath();ctx.ellipse(66,829,5.25,9,.15,0,2*Math.PI);
   ctx.fillStyle='#180910';ctx.fill();
   ctx.restore();
  }else paint('M43 823 Q70 825 84 840 Q69 821 43 823 Z');
  ctx.restore();
 }
 const map=new CanvasTexture(canvas);
 map.colorSpace=SRGBColorSpace;map.anisotropy=4;
 return map;
}

const faces=new WeakMap();
let paintMap=null,users=0;
// Install on the individual cast300 material before its lighting variants
// are cached. Bind-space coordinates follow the skinned head at every angle.
// The slot precedes the real ink effect, and only the face island receives it.
export function bindTeacherFace(mesh){
 if(faces.has(mesh))return;
 const material=mesh.material,original=material.onBeforeCompile,key=material.customProgramCacheKey;
 const atlas={value:null},enabled={value:false};
 function toggle(on){
  if(on===enabled.value)return;
  if(on){
   atlas.value=paintMap??=teacherPaint();users++;
  }else{
   atlas.value=null;
   if(--users===0){paintMap.dispose();paintMap=null;}
  }
  enabled.value=on;
 }
 faces.set(mesh,toggle);
 material.addEventListener('dispose',()=>{toggle(false);faces.delete(mesh);});
 material.customProgramCacheKey=()=>key.call(material)+'-teacher-face312';
 material.onBeforeCompile=function(shader,renderer){
  original.call(this,shader,renderer);
  shader.uniforms.facePaint312=atlas;shader.uniforms.faceOn312=enabled;
  shader.fragmentShader='uniform sampler2D facePaint312; uniform bool faceOn312;\n'+shader.fragmentShader.replace('// workshop-fabric-slot',`
    if(faceOn312 && skinPoint.w>.5 && skinPoint.z>24. && skinPoint.y>752.){
     vec2 uv312=vec2(abs(skinPoint.x),skinPoint.y-752.)/192.;
     vec4 mark=texture2D(facePaint312,uv312);
     if(castLids>0.)mark=mix(mark,texture2D(facePaint312,vec2(1.-uv312.x,uv312.y)),castLids);
     diffuseColor.rgb=mix(diffuseColor.rgb,mark.rgb,mark.a*smoothstep(24.,36.,skinPoint.z));
    }`);
 };
}

export function createWorkshopTeacherFace(actor){
 const switches=[];
 actor.group.traverse(mesh=>{const toggle=faces.get(mesh);if(toggle)switches.push(toggle);});
 function setEnabled(on){for(const toggle of switches)toggle(Boolean(on));}
 return {setEnabled,dispose(){setEnabled(false);switches.length=0;}};
}
