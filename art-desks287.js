import * as T from './vendor/three.module.js';
import {ART_BOARD as board,ART_NAMES,SUBJECTS,artSubject} from './art-studio287.js?v=campus-287&rev=287';

// Each subject shares a pencil pass and a colour pass across every desk.
function lesson(c,subject,colour){
 const ink=colour?'#46322c':'#938a7b',paper='#fffbea',mint='#38a68b',coral='#ef5648',yellow='#ffbd37';
 c.fillStyle=paper;c.fillRect(0,0,900,600);
 c.lineCap='round';c.lineJoin='round';
 const shape=(path,fill,w=6)=>{
  const p=new Path2D(path);c.fillStyle=colour?fill:paper;c.fill(p);
  if(w){c.strokeStyle=ink;c.lineWidth=colour?w:w*.53;c.stroke(p);}
 };
 const oval=(x,y,a,b,fill,w=4)=>{
  c.beginPath();c.ellipse(x,y,a,b,0,0,Math.PI*2);c.fillStyle=colour?fill:paper;c.fill();
  if(w){c.strokeStyle=ink;c.lineWidth=colour?w:w*.53;c.stroke();}
 };
 c.strokeStyle='#e2d8bd';c.lineWidth=2;c.strokeRect(20,20,860,560);
 c.fillStyle='#368774';c.font='bold 26px sans-serif';c.fillText('色彩练习',45,61);
 c.font='bold 21px sans-serif';c.fillStyle='#86795e';c.textAlign='right';c.fillText(ART_NAMES[subject]+'   /   0'+(SUBJECTS.indexOf(subject)+1),854,59);
 c.textAlign='left';
 for(const [i,paint]of [yellow,coral,mint,'#508bc3','#714f9a'].entries()){
  c.fillStyle=paint;c.beginPath();c.roundRect(45+i*44,529,35,23,6);c.fill();
 }
 c.fillStyle='#a59b80';c.font='18px sans-serif';c.fillText('观察形状，涂上颜色',680,551);
 if(colour){
  oval(454,298,226,216,'#ffecb4',0);
  oval(455,480,192,17,'#d5b87c',0);
  for(const [x,y] of [[229,177],[654,386],[664,177],[200,366]]){
   c.save();c.translate(x,y);shape('M0 -26 Q1 -3 19 0 Q2 1 0 26 Q-2 2 -19 0 Q-1 -2 0 -26',mint,0);c.restore();
  }
 }
 if(subject==='burger'){
  shape('M261 395 Q259 470 330 470 H572 Q642 470 639 395Z','#ef8d30');
  shape('M255 403 Q217 363 260 333 H639 Q681 375 643 403 Q455 419 255 403Z','#95412a');
  shape('M254 324 L328 380 L417 345 L558 382 L640 320Z',yellow);
  shape('M253 321 Q225 287 266 267 H627 Q681 287 649 320Z',coral);
  shape('M248 254 Q178 306 273 302 Q303 336 334 298 Q385 328 426 295 Q493 322 530 292 Q590 331 614 293 Q720 314 648 253Z','#80ba4c');
  shape('M245 260 C238 89 646 63 655 260 Q446 286 245 260Z','#ffa933');
  for(let i=0;i<14;i++)oval(318+(i*71)%266,175+(i*31)%63,9,4,'#fff4af',1.5);
 }else if(subject==='banana'){
  shape('M261 140 L299 122 L321 174 Q433 344 640 205 L662 223 Q624 450 423 449 Q255 433 280 193Z',yellow);
  shape('M283 192 L262 140 L299 122 L321 174Z','#81b146');
  shape('M641 205 L671 185 L687 210 L662 223Z','#71412a');
  shape('M303 215 Q403 420 625 246 Q541 421 382 389 Q314 361 303 215Z','#ffe768',3);
  oval(418,419,8,5,'#ad6934',1);oval(451,422,6,4,'#ad6934',1);
 }else if(subject==='drink'){
  shape('M355 141 L375 104 H525 L545 141 V438 L523 472 H377 L355 438Z',coral);
  shape('M355 226 L545 173 V333 L355 382Z','#ff7e3e',2);
  oval(450,279,68,68,paper);oval(450,279,50,50,yellow,2);
  for(let i=0;i<8;i++){c.save();c.translate(450,279);c.rotate(i*Math.PI/4);shape('M0 0 L0 46','#fff',2);c.restore();}
  for(const [x,y,a]of [[394,173,13],[414,147,6],[500,395,14],[475,411,7]])oval(x,y,a,a,paper,2);
  oval(450,107,77,12,'#e1e8dc');oval(450,106,22,5,'#a7b8b5',2);
  shape('M375 455 Q450 466 525 455 V470 Q450 482 375 470Z','#cedbdc');
 }else{
  shape('M285 115 L309 103 L334 114 L366 103 L393 114 L421 103 L450 114 L490 103 L522 114 L552 103 L582 114 L615 103 L593 173 Q630 307 593 423 L611 467 H289 L304 420 Q268 309 307 170Z',mint);
  shape('M305 148 H594 M307 432 H593',paper,4);
  shape('M304 223 L590 173 L599 332 L304 392Z','#ffd649',3);
  oval(416,307,86,63,yellow);oval(476,260,84,61,'#ffda62');
  for(let i=0;i<5;i++)shape('M'+(424+i*22)+' 235 l23 45',paper,3);
 }
}

export function createArtDesks(root,texture){
 const places=new Map(),prints=new Map(),materials=[],geometry=[];
 const own=g=>(geometry.push(g),g);
 const solid=(color,opts={})=>{
  const m=new T.MeshStandardMaterial({color,roughness:.84,...opts});materials.push(m);return m;
 };
 const pale=solid(0xf0bb71),wood=solid(0xb7773d),clip=solid(0x486367,{metalness:.27}),cream=solid(0xfff1c8);
 const ink=[0xed6745,0xffc43d,0x54ac80,0x4b8fbd,0x866ca7].map(c=>solid(c));
 const card=own(new T.PlaneGeometry(board.width,board.height));
 const base=new T.BoxGeometry(1,1,1);own(base);
 const pot=own(new T.CylinderGeometry(.03,.03,.014,14));
 const rows=[];
 const transform=new T.Object3D();
 const piece=(material,x,y,z,w,h,d,a=0,geo=base)=>{
  transform.position.set(x,y,z);transform.rotation.set(a,0,0);transform.scale.set(w,h,d);transform.updateMatrix();
  rows.push({material,matrix:transform.matrix.clone(),geo});
 };
 const slope=board.tilt;
 piece(wood,0,board.y-.021,board.z,.883,.033,.594,-slope);
 piece(pale,0,.91,-.259,.921,.051,.047);
 for(const sign of [-1,1]){
  piece(wood,sign*.28,1.01,.25,.042,.258,.042,.23);
  piece(clip,sign*.24,1.171,.246,.086,.032,.062,-slope);
 }
 piece(cream,-.525,.907,0,.116,.041,.455);
 ink.forEach((m,i)=>piece(m,-.525,.935,(i-2)*.079,1,1,1,0,pot));
 const instances=rows.map(({material,geo})=>{
  const mesh=new T.InstancedMesh(geo,material,36);mesh.count=0;mesh.receiveShadow=true;
  mesh.name='studio-supplies';root.add(mesh);return mesh;
 });
 function print(subject){
  if(prints.has(subject))return prints.get(subject);
  const pair=[false,true].map(color=>{
   const map=texture(900,600,c=>lesson(c,subject,color));map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
   return solid(0xffffff,{map});
  });
  prints.set(subject,pair);return pair;
 }
 const axis=new T.Object3D(),matrix=new T.Matrix4();
 function setSeats(seats){
  for(const x of places.values())x.group.visible=false;
  let count=0;
  for(const seat of seats){
   if(seat.map!=='art')continue;
   let place=places.get(seat.id);
   if(!place){
    const group=new T.Group(),sheet=new T.Mesh(card,cream),wash=new T.Mesh(own(new T.PlaneGeometry(board.width,board.height,32,1)),cream);
    group.name='art-paper-'+seat.id;group.add(sheet,wash);root.add(group);wash.position.z=.001;
    place={group,sheet,wash,subject:null,amount:-1};places.set(seat.id,place);
   }
   axis.position.set(seat.deskX,0,seat.deskZ);axis.rotation.y=seat.yaw||0;axis.updateMatrix();
   rows.forEach((r,i)=>instances[i].setMatrixAt(count,matrix.multiplyMatrices(axis.matrix,r.matrix)));
   count++;
   place.group.visible=true;place.group.position.set(0,board.y,board.z).applyMatrix4(axis.matrix);
   place.group.rotation.set(slope-Math.PI/2,Math.PI+(seat.yaw||0),0,'YXZ');
  }
  for(const mesh of instances){mesh.count=count;mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();}
 }
 function update(s){
  if(!s.art)return;
  for(const [id,place]of places){
   const w=s.art.works[id];if(!w||!place.group.visible)continue;
   const [serial,step]=w,subject=artSubject(s.seed,id,serial),q=step/48;
   if(place.subject!==subject){
    [place.sheet.material,place.wash.material]=print(subject);
    place.subject=subject;
   }
   if(place.amount===q)continue;
   const {wash}=place;place.amount=q;wash.visible=q>0;
   // Advance the colour pass like a brush, keeping the print aligned with the pencil lines.
   const {position,uv}=wash.geometry.attributes,columns=position.count/2;
   for(let i=0;i<columns;i++){
    const x=i/(columns-1),tip=.5+.28*Math.sin(q*12*Math.PI);
    const edge=q+Math.min(.03,q,1-q)*(.34*Math.sin(i*1.65)+.66*Math.exp(-80*(x-tip)**2));
    position.setY(i+columns,(.5-edge)*board.height);
    uv.setY(i+columns,1-edge);
   }
   position.needsUpdate=uv.needsUpdate=true;
  }
 }
 function target(id){return places.get(id)?.group;}
 function contact(s){
  if(!s.art?.active)return null;
  const t=s.art.progress,u=.5+.28*Math.sin(t*12*Math.PI),v=.5-t;
  return {x:(u-.5)*board.width,y:board.y+v*board.height*Math.sin(slope),z:-.78-board.z-v*board.height*Math.cos(slope)};
 }
 function dispose(){
  for(const m of instances)m.dispose();
  for(const g of geometry)g.dispose();
  for(const m of materials){m.map?.dispose();m.dispose();}
  root.removeFromParent();places.clear();
 }
 return{setSeats,update,target,contact,dispose};
}
