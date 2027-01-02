import * as T from './vendor/three.module.js';
import {BELL_FACE} from './start-bell431.js?v=campus-431&rev=465';
import {surfaceDetail} from './surface-detail330.js?v=campus-330&rev=330';

// One school push button. Both the corridor fixture and the pocket copy
// use this geometry and the same finishes. The wall sign is a separate prop.
// Mesh transforms (particularly button travel) must never be shared.
let template;
function hardware(){
  if(template)return template;
  const shape=new T.Shape(),r=.012,w=.05-2*r,h=.64-2*r;
  const x=-w/2,y=-h/2;
  shape.moveTo(x+r,y);shape.lineTo(x+w-r,y);shape.quadraticCurveTo(x+w,y,x+w,y+r);
  shape.lineTo(x+w,y+h-r);shape.quadraticCurveTo(x+w,y+h,x+w-r,y+h);
  shape.lineTo(x+r,y+h);shape.quadraticCurveTo(x,y+h,x,y+h-r);
  shape.lineTo(x,y+r);shape.quadraticCurveTo(x,y,x+r,y);
  const depth=BELL_FACE.plateWidth-2*r;
  const plate=new T.ExtrudeGeometry(shape,{depth,bevelEnabled:true,bevelSize:r,bevelThickness:r,
    bevelSegments:1,steps:1,curveSegments:2}).translate(0,0,-depth/2);
  const round=new T.CylinderGeometry(1,1,1,12);
  const part=(name,g,color,at,radius,length)=>{
    const m=new T.Mesh(g,new T.MeshStandardMaterial({color,roughness:.82}));
    m.name=name;m.position.x=at;m.castShadow=m.receiveShadow=true;
    if(radius){m.rotation.z=Math.PI/2;m.scale.set(radius,length,radius);}
    return m;
  };
  const cap=part('school-start-button',round,0xef5d4d,BELL_FACE.capX,.212,.045);
  cap.material.roughness=.38;
  surfaceDetail(cap.material,'polymer');
  template=[part('school-bell-plate',plate,0x898989,0),
    part('school-bell-bezel',round,0x444f54,.035,.245,.065),cap];
  return template;
}
export function mountBell(parent,y=0,assets,materials){
  let cap;
  for(const part of hardware()){
    cap=part.clone();
    cap.position.y=y;
    assets?.add(cap.geometry);materials?.add(cap.material);
    parent.add(cap);
  }
  return cap;
}
export function pocketBell(){
  const body=new T.Group();
  body.name='pocket-bell-face';
  mountBell(body);
  body.scale.setScalar(.255);
  body.rotation.y=-Math.PI/2;
  body.position.z=-.0099;
  return body;
}
export function pressBell(body,progress){
  const cap=body.getObjectByName('school-start-button');
  const t=T.MathUtils.smoothstep(progress,.06,.24);
  cap.position.x=BELL_FACE.capX+(BELL_FACE.pressedX-BELL_FACE.capX)*t;
  return cap;
}
