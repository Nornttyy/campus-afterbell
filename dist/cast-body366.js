import {Matrix3,Vector3} from './vendor/three.module.js';

// Tailor each shared bind mesh once. The garment pattern stays in its
// original coordinates, so the shirt print and seam follow the cloth.
const rest=new Vector3();
const cuts={
 boy:{hem:26,shoulder:14,chest:.064,leg:.065,armpit:.72,lap:.45,open:true},
 glasses:{hem:23,shoulder:13,chest:.057,leg:.061,armpit:.45,lap:.42,open:true},
 girl:{hem:21,shoulder:10,chest:.036,leg:.044,armpit:.25,lap:.25,seatDepth:22},
 ponytail:{hem:22,shoulder:11,chest:.040,leg:.047,armpit:.24,lap:.52,seatDepth:85,seatRise:30}
};
function ease(a,b,t){
 const f=Math.max(0,Math.min(1,(t-a)/(b-a)));
 return f*f*(3-2*f);
}

// Work in garment space so actors keep the same fit at any scale.
function fit(target,x,y,z,cut,torso,cloth){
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
 target.set(x*(1+cut.chest*chest+cut.leg*leg-.028*waist),
  y+cut.hem*hem+cut.shoulder*shoulder,z*(1-.012*waist+.024*leg+.116*drape)).lerp(rest.set(x,y,z),retain);
 if(!cloth)return target;
 // Widen the fabric through the ribs and back. Use the same smooth
 // displacement on both sides of the shoulder seam. The fade ends
 // below the collar, before any of the original head fitting.
 const coat=ease(314,390,y)*(1-ease(544,598,y))*(1-seat);
 const sleeve=1-torso;
 const arm=ease(416,472,y)*(1-ease(512,568,y))*sleeve;
 const thigh=ease(135,197,y)*(1-ease(281,335,y))*(1-seat);
 const sign=Math.sign(x);
 const back=1-ease(-33,78,z);
 // Taper the side where the forearm passes the hem. Keep the fullness
 // of the back panel and the original sleeve socket.
 const sideFit=.114-.034*ease(319,362,y)*(1-ease(449,526,y));
 target.x+=coat*torso*(sideFit*x+.014*x*back)+arm*.16*(x-107*sign)+thigh*.12*(x-63*sign)*ease(0,20,w);
 // The shoulder blades fill the back of the jacket. Blend to zero
 // above the yoke and below the waist, clear of the collar and seat.
 const panel=ease(348,477,y)*(1-ease(498,598,y))*torso*(1-ease(-50,20,z));
 target.x+=panel*.032*x;
 target.z-=panel*17;
 target.z+=coat*torso*(.094+.102*back)*z+arm*.09*(z-16)+thigh*.046*z;
 return target;
}

// Ease the seated jacket over the shoulder blades, not the collar or the
// elbows. Store this in the existing chair morph, in the same bind frame
// as its lap folds. A walking or standing pupil releases the extra fabric.
function seatDrape(geometry,cut,unit,index){
 const {position:p,_garment:cloth}=geometry.attributes;
 const fold=geometry.morphAttributes.position?.[index];
 if(!fold||!geometry.morphTargetsRelative)return;
 const narrow=cut===cuts.girl;
 const depth=cut.seatDepth??45;
 const breadth=narrow ? .068 : .163;
 const taper=narrow ? 441 : 536;
 for(let i=0;i<p.count;i++){
  if(!cloth.getW(i))continue;
  const u=cloth.getX(i)*640-320,y=cloth.getY(i)*640;
  if(y<=325||y>=598||Math.abs(u)>=138)continue;
  const z=cloth.getZ(i)*640-128;
  const back=1-ease(-82,36,z);
  const shoulder=ease(325,381,y)*(1-ease(taper,598,y))*(1-ease(98,138,Math.abs(u)));
  const side=ease(325,364,y)*(1-ease(520,581,y))*(1-ease(0,87,z))*(1-ease(109,138,Math.abs(u)));
  fold.setX(i,fold.getX(i)+unit*u*side*breadth);
  if(cut.seatRise){
   const ridge=ease(377,538,y)*(1-ease(531,598,y))*(1-ease(55,125,Math.abs(u)));
   fold.setY(i,fold.getY(i)+unit*cut.seatRise*back*ridge);
  }
  fold.setZ(i,fold.getZ(i)-unit*depth*back*shoulder);
 }
 fold.needsUpdate=true;
}

export function shapeBody366(geometry,role,unit,jacketIndex){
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
  if(y<123||(adult?y>694||Math.abs(x)>=146:y>(cut===cuts.boy||cut===cuts.girl?746:638)))continue;
  // The students' sleeves already hang down in bind space. Identify
  // them by the unbent cutting pattern, independently of wrist height.
  const patternX=cloth?.getW(i)>0?Math.abs(640*cloth.getX(i)-320):Math.abs(x);
  const torso=1-ease(133,164,patternX);
  if(!adult&&!torso&&(y<=314||y>=598))continue;
  const fabric=cloth?.getW(i)>0;
  fit(q,x,y,z,cut,torso,fabric);
  if(q.x===x&&q.y===y&&q.z===z)continue;
  fit(dx,x+h,y,z,cut,torso,fabric).sub(q).divideScalar(h);
  fit(dy,x,y+h,z,cut,torso,fabric).sub(q).divideScalar(h);
  fit(dz,x,y,z+h,cut,torso,fabric).sub(q).divideScalar(h);
  jacobian.set(dx.x,dy.x,dz.x,dx.y,dy.y,dz.y,dx.z,dy.z,dz.z);
  n.fromBufferAttribute(normal,i).applyNormalMatrix(jacobian.invert().transpose());
  normal.setXYZ(i,n.x,n.y,n.z);
  p.setXYZ(i,unit*q.x,unit*q.y,unit*q.z);
 }
 if(cut)seatDrape(geometry,cut,unit,jacketIndex);
 normal.needsUpdate=true;
 p.needsUpdate=true;
 geometry.computeBoundingBox();
 geometry.computeBoundingSphere();
}
