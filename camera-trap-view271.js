import {LECTURE_PIER_DEPTH} from './school-fixtures463.js?v=campus-463&rev=463';
import {CAMERA_ARM} from './bus-layout86.js?v=campus-299&rev=464';
import * as T from './vendor/three.module.js';
import {GLTFLoader} from './vendor/addons/loaders/GLTFLoader.js';
import {cameraOptics,mountFloor,restAngles,surveillanceMounts} from './surveillance54.js?v=campus-334&rev=465';
import {projectileVolumes} from './smoke-physics.js?v=campus-334&rev=465';
import {createCameraBeamPass} from './camera-light-volume272.js?v=campus-334&rev=465';

export function createCameraFixtures(scene,layout){
 const root=new T.Group(),beams=createCameraBeamPass();root.name='classroom-surveillance';scene.add(root);
 const cube=new T.BoxGeometry(),plate=new T.MeshStandardMaterial({color:0x647074,roughness:.64});
 const face=new T.MeshStandardMaterial({color:0x253038,roughness:.55}),ready=new T.MeshBasicMaterial({color:0x99ce86}),off=new T.MeshBasicMaterial({color:0x514a4a}),red=new T.MeshBasicMaterial({color:0xff241c});
 let map=null,records=[],source,request,disposed=false,retryAt=0;
 function box(parent,mat,x,y,z,w,h,d){
  const mesh=new T.Mesh(cube,mat);mesh.scale.set(w,h,d);mesh.position.set(x,y,z);parent.add(mesh);return mesh;
 }
 function fit(record){
  const bracket=source.getObjectByName('CameraBracket').clone(),head=source.getObjectByName('CameraHead').clone();
  record.bracket.add(bracket);record.head.add(head);
 }
 function freeSource(group){
  const resources=new Set();group.traverse(o=>{if(!o.isMesh)return;resources.add(o.geometry);for(const m of [].concat(o.material)){resources.add(m);for(const v of Object.values(m))if(v?.isTexture)resources.add(v);}});
  for(const resource of resources)resource.dispose();
 }
 function load(){
  if(source||request||disposed||typeof window==='undefined'||performance.now()<retryAt)return;
  request=new GLTFLoader().loadAsync(new URL('./assets/models/surveillance-camera271.glb',import.meta.url).href).then(({scene:model})=>{
   if(disposed){freeSource(model);return;}
   model.traverse(part=>{if(part.isMesh){part.castShadow=true;part.receiveShadow=true;}});
   source=model;for(const record of records)fit(record);
  }).catch(()=>{retryAt=performance.now()+5000;}).finally(()=>{request=null;});
 }
 function clear(){
  root.clear();beams.clear();records=[];
 }
 function build(m){
  const base=mountFloor(m,map),device=new T.Group(),bracket=new T.Group(),head=new T.Group();
  device.name='surveillance-camera-'+m.id;device.position.set(m.x,base+m.y,m.z);bracket.rotation.y=m.wallYaw;head.rotation.order='YXZ';device.add(bracket,head);root.add(device);
  // Seat only the fixed arm against the finished wall. The lens, beam,
  // game coordinates and the separate alarm panel keep their original pivots.
  if(map==='tiered'&&m.id==='back')bracket.scale.z=(CAMERA_ARM-LECTURE_PIER_DEPTH)/CAMERA_ARM;
  const led=box(head,off,.065,.101,.238,.014,.011,.009);
  const panel=new T.Group();panel.name='surveillance-control-'+m.id;panel.rotation.y=m.panelYaw??m.wallYaw;panel.position.set(m.panel.x,base+m.panel.y,m.panel.z);root.add(panel);
  box(panel,plate,0,0,-.012,.17,.23,.052);box(panel,face,0,.015,.022,.12,.125,.025);
  const indicator=box(panel,off,0,-.073,.022,.04,.012,.009);
  const cone=beams.add(m.id);
  if(m.busDeck===1){
   // Bolt the upper-deck camera and control to a short riser behind the parapet.
   box(bracket,plate,0,-.64,-.331,.11,1.55,.055);
   box(bracket,face,0,-.83,-.326,.16,.09,.07);
  }
  const r={mount:m,device,head,bracket,panel,led,indicator,cone,...restAngles(m)};if(source)fit(r);return r;
 }
 function update(s){
  const currentMap=s?.map||null;
  if(map!==currentMap){clear();map=currentMap;if(map)records=surveillanceMounts(map).map(build);}
  const live=s?.status==='playing'&&s.stage==='class',enabled=s?.surveillance?.enabled!==false;
  if((live||s?.stage==='seating')&&enabled&&records.length)load();
  for(const r of records){
   const device=s?.surveillance?.devices?.find(d=>d.id===r.mount.id);
   r.device.visible=!!(live&&enabled);r.panel.visible=r.device.visible;r.cone.visible=r.device.visible&&!!device;
   if(!r.device.visible)continue;
   const rest=restAngles(r.mount);r.yaw=device?.yaw??rest.yaw;r.pitch=device?.pitch??rest.pitch;
   r.optics=cameraOptics(r.mount,map,r.yaw,r.pitch);r.head.rotation.set(r.pitch,r.yaw,0,'YXZ');
   r.led.material=device?.alarm?red:device?ready:off;
   r.indicator.material=device?.alarm?red:device||s.role==='teacher'&&s.surveillance?.available?ready:off;
   if(r.cone.visible)beams.update(r.cone,r.optics,r.yaw,r.pitch,projectileVolumes(map,layout?.()),r.mount.busDeck==null?0:mountFloor(r.mount,map),s.elapsed??0,device.alarm);
  }
 }
 function dispose(){disposed=true;clear();root.removeFromParent();beams.dispose();if(source)freeSource(source);for(const v of [cube,plate,face,ready,off,red])v.dispose();}
 return {update,beams,get records(){return records;},dispose};
}
