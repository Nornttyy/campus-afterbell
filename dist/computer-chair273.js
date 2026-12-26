import * as T from './vendor/three.module.js';
import {mergeGeometries} from './vendor/addons/utils/BufferGeometryUtils.js';
import {surfaceDetail} from './surface-detail330.js?v=campus-330&rev=330';

// Computer-room gameplay: BV1zoWj6rEf9, 16:02–16:33. Black seat/back pads,
// an open gap beneath the back and a folding tubular frame. The seat contact
// height stays shared with the existing seated rig; this is a separate model.
export function createComputerChair(){
 const group=new T.Group();group.name='computer-folding-chair';
 const parts={pad:[],steel:[],rubber:[]};
 const materials={
  pad:surfaceDetail(new T.MeshStandardMaterial({color:'#292827',roughness:.63}),'fabric',1.15),
  steel:surfaceDetail(new T.MeshStandardMaterial({color:'#c7c3b6',metalness:.45,roughness:.31}),'steel',.85),
  rubber:surfaceDetail(new T.MeshStandardMaterial({color:'#20231f',roughness:.88}),'rubber')
 };
 function panel(w,h,d,r){
  const shape=new T.Shape(),x=-w/2,y=-h/2;
  shape.moveTo(x+r,y);shape.lineTo(-x-r,y);shape.quadraticCurveTo(-x,y,-x,y+r);
  shape.lineTo(-x,-y-r);shape.quadraticCurveTo(-x,-y,-x-r,-y);
  shape.lineTo(x+r,-y);shape.quadraticCurveTo(x,-y,x,-y-r);
  shape.lineTo(x,y+r);shape.quadraticCurveTo(x,y,x+r,y);
  const bevel=.009;
  const g=new T.ExtrudeGeometry(shape,{depth:d-2*bevel,bevelEnabled:true,bevelSize:bevel,bevelThickness:bevel,bevelSegments:3,curveSegments:4,steps:1});
  g.translate(0,0,bevel-d/2);return g;
 }
 const seat=panel(.465,.422,.041,.044);seat.rotateX(-Math.PI/2);seat.translate(0,.409,.006);parts.pad.push(seat);
 // The visible top of the pad leans back with the steel hoop. The lower
 // edge sits forward, leaving the open space below the pad unobstructed.
 const back=panel(.454,.214,.042,.037);back.rotateX(-.14);back.translate(0,.820,-.210);parts.pad.push(back);
 function tube(points,r,kind='steel'){
  const path=new T.CurvePath(),v=points.map(p=>new T.Vector3(...p));let start=v[0];
  for(let i=1;i<v.length-1;i++){
   const corner=v[i],next=v[i+1],bend=Math.min(.036,start.distanceTo(corner)*.25,corner.distanceTo(next)*.25);
   const a=corner.clone().addScaledVector(start.clone().sub(corner).normalize(),bend);
   const b=corner.clone().addScaledVector(next.clone().sub(corner).normalize(),bend);
   path.add(new T.LineCurve3(start,a));path.add(new T.QuadraticBezierCurve3(a,corner,b));start=b;
  }
  path.add(new T.LineCurve3(start,v.at(-1)));
  const g=new T.TubeGeometry(path,Math.max(12,points.length*9),r,8,false).toNonIndexed();parts[kind].push(g);
 }
 tube([[-.251,.018,.237],[-.251,.414,-.090],[-.251,.941,-.247],[.251,.941,-.247],[.251,.414,-.090],[.251,.018,.237]],.012);
 for(const side of [-1,1]){
  const x=side*.227;
  tube([[x,.021,-.303],[x,.398,.158],[x,.413,.190]],.011);
  tube([[x,.382,-.141],[x,.382,.177]],.009);
  for(const [leg,z] of [[x,-.303],[side*.251,.237]])tube([[leg,.003,z],[leg,.033,z]],.0158,'rubber');
  // Offset the two folding members by one tube diameter. Their axle
  // belongs at the X crossing, below the seat, with a small cap outside.
  function fastener(radius,length,offset,y,z,material){
   const pin=new T.CylinderGeometry(radius,radius,length,12).toNonIndexed();
   pin.rotateZ(Math.PI/2);pin.translate(side*offset,y,z);parts[material].push(pin);
  }
  fastener(.016,.040,.242,.290,.026,'rubber');
  fastener(.010,.004,.263,.290,.026,'steel');
  fastener(.013,.041,.241,.82,-.211,'steel');
 }
 tube([[-.227,.192,-.094],[.227,.192,-.094]],.0085);
 tube([[-.251,.395,-.076],[.251,.395,-.076]],.009);
 for(const [kind,list]of Object.entries(parts)){
  const geometry=mergeGeometries(list,false),mesh=new T.Mesh(geometry,materials[kind]);
  mesh.name='computer-chair-'+kind;mesh.castShadow=mesh.receiveShadow=true;group.add(mesh);
  for(const source of list)source.dispose();
 }
 let disposed=false;
 return {group,dispose(){if(disposed)return;disposed=true;group.traverse(o=>o.geometry?.dispose());Object.values(materials).forEach(m=>m.dispose());}};
}
