import * as T from './vendor/three.module.js';
import {useCharacterBaseColor} from './character-materials.js?v=campus-334&rev=401';
import {buildWorkshopHair} from './workshop-hair310.js?v=campus-310&rev=310';
import {paintWorkshopFace,workshopFace} from './workshop-face310.js?v=campus-310&rev=350';

// In the four immutable cast300 GLBs the cap, face, specs, and school
// pin precede the first jacket vertex. Keep the authored skin weights,
// hands, and morph corrections. The classroom still uses its original index.
const firstJacket={boy:2251,glasses:2045,ponytail:2346,girl:2295};
const bodies=new WeakMap(),registrations=new WeakMap(),heads=new Map();
export function workshopBody(source,role,castUnit){
 if(!Object.hasOwn(firstJacket,role))return source;
 if(!bodies.has(source)){
  const body=new T.BufferGeometry();
  for(const [key,a] of Object.entries(source.attributes))body.setAttribute(key,a);
  const idx=source.index.array,first=firstJacket[role],keep=[];
  // The thin metal rims are a second island after the collar, outside
  // the contiguous face block. Exclude them from depth passes as well.
  const isBody=i=>i>=first&&source.attributes.position.getY(i)<660*castUnit;
  for(let k=0;k<idx.length;k+=3){
   const a=idx[k],b=idx[k+1],c=idx[k+2];
   if(isBody(a)&&isBody(b)&&isBody(c))keep.push(a,b,c);
  }
  body.setIndex(keep);
  bodies.set(source,body);
  source.addEventListener('dispose',()=>{body.dispose();bodies.delete(source);});
 }
 return bodies.get(source);
}

const rings=[[627,4,52,41],[637,43,79,4],[664,79,101,-56],[704,109,115,-94],
 [754,127,122,-112],[800,133,124,-121],[850,136,121,-124],[890,130,108,-117],
 [925,108,84,-98],[947,78,56,-68],[960,35,24,-36],[964,0,-5,-5]];
const power=(n,p)=>Math.sign(n)*Math.abs(n)**p;
function surface(rows,steps,point,loop=true){
 const g=new T.BufferGeometry(),p=[],index=[];
 for(let j=0;j<rows;j++)for(let i=0;i<steps;i++){
  p.push(...point(j,Math.PI*2*i/steps));
  if(!j||(!loop&&i===steps-1))continue;
  const a=(j-1)*steps+i,b=(j-1)*steps+(i+1)%steps;
  index.push(a,b,a+steps,b,b+steps,a+steps);
 }
 g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(index);g.computeVertexNormals();return g;
}
function faceShape(role){
 const g=surface((rings.length-1)*3+1,56,(j,t)=>{
  const i=Math.min(rings.length-2,Math.floor(j/3)),a=j/3-i;
  const [y,r,front,back]=rings[i].map((v,k)=>T.MathUtils.lerp(v,rings[i+1][k],a));
  const jaw=T.MathUtils.smoothstep(y,628,763);
  const x=r*power(Math.sin(t),.88)*(1+(1-jaw)*(role==='boy'?.045:role==='girl'?-.055:0));
  const c=power(Math.cos(t),.80);
  let z=(front+back+c*(front-back))*.5;
  if(c>0){
   const bump=(u,v,w,h)=>Math.exp(-(((x-u)/w)**2+((y-v)/h)**2));
   if(role==='glasses')z+=14*bump(0,740,13,15)+6*bump(0,759,11,36);
   z+=3*bump(0,705,24,11);
   z-=2*bump(54*Math.sign(x),780,35,16);
  }
  return [x,y,z];
 });
 return g;
}

// Contoured fabric shell; the lower seam cuts up over the nose and the
// upper edge tucks underneath the locks. Highlights follow the folds.
function eyeWrap(part){
 const section=[[0,-10],[0,0],[.045,2],[.27,1.6],[.52,3],[.72,2],[.95,2],[1,.6],[1,-11]];
 function sample(t,h,d){
  const s=power(Math.sin(t),.88),c=power(Math.cos(t),.8);
  const front=Math.max(0,c);
  const y0=738+33*s*s+15*Math.exp(-Math.abs(s)*11)*front;
  const y1=833+12*s*s+6*s;
  return [(142+d)*s,y0+(y1-y0)*h,(136+d+4*front)*c+2*Math.sin(6*t+h*3)*front];
 }
 part(surface(section.length,64,(j,t)=>sample(t,...section[j])),0x21202c,'mask');
 for(const dir of [-1,1]){
  for(const [a,b,h1,h2,size] of [[.06,.75,.34,.55,.043],[.58,1.26,.35,.19,.032],[.88,1.48,.71,.8,.023]]){
   part(surface(2,24,(j,i)=>{
    const u=Math.min(1,i*12/Math.PI/23),height=h1+(h2-h1)*Math.sqrt(u)+(j-.5)*size*Math.sin(u*Math.PI);
    return sample(dir*(a+(b-a)*u),height,4);
   },false),0x575368,'mask');
  }
 }
}
// Copy the existing convex shells, not the old head or the eyewear.
// The original UV tag is shared by sclera and pupil. Re-centre the pair
// a little lower to clear the new hairline while retaining its depth.
function schoolEyes(source,unit,role){
 const {position,normal,uv}=source.attributes,ids=new Map(),points=[],normals=[],indices=[];
 const cy={boy:805,girl:804,ponytail:826.1}[role],cx={boy:64.25,girl:62.25,ponytail:59.2}[role];
 // The workshop face has round sockets. Restore the height of the
 // shell fitted to the school bob's shallower eyelids before recentering.
 // Centre the revised classroom eyes on the original workshop sockets.
 // Undo the taller upper arch and extra depth of the ponytail's domes.
 const pony=role==='ponytail';
 const height=role==='girl'?1/.93:pony?.93:1;
 // Fit the school shell back to the workshop's round socket. Account
 // for the forward rim and keep its projection in front of the cheek.
 const width=pony?1.075:1,depth=pony?1/1.196:1;
 const baseZ=pony?108.4:100;
 for(const i of source.index.array){
  if(uv.getY(i)<=.5)continue;
  if(!ids.has(i)){
   ids.set(i,points.length/3);
   const x=position.getX(i)/unit,z=position.getZ(i)/unit;
   points.push(Math.sign(x)*(64+(Math.abs(x)-cx)*width),
    776+(position.getY(i)/unit-cy)*height,96+(z-baseZ)*depth);
   const nx=normal.getX(i)/width,ny=normal.getY(i)/height,nz=normal.getZ(i)/depth;
   const length=Math.hypot(nx,ny,nz)||1;
   normals.push(nx/length,ny/length,nz/length);
  }
  indices.push(ids.get(i));
 }
 // The classroom sockets share the skin edge. In the workshop they sit
 // over a different face. Roll the cut edge behind it to close both temples.
 if(role==='girl'){
  const border=new Map();
  for(let i=0;i<indices.length;i+=3){
   for(let j=0;j<3;j++){
    const a=indices[i+j],b=indices[i+(j+1)%3];
    if(!border.delete(b+','+a))border.set(a+','+b,[a,b]);
   }
  }
  let rim=Array.from(border.values());
  for(const [shrink,depth] of [[.992,2],[.971,3],[.92,4],[.85,5]]){
   const next=new Map(),loop=[];
   for(const [a,b] of rim){
    for(const id of [a,b])if(!next.has(id)){
     const x=points[id*3],y=points[id*3+1],z=points[id*3+2];
     const dx=x-Math.sign(x)*64,dy=y-776;
     const factor=shrink;
     next.set(id,points.length/3);
     points.push(x+dx*(factor-1),y+dy*(factor-1),z-depth);
     const nz=.95-depth*.32,len=Math.hypot(dx/45,dy/44,nz);
     normals.push(dx/45/len,dy/44/len,nz/len);
    }
    const c=next.get(a),d=next.get(b);
    indices.push(b,a,c,b,c,d);
    loop.push([c,d]);
   }
   rim=loop;
  }
 }
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(points,3));
 geo.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
 geo.setIndex(indices);
 return geo;
}
export function workshopShape(role,source,castUnit){
 const pos=[],nor=[],uv=[],colors=[],idx=[];
 function part(g,hex,kind='hair'){
  if(!g.attributes.normal)g.computeVertexNormals();
  const offset=pos.length/3,{position:p,normal:n}=g.attributes,base=new T.Color(hex);
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
   const nx=n.getX(i),ny=n.getY(i),nz=n.getZ(i);
   pos.push(x,y,z);nor.push(nx,ny,nz);
   let k=.96+.12*ny-.045*nx;
   if(kind==='skin'){
    k*=1-.17*T.MathUtils.smoothstep(y,810,880);
    k*=.85+.15*T.MathUtils.smoothstep(y,645,703);
    uv.push(.5+x/320,z>0?(y-654)/200:-1);
   }else if(kind==='eye')uv.push(0,2);
   else uv.push(kind==='mask'?0:-1,-1);
   colors.push(base.r*k,base.g*k,base.b*k);
  }
  const count=g.index?.count??p.count;
  for(let i=0;i<count;i++)idx.push(offset+(g.index?g.index.getX(i):i));
  g.dispose();
 }
 const skin=({boy:0xffc79e,ponytail:0xffd3b8,girl:0xffd4c1,glasses:0xffccb2})[role];
 part(faceShape(role),skin,'skin');
 part(new T.CylinderGeometry(53,55,118,20).translate(0,624,-5),0xe9a17e,'neck');
 for(const side of [-1,1]){
  const ear=(r,h,z)=>new T.SphereGeometry(1,14,10).scale(r,h,15).rotateZ(-side*.26).translate(131*side,739,z);
  part(ear(24,42,5),skin,'ear');part(ear(13,28,10),0xdf9075,'ear');
 }
 if(role==='glasses')eyeWrap(part);
 else part(schoolEyes(source,castUnit,role),0xfffafa,'eye');
 buildWorkshopHair(role,part);
 const geo=new T.BufferGeometry();
 for(const [name,array,size] of [['position',pos,3],['normal',nor,3],['color',colors,3],['uv',uv,2]])geo.setAttribute(name,new T.Float32BufferAttribute(array,size));
 geo.setIndex(idx);geo.computeBoundingSphere();return geo;
}

function mount(ctx){
 const {mesh,head,castUnit,role}=ctx;
 if(!heads.has(role))heads.set(role,{geometry:workshopShape(role,mesh.geometry,castUnit),atlas:workshopFace(role),count:0});
 const shared=heads.get(role);shared.count++;
 const obj=new T.Mesh(shared.geometry,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}));
 obj.name='workshop-head-'+role;
 useCharacterBaseColor(obj);
 obj.material.userData.sceneDaylight=true;
 paintWorkshopFace(obj.material,shared.atlas,ctx);
 obj.castShadow=true;obj.matrixAutoUpdate=false;
 obj.matrix.copy(head.inverse).multiply(mesh.bindMatrix).multiply(new T.Matrix4().makeScale(castUnit,castUnit,castUnit));
 head.bone.add(obj);
 return obj;
}
export function bindWorkshopHead(ctx){
 const {mesh,model,role}=ctx;
 if(!Object.hasOwn(firstJacket,role))return;
 const original=mesh.geometry,lens=model.getObjectByName('Lenses'),initial=lens?.visible;
 let obj;
 registrations.set(mesh,on=>{
  if(on&&!obj)obj=mount(ctx);
  if(obj)obj.visible=on;
  mesh.geometry=on?workshopBody(original,role,ctx.castUnit):original;
  if(lens)lens.visible=on?false:initial;
 });
 return {dispose(){
  registrations.delete(mesh);
  if(!obj)return;
  obj.removeFromParent();obj.material.dispose();
  const shared=heads.get(role);if(--shared.count===0){shared.atlas.dispose();shared.geometry.dispose();heads.delete(role);}
  obj=null;
 }};
}
export function setWorkshopHead(actor,on){
 if(actor.workshopHead===on)return;
 actor.workshopHead=on;
 if(!on&&!actor.headSwitch310)return;
 if(!actor.headSwitch310)actor.group.traverse(o=>{if(registrations.has(o))actor.headSwitch310=registrations.get(o);});
 actor.headSwitch310?.(on);
 if(on)actor.characterLighting=null;
}
