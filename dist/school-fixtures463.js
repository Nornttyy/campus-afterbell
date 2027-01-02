import * as T from './vendor/three.module.js';

// The stepped room has a shallow plaster projection at the centre of the
// partition. Both wall controls and the fixed arm use its finished face.
export const LECTURE_PIER_DEPTH=.070;

// Cross section in the local XY plane, relative to the centre of a tube.
// Keep a hollow underside and a folded return, including on low quality.
export function pressedReflector(length,assets){
 const profile=new T.Shape();
 profile.moveTo(-.083,.075);
 for(const [x,y] of [[.083,.075],[.124,.032],[.124,.002],[.115,.002],
  [.115,.025],[.080,.050],[-.080,.050],[-.115,.025],[-.115,.002],
  [-.124,.002],[-.124,.032]])profile.lineTo(x,y);
 profile.closePath();
 const g=new T.ExtrudeGeometry(profile,{depth:length,bevelEnabled:false});
 g.translate(0,0,-length/2);assets.add(g);return g;
}

// The ceiling, hangers and light housings are batched separately. Changing
// floors stretches just the two suspension rods, never the sockets or tubes.
export function classroomFittings({campus,mat,mesh,box,rounded,cylinder,assets}){
 const lampMat=mat('#fffdf2',{emissive:'#fff9e8',emissiveIntensity:.85});
 const canopy=mat('#436c58',{metalness:.19,roughness:.54});
 const enamel=mat('#83958c',{metalness:.18,roughness:.55});
 const liner=mat('#d6d9d2',{metalness:.12,roughness:.46});
 const dark=mat('#697572',{roughness:.76}),vent=mat('#bdc1ba',{roughness:.68});
 const reflector=pressedReflector(1.616,assets);
 const tubeBank=new T.Group(),hangers=new T.Group();
 tubeBank.name='classroom-tube-bank';hangers.name='classroom-suspension';
 const socketY=4.48,rodLength=socketY-(campus.classroomLamps[0].y+.093);
 hangers.position.y=socketY;
 for(const {x,y,z,halfLength} of campus.classroomLamps){
  const fitting=new T.Group();fitting.name='longitudinal-fluorescent';
  fitting.position.set(x,y,z);tubeBank.add(fitting);
  rounded(canopy,[x,socketY+.015,z],[.114,.030,1.44],.009,null,campus.ceilingRig);
  mesh(reflector,enamel,[0,0,0],[1,1,1],null,fitting).name='lamp-folded-housing';
  box(enamel,[0,.084,0],[.116,.018,1.46],null,fitting);
  box(liner,[0,.048,0],[.159,.004,1.616],null,fitting);
  for(const side of [-1,1]){
   cylinder(dark,[x,-rodLength/2,z+side*.63],[.009,rodLength,.009],null,hangers);
   box(enamel,[0,.038,side*.816],[.248,.078,.016],null,fitting);
   const xTube=side*.053;
   cylinder(lampMat,[xTube,0,0],[.017,halfLength*2,.017],[Math.PI/2,0,0],fitting).name='classroom-tube';
   for(const end of [-1,1]){
    box(liner,[xTube,.013,end*(halfLength+.018)],[.049,.066,.036],null,fitting).name='lamp-socket';
   }
  }
 }
 // The vent and its dark opening sit below the plaster, with each grille
 // strip starting exactly at the backing. No hidden second ceiling.
 for(const z of [-4.15,2.02])for(const x of [-1.45,1.45]){
  const cassette=new T.Group();cassette.name='recessed-ceiling-cassette';
  cassette.position.set(x,4.51,z);campus.ceilingRig.add(cassette);
  rounded(liner,[0,-.021,0],[1.11,.042,1.11],.016,null,cassette);
  box(dark,[0,-.0475,0],[.94,.011,.94],null,cassette);
  for(const side of [-1,1]){
   box(liner,[side*.427,-.065,0],[.052,.024,.906],null,cassette);
   box(liner,[0,-.065,side*.427],[.802,.024,.052],null,cassette);
  }
  box(vent,[0,-.060,0],[.655,.014,.655],null,cassette);
  for(let i=0;i<12;i++)box(liner,[0,-.0735,(i-5.5)*.051],[.64,.013,.024],null,cassette);
 }
 return {lampMat,tubeBank,hangers,rodLength};
}
