import * as T from './vendor/three.module.js';
import {mergeGeometries} from './vendor/addons/utils/BufferGeometryUtils.js';

// Computer-room gameplay: BV1zoWj6rEf9, 16:02–16:33. Black seat/back pads,
// an open gap beneath the back and a folding tubular frame. The seat contact
// height stays shared with the existing seated rig; this is a separate model.
export function createComputerChair(){
 const group=new T.Group();group.name='computer-folding-chair';
 const parts={pad:[],steel:[],rubber:[]};
 const materials={
  pad:new T.MeshStandardMaterial({color:'#292b27',roughness:.60}),
  steel:new T.MeshStandardMaterial({color:'#aeb7b2',metalness:.52,roughness:.34}),
  rubber:new T.MeshStandardMaterial({color:'#20231f',roughness:.88})
 };
 function panel(w,h,d,r){
  const shape=new T.Shape(),x=-w/2,y=-h/2;
  shape.moveTo(x+r,y);shape.lineTo(-x-r,y);shape.quadraticCurveTo(-x,y,-x,y+r);
  shape.lineTo(-x,-y-r);shape.quadraticCurveTo(-x,-y,-x-r,-y);
  shape.lineTo(x+r,-y);shape.quadraticCurveTo(x,-y,x,-y-r);
  shape.lineTo(x,y+r);shape.quadraticCurveTo(x,y,x+r,y);
  const g=new T.ExtrudeGeometry(shape,{depth:d-.008,bevelEnabled:true,bevelSize:.004,bevelThickness:.004,bevelSegments:2,curveSegments:5,steps:1});
  g.translate(0,0,-(d-.008)/2);return g;
 }
 const seat=panel(.476,.432,.033,.044);seat.rotateX(-Math.PI/2);seat.translate(0,.413,.006);parts.pad.push(seat);
 const back=panel(.451,.218,.035,.037);back.rotateX(.14);back.translate(0,.820,-.229);parts.pad.push(back);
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
  const x=side*.249;
  tube([[x,.021,-.303],[x,.398,.158],[x,.413,.190]],.011);
  tube([[x,.382,-.141],[x,.382,.177]],.009);
  for(const z of [-.303,.237])tube([[x,.003,z],[x,.033,z]],.0158,'rubber');
  const hinge=new T.CylinderGeometry(.019,.019,.014,12).toNonIndexed();hinge.rotateZ(Math.PI/2);hinge.translate(x,.393,.130);parts.steel.push(hinge);
 }
 tube([[-.249,.192,-.096],[.249,.192,-.096]],.0085);
 tube([[-.249,.400,-.150],[.249,.400,-.150]],.009);
 for(const [kind,list]of Object.entries(parts)){
  const geometry=mergeGeometries(list,false),mesh=new T.Mesh(geometry,materials[kind]);
  mesh.name='computer-chair-'+kind;mesh.castShadow=mesh.receiveShadow=true;group.add(mesh);
  for(const source of list)source.dispose();
 }
 let disposed=false;
 return {group,dispose(){if(disposed)return;disposed=true;group.traverse(o=>o.geometry?.dispose());Object.values(materials).forEach(m=>m.dispose());}};
}
