import {BUS} from './bus-layout86.js?v=campus-94&rev=206';
import * as T from './vendor/three.module.js';
import {radioAnchor,broadcastBeat,broadcastScale} from './campus-radio93.js?v=campus-117&rev=207';
export function mountSchoolRadio(parent,{rounded,mat}){
 const root=new T.Group(),speaker=new T.Group();
 root.name='wall-radio-mount';speaker.name='wall-radio';root.add(speaker);parent.add(root);root.visible=false;
 const black=mat('#19181b',{roughness:.72}),rim=mat('#423833',{roughness:.65}),orange=mat('#e99123',{roughness:.62});
 rounded(black,[0,-.08,-.045],[.16,.47,.10],.014,null,root);
 rounded(black,[0,0,.083],[.36,.54,.18],.019,null,speaker);
 const cone=new T.Mesh(new T.LatheGeometry([[.147,.017],[.133,.029],[.124,.025],[.065,0],[.049,.011],[0,.013]].map(([r,h])=>new T.Vector2(r,h)),30),orange);
 cone.rotation.x=Math.PI/2;cone.position.set(0,.014,.187);speaker.add(cone);
 const dust=new T.Mesh(new T.SphereGeometry(.05,16,10),black);dust.scale.z=.34;dust.position.set(0,.014,.216);speaker.add(dust);
 rounded(rim,[0,-.195,.179],[.155,.015,.009],.003,null,speaker);
 const television=new T.Group();television.name='coach-television';parent.add(television);television.visible=false;
 rounded(black,[0,0,0],[.88,.56,.08],.025,null,television);
 rounded(mat('#344554',{roughness:.27}),[0,0,.047],[.81,.47,.016],.01,null,television);
 let oldMap,oldCorner;
 return {get target(){return oldMap==='bus'?television:root;},update(state,map){
   television.visible=Boolean(state&&map==='bus');
   root.visible=Boolean(state&&map!=='playground');
   if(!root.visible)return;
   if(oldMap!==map||oldCorner!==state.radioCorner){
    const a=map==='bus'?BUS.speaker:radioAnchor(map,state.radioCorner);
    if(map==='bus'){const tv=BUS.tv;television.position.set(tv.x,tv.y,tv.z);television.rotation.y=tv.yaw;}root.position.set(a.x,a.y,a.z);root.rotation.y=a.yaw;oldMap=map;oldCorner=state.radioCorner;
   }
   speaker.scale.setScalar(broadcastScale(broadcastBeat(state)).height);
  },dispose(){television.removeFromParent();root.removeFromParent();cone.geometry.dispose();dust.geometry.dispose();}};
}

export function mountFieldRadio(parent,{box,rounded,mat,bakeStatic}){
 const a=radioAnchor('playground'),root=new T.Group();root.name='pa-playground';root.position.set(a.x,a.y,a.z);root.rotation.y=a.yaw;parent.add(root);
 const enamel=mat('#bfc9bd'),metal=mat('#72847e',{metalness:.28,roughness:.64}),grille=mat('#354342');
  const pole=new T.Mesh(new T.CylinderGeometry(.054,.079,a.poleHeight,12),metal);pole.position.set(0,a.poleHeight/2-a.y,-.105);root.add(pole);
  box(metal,[0,.15-a.y,-.105],[.28,.29,.29],null,root);
  for(const x of [-.096,.096])for(const z of [-.096,.096]){
   const bolt=new T.Mesh(new T.CylinderGeometry(.018,.021,.019,6),grille);bolt.position.set(x,.302-a.y,z-.105);root.add(bolt);
  }
  for(const y of [.74,a.poleHeight-.60]){const clamp=new T.Mesh(new T.CylinderGeometry(.083,.083,.045,12),enamel);clamp.position.set(0,y-a.y,-.105);root.add(clamp);}
  const horn=new T.Group();horn.position.set(0,a.poleHeight-.24-a.y,-.11);horn.rotation.x=Math.PI*.55;root.add(horn);
  const profile=[[.049,0],[.07,.12],[.11,.24],[.19,.36],[.29,.45],[.30,.48],[.284,.48],[.174,.36],[.096,.24],[.058,.12],[.04,.07]].map(([r,y])=>new T.Vector2(r,y));
  horn.add(new T.Mesh(new T.LatheGeometry(profile,24),enamel));
  const driver=new T.Mesh(new T.CylinderGeometry(.058,.046,.07,12),grille);driver.position.y=.13;horn.add(driver);
 const panel=new T.Group();panel.name='pa-button';panel.position.z=.026;root.add(panel);
 rounded(metal,[0,0,0],[.24,.32,.13],.019,null,panel);
 const button=new T.Mesh(new T.CylinderGeometry(.061,.067,.042,16),mat('#c34c32'));button.rotation.x=Math.PI/2;button.position.z=.081;panel.add(button);
 // Bake the surrounding housing separately so only the switch receives input.
 root.remove(panel);bakeStatic(root);root.add(panel);return panel;
}
