import {surfaceDetail} from './surface-detail330.js?v=campus-330&rev=330';
import * as T from './vendor/three.module.js';

// Sections measured on the supplied furniture. A closed shell replaces height
// cuts through the welded Tripo frame, which left holes along the back and seat.
const boards={
 top:{width:1.198,span:.846,radius:.043,thickness:.028},
 seat:{width:.548,span:.481,radius:.063,thickness:.029},
 back:{width:.546,span:.279,radius:.048,thickness:.032}
};
function plywood(kind,material){
 const {width,span,radius,thickness}=boards[kind],hw=width/2,hh=span/2;
 const outline=[];
 for(let corner=0;corner<4;corner++){
  const angle=corner*Math.PI/2,sx=corner===0||corner===3?1:-1,sy=corner<2?1:-1;
  for(let i=0;i<=3;i++){
   const a=angle+i*Math.PI/6;
   outline.push([sx*(hw-radius)+radius*Math.cos(a),sy*(hh-radius)+radius*Math.sin(a)]);
  }
  const x=sx*(hw-radius)+radius*Math.cos(angle+Math.PI/2),y=sy*(hh-radius)+radius*Math.sin(angle+Math.PI/2);
  const nextX=corner%2===0?-x:x,nextY=corner%2===1?-y:y;
  for(let i=1;i<3;i++)outline.push([x+(nextX-x)*i/3,y+(nextY-y)*i/3]);
 }
 const xyz=[],uv=[],colors=[],index=[];
 function vertex(x,y,z,tone){
  const across=(x/hw)**2,along=y/hh,back=kind==='back';
  if(back)xyz.push(x,.847+y,-.327-.229*y+.037*across+z);
  else if(kind==='seat')xyz.push(x,.406+z+.007*across+.006*along*along,.024-y);
  else xyz.push(x,.875-thickness/2+z,-y);
  uv.push(.50+x*.86,.50+y*(back?1.09:.99));
  colors.push(tone,tone,tone);return colors.length/3-1;
 }
 const rings=[];
 function ring(scale,z,tone,inset=0){
  rings.push(outline.map(([x,y])=>vertex(x*scale*(1-inset/hw),y*scale*(1-inset/hh),z,tone)));
 }
 const half=thickness/2,bevel=.004;
 const bottom=vertex(0,0,-half,.83);
 // Sample the pressed panel between its centre and rim. A single fan made
 // its highlight break into long triangles across the whole writing surface.
 const scales=kind==='top'?[.96]:[.38,.72,.96];
 for(const scale of scales)ring(scale,-half,.83,bevel);
 ring(1,-half,.83,bevel);
 // Darker stained plywood edge and a thin reflected line at the eased lip.
 ring(1,-half+.005,.58);
 ring(1,-.0008,.42);
 ring(1,.0008,.56);
 ring(1,half-bevel,.70);
 ring(1,half,1,bevel);
 for(const scale of scales.reverse())ring(scale,half,1,bevel);
 const top=vertex(0,0,half,1),last=rings.at(-1);
 for(let i=0;i<outline.length;i++){
  const j=(i+1)%outline.length;index.push(bottom,rings[0][j],rings[0][i],top,last[i],last[j]);
  for(let k=1;k<rings.length;k++){
   const a=rings[k-1],b=rings[k];index.push(a[i],a[j],b[i],a[j],b[j],b[i]);
  }
 }
 const geometry=new T.BufferGeometry();
 geometry.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
 geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 geometry.setIndex(index);geometry.computeVertexNormals();geometry.computeBoundingSphere();
 const part=new T.Mesh(geometry,material);part.name='school-plywood-'+kind;return part;
}

function tube(group, material, points, radius) {
  const vertices = points.map(p=>new T.Vector3(...p));
  const path = new T.CurvePath();
  let from=vertices[0];
  for(let i=1;i<vertices.length-1;i++){
    const corner=vertices[i], next=vertices[i+1];
    // A shallow bow needs one sample per change of slope. Reserve the
    // extra segments for the tight steel elbows at the corners.
    if(corner.clone().sub(from).normalize().dot(next.clone().sub(corner).normalize())>.97){
      path.add(new T.LineCurve3(from,corner));from=corner;continue;
    }
    const bend=Math.min(.053,corner.distanceTo(from)*.32,corner.distanceTo(next)*.32);
    const near=corner.clone().addScaledVector(from.clone().sub(corner).normalize(),bend);
    const far=corner.clone().addScaledVector(next.clone().sub(corner).normalize(),bend);
    path.add(new T.LineCurve3(from,near));path.add(new T.QuadraticBezierCurve3(near,corner,far));from=far;
  }
  path.add(new T.LineCurve3(from,vertices.at(-1)));
  // Sample the bends themselves. Equal spacing along the entire leg can
  // skip a short elbow, leaving a sharp kink where the steel tube curves.
  const samples=path.getPoints(4);
  const sweep=new T.Curve();
  sweep.getPointAt=(u,target=new T.Vector3())=>{
    const t=u*(samples.length-1),i=Math.min(Math.floor(t),samples.length-2);
    return target.lerpVectors(samples[i],samples[i+1],t-i);
  };
  sweep.getPoint=sweep.getPointAt;
  sweep.getTangentAt=(u,target=new T.Vector3())=>{
    const before=sweep.getPointAt(Math.max(0,u-.0001));
    return sweep.getPointAt(Math.min(1,u+.0001),target).sub(before).normalize();
  };
  const o=new T.Mesh(new T.TubeGeometry(sweep,samples.length-1,radius,8,false),material);
  group.add(o);return o;
}

// Closed rubber boots with a narrow raised rim. A plain open tube exposed
// the floor when the player looked down, or up at an inverted cleanup chair.
function feet(group,cap,x,rear,front,r,h){
  const geo=new T.CylinderGeometry(r,r,h-.001,8,2);
  const p=geo.attributes.position;
  for(let i=0;i<p.count;i++)if(p.getY(i)===0)p.setXYZ(i,p.getX(i)*1.07,h*.36,p.getZ(i)*1.07);
  geo.translate(0,(h+.001)/2,0);
  for(const side of [-1,1])for(const z of [rear,front]){
    const foot=new T.Mesh(geo,cap);
    foot.name='school-foot';
    foot.position.set(side*x,0,z);
    group.add(foot);
  }
}

export function makeSchoolChair(oak,steel,cap){
  const seat=new T.Group();
  seat.add(plywood('seat',oak),plywood('back',oak));
  // The upper rail is one inverted U. Match the convex back of the panel
  // at the centre and the sides without moving the player's seat anchor.
  const stay=x=>[[x,.372,.13],[x,.372,-.187],[x,.74,-.303],[x,.95,-.350]];
  const rail=tube(seat,steel,[...stay(-.235),[-.10,.95,-.365],[0,.95,-.368],[.10,.95,-.365],...stay(.235).reverse()],.0125);
  rail.name='chair-back-loop';
  tube(seat,steel,[[-.235,.740,-.303],[0,.740,-.329],[.235,.740,-.303]],.012);
  const rivet=new T.SphereGeometry(1,8,3);
  for(const side of [-1,1]){
    const x=side*.225;
    tube(seat,steel,[[x,.018,-.277],[x,.389,-.19],[x,.389,.177],[x,.018,.224]],.013);
    for(const z of [-.135,.151]){
      const bolt=new T.Mesh(rivet,steel);bolt.name='seat-fastener';
      const height=.406+boards.seat.thickness/2+.007*(x/.274)**2+.006*((z-.024)/.2405)**2;
      bolt.position.set(x,height-.001,z);bolt.scale.set(.013,.004,.013);seat.add(bolt);
    }
    for(const y of [.755,.928]){
      const z=-.327-.229*(y-.847)+.037*(x/(boards.back.width/2))**2+boards.back.thickness/2;
      const bolt=new T.Mesh(rivet,steel);bolt.name='backrest-fastener';
      bolt.position.set(x,y,z);
      bolt.rotation.set(.225,-Math.atan(.074*x/(boards.back.width/2)**2),0);
      bolt.scale.set(.013,.013,.005);seat.add(bolt);
    }
  }
  feet(seat,cap,.225,-.277,.224,.016,.037);
  tube(seat,steel,[[-.225,.198,-.235],[.225,.198,-.235]],.009);
  return seat;
}

// Folded channels form a fixed casing around the original moving tray. Its
// bottom is at .647, and its side walls stop at x ±.486 and z .316.
function stamping(points,depth,radius=.002){
  const shape=new T.Shape(points.map(([x,y])=>new T.Vector2(x,y)));
  return new T.ExtrudeGeometry(shape,{depth:depth-2*radius,bevelThickness:radius,bevelSize:radius,bevelSegments:1}).translate(0,0,radius);
}
function drawerCase(table,steel){
  const section=[[.469,.638],[.508,.638],[.508,.844],[.502,.844],[.502,.644],[.469,.644]];
  const runner=stamping(section,.666).translate(0,0,-.333);
  for(const sign of [-1,1]){
    const guide=new T.Mesh(runner,steel);
    guide.name='desk-drawer-guide';
    guide.position.z=-.009;
    if(sign<0)guide.rotation.y=Math.PI;
    table.add(guide);
  }
  const back=new T.Mesh(stamping([[-.504,.64],[.504,.64],[.504,.845],[-.504,.845]],.012),steel);
  back.position.z=.320;back.name='desk-rear-apron';table.add(back);
  // The folded bottom return and small steel label pocket are visible
  // from the platform. Keep them inside the desktop overhang.
  const fold=new T.Mesh(new T.BoxGeometry(1.008,.009,.018),steel);
  fold.position.set(0,.644,.333);table.add(fold);
  const pocket=new T.Mesh(stamping([[-.050,.034],[-.050,-.034],[.050,-.034],[.050,.034],[.045,.034],[.045,-.029],[-.045,-.029],[-.045,.034]],.008,.001),steel);
  pocket.position.set(.296,.735,.332);table.add(pocket);
  const lip=new T.Mesh(stamping([[-.505,.820],[.505,.820],[.505,.845],[-.505,.845]],.038),steel);
  lip.position.z=-.38;lip.name='desk-upper-lip';table.add(lip);
}

export function finishSchoolFurniture(body,drawer,chair,grain){
  const oak=new T.MeshStandardMaterial({color:grain?'#ffffff':'#dba64f',map:grain,roughness:.39,vertexColors:true});
  const steel=new T.MeshStandardMaterial({color:'#b0b7b6',metalness:.44,roughness:.30});
  const cap=new T.MeshStandardMaterial({color:'#292924',roughness:.78});
  const tray=new T.MeshStandardMaterial({color:'#d8d9cf',metalness:.13,roughness:.50});
  oak.name='School-maple';steel.name='School-tubular-steel';cap.name='School-foot-caps';tray.name='School-drawer-enamel';
  surfaceDetail(oak,'oak',1.12,1.15);
  surfaceDetail(steel,'steel',.76,.81);
  surfaceDetail(cap,'rubber');
  surfaceDetail(tray,'enamel',1.12);
  const table=new T.Group(),seat=makeSchoolChair(oak,steel,cap);
  table.name=body.name;seat.name=chair.name;
  table.add(plywood('top',oak));
  for(const x of [-.532,.532]){
    tube(table,steel,[[x,.018,-.325],[x,.834,-.275],[x,.834,.278],[x,.018,.325]],.0155);
    tube(table,steel,[[x,.17,-.311],[x,.17,.311]],.010);
  }
  tube(table,steel,[[-.532,.21,.311],[.532,.21,.311]],.014);
  tube(table,steel,[[-.532,.831,-.276],[.532,.831,-.276]],.014);
  feet(table,cap,.532,-.325,.325,.019,.047);
  drawerCase(table,steel);
  drawer.traverse(o=>{
    if(!o.isMesh)return;
    if(o.material?.name==='TrayInteriorPaint')o.material=tray;
    // Keep the supplied inner pan, inventory floor and sliding transform.
    // Re-form the bowed scan of the front and its stretched handle as two
    // pressed parts. The square U grip leaves an actual opening for fingers.
    if(o.material?.name==='TripoFurnitureOriginalPBR'){
      o.geometry=stamping([[-.486,.651],[.486,.651],[.492,.658],[.492,.805],[.487,.810],[-.487,.810],[-.492,.805],[-.492,.658]],.020,.004).translate(0,0,-.391);
      o.material=tray;
    }else if(o.material?.name==='DrawerHandleRubber'){
      o.geometry=stamping([[-.112,.389],[-.112,.428],[.112,.428],[.112,.389],[.097,.389],[.097,.412],[-.097,.412],[-.097,.389]],.019,.003)
        .rotateX(-Math.PI/2).translate(0,.723,0);
      o.material=cap;
    }
  });
  for(const root of [table,seat,drawer])root.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=true;});
  return {body:table,drawer,chair:seat,source:'tripo-furniture-v2',drawerFloor:.659};
}

