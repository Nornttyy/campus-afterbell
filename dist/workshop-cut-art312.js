import {CanvasTexture,LinearFilter} from './vendor/three.module.js';
import {KITS} from './workshop-kits309.js?v=campus-309&rev=334';

// Ink, energy and edge light for each caster. These colours belong only
// to the cut-in; the classroom light and the character atlas are untouched.
export const inks={
 boy:['#260412','#f01738','#ffb188'],
 glasses:['#0f0a37','#6749ff','#71edff'],
 ponytail:['#021f24','#008e87','#84ffcf'],
 girl:['#320721','#d31c70','#ffc1de'],
 teacher:['#290712','#be2711','#ffca5f']
};
function layer(w,h,paint){
 const c=document.createElement('canvas');c.width=w;c.height=h;
 paint(c.getContext('2d'),w,h);
 const t=new CanvasTexture(c);t.minFilter=LinearFilter;t.generateMipmaps=false;
 return t;
}
function poly(ctx,fill,...points){
 ctx.fillStyle=fill;ctx.beginPath();ctx.moveTo(points[0],points[1]);
 for(let i=2;i<points.length;i+=2)ctx.lineTo(points[i],points[i+1]);
 ctx.closePath();ctx.fill();
}
function streak(ctx,x,y,w,dy,size,color){
 poly(ctx,color,x,y,x+w*.28,y+dy*.28+size,x+w,y+dy);
}
function ring(ctx,x,y,r,stroke,width,from=0,to=2*Math.PI){
 ctx.beginPath();ctx.arc(x,y,r,from,to);ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke();
}
function motif(ctx,kit,accent,bright){
 ctx.save();
 ctx.translate(570,212);
 ctx.shadowColor=accent;ctx.shadowBlur=11;
 if(kit==='glasses'){
  ctx.rotate(-.32);ctx.scale(1,.69);
  for(let i=0;i<7;i++){
   ring(ctx,0,0,225+i*22,i%2?bright:accent,i%3===0?6:2,.85+i*.92,5.85+i*.92);
  }
  ring(ctx,0,0,274,'#fff',3);
 }else if(kit==='teacher'){
  for(const side of [-1,1]){
   ctx.save();ctx.scale(side,1);
   for(const x of [191,395]){
    poly(ctx,'#200311',x,-111,x+38,-104,x+49,157,x+6,157);
    poly(ctx,accent,x,-111,x+7,-104,x+9,157,x+5,157);
   }
   for(const y of [-108,-50]){
    poly(ctx,'#19010d',108,y-8,436,y-8,490,y-30,457,y+8,108,y+13);
    streak(ctx,140,y-8,314,-2,6,bright);
   }
   ctx.restore();
  }
 }else if(kit==='boy'){
  for(let i=0;i<8;i++){
   ctx.rotate(Math.PI*.25);
   const x=270+40*Math.sin(i*8);
   poly(ctx,'#100819',49,15,187,-31,179,-10,x,-68,x-17,-33,540,-119,x-42,8,x-18,-34,113,39,138,7);
   poly(ctx,bright,104,0,181,-30,172,-13,x,-73,185,-20,192,-36);
  }
 }else if(kit==='girl'){
  for(let i=0;i<10;i++){
   ctx.rotate(Math.PI/5);
   ctx.save();ctx.translate(170,0);ctx.rotate(.33);
   poly(ctx,'#200825',0,0,175,-10,175,-28,190,-28,190,28,175,28,175,10);
   streak(ctx,2,0,174,-9,3,bright);streak(ctx,176,-26,13,0,4,bright);
   ctx.restore();
  }
 }else{
  for(let i=0;i<14;i++){
   ctx.rotate(.45);
   ctx.fillStyle=i%2?'#07161d':accent;
   ctx.fill(new Path2D('M100 -30 Q237 -134 414 29 Q276 -26 175 17 L228 30 Q130 47 100 -30'));
  }
 }
 ctx.restore();
}
export function makeCutArt(kit){
 const [dark,accent,bright]=inks[kit];
 let seed=121;
 const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
 const plate=layer(1600,420,(ctx,w,h)=>{
  const bloom=ctx.createRadialGradient(570,205,40,570,205,890);
  bloom.addColorStop(0,bright);bloom.addColorStop(.24,accent);
  bloom.addColorStop(.57,dark);bloom.addColorStop(1,'#090717');
  ctx.fillStyle=bloom;ctx.fillRect(0,0,w,h);
  ctx.fillStyle='#04041466';
  for(let i=0;i<47;i++)for(let j=0;j<160;j++){
   const x=j*11+(i%2)*5.5,y=i*10;
   const r=Math.min(4,.7+Math.abs(x-730)*.005);
   ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();
  }
  for(let i=0;i<154;i++){
   const a=random()*Math.PI*2,s=Math.sin(a),c=Math.cos(a),r=70+random()*470;
   const x=570+c*r,y=205+s*r*.67;
   poly(ctx,i%3===0?'#03001170':bright+'4a',x,y,570+c*1300,205+s*871,570+c*1300+15,205+s*871+random()*26);
  }
  motif(ctx,kit,accent,bright);
  // Quiet area under the lettering, so long names hold up on phones.
  const shade=ctx.createLinearGradient(640,0,1400,0);
  shade.addColorStop(0,'#03011000');shade.addColorStop(.41,'#070519c9');shade.addColorStop(1,'#080417b0');
  ctx.fillStyle=shade;ctx.fillRect(640,0,960,h);
  for(let i=0;i<140;i++){
   const x=random()*w,y=random()*h;
   if(x>780&&x<1340&&y>80&&y<337)continue;
   streak(ctx,x,y,(x<590?-1:1)*(random()*246+9),random()*9-4,random()*5+1,i%4===0?'#fff8ef':i%3===0?accent:bright+'ab');
  }
  for(let i=0;i<32;i++){
   const x=random()*w,y=random()*h;
   if(x>780&&x<1340&&y>80&&y<337)continue;
   const r=random()*12;
   poly(ctx,i%2?'#fffae9':bright,x-r,y,x,y-r*1.65,x+r*.55,y,x,y+r*1.65);
  }
 });
 const title=layer(1024,384,(ctx,w,h)=>{
  const profile=KITS[kit],label=profile.reference;
  const word=profile.skills[3].name;
  const width=Math.min(786,224*word.length);
  const left=(w-width)*.5;
  ctx.translate(0,18);ctx.transform(1,-.027,-.14,1,38,0);
  // Tapered ink underlines and an accent-colour name strip.
  streak(ctx,left-22,294,width+72,-10,19,accent);
  streak(ctx,left+42,311,width-26,-18,6,bright);
  const nameW=label.length*44+54;
  poly(ctx,bright,left-5,37,left+nameW,37,left+nameW-12,92,left-5,92);
  ctx.fillStyle=dark;ctx.textBaseline='middle';ctx.textAlign='center';
  ctx.font='bold 39px Campus,"PingFang SC",sans-serif';
  ctx.fillText(label,left+nameW*.5-6,65,nameW-20);
  for(let i=0;i<3;i++)poly(ctx,bright,left+nameW+9+16*i,37,left+nameW+20+16*i,37,left+nameW+1+16*i,91,left+nameW-11+16*i,91);
  const size=Math.min(209,Math.floor(width/word.length));
  ctx.font='900 '+size+'px "STKaiti","KaiTi",Campus,serif';
  const paint=ctx.createLinearGradient(0,122,0,300);
  paint.addColorStop(0,'#ffffff');paint.addColorStop(.72,'#fffbe9');paint.addColorStop(1,bright);
  ctx.lineJoin='round';
  for(let i=0;i<word.length;i++){
   const x=left+width*(i+.5)/word.length,y=208+(i%2)*7;
   ctx.save();ctx.translate(x,y);ctx.rotate(i%2?.025:-.045);
   ctx.scale(1,Math.min(1.34,194/size));
   ctx.strokeStyle=accent;ctx.lineWidth=15;ctx.strokeText(word[i],-6,8);
   ctx.strokeStyle='#080414';ctx.lineWidth=14;ctx.strokeText(word[i],0,1);
   ctx.lineWidth=3;ctx.strokeStyle='#fffcf2';ctx.strokeText(word[i],0,0);
   ctx.fillStyle=paint;ctx.fillText(word[i],0,0);ctx.restore();
  }
 });
 return {plate,title,dispose(){plate.dispose();title.dispose();}};
}
