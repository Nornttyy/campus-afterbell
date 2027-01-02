import * as T from './vendor/three.module.js';

// Coordinates on the whole leaf, measured from the top. The clear opening
// and the print use the same inset so the rim can't drift across the glass.
const vision={x:.218,y:.105,w:.564,h:.322,dx:.026,dy:.016};
const pull={x:.929,y:.542};
function drawDoorEnamel(c,w,h){
 const wash=(x0,y0,x1,y1,stops)=>{
  const g=c.createLinearGradient(x0,y0,x1,y1);
  for(const [t,color] of stops)g.addColorStop(t,color);
  return g;
 };
 // The white enamel picks up less light near the threshold. Room light
 // and the finer enamel grain are still applied by the shared material.
 c.fillStyle=wash(0,0,0,h,[[0,'#ebeeed'],[.32,'#fffef9'],[.52,'#fffef6'],[.73,'#d7dfd9'],[1,'#b9c9c6']]);
 c.fillRect(0,0,w,h);
 // The four bands have separate broad highlights halfway along their
 // length. Stop the inner hairline at the print, including at grazing angles.
 function rim({x,y,w:span,h:rise,dx,dy}){
  const l=x*w,t=y*h,a=span*w,b=rise*h,i=dx*w,j=dy*h;
  const steel=[[0,'#99ada9'],[.26,'#8ea4a0'],[.39,'#9db5b1'],[.51,'#d9e7e0'],[.6,'#a6bfba'],[.75,'#93a7a2'],[1,'#92a6a3']];
  c.fillStyle=wash(l,t,l+a,t,steel);
  c.fillRect(l,t,a,b);
  c.fillStyle=wash(l,t,l,t+b,steel);
  for(const side of [l,l+a-i])c.fillRect(side,t,i,b);
  c.strokeStyle='rgba(225,245,246,.34)';
  const line=c.lineWidth=w/512;
  c.strokeRect(l+i-line/2,t+j-line/2,a-2*i+line,b-2*j+line);
  return [l+i,t+j,a-2*i,b-2*j];
 }
 rim(vision);
 // School door close views (bili-full-29 17:46, 24:42): soft edge
 // shading on a blue-grey field. All of this stays on the solid leaf.
 const [x,y,a,b]=rim({x:.145,y:.722,w:.71,h:.222,dx:.033,dy:.015});
 c.fillStyle=wash(x,y,x,y+b,[[0,'#687e7e'],[.05,'#829698'],[.15,'#91a7a5'],[.33,'#9fb5b1'],[.72,'#9cb3b0'],[.9,'#94aeae'],[1,'#708d8d']]);
 c.fillRect(x,y,a,b);
 c.fillStyle=wash(x,y,x+a,y,[[0,'#263f4248'],[.035,'#30464720'],[.10,'#30464700'],[.88,'#30464700'],[.96,'#30464718'],[1,'#263f4244']]);
 c.fillRect(x,y,a,b);
 // A flush finger pocket opposite the slender silver pull. Its soft
 // inner wall and end caps are painted and mirror with the leaf.
 const left=.084*w,top=(pull.y-.044)*h,bottom=(pull.y+.044)*h;
 c.fillStyle=wash(left,top,left,bottom,[[0,'#8ca6a5'],[.18,'#779493'],[.49,'#a6c1be'],[.84,'#738987'],[1,'#879d99']]);
 c.fillRect(left-.026*w,top,.052*w,bottom-top);
 c.beginPath();
 c.roundRect(left-.016*w,top+.008*h,.032*w,bottom-top-.016*h,.014*w);
 c.fillStyle=wash(left,top,left,bottom,[[0,'#596c6c'],[.18,'#73918f'],[.43,'#86a5a4'],[.76,'#83a09e'],[1,'#546768']]);
 c.fill();
}

// Share one printed texture and one geometry for each leaf section across
// all entrances in a room. The caller owns the hinge, wall trim and light.
export function createSchoolDoorLeaf({texture,mat,assets,mesh,B,rounded,seal,edge,frostedGlass,thickness=.060}){
 // Hallway and staffroom doors use a continuous enamel print, with
 // different widths and glazing. Only the pull projects from the leaf.
 const doorPrint=texture(512,1024,drawDoorEnamel);
 doorPrint.name='classroom-door-paint';
 const leafEnamel=mat('#e3e6e3',{map:doorPrint,roughness:.48,metalness:.025});
 const schoolJamb=mat('#9bb3b8',{roughness:.51,metalness:.055});
 // Only the two broad faces sample the print. Leave the six-centimetre
 // edges white and never edit the unit box used by the rest of the school.
 const leafParts=new Map();
 // The rear half of a hinge jamb stops at the pin. The room side has
 // a shallow pocket for the swinging edge and its hinge straps.
 function hingeJamb(parent,x,z,side,height,depth){
  B(schoolJamb,[x+side*.028,height/2,z-depth/4],[.056,height,depth/2],parent).name='hinge-jamb';
  B(schoolJamb,[x+side*.048,height/2,z+depth/4],[.016,height,depth/2],parent).name='hinge-jamb-return';
 }
 function paintedPanel(parent,width,height,z,y,w,h,finish,hand){
  // The meeting edges of the two staff doors touch when shut. Bevel the
  // leading edge only, so even the first degree of travel clears the other leaf.
  const bevel=hand&&z+w/2>width-1e-6?hand*(width-Math.sqrt(width*width-thickness*thickness/4)+.0001)/w:0;
  const key=[z/width,y/height,w/width,h/height,bevel].join(',');
  if(!leafParts.has(key)){
   const g=new T.BoxGeometry(),{position,normal,uv}=g.attributes;
   for(let i=0;i<position.count;i++){
    if(Math.abs(normal.getX(i))>.5)uv.setXY(i,(z+w*position.getZ(i))/width,(y+h*position.getY(i))/height);
    else uv.setXY(i,.5,.39);
    if(position.getZ(i)>0&&position.getX(i)*bevel>0)position.setZ(i,.5-Math.abs(bevel));
   }
   if(bevel)g.computeVertexNormals();
   assets.add(g);leafParts.set(key,g);
  }
  return mesh(leafParts.get(key),finish,[0,y,z],[thickness,h,w],null,parent);
 }
 function schoolDoorLeaf(parent,width,height,glazing=frostedGlass,hasPull=true,hand=0){
  const staff=glazing!==frostedGlass;
  const finish=leafEnamel,centre=width/2,cy=height*(1-vision.y-vision.h/2);
  const windowW=width*(vision.w-2*vision.dx),windowH=height*(vision.h-2*vision.dy);
  const sill=cy-windowH/2,head=cy+windowH/2,stile=centre-windowW/2;
  const lower=paintedPanel(parent,width,height,centre,sill/2,width,sill,finish,hand);
  lower.name=staff?'staffroom-door-lower-panel':'classroom-door-lower-panel';
  paintedPanel(parent,width,height,centre,(head+height)/2,width,height-head,finish,hand);
  for(const z of [stile/2,width-stile/2])paintedPanel(parent,width,height,z,cy,stile,windowH,finish,hand);
  const light=B(glazing,[0,cy,centre],[.010,windowH,windowW],parent);
  light.castShadow=false;light.name=staff?'staffroom-door-glass':'classroom-door-glass';
  // Stop the trim 2 mm short of the leaf end. Only the painted edge
  // meets the second leaf when closed or faces the room when open.
  if(staff)for(const side of [-1,1])
   B(schoolJamb,[side*(thickness/2+.0015),height/2,width-.010],[.003,height,.016],parent).name='staff-door-trim';
  if(hasPull)for(const side of [-1,1]){
   const y=height*(1-pull.y),z=width*pull.x;
   rounded(seal,[side*(thickness/2+.0085),y,z],[.017,.27,.052],.005,null,parent);
   for(const h of [y-.108,y+.108])B(edge,[side*.049,h,z],[.026,.023,.034],parent);
   rounded(schoolJamb,[side*.059,y,z],[.020,.197,.026],.006,null,parent);
  }
  // The classroom hinge axis is flush with one face of the panel.
  for(const y of [.40,1.46,2.49])for(const sign of staff||thickness<.06?[-1,1]:[1])
   B(schoolJamb,[sign*(thickness/2+.004),y,.016],[.008,.088,.030],parent).name='school-hinge-strap';
  return lower;
 }
 return {schoolDoorLeaf,leafEnamel,schoolJamb,hingeJamb};
}
