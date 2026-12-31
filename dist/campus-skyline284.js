import * as T from './vendor/three.module.js';

// Sight lines only. Distances and storey heights are visual estimates, not
// changes to the floor plans, the shadow atlas or any walkable surface.
// [x, z, width, depth, height above grade, facade type]
const TAN=0, SILVER=1, SCHOOL=2, IVORY=3, BLUE=4, GALLERY=5, STAIR=6, RIBBON=7, SLIM=8;

export function fieldBlocks({bounds:b,track:t}){
 // Looking down the straight: the shorter return appears behind the
 // tower. Moving to the vending side opens the gap between the two.
 const right=t.cx-b.width*.573;
 return [
  [right,b.maxZ+19.6,11.34,10.71,35.5,TAN],
  [right+9.85,b.maxZ+32.5,10.1,9.52,15.78,RIBBON],
  // Across the side rail, a wide continuous window band and a separate
  // narrow stack. Keep a patch of open sky over the kiosks.
  [b.minX-21.9,t.cz+17.51,15.7,19.65,22.89,RIBBON],
  [b.minX-36.6,t.cz+26.02,10.25,10.8,12.98,SILVER],
  [b.minX-24.9,t.cz-9.23,9.61,9.87,31.26,SLIM],
  [b.minX-34.24,t.cz-12.12,6.2,9.78,15.53,BLUE],
  // Opposite end: the short blue bay overlaps its silver return in
  // projection, with open sky between them and the clerestory.
  [b.maxX-1.3,b.minZ-9.9,21.9,12.84,29.69,IVORY],
  [t.cx-5.5,b.minZ-22.63,17.48,9.73,15.41,RIBBON],
  [t.cx-13.47,b.minZ-12.91,7.52,8.21,15.77,BLUE],
  [b.maxX+26.3,t.cz-16.2,13.1,9.4,10.14,SILVER],
  // The office still has its own view under the roofline.
  [b.maxX+18.72,Math.min(-38,b.minZ+3.2,t.cz-26.8),16.5,8.1,5.87,GALLERY]
 ];
}
export const courtyardBlocks=[
 [-15.4,32.8,9.7,7.4,8.3,2],[-29.6,24.4,10.1,6.8,13.6,1],
 [-23.4,-27.1,9.5,6.9,12.1,0],[-9.5,-34.3,9.5,6.4,9.1,1]
];

// Projecting returns on the nearest buildings. Keep the gaps between blocks
// open so the inner and outer rows move against one another when walking.
const schoolBlocks=[
 [-38.02,14.75,11.07,12.94,13.16,SCHOOL],[-41.92,-1.41,8.26,7.22,15.3,STAIR],
 [-50.84,9.85,6.25,18.63,9.26,GALLERY],[-51.85,-14.04,7,25.62,10.22,GALLERY],
 [-32.3,-29,6.5,15.2,11.2,SILVER],
 [33.94,12.68,8.26,15.28,14.56,SCHOOL],[37.18,-13.24,8.14,19.8,11.83,GALLERY],
 [46.94,2.7,8.47,13.6,16.1,SILVER],[6.4,33.1,24,7.8,11.7,GALLERY],
 [22.4,-39.58,17.2,7.18,13.63,SCHOOL],[1.96,-43.35,15.37,7.5,9.92,GALLERY]
];
const palettes=['#b9986f','#c7c6bb','#afa995','#e5e1be','#c8baae','#787e71','#a8a28f','#d4d2c2','#ccbcaa'].map(c=>new T.Color(c));

function shellGeometry(blocks,field=false){
 const position=[],uv=[],color=[],normal=[],indices=[],facade=[];
 function quad(a,b,c,d,tint,columns=0,rows=0,style=-1){
  const start=position.length/3;
  const u=new T.Vector3().subVectors(b,a),v=new T.Vector3().subVectors(d,a);
  const n=u.cross(v).normalize();
  for(const point of [a,b,c,d]){
   position.push(point.x,point.y,point.z);
   normal.push(n.x,n.y,n.z);color.push(tint.r,tint.g,tint.b);facade.push(style);
  }
  if(columns)uv.push(0,0,columns,0,columns,rows,0,rows);
  else uv.push(-1,-1,-1,-1,-1,-1,-1,-1);
  indices.push(start,start+1,start+2,start,start+2,start+3);
 }
 for(const [x,z,w,d,h,style] of blocks){
  const paint=palettes[style],rim=paint.clone().multiplyScalar(1.09);
  const shade=paint.clone().multiplyScalar(.48),base=paint.clone().multiplyScalar(.40);
  const apartment=field&&(style===TAN||style===SLIM);
  const arcade=field&&style===IVORY;
  const bottom=.32,roof=h-(apartment ? .62 : .24);
  const rows=Math.max(4,Math.round((roof-bottom)/[apartment?2.01:1.65,1.84,1.96,3.37,1.89,1.95,1.86,2.23,1.98][style]));
  // A roof and a raised rim are visible from upper classrooms.
  const deck=(a,b,y)=>new T.Vector3(x+a,y,z+b);
  const halfX=w/2+.08,halfZ=d/2+.08;
  quad(deck(-halfX,halfZ,h),deck(halfX,halfZ,h),deck(halfX,-halfZ,h),deck(-halfX,-halfZ,h),new T.Color('#c2bbab'));
  // A recessed stair head and two narrow coping bands on the warm tower.
  if(apartment||arcade||style===BLUE){
   const crown=(x0,z0,x1,z1,y0,y1)=>{
    const a=deck(x0,z0,y1),b=deck(x1,z0,y1),c=deck(x1,z1,y1),d=deck(x0,z1,y1);
    quad(d,c,b,a,rim);
    for(const [p,q] of [[a,d],[d,c],[c,b],[b,a]])quad(p.clone().setY(y0),q.clone().setY(y0),q,p,paint);
   };
   if(arcade){
    crown(-.29*w,-.35*d,.25*w,.31*d,h,h+1.32);
    crown(-.31*w,-.366*d,.27*w,.326*d,h+1.32,h+1.59);
    crown(-w*.5-.48,-d*.5-.48,w*.5+.48,d*.5+.48,h-.19,h+.12);
   }else{
    crown(-w*.15,-d*.23,w*.22,d*.14,h,h+.91);
    crown(-w*.163,-d*.243,w*.233,d*.153,h+.91,h+1.04);
   }
  }
  for(const [nx,nz,width,depth] of [[0,1,w,d],[1,0,d,w],[0,-1,w,d],[-1,0,d,w]]){
   const at=(u,y,f=0)=>new T.Vector3(x+nx*(depth/2+f)+nz*u,y,z+nz*(depth/2+f)-nx*u);
   const face=(a,b,y0,y1,f,tint,cols=0)=>quad(at(a,y0,f),at(b,y0,f),at(b,y1,f),at(a,y1,f),tint,cols,rows,cols?style:-1);
   const edge=width/2;
   face(-edge-.08,edge+.08,roof,h,.08,rim);
   quad(at(-edge-.08,roof,.08),at(-edge,roof,-.22),at(edge,roof,-.22),at(edge+.08,roof,.08),shade);
   if(apartment){
    face(-edge-.105,edge+.105,roof,roof+.106,.105,base);
    face(-edge-.105,edge+.105,h-.099,h,.105,rim);
   }
   face(-edge,edge,-.8,bottom,0,base);
   quad(at(-edge,bottom),at(edge,bottom),at(edge,bottom,-.22),at(-edge,bottom,-.22),shade);
   const bays=Math.max(2,Math.round(width/[2.91,4.6,4.35,3.11,2.32,5.8,2.83,4.78,3.04][style])),stride=width/bays;
   if(arcade){
    const lintel=h*.742;
    // The deep strips terminate in arches. A second, much shallower row
    // of small lights and a projecting ledge sit below the roof cap.
    for(let i=0;i<bays;i++){
     const l=-edge+i*stride,r=l+stride,a=l+stride*.205,b=r-stride*.205;
     face(l,a,bottom,lintel,0,paint);
     face(b,r,bottom,lintel,0,paint);
     quad(at(a,bottom),at(a,bottom,-.28),at(a,lintel,-.28),at(a,lintel),shade);
     quad(at(b,bottom,-.28),at(b,bottom),at(b,lintel),at(b,lintel,-.28),shade);
     quad(at(a,bottom,-.28),at(b,bottom,-.28),at(b,lintel,-.28),at(a,lintel,-.28),paint,1,6,IVORY);
     quad(at(l,lintel),at(r,lintel),at(r,roof),at(l,roof),paint,1,1,9);
    }
    face(-edge-.16,edge+.16,roof-.57,roof-.31,.16,shade);
    face(-edge-.31,edge+.31,roof-.31,roof,.31,rim);
    quad(at(-edge-.31,roof-.31,.31),at(-edge,roof-.31),at(edge,roof-.31),at(edge+.31,roof-.31,.31),base);
    continue;
   }
   for(let i=0;i<bays;i++){
    const left=-edge+i*stride,right=left+stride;
    const stair=i===0&&(style===SILVER||style===SLIM||(style===TAN&&(nx!==0||apartment)));
    if(stair){
     face(left,right,bottom,roof,0,paint);
     for(let j=1;j<rows;j++){
      const y=bottom+j*(roof-bottom)/rows;
      face(left,right,y-.034,y+.034,.012,shade);
     }
     continue;
    }
    const pier=[.125,.125,.11,.51,.22,.105,.125,.098,.148][style];
    const a=left+(style===SCHOOL&&i===0?.35:style===STAIR&&i===1?stride*.35:pier),b=right-pier;
    const offset=apartment?(i===1?-.63:-.24):(i%2===0?-.098:-.18);
    face(left,a,bottom,roof,0,paint);
    if(apartment&&i===1)face(left-.079,left+.103,bottom,roof,.026,base);
    if(apartment&&i>1)face(left-.056,left+.056,bottom,roof,.024,shade);
    face(b,right,bottom,roof,0,paint);
    quad(at(a,bottom,0),at(a,bottom,offset),at(a,roof,offset),at(a,roof,0),shade);
    quad(at(b,bottom,offset),at(b,bottom,0),at(b,roof,0),at(b,roof,offset),shade);
    face(a,b,bottom,roof,offset,paint,[2,3,2,1,1,3,2,1,2][style]);
   }
   // Broad continuous floor bands, including their undersides. The bands
   // turn the corner and do not stop at each mullion.
   if(style===SCHOOL||style===GALLERY||style===SILVER||style===RIBBON)for(let j=0;j<rows;j++){
    const y=bottom+j*(roof-bottom)/rows;
    const cap=style===GALLERY ? .22 : .35;
    face(-edge-.04,edge+.04,y,y+cap,.04,paint);
    face(-edge-.04,edge+.04,y+cap,y+cap+.087,.04,base);
    quad(at(-edge-.04,y,.04),at(-edge,y,-.20),at(edge,y,-.20),at(edge+.04,y,.04),shade);
    quad(at(-edge-.04,y+cap+.087,.04),at(edge+.04,y+cap+.087,.04),at(edge,y+cap+.087,-.20),at(-edge,y+cap+.087,-.20),rim);
   }
  }
 }
 const geometry=new T.BufferGeometry();
 for(const [name,values,stride] of [['position',position,3],['color',color,3],['normal',normal,3],['uv',uv,2],['facade',facade,1]]){
  geometry.setAttribute(name,new T.Float32BufferAttribute(values,stride));
 }
 geometry.setIndex(indices);geometry.computeBoundingBox();geometry.computeBoundingSphere();
 return geometry;
}

// The glass and the frame are filtered together. A bay remains a band of
// windows when the mullions have become smaller than one screen pixel.
const baySurface=`
 #include <color_fragment>
 vec2 pixel284=max(fwidth(bay284),vec2(.0001));
 vec2 cell284=fract(bay284),edge284=min(cell284,1.-cell284);
 vec2 pane284=vec2(.047,.072),frame284=vec2(.031,.034);
 float panes284=2.,rail284=.62;
 vec3 glass284=vec3(.042,.123,.063);
 vec3 iron284=vec3(.014,.019,.015);
 float bond284=1.;
 if(style284>0.5 && style284<1.5){
  glass284=vec3(.142,.307,.274);
  pane284=vec2(.028,.162);
 }else if(style284>1.5 && style284<2.5){
  glass284=vec3(.076,.341,.272);
  pane284=vec2(.016,.213);panes284=3.;
  frame284=vec2(.023,.046);
  iron284=vec3(.016,.048,.047);rail284=.673;
 }else if(style284>2.5 && style284<3.5){
  // Tall near-black strips between ivory piers.
  pane284=vec2(.0,.018);frame284=vec2(.046,.155);
  glass284=vec3(.193,.337,.36);panes284=3.;
 }else if(style284>3.5 && style284<4.5){
  pane284=vec2(.012,.009);frame284=vec2(.029,.043);
  glass284=vec3(.028,.073,.153);
 }else if(style284>7.5){
  glass284=vec3(.056,.179,.132);
  pane284=vec2(.045,.098);panes284=2.;rail284=.61;
  iron284=vec3(.025,.033,.032);
 }else if(style284>6.5){
  glass284=vec3(.204,.497,.426);
  pane284=vec2(.011,.136);panes284=3.;rail284=.72;
  iron284=vec3(.176,.212,.196);
  frame284=vec2(.020,.029);
 }else if(style284>5.5){
  glass284=vec3(.049,.295,.237);
  pane284=vec2(.0,.076);frame284=vec2(.063,.049);rail284=.59;
 }else if(style284>4.5){
  glass284=vec3(.023,.227,.182);
  pane284=vec2(.019,.142);panes284=3.;rail284=.69;
 }
 vec2 width284=pixel284*.55;
 vec2 trim284=smoothstep(pane284-width284,pane284+width284,edge284);
 vec2 inset284=smoothstep(pane284+frame284-width284,pane284+frame284+width284,edge284);
 float v284=abs(fract(cell284.x*panes284+.5)-.5)/panes284;
 float mullion284=(style284>2.5&&style284<3.5)?.026:style284>2.5?.032:.020;
 float bars284=smoothstep(mullion284-width284.x,mullion284+width284.x,v284)
              *smoothstep(mullion284-width284.y,mullion284+width284.y,abs(cell284.y-rail284));
 float light284=fract(dot(floor(bay284),vec2(.275,.46)));
 glass284*=.70+.14*light284+.09*cell284.y;
 vec3 paneColor284=mix(iron284,glass284,bars284*inset284.x*inset284.y);
 vec3 concrete284=diffuseColor.rgb;
 if(style284<.5||(style284>1.5&&style284<2.5))bond284=1.-.5*(1.-smoothstep(.014-width284.y,.014+width284.y,edge284.y));
 vec3 elevation284=mix(concrete284*bond284,paneColor284,trim284.x*trim284.y);
 float detail284=1.-smoothstep(.21,.78,max(pixel284.x,pixel284.y));
 vec3 average284=mix(glass284*.8,concrete284,clamp(2.*(pane284.x+pane284.y),0.,.6));
 if(style284>8.5){
  // Unit UVs above each pier. The radius is expressed in bay widths
  // so the capping arches read the same on front and return elevations.
  vec2 p=vec2(abs(bay284.x-.5),bay284.y);
  float px=clamp(.60*max(pixel284.x,pixel284.y*2.52),.001,.2);
  vec2 arch=vec2(p.x,max(p.y-.061,0.)*2.52);
  float shade=1.-smoothstep(.50-px,.50+px,length(arch));
  float slot=1.-smoothstep(.295-px,.295+px,length(arch));
  float vent=max(p.x-.148,abs(p.y-.785)*2.52-.15);
  float window=max(p.x-.216,abs(p.y-.506)*2.52-.28);
  vec3 trim=mix(concrete284,concrete284*.48,shade);
  trim=mix(trim,vec3(.345,.449,.45),max(slot,1.-smoothstep(-px,px,window)));
  diffuseColor.rgb=mix(trim,vec3(.048,.061,.05),1.-smoothstep(-px,px,vent));
 }else if(style284>-.5)diffuseColor.rgb=mix(average284,elevation284,detail284);
`;

function exteriorMaterial({buildings=false,courtyard=true,planting=false,sun={day:{value:1}},name}){
 // Independent of the deep, short-range classroom fog. Use the actual
 // view-space position for attenuation, also for batches on mobile.
 const surface=new T.MeshLambertMaterial({vertexColors:true,fog:false,toneMapped:false});
 surface.name=name;
 surface.customProgramCacheKey=()=> 'campus-exterior-430-'+Number(buildings)+'-'+Number(courtyard)+'-'+Number(planting);
 surface.onBeforeCompile=shader=>{
  if(shader.uniforms){
   shader.uniforms.campusSun428=sun.day;
   shader.uniforms.campusHorizon428=sun.horizon||{value:new T.Color('#c0dad7')};
  }
  const varying='varying vec2 bay284; varying float style284;\n';
  if(buildings)shader.vertexShader='attribute float facade;\n'+varying+shader.vertexShader.replace('#include <begin_vertex>',
   '#include <begin_vertex>\n bay284=uv;style284=facade;');
  shader.fragmentShader='uniform float campusSun428; uniform vec3 campusHorizon428;\n'+(buildings?varying:'')+shader.fragmentShader;
  if(buildings)shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',baySurface);
  shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
   float distance428=length(vViewPosition);
   vec3 paint428=diffuseColor.rgb;
   `+(buildings?`
    vec3 worldNormal428=normal*mat3(viewMatrix);
    float side428=clamp(dot(worldNormal428,vec3(.66,1.,-.77))*.5+.5,0.,1.);
    paint428*=mix(vec3(.5,.535,.58),vec3(.976,1.,1.014),side428);
   `:planting?`
    // A quiet darker edge keeps the crowns distinct against the sky.
    float edge428=abs(dot(normal,normalize(vViewPosition)));
    paint428*=.46+.54*smoothstep(.0,.36,edge428);
   `:'')+(courtyard?`
    float air428=.037*smoothstep(21.,45.,distance428)+.963*smoothstep(49.,72.,distance428);
    vec3 sky428=campusHorizon428;
    if(sky428.r>sky428.g)paint428*=vec3(1.,.755,.57);
   `:`
    float air428=.118*smoothstep(17.,107.,distance428)+.882*smoothstep(112.,165.,distance428);
    vec3 sky428=vec3(.69,.89,.88);
    if(style284>1.5&&style284<2.5)paint428.g*=.73;
    if(style284>6.5)paint428*=vec3(1.065,1.15,1.179);
    if(style284<.5)paint428*=vec3(.95,.929,.88);
   `)+`
   vec3 day428=mix(paint428,sky428,air428);
   // A powered office at night must not illuminate the entire campus.
   vec3 dark428=min(outgoingLight,paint428*vec3(.021,.034,.073));
   outgoingLight=mix(dark428,day428,campusSun428);
   #include <opaque_fragment>`);
 };
 return surface;
}

export function createCampusSkyline(blocks,{courtyard=false,sun}={}){
 const material=exteriorMaterial({buildings:true,courtyard,sun,name:courtyard?'courtyard-stone-and-glass':'field-stone-and-glass'});
 const mesh=new T.Mesh(shellGeometry(blocks,!courtyard),material);
 mesh.name=courtyard?'courtyard-residences':'playground-residences';
 mesh.castShadow=false;mesh.receiveShadow=false;
 return mesh;
}


// Painted ground only. The thin white lines share the pavement's depth and
// sample footprint, so they don't flicker at a grazing angle. The track here
// is a distant straight seen from upstairs, not a second playable field.
const pavementFunctions=`
 varying vec2 yard428;
 float rect428(vec2 q,vec2 size){
  vec2 edge=abs(q)-size;
  return max(edge.x,edge.y);
 }
 float ink428(float d,float px){return 1.-smoothstep(-px,px,d);}
 float stroke428(float d,float width,float px){
  return ink428(abs(d)-width,px)*min(1.,width*1.6/px);
 }
`;
const pavement=`
 #include <color_fragment>
 vec2 p=yard428;
 vec2 footprint=max(vec2(.001),fwidth(p));
 float aa=clamp(.46*max(footprint.x,footprint.y),.003,.32);
 vec3 path=vec3(.796,.76,.68);
 vec3 line=vec3(1.,.963,.812);
 vec3 concrete=vec3(.436,.439,.392);
 vec2 joint=abs(fract(p*.42)-.5);
 path*=1.-.061*stroke428(min(joint.x,joint.y),.012,aa*.42);
 // Service walks between each building and the courts.
 float paths=min(min(abs(p.x+33.65)-.84,abs(p.x-27.6)-1.04),abs(p.y+20.5)-.86);
 paths=min(paths,max(abs(p.y+6.64)-.82,-p.x-41.6));
 vec3 yard=mix(path,concrete,ink428(paths,aa));
 // Infield and side line beyond the classroom sill.
 vec2 grass=p-vec2(-10.72,7.35);
 vec2 bend=vec2(grass.x,max(abs(grass.y)-8.9,0.));
 float pitch=length(bend)-10.;
 vec3 green=mix(vec3(.303,.333,.054),vec3(.325,.358,.056),smoothstep(-.02,.02,sin(p.y*.87)));
 float sideline=abs(rect428(grass,vec2(8.43,13.4)));
 sideline=min(sideline,max(abs(grass.y),abs(grass.x)-8.43));
 sideline=min(sideline,abs(length(grass)-3.62));
 green=mix(green,line,.87*stroke428(sideline,.041,aa));
 yard=mix(yard,green,ink428(pitch,aa));
 float lane=pitch-1.52;
 float stripe=abs(fract(lane/.76+.5)-.5)*.76;
 vec3 brick=mix(vec3(.595,.121,.061),line,.87*stroke428(stripe,.026,.55*footprint.x));
 yard=mix(yard,brick,ink428(abs(lane)-1.535,aa));
 // Ochre basketball court with key, semicircles, centre ring and bounds.
 vec2 sand=p-vec2(-27.86,2.96);
 vec2 key=vec2(sand.x,abs(sand.y)-6.05);
 float d=abs(rect428(sand,vec2(3.58,8.29)));
 d=min(d,abs(rect428(key-vec2(0.,1.035),vec2(1.03,1.035))));
 d=min(d,abs(length(key)-1.03));
 d=min(d,max(abs(sand.y),abs(sand.x)-3.58));
 d=min(d,abs(length(sand)-1.07));
 vec3 sport=mix(vec3(.59,.439,.321),line,.84*stroke428(d,.043,aa));
 yard=mix(yard,sport,ink428(rect428(sand,vec2(4.02,8.9)),aa));
 // Walls intercept sun in strips. Contact and projection are on this
 // plane so court lines pass through the same shade as the paving.
 vec2 w=p+vec2(0.,p.x*.28);
 float shade=min(rect428(w-vec2(-35.8,-12.75),vec2(5.,3.98)),rect428(w-vec2(-35.8,4.1),vec2(4.96,6.26)));
 shade=min(shade,rect428(w-vec2(32.6,-3.25),vec2(6.1,10.1)));
 shade=min(shade,rect428(w-vec2(31.,20.08),vec2(5.,7.9)));
 shade=min(shade,rect428(p-vec2(1.,0.),vec2(12.5,16.2)));
 yard=mix(yard,yard*vec3(.68,.71,.72),ink428(shade,aa+.06));
 diffuseColor.rgb*=yard;
`;
function createCourt(sun){
 const geometry=new T.PlaneGeometry(154,154).rotateX(-Math.PI/2);
 const material=exteriorMaterial({sun,name:'campus-court-paving'});
 material.vertexColors=false;
 const shade=material.onBeforeCompile;
 material.onBeforeCompile=shader=>{
  shade(shader);
  shader.vertexShader='varying vec2 yard428;\n'+shader.vertexShader.replace('#include <begin_vertex>',
   '#include <begin_vertex>\nyard428=position.xz;');
  shader.fragmentShader=pavementFunctions+shader.fragmentShader.replace('#include <color_fragment>',pavement);
 };
 material.customProgramCacheKey=()=> 'campus-sports-court-428';
 const court=new T.Mesh(geometry,material);
 court.name='courtyard-sports-ground';
 return court;
}


// Rounded crowns and narrow evergreens, planted in groups, not equidistant
// along the sill. All parts are opaque, including the shrubs at the base.
function plantCourt({bakeStatic,material,sites}){
 const garden=new T.Group();garden.name='courtyard-planting';
 const twig=new T.CylinderGeometry(.057,.115,1,6),leaf=new T.IcosahedronGeometry(1,1);
 const bed=new T.BoxGeometry(),oval=new T.CircleGeometry(1,14).rotateX(-Math.PI/2);
 sites??=[[-37.43,5.37,4.14],[-32.46,-11.7,3.51],[-30.5,-18.9,4.4],
  [24.5,-4.5,3.62],[22.4,4.8,4.23],[26.5,14.4,3.9],[11.95,-28.5,3.24],[20.7,-29.5,3.94]];
 for(const [i,[x,z,h]] of sites.entries()){
  const position=[],color=[],normal=[],indices=[];
  function add(g,center,size,hex,lean=0){
   const p=g.attributes.position,n=g.attributes.normal,offset=position.length/3;
   const tint=new T.Color(hex),c=Math.cos(lean),s=Math.sin(lean);
   for(let k=0;k<p.count;k++){
    const u=p.getX(k)*size[0],v=p.getY(k)*size[1],w=p.getZ(k)*size[2];
    const nx=n.getX(k),ny=n.getY(k),nz=n.getZ(k);
    position.push(center[0]+u*c-v*s,center[1]+u*s+v*c,center[2]+w);
    normal.push(nx*c-ny*s,nx*s+ny*c,nz);
    const lit=g===leaf ? .78+.18*ny+.077*nx-.038*nz : g===oval ? 1 : .69+.29*ny+.14*nx;
    color.push(tint.r*lit,tint.g*lit,tint.b*lit);
   }
   for(let k=0;k<(g.index?.count??p.count);k++)indices.push(offset+(g.index?g.index.getX(k):k));
  }
  add(bed,[0,.043,0],[2.9,.086,2.24],'#ded7c1');
  add(bed,[0,.091,0],[2.67,.043,2.01],'#8da037');
  add(oval,[1.44,.018,-.57],[1.57,1,1.09],'#bdb9a4');
  add(twig,[0,.30*h,0],[1.35,h*.59,1.38],'#8a6040');
  for(const sign of [-1,1])add(twig,[sign*.31,.46*h,0],[.68,.99,1.04],'#916341',-sign*.76);
  if(i%3===2){
   add(leaf,[0,.68*h,0],[.91,h*.46,.85],'#99af29');
  }else{
   add(leaf,[0,.71*h,0],[1.04,h*.333,.99],i%2?'#9db737':'#99ad0c');
   for(let j=0;j<4;j++){
    const a=i*.88+j*1.6;
    add(leaf,[.72*Math.cos(a),(.615+.055*Math.sin(a))*h,.62*Math.sin(a)],[.74,.78,.77],
      ['#98ad13','#93ae19','#92a614','#92a909'][j]);
   }
  }
  if(i===0&&sites.length>2){
   add(leaf,[-.57,2.21,-2.11],[.87,1.23,.81],'#91a914');
   add(leaf,[-.22,2.74,1.58],[.71,1.64,.9],'#6c8e17');
  }
  if(i%2===0){
   for(const sign of [-1,1])add(leaf,[.13,1.77+sign*.3,sign*1.32],[.5,1.77+sign*.3,.56],'#758c09',sign*.17);
   for(let j=0;j<5;j++)add(leaf,[.77,.30,-1.55+j*.78],[.78,.44+(j%3)*.127,.68],j%2?'#6a8a0c':'#92aa0e');
  }
  const geometry=new T.BufferGeometry();
  for(const [name,values] of [['position',position],['normal',normal],['color',color]])geometry.setAttribute(name,new T.Float32BufferAttribute(values,3));
  geometry.setIndex(indices);geometry.computeBoundingBox();
  const tree=new T.Mesh(geometry,material);
  tree.position.set(x,0,z);tree.name='courtyard-branched-tree';garden.add(tree);
 }
 leaf.dispose();twig.dispose();oval.dispose();bed.dispose();
 if(!bakeStatic)return garden;
 const originals=garden.children.slice();
 bakeStatic(garden);
 for(const tree of originals)if(!tree.parent)tree.geometry.dispose();
 return garden;
}

// The ground-floor office in the sports map looks past the same planting
// as the upper floors. Keep it outside the office and the playing field.
export function fieldVerge({bounds}){
 const x=bounds.maxX,z=Math.min(-27,bounds.minZ+13.6);
 const material=exteriorMaterial({planting:true,name:'field-office-verge'});
 const strip=plantCourt({material,sites:[[x+4.32,z,3.48],[x+13.5,z-2.5,4.12]]});
 strip.name='field-window-planting';strip.position.y=-.079;
 return strip;
}

// One lazy texture per game scene, including after changing floors. A pending
// or failed image leaves the sky colour supplied by the renderer untouched.
export function createPanoramaBinding(own,loader){
 let panorama=null,ready=false;
 const waiting=new Set();
 return material=>{
  material.visible=false;
  if(!loader&&typeof document==='undefined')return;
  if(!panorama){
   const url=new URL('./assets/materials/outing-sky119.webp',import.meta.url);
   panorama=(loader||new T.TextureLoader()).load(url.href,()=>{
    ready=true;
    for(const sky of waiting){sky.map=panorama;sky.visible=true;}
    waiting.clear();
   },undefined,()=>{
    // Retain the few sky materials. A later map can retry the shared
    // request and restore every view, including the map that failed.
    panorama=null;
   });
   panorama.colorSpace=T.SRGBColorSpace;panorama.wrapS=T.RepeatWrapping;
   own(panorama);
  }
  material.map=panorama;
  if(ready)material.visible=true;
  else waiting.add(material);
 };
}

// A background ray depends on orientation only. Moving across the track
// or changing decks shouldn't move a cloud against the viewing direction.
export function anchorPanorama(shader){
 // One turn samples the full outing panorama. Its two outer columns
 // match better than a wide overlap, so feather just the edge texels.
 const cap='varying vec2 skyCap;\n';
 shader.vertexShader=cap+shader.vertexShader.replace('#include <uv_vertex>',`
  #include <uv_vertex>
  #ifdef USE_MAP
   skyCap=normalize(position).xz;
   float latitude=uv.y-.5;
   vMapUv=vec2(uv.x+.084, .5+latitude*(1.+.48*(1.-abs(latitude)*2.)));
  #endif`).replace('#include <project_vertex>',`
  vec4 mvPosition=vec4(mat3(viewMatrix)*transformed,1.);
  gl_Position=projectionMatrix*mvPosition;
  gl_Position.z=gl_Position.w;`);
 shader.fragmentShader=cap+`
 // A gap between two bands of the outing sky, in source pixels.
 float cloudBoundary(float x){
  return 249.-17.*smoothstep(879.,923.,x)*(1.-smoothstep(997.,1040.,x));
 }
 `+shader.fragmentShader.replace('#include <map_fragment>',`
  #ifdef USE_MAP
   vec4 skySample=texture2D(map,vMapUv);
   float seam=abs(fract(vMapUv.x+.5)-.5);
   float texel=1./float(textureSize(map,0).x);
   vec2 dx=dFdx(vMapUv),dy=dFdy(vMapUv);
   if(seam<texel*3.){
    vec2 edge=vec2(texel,0.);
    vec4 average=.5*(textureGrad(map,vMapUv-edge,dx,dy)+textureGrad(map,vMapUv+edge,dx,dy));
    skySample=mix(average,skySample,smoothstep(0.,texel*3.,seam));
   }
   // The band above the broken clouds is continuous. Folding it over
   // the pole would make a ring. Use three isolated groups from the
   // same 2048x1024 painting on a tangent plane instead. All sampling
   // coordinates are normalized so smaller mip levels work as well.
   vec2 sheet=vec2(2048.,1024.);
   vec2 plane=mat2(.8,.6,-.6,.8)*skyCap*vec2(461.,-406.);
   vec2 capScale=vec2(1.,-1.)/sheet;
   vec2 capDx=dFdx(plane)*capScale,capDy=dFdy(plane)*capScale;
   if(vMapUv.y>.748){
    vec3 blue=vec3(0.,.4678,.7758);
    float column=fract(vMapUv.x)*sheet.x;
    float fade=smoothstep(-3.,3.,cloudBoundary(column)-(1.-vMapUv.y)*sheet.y);
    vec3 zenith=blue;
    // Each rectangle ends in clear blue between cloud groups.
    vec2 pt=plane,centre=vec2(1097.,289.),limit=vec2(245.,58.);
    if(plane.y<-67.){
     pt+=vec2(85.,155.);
     centre=vec2(718.,332.);limit=vec2(133.,81.);
    }else if(plane.y>68.){
     pt-=vec2(54.,143.);
     centre=vec2(1576.,292.);limit=vec2(210.,48.);
    }
    vec2 margin=limit-abs(pt);
    margin.y=min(margin.y,centre.y+pt.y-cloudBoundary(centre.x+pt.x));
    if(min(margin.x,margin.y)>0.){
     vec2 uvCap=vec2(0.,1.)+(centre+pt)*capScale;
     vec3 sampleCap=textureGrad(map,uvCap,capDx,capDy).rgb;
     float alpha=smoothstep(0.,6.,min(margin.x,margin.y));
     zenith=mix(blue,sampleCap,alpha);
    }
    skySample.rgb=mix(skySample.rgb,zenith,fade);
   }
   diffuseColor*=skySample;
  #endif`);
}

function createCloudLayer(horizon){
 const mat=new T.MeshBasicMaterial({side:T.BackSide,transparent:true,depthWrite:false,fog:false,toneMapped:false});
 mat.name='campus-day-clouds';mat.visible=false;
 mat.onBeforeCompile=shader=>{
  shader.uniforms.skyTint428=horizon;
  shader.fragmentShader='uniform vec3 skyTint428;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
   #include <map_fragment>
   #ifdef USE_MAP
    float altitude=max(0.,vMapUv.y-.5);
    float dusk=step(skyTint428.g,skyTint428.r);
    float clear=smoothstep(.05,.52,diffuseColor.g-diffuseColor.r);
    vec3 high=mix(diffuseColor.rgb,vec3(.056,.76,.78),clear*.43);
    vec3 warm=mix(vec3(.68,.34,.265),vec3(1.,.77,.565),1.-clear);
    diffuseColor.rgb=mix(high,warm,dusk);
    diffuseColor.a=smoothstep(.003,.070,altitude)*(.91-.27*clear)*(1.-.39*dusk);
   #endif`);
  anchorPanorama(shader);
 };
 const clouds=new T.Mesh(new T.SphereGeometry(1,48,24),mat);
 clouds.name='courtyard-clouds';clouds.frustumCulled=false;
 clouds.renderOrder=-100;clouds.raycast=()=>{};
 return clouds;
}


// The classroom and the sports ground are never duplicated as playable maps.
// Move only the exterior parent as floors change. Foliage, paths, buildings
// and their shadows stay registered, including on the return elevator trip.
export function createWindowCampus({room,assets,materials,bakeStatic}){
 const root=new T.Group(),school=new T.Group();
 const bindSky=createPanoramaBinding(t=>assets.add(t));
 const sun={day:{value:1},horizon:{value:new T.Color('#c0dad7')}};
 root.name='courtyard-exterior';school.name='courtyard-school-wings';
 const clouds=createCloudLayer(sun.horizon);
 const court=createCourt(sun);
 const leaves=exteriorMaterial({sun,planting:true,name:'courtyard-leaves'});
 const planting=plantCourt({bakeStatic,material:leaves});
 const stone=exteriorMaterial({sun,buildings:true,name:'courtyard-wing-enamel'});
 for(const block of schoolBlocks){
  const wing=new T.Mesh(shellGeometry([block]),stone);
  wing.name='school-wing';school.add(wing);
 }
 const towers=createCampusSkyline(courtyardBlocks,{courtyard:true,sun});
 root.add(school,court,planting,towers,clouds);room.add(root);
 root.traverse(o=>{
  if(!o.isMesh)return;
  // The room baker flattens the transforms and drops custom bay attributes.
  o.userData.animated=true;o.castShadow=o.receiveShadow=false;
  assets.add(o.geometry);materials.add(o.material);
 });
 const finishes=[stone,towers.material,leaves,court.material];
 const ordinary=new T.Color('#fffdf6'),neutral=new T.Color('#f5fbff');
 for(const m of finishes)m.color.copy(neutral);
 const grade=floor=>-1.96-1.485*Math.max(0,Math.min(9,floor-2));
 root.position.y=grade(2);
 return {
  bindSky,
  setFloor(floor,map){
   root.position.y=grade(floor);
   const afternoon=map==='cleanup';
   sun.horizon.value.set(afternoon?'#f5bc95':map==='computer'||map==='toilet'?'#e1ebed':'#c0dad7');
  },
  setDaylight(active,showSky){
   clouds.visible=showSky&&room.visible&&sun.day.value>0;
   if(clouds.visible&&!clouds.material.map)bindSky(clouds.material);
   for(const m of finishes)m.color.copy(active?ordinary:neutral);
  },
  setNight(active){
   sun.day.value=active?0:1;
   towers.visible=!active;
   if(active)clouds.visible=false;
  }
 };
}
