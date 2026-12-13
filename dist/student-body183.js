import * as T from './vendor/three.module.js';

// Metres on the four imported bind poses. The open jackets have a lower shirt
// tail; the zipped jackets carry more of their volume around the ribbed hem.
const cuts={
  boy:      {hem:.673,drop:.090,width:.288,depth:.238,panelDepth:.188},
  girl:     {hem:.698,drop:.091,width:.221,depth:.216},
  glasses:  {hem:.670,drop:.101,width:.215,depth:.256,panelDepth:.199},
  ponytail: {hem:.670,drop:.096,width:.237,depth:.248}
};
const smooth=T.MathUtils.smoothstep;

// The open jacket surrounds one uninterrupted T-shirt. Follow the outline of
// the measured shirt front near the waist, including its return under the hem.
function shirtFront(x,y,cut){
  const height=smooth(y,.67,1.13);
  return cut.panelDepth-.094*height*height-1.50*x*x;
}
function shirtWeight(x,y,z,cut){
  const edge=.156-.033*smooth(y,.68,1.10);
  return smooth(z,shirtFront(x,y,cut)-.046,shirtFront(x,y,cut)-.018)*
    smooth(y,.644,.665)*(1-smooth(y,1.065,1.126))*(1-smooth(Math.abs(x),edge-.019,edge+.003));
}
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
  // Volume sits at the lower hem; the collar and shoulders stay narrower.
  p.x*=1+(cut.width-(1-front)*.085)*body*(.56*ribs+.44*belly);
  p.z+=(z+.018)*cut.depth*body*ribs*(.52+.48*front);
  // A dropped shoulder on a school tracksuit, full around the upper arm,
  // then drawn in at the elbow. The wrist and neck stay on the authored rig.
  const sleeve=smooth(ax,.115,.195)*(1-smooth(ax,.275,.345));
  const shoulder=sleeve*smooth(y,.910,1.045)*(1-smooth(y,1.145,1.215));
  p.y-=.016*shoulder;
  p.x+=Math.sign(x)*.023*shoulder;
  p.z+=(z+.010)*.18*shoulder;
  const chest=body*smooth(y,.79,.94)*(1-smooth(y,1.10,1.20));
  p.z+=.021*front*chest;
  if(cut.panelDepth&&y>.644&&y<1.126&&z>0){
    const w=shirtWeight(x,y,z,cut);
    p.z+=T.MathUtils.clamp(shirtFront(x,y,cut)-z,-.025,.025)*.94*w;
  }
  // The track pants taper towards the socks. Keep both ankles on their
  // authored axes so the shoes and the resting feet still meet the rig.
  // The thighs fill the tracksuit from the inseam to the knee. Widen each
  // leg around its own centre. The seated cut lies flat on the wooden seat.
  const thigh=(sitting?0:1)*smooth(y,.205,.345)*(1-smooth(y,.475,.605))*(1-smooth(ax,.20,.255));
  p.x+=Math.sign(x)*(ax-.114)*thigh*.075;
  p.z+=(z+.015)*thigh*.12;
  const shin=(sitting?0:1)*smooth(y,.16,.245)*(1-smooth(y,.46,cut.hem));
  p.x-=Math.sign(x)*(ax-.112)*shin*.18;
  p.z*=1-.08*shin;
  return p;
}

export function fitStudentBody(mesh,variant){
  const cut=cuts[variant],geometry=mesh.geometry;
  const {position,normal}=geometry.attributes;
  const rest=mesh.matrixWorld,inverse=rest.clone().invert();
  const toWorld=new T.Matrix3().getNormalMatrix(rest),toLocal=new T.Matrix3().getNormalMatrix(inverse);
  const p=new T.Vector3(),result=new T.Vector3(),n=new T.Vector3(),u=new T.Vector3(),v=new T.Vector3();
  const alongU=new T.Vector3(),alongV=new T.Vector3(),panelNormal=new T.Vector3();
  // The front shoulder seam wraps from the chest into the sleeve. It
  // shares a tangent and a shallow occlusion gradient across UV islands.
  const yokeWeight=p=>smooth(p.z,.012,.047)*smooth(p.y,.95,1.020)*(1-smooth(p.y,1.116,1.164))*
    smooth(Math.abs(p.x),.075,.104)*(1-smooth(Math.abs(p.x),.168,.235));
  const open=variant==='boy'||variant==='glasses';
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
      n.crossVectors(alongU,alongV).normalize();
      if(open){
        // The open jacket surrounds one broad cotton panel. Its front shares a
        // smooth normal across UV cuts while the piping keeps its authored edge.
        const w=shirtWeight(p.x,p.y,p.z,cut);
        if(w>0)n.lerp(panelNormal.set(3.0*p.x,1.04*(p.y-.89),1).normalize(),.98*w);
      }
      // The shoulder yoke is a continuous sheet of cloth across the crest.
      // A triangle at an atlas split should not look like a crease in cotton.
      const yoke=yokeWeight(p);
      if(yoke>0)n.lerp(panelNormal.set(p.x*4.3,.30+1.9*(p.y-.99),1).normalize(),.92*yoke);
      n.applyMatrix3(toLocal).normalize();
      normals.setXYZ(i,n.x,n.y,n.z);
      result.applyMatrix4(inverse);vertices.setXYZ(i,result.x,result.y,result.z);
    }
    return {vertices,normals};
  }
  const standing=build(false),seated=build(true);
  const ao=geometry.attributes.campusOcclusion;
  if(ao)for(let i=0;i<position.count;i++){
    p.fromBufferAttribute(position,i).applyMatrix4(rest);
    const shoulder=yokeWeight(p);
    if(shoulder>0)ao.setX(i,T.MathUtils.lerp(ao.getX(i),.074,.91*shoulder));
    if(!open)continue;
    const w=shirtWeight(p.x,p.y,p.z,cut);
    if(w>0){
      const shade=.052+.10*(1-smooth(p.y,.65,.75))+.09*smooth(p.y,1.045,1.14);
      ao.setX(i,T.MathUtils.lerp(ao.getX(i),shade,.94*w));
    }
  }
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
