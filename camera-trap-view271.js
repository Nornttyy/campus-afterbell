import * as T from './vendor/three.module.js';
import {GLTFLoader} from './vendor/addons/loaders/GLTFLoader.js';
import {CAMERA_TRAP,cameraOptics,mountFloor,rayFraction,restAngles,surveillanceMounts} from './surveillance54.js?v=campus-271&rev=271';
import {projectileVolumes} from './smoke-physics.js?v=campus-271&rev=271';

const sectors=20;
export function createCameraFixtures(scene,layout){
 const root=new T.Group(),lights=new T.Group();root.name='classroom-surveillance';lights.name='surveillance-light-cones';scene.add(root,lights);
 const cube=new T.BoxGeometry(),plate=new T.MeshStandardMaterial({color:0x647074,roughness:.64});
 const face=new T.MeshStandardMaterial({color:0x253038,roughness:.55}),ready=new T.MeshBasicMaterial({color:0x99ce86}),off=new T.MeshBasicMaterial({color:0x514a4a}),red=new T.MeshBasicMaterial({color:0xff241c});
 const beam=new T.MeshBasicMaterial({color:0xff1717,transparent:true,opacity:.33,depthWrite:false,side:T.FrontSide,toneMapped:false});
 const hotBeam=beam.clone();hotBeam.opacity=.50;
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
   source=model;for(const record of records)fit(record);
  }).catch(()=>{retryAt=performance.now()+5000;}).finally(()=>{request=null;});
 }
 function clear(){
  for(const r of records)r.cone.geometry.dispose();
  root.clear();lights.clear();records=[];
 }
 function build(m){
  const base=mountFloor(m,map),device=new T.Group(),bracket=new T.Group(),head=new T.Group();
  device.name='surveillance-camera-'+m.id;device.position.set(m.x,base+m.y,m.z);bracket.rotation.y=m.wallYaw;head.rotation.order='YXZ';device.add(bracket,head);root.add(device);
  const led=box(head,off,.065,.101,.238,.014,.011,.009);
  const panel=new T.Group();panel.name='surveillance-control-'+m.id;panel.rotation.y=m.wallYaw;panel.position.set(m.panel.x,base+m.panel.y,m.panel.z);root.add(panel);
  box(panel,plate,0,0,-.012,.17,.23,.052);box(panel,face,0,.015,.022,.12,.125,.025);
  const indicator=box(panel,off,0,-.073,.022,.04,.012,.009);
  const geometry=new T.BufferGeometry();
  const positions=new T.Float32BufferAttribute(new Float32Array((sectors+2)*3),3).setUsage(T.DynamicDrawUsage);
  geometry.setAttribute('position',positions);const indices=[];
  // Outward faces keep the sweep visible from the aisle without tinting the whole screen inside it.
  for(let i=0;i<sectors;i++){const a=i+1,b=(i+1)%sectors+1;indices.push(0,b,a,sectors+1,a,b);}
  geometry.setIndex(indices);
  const cone=new T.Mesh(geometry,beam);cone.name='camera-light-'+m.id;cone.visible=false;cone.frustumCulled=false;cone.renderOrder=2;lights.add(cone);
  if(m.busDeck===1){
   // Bolt the upper-deck camera and control to a short riser behind the parapet.
   box(bracket,plate,0,-.64,-.331,.11,1.55,.055);
   box(bracket,face,0,-.83,-.326,.16,.09,.07);
  }
  const r={mount:m,device,head,bracket,panel,led,indicator,cone,positions,...restAngles(m),lastBeam:-Infinity,hasBeam:false};if(source)fit(r);return r;
 }
 function updateBeam(r,elapsed){
  if(elapsed>=r.lastBeam&&elapsed-r.lastBeam<1/24&&r.hasBeam)return;
  r.lastBeam=elapsed;r.hasBeam=true;
  const eye=r.optics,vertices=r.positions,ctx=layout?.(),solids=projectileVolumes(map,ctx);
  const floor=r.mount.busDeck!=null?mountFloor(r.mount,map):0;
  const rightX=Math.cos(r.yaw),rightZ=-Math.sin(r.yaw),upX=Math.sin(r.yaw)*Math.sin(r.pitch),upY=Math.cos(r.pitch),upZ=Math.cos(r.yaw)*Math.sin(r.pitch);
  const range=CAMERA_TRAP.range,radius=Math.sin(CAMERA_TRAP.halfAngle)*range,depth=Math.cos(CAMERA_TRAP.halfAngle)*range;
  vertices.setXYZ(0,eye.x,eye.y,eye.z);
  for(let i=0;i<=sectors;i++){
   const center=i===sectors,a=2*Math.PI*i/sectors,side=center?0:radius*Math.cos(a),up=center?0:radius*Math.sin(a);
   const dx=eye.dx*depth+rightX*side+upX*up,dy=eye.dy*depth+upY*up,dz=eye.dz*depth+rightZ*side+upZ*up;
   const hit=rayFraction(eye,{x:eye.x+dx,y:eye.y+dy,z:eye.z+dz},solids,floor),t=Math.max(0,hit-.001);
   vertices.setXYZ(i+1,eye.x+dx*t,eye.y+dy*t,eye.z+dz*t);
  }
  vertices.needsUpdate=true;
 }
 function update(s){
  const currentMap=s?.map||null;
  if(map!==currentMap){clear();map=currentMap;if(map)records=surveillanceMounts(map).map(build);}
  const live=s?.status==='playing'&&s.stage==='class',enabled=s?.surveillance?.enabled!==false;
  if(live&&enabled&&records.length)load();
  for(const r of records){
   const device=s?.surveillance?.devices?.find(d=>d.id===r.mount.id);
   r.device.visible=!!(live&&enabled);r.panel.visible=r.device.visible;r.cone.visible=r.device.visible&&!!device;
   if(!r.device.visible)continue;
   const rest=restAngles(r.mount);r.yaw=device?.yaw??rest.yaw;r.pitch=device?.pitch??rest.pitch;
   r.optics=cameraOptics(r.mount,map,r.yaw,r.pitch);r.head.rotation.set(r.pitch,r.yaw,0,'YXZ');
   r.led.material=device?.alarm?red:device?ready:off;
   r.indicator.material=device?.alarm?red:device||s.role==='teacher'&&s.surveillance?.available?ready:off;
   if(r.cone.visible){r.cone.material=device.alarm?hotBeam:beam;updateBeam(r,s.elapsed??0);}
  }
 }
 function dispose(){disposed=true;clear();root.removeFromParent();lights.removeFromParent();if(source)freeSource(source);for(const v of [cube,plate,face,ready,off,red,beam,hotBeam])v.dispose();}
 return {update,get records(){return records;},dispose};
}
