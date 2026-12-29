// Bind-pose coordinates in the five 300 GLBs. The last index is exclusive.
// The barrette and the glasses are independent shells, outside the hair ranges.
const cuts={
 boy:[1735,2197], glasses:[1554,1965], girl:[1734,2185],
 ponytail:[1706,2346], male:[1253,1609]
};
const shaped=new WeakSet();
function ramp(lo,hi,x){
 const t=Math.max(0,Math.min(1,(x-lo)/(hi-lo)));
 return t*t*(3-2*t);
}
// In head coordinates. The jaw deformation stops before the mouth
// opening and the earlobe is supported by the existing ear attachment.
function boyProfile(role,tail,x,y,z){
 const a=Math.abs(x);
 const ear=ramp(115,141,a)*(1-ramp(805,822,y))*(1-ramp(25,44,Math.abs(z)));
 const lower=1-ramp(734,771,y);
 const mouth=ramp(683,706,y)*(1-ramp(34,52,a));
 const jaw=ramp(626,666,y)*(1-ramp(693,732,y))*ramp(28,90,z)*(1-mouth);
 const chin=jaw*(1-ramp(695,707,y));
 return [x*(1-.048*jaw)-Math.sign(x)*ear*(3+2*lower),
  y+ear*(.055*(y-760)-5*lower)-7*chin,
  z+ear*(8+.20*z+12*lower)-2*chin];
}
function contour(role,tail,x,y,z){
 const a=Math.abs(x);
 if(role==='boy'){
  // Draw the crown back from the tips and fold the side locks over the
  // ear. The forward point tapers into the brow instead of a high ridge.
  const front=ramp(96,150,z),top=ramp(913,976,y);
  const crest=Math.max(0,y-967)*front;
  const lift=top*front*ramp(121,168,z);
  const temple=ramp(97,128,a)*(1-ramp(851,912,y));
  const cut=temple*ramp(12,54,z),nape=ramp(41,108,-z);
  const crown=top*(1-front)*(1-ramp(0,113,-z));
  return [x*(1-.057*top*front-.019*temple),
   y+(8-17*front)*top-.31*crest+lift*6+4*crown+3*cut-3*nape*(1-top),
   z+top*front*(1+.14*crest)+lift*4-5*top*(1-front)+7*cut+4*temple+4*nape];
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
  // Keep the angular centre part just above the raised upper lids.
  // The cheek-height locks curl back in as they fall past the ears.
  const curtain=ramp(87,140,a)*(1-ramp(798,903,y));
  const side=1-ramp(8,107,Math.abs(z));
  const fringe=ramp(94,135,z)*(1-ramp(883,939,y));
  const brim=ramp(43,113,z)*ramp(803,862,y)*(1-ramp(900,977,y));
  const tip=1-ramp(681,767,y);
  const cheek=ramp(28,94,z)*ramp(640,720,y)*(1-ramp(816,866,y));
  const edge=ramp(55,100,a)*(1-ramp(860,915,y));
  return [x*(1+.282*brim)+Math.sign(x)*(curtain*(18+6*side-10*tip)+6*edge*cheek),
   y+curtain*(3+3*side-6*tip)-fringe*(16+.019*a)-5*ramp(924,985,y),
   z+curtain*2+fringe*2-14*cheek];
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
// Keep the mouth and the entire eye shell fixed. Add volume beneath
// the cheekbone and at the outside of the temple, towards the side hair.
function bobProfile(role,tail,x,y,z){
 const a=Math.abs(x);
 const outer=ramp(112,130,a)*ramp(718,773,y)*(1-ramp(847,893,y))*ramp(13,52,z);
 const lower=ramp(640,685,y)*(1-ramp(726,755,y))*ramp(0,74,z);
 const cheek=lower*ramp(27,87,a);
 const chin=ramp(635,663,y)*(1-ramp(680,711,y))*ramp(26,84,z);
 return [x+Math.sign(x)*(12*outer+5*cheek+6*chin*ramp(0,36,a)),
  y-1.5*cheek-3*chin,z+10*outer+3*cheek+6*chin];
}
// Carry authored normals with the local surface, keeping the scalp smooth
// across export splits. This runs once on shared geometry before skinning.
export function shapeHair366(geometry,role,unit){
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
 const face=role==='boy'?boyProfile:role==='girl'?bobProfile:null;
 const faceEnd=role==='boy'?927:926;
 for(let i=face?25:cut[0];i<cut[1];i++){
  if(i<cut[0]&&i>=faceEnd)continue;
  const sculpt=i<cut[0]?face:contour;
  const x=p.getX(i)/unit,y=p.getY(i)/unit,z=p.getZ(i)/unit;
  const tail=role==='ponytail'&&i>=2172;
  const [X,Y,Z]=sculpt(role,tail,x,y,z);
  if(i<cut[0]&&X===x&&Y===y&&Z===z)continue;
  p.setXYZ(i,unit*X,unit*Y,unit*Z);
  const map=(a,b,c)=>sculpt(role,tail,x+a,y+b,z+c);
  const A=map(1,0,0),B=map(0,1,0),C=map(0,0,1);
  const nx=n.getX(i),ny=n.getY(i),nz=n.getZ(i);
  const cofactor=(j,k,u,v)=>nx*((B[j]-u)*(C[k]-v)-(C[j]-u)*(B[k]-v))
   +ny*((C[j]-u)*(A[k]-v)-(A[j]-u)*(C[k]-v))
   +nz*((A[j]-u)*(B[k]-v)-(B[j]-u)*(A[k]-v));
  const dx=cofactor(1,2,Y,Z),dy=cofactor(2,0,Z,X),dz=cofactor(0,1,X,Y);
  const len=Math.hypot(dx,dy,dz);
  if(len>1e-6)n.setXYZ(i,dx/len,dy/len,dz/len);
 }
 p.needsUpdate=n.needsUpdate=true;
 if(geometry.boundingBox)geometry.computeBoundingBox();
 if(geometry.boundingSphere)geometry.computeBoundingSphere();
}
