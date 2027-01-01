// Bind-pose coordinates in the five 300 GLBs. The last index is exclusive.
// The barrette and the glasses are independent shells, outside the hair ranges.
const cuts={
 boy:[1735,2197], glasses:[1554,1965], girl:[1734,2185],
 ponytail:[1706,2346], male:[1253,1609]
};
export const PONYTAIL_START=2172;
const shaped=new WeakSet();
function ramp(lo,hi,x){
 const t=Math.max(0,Math.min(1,(x-lo)/(hi-lo)));
 return t*t*(3-2*t);
}
function contour(role,tail,x,y,z){
 const a=Math.abs(x);
 if(role==='boy'){
  // A low, swept forehead. Keep the hairline fixed, fold the crest forward
  // and let the temples taper instead of raising each spike straight up.
  const front=ramp(96,150,z),top=ramp(913,976,y);
  const crest=Math.max(0,y-967)*front;
  const lift=top*front*ramp(121,168,z);
  return [x*(1-.026*top*front),y+(7-14*front)*top-.14*crest+lift*6,
   z+top*front*(6+.14*crest)+lift*6-4*top*(1-front)];
 }
 if(role==='male'){
  // Break up both edges of the crew cut, preserving the ear and brow line.
  const cap=ramp(916,984,y),fringe=ramp(30,76,z)*ramp(901,937,y);
  return [x*(1-.032*cap)+fringe*2.5*Math.sin(.11*x+.014*y),
   y-cap*(4+1.6*Math.sin(.084*x+.02*z))+
     fringe*(2.2*Math.sin(.068*x+.4)-1.5*Math.cos(.123*x)),
   z+fringe*(2+.85*Math.sin(.093*x))];
 }
 if(tail){
  // Raise the ponytail from the tie and curl the hanging end slightly out.
  const free=ramp(99,170,-z);
  return [x+7*free,y+free*(19-18*ramp(875,994,y)),z-free*12*(1-ramp(833,930,y))];
 }
 if(role==='girl'){
  // A full bob along the ears, with straighter ends. Keep the clasp seated.
  const curtain=ramp(87,140,a)*(1-ramp(798,903,y));
  const side=1-ramp(8,107,Math.abs(z));
  const fringe=ramp(108,139,z)*(1-ramp(883,939,y));
  // A wider, straight bob. Keep the roots on the scalp and open up
  // the ends at cheek level. The centre notch stays above the eyes.
  const brim=ramp(42,113,z)*ramp(803,862,y)*(1-ramp(900,977,y));
  const tip=1-ramp(669,730,y);
  return [x*(1+.216*brim)+Math.sign(x)*curtain*(17+6*side+5*tip+6*ramp(724,780,y)*ramp(29,78,z)),
   y+curtain*(3+3*side-8*tip)-fringe*(6+.021*a)-5*ramp(924,985,y),
   z+curtain*4+fringe*2];
 }
 // Continue the existing locks into the rounded crown. The root of each
 // division is shallower than its tip, avoiding a hard ridge across the scalp.
 const specs=role==='glasses',rise=ramp(884,947,y);
 const lines=specs?(x<0?45:41):(x<0?35:38);
 let dist=Math.abs(a-lines+4*rise);
 if(!specs)dist=Math.min(dist,Math.abs(a-(x<0?87:97)+5*rise));
 const front=ramp(91,127,z)*ramp(847,869,y)*(1-rise);
 const gap=1-ramp(1,10,dist);
 const temple=ramp(108,141,a)*(1-ramp(853,912,y));
 return [x*(1+.022*temple),y+front*(1.4*gap-2)-(specs?2:7)*ramp(894,978,y),
  z+front*(2-2.5*gap)+temple*3];
}
// Carry authored normals with the local surface, keeping the scalp smooth
// across export splits. This runs once on shared geometry before skinning.
export function shapeHair366(geometry,role,unit,seatedIndex){
 const cut=cuts[role];
 if(!cut||shaped.has(geometry))return;
 const {position:p,normal:n}=geometry.attributes;
 if(!unit||!p||!n||p.count<cut[1])return;
 shaped.add(geometry);
 // Tuck only the two ear rims inside the bob. Moving the side panels out
 // farther would make the silhouette balloon and leave a visible skin patch.
 if(role==='girl'){
  const edge=134*unit,scale=.26;
  for(let i=25;i<926;i++){
   const x=p.getX(i),a=Math.abs(x);
   if(a<=edge)continue;
   p.setX(i,Math.sign(x)*(edge+(a-edge)*scale));
   const nx=n.getX(i)/scale,ny=n.getY(i),nz=n.getZ(i),len=Math.hypot(nx,ny,nz);
   if(len>1e-6)n.setXYZ(i,nx/len,ny/len,nz/len);
  }
 }
 // As the head tips forward, lift the loose hair away from the collar.
 // Share the rig's seated weight so the standing crown and tie stay put.
 const seat=geometry.morphTargetsRelative&&geometry.morphAttributes.position?.[seatedIndex];
 for(let i=cut[0];i<cut[1];i++){
  const x=p.getX(i)/unit,y=p.getY(i)/unit,z=p.getZ(i)/unit;
  const tail=role==='ponytail'&&i>=PONYTAIL_START;
  if(tail&&seat){
   const arch=ramp(899,982,y);
   const lift=ramp(892,952,y)*ramp(87,122,-z);
   seat.setY(i,seat.getY(i)+unit*(7*arch+2*lift));
   seat.setZ(i,seat.getZ(i)-unit*ramp(99,170,-z)*(42+24*(1-arch)));
  }
  const [X,Y,Z]=contour(role,tail,x,y,z);
  p.setXYZ(i,unit*X,unit*Y,unit*Z);
  const map=(a,b,c)=>contour(role,tail,x+a,y+b,z+c);
  const A=map(1,0,0),B=map(0,1,0),C=map(0,0,1);
  const nx=n.getX(i),ny=n.getY(i),nz=n.getZ(i);
  const cofactor=(j,k,u,v)=>nx*((B[j]-u)*(C[k]-v)-(C[j]-u)*(B[k]-v))
   +ny*((C[j]-u)*(A[k]-v)-(A[j]-u)*(C[k]-v))
   +nz*((A[j]-u)*(B[k]-v)-(B[j]-u)*(A[k]-v));
  const dx=cofactor(1,2,Y,Z),dy=cofactor(2,0,Z,X),dz=cofactor(0,1,X,Y);
  const len=Math.hypot(dx,dy,dz);
  if(len>1e-6)n.setXYZ(i,dx/len,dy/len,dz/len);
 }
 if(role==='ponytail'&&seat)seat.needsUpdate=true;
 p.needsUpdate=n.needsUpdate=true;
 if(geometry.boundingBox)geometry.computeBoundingBox();
 if(geometry.boundingSphere)geometry.computeBoundingSphere();
}

// On the post the loose tail rests beside the timber. Pivot it at the
// hair tie, leaving the scalp, neck, seated morph and shared rest mesh alone.
export function fitPostTail(mesh,unit){
 const g=mesh.geometry,targets=g.morphAttributes.position;
 if(!g.morphTargetsRelative||!targets||!mesh.morphTargetInfluences)return;
 const name='PostTail';
 let slot=targets.findIndex(t=>t.name===name);
 if(slot<0){
  const {position:p,normal:n}=g.attributes,delta=p.clone(),turned=n.clone();
  delta.name=turned.name=name;
  delta.array.fill(0);turned.array.fill(0);
  // A quarter turn about the vertical axis through the tie.
  const pivot=-90*unit;
  for(let i=PONYTAIL_START;i<cuts.ponytail[1];i++){
   const x=p.getX(i),z=p.getZ(i)-pivot;
   delta.setXYZ(i,-z-x,0,x-z);
   const nx=n.getX(i),nz=n.getZ(i);
   turned.setXYZ(i,-nz-nx,0,nx-nz);
  }
  // Keep normals aligned with the turned locks under the room lights.
  // Existing position-only targets have zero relative normal deltas.
  const normals=g.morphAttributes.normal??=[];
  for(let i=0;i<targets.length;i++)if(!normals[i]){
   normals[i]=n.clone();normals[i].array.fill(0);
  }
  slot=targets.push(delta)-1;
  normals[slot]=turned;
 }
 mesh.morphTargetDictionary[name]=slot;
 mesh.morphTargetInfluences[slot]=0;
}
