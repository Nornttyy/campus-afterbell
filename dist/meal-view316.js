import * as T from './vendor/three.module.js';
import {openFoodShell} from './food-waste.js?v=campus-117&rev=316';

// Build the food inside the actual grip mount. All measurements here are
// local to the bag, before the wrist roll and the player's saved edits.
function contents(kind,rim){
 const positions=[],colors=[],indices=[];
 function piece(shape,tint,x,y,z,rx=0,ry=0,rz=0){
  shape.rotateX(rx).rotateY(ry).rotateZ(rz).translate(x,y,z);
  const first=positions.length/3,p=shape.attributes.position,color=new T.Color(tint);
  for(let i=0;i<p.count;i++){
   positions.push(p.getX(i),p.getY(i),p.getZ(i));
   const spice=kind==='snack'||kind==='chips';
   const grain=spice?.77+.23*Math.sin(i*117.7+p.getY(i)*800):1;
   const light=grain*(.56+.44*T.MathUtils.smoothstep(p.getY(i),rim-.015,rim+.014));
   colors.push(color.r*light,color.g*light,color.b*light);
  }
  for(const i of shape.index.array)indices.push(i+first);
  shape.dispose();
 }
 if(kind==='chips'){
  // Bend the two lips of each crisp in opposite directions.
  const crisps=[[-.029,-.007,.007,-.28],[-.001,-.010,.013,.18],[.028,-.006,.005,.37],
    [-.018,.005,.001,.29],[.016,.006,.006,-.26],[.000,.015,-.005,.07]];
  for(const [i,[x,z,h,turn]] of crisps.entries()){
   const shape=new T.SphereGeometry(1,16,10),p=shape.attributes.position;
   for(let j=0;j<p.count;j++){
    const a=p.getX(j),b=p.getY(j);
    p.setXYZ(j,.018*a,.021*b,.002*p.getZ(j)+.004*(a*a-b*b));
   }
   piece(shape,[0xd8800b,0xffb621,0xff940c][i%3],x,rim+h,z,turn,.16*i-.4,turn);
  }
 }else if(kind==='snack'){
  for(let i=0;i<10;i++){
   const h=.040+.004*Math.sin(i*4)+.006*Math.cos(i*1.38);
   const stick=new T.CylinderGeometry(.0058,.0062,h,16,12),p=stick.attributes.position;
   for(let j=0;j<13*17;j++){
    const r=(j%17)%2===0?.77:1;
    p.setXYZ(j,r*p.getX(j),p.getY(j),r*p.getZ(j));
   }
   piece(stick,i%3===1?0xba3810:0xe7570d,(i-4.5)*.0127,rim+h*.5-.012,.007,.06,0,(5-i)*.019);
  }
 }else if(kind==='noodles'){
  for(let i=0;i<6;i++){
   const points=[];
   for(let j=0;j<=42;j++)points.push(new T.Vector3(.0021*(j-21),.003*Math.sin(j*1.42+i),0));
   piece(new T.TubeGeometry(new T.CatmullRomCurve3(points),64,.0026,5),i%2?0xf5bc55:0xf4a138,
     0,rim+.004*(i%3),i<3?-.005:.006);
  }
 }else{
  // The peel meets the original curved fruit where it emerges from the fist.
  const profile=[[.022,-.012],[.023,.012],[.021,.042],[.018,.064],[.014,.078],[.008,.085],[0,.088]];
  const fruit=new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),24);
  const p=fruit.attributes.position;
  for(let i=0;i<p.count;i++){
   const t=p.getY(i)/.088;
   p.setX(i,p.getX(i)-.016*t-.026*t*t);
  }
  piece(fruit,0xfff2cb,0,rim,0);
  for(let i=0;i<3;i++){
   const curl=new T.CatmullRomCurve3([new T.Vector3(.016,-.008,0),new T.Vector3(.029,.011,0),
    new T.Vector3(.041,.007,0),new T.Vector3(.053,-.018,0),new T.Vector3(.059,-.042,0)]);
   const strip=new T.TubeGeometry(curl,16,.0035,8).scale(1,1,4);
   const edge=strip.attributes.position;
   for(let j=0;j<edge.count;j++){
    const end=T.MathUtils.smoothstep(strip.attributes.uv.getX(j),.52,1);
    edge.setZ(j,edge.getZ(j)*(1-.84*end));
   }
   piece(strip,0xffcf3d,0,rim,0,0,2.094*i+.32);
  }
 }
 const geometry=new T.BufferGeometry();
 geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
 geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 geometry.setIndex(indices);geometry.computeVertexNormals();geometry.computeBoundingBox();
 const mesh=new T.Mesh(geometry,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}));
 mesh.name='exposed-'+kind;
 return mesh;
}

// The can is one mesh, including its raised tab. Follow the slope of the
// recessed lid opposite that tab. Keep the spray origin on the same opening.
function openCan(prop){
 const outlet=new T.Vector3(0,.05345,-.0126);
 const shape=new T.CircleGeometry(1,24),points=shape.attributes.position;
 const colors=[];
 for(let i=0;i<points.count;i++){
  const color=new T.Color(i===0?0x170e0c:points.getY(i)>.52?0x483c37:0x231b19);
  colors.push(color.r,color.g,color.b);
 }
 shape.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 const open=new T.Mesh(shape,new T.MeshBasicMaterial({vertexColors:true}));
 open.name='opened-drink';
 open.scale.set(.0064,.009,1);
 open.rotation.x=-Math.PI/2-.088;
 open.position.copy(outlet);
 prop.add(open);
 return {open,closed:[],prop,outlet};
}

function openMeal(prop,kind){
 if(kind==='drink')return openCan(prop);
 const source=new T.Group(),closed=prop.children.filter(c=>c.visible);
 for(const part of closed)source.add(part.clone());
 const open=openFoodShell(source,kind);
 const rim=new T.Box3().setFromObject(open,true).max.y;
 const food=contents(kind,rim);
 open.name='opened-'+kind;
 const outlet=food.geometry.boundingBox.getCenter(new T.Vector3());
 outlet.y=food.geometry.boundingBox.max.y;
 if(kind==='banana'){
  // The peel curves away from the model origin. Sample the cut once,
  // in the shell's local space, so the exposed fruit meets the actual rim.
  const lip=new T.Box3(),p=new T.Vector3();
  for(const part of open.children){
   const points=part.geometry.attributes.position;
   for(let i=0;i<points.count;i++)if(Math.abs(points.getY(i)-rim)<.00001)lip.expandByPoint(p.fromBufferAttribute(points,i));
  }
  lip.getCenter(food.position);
  food.position.y=0;
  // Use the end vertex of the fruit, before the peel strips.
  const points=food.geometry.attributes.position;
  let tip=0;
  for(let i=1;i<points.count;i++)if(points.getY(i)>points.getY(tip))tip=i;
  outlet.fromBufferAttribute(points,tip).add(food.position);
 }
 open.add(food);prop.add(open);
 return {open,closed,prop,outlet};
}

export function createMealView(){
 const prepared=new WeakMap();
 let active=null;
 return {
  show(prop,kind){
   if(!prepared.has(prop))prepared.set(prop,openMeal(prop,kind));
   active=prepared.get(prop);
   for(const part of active.closed)part.visible=false;
   active.open.visible=true;
   prop.userData.biteOrigin=active.outlet;
  },
  reset(){
   if(!active)return;
   active.open.visible=false;
   for(const part of active.closed)part.visible=true;
   delete active.prop.userData.biteOrigin;
   active=null;
  }
 };
}
