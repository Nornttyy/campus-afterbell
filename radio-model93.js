import * as T from './vendor/three.module.js';
import {radioAnchor,broadcastBeat,broadcastScale} from './campus-radio93.js?v=campus-117&rev=187';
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
 let oldMap,oldCorner;
 return {target:root,update(state,map){
   root.visible=Boolean(state);
   if(!root.visible)return;
   if(oldMap!==map||oldCorner!==state.radioCorner){
    const a=radioAnchor(map,state.radioCorner);root.position.set(a.x,a.y,a.z);root.rotation.y=a.yaw;oldMap=map;oldCorner=state.radioCorner;
   }
   speaker.scale.setScalar(broadcastScale(broadcastBeat(state)).height);
  },dispose(){root.removeFromParent();cone.geometry.dispose();dust.geometry.dispose();}};
}
