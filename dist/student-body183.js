import * as T from './vendor/three.module.js';

// Metres on the four imported bind poses. The open jackets have a lower shirt
// tail; the zipped jackets carry more of their volume around the ribbed hem.
const cuts={
  boy:      {hem:.673,drop:.116,width:.20,depth:.26},
  girl:     {hem:.698,drop:.095,width:.16,depth:.20},
  glasses:  {hem:.670,drop:.137,width:.23,depth:.29},
  ponytail: {hem:.670,drop:.107,width:.23,depth:.26}
};
const smooth=T.MathUtils.smoothstep;

function shape(p,cut,sitting){
  const x=p.x,y=p.y,z=p.z,ax=Math.abs(x);
  if(y<.16||y>1.22)return p;
  // The hand and sleeve are separate from the jacket in this A-pose.
  const body=(1-smooth(ax,.203,.280))*(sitting?smooth(y,.68,.87):1);
  const ribs=smooth(y,cut.hem-.075,cut.hem+.024)*(1-smooth(y,.98,1.20));
  const belly=smooth(y,cut.hem-.045,cut.hem+.028)*(1-smooth(y,.86,1.12));
  const front=smooth(z,-.063,.085);
  const tail=smooth(y,.32,cut.hem)*(1-smooth(y,cut.hem,1.13));
  p.y-=cut.drop*body*tail*(sitting?.18:1)*(.45+.55*front);
  p.x*=1+cut.width*body*(.57*ribs+.43*belly);
  p.z+=(z+.018)*cut.depth*body*ribs*(.52+.48*front);
  // A dropped shoulder on a school tracksuit, full around the upper arm,
  // then drawn in at the elbow. The wrist and neck stay on the authored rig.
  const sleeve=smooth(ax,.115,.195)*(1-smooth(ax,.275,.345));
  const shoulder=sleeve*smooth(y,.910,1.045)*(1-smooth(y,1.145,1.215));
  p.y-=.028*shoulder;
  p.x+=Math.sign(x)*.023*shoulder;
  p.z+=(z+.010)*.18*shoulder;
  const chest=body*smooth(y,.79,.94)*(1-smooth(y,1.10,1.20));
  p.z+=.021*front*chest;
  // The track pants taper towards the socks. Keep both ankles on their
  // authored axes so the shoes and the resting feet still meet the rig.
  const shin=(sitting?0:1)*smooth(y,.16,.245)*(1-smooth(y,.46,cut.hem));
  p.x-=Math.sign(x)*(ax-.112)*shin*.12;
  p.z*=1-.08*shin;
  return p;
}

export function fitStudentBody(mesh,variant){
  const cut=cuts[variant],geometry=mesh.geometry;
  const {position,normal}=geometry.attributes;
  const rest=mesh.matrixWorld,inverse=rest.clone().invert();
  const toWorld=new T.Matrix3().getNormalMatrix(rest),toLocal=new T.Matrix3().getNormalMatrix(inverse);
  const p=new T.Vector3(),result=new T.Vector3(),n=new T.Vector3(),u=new T.Vector3(),v=new T.Vector3();
  const alongU=new T.Vector3(),alongV=new T.Vector3();
  function build(sitting){
    const vertices=position.clone(),normals=normal.clone();
    for(let i=0;i<position.count;i++){
      p.fromBufferAttribute(position,i).applyMatrix4(rest);
      result.copy(p);shape(result,cut,sitting);
      if(result.distanceToSquared(p)<1e-16)continue;
      // Carry authored smooth and hard normals through the same deformation.
      n.fromBufferAttribute(normal,i).applyMatrix3(toWorld).normalize();
      u.set(0,1,0);if(Math.abs(n.y)>.9)u.set(0,0,1);
      u.cross(n).normalize();v.crossVectors(n,u);
      shape(alongU.copy(p).addScaledVector(u,.0005),cut,sitting).sub(result);
      shape(alongV.copy(p).addScaledVector(v,.0005),cut,sitting).sub(result);
      n.crossVectors(alongU,alongV).applyMatrix3(toLocal).normalize();
      normals.setXYZ(i,n.x,n.y,n.z);
      result.applyMatrix4(inverse);vertices.setXYZ(i,result.x,result.y,result.z);
    }
    return {vertices,normals};
  }
  const standing=build(false),seated=build(true);
  // The lower jacket gathers above the thighs as the student sits. Both
  // shapes share UVs, weights, and topology, including the embroidered details.
  geometry.setAttribute('campusPaintPosition',position);
  geometry.setAttribute('position',standing.vertices);
  geometry.setAttribute('normal',standing.normals);
  // Store only the cloth displacement. The eye and hair fittings can then
  // refine the same mesh without blending the old face back in when seated.
  for(let i=0;i<seated.vertices.array.length;i++){
    seated.vertices.array[i]-=standing.vertices.array[i];
    seated.normals.array[i]-=standing.normals.array[i];
  }
  geometry.morphTargetsRelative=true;
  seated.vertices.name='SeatedJacket';
  geometry.morphAttributes.position=[seated.vertices];
  geometry.morphAttributes.normal=[seated.normals];
  mesh.updateMorphTargets();
  geometry.computeBoundingBox();geometry.computeBoundingSphere();
}
