// Filter the rest-pose shading data once per shared mesh. Nothing here moves a
// vertex or changes joints, UV masks or the pattern layout.
const prepared=new WeakSet();
const cheek={
 boy:[.890,.526,.379], glasses:[.825,.498,.353], girl:[.841,.510,.319],
 ponytail:[.865,.464,.282], male:[.873,.630,.293]
};

function fade(a,b,x){
 const t=Math.min(1,Math.max(0,(x-a)/(b-a)));
 return t*t*(3-2*t);
}

// The optional lids use spare skin vertices. Only the connected shell that
// reaches down to the neck is a cheek. No dependence on the fitting or LOD.
function headShell(index,p,[first,end]){
 const parent=new Int32Array(end-first).fill(-1);
 let neck=-1;
 function find(i){
  while(parent[i]!==i)i=parent[i]=parent[parent[i]];
  return i;
 }
 for(let i=0;i<index.length;i+=3){
  const a=index[i]-first,b=index[i+1]-first,c=index[i+2]-first;
  if(a<0||b<0||c<0||a>=parent.length||b>=parent.length||c>=parent.length)continue;
  if(parent[a]<0)parent[a]=a;
  if(parent[b]<0)parent[b]=b;
  if(parent[c]<0)parent[c]=c;
  const root=find(a);
  parent[find(b)]=root;
  parent[find(c)]=root;
  if(neck<0||p.getY(a+first)<p.getY(neck+first))neck=a;
 }
 if(neck<0)return ()=>false;
 const head=find(neck);
 return i=>parent[i-first]>=0&&find(i-first)===head;
}

export function finishCastSurface(geometry,role,unit,profile){
 if(prepared.has(geometry)||!(unit>0)||!Object.hasOwn(cheek,role))return;
 const {position:p,normal:n,color,uv,_garment:cloth,campusOcclusion:ao,castSkin:skin}=geometry.attributes;
 const index=geometry.index?.array;
 if(!index||!p||!n||!ao||!color||(profile&&(!uv||!skin)))return;
 const adult=role==='male',palm=!profile;
 const inHead=!palm&&headShell(index,p,profile.face);
 const count=p.count,owner=new Int32Array(count).fill(-1),groups=new Map();
 // Zero keeps the original eye, optional lid or accessory untouched.
 const FACE=1,FABRIC=2,HAIR=3,LIMB=4,TRIM=5;
 const kind=new Uint8Array(count);
 const NY=1,NZ=2,AO=3,SHADE=4,R=5,G=6,B=7,SIZE=8;
 const channels=new Float32Array(count*SIZE);
 // The exporter splits the jacket along stitch lines. Share the lighting
 // neighbourhood at exact matches within each garment or palm, not across the
 // glasses, eye rim, mouth, overlapping sleeve or another piece of clothing.
 for(const i of index){
  if(owner[i]!==-1)continue;
  owner[i]=i;
  if(!palm){
   if(uv.getY(i)>.5)continue;
   if(i>=profile.face[0]&&i<profile.face[1]){
    if(!inHead(i))continue;
    kind[i]=FACE;
   }else if(cloth?.getW(i)>0){
    kind[i]=FABRIC;
   }else if(i>=profile.hair[0]&&i<profile.hair[1])kind[i]=HAIR;
   else if(skin.getX(i))kind[i]=LIMB;
   else if(adult&&(p.getY(i)/unit<698))kind[i]=TRIM;
   else if(!adult&&p.getY(i)/unit>606&&p.getY(i)/unit<650)kind[i]=TRIM;
   else continue;
  }else kind[i]=LIMB;
  if(kind[i]===FABRIC||palm){
   const key=p.getX(i)+','+p.getY(i)+','+p.getZ(i);
   const other=groups.get(key);
   if(other!==undefined){owner[i]=other;continue;}
   groups.set(key,i);
  }
  const j=i*SIZE;
  channels[j]=n.getX(i);channels[j+NY]=n.getY(i);channels[j+NZ]=n.getZ(i);
  channels[j+AO]=ao.getX(i);channels[j+SHADE]=cloth?.getW(i)||0;
  channels[j+R]=color.getX(i);channels[j+G]=color.getY(i);channels[j+B]=color.getZ(i);
 }
 // Edge-aware averaging in bind space. Stop at creases, and discount long
 // edges so a dark texel under an arm cannot run down a full sleeve.
 const sum=new Float32Array(channels.length),weights=new Float32Array(count);
 for(let pass=0;pass<2;pass++){
  if(pass){sum.fill(0);weights.fill(0);}
  for(let i=0;i<index.length;i++){
   const a=owner[index[i]],b=owner[index[i%3===2?i-2:i+1]];
   if(!kind[a]||kind[a]!==kind[b]||a===b)continue;
   const j=a*SIZE,k=b*SIZE;
   const dot=channels[j]*channels[k]+channels[j+NY]*channels[k+NY]+channels[j+NZ]*channels[k+NZ];
   if(dot<.16)continue;
   const dx=p.getX(a)-p.getX(b),dy=p.getY(a)-p.getY(b),dz=p.getZ(a)-p.getZ(b);
   const radius=unit*(kind[a]===LIMB?15:43);
   const w=dot*dot/(1+(dx*dx+dy*dy+dz*dz)/(radius*radius));
   weights[a]+=w;weights[b]+=w;
   for(let c=0;c<SIZE;c++){
    sum[j+c]+=channels[k+c]*w;
    sum[k+c]+=channels[j+c]*w;
   }
  }
  for(let i=0;i<count;i++){
   if(!weights[i])continue;
   const j=i*SIZE,inv=1/weights[i];
   for(let c=0;c<SIZE;c++){
    const strength=c<AO ? .48 : c===AO ? .52 : .58;
    channels[j+c]+=strength*(sum[j+c]*inv-channels[j+c]);
   }
   const length=Math.hypot(channels[j],channels[j+NY],channels[j+NZ])||1;
   channels[j]/=length;channels[j+NY]/=length;channels[j+NZ]/=length;
  }
 }
 const dye=cheek[role];
 for(let i=0;i<count;i++){
  if(!kind[i])continue;
  const k=owner[i]*SIZE;
  let nx=channels[k],ny=channels[k+NY],nz=channels[k+NZ],cavity=channels[k+AO];
  let r=channels[k+R],g=channels[k+G],b=channels[k+B];
  // The spaces between the fingers are much narrower than a sleeve.
  // Preserve their baked contact while smoothing the back of the hand.
  if(kind[i]===LIMB)cavity=.40*cavity+.60*ao.getX(i);
  if(kind[i]===FACE){
   // The sparse socket fan used to interpolate baked hair and socket
   // shadows all the way across the forehead. The fragment material already
   // supplies the contact colour at the fringe, temples and eye contours.
   const x=p.getX(i)/unit,y=p.getY(i)/unit,z=p.getZ(i)/unit;
   const height=adult?862:795;
   const t=(adult?fade(726,780,y)*fade(13,58,z)*(1-fade(73,96,Math.abs(x))):
    fade(639,702,y)*fade(32,91,z)*(1-fade(109,142,Math.abs(x))));
   const xx=x/(adult?107:158),zz=z/(adult?84:130);
   const yy=(y-height)*(adult ? .0046 : .0036)-.33*(1-fade(height-133,height-74,y));
   const mag=Math.hypot(xx,yy,zz)||1;
   nx+=(xx/mag-nx)*t*.94;ny+=(yy/mag-ny)*t*.94;nz+=(zz/mag-nz)*t*.94;
   const pigment=t*.89;
   r+=(dye[0]-r)*pigment;g+=(dye[1]-g)*pigment;b+=(dye[2]-b)*pigment;
   cavity*=1-.83*t;
  }
  if(kind[i]===HAIR&&role==='girl'){
   // Lower side panels of the bob span only a few large triangles.
   // Round the outside highlight without lighting the turned-under edge.
   const x=p.getX(i)/unit,y=p.getY(i)/unit,z=p.getZ(i)/unit;
   const t=fade(112,150,Math.abs(x))*fade(.02,.4,Math.sign(x)*nx)*(1-fade(829,910,y));
   const xx=x/169,yy=.0029*(y-802)-.09*(1-fade(679,770,y)),zz=(z+12)/151;
   const mag=Math.hypot(xx,yy,zz)||1;
   nx+=(xx/mag-nx)*t*.84;ny+=(yy/mag-ny)*t*.84;nz+=(zz/mag-nz)*t*.84;
  }
  const length=Math.hypot(nx,ny,nz)||1;
  n.setXYZ(i,nx/length,ny/length,nz/length);
  if(kind[i]===FABRIC){
   // Keep the occlusion at the cuff, inseam and soles. At the neckline
   // the lining and the jacket meet on separate charts. Shade that contact
   // per fragment instead of extending one dark vertex across the chest.
   const t=fade(462,565,p.getY(i)/unit)*(1-fade(83,143,Math.abs(p.getX(i)/unit)));
   cavity*=1-.90*t;
   const shade=channels[k+SHADE];
   cloth.setW(i,shade+(.921-shade)*.87*t);
  }else color.setXYZ(i,r,g,b);
  ao.setX(i,cavity);
 }
 prepared.add(geometry);
 n.needsUpdate=ao.needsUpdate=color.needsUpdate=true;
 if(cloth)cloth.needsUpdate=true;
}
