import * as T from './vendor/three.module.js';
import {EXAM_QUESTIONS} from './upper-floors85.js?v=campus-296&rev=454';
import {surfaceDetail} from './surface-detail330.js?v=campus-330&rev=330';

// Both ten-second and two-minute slips print the actual question. Items
// keep their number when they leave a drawer, even after a handoff.
export function printAnswer(c,w,h,n){
    const brush='"Kaiti SC","STKaiti","KaiTi",serif';
    c.fillStyle='#fffdf5';c.fillRect(0,0,w,h);
    c.strokeStyle='#d91e27';c.lineWidth=11;c.beginPath();c.ellipse(w*.50,h*.24,65,94,.10,0,2*Math.PI);c.stroke();
    c.textAlign='center';c.fillStyle='#1d1b18';c.font='bold 144px '+brush;c.fillText(String(n+1),w*.50,h*.34,115);
    c.save();c.translate(w*.49,h*.62);c.rotate(-.044);c.font='bold 47px '+brush;c.fillText('答：',0,0);
    c.font='bold 58px '+brush;c.fillText(EXAM_QUESTIONS[n][1]+'。',0,79,w*.86);
    c.strokeStyle='#2582b4';c.lineWidth=8;c.lineCap='round';c.beginPath();c.moveTo(-57,98);c.quadraticCurveTo(4,86,60,93);c.stroke();c.restore();
}
let leaf;
const paper=new Map();
function printedPage(question){
 if(paper.has(question))return paper.get(question);
 const canvas=document.createElement('canvas');
 canvas.width=320;canvas.height=512;
 const c=canvas.getContext('2d');
 if(!c)return null;
 printAnswer(c,320,512,question);
 const texture=new T.CanvasTexture(canvas);
 texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=2;
 const mat=surfaceDetail(new T.MeshStandardMaterial({color:0xffffff,map:texture,roughness:.94,side:T.DoubleSide}),'paper');
 paper.set(question,mat);
 return mat;
}
export function applyAnswer(prop,question){
 if(!prop||prop.userData.question===question||!Number.isInteger(question)||question<0||
    question>=EXAM_QUESTIONS.length||typeof document==='undefined')return;
 const body=prop.getObjectByName('examKey-body');
 if(!body)return;
 const material=printedPage(question);
 if(!material)return;
 // The batch sampler uses atlas UVs. A numbered slip is printed full bleed
 // across its own sheet. Reuse the same curvature and normal field.
 if(!leaf){
   leaf=new T.PlaneGeometry(.115,.184,10,16);
   const p=leaf.attributes.position,uv=leaf.attributes.uv;
   for(let i=0;i<p.count;i++){
     const u=uv.getX(i),v=uv.getY(i);
     p.setZ(i,.001*(3.2*(u-.5)**2+4*Math.max(0,u+v-1.54)**2+.5*Math.sin(v*4)));
   }
   leaf.computeVertexNormals();
 }
 body.geometry=leaf;body.material=material;
 prop.userData.question=question;
}
