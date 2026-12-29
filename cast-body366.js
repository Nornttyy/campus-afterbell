import {Matrix3,Vector3} from './vendor/three.module.js';

// Tailor each shared bind mesh once. The garment pattern stays in its
// original coordinates, so the shirt print and seam follow the cloth.
const rest=new Vector3();
// Cuff centre in the unposed sleeve, mirrored for left and right.
const wrists={boy:[116,26],glasses:[113,15],girl:[105,22],ponytail:[84,17]};
const cuts={
 boy:{hem:26,shoulder:14,chest:.064,leg:.065,armpit:.72,lap:.45,open:true},
 glasses:{hem:23,shoulder:13,chest:.057,leg:.061,armpit:.45,lap:.42,open:true},
 girl:{hem:21,shoulder:10,chest:.036,leg:.044,armpit:.25,lap:.25},
 ponytail:{hem:22,shoulder:11,chest:.040,leg:.047,armpit:.24,lap:.52}
};
function ease(a,b,t){
 const f=Math.max(0,Math.min(1,(t-a)/(b-a)));
 return f*f*(3-2*f);
}

// Work in garment space so actors keep the same fit at any scale.
function fit(target,x,y,z,cut,torso){
 const w=Math.abs(x);
 if(!cut){
  // Teacher is bound in a T pose. Preserve the neck seam, sleeves'
  // free edges, arm skin and pocket as the shoulder cap fills out.
  const shoulder=ease(42,104,w)*(1-ease(109,146,w))*ease(557,670,y);
  const shirt=ease(415,555,y)*(1-ease(605,692,y))*(1-ease(110,146,w));
  const legs=ease(130,219,y)*(1-ease(315,395,y));
  const hold=1-.79*ease(62,102,w)*ease(548,616,y);
  return target.set(x*(1+.072*shirt+.042*shoulder)+(x-Math.sign(x)*65)*.089*legs,
   y+shoulder*12,z*(1+.046*legs-.056*ease(410,448,y)*(1-ease(468,555,y)))).lerp(rest.set(x,y,z),1-hold);
 }
 // Lift the lower jaw slightly towards the mouth, fading out before
 // the collar and the eye rims. Keep all mouth layers on the same curve.
 if((cut===cuts.boy||cut===cuts.girl) && y>612){
  const lift=(cut===cuts.boy?13:10)*ease(614,652,y)*(1-ease(661,745,y))*ease(10,77,z);
  const cheek=ease(643,684,y)*(1-ease(700,745,y))*ease(42,99,w);
  return target.set(x*(1+.052*cheek),y+lift,z);
 }
 // Fade the refit in the folds compressed by the hip and shoulder
 // joints. Open jackets crease higher than the zipped uniforms.
 const underarm=ease(456,535,y)*ease(25,70,w);
 const lap=ease(242,307,y)*(1-ease(439,524,y))*(cut.open?ease(317,378,y):1);
 // Keep the rear load-bearing patch of the upper thigh on the
 // original chair and rim. Blend out towards the front of the lap.
 const seat=ease(164,235,y)*(1-ease(356,458,y))*(1-ease(-73,-35,z));
 const retain=1-(1-seat)*(1-cut.armpit*underarm-cut.lap*lap);
 const hem=ease(152,319,y)*(1-ease(331,555,y))*torso;
 const shoulder=ease(55,104,w)*ease(535,602,y)*(1-ease(609,638,y))*torso;
 const chest=ease(382,541,y)*(1-ease(584,625,y))*torso*ease(55,95,w);
 const leg=ease(127,202,y)*(1-ease(297,343,y));
 const waist=ease(314,365,y)*(1-ease(394,508,y))*torso;
 // Let the jacket hang over the waistband. Leave the chair contact,
 // shoulder seam and reaching sleeves at the authored coordinates.
 const drape=torso*ease(312,394,y)*(1-ease(475,595,y));
 return target.set(x*(1+cut.chest*chest+cut.leg*leg-.028*waist),
  y+cut.hem*hem+cut.shoulder*shoulder,z*(1-.012*waist+.024*leg+.116*drape)).lerp(rest.set(x,y,z),retain);
}

export function shapeBody366(geometry,role,unit){
 const adult=role==='male',cut=cuts[role];
 if(geometry.userData.tailored366||!(adult||cut)||!(unit>0))return;
 const {position:p,normal,_garment:cloth}=geometry.attributes;
 if(!adult&&!cloth)return;
 geometry.userData.tailored366=true;
 // Transform authored smooth normals by the local inverse transpose.
 const jacobian=new Matrix3(),n=new Vector3(),q=new Vector3(),dx=new Vector3(),dy=new Vector3(),dz=new Vector3();
 const h=.05;
 for(let i=0;i<p.count;i++){
  const x=p.getX(i)/unit,y=p.getY(i)/unit,z=p.getZ(i)/unit;
  // The collar is a separate shell. Seat it over the shoulders even
  // as the arms rise. Keep the original skin weights and shoulder pattern.
  if(!adult&&i>4000&&y>605&&y<646&&!cloth.getW(i)){
   const edge=role==='ponytail'?1.085:1.05;
   p.setXYZ(i,x*edge*unit,(y+(role==='ponytail'?5:3))*unit,z*edge*unit);
   n.fromBufferAttribute(normal,i);
   n.set(n.x/edge,n.y,n.z/edge).normalize();
   normal.setXYZ(i,n.x,n.y,n.z);
   continue;
  }
  // Do not lift the chin or widen the face a second time at load time.
  // The matching mouth, teeth and lower cheek were fitted together.
  if(geometry.userData.fittedFace&&!cloth.getW(i))continue;
  if(y<123||(adult?y>694||Math.abs(x)>=146:y>(cut===cuts.boy||cut===cuts.girl?746:638)))continue;
  // The shared student pattern was fitted to each rig before export.
  // Use a single smooth hem allowance, measured along that pattern, so
  // sleeve and trunk vertices cannot acquire different body proportions.
  if(cloth?.getW(i)>0&&geometry.userData.uniform404){
   const u=Math.abs(640*cloth.getX(i)-320),v=640*cloth.getY(i);
   const scale=1+.028*(1-ease(120,146,u))*ease(302,362,v)*(1-ease(422,535,v));
   if(scale!==1){
    p.setXYZ(i,x*scale*unit,y*unit,z*scale*unit);
    n.fromBufferAttribute(normal,i);
    n.set(n.x/scale,n.y,n.z/scale).normalize();
    normal.setXYZ(i,n.x,n.y,n.z);
   }
   continue;
  }
  // The students' sleeves already hang down in bind space. Identify
  // them by the unbent cutting pattern, independently of wrist height.
  const patternX=cloth?.getW(i)>0?Math.abs(640*cloth.getX(i)-320):Math.abs(x);
  // Flare just the ribbing over the wrist so turning the hand
  // doesn't push skin through the sleeve. Keep all hand weights.
  if(!adult&&patternX>271&&cloth.getW(i)>0){
   const [cx,cz]=wrists[role],rise=ease(271,302,patternX);
   const scale=1+(role==='boy'?.18:.035)*rise;
   p.setXYZ(i,(x+(x-Math.sign(x)*cx)*(scale-1))*unit,(y-(role==='boy'?10:0)*rise)*unit,(z+(z-cz)*(scale-1))*unit);
   n.fromBufferAttribute(normal,i);
   n.set(n.x/scale,n.y,n.z/scale).normalize();
   normal.setXYZ(i,n.x,n.y,n.z);
   continue;
  }
  const torso=1-ease(133,164,patternX);
  if(!adult&&!torso)continue;
  fit(q,x,y,z,cut,torso);
  if(q.x===x&&q.y===y&&q.z===z)continue;
  fit(dx,x+h,y,z,cut,torso).sub(q).divideScalar(h);
  fit(dy,x,y+h,z,cut,torso).sub(q).divideScalar(h);
  fit(dz,x,y,z+h,cut,torso).sub(q).divideScalar(h);
  jacobian.set(dx.x,dy.x,dz.x,dx.y,dy.y,dz.y,dx.z,dy.z,dz.z);
  n.fromBufferAttribute(normal,i).applyNormalMatrix(jacobian.invert().transpose());
  normal.setXYZ(i,n.x,n.y,n.z);
  p.setXYZ(i,unit*q.x,unit*q.y,unit*q.z);
 }
 normal.needsUpdate=true;
 p.needsUpdate=true;
 geometry.computeBoundingBox();
 geometry.computeBoundingSphere();
}
