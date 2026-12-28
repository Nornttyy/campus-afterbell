import {START_BELL_POSITION} from './classroom-layout.js?v=campus-334&rev=389';
import * as T from './vendor/three.module.js';

// Locally modelled from the user's classroom door/front-wall screenshots.
// These are decorative wall fixtures, not new interaction targets or downloads.
export function createCampusWallProps({parent,teachingWall,mat,box,rounded,mesh,texture,assets}){
 const root=new T.Group();root.name='classroom-wall-fixtures54';parent.add(root);
 const plastic=mat('#e7e9de',{roughness:.58}),recess=mat('#899b99',{roughness:.76}),ink=mat('#344b4c',{roughness:.68}),display=mat('#a8bcb0',{roughness:.69});
 const controls=new T.Group();controls.name='classroom-switch-control-cluster';controls.position.set(7.199,1.42,START_BELL_POSITION.z);controls.rotation.y=-Math.PI/2;root.add(controls);
 // Mounting backs end 1mm in front of the actual plaster face, with real bevels,
 // recessed rocker sockets and separate hinged rocker surfaces.
 rounded(recess,[0,0,.012],[.282,.282,.024],.012,null,controls);
 rounded(plastic,[0,0,.026],[.274,.274,.020],.011,null,controls);
 for(const x of[-.066,.066])for(const y of[-.066,.066]){
  rounded(ink,[x,y,.038],[.112,.112,.006],.006,null,controls);
  rounded(plastic,[x,y,.044],[.102,.102,.012],.006,[x<0?.045:-.045,0,0],controls);
 }
 rounded(recess,[0,.40,.014],[.278,.246,.028],.009,null,controls);
 rounded(plastic,[0,.40,.030],[.272,.240,.018],.009,null,controls);
 rounded(ink,[0,.435,.041],[.207,.091,.005],.004,null,controls);
 rounded(display,[0,.435,.044],[.193,.077,.003],.003,null,controls);
 // Quiet LCD segments. No tutorial words, titles or invented prompts.
 for(const [x,y,w,h]of[[-.055,.452,.034,.003],[-.025,.438,.003,.030],[-.055,.425,.034,.003],[.020,.452,.034,.003],[.004,.438,.003,.030],[.020,.425,.034,.003]])box(ink,[x,y,.046],[w,h,.001],null,controls);
 for(const x of[-.074,0,.074])rounded(plastic,[x,.346,.043],[.046,.030,.008],.004,null,controls);

 const clock=new T.Group();clock.name='classroom-wall-clock';clock.rotation.y=Math.PI;teachingWall.add(clock);
 const backing=new T.CylinderGeometry(.228,.228,.038,48);assets.add(backing);mesh(backing,ink,[0,0,.019],[1,1,1],[Math.PI/2,0,0],clock);
 const dial=new T.CircleGeometry(.208,48);assets.add(dial);mesh(dial,plastic,[0,0,.039],[1,1,1],null,clock);
 const bezel=new T.TorusGeometry(.218,.012,8,48);assets.add(bezel);mesh(bezel,recess,[0,0,.039],[1,1,1],null,clock);
 for(let i=0;i<12;i++){const a=i*Math.PI/6;box(ink,[Math.sin(a)*.179,Math.cos(a)*.179,.041],[i%3?.005:.009,i%3?.015:.025,.003],[0,0,-a],clock);}
 box(ink,[-.035,.039,.046],[.012,.112,.005],[0,0,.73],clock);
 box(ink,[.062,.034,.048],[.010,.147,.005],[0,0,-1.07],clock);
 const pin=new T.CircleGeometry(.013,16);assets.add(pin);mesh(pin,ink,[0,0,.052],[1,1,1],null,clock);
 // Front-wall fittings seen from the aisle and the rear seats in ordinary-class gameplay.
 const ordinaryFront=new T.Group();ordinaryFront.name='ordinary-class-front-fittings';
 const speaker=new T.Group();speaker.name='classroom-front-pa';speaker.position.set(-3.23,3.99,8.797);speaker.rotation.y=Math.PI;speaker.scale.setScalar(1.18);ordinaryFront.add(speaker);
 const enamel=mat('#e6dec9',{roughness:.69});
 rounded(enamel,[0,0,.096],[.75,.48,.192],.015,null,speaker);
 const grille=texture(192,128,(ctx,w,h)=>{
  ctx.fillStyle='#cdbfa5';ctx.fillRect(0,0,w,h);
  ctx.fillStyle='#b6a88c';ctx.beginPath();ctx.arc(w*.5,h*.51,h*.29,0,Math.PI*2);ctx.fill();
  ctx.fillStyle='rgba(89,79,62,.38)';
  for(let y=2;y<h;y+=4)for(let x=2+(y%8?0:2);x<w;x+=4)ctx.fillRect(x,y,1.2,1.2);
 });
 const face=new T.PlaneGeometry(.704,.438);assets.add(face);
 mesh(face,mat('#fff',{map:grille,roughness:.91}),[0,0,.194],[1,1,1],null,speaker);
 const ac=new T.Group();ac.name='classroom-front-air-conditioner';ac.position.set(5.06,3.96,8.797);ac.rotation.y=Math.PI;ordinaryFront.add(ac);
 rounded(plastic,[0,0,.115],[1.40,.44,.23],.037,null,ac);
 const vent=mat('#64736d',{roughness:.78});
 rounded(vent,[0,-.112,.227],[1.18,.099,.022],.008,null,ac);
 box(plastic,[0,-.119,.243],[1.16,.013,.024],[-.18,0,0],ac);
 // Local to the teaching wall so rotating the room moves the entire rail.
 const shelf=new T.Group();shelf.name='classroom-chalk-rail';ordinaryFront.add(shelf);
 const ochre=mat('#ce7624',{roughness:.66}),chalk=mat('#f7eccf',{roughness:.98});
 const metal=mat('#89978f',{roughness:.38,metalness:.22});
 box(ink,[0,1.322,8.516],[7.52,.026,.017],null,shelf);
 const rod=(x0,y0,x1,y1,z,m,parent)=>{
  box(m,[(x0+x1)/2,(y0+y1)/2,z],[Math.hypot(x1-x0,y1-y0),.012,.012],[0,0,Math.atan2(y1-y0,x1-x0)],parent);
 };
 // Both hang by the upper edge: one long vertical leg beside the window,
 // and one 45-degree square hanging point-down from its hypotenuse.
 for(const [cx,cy,w,h,tilt,side] of [[3.52,1.191,.442,.719,-.10,-1],[2.61,.826,.499,.499,Math.PI*.75,1]]){
  const ruler=new T.Group();ruler.name='hanging-set-square';
  ruler.position.set(cx,cy,8.734);shelf.add(ruler);
  const inset=.061,shape=new T.Shape();
  shape.moveTo(0,0);shape.lineTo(side*w,0);shape.lineTo(0,-h);shape.closePath();
  const hole=new T.Path(),limit=1-inset*(1/w+1/h+Math.hypot(w,h)/(w*h));
  hole.moveTo(side*inset,-inset);hole.lineTo(side*inset,-inset-h*limit);hole.lineTo(side*(inset+w*limit),-inset);hole.closePath();
  shape.holes.push(hole);
  const g=new T.ExtrudeGeometry(shape,{depth:.018,bevelThickness:.002,bevelSize:.002,bevelSegments:1});
  // Bake the angle into the triangular profile for tight bounds.
  g.rotateZ(tilt);assets.add(g);mesh(g,ochre,[0,0,0],[1,1,1],null,ruler);
  const ticks=new T.Group();ticks.rotation.z=tilt;ruler.add(ticks);
  for(let i=1;i<(h-.04)/.025;i++){
   const n=i%4===0?.024:.012;
   box(ink,[side*(.003+n/2),-i*.025,-.003],[n,.0025,.001],null,ticks);
  }
  const px=side<0?cx-.03:cx,py=side<0?cy-.025:cy+h*Math.SQRT1_2-.03;
  rod(px,py,px,1.34,8.727,metal,shelf);
  rounded(ink,[px,py,8.723],[.026,.026,.012],.006,null,shelf);
 }
 for(const [x,rot] of [[-.74,.06],[-.91,-.21],[2.73,.03],[2.895,-.14]]){
  rounded(chalk,[x,1.335,8.573],[.126,.019,.019],.005,[0,rot,0],shelf);
 }
 rounded(ink,[-1.27,1.344,8.605],[.30,.038,.124],.008,null,shelf);
 rounded(ochre,[-1.27,1.382,8.605],[.294,.041,.12],.009,null,shelf);
 rounded(ink,[-1.27,1.402,8.605],[.073,.016,.128],.005,null,shelf);
 box(ink,[-1.27,1.380,8.541],[.073,.042,.009],null,shelf);
 // The cloth hangs from a loop, with the checks following its folds.
 const towel=new T.Group();towel.name='chalkboard-cloth';towel.position.set(-2.85,1.19,8.69);shelf.add(towel);
 const fabric=texture(256,256,(ctx,w,h)=>{
  ctx.fillStyle='#e8dfc8';ctx.fillRect(0,0,w,h);ctx.fillStyle='rgba(78,107,100,.32)';
  for(let i=0;i<256;i+=32){ctx.fillRect(i,0,11,h);ctx.fillRect(0,i,w,11);}
  ctx.strokeStyle='#aca797';ctx.lineWidth=4;ctx.strokeRect(3,3,w-6,h-6);
 });
 const strip=mat('#f7f6f1',{map:fabric,side:T.DoubleSide,roughness:1});
 const drape=new T.PlaneGeometry(.40,.46,14,4),pos=drape.attributes.position;
 for(let i=0;i<pos.count;i++){
  const u=pos.getX(i),v=pos.getY(i),t=(.23-v)/.46;
  pos.setXYZ(i,u*(.83+t*.17)+t*.062,v-.387+.28*u,-.018-.020*(1+t)*Math.cos(u*44)-.035*t);
 }
 drape.computeVertexNormals();assets.add(drape);mesh(drape,strip,[0,0,0],[1,1,1],null,towel);
 const loop=[[-.035,-.182],[-.069,-.012],[-.037,.055],[.037,.055],[.069,-.012],[.023,-.178]];
 for(let i=1;i<loop.length;i++)rod(...loop[i-1],...loop[i],-.015,ink,towel);
 box(metal,[0,.058,.04],[.033,.029,.136],null,towel);
 return{root,controls,clock,ordinaryFront};
}
