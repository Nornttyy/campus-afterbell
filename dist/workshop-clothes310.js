import {BufferGeometry,Color,DoubleSide,Float32BufferAttribute,MeshBasicMaterial,SkinnedMesh,Uint16BufferAttribute} from './vendor/three.module.js';
import {useCharacterBaseColor} from './character-materials.js?v=campus-322&rev=326';

// One additional draw per student. These are the GLB's bind coordinates,
// not world-space attachments. Only the enabled workshop needs this mesh.
const patterns=new Map(),instances=new WeakMap();
const fabric=new MeshBasicMaterial({side:DoubleSide,vertexColors:true});
fabric.name='Workshop folds';
fabric.userData.sceneDaylight=true;

function sew(mesh,role){
 const unit=.00145*mesh.userData.unitScale;
 const pos=[],color=[],skin=[],weight=[],index=[];
 const joint=name=>mesh.skeleton.bones.findIndex(b=>b.name.endsWith(name));
 const upper=joint('Spine2'),mid=joint('Spine1'),lower=joint('Spine'),hips=joint('Hips');
 const left=joint('LeftUpLeg'),right=joint('RightUpLeg');
 const shinL=joint('LeftLeg'),shinR=joint('RightLeg');
 const dye=new Color();
 function vertex(x,y,z,hex,shade=1,bindY=y){
  pos.push(x*unit,y*unit,z*unit);
  dye.setHex(hex).multiplyScalar(shade).toArray(color,color.length);
  // Bend the skirt with both upper legs, blending along the central pleat.
  const clamp=t=>Math.max(0,Math.min(1,t));
  if(bindY<340){
   const t=clamp((340-bindY)/66),l=clamp(.5+x/105);
   // Once seated, the edge folds back over the knees, not up at the belt.
   const knee=clamp((273-bindY)/55)*clamp((z+20)/100)*.84;
   if(knee>0){
    skin.push(left,right,shinL,shinR);
    weight.push(l*(1-knee),(1-l)*(1-knee),l*knee,(1-l)*knee);
   }else{
    skin.push(hips,left,right,0);weight.push(1-t,t*l,t*(1-l),0);
   }
  }else{
   const [a,b,t]=bindY>515?[mid,upper,(bindY-515)/55]:
    bindY>455?[lower,mid,(bindY-455)/60]:[hips,lower,(bindY-385)/70];
   skin.push(a,b,0,0);weight.push(1-clamp(t),clamp(t),0,0);
  }
 }
 function panel(n,profile,point){
  const start=pos.length/3;
  profile.forEach((row,j)=>{
   for(let i=0;i<n;i++){
    point(2*Math.PI*i/n,row,i);
    if(!j)continue;
    const a=start+(j-1)*n+i,b=start+(j-1)*n+(i+1)%n;
    index.push(a,b,a+n,b,b+n,a+n);
   }
  });
 }
 // The collar has a rolled lip and an inner lining, so it stays solid
 // looking down from the teacher's camera and when the head turns.
 function collar(profile,tilt,drop,back){
  panel(48,profile,(t,[y,rx,rz,tone])=>{
   const s=Math.sin(t),c=Math.cos(t),front=Math.max(0,c);
   const h=y+tilt*s*front-drop*front**4+back*Math.max(0,-c)**2;
   vertex(rx*s,h,rz*c,tone,1-.16*s-.075*Math.cos(2*t),605);
  });
 }
 function snap(x,y,z,r){
  panel(16,[[1.12,-.48,0x15131b],[1.08,.02,0x241728],[.95,.24,0x9e7128],
   [.78,.45,0xffdc70],[.62,.49,0xc69330],[.49,.53,0xe3b649],[0,.64,0xf0c662]],
   (t,[f,d,tone])=>vertex(x+r*f*Math.sin(t),y+r*f*Math.cos(t),z+r*d,tone,
     1+.38*Math.cos(t-.6)*f,y));
 }
 if(role==='boy'){
  collar([[566,76,72,0x5f1721],[572,107,89,0x891d24],[589,114,102,0xc42b31],
   [600,109,98,0x951c2b],[604,110,99,0x811729],[618,116,106,0xe13f40],
   [629,122,110,0xbd222d],[641,124,111,0xe63a39],[647,119,107,0xf65250],
   [647,111,99,0xe23a39],[639,99,92,0x86202a],[597,56,50,0x531828]],13,13,41);
  // Soft hood bunched up over the back of the shoulders.
  panel(40,[[490,25,8],[513,69,24],[555,100,33],[600,107,43],[637,95,46],[663,80,31],[668,49,6]],
   (t,[y,rx,rz])=>vertex(rx*Math.sin(t),y+8*Math.sin(3*t),rz*Math.cos(t)-72,
    y<540?0xb32530:0xcf2b36,.97+.17*Math.cos(4*t)));
  snap(-5,610,110,10);snap(-5,582,100,9);snap(68,541,72,10);
 }else if(role==='glasses'){
  collar([[561,77,66,0x1a1421],[578,97,86,0x272334],[586,101,91,0x533e65],
   [592,95,90,0x151321],[598,95,92,0x31273e],[611,103,95,0x3e3354],
   [615,100,93,0x1b1726],[623,99,92,0x262131],[649,109,101,0x332940],
   [654,110,103,0x605271],[655,103,97,0x261e30],[651,98,90,0x14121b],[598,55,52,0x0e0e15]],10,14,13);
 }else if(role==='ponytail'){
  collar([[570,74,66,0x151621],[575,92,82,0x1e1e35],[584,95,85,0x38416b],
   [592,94,85,0x1e2031],[600,95,87,0x222436],[632,101,95,0x2c2d48],
   [644,105,97,0x454e79],[647,102,95,0x4a567b],[647,97,88,0x1d1c2c],
   [637,91,82,0x10101b],[593,54,53,0x111320]],-10,12,12);
  snap(54,608,78,9);snap(69,539,71,10);
 }else{
  collar([[590,65,55,0x17162a],[596,79,75,0x222135],[628,80,78,0x292b47],
   [634,80,78,0x403e60],[635,77,74,0x131325],[637,74,71,0xe6e1e4],
   [637,70,66,0xffffff],[605,55,51,0x1b1c2e]],0,8,6);
  snap(0,570,79,10);snap(0,513,84,10);snap(0,453,100,10);
  // Inverted box pleats. A taut waistband closes over the upper folds;
  // the tucked and lit faces alternate at the hem without separate strips.
  panel(60,[[224,138,73,0x111126],[228,139,75,0x202136],[234,139,76,0x2c2e4a],
   [251,138,81,0x292a40],[277,137,90,0x27293e],[310,136,105,0x2a2c41],[339,135,111,0x292a40],
   [375,134,111,0x29293d],[393,132,110,0x1c1d2f],[405,129,108,0x141423]],
   (t,[y,rx,rz,tone],i)=>{
    const fold=[0,1,1,-1,-1][i%5],a=t-.12;
    const d=fold*Math.min(7,(407-y)*.08);
    const axis=t=>Math.sign(t)*Math.pow(Math.abs(t),.76);
    vertex((rx+d)*axis(Math.sin(a)),y+d*.32,5+(rz+d)*axis(Math.cos(a)),
     tone,[1.04,1.25,1.05,.44,.65][i%5],y);
   });
  panel(40,[[391,132,110,0x10101a],[395,134,111,0x291d23],[415,133,110,0x251b21],
   [420,130,107,0x131422],[421,116,96,0x181a28]],(t,[y,rx,rz,tone])=>{
    const axis=t=>Math.sign(t)*Math.pow(Math.abs(t),.8);
    vertex(rx*axis(Math.sin(t)),y,5+rz*axis(Math.cos(t)),tone);
   });
  snap(-20,406,115,6);snap(20,406,115,6);
 }
 const g=new BufferGeometry();
 g.setAttribute('position',new Float32BufferAttribute(pos,3));
 g.setAttribute('color',new Float32BufferAttribute(color,3));
 g.setAttribute('skinIndex',new Uint16BufferAttribute(skin,4));
 g.setAttribute('skinWeight',new Float32BufferAttribute(weight,4));
 g.setIndex(index);
 g.computeVertexNormals();
 return g;
}

export function setWorkshopClothes(mesh,role,enabled){
 let piece=instances.get(mesh);
 if(enabled&&!piece){
  if(!patterns.has(role))patterns.set(role,sew(mesh,role));
  piece=new SkinnedMesh(patterns.get(role),fabric);
  piece.name='Workshop tailoring';
  piece.bind(mesh.skeleton,mesh.bindMatrix);
  piece.frustumCulled=false;
  piece.castShadow=mesh.castShadow;
  useCharacterBaseColor(piece);
  mesh.add(piece);
  instances.set(mesh,piece);
 }
 if(piece)piece.visible=enabled;
}
