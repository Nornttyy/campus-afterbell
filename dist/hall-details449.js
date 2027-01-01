import {EXAM_NOTICE,EXAM_PORTALS} from './exam-hall449.js?v=campus-449&rev=449';
import * as T from './vendor/three.module.js';
import {HALL,HALL_DOORS} from './campus-ends.js?v=campus-101&rev=449';
import {cautionSigns} from './cleanup215.js?v=campus-337&rev=452';
import {hallPrintUV} from './hall-signs448.js?v=campus-448&rev=450';

// These signs are architecture, not pickups. Mount on first visit and keep
// only the active floor visible. Shared print sheets belong to the session.
export function createHallSigns({scene,box,mat,rounded,bakeStatic,hallPrints}){
 const groups=new Map(),owned=new Set();
 const own=o=>(owned.add(o),o);
 const plateFloors=new Set(['classroom','night','tiered','computer','toilet','cleanup']);
 let vinyl,paper,blue,names;
 function face(parent,name,m,key,width,height,pos,yaw=0){
  const plane=own(hallPrintUV(new T.PlaneGeometry(width,height),key));
  const o=new T.Mesh(plane,m);o.name=name;o.position.set(...pos);o.rotation.y=yaw;
  o.castShadow=false;o.receiveShadow=true;parent.add(o);
 }
 function wall(root,key,w,h,y,z,offset=.014){
  face(root,'hall-ink-'+key,vinyl,key,w,h,[HALL.maxX-offset,y,z],-Math.PI/2);
 }
 function lab(root){
  const rail=own(mat('#f2f4ef',{roughness:.87}));
  box(rail,[HALL.maxX-.05,1.156,(HALL.minZ+HALL.maxZ)/2],[.014,.04,HALL.maxZ-HALL.minZ],null,root).castShadow=false;
  wall(root,'technology',4.26,1.96,2.48,-5.31);
  // Tower and USB cable are separate decals. White ink spans the blue
  // dado only, including the middle run immediately under the long window.
  for(const z of [-6.18,.1,7.54]){
   wall(root,'tower',1.51,.908,.64,z,.032);
   wall(root,'usb',.57,.845,.64,z+2.35,.032);
  }
 }
 function brackets(root,kind){
  blue??=own(mat('#107fb3',{roughness:.58}));
  names??=own(mat('#fff',{map:hallPrints.plates,roughness:.78}));
  for(const d of HALL_DOORS){
   const z=d.center<0?d.maxZ+.095:d.minZ-.095;
   const x=HALL.minX+.41,y=3.29;
   box(blue,[HALL.minX+.043,y,z],[.085,.41,.072],null,root);
   box(blue,[x,y,z],[.68,.373,.044],null,root);
   for(const side of [-1,1]){
    face(root,kind+'-room-plate',names,kind,.654,.347,[x,y,z+side*.023],side<0?Math.PI:0);
   }
  }
 }
 function cleanup(root){
  wall(root,'cleaning',4.08,2.19,2.20,-5.22);
  const yellow=own(mat('#ffb61c',{roughness:.56}));
  const joint=own(mat('#c2740d',{roughness:.66}));
  for(const {id,x,z,yaw,height,width,depth} of cautionSigns){
   // One folded panel faces each end of the corridor. The grip and the
   // opening between the feet are cut through, including the back face.
   const group=new T.Group();root.add(group);group.name='caution-'+id;
   group.position.set(x,0,z);group.rotation.y=yaw;
   const rise=height-.031,reach=depth/2-.013,tilt=Math.atan2(reach,rise);
   const len=Math.hypot(rise,reach),w=width/2-.005,t=w-.056;
   const outline=new T.Shape();
   outline.moveTo(-t,0);outline.lineTo(t,0);
   outline.lineTo(w,-len);outline.lineTo(w-.069,-len);
   outline.lineTo(w-.075,-len+.105);outline.lineTo(-w+.075,-len+.105);
   outline.lineTo(-w+.069,-len);outline.lineTo(-w,-len);outline.closePath();
   const grip=new T.Path();
   grip.moveTo(-.10,-.116);grip.lineTo(.10,-.116);
   grip.absarc(.10,-.083,.033,-Math.PI/2,Math.PI/2,false);
   grip.lineTo(-.10,-.05);grip.absarc(-.10,-.083,.033,Math.PI/2,Math.PI*1.5,false);
   grip.closePath();outline.holes.push(grip);
   const frame=own(new T.ExtrudeGeometry(outline,{depth:.019,steps:1,curveSegments:5,
    bevelSegments:1,bevelSize:.004,bevelThickness:.004}));
   frame.translate(0,0,-.0095);
   const hinge=new T.Mesh(own(new T.CylinderGeometry(.031,.031,t*2+.02,12)),joint);
   hinge.position.y=rise;hinge.rotation.z=Math.PI/2;hinge.castShadow=hinge.receiveShadow=true;
   group.add(hinge);
   for(const side of [-1,1]){
    const board=new T.Mesh(frame,yellow);
    board.name='caution-leaf';board.castShadow=board.receiveShadow=true;
    board.position.y=rise;board.rotation.y=side<0?Math.PI:0;board.rotateX(-tilt);group.add(board);
    face(board,'wet-floor-print',vinyl,'wet',.386,.53,[0,-.445,.022]);
   }
  }
 }
 function exam(root){
  const shell=own(mat('#eeeae2',{roughness:.56}));
  const trim=own(mat('#8c928e',{roughness:.54,metalness:.13}));
  const graphite=own(mat('#3c3938',{roughness:.78}));
  const glass=own(mat('#1e191d',{roughness:.27}));
  const red=own(mat('#fe2230',{emissive:'#e40008',emissiveIntensity:.6}));
  const part=(m,p,s,r=.014,g=root)=>rounded?rounded(m,p,s,r,null,g):box(m,p,s,null,g);
  for(const {id,left,right,z,bottom,top,depth,shoe} of EXAM_PORTALS){
   const x=(left+right)/2,w=right-left-.18;
   const g=new T.Group();g.name='exam-entry-'+id;root.add(g);
   for(const cx of [left,right]){
    part(graphite,[cx,.058,z],[shoe,.116,depth+.16],.021,g);
    part(trim,[cx,.131,z],[.21,.074,depth+.042],.008,g);
    part(shell,[cx,(top+.15)/2,z],[.19,top-.15,depth],.018,g);
    part(graphite,[cx,top-.024,z],[.194,.056,depth+.014],.007,g);
   }
   part(shell,[x,(bottom+top)/2,z],[w,top-bottom,depth-.036],.025,g);
   for(const side of [-1,1]){
    const front=z+side*(depth/2-.018);
    part(graphite,[x,3.031,front],[.616,.295,.043],.012,g);
    part(glass,[x,3.031,front+side*.023],[.564,.247,.014],.005,g);
    part(red,[x,3.031,front+side*.032],[.532,.039,.008],.002,g);
    part(red,[x,2.805,front],[.16,.026,.018],.004,g);
   }
  }
  // The sign covers the fixed light above the door, not the moving leaves.
  face(root,'exam-over-door',paper,'banner',4.96,.652,[(HALL.minX+HALL.maxX)/2,3.434,HALL.minZ+.062]);
  const {x,z,width:w,height:h,y}=EXAM_NOTICE;
  const frame=new T.Group();frame.position.set(x,0,z);frame.rotation.y=-Math.PI/2;
  frame.name='exam-hall-board';root.add(frame);
  box(trim,[0,y,0],[w,h,.084],null,frame);
  face(frame,'exam-notice',paper,'exam',w-.094,h-.094,[0,y,.044]);
  part(trim,[0,y-h/2-.01,.056],[w-.15,.044,.16],.006,frame);
  box(graphite,[-.97,y-h/2+.035,.088],[.177,.045,.066],null,frame);
  box(trim,[0,.365,0],[w+.05,.05,.036],null,frame);
  const wheel=own(new T.CylinderGeometry(.052,.052,.037,10));
  for(const side of [-1,1]){
   const u=side*(w/2+.036);
   part(trim,[u,(y+.228)/2,0],[.057,y+.02,.067],.008,frame);
   part(trim,[u,.13,0],[.078,.06,.676],.01,frame);
   part(graphite,[u,y,0],[.084,.105,.107],.013,frame);
   for(const e of [-1,1]){
    const o=new T.Mesh(wheel,graphite);o.position.set(u,.052,e*.269);
    o.rotation.z=Math.PI/2;frame.add(o);
   }
  }
 }
 function build(kind){
  const group=new T.Group();group.name=kind+'-hall-signs';
  if(plateFloors.has(kind))brackets(group,kind);
  if(kind==='exam'||kind==='computer'||kind==='cleanup'){
   paper??=own(mat('#fff',{map:hallPrints.school,roughness:.9}));
  }
  if(kind==='exam')exam(group);
  if(kind==='computer'||kind==='cleanup'){
   vinyl??=own(mat('#fff',{map:hallPrints.decals,roughness:.93,alphaTest:.35}));
   const labFloor=kind==='computer';
   face(group,'office-side-'+kind,paper,labFloor?'rules':'duty',.91,1.25,[HALL.minX+.62,2.20,HALL.minZ+.025]);
   if(labFloor)lab(group);else cleanup(group);
  }
  // The box geometry is shared by the renderer, unlike the merged meshes.
  const originals=new Set();group.traverse(o=>{if(o.geometry)originals.add(o.geometry);});
  bakeStatic?.(group);
  group.traverse(o=>{if(o.geometry&&!originals.has(o.geometry))own(o.geometry);});
  groups.set(kind,group);scene.add(group);
 }
 return{
  show(kind){
   if((plateFloors.has(kind)||kind==='exam')&&!groups.has(kind))build(kind);
   for(const [name,group] of groups)group.visible=name===kind;
  },
  dispose(){
   for(const group of groups.values())group.removeFromParent();
   for(const resource of owned)resource.dispose();
   owned.clear();groups.clear();
  }
 };
}
