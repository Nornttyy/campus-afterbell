import * as T from './vendor/three.module.js';
import {BUS,BUS_SEATS,BUS_POSTS,BUS_WALLS,BUS_FURNITURE,COACH_STORAGE,COACH_CUSHION} from './bus-layout86.js?v=campus-299&rev=461';
import {sectionRandom} from './excursion-journey91.js?v=campus-93';

// The steel T foot sits under the front half of the seat, with its toe
// just behind the front welt. Use the same offset in the deck contact map.
// Set each T post outboard of the lap centre, clear of the
// neighbour's shoes. Local +X points towards the window on the left bank.
export const coachPostOffset=z=>Math.sign(z-(BUS.body.minZ+BUS.body.maxZ)/2)*.225;
export const coachFoot=Object.freeze({length:.289,width:.101,forward:.144});

// The cabinet face and shelf keep their reach. Recess just the rear
// liner to meet the reclined seat on the tighter lower-deck pitch.
export function coachLinerCenter(depth,seatGap){
 const nominal=depth*.5-.022;
 return seatGap?Math.min(nominal,seatGap-.445):nominal;
}

// One continuous return around the locker mouth. The front lip, rounded
// outer case and shaded interior follow the same opening and hinge plane.
export function coachLockerShell({width,depth,bottom,top},recess,seatGap=0){
 const p=[],uv=[],colors=[],idx=[];
 const front=-depth*.5,rear=depth*.5-recess;
 const rows=[
  [rear,.030,.31],[rear,.009,.41],[rear-.003,.003,.54],[rear-.01,0,.66],
  [rear-.058,0,.93],[front+.035,0,.97],[front+.008,0,1.02],
  [front+.002,.001,1.07],[front,.004,1.04],[front,.020,.93],
  [front+.002,.021,.45],[front+.018,.021,.36],
  [front+.035,.030,.61],[rear-.02,.030,.31]
 ];
 // Cut a narrow reveal for the inset door before stepping back to the
 // full shelf thickness. Keep the outside corner nearly square in profile.
 const n=3,count=4*n;
 for(const [i,[plane,inset,value]] of rows.entries()){
  const r=inset>=.013?.003:.008-inset*.42;
  const hw=width*.5-inset-r,hh=(top-bottom)*.5+.0155-inset-r;
  for(let j=0;j<count;j++){
   const corner=Math.floor(j/n),a=(corner+(j%n)/(n-1))*Math.PI/2;
   const x=(corner===0||corner===3?hw:-hw)+r*Math.cos(a);
   const y=(bottom+top)*.5+(corner<2?hh:-hh)+r*Math.sin(a);
   // Return the outer skin to the next cushion, including the different
   // upper-deck pitches. Leave the back, hinge and shelf inside the box
   // at their original depth. End panels have no cushion behind them.
   const t=T.MathUtils.clamp((y-bottom)/(top-bottom),0,1);
   const shoulder=seatGap-(.303+.064*t);
   const z=seatGap && i<4 ? shoulder+(plane-rear) : plane;
   p.push(x,y,z);
   const side=Math.abs(Math.cos(a));
   uv.push(.5+(x+z*side)/.39,.5+(y-z*(1-side))/.48);
   const tone=value*(.81+.19*T.MathUtils.smoothstep(y,bottom,top));
   colors.push(tone,tone*.95,tone*.87);
   const k=i*count+j,l=i*count+(j+1)%count;
   const next=(i+1)%rows.length*count;
   idx.push(k,next+j,l,l,next+j,next+(j+1)%count);
  }
 }
 const g=new T.BufferGeometry();
 for(const [name,data,size] of [['position',p,3],['uv',uv,2],['color',colors,3]])
  g.setAttribute(name,new T.Float32BufferAttribute(data,size));
 g.setIndex(idx);g.computeVertexNormals();
 return g;
}

// Upholstered pieces taper and lean independently of the passenger's level
// sitting surface. The ivory piping follows the same cross section as the pad.
export function coachPad(rings,{openEnds=false,tones=null,seat=false}={}){
 const p=[],uv=[],colors=[],indices=[],segments=5,loop=4*(segments+2),stride=loop+1;
 // A single run of fabric wraps the side. The broad faces of a rounded
 // rectangle occupy most of its perimeter, even though they have few vertices.
 const tile=.34;
 for(const [row,[y,width,depth,z,radius]] of rings.entries()){
  const points=[];
  for(let corner=0;corner<4;corner++){
   const sx=corner===0||corner===3?1:-1,sz=corner<2?1:-1;
   for(let j=0;j<=segments;j++){
    const a=(corner+j/segments)*Math.PI*.5;
    points.push([sx*(width*.5-radius)+Math.cos(a)*radius,y,z+sz*(depth*.5-radius)+Math.sin(a)*radius]);
   }
   // A slight crown between the rounded corners catches the window light.
   const crown=row===0||row===rings.length-1?0:.002;
   if(corner%2===0){
    points.push([0,y,z+sz*(depth*.5+crown)]);
   }
   else points.push([sx*(width*.5+crown),y,z]);
  }
  points.push(points[0]);
  let distance=0;
  for(const [i,point] of points.entries()){
   if(i)distance+=Math.hypot(point[0]-points[i-1][0],point[2]-points[i-1][2]);
   p.push(...point);uv.push(distance/tile,y/tile);
   // Local occlusion stays on the stitched cushion when the bus turns.
   // A darker side panel wraps around the ends of the lighter face.
   const [red,green,blue]=tones?.[row]??[1,1,1];
   const end=1-.27*T.MathUtils.smoothstep(Math.abs(point[0])*2/width,.88,1);
   colors.push(red*end,green*end,blue*end);
  }
 }
 for(let i=0;i<rings.length-1;i++)for(let j=0;j<loop;j++){
  const a=i*stride+j,b=a+1;
  indices.push(a,a+stride,b,b,a+stride,b+stride);
 }
 // Seat tops have their own planar UVs; sharing the side UVs flattened the
 // entire cushion into one row of the upholstery image.
 for(const row of openEnds?[]:[0,rings.length-1]){
  const cap=p.length/3;
  for(let j=0;j<loop;j++){
   const k=(row*stride+j)*3;
   const contact=seat&&row?T.MathUtils.smoothstep(p[k+2],-.145,.05):1;
   const light=row?.32+.68*contact:.41;
   p.push(p[k],p[k+1],p[k+2]);uv.push(p[k]/tile,p[k+2]/tile);colors.push(light,light,light);
  }
  const center=p.length/3,[y,,,z]=rings[row];
  p.push(0,y,z);uv.push(0,z/tile);colors.push(1,1,1);
  for(let j=0;j<loop;j++){
   const next=cap+(j+1)%loop;
   if(row===0)indices.push(center,cap+j,next);
   else indices.push(center,next,cap+j);
  }
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.setIndex(indices);g.computeVertexNormals();
 const normal=g.attributes.normal;
 for(let i=0;i<rings.length;i++){
  const first=i*stride,last=first+loop;
  const n=new T.Vector3().fromBufferAttribute(normal,first).add(new T.Vector3().fromBufferAttribute(normal,last)).normalize();
  normal.setXYZ(first,n.x,n.y,n.z);normal.setXYZ(last,n.x,n.y,n.z);
 }
 return g;
}

// A single bent bucket section runs from the front lip up to the shoulders,
// round the rear shell and under the seat. The welts occupy strips of the
// section itself, so the trim cannot clip the foam or flicker at a distance.
function passengerPads({width,depth,top,centerZ,headTop,thickness}){
 const tip=centerZ+depth*.5;
 const cloth=[],welt=[];
 function wrap(section,w,head=false){
  // Each section station is [fore/aft, height above sitting plane,
  // diffuse intensity, warm seat tint, trim on the next span].
  // Keep the headrest at the cabin shoulder line while fitting the
  // sitting plane to the shorter lower legs. The rolled front edge
  // clears the knee without tilting the flat support under the hips.
  const contour=section.map(([z,y])=>{
   const lift=(headTop-top-.844)*T.MathUtils.smoothstep(y,.04,.64)-.024*T.MathUtils.smoothstep(y,.65,.868);
   return new T.Vector2(head?z-.052:z,y+lift);
  });
  const n=contour.length,half=w*.5,points=[],uv=[],color=[],tri=[],bands=[];
  const at=i=>contour[(i+n)%n];
  const normal=i=>{
   const d=at(i+1).clone().sub(at(i)).normalize();
   return new T.Vector2(d.y,-d.x);
  };
  const edge=head?.019:.018;
  const lanes=[half,half-.004,half-.010,half-edge,half-edge-.017,half-.093];
  const columns=lanes.map(x=>-x).concat(0,lanes.slice().reverse());
  const stride=columns.length;
  let length=0;
  for(let i=0;i<=n;i++){
   const k=i%n,p=at(i),a=normal(i-1),b=normal(i);
   const miter=a.clone().add(b).divideScalar(1+a.dot(b));
   if(i)length+=p.distanceTo(at(i-1));
   const [,,tone,warm=0,binding=false]=section[k];
   // Wide at the lap, tapering to a narrower shoulder. The back
   // and cushion share the same section, including the lumbar seam.
   const tapered=head?0:T.MathUtils.smoothstep(p.y,.13,.68)*.064;
   for(let j=0;j<stride;j++){
    const x=columns[j],edgeIndex=Math.min(j,stride-1-j);
    // The crown is on the back cushion only. The sitting surface stays
    // level under the player's hips and at the original anchor height.
    const crown=head?.004:T.MathUtils.smoothstep(p.y,.012,.16)*.009;
    const inset=([.011,.004,.001,0][edgeIndex]??-crown*(1-(x/half)**2));
    const v=p.clone().addScaledVector(miter,-inset);
    const exposure=([.58,.77,.97,1.06,1.02][edgeIndex]??1.04)*tone;
    points.push(x*(1-tapered/half),top+v.y,v.x);
    uv.push(x/.285,length/.285);
    // The front fold takes a dark red bounce from the cushion;
    // leave the welt cream even at the base of the lumbar roll.
    const tint=edgeIndex>=2&&edgeIndex<=4?Math.max(.0,warm*.12):warm;
    color.push(exposure,exposure*(1+tint*.96),exposure*(1+tint*.35));
    if(i===n||j===stride-1)continue;
    const index=i*stride+j;
    const trim=(head?(j===3||j===stride-5):((j===2||j===3||j===stride-4||j===stride-5)&&i>=1&&i<=12)) ||
               (binding&&j>=3&&j<stride-4);
    (trim?bands:tri).push(index,index+1,index+stride,index+stride,index+1,index+stride+1);
   }
  }
  // Triangulate the concave cheeks separately for planar UVs and a
  // crisp fold around the outside of the chamfer.
  for(const side of [0,stride-1]){
   const start=points.length/3,face=[];
   for(let i=0;i<n;i++){
    const k=3*(i*stride+side),x=points[k],y=points[k+1],z=points[k+2];
    const t=head?.41+.31*T.MathUtils.smoothstep(y-top,.715,.95):.43+.16*T.MathUtils.smoothstep(y-top,-.16,.55);
    points.push(x,y,z);uv.push(z/.285,y/.285);color.push(t,t*.99,t*1.57);
    face.push(new T.Vector2(z,y));
   }
   for(const [i,j,k] of T.ShapeUtils.triangulateShape(face,[])){
    if(side===0)tri.push(start+i,start+j,start+k);
    else tri.push(start+i,start+k,start+j);
   }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(points,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geo.setAttribute('color',new T.Float32BufferAttribute(color,3));
  geo.setIndex([...tri,...bands]);geo.computeVertexNormals();
  const normals=geo.attributes.normal;
  for(let j=0;j<stride;j++){
   const last=n*stride+j;
   const v=new T.Vector3().fromBufferAttribute(normals,j).add(new T.Vector3().fromBufferAttribute(normals,last)).normalize();
   normals.setXYZ(j,v.x,v.y,v.z);normals.setXYZ(last,v.x,v.y,v.z);
  }
  // The two parts share boundary normals. Only their materials differ.
  const binding=geo.clone();binding.setIndex(bands);geo.setIndex(tri);
  cloth.push(geo);welt.push(binding);
 }
 // A boxed foam edge stays thick at the front, then curves up into the
 // lumbar insert. Keep both hip anchors planar and clear of the rounded lip.
 wrap([
  [tip,-.041,.86,.52],[tip-.002,-.012,1.02,.47,true],[tip-.018,-.002,1.28,1.36],
  [tip-.065,0,1.62,1.70],[.052,0,1.56,1.70],[-.052,0,1.49,1.64],[-.210,.001,1.03,.94],
  [-.233,.012,.33,-.39],[-.216,.104,.49,-.53],[-.182,.214,.82,-.28],[-.219,.364,1.08,-.06],
  [-.267,.554,1.19,.06],[-.282,.628,1.21,.13,true],[-.293,.647,1.12],
  [-.394,.647,.89],[-.411,.628,.79],[-.417,.561,.76],[-.395,.212,.71],
  [-.376,.008,.64],[-.354,-.056,.57],[-.315,-.111,.48],[-.263,-thickness,.41],
  [tip-.034,-thickness,.41],[tip-.01,-thickness+.008,.54],[tip,-thickness+.025,.83,.72]
 ],width);
 // A narrow six-sided roll with softened corners and a broad front panel.
 // The underside is in contact with the shoulder along its whole lower seam.
 wrap([
  [-.234,.642,.24,-.64],[-.207,.666,.43,-.62],[-.190,.697,.67,-.42],
  [-.189,.717,.77,-.28],[-.196,.796,1.21,.01],[-.202,.810,1.22,.15],
  [-.232,.858,1.32,.47],[-.245,.868,1.4,.65],[-.337,.868,1.39,.60],
  [-.349,.862,1.23,.39],[-.381,.821,1.08,.23],[-.388,.806,.98],
  [-.388,.708,.87],[-.382,.691,.7],[-.342,.647,.49],[-.332,.642,.3]
 ],width*.602,true);
 return {back:cloth[0],head:cloth[1],piping:welt[0],lip:welt[1]};
}

// Narrow bevels preserve the straight cushion edges in the aisle view.
// The side profile changes direction at the lumbar break. The front welt
// follows these same rings instead of passing through the centre of the pad.
export function seatPads(cushion){
 const passenger=COACH_CUSHION['bus-seat'];
 if(cushion.width===passenger.width&&cushion.depth===passenger.depth)return passengerPads(cushion);
 const {width:w,top:y,depth:d,centerZ:z}=cushion,high=y+.68;
 const base=[
  [y-.154,w-.055,d-.074,z,.038],[y-.118,w-.012,d-.012,z,.031],
  [y-.019,w,d,z,.032],[y-.004,w-.018,d-.018,z,.026],[y,w-.042,d-.041,z,.021]
 ];
 const back=[
  [y-.114,w-.05,.147,-.217,.023],[y+.014,w-.006,.172,-.201,.025],
  [y+.148,w,.183,-.203,.036],[y+.37,w-.023,.182,-.249,.039],
  [high-.066,w-.074,.174,-.287,.038],[high-.015,w-.087,.162,-.292,.035],
  [high,w-.109,.143,-.294,.028]
 ];
 const head=[
  [high-.005,w-.166,.136,-.295,.028],
  [high+.014,w-.130,.165,-.292,.033],
  [high+.048,w-.111,.193,-.289,.043],
  [high+.123,w-.111,.198,-.289,.048],
  [high+.162,w-.136,.182,-.292,.048],
  [high+.190,w-.178,.132,-.294,.035],
  [high+.201,w-.229,.078,-.296,.022]
 ];
 // UVs stay continuous on each longitudinal strip, including the headrest.
 const xyz=[],uv=[],index=[];
 // Fit the piping to both faces of the upholstered back and headrest.
 // Its outer edge turns into the side radius at every change of section.
 function edgeStrip(rings,side,face){
  const start=xyz.length/3;
  for(const [i,[h,width,depth,offset,r]] of rings.entries()){
   for(const outer of [false,true]){
    const x=width/2-r+(outer?r*.48:-.007);
    xyz.push(side*x,h,offset+face*(depth/2+.003-(outer?r*.129:0)));
    uv.push(+outer,i);
   }
   if(i){
    const a=start+(i-1)*2;
    if(side===face)index.push(a,a+1,a+2,a+2,a+1,a+3);
    else index.push(a,a+2,a+1,a+2,a+3,a+1);
   }
  }
 }
 for(const rings of [back,head])for(const side of [-1,1])for(const face of [-1,1])edgeStrip(rings,side,face);
 const trim=(profile,a,b)=>profile.slice(a,b).map(([h,w,d,z,r])=>[h,w+.006,d+.006,z,r]);
 const piping=new T.BufferGeometry();
 piping.setAttribute('position',new T.Float32BufferAttribute(xyz,3));piping.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 piping.setIndex(index);piping.computeVertexNormals();
 // Tan facing, russet sides and a warm crown. The crease where the back
 // meets the seat is shaded in the mesh, independently of sun direction.
 return {
  base:coachPad(base,{seat:true,tones:[[.29,.18,.15],[.47,.27,.20],[.59,.34,.22],[1,1,1],[1,1,1]]}),
  back:coachPad(back,{tones:[[.31,.22,.14],[.32,.19,.21],[.91,.80,.82],[1.14,1.12,1.06],[1.22,1.26,1.14],[1,1,1],[.82,.74,.68]]}),
  head:coachPad(head,{tones:[[.32,.21,.17],[.86,.70,.55],[.97,.92,.84],[1.12,1.15,1.03],[1.24,1.35,1.06],[1.34,1.60,1.07],[1.46,1.93,1.27]]}),
  piping,lip:coachPad(trim(base,2,4),{openEnds:true}),shoulder:coachPad(trim(back,4,6),{openEnds:true})
 };
}

export function stationFrost(c,w,h){
 // One elevation across the whole wall. Each window sees its own portion
 // through ground glass, including the distant school and the nearer canopy.
 const sky=c.createLinearGradient(0,0,0,h);
 for(const [at,color] of [[0,'#a4c2cf'],[.42,'#c6d9d8'],[.75,'#d7dfd1'],[1,'#a4b7ad']])sky.addColorStop(at,color);
 c.fillStyle=sky;c.fillRect(0,0,w,h);
 const rng=sectionRandom(560,2);c.save();c.filter='blur(4px)';
 for(let x=-34;x<w;){
  const width=70+rng()*130,top=h*(.25+rng()*.25);
  c.fillStyle=rng()>.5?'#98b0b3':'#afbbb7';c.fillRect(x,top,width,h-top);
  c.fillStyle='rgba(80,108,121,.38)';
  for(let y=top+7;y<h;y+=16)for(let j=x+5;j<x+width-8;j+=19)c.fillRect(j,y,12,9);
  x+=width+18+rng()*44;
 }
 c.filter='blur(6px)';
 for(let x=-28;x<w+60;x+=18+rng()*32){
  const y=h*(.65+.15*Math.sin(x/w*11)+rng()*.16),r=17+rng()*27;
  c.fillStyle=rng()>.45?'#879d8a':'#9eaf91';
  c.beginPath();c.ellipse(x,y,r*1.4,r,0,0,Math.PI*2);c.fill();c.fillRect(x-r,y,r*2,h-y);
 }
 c.restore();
 const haze=c.createLinearGradient(0,0,0,h);haze.addColorStop(0,'rgba(223,233,229,.24)');haze.addColorStop(.58,'rgba(225,234,226,.41)');haze.addColorStop(1,'rgba(190,203,194,.44)');
 c.fillStyle=haze;c.fillRect(0,0,w,h);
 const sheen=c.createLinearGradient(0,h,w,0);
 for(const [at,opacity] of [[0,0],[.11,.13],[.21,.02],[.49,.04],[.57,.17],[.69,.02],[1,.08]])sheen.addColorStop(at,'rgba(239,248,246,'+opacity+')');
 c.fillStyle=sheen;c.fillRect(0,0,w,h);
}

// One static contact map per deck, drawn in the same XZ frame as the
// furniture. Transmitted sunlight comes from the actual window openings.
export function coachFloorOcclusion(c,w,h,deck){
 const {body,table}=BUS,level=deck?BUS.high:BUS.low;
 const px=w/(body.maxX-body.minX),pz=h/(body.maxZ-body.minZ);
 const image=c.createImageData(w,h),pixels=image.data;
 pixels.fill(255);
 // Integrate soft rectangular footprints in metres. A narrow contact lobe
 // belongs to parts touching the rubber; a suspended pan casts broad shade.
 // Only visit each footprint's bounding pixels, once when the coach loads.
 function shade(x,z,width,depth,falloff,strength){
  const cx=(x-body.minX)*px-.5,cz=(z-body.minZ)*pz-.5;
  const rx=width*.5,rz=depth*.5;
  const left=Math.max(0,Math.ceil(cx-(rx+falloff)*px)),right=Math.min(w-1,cx+(rx+falloff)*px);
  const top=Math.max(0,Math.ceil(cz-(rz+falloff)*pz)),bottom=Math.min(h-1,cz+(rz+falloff)*pz);
  for(let j=top;j<=bottom;j++){
   const dz=Math.max(0,Math.abs(j-cz)/pz-rz);
   for(let i=left;i<=right;i++){
    const dx=Math.max(0,Math.abs(i-cx)/px-rx);
    const d=(dx*dx+dz*dz)/(falloff*falloff);
    if(d<1)pixels[4*(j*w+i)]*=1-strength*(1-d)*(1-d)/(1+4*d);
   }
  }
 }
 function footprint(b,falloff,strength){
  shade((b.minX+b.maxX)/2,(b.minZ+b.maxZ)/2,b.maxX-b.minX,b.maxZ-b.minZ,falloff,strength);
 }
 // Follow the actual wall breaks, leaving daylight at the passenger door
 // and an unbroken path through the open driver's gate.
 for(const wall of BUS_WALLS){
  if(wall.minY!==level||wall.id.startsWith('stair-rail-'))continue;
  footprint(wall,deck?.42:.68,.65);
 }
 for(const b of BUS_FURNITURE){
  if(b.minY===level&&b.id.startsWith('coach-bulkhead-'))footprint(b,.29,.76);
 }
 for(const s of BUS_SEATS)if(s.busDeck===deck){
  const pad=COACH_CUSHION[s.surface];
  if(s.surface==='bus-seat'){
   const x=s.x+pad.centerZ;
   // The foot runs along X, not across the seat. Only the steel plate
   // touches the floor. Keep the gap below the suspended drawer legible.
   // The back blocks the brightest part of the sky. Pool its shade
   // around the base, with a wider and softer penumbra on the aisle side.
   shade(x-.023,s.z,pad.depth*.68,pad.width*.72,.74,.803);
   shade(x-.18,s.z,pad.depth*.22,pad.width*.68,.47,.15);
   shade(x+coachFoot.forward,s.z-coachPostOffset(s.z),coachFoot.length,coachFoot.width,.095,.93);
   shade(s.deskX+.04,s.deskZ,COACH_STORAGE.depth*.81,COACH_STORAGE.width*.88,.60,.37);
  }else{
   const dx=Math.round(Math.sin(s.yaw)),dz=Math.round(Math.cos(s.yaw));
   shade(s.x,s.z,.33,.33,.575,.46);
   for(const u of [-.225,.225])for(const v of [-.277,.224])
    shade(s.x+u*dz+v*dx,s.z-u*dx+v*dz,.034,.034,.159,.93);
  }
 }
 for(const f of BUS.flights){
  // Only the first three treads have a plinth. The upper stringer floats
  // above the lower floor and ends at the lip of the deck opening.
  const run=f.maxX-f.minX,x=(f.minX+f.maxX)/2,z=(f.minZ+f.maxZ)/2;
  if(deck){
   for(const edge of [f.minZ,f.maxZ])shade(x,edge,run,.044,.19,.34);
  }else{
   const base=3*run/f.treads,foot=x-f.rise*(run-base)*.5;
   shade(x,z,run-.16,f.maxZ-f.minZ,.64,.33);
   shade(foot,z,base,f.maxZ-f.minZ+.077,.26,.79);
  }
 }
 if(deck){
  const leg=table.size/2-.09;
  shade(table.x,table.z,table.size*.69,table.size*.69,.98,.57);
  for(const x of [-leg,leg])for(const z of [-leg,leg])
   shade(table.x+x,table.z+z,.043,.043,.21,.92);
 }else{
  shade(12.26,-14.69,.43,.46,.45,.78);
 }
 for(const p of BUS_POSTS)if(p.busDeck===deck)shade(p.x,p.z,.16,.16,.31,.78);
 for(let i=0;i<pixels.length;i+=4)pixels[i+1]=pixels[i+2]=pixels[i];
 c.putImageData(image,0,0);
}

// Looking out of the lift, the four lights of the station window appear
// together between two poster walls. The glass and the floor projection
// must share the same bounds so there is no sunlight through the posters.
export const stationGlazing=Object.freeze({start:-1.94,end:2.46,lights:4,mullion:.068});

export function stationSunlight(c,w,h){
 const x0=BUS.station.minX,x1=BUS.station.maxX,z0=BUS.station.minZ,z1=BUS.station.maxZ-.10;
 const px=x=>(x-x0)/(x1-x0)*w,pz=z=>(z-z0)/(z1-z0)*h;
 const {start,end,lights,mullion}=stationGlazing;
 const pitch=(end-start)/lights;
 c.fillStyle='rgba(49,55,53,.22)';c.fillRect(0,0,w,h);
 // Project from the right-hand bank seen on leaving the lift, leaving
 // both the dark threshold and the narrow band under the sill in shade.
 const beam=c.createLinearGradient(px(x1),0,px(x1-3.76),0);
 beam.addColorStop(0,'rgba(255,248,221,.31)');beam.addColorStop(1,'rgba(255,247,210,.12)');
 for(let i=0;i<lights;i++){
  const a=start+i*pitch+mullion*.5,b=a+pitch-mullion;
  c.beginPath();c.moveTo(px(x1-.63),pz(a-.17));c.lineTo(px(x1-3.76),pz(a-.97));
  c.lineTo(px(x1-3.76),pz(b-.97));c.lineTo(px(x1-.63),pz(b-.17));c.closePath();
  c.save();c.globalCompositeOperation='destination-out';c.filter='blur(3px)';c.fillStyle='#000';c.fill();c.restore();
  c.save();c.filter='blur(4px)';c.fillStyle=beam;c.fill();c.restore();
 }
 for(const [ax,ay,bx,by] of [[0,0,w*.075,0],[w,0,w*.88,0],[0,0,0,h*.026],[0,h,0,h*.973]]){
  const shade=c.createLinearGradient(ax,ay,bx,by);shade.addColorStop(0,'rgba(42,51,49,.27)');shade.addColorStop(1,'transparent');
  c.fillStyle=shade;c.fillRect(0,0,w,h);
 }
}

export function queuePrint(c,w,h){
 c.strokeStyle='#e5b62d';c.lineWidth=w*.022;c.strokeRect(w*.034,h*.03,w*.932,h*.94);
 for(const side of [-1,1]){c.save();c.translate(w*(.50+side*.16),h*.47);c.scale(w*.51,h*.64);c.rotate(side*.14);c.fillStyle='#f1eddf';
  c.beginPath();c.moveTo(-.10,.13);c.bezierCurveTo(-.18,-.03,-.20,-.36,-.03,-.40);c.bezierCurveTo(.13,-.43,.22,-.20,.144,-.05);c.lineTo(.085,.13);c.closePath();c.fill();
  c.beginPath();c.moveTo(-.10,.175);c.lineTo(.086,.175);c.bezierCurveTo(.112,.41,-.13,.42,-.10,.175);c.fill();c.restore();}
}
