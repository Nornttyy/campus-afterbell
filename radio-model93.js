import * as T from './vendor/three.module.js';
import {radioAnchor,broadcastBeat,broadcastScale} from './campus-radio93.js?v=campus-337&rev=461';
export function mountSchoolRadio(parent,{rounded,mat}){
 const root=new T.Group(),speaker=new T.Group();
 // Keep the bracket flush with the wall. The housing scales about its
 // back face, independently of the beat and of the fixed interaction point.
 const cabinet=new T.Group();
 cabinet.scale.setScalar(1.30);
 root.name='wall-radio-mount';speaker.name='wall-radio';root.add(cabinet);cabinet.add(speaker);parent.add(root);root.visible=false;
 const black=mat('#19181b',{roughness:.72}),rim=mat('#423833',{roughness:.65}),orange=mat('#e99123',{roughness:.62});
 rounded(black,[0,-.10,-.045],[.208,.59,.10],.014,null,root);
 rounded(black,[0,0,.083],[.36,.54,.18],.019,null,speaker);
 const cone=new T.Mesh(new T.LatheGeometry([[.147,.017],[.133,.029],[.124,.025],[.065,0],[.049,.011],[0,.013]].map(([r,h])=>new T.Vector2(r,h)),30),orange);
 cone.rotation.x=Math.PI/2;cone.position.set(0,.014,.187);speaker.add(cone);
 const dust=new T.Mesh(new T.SphereGeometry(.05,16,10),black);dust.scale.z=.34;dust.position.set(0,.014,.216);speaker.add(dust);
 rounded(rim,[0,-.195,.179],[.155,.015,.009],.003,null,speaker);
 let oldMap,oldCorner;
 return {get target(){return root;},update(state,map){
   root.visible=Boolean(state&&map!=='playground');
   if(!root.visible)return;
   if(oldMap!==map||oldCorner!==state.radioCorner){
    const a=radioAnchor(map,state.radioCorner);
    // At maximum excursion the coach header sits just above the cabinet.
    cabinet.position.y=map==='bus'?-.108:0;
    root.position.set(a.x,a.y,a.z);root.rotation.y=a.yaw;oldMap=map;oldCorner=state.radioCorner;
   }
   speaker.scale.setScalar(broadcastScale(broadcastBeat(state)).height);
  },dispose(){root.removeFromParent();cone.geometry.dispose();dust.geometry.dispose();}};
}

// The field PA stands in the turf. Keep the game's original anchor at
// switch height, with the mast centred on its existing footprint.
export function mountFieldRadio(parent,{rounded,mat,bakeStatic}){
 const a=radioAnchor('playground'),root=new T.Group();
 root.name='pa-playground';root.position.set(a.x,a.y,a.z);root.rotation.y=a.yaw;parent.add(root);
 const fixed=new T.Group();fixed.name='pa-horn-and-stand';
 const axisZ=-.105,head=a.poleHeight-.06,band=head-1.10;
 const paint=mat('#ffffff',{vertexColors:true,roughness:.68,metalness:.075});
 const steel=mat('#ffffff',{vertexColors:true,roughness:.53,metalness:.26});
 const charcoal=mat('#4a453b',{roughness:.71});
 const signal=mat('#bd0710',{vertexColors:true,roughness:.68,metalness:.38});
 // Local height, radius and finish at each ring. The bell returns along
 // its inside wall, from the rolled rim all the way down into the throat.
 function turned(group,name,material,rings,segments=20){
  const geo=new T.LatheGeometry(rings.map(([y,r])=>new T.Vector2(r,y)),segments);
  const colours=new T.BufferAttribute(new Float32Array(geo.attributes.position.count*3),3);
  const shade=new T.Color();
  for(let i=0;i<rings.length;i++){
   shade.set(rings[i][2]);
   for(let j=i;j<colours.count;j+=rings.length)colours.setXYZ(j,shade.r,shade.g,shade.b);
  }
  geo.setAttribute('color',colours);
  const mesh=new T.Mesh(geo,material);
  mesh.name=name;mesh.castShadow=mesh.receiveShadow=true;group.add(mesh);
  return mesh;
 }
 function mast(group,name,rings,material=steel){
  const mesh=turned(group,name,material,rings);
  mesh.position.set(0,-a.y,axisZ);
 }
 // Same diameter above and below the box. The section behind the switch
 // is also selectable, so the old centre aim still works.
 const tube='#998c79',shadow='#8b7c6a',low=a.y-.197,high=a.y+.197;
 mast(fixed,'pa-foot',[
  [0,.137,'#751015'],[.012,.141,'#ad1017'],[.030,.14,'#cd111a'],
  [.310,.081,'#e21b22'],[.325,.076,'#df171e'],[.325,.069,'#98101a']
 ],paint);
 mast(fixed,'pa-lower',[[.316,.072,shadow],[.39,.072,tube],[low-.065,.072,tube],[low,.072,shadow]]);
 mast(fixed,'pa-upper',[[high,.072,shadow],[high+.067,.072,tube],[band-.07,.072,tube],
  [band,.072,shadow],[band+.07,.072,tube],[head-.39,.072,tube],[head-.17,.072,'#574739']]);
 mast(fixed,'pa-collar',[[band-.046,.070,'#841015'],[band-.042,.086,'#b60713'],
  [band-.033,.09,'#cf0e18'],[band+.033,.09,'#df111e'],[band+.042,.082,'#ed443b'],[band+.043,.070,'#9c0810']],paint);
 function horn(name,rings){
  const part=turned(fixed,name,paint,rings,32);
  part.position.set(0,head-a.y,axisZ);
  part.rotation.x=Math.PI/2;
 }
 horn('pa-rear',[
  [-.356,0,'#b71019'],[-.356,.214,'#b71019'],[-.345,.243,'#d5181d'],
  [-.328,.252,'#e1111c'],[-.222,.252,'#cd0e17'],[-.211,.241,'#ab0e13'],[-.206,.212,'#811015']
 ]);
 horn('pa-bell',[
  [-.22,.231,'#c0a58d'],[-.185,.235,'#ebdaca'],[-.04,.235,'#f4e9d8'],
  [.09,.24,'#f5eada'],[.22,.259,'#f5eada'],[.35,.302,'#f4e8d6'],
  [.48,.377,'#f0e2d4'],[.6,.477,'#efdfcc'],[.69,.582,'#ebdac7'],
  [.716,.606,'#deccb8'],[.723,.614,'#b3a58f'],[.732,.621,'#8a7a67'],
  [.839,.621,'#8d826f'],[.856,.613,'#deceb3'],[.86,.585,'#d5c4aa'],
  [.846,.566,'#8e7e69'],[.768,.54,'#665745'],[.653,.427,'#4f4233'],
  [.543,.333,'#352d22'],[.44,.262,'#201913'],[.33,.21,'#130f0d'],[.325,0,'#130f0d']
 ]);
 // Short, dark centre piece visible against the flared interior.
 horn('pa-throat',[[.31,.115,'#110f0d'],[.72,.082,'#29231c'],[.87,.073,'#42382c'],
  [.882,.068,'#5e5245'],[.89,.047,'#302b24'],[.895,0,'#191818']]);
 bakeStatic(fixed);
 // Highlight the continuous silhouette, but never let aiming at the far
 // end of the mast or the horn itself activate the switch.
 fixed.raycast=()=>false;

 // The switch hangs off the right of the mast as seen from the pitch.
 // Its back is solid and flat. Only the red plunger travels.
 const panel=new T.Group();panel.name='pa-button';root.add(panel);
 mast(panel,'pa-switch-mount',[[low,.072,shadow],[a.y,.072,'#90806d'],[high,.072,shadow]]);
 const {x,z,width,height,depth}=a.panel;
 rounded(charcoal,[x,0,z],[width,height,depth],.017,null,panel).name='pa-case';
 bakeStatic(panel);panel.add(fixed);
 const plunger=new T.Group();plunger.name='pa-plunger';panel.add(plunger);
 const rest=z+a.panel.travelEnd-.056;
 plunger.position.set(x,0,rest);
 const cap=turned(plunger,'pa-cap',signal,[[-.002,.136,'#631a19'],[.012,.15,'#901f1e'],
  [.033,.15,'#cf8880'],[.047,.143,'#ffeaea'],[.054,.125,'#ffffff'],[.056,0,'#ffffff']],28);
 cap.rotation.x=Math.PI/2;
 bakeStatic(plunger);
 // Hold the hit surface at full travel. From the side a stationary ray
 // otherwise loses the button as soon as it retracts and cancels the hold.
 const hitCap=plunger.children[0].clone(false);
 hitCap.position.add(plunger.position);
 hitCap.updateMatrix();
 plunger.raycast=(ray,hits)=>{
  hitCap.matrixWorld.multiplyMatrices(panel.matrixWorld,hitCap.matrix);
  const first=hits.length;
  hitCap.raycast(ray,hits);
  for(let i=first;i<hits.length;i++)hits[i].object=plunger;
  return false;
 };
 let playing=false;
 panel.userData.update=(state,dt)=>{
  const pressed=state?.fixtureUse?.id==='radio';
  plunger.position.z=T.MathUtils.damp(plunger.position.z,pressed?rest-.034:rest,24,dt);
  if(playing!==Boolean(state?.radio)){
   playing=Boolean(state?.radio);signal.color.set(playing?'#e61917':'#bd0710');
  }
 };
 return panel;
}
