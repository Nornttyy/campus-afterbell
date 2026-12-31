import * as T from './vendor/three.module.js';
import {ENERGY_ITEMS} from './workshop-items309.js?v=campus-309&rev=309';

// One shared mesh/material set per tier. A bright centre and two offset
// filaments keep the silhouette readable on both white desks and dark floors.
const templates=new Map();
function orbTemplate(kind){
 const tier=ENERGY_ITEMS.indexOf(kind),color=[0x3acdfd,0x285aff,0x9a43fb][tier];
 const group=new T.Group();group.name='workshop-'+kind;
 const basic=(color,alpha=1)=>new T.MeshBasicMaterial({color,transparent:alpha<1,opacity:alpha,depthWrite:alpha===1,toneMapped:false});
 const core=new T.SphereGeometry(.037,20,14);
 const colors=[],v=new T.Vector3(),edge=new T.Color(color),light=new T.Color(0xedffff);
 for(let i=0;i<core.attributes.position.count;i++){
  const n=v.fromBufferAttribute(core.attributes.normal,i);
  const gleam=Math.max(0,n.y*.72-n.x*.5+n.z*.46);
  colors.push(...edge.clone().multiplyScalar(.47+.53*(n.y+1)/2).lerp(light,.8*gleam**4).toArray());
 }
 core.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 group.add(new T.Mesh(core,new T.MeshBasicMaterial({vertexColors:true,toneMapped:false})));
 const halo=new T.Mesh(new T.SphereGeometry(.044,20,14),basic(color,.21));group.add(halo);
 const ringGeometry=new T.TorusGeometry(.049,.0018,5,32);
 const rim=basic(0xe4fbff,.94);
 for(let i=0;i<=tier;i++){
  const band=new T.Mesh(ringGeometry,rim);band.rotation.set(.6+i*.75,.5-i,.48+i*.6);group.add(band);
 }
 const sparks=new T.OctahedronGeometry(.004);
 for(let j=0;j<6;j++){
  const star=new T.Mesh(sparks,rim),a=j*2.4;
  star.position.set(Math.cos(a)*.049,(j-2.5)*.014,Math.sin(a)*.049);star.scale.y=1.6;group.add(star);
 }
 return group;
}
export function createEnergyOrb(kind){
 if(!templates.has(kind))templates.set(kind,orbTemplate(kind));
 return templates.get(kind).clone(true);
}
export function presentEnergyOrb(orb,source,time,progress,hand){
 const p=T.MathUtils.clamp(progress||0,0,1);
 orb.visible=source.visible;source.visible=false;
 orb.position.copy(source.position);orb.quaternion.copy(source.quaternion);
 if(hand?.userData.viewHand===317){
  // Keep the whole rotating orbit (including the sparks) clear of the
  // fingertips. It approaches the palm as it shrinks during absorption.
  hand.updateMatrix();
  orb.position.set(.006,.155+.005*Math.sin(time*3)-p*.012,-.161+p*.090).applyMatrix4(hand.matrix);
  orb.scale.setScalar(1.235*(1-.94*p));
 }else{
  orb.translateY(.058+.005*Math.sin(time*3)-p*.053);
  orb.scale.copy(source.scale).multiplyScalar(1-.94*p);
 }
 orb.rotateY(time*1.5+p*7);
}
