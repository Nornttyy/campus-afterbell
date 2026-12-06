import * as T from './vendor/three.module.js';
import {BUS,BUS_SEATS} from './bus-layout86.js?v=campus-265&rev=265';
import {sectionRandom} from './excursion-journey91.js?v=campus-93';

// Upholstered pieces taper and lean independently of the passenger's level
// sitting surface. The ivory piping follows the same cross section as the pad.
export function coachPad(rings,{lumbar=false,openEnds=false}={}){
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
   const crown=row===0||row===rings.length-1?0:.012;
   if(corner%2===0){
    // At the shoulders the bolsters stand proud of the centre. The lower
    // part rolls out under the spine, while the back of the seat stays convex.
    const scoop=lumbar&&sz>0&&row>1&&row<rings.length-2?.039:0;
    points.push([0,y,z+sz*(depth*.5+crown-scoop)]);
   }
   else points.push([sx*(width*.5+crown),y,z]);
  }
  points.push(points[0]);
  let distance=0;
  for(const [i,point] of points.entries()){
   if(i)distance+=Math.hypot(point[0]-points[i-1][0],point[2]-points[i-1][2]);
   p.push(...point);uv.push(distance/tile,y/tile);
   const seam=row===0?.69:row===rings.length-1?.89:1;
   const value=seam*(i%(segments+2)===segments+1?1:.93);
   colors.push(value,value,value);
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
   p.push(p[k],p[k+1],p[k+2]);uv.push(p[k]/tile,p[k+2]/tile);colors.push(1,1,1);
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

export function seatPads(cushion,upper){
 const width=cushion.width,top=cushion.top,high=upper?.94:1.115;
 return {
  base:coachPad([[top-.115,width-.08,cushion.depth-.07,cushion.centerZ,.071],[top-.091,width,cushion.depth,cushion.centerZ,.083],[top-.025,width,cushion.depth,cushion.centerZ,.083],[top,width-.055,cushion.depth-.053,cushion.centerZ,.078]]),
  back:coachPad([[top-.032,width-.12,.145,-.20,.060],[top+.065,width-.048,.199,-.208,.080],[top+.19,width-.01,.204,-.225,.085],[high-.19,width,.197,-.265,.084],[high-.064,width-.027,.179,-.281,.077],[high-.010,width-.083,.165,-.282,.067],[high+.008,width-.142,.145,-.284,.064]],{lumbar:true}),
  piping:coachPad([[high-.031,width-.059,.174,-.282,.073],[high-.027,width-.055,.181,-.282,.074],[high-.020,width-.068,.173,-.282,.071]],{openEnds:true}),
  head:coachPad([[high,width-.165,.125,-.286,.058],[high+.030,width-.135,.158,-.290,.069],[high+.129,width-.144,.170,-.301,.074],[high+.183,width-.182,.148,-.308,.067],[high+.202,width-.244,.112,-.308,.050]])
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

export function coachSunlight(c,w,h){
 const {body}=BUS,rangeX=body.maxX-body.minX,rangeZ=body.maxZ-body.minZ;
 // Local +z maps towards the bottom of a horizontal plane's texture.
 const toX=x=>(x-body.minX)/rangeX*w,toZ=z=>(z-body.minZ)/rangeZ*h;
 c.fillStyle='rgba(28,41,56,.37)';c.fillRect(0,0,w,h);
 function light(x0,x1,start,end){
  c.save();c.globalCompositeOperation='destination-out';c.fillStyle='rgba(0,0,0,.86)';c.shadowColor='rgba(0,0,0,.67)';c.shadowBlur=5;
  c.beginPath();c.moveTo(toX(x0),toZ(start));c.lineTo(toX(x1),toZ(start));
  c.lineTo(toX(x1+1.40),toZ(end));c.lineTo(toX(x0+1.40),toZ(end));c.closePath();c.fill();c.restore();
 }
 for(let x=body.minX+.11;x<body.maxX-.66;x+=2.56)light(x,x+2.23,body.minZ-.05,body.maxZ-.42);
 for(const s of BUS_SEATS)if(!s.busDeck){
  const x=toX(s.x+.17),y=toZ(s.z+.09);
  c.save();c.translate(x,y);c.scale(w/rangeX,h/rangeZ);
  const contact=c.createRadialGradient(0,0,0,0,0,.55);contact.addColorStop(0,'rgba(20,25,32,.37)');contact.addColorStop(.48,'rgba(22,27,32,.22)');contact.addColorStop(1,'transparent');
  c.fillStyle=contact;c.fillRect(-.55,-.55,1.1,1.1);c.restore();
 }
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
