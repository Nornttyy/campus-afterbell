import * as T from './vendor/three.module.js';
import {BUS,BUS_SEATS,BUS_POSTS,BUS_RESTROOM,COACH_CUSHION} from './bus-layout86.js?v=campus-299&rev=299';
import {sectionRandom} from './excursion-journey91.js?v=campus-93';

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
function passengerPads({width,depth,top,centerZ}){
 const tip=centerZ+depth*.5;
 const cloth=[],welt=[];
 function wrap(section,w,head=false){
  // Each section station is [fore/aft, height above sitting plane,
  // diffuse intensity, warm seat tint, trim on the next span].
  const contour=section.map(([z,y])=>new T.Vector2(z,y));
  const n=contour.length,half=w*.5,points=[],uv=[],color=[],tri=[],bands=[];
  const at=i=>contour[(i+n)%n];
  const normal=i=>{
   const d=at(i+1).clone().sub(at(i)).normalize();
   return new T.Vector2(d.y,-d.x);
  };
  const edge=head?.028:.024;
  const lanes=[half,half-.005,half-.014,half-edge,half-edge-.019,half-.103];
  const columns=lanes.map(x=>-x).concat(0,lanes.slice().reverse());
  const stride=columns.length;
  let length=0;
  for(let i=0;i<=n;i++){
   const k=i%n,p=at(i),a=normal(i-1),b=normal(i);
   const miter=a.clone().add(b).divideScalar(1+a.dot(b));
   if(i)length+=p.distanceTo(at(i-1));
   const [,,tone,warm=0,binding=false]=section[k];
   const tapered=head?0:T.MathUtils.smoothstep(p.y,.16,.645)*.014;
   for(let j=0;j<stride;j++){
    const x=columns[j],edgeIndex=Math.min(j,stride-1-j);
    // The crown is on the back cushion only. The sitting surface stays
    // level under the player's hips and at the original anchor height.
    const crown=head?.005:T.MathUtils.smoothstep(p.y,.012,.16)*.009;
    const inset=([.017,.006,.001,0][edgeIndex]??-crown*(1-(x/half)**2));
    const v=p.clone().addScaledVector(miter,-inset);
    const exposure=([.51,.66,.87,.99,1][edgeIndex]??1.04)*tone;
    points.push(x*(1-tapered/half),top+v.y,v.x);
    uv.push(x/.34,length/.34);
    color.push(exposure,exposure*(1+warm*.96),exposure*(1+warm*.35));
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
    const t=head?.61:.44+.12*T.MathUtils.smoothstep(y-top,-.16,.55);
    points.push(x,y,z);uv.push(z/.34,y/.34);color.push(t,t*.79,t*.72);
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
 wrap([
  [tip,-.033,.95,1],[tip-.003,-.014,1,1,true],[tip-.019,-.003,1.05,1],
  [tip-.04,0,1.27,1.30],[.052,0,1.23,1.28],[-.052,0,.86,1.14],[-.093,.003,.32,.4],
  [-.099,.018,.26],[-.078,.106,.65],[-.084,.155,.82],[-.156,.347,1.06],
  [-.197,.572,1.15],[-.206,.636,1.08,0,true],[-.218,.659,.89],
  [-.339,.66,.84],[-.373,.643,.76],[-.386,.591,.71],[-.343,.186,.63],
  [-.313,.021,.50],[-.282,-.056,.44],[-.231,-.129,.39],[-.152,-.165,.38],
  [tip-.043,-.165,.39],[tip-.009,-.142,.5],[tip,-.112,.63]
 ],width);
 wrap([
  [-.217,.657,.40],[-.193,.691,.82],[-.186,.737,.97],
  [-.19,.802,1.08],[-.214,.854,1.26,.34],[-.237,.868,1.34,.57],
  [-.346,.868,1.28,.55],[-.382,.833,1.03],[-.389,.722,.82],
  [-.364,.674,.65],[-.341,.657,.4]
 ],width-.173,true);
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
 const {body,table}=BUS,spanX=body.maxX-body.minX,spanZ=body.maxZ-body.minZ;
 c.fillStyle='#fff';c.fillRect(0,0,w,h);
 c.save();
 c.scale(w/spanX,h/spanZ);
 c.translate(-body.minX,-body.minZ);
 function shade(x,z,rx,rz,amount){
  c.save();c.translate(x,z);c.scale(rx,rz);
  const g=c.createRadialGradient(0,0,0,0,0,1);
  g.addColorStop(0,'rgba(0,0,0,'+amount+')');g.addColorStop(.52,'rgba(0,0,0,'+amount*.52+')');g.addColorStop(1,'transparent');
  c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();
 }
 // Stock shade in the wall returns and along the seat banks is baked
 // once in deck coordinates, independent of sun position and route speed.
 for(const z of [body.minZ,body.maxZ]){
  const edge=(z===body.minZ?1:-1)*(deck?.31:.52);
  const g=c.createLinearGradient(0,z,0,z+edge);
  g.addColorStop(0,'rgba(0,0,0,.74)');g.addColorStop(.45,'rgba(0,0,0,.23)');g.addColorStop(1,'transparent');
  c.fillStyle=g;c.fillRect(body.minX,z,spanX,edge);
 }
 if(!deck){
  const midZ=(body.minZ+body.maxZ)*.5;
  for(const side of [-1,1])shade(1.92,midZ+side*1.61,4.01,1.39,.37);
  for(const s of BUS_RESTROOM.solids)if(/^toilet-(left|right|rear|pier)-/.test(s.id)){
   shade((s.minX+s.maxX)/2,(s.minZ+s.maxZ)/2,(s.maxX-s.minX)*.66+.23,(s.maxZ-s.minZ)*.66+.23,.64);
  }
 }
 for(const s of BUS_SEATS)if(s.busDeck===deck){
  shade(s.x,s.z,.55,.52,s.surface==='bus-table'?.26:.59);
  if(s.surface==='bus-seat'){
   shade(s.x-.04,s.z,.24,.24,.67);
   shade(s.deskX,s.z,.40,.48,.32);
  }else{
   const dx=Math.round(Math.sin(s.yaw)),dz=Math.round(Math.cos(s.yaw));
   for(const u of [-.225,.225])for(const v of [-.277,.224])shade(s.x+u*dz+v*dx,s.z-u*dx+v*dz,.085,.085,.63);
  }
 }
 // Recessed joints where the stair cheeks and the dividers meet the deck.
 for(const f of BUS.flights){
  const centre=(f.minX+f.maxX)*.5;
  for(const z of [f.minZ,f.maxZ])shade(centre,z,(f.maxX-f.minX)*.7,.26,deck?.30:.64);
 }
 if(!deck){
  const cab=BUS.cab;
  shade((cab.minX+cab.maxX)/2,cab.z,(cab.maxX-cab.minX)*.72,.39,.65);
 }
 if(deck===1){
  shade(table.x,table.z,1.5,1.5,.54);
  const leg=table.size/2-.09;
  for(const x of [-leg,leg])for(const z of [-leg,leg])shade(table.x+x,table.z+z,.11,.11,.65);
 }
 for(const p of BUS_POSTS)if(p.busDeck===deck)shade(p.x,p.z,.34,.34,.61);
 for(const z of [body.minZ,body.maxZ]){
  const g=c.createLinearGradient(0,z,0,z+(z===body.minZ?.53:-.53));
  g.addColorStop(0,'rgba(0,0,0,.68)');g.addColorStop(1,'transparent');
  c.fillStyle=g;c.fillRect(body.minX,body.minZ,spanX,spanZ);
 }
 c.restore();
}

export function stationBay(i){
 const z=-5.24+i*3.11,wide=i===1||i===4;
 return {z,wide,opening:wide?2.85:2.11,centre:z+(wide?0:.34)};
}

export function stationSunlight(c,w,h){
 const x0=BUS.station.minX,x1=BUS.station.maxX,z0=BUS.station.minZ,z1=BUS.station.maxZ-.10;
 const px=x=>(x-x0)/(x1-x0)*w,pz=z=>(z-z0)/(z1-z0)*h;
 // Same five bays as the west wall. The first is the station door.
 c.fillStyle='rgba(54,67,72,.16)';c.fillRect(0,0,w,h);
 for(let bay=1;bay<5;bay++){
  const {centre,opening}=stationBay(bay);
  for(const pane of [-1,1]){
   const mid=centre+pane*opening*.25,half=opening*.25-.05;
   c.save();c.globalCompositeOperation='destination-out';c.filter='blur(4px)';c.fillStyle='#000';
   c.beginPath();c.moveTo(px(x0)-8,pz(mid-half));c.lineTo(px(x0+3.73),pz(mid-half-1.22));
   c.lineTo(px(x0+3.73),pz(mid+half-1.22));c.lineTo(px(x0)-8,pz(mid+half));c.closePath();c.fill();c.restore();
   c.save();c.filter='blur(5px)';
   const beam=c.createLinearGradient(0,0,px(x0+3.73),0);beam.addColorStop(0,'rgba(255,243,202,.22)');beam.addColorStop(1,'rgba(255,243,202,.07)');
   c.fillStyle=beam;c.fill();c.restore();
  }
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
