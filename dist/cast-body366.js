import {Matrix3,Vector3} from './vendor/three.module.js';

// Tailor each shared bind mesh once. The garment pattern stays in its
// original coordinates, so the shirt print and seam follow the cloth.
const rest=new Vector3(),yoke=new Vector3();
const cuts={
 boy:{shoulder:14,chest:.064,armpit:.72,cuff:115,elbow:99,seatDepth:18,seatWidth:.06,seatTaper:.41},
 glasses:{shoulder:13,chest:.057,armpit:.45,cuff:111,elbow:96,seatDepth:17,seatWidth:.06,seatTaper:.79},
 girl:{shoulder:10,chest:.036,armpit:.25,cuff:101,elbow:85,seatDepth:14,seatWidth:.05},
 ponytail:{shoulder:11,chest:.040,armpit:.24,cuff:82,elbow:74,seatDepth:25,seatWidth:.065}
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
 const sign=Math.sign(x);
 // Let the front of the jacket cover the waistband close to fingertip
 // level. Fade through the thigh, leaving the load-bearing seat alone.
 const drapeDown=17*torso*ease(218,327,y)*(1-ease(368,489,y))*ease(-16,68,z);
 // Keep the tread, hip contact and vertical centre of each leg in place.
 // Lower the sneaker collar and let the trouser cuff follow the ankle.
 if(y<310){
  const shoe=Math.min(1,(y-19)/78);
  const ankle=shoe*(1-ease(127,209,y));
  const low=shoe*(1-ease(113,165,y));
  const shin=ease(110,202,y)*(1-ease(248,310,y));
  const leg=(x-62*sign)*ease(0,19,w);
  const toe=ease(18,47,y)*(1-ease(52,90,y))*ease(49,90,z);
  return target.set(x+leg*(.056*shin-.094*low),y-17*ankle-2.3*toe-drapeDown,
   z*(1-.055*low+.032*shin)+6*toe);
 }

 // The neckline, shoulder seam and badge meet on the same surface.
 // Spread the change over the chest to preserve the winding of the
 // long, narrow triangles along the front piping.
 const upper=ease(418,560,y);
 if(upper>0){
  const pitch=ease(55,104,w)*ease(535,602,y)*(1-ease(609,638,y))*torso;
  const width=(1-ease(584,625,y))*torso*ease(55,95,w);
  const drape=torso*(1-ease(475,595,Math.max(560,y)));
  const freedom=1-cut.armpit*ease(25,70,w);
  yoke.set(x*(1+cut.chest*width),y+cut.shoulder*pitch,z*(1+.116*drape))
   .lerp(rest.set(x,y,z),1-freedom);
  if(upper===1)return target.copy(yoke);
 }

 // Shape the body and sleeve independently where their bind positions
 // overlap. The cutting pattern separates the two at the underarm.
 const flank=ease(320,373,y)*(1-ease(417,535,y));
 const rib=ease(386,511,y);
 const shoulder=ease(54,124,w)*ease(431,514,y);
 const edge=ease(314,348,y)*(1-ease(348,367,y));
 const back=1-ease(-65,0,z);
 const seam=ease(310,354,y)*(1-ease(370,422,y));
 const hip=ease(310,382,y);
 // The open jacket on the glasses rig has a wider front panel.
 const taper=cut===cuts.glasses ? .04 : 0;
 const coatWidth=.057*rib+(.012-taper)*flank-.009*seam-.034*edge;
 const coatDepth=hip*(.057*rib-(.012+taper+.054*back)*flank-.033*edge);
 const seat=ease(-75,-31,z);
 const sleeve=1-torso;
 const elbow=ease(409,504,y);
 const mid=cut.cuff+(cut.elbow-cut.cuff)*elbow;
 const cap=ease(433,515,y);
 const roll=ease(435,505,y);
 target.set(
  x+torso*x*coatWidth+sleeve*((w-mid)*.068*roll+3*cap)*sign,
  y+torso*6*seam*seat+9*shoulder+sleeve*6*cap-drapeDown,
  z+torso*z*coatDepth+sleeve*.044*(z-14)*roll);
 return upper>0 ? target.lerp(yoke,upper) : target;
}

// Ease the seated jacket over the shoulder blades, not the collar or the
// elbows. Store this in the existing chair morph, in the same bind frame
// as its lap folds. A walking or standing pupil releases the extra fabric.
function seatDrape(geometry,cut,unit,index){
 const {position:p,_garment:cloth}=geometry.attributes;
 const fold=geometry.morphAttributes.position?.[index];
 if(!fold||!geometry.morphTargetsRelative)return;

 const {seatDepth,seatWidth,seatTaper=0}=cut;
 for(let i=0;i<p.count;i++){
  if(!cloth.getW(i))continue;
  const u=cloth.getX(i)*640-320,y=cloth.getY(i)*640;
  if(y<=278||y>=579||Math.abs(u)>=138)continue;
  const z=cloth.getZ(i)*640-128;
  if(y<=325){
   // The crotch seam follows the pelvis while the two thighs rotate
   // forward. Tuck the free inner fold into the bend, clear of both
   // load-bearing patches on the chair.
   const gather=ease(278,295,y)*(1-ease(304,325,y))*(1-ease(4,30,Math.abs(u)))*(1-ease(-40,-10,z));
   fold.setY(i,fold.getY(i)+unit*7*gather);
   fold.setZ(i,fold.getZ(i)+unit*20*gather);
   continue;
  }
  const back=1-ease(-82,36,z);
  const shoulder=ease(325,381,y)*(1-ease(492,579,y))*(1-ease(98,138,Math.abs(u)));
  const side=ease(325,364,y)*(1-ease(520,581,y))*(1-ease(0,87,z))*(1-ease(109,138,Math.abs(u)));
  fold.setX(i,fold.getX(i)+unit*u*side*seatWidth);
  // Open jackets have a long middle panel. Ease it into the upper
  // back so its centre does not stick out on a forward lean.
  const tuck=seatTaper*ease(377,430,y)*(1-ease(450,534,y));
  fold.setZ(i,fold.getZ(i)-unit*seatDepth*back*shoulder*(1-tuck));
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
  if(adult ? y<123||y>694||Math.abs(x)>=146 : y<=19||y>(cut===cuts.boy||cut===cuts.girl?746:638))continue;
  // The students' sleeves already hang down in bind space. Identify
  // them by the unbent cutting pattern, independently of wrist height.
  const patternX=cloth?.getW(i)>0?Math.abs(640*cloth.getX(i)-320):Math.abs(x);
  const torso=1-ease(133,164,patternX);
  if(!adult&&!torso&&(y<=314||y>=598))continue;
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
 if(cut)seatDrape(geometry,cut,unit,jacketIndex);
 normal.needsUpdate=true;
 p.needsUpdate=true;
 geometry.computeBoundingBox();
 geometry.computeBoundingSphere();
}
