import * as T from './vendor/three.module.js';

// Layout X/Z are plan coordinates. A metre in a scaled room is 1/scale
// plan units, while gravity, floor heights, view heights and arm lengths
// remain in metres. Apply that single basis change at the world/view
// boundary. Mesh UVs, instancing, projected light fields, shadows and
// network coordinates stay in the same room-local space on every floor.
export function createMapView(){
 const view=new T.PerspectiveCamera(),dir=new T.Vector3(),physical=new T.Vector3();
 const turn=new T.Quaternion(),rotation=new T.Matrix4();
 view.matrixAutoUpdate=false;
 return function mapView(source,scale){
  if(!(scale>0)||scale===1)return source;
  // The look command is a ray in the plan. Turn the orthonormal camera
  // in metres onto that ray so the reticle still lands on the same object.
  dir.set(0,0,-1).applyQuaternion(source.quaternion);
  physical.set(dir.x*scale,dir.y,dir.z*scale).normalize();
  turn.setFromUnitVectors(dir,physical).multiply(source.quaternion);
  rotation.makeRotationFromQuaternion(turn);
  view.position.copy(source.position);view.quaternion.copy(source.quaternion);
  view.matrix.makeScale(1/scale,1,1/scale).multiply(rotation).setPosition(source.position);
  view.updateMatrixWorld(true);
  view.near=source.near;view.far=source.far;view.aspect=source.aspect;
  view.fov=source.fov;view.zoom=source.zoom;view.layers.mask=source.layers.mask;
  view.projectionMatrix.copy(source.projectionMatrix);
  view.projectionMatrixInverse.copy(source.projectionMatrixInverse);
  return view;
 };
}
