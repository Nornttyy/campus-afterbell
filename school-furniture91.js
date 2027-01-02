import {surfaceDetail} from './surface-detail330.js?v=campus-330&rev=330';
import * as T from './vendor/three.module.js';

// Sections measured on the supplied furniture. A closed shell replaces height
// cuts through the welded Tripo frame, which left holes along the back and seat.
const boards={
 top:{width:1.198,span:.846,radius:.055,thickness:.040},
 seat:{width:.548,span:.481,radius:.063,thickness:.029},
 back:{width:.519,span:.280,radius:.062,thickness:.028}
};
// A shallow bow puts the outside of the panel against the steel frame.
// The four rivet positions use this same surface rather than a second tilt.
const backY=.8465,backSlope=.18,backBow=.028;
function backDepth(x,y){
 return -.331-backSlope*(y-backY)+backBow*(x/(boards.back.width*.5))**2;
}
function plywood(kind,material){
 const {width,span,radius,thickness}=boards[kind],hw=width/2,hh=span/2;
 const outline=[],segments=kind==='top'?6:3;
 for(let corner=0;corner<4;corner++){
  const angle=corner*Math.PI/2,sx=corner===0||corner===3?1:-1,sy=corner<2?1:-1;
  for(let i=0;i<=segments;i++){
   const a=angle+i*Math.PI/(2*segments);
   outline.push([sx*(hw-radius)+radius*Math.cos(a),sy*(hh-radius)+radius*Math.sin(a)]);
  }
  const x=sx*(hw-radius)+radius*Math.cos(angle+Math.PI/2),y=sy*(hh-radius)+radius*Math.sin(angle+Math.PI/2);
  const nextX=corner%2===0?-x:x,nextY=corner%2===1?-y:y;
  for(let i=1;i<3;i++)outline.push([x+(nextX-x)*i/3,y+(nextY-y)*i/3]);
 }
 const xyz=[],uv=[],colors=[],index=[],normals=[];
 function vertex(x,y,z,tone,nx,ny,nz){
  const across=(x/hw)**2,along=y/hh,back=kind==='back';
  if(back)xyz.push(x,backY+y,backDepth(x,backY+y)+z);
  else if(kind==='seat')xyz.push(x,.406+z+.007*across+.006*along*along,.024-y);
  else xyz.push(x,.875-thickness/2+z,-y);
  // Differentiate the pressed plywood surface so the window highlight
  // follows the whole curve, independently of the long fan triangles.
  const n=back?new T.Vector3(nx-2*backBow*x*nz/(hw*hw),ny+backSlope*nz,nz):
    kind==='seat'?new T.Vector3(nx-.014*x*nz/(hw*hw),nz,-ny+.012*y*nz/(hh*hh)):
    new T.Vector3(nx,nz,-ny);
  normals.push(...n.normalize().toArray());
  uv.push(.50+x*.86,.50+y*(back?1.09:.99));
  // The upright back has varnished faces on both sides. The daylight
  // shader treats vertical maple as the dark edge of a writing board.
  // Restore the yellow of the veneer here, fading out on real cut edges.
  const face=back?Math.abs(nz):0;
  const edge=1-Math.abs(nz);
  colors.push(tone*(1+.10*face+.11*edge),
    tone*(.91+.09*tone+1.14*face+.52*edge),
    tone*(.78+.22*tone+2.04*face+1.28*edge));
  return colors.length/3-1;
 }
 const rings=[];
 function ring(scale,z,tone,inset=0,turn=0){
  rings.push(outline.map(([x,y])=>{
   const nx=(x-T.MathUtils.clamp(x,radius-hw,hw-radius))/radius;
   const ny=(y-T.MathUtils.clamp(y,radius-hh,hh-radius))/radius;
   const side=Math.cos(turn);
   return vertex(x*scale-inset*nx,y*scale-inset*ny,z,tone,nx*side,ny*side,Math.sin(turn));
  }));
 }
 const half=thickness/2,bevel=kind==='top'?.008:.0055,flat=Math.PI/2;
 const bottom=vertex(0,0,-half,.76,0,0,-1);
 const scales=kind==='top'?[]:[.38,.72];
 for(const scale of scales)ring(scale,-half,.78,bevel,-flat);
 ring(1,-half,.78,bevel,-flat);
 // Darker stained plywood edge and a thin reflected line at the eased lip.
 ring(1,-half+bevel,.79);
 ring(1,-.001,.76);
 ring(1,.001,.84);
 ring(1,half-bevel,.91);
 ring(1,half-bevel*.29,.93,bevel*.29,flat/2);
 ring(1,half,1,bevel,flat);
 for(const scale of scales.reverse())ring(scale,half,1,bevel,flat);
 const top=vertex(0,0,half,1,0,0,1),last=rings.at(-1);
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
 geometry.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
 geometry.setIndex(index);geometry.computeBoundingSphere();
 const part=new T.Mesh(geometry,material);part.name='school-plywood-'+kind;return part;
}

function tube(group, material, points, radius, cornerSteps=4) {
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
  const samples=path.getPoints(cornerSteps);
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
  // The back legs continue right up to the return at the top of the
  // chair. The seat is supported by separate bends into the front legs.
  const stay=side=>[[side*.225,.018,-.277],[side*.242,.389,-.252],
    [side*.249,.724,-.299],[side*.249,.961,-.340]];
  const rail=tube(seat,steel,[...stay(-1),[-.10,.961,-.361],[0,.961,-.365],[.10,.961,-.361],...stay(1).reverse()],.0178);
  rail.name='chair-back-loop';
  // The lower return follows the same pressed curve as the backrest.
  tube(seat,steel,[[-.249,.724,-.299],[-.12,.724,-.318],[0,.724,-.324],
    [.12,.724,-.318],[.249,.724,-.299]],.0168);
  const rivet=new T.SphereGeometry(1,8,3);
  const ferrule=new T.CylinderGeometry(.0185,.015,.015,8);
  for(const side of [-1,1]){
    const x=side*.225;
    tube(seat,steel,[[side*.242,.389,-.252],[x,.389,-.162],[x,.389,.214],[x,.018,.224]],.0158);
    for(const z of [-.135,.151]){
      const bolt=new T.Mesh(rivet,steel);bolt.name='seat-fastener';
      const height=.406+boards.seat.thickness/2+.007*(x/.274)**2+.006*((z-.024)/.2405)**2;
      bolt.position.set(x,height-.001,z);bolt.scale.set(.0145,.004,.0145);seat.add(bolt);
      const sleeve=new T.Mesh(ferrule,steel);
      sleeve.position.set(x,height-boards.seat.thickness-.004,z);seat.add(sleeve);
    }
    for(const y of [.759,.928]){
      const z=backDepth(x,y)+boards.back.thickness/2;
      const bolt=new T.Mesh(rivet,steel);bolt.name='backrest-fastener';
      bolt.position.set(x,y,z);
      bolt.rotation.set(Math.atan(backSlope),-Math.atan(2*backBow*x/(boards.back.width/2)**2),0);
      bolt.scale.set(.013,.013,.005);seat.add(bolt);
    }
  }
  feet(seat,cap,.225,-.277,.224,.018,.034);
  return seat;
}

// Folded channels form a fixed casing around the original moving tray. Its
// bottom is at .647, and its side walls stop at x ±.486 and z .316.
function stamping(points,depth,radius=.002){
  const shape=new T.Shape(points.map(([x,y])=>new T.Vector2(x,y)));
  return new T.ExtrudeGeometry(shape,{depth:depth-2*radius,bevelThickness:radius,bevelSize:radius,bevelSegments:1}).translate(0,0,radius);
}
function drawerCase(table,steel,paint){
  // Roll the visible lower corners into the carrier. Leave the lip
  // supporting the pan at .646, including the 2 mm stamping bevel.
  const section=[[.469,.638],[.491,.638],[.499,.640],[.505,.646],[.508,.653],
    [.508,.842],[.502,.842],[.502,.653],[.499,.647],[.492,.644],[.469,.644]];
  const runner=stamping(section,.694).translate(0,0,-.347);
  const mount=stamping([[.506,.806],[.521,.806],[.536,.818],[.536,.843],[.506,.843]],.478).translate(0,0,-.239);
  for(const sign of [-1,1]){
    const guide=new T.Mesh(runner,paint);
    guide.name='desk-drawer-guide';
    // The short chair reach sets the closed drawer 36 mm farther in.
    // Leave 2 mm to its lip at that stop on both rails.
    guide.position.z=.013;
    if(sign<0)guide.rotation.y=Math.PI;
    table.add(guide);
    // A folded mounting flange ties the runner into the round upper rail.
    const flange=new T.Mesh(mount,paint);
    if(sign<0)flange.rotation.y=Math.PI;
    table.add(flange);
  }
  const back=new T.Mesh(stamping([[-.5,.64],[.5,.64],[.504,.648],[.504,.841],[-.504,.841],[-.504,.648]],.012),paint);
  back.position.z=.360;back.name='desk-rear-apron';table.add(back);
  // The folded return under the rear panel closes the tray from below.
  const fold=new T.Mesh(new T.BoxGeometry(1.008,.009,.018),paint);
  fold.position.set(0,.644,.381);table.add(fold);
  // Each bent wire hook clears the sliding pan. A small rounded stop
  // seals the open end of the sweep.
  const tip=new T.SphereGeometry(.0063,6,3);
  for(const side of [-1,1]){
    const x=side*.515;
    const loop=tube(table,steel,[[side*.506,.778,0],[x,.698,0],[side*.549,.682,0],
      [side*.570,.716,0]],.006,3);
    loop.name='desk-side-hook';
    const stop=new T.Mesh(tip,steel);
    stop.position.set(side*.570,.716,0);table.add(stop);
  }
  const lip=new T.Mesh(stamping([[-.505,.820],[.505,.820],[.505,.845],[-.505,.845]],.038),paint);
  lip.position.z=-.38;lip.name='desk-upper-lip';table.add(lip);
}

// Reuse the finish's local metre coordinates after static baking. These
// contacts follow the drawer when it opens and the chair when inverted.
function contactFinish(material,code){
  const prepare=material.onBeforeCompile,key=material.customProgramCacheKey();
  material.onBeforeCompile=function(shader,renderer){
    prepare.call(this,shader,renderer);
    shader.fragmentShader=shader.fragmentShader.replace('#include <aomap_fragment>',`
      #include <aomap_fragment>
      {
        vec3 p=vSurfacePoint330;
        p.x=abs(p.x);
        float contact=1.;
        ${code}
        reflectedLight.indirectDiffuse*=contact;
        reflectedLight.indirectSpecular*=contact;
      }`);
  };
  material.customProgramCacheKey=()=>key+'-contact-'+material.name;
}

export function finishSchoolFurniture(body,drawer,chair,grain){
  const oak=new T.MeshStandardMaterial({color:grain?'#fff8e5':'#e3ad51',map:grain,roughness:.54,vertexColors:true});
  const steel=new T.MeshStandardMaterial({color:'#c7c8c4',metalness:.165,roughness:.52});
  const cap=new T.MeshStandardMaterial({color:'#4a4a46',roughness:.74});
  const tray=new T.MeshStandardMaterial({color:'#d2d4d2',metalness:.081,roughness:.62});
  oak.name='School-maple';steel.name='School-tubular-steel';cap.name='School-foot-caps';tray.name='School-drawer-enamel';
  surfaceDetail(oak,'oak',.48,1.23);
  surfaceDetail(steel,'steel',.54,.81);
  surfaceDetail(cap,'rubber');
  surfaceDetail(tray,'enamel',.8);
  contactFinish(tray,`
    if(p.z<-.385){
      vec2 mount=vec2(p.x-.104,p.y-.7325);
      float underPull=length(vec2(max(0.,p.x-.105),p.y-.722));
      contact-=.47*(1.-smoothstep(.003,.023,length(mount)));
      contact-=.23*(1.-smoothstep(0.,.038,underPull));
      contact-=.21*smoothstep(.778,.814,p.y);
      contact-=.13*smoothstep(.460,.496,p.x);
    }else{
      // The folded case picks up a warm edge under the maple and
      // occlusion where the sliding runner rolls under the drawer.
      contact-=.18*smoothstep(.788,.837,p.y);
      // The folded enamel rolls away from the reflected floor near
      // the bottom, where the pressed return starts facing down.
      contact-=.18*(1.-smoothstep(.647,.705,p.y));
      contact-=.08*smoothstep(.465,.50,p.x);
      contact-=.17*(1.-smoothstep(.0,.022,length(vec2(p.y-.78,p.z))));
    }
  `);
  contactFinish(steel,`
    if(p.x>.45){
      contact-=.19*smoothstep(.75,.845,p.y);
      contact-=.24*(1.-smoothstep(.0,.036,abs(abs(p.z)-.274)))*smoothstep(.60,.72,p.y);
    }else{
      contact-=.24*(1.-smoothstep(.0,.05,abs(p.y-.39)));
    }
    contact-=.42*(1.-smoothstep(.036,.088,p.y));
  `);
  contactFinish(oak,`
    if(p.y<.5){
      float screw=length(vec2(p.x-.225,abs(p.z-.008)-.143));
      contact-=.43*(1.-smoothstep(.008,.021,screw));
      contact-=.36*(1.-smoothstep(.003,.039,abs(p.x-.225)))*(1.-smoothstep(.398,.415,p.y));
    }else if(p.z<-.22 && p.z>-.39 && abs(vSurfaceAxes330.z)>.7){
      float screw=length(vec2(p.x-.225,abs(p.y-.8435)-.0845));
      contact-=.41*(1.-smoothstep(.007,.022,screw));
      float rail=min(abs(p.x-.249),abs(abs(p.y-.8425)-.1185));
      contact-=.32*(1.-smoothstep(.002,.040,rail))*step(vSurfaceAxes330.z,0.);
    }
  `);
  const table=new T.Group(),seat=makeSchoolChair(oak,steel,cap);
  table.name=body.name;seat.name=chair.name;
  table.add(plywood('top',oak));
  // Bent legs leave the drawer runners at their original spacing but
  // land just inside the corners, so facing pairs have adjacent feet.
  // The contact atlas in classroom-daylight88 uses the same footprint.
  for(const side of [-1,1]){
    const foot=side*.563,rail=side*.532;
    tube(table,steel,[[foot,.018,-.394],[rail,.822,-.256],
      [rail,.822,.256],[foot,.018,.394]],.0168);
  }
  feet(table,cap,.563,-.394,.394,.0215,.046);
  drawerCase(table,steel,tray);
  drawer.traverse(o=>{
    if(!o.isMesh)return;
    if(o.material?.name==='TrayInteriorPaint')o.material=tray;
    // Keep the supplied inner pan, inventory floor and sliding transform.
    // Re-form the bowed scan of the front and its stretched handle as two
    // pressed parts. The square U grip leaves an actual opening for fingers.
    if(o.material?.name==='TripoFurnitureOriginalPBR'){
      o.geometry=stamping([[-.478,.648],[.478,.648],[.496,.656],[.504,.674],[.504,.804],
        [.498,.810],[-.498,.810],[-.504,.804],[-.504,.674],[-.496,.656]],.020,.004).translate(0,0,-.392);
      o.material=tray;
    }else if(o.material?.name==='DrawerHandleRubber'){
      o.geometry=stamping([[-.112,.389],[-.112,.42],[-.110,.425],[-.104,.428],
        [.104,.428],[.110,.425],[.112,.42],[.112,.389],[.097,.389],[.097,.406],
        [.091,.412],[-.091,.412],[-.097,.406],[-.097,.389]],.019,.003)
        .rotateX(-Math.PI/2).translate(0,.723,0);
      o.material=cap;
    }
  });
  for(const root of [table,seat,drawer])root.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=true;});
  return {body:table,drawer,chair:seat,source:'tripo-furniture-v2',drawerFloor:.659};
}

