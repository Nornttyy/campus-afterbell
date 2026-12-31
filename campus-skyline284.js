import * as T from './vendor/three.module.js';

// Sight lines only. Distances and storey heights are visual estimates, not
// changes to the floor plans, the shadow atlas or any walkable surface.
// [x, z, width, depth, height above grade, facade type]
const TAN=0, SILVER=1, SCHOOL=2, IVORY=3, BLUE=4, GALLERY=5, STAIR=6;

export function fieldBlocks({bounds:b,track:t}){
 // 05:10 and 06:00, looking over the board. Keep the short return to the
 // left of the warm tower. The opposite bend has a narrow blue strip (07:40).
 const right=t.cx-b.width*.53;
 return [
  [right,b.maxZ+9.8,12.9,12.5,35.8,TAN],
  [right+11.1,b.maxZ+21.7,10.7,10.1,15.7,SCHOOL],
  [b.minX-18,b.minZ+21,12.2,9.5,25.2,SCHOOL],
  [b.minX-27,b.minZ+34,9.6,8.1,28.1,BLUE],
  [b.minX-20,t.cz+9,14,10.2,18.9,SILVER],
  [b.minX-30,t.cz+4,5.2,11.2,15.1,BLUE],
  [b.maxX+2.3,b.minZ-10,15.6,11.2,34.2,IVORY],
  [b.maxX-11.65,b.minZ-16,10.7,8.7,12.8,SILVER],
  [t.cx-3,b.minZ-23.4,7.4,8.6,19.3,BLUE],
  [b.maxX+22,t.cz-14,13.1,9.4,17.4,SILVER],
  // Continue the existing east wing outside the staff-room window.
  [b.maxX+16.4,Math.min(-38,b.minZ+3.2),16.5,8.1,12.6,GALLERY]
 ];
}
export const courtyardBlocks=[
 [-15.4,32.8,9.7,7.4,8.3,2],[-29.6,24.4,10.1,6.8,13.6,1],
 [-23.4,-27.1,9.5,6.9,12.1,0],[-9.5,-34.3,9.5,6.4,9.1,1]
];

// Projecting returns on the nearest buildings. Keep the gaps between blocks
// open so the inner and outer rows move against one another when walking.
const schoolBlocks=[
 [-38.3,14.10,11.4,12.52,13.2,SCHOOL],[-39.7,-1.25,8.9,7.8,15.3,STAIR],
 [-48.2,10.1,5.6,17.7,10.1,GALLERY],[-48.6,-14.65,7,22.2,10.5,GALLERY],
 [-32.3,-29,6.5,15.2,11.2,SILVER],
 [34.7,11.6,8.4,15.9,14.7,SCHOOL],[35.9,-12.2,8.6,20,12.5,GALLERY],
 [45,2.2,7.7,12.7,16.1,SILVER],[6.4,33.1,24,7.8,11.7,GALLERY],
 [21.35,-38.6,16.5,8.1,13.7,SCHOOL],[1.4,-40.3,15.4,7.5,10.1,GALLERY]
];
const palettes=['#bda582','#c7c6bb','#afa995','#dedccc','#c2beb3','#787e71','#a8a28f'].map(c=>new T.Color(c));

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
  const apartment=field&&style===TAN;
  const bottom=.32,roof=h-(apartment ? .62 : .24);
  const rows=Math.max(4,Math.round((roof-bottom)/[apartment?2.01:1.65,1.84,1.96,2.22,1.89,1.95,1.86][style]));
  // A roof and a raised rim are visible from upper classrooms.
  const deck=(a,b,y)=>new T.Vector3(x+a,y,z+b);
  const halfX=w/2+.08,halfZ=d/2+.08;
  quad(deck(-halfX,halfZ,h),deck(halfX,halfZ,h),deck(halfX,-halfZ,h),deck(-halfX,-halfZ,h),new T.Color('#c2bbab'));
  // A recessed stair head and two narrow coping bands on the warm tower.
  if(apartment){
   const crown=(x0,z0,x1,z1,y0,y1)=>{
    const a=deck(x0,z0,y1),b=deck(x1,z0,y1),c=deck(x1,z1,y1),d=deck(x0,z1,y1);
    quad(d,c,b,a,rim);
    for(const [p,q] of [[a,d],[d,c],[c,b],[b,a]])quad(p.clone().setY(y0),q.clone().setY(y0),q,p,paint);
   };
   crown(-w*.15,-d*.23,w*.22,d*.14,h,h+.91);
   crown(-w*.163,-d*.243,w*.233,d*.153,h+.91,h+1.04);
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
   const bays=Math.max(2,Math.round(width/[3.2,4.6,4.35,2.6,2.5,5.8,2.83][style])),stride=width/bays;
   for(let i=0;i<bays;i++){
    const left=-edge+i*stride,right=left+stride;
    const stair=i===0&&(style===STAIR||style===SILVER||(style===TAN&&(nx!==0||apartment)));
    if(stair){
     face(left,right,bottom,roof,0,paint);
     for(let j=1;j<rows;j++){
      const y=bottom+j*(roof-bottom)/rows;
      face(left,right,y-.034,y+.034,.012,shade);
     }
     continue;
    }
    const pier=[.125,.125,.12,.51,.21,.105,.205][style];
    const a=left+((style===SCHOOL&&i===0) ? .43 : pier),b=right-pier;
    const offset=apartment?(i===1?-.63:-.24):(i%2===0?-.098:-.18);
    face(left,a,bottom,roof,0,paint);
    if(apartment&&i===1)face(left-.079,left+.103,bottom,roof,.026,base);
    if(apartment&&i>1)face(left-.056,left+.056,bottom,roof,.024,shade);
    face(b,right,bottom,roof,0,paint);
    quad(at(a,bottom,0),at(a,bottom,offset),at(a,roof,offset),at(a,roof,0),shade);
    quad(at(b,bottom,offset),at(b,bottom,0),at(b,roof,0),at(b,roof,offset),shade);
    face(a,b,bottom,roof,offset,paint,[2,3,2,1,1,3,2][style]);
   }
   // Broad continuous floor bands, including their undersides. The bands
   // turn the corner and do not stop at each mullion.
   if(style===SCHOOL||style===GALLERY||style===SILVER)for(let j=0;j<rows;j++){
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
  glass284=vec3(.093,.391,.297);
  pane284=vec2(.016,.228);panes284=3.;
  frame284=vec2(.023,.046);
  iron284=vec3(.016,.048,.047);rail284=.673;
 }else if(style284>2.5 && style284<3.5){
  // Tall near-black strips between ivory piers.
  pane284=vec2(.0,.084);frame284=vec2(.068,.087);
  glass284=vec3(.095,.169,.198);panes284=3.;
 }else if(style284>3.5 && style284<4.5){
  pane284=vec2(.012,.009);frame284=vec2(.029,.043);
  glass284=vec3(.028,.073,.153);
 }else if(style284>5.5){
  glass284=vec3(.055,.256,.207);
  pane284=vec2(.0,.076);frame284=vec2(.063,.049);rail284=.59;
 }else if(style284>4.5){
  glass284=vec3(.023,.227,.182);
  pane284=vec2(.019,.142);panes284=3.;rail284=.69;
 }
 vec2 width284=pixel284*.55;
 vec2 trim284=smoothstep(pane284-width284,pane284+width284,edge284);
 vec2 inset284=smoothstep(pane284+frame284-width284,pane284+frame284+width284,edge284);
 float v284=abs(fract(cell284.x*panes284+.5)-.5)/panes284;
 float mullion284=style284>2.5?.032:.020;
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
 if(style284>-.5)diffuseColor.rgb=mix(average284,elevation284,detail284);
`;

function exteriorMaterial({buildings=false,courtyard=true,planting=false,sun={day:{value:1}},name}){
 // Independent of the deep, short-range classroom fog. Use the actual
 // view-space position for attenuation, also for batches on mobile.
 const surface=new T.MeshLambertMaterial({vertexColors:true,fog:false,toneMapped:false});
 surface.name=name;
 surface.customProgramCacheKey=()=> 'campus-exterior-428-'+Number(buildings)+'-'+Number(courtyard)+'-'+Number(planting);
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
    float air428=.038*smoothstep(20.,45.,distance428)+.962*smoothstep(47.,69.,distance428);
    vec3 sky428=campusHorizon428;
    if(sky428.r>sky428.g)paint428*=vec3(1.,.755,.57);
   `:`
    float air428=.084*smoothstep(19.,103.,distance428)+.916*smoothstep(110.,158.,distance428);
    vec3 sky428=vec3(.69,.89,.88);
    if(style284>1.5&&style284<2.5)paint428.g*=.73;
    if(style284<.5)paint428*=vec3(.89,.845,.76);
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
 vec2 grass=p-vec2(-12.15,7.6);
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
 vec2 sand=p-vec2(-28.76,3.1);
 vec2 key=vec2(sand.x,abs(sand.y)-6.05);
 float d=abs(rect428(sand,vec2(2.96,8.12)));
 d=min(d,abs(rect428(key-vec2(0.,1.035),vec2(1.03,1.035))));
 d=min(d,abs(length(key)-1.03));
 d=min(d,max(abs(sand.y),abs(sand.x)-2.96));
 d=min(d,abs(length(sand)-1.07));
 vec3 sport=mix(vec3(.586,.434,.312),line,.77*stroke428(d,.031,aa));
 yard=mix(yard,sport,ink428(rect428(sand,vec2(3.55,8.71)),aa));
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
 sites??=[[-36.7,5.02,3.82],[-32.46,-11.7,3.51],[-30.5,-18.9,4.4],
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
   const url=new URL('./assets/materials/playground-sky249.webp',import.meta.url);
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
 shader.vertexShader=shader.vertexShader.replace('#include <project_vertex>',`
  vec4 mvPosition=vec4(mat3(viewMatrix)*transformed,1.);
  gl_Position=projectionMatrix*mvPosition;
  gl_Position.z=gl_Position.w;`);
}

function createCloudLayer(horizon){
 const mat=new T.MeshBasicMaterial({side:T.BackSide,transparent:true,depthWrite:false,fog:false,toneMapped:false});
 mat.name='campus-day-clouds';mat.visible=false;
 mat.onBeforeCompile=shader=>{
  shader.uniforms.skyTint428=horizon;
  anchorPanorama(shader);
  shader.fragmentShader='uniform vec3 skyTint428;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
   #include <map_fragment>
   #ifdef USE_MAP
    float altitude428=max(0.,vMapUv.y-.5);
    float cloud428=smoothstep(.075,.88,diffuseColor.r);
    float dusk428=step(skyTint428.g,skyTint428.r);
    vec3 haze428=mix(vec3(.072,.63,.74),vec3(.68,.34,.265),dusk428);
    vec3 white428=mix(vec3(.967,.98,.952),vec3(1.,.77,.565),dusk428);
    diffuseColor.rgb=mix(haze428,white428,cloud428);
    diffuseColor.a=smoothstep(.003,.061,altitude428)*(.37+.46*cloud428)*(1.-.39*dusk428);
   #endif`);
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
 const grade=floor=>-1.42-1.485*Math.max(0,Math.min(9,floor-2));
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
