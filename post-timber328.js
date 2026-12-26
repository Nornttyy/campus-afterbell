import * as T from './vendor/three.module.js';

// A single upright, including the roundover and the cross cut. Build the
// profile in metres before normalizing to the dimensions of each post.
// The collision envelope allows .10 m. Bound hands reach around the
// sides at .095 m, including during the shoulder motion.
export const POST_RADIUS=.095;
const radius=POST_RADIUS, height=2.06, bevel=.026;
const width=192, sideRows=624, endRows=32, rows=sideRows+endRows;
const shoulder=height-bevel, arc=bevel*Math.PI/2, endLength=arc+radius-bevel;

export function postGeometry(){
 const profile=[],v=[],shade=[];
 function ring(r,y,row,occlusion=1){
  profile.push(new T.Vector2(r,y-height/2));
  v.push((row+.5)/rows);
  shade.push(occlusion);
 }
 ring(0,0,0,.50);
 ring(radius,0,0,.50);
 for(const y of [.023,.094,shoulder])ring(radius,y,y/shoulder*(sideRows-1),y<.03?.82:1);
 for(let j=1;j<=5;j++){
  const a=j*Math.PI/10;
  ring(radius-bevel+bevel*Math.cos(a),shoulder+bevel*Math.sin(a),sideRows-1+endRows*bevel*a/endLength);
 }
 for(let j=1;j<=4;j++){
  const r=(radius-bevel)*(1-j/4);
  ring(r,height,rows-1-endRows*r/endLength);
 }
 const geometry=new T.LatheGeometry(profile,24);
 const uv=geometry.attributes.uv,colors=new Float32Array(uv.count*3);
 for(let i=0;i<uv.count;i++){
  const row=i%profile.length;
  uv.setY(i,v[row]);
  colors.fill(shade[row],3*i,3*i+3);
 }
 geometry.setAttribute('color',new T.BufferAttribute(colors,3));
 geometry.scale(1/radius,1/height,1/radius);
 return geometry;
}

// Periodic value noise. Sampling around the circumference avoids a seam
// on the side, including when a nearby post is seen from behind.
function fibers(){
 let seed=7811;
 const samples=Float32Array.from({length:8192},()=>{
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;
  return seed/2147483648-1;
 });
 return (u,y,count)=>{
  const x=u*count,ix=Math.floor(x),iy=Math.floor(y);
  const fx=x-ix,fy=y-iy,s=fx*fx*(3-2*fx),t=fy*fy*(3-2*fy);
  const a=(ix+count)%count,b=(a+1)%count,k=iy*127;
  const lo=samples[(k+a)&8191]*(1-s)+samples[(k+b)&8191]*s;
  const hi=samples[(k+127+a)&8191]*(1-s)+samples[(k+127+b)&8191]*s;
  return lo*(1-t)+hi*t;
 };
}

export function postTexture(){
 const noise=fibers(),pixels=new Uint8ClampedArray(width*rows*4);
 for(let j=0;j<rows;j++){
  const y=Math.min(j/(sideRows-1),1);
  const d=Math.max(0,j-sideRows+1)*endLength/endRows;
  const r=d<arc?radius-bevel+bevel*Math.cos(d/bevel):endLength-d;
  for(let i=0;i<width;i++){
   const u=(i+.5)/width;
   const grain=u+.012*noise(u,4*y,7)+.004*noise(u,14*y,13);
   const streak=noise(grain,11*y,32);
   let tone=14*noise(grain,6*y,15)+13*streak+9*noise(grain,31*y,74)
    +5*noise(grain,85*y,149)+4*noise(u,628*y,187)-22*Math.max(0,streak-.46);
   if(d>0){
    const a=2*Math.PI*u;
    const rings=Math.hypot(r*Math.cos(a)-.041,r*Math.sin(a)-.015);
    const cut=8*Math.sin(490*rings+1.5*Math.sin(170*rings))-10;
    tone=T.MathUtils.lerp(tone,cut,1-r/radius);
   }
   const k=(j*width+i)*4;
   pixels[k]=193+tone;pixels[k+1]=138+tone;pixels[k+2]=96+tone*.9;pixels[k+3]=255;
  }
 }
 const texture=new T.DataTexture(new Uint8Array(pixels.buffer),width,rows);
 texture.name='upright-wood-grain';
 texture.colorSpace=T.SRGBColorSpace;
 texture.wrapS=T.RepeatWrapping;
 texture.magFilter=T.LinearFilter;texture.minFilter=T.LinearMipmapLinearFilter;
 texture.generateMipmaps=true;texture.anisotropy=4;texture.needsUpdate=true;
 return texture;
}
