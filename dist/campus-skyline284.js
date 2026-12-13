import * as T from './vendor/three.module.js';

// Heights and placements are exterior sight-line estimates. These blocks never
// enter the walkable plan, AI, picking or the courtyard's directional shadow.
export function fieldBlocks({bounds:b,track:t}){
 return [
  [b.minX-17,b.minZ+21,12.2,9.5,27.8,2],[b.minX-25,b.minZ+34,10.4,8.1,18.4,1],
  [b.minX-12,b.maxZ-15,12,8.4,23.6,2],[b.minX-21,b.maxZ-3,9.1,7.7,16.6,0],
  [b.maxX+2.3,b.minZ-10,15.6,11.2,36.4,0],[b.maxX-10.6,b.minZ-13.6,10.7,8.7,13.1,1],
  [t.cx+10,b.maxZ+13,12.4,9.6,27.6,1],[t.cx-2,b.maxZ+18,8.9,7.6,15.1,2],
  [b.maxX+21,t.cz-14,12.7,8.9,18.5,1]
 ];
}
export const courtyardBlocks=[
 [-15.4,32.8,9.7,7.4,8.3,2],[-29.6,24.4,10.1,6.8,13.6,1],
 [-23.4,-27.1,9.5,6.9,12.1,0],[-9.5,-34.3,9.5,6.4,9.1,1]
];

// Build stepped bays and a continuous parapet. One draw per environment,
// with separate jamb faces so the inset changes with the viewing angle.
export function createCampusSkyline(blocks,{courtyard=false}={}){
 const position=[],uv=[],color=[],normal=[],indices=[];
 const palettes=['#b9ac90','#aeb9b8','#cbbdb0'].map(c=>new T.Color(c));
 function quad(a,b,c,d,tint,columns=0,rows=0){
  const start=position.length/3;
  const u=new T.Vector3().subVectors(b,a),v=new T.Vector3().subVectors(d,a);
  const n=u.cross(v).normalize();
  for(const point of [a,b,c,d]){
   position.push(point.x,point.y,point.z);
   normal.push(n.x,n.y,n.z);color.push(tint.r,tint.g,tint.b);
  }
  if(columns)uv.push(0,0,columns,0,columns,rows,0,rows);
  else uv.push(-1,-1,-1,-1,-1,-1,-1,-1);
  indices.push(start,start+1,start+2,start,start+2,start+3);
 }
 for(const [x,z,w,d,h,style] of blocks){
  const paint=palettes[style],rim=paint.clone().multiplyScalar(1.13);
  const shade=paint.clone().multiplyScalar(.68);
  const bottom=-.8,roof=h-.26,rows=Math.max(4,Math.round((roof-bottom)/1.65));
  for(const [nx,nz,width,depth] of [[0,1,w,d],[1,0,d,w],[0,-1,w,d],[-1,0,d,w]]){
   const at=(u,y,offset=0)=>new T.Vector3(x+nx*(depth/2+offset)+nz*u,y,z+nz*(depth/2+offset)-nx*u);
   const face=(a,b,y0,y1,f,tint,cols=0)=>quad(at(a,y0,f),at(b,y0,f),at(b,y1,f),at(a,y1,f),tint,cols,rows);
   const edge=width/2;
   face(-edge-.10,edge+.10,roof,h,.10,rim);
   quad(at(-edge-.10,roof,.10),at(-edge,roof,-.25),at(edge,roof,-.25),at(edge+.10,roof,.10),shade);
   // A long horizontal school wing, a slab with a stairwell, and
   // narrower apartment bays break up the silhouette at the two bends.
   const bays=Math.max(2,Math.round(width/(style===1?4.4:3.6))),stride=width/bays;
   for(let i=0;i<bays;i++){
    const left=-edge+i*stride,right=left+stride;
    if(style===1&&i===0){
     face(left,right,bottom,roof,0,paint);
     for(let j=1;j<rows;j++){
      const y=bottom+j*(roof-bottom)/rows;
      face(left,right,y-.041,y+.041,.018,shade);
     }
     continue;
    }
    const spine=style===0&&i===1&&bays>=3;
    const a=left+(spine?.67:.135),b=right-.135,offset=i%2===0?-.082:-.20;
    face(left,a,bottom,roof,0,paint);
    face(b,right,bottom,roof,0,paint);
    quad(at(a,bottom,0),at(a,bottom,offset),at(a,roof,offset),at(a,roof,0),shade);
    quad(at(b,bottom,offset),at(b,bottom,0),at(b,roof,0),at(b,roof,offset),shade);
    const panes=style===1?4:style===2?2:Math.max(2,Math.round((b-a)/1.15));
    face(a,b,bottom,roof,offset,paint,panes);
    if(style===2)for(let j=0;j<rows;j++){
     const y=bottom+j*(roof-bottom)/rows;
     face(left,right,y,y+.26,.024,paint);
     face(left,right,y+.26,y+.32,.044,rim);
    }
   }
  }
 }
 const geometry=new T.BufferGeometry();
 for(const [name,values,stride] of [['position',position,3],['color',color,3],['normal',normal,3],['uv',uv,2]]){
  geometry.setAttribute(name,new T.Float32BufferAttribute(values,stride));
 }
 geometry.setIndex(indices);geometry.computeBoundingBox();geometry.computeBoundingSphere();
 const material=new T.MeshLambertMaterial({vertexColors:true});
 material.name=courtyard?'courtyard-stone-and-glass':'field-stone-and-glass';
 material.onBeforeCompile=shader=>{
  shader.vertexShader='varying vec2 bay284; varying vec3 point284;\n'+shader.vertexShader.replace('#include <begin_vertex>',
   '#include <begin_vertex>\n bay284=uv;point284=position;');
  shader.fragmentShader='varying vec2 bay284; varying vec3 point284;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   // A physical bay spans several panes. Filter frame and mullion widths
   // independently at grazing angles, especially through a second window.
   vec2 cell=fract(bay284);
   vec2 footprint=max(fwidth(bay284),vec2(.001));
   vec2 border=min(cell,1.-cell);
   float divX=abs(cell.x-.5),divY=abs(cell.y-.63);
   vec2 extent=smoothstep(vec2(.093,.13)-.55*footprint,vec2(.093,.13)+.55*footprint,border);
   vec2 internal=smoothstep(vec2(.026,.021)-.50*footprint,vec2(.026,.021)+.50*footprint,vec2(divX,divY));
   vec2 rim=smoothstep(vec2(.052,.087)-.5*footprint,vec2(.052,.087)+.5*footprint,border);
   float nearDetail=1.-smoothstep(.22,.68,max(footprint.x,footprint.y));
   vec2 tile=floor(bay284);
   vec3 building=floor(point284*.039);
   float blind=fract(dot(tile,vec2(.379,.571))+dot(building,vec3(.173,.21,.544)));
   float cool=1.-smoothstep(-.02,.016,diffuseColor.r-diffuseColor.g);
   vec3 glass=mix(vec3(.019,.048,.036),vec3(.062,.175,.124),.25+.68*blind);
   glass=mix(glass,vec3(.062,.128,.166)+blind*vec3(.075,.12,.12),cool);
   glass*=mix(.61,1.27,smoothstep(.14,.68,cell.y));
   vec3 concrete=diffuseColor.rgb*(1.-.24*(1.-smoothstep(.02,.10,cell.y)));
   vec3 aluminum=mix(vec3(.020,.032,.029),vec3(.069,.082,.072),blind);
   vec3 windowColor=mix(aluminum,glass,extent.x*extent.y*internal.x*internal.y);
   vec3 elevation=mix(concrete,windowColor,rim.x*rim.y);
   elevation=mix(diffuseColor.rgb*.38+vec3(.029,.074,.058),elevation,nearDetail);
   float glazing=step(0.,bay284.x);
   diffuseColor.rgb=mix(diffuseColor.rgb,elevation,glazing);
   // Reflected sky light in the recessed glass bands.
   float reflected=mix(.04,.20,smoothstep(3.,32.,point284.y));
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.15,.292,.287),reflected*extent.x*extent.y*glazing);`);
 };
 material.customProgramCacheKey=()=> 'campus-window-bays284';
 const mesh=new T.Mesh(geometry,material);
 mesh.name=courtyard?'courtyard-residences':'playground-residences';
 mesh.castShadow=false;mesh.receiveShadow=false;
 return mesh;
}
