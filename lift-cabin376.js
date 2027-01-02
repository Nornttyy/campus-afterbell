import {surfaceDetail} from './surface-detail330.js?v=campus-330&rev=330';
import * as T from './vendor/three.module.js';
import {liftPlan as plan} from './campus-ends.js?v=campus-101&rev=461';
import {campusFloor,ELEVATOR_ENABLED} from './classroom-layout.js?v=campus-334&rev=463';
import {OPEN_CAMPUS_MAPS,floorLabel} from './campus-destinations.js?v=campus-334&rev=463';

// Two panels slide into a 96 mm pocket between the landing plaster
// and cabin lining. Both the school and the station use the same section.
const pocketHalf=.048,skin=.10-pocketHalf,skinOffset=.10-skin/2;
const pocketDepth=(plan.maxX-plan.minX)/4+.065;
export function fitLiftPier(jamb,outer,z,top,hallSide,slab){
 const width=Math.abs(outer-jamb),x=(jamb+outer)/2;
 const face=slab(x,top/2,z+hallSide*skinOffset,width,top,skin);
 slab(x,top/2,z-hallSide*skinOffset,width,top,skin).name='lift-pocket-liner';
 const end=outer-Math.sign(outer-jamb)*(width-pocketDepth)/2;
 slab(end,1.56,z,width-pocketDepth,3.12,2*pocketHalf).name='lift-pocket-end';
 slab(x,(top+3.12)/2,z,width,top-3.12,2*pocketHalf).name='lift-pocket-cap';
 return face;
}

// Local axes follow the school end rooms. The station docks the entire cabin,
// including its controls and landing frame, in the same orientation.
export function buildLiftCabin({ends,offset,texture,assets,mat,mesh,box,floor,markDynamic}){
 const lift=new T.Group();
 lift.name='campus-lift';lift.position.z=offset;ends.add(lift);
 const {x:cx,minX:left,maxX:right}=plan,width=right-left;
 const front=plan.maxZ-offset,back=plan.minZ-offset,depth=front-back,mid=(front+back)/2;
 const height=3.12,center=height/2,doorZ=front+.10;
 const part=(name,m,p,s,parent=lift)=>{
  const o=box(m,p,s,parent);o.name=name;return o;
 };
 const plane=(name,m,p,w,h,turn=0,parent=lift)=>{
  const geo=new T.PlaneGeometry(w,h);assets.add(geo);
  const o=mesh(geo,m,p,[1,1,1],[0,turn,0],parent);
  o.name=name;o.castShadow=false;return o;
 };

 // A diffuse light field for the four ceiling panels. It travels with the
 // car, giving wall corners and the floor a falloff even on the dark floor.
 // Keep a small response to directional light instead of four realtime lamps.
 function wash(c,w,h,stops,horizontal=false){
  const g=c.createLinearGradient(0,0,horizontal?w:0,horizontal?0:h);
  for(const [u,color] of stops)g.addColorStop(u,color);
  c.fillStyle=g;c.fillRect(0,0,w,h);
 }
 // Bake the falloff of the four diffusers onto their receiver UVs once.
 // Broad pools of light overlap. The reveals and corners remain darker.
 const lampX=.236,lampZ=.253,lampW=.334,lampD=.338;
 const corners=[[0,'#0c182a85'],[.04,'#10213844'],[.24,'#1c355200'],[.76,'#1c355200'],[.96,'#10213844'],[1,'#0c182a85']];
 function pool(c,x,y,rx,ry,strength){
  c.save();c.translate(x,y);c.scale(rx,ry);
  const light=c.createRadialGradient(0,0,0,0,0,1);
  for(const [u,intensity] of [[0,1],[.35,.7],[.74,.16],[1,0]])
   light.addColorStop(u,'rgba(211,239,248,'+intensity*strength+')');
  c.fillStyle=light;c.fillRect(-1,-1,2,2);c.restore();
 }
 function panelFinish(map,finish='steel'){
  const m=mat('#646c74',{map,emissiveMap:map,emissive:'#ffffff',emissiveIntensity:.9,metalness:.12,roughness:.68});
  // External sunlight should not leave a hard shadow boundary down the car.
  // Carry the material detail into the light supplied by the ceiling, too.
  m.onBeforeCompile=shader=>{
   shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',
    'outgoingLight=mix(totalEmissiveRadiance,outgoingLight,.062)*(1.+finish330.r*.074);\n#include <opaque_fragment>');
  };
  m.customProgramCacheKey=()=>'lift-diffuse-377';
  return surfaceDetail(m,finish,1,1.35);
 }
 function linedPanel(centres){
  return panelFinish(texture(320,320,(c,w,h)=>{
   wash(c,w,h,[[0,'#546e81'],[.06,'#879eb0'],[.29,'#748b9d'],[.57,'#698196'],[.91,'#596e7b'],[1,'#3f5161']]);
   for(const offset of [-centres,centres])pool(c,w*(.5+offset),h*.045,w*.39,h*.55,.315);
   wash(c,w,h,corners,true);
  }));
 }
 const wall=linedPanel(lampZ),rear=linedPanel(lampX*width/(width+.4));
 const deck=panelFinish(texture(256,256,(c,w,h)=>{
  wash(c,w,h,[[0,'#425971'],[.07,'#698098'],[.42,'#76899b'],[.91,'#70849a'],[1,'#506478']]);
  for(const i of [-1,1])for(const j of [-1,1])
   pool(c,(.5+i*lampX)*w,(.5+j*lampZ)*h,w*.33,h*.29,.12);
  wash(c,w,h,corners,true);
 }),'stone');
 const deckFloor=floor(left,right,back,front+.2,deck,lift);
 const {position,uv}=deckFloor.geometry.attributes;
 for(let i=0;i<uv.count;i++)uv.setXY(i,.5+position.getX(i)/width,.5+position.getZ(i)/(depth+.2));
 const ceiling=mat('#26323a',{emissive:'#405263',roughness:.84});
 const reveal=mat('#172130',{emissive:'#10121a',metalness:.17,roughness:.69});
 const silver=surfaceDetail(mat('#747774',{metalness:.27,roughness:.52,emissive:'#4e504b'}),'steel');
 for(const x of [left-.1,right+.1])part('lift-cabin-side-wall',wall,[x,center,mid],[.2,height,depth]);
 part('lift-cabin-back-wall',rear,[cx,center,back-.1],[width+.4,height,.2]);
 part('lift-cabin-ceiling',ceiling,[cx,height+.08,mid-.1],[width+.4,.16,depth+.2]);
 const diffuser=texture(96,96,(c,w,h)=>{
  wash(c,w,h,[[0,'#afc9d6'],[.055,'#d8eef7'],[.48,'#e3f5fc'],[.94,'#dcf4fa'],[1,'#aec6d7']]);
  wash(c,w,h,[[0,'#42648248'],[.075,'#42648200'],[.925,'#42648200'],[1,'#42648248']],true);
 });
 const lamp=mat('#141f2a',{emissiveMap:diffuser,emissive:'#ffffff',emissiveIntensity:1,roughness:.9});
 for(const i of [-1,1])for(const j of [-1,1]){
  const x=cx+i*width*lampX,z=mid+j*depth*lampZ;
  part('lift-diffuser-reveal',reveal,[x,height-.0045,z],[width*lampW+.048,.009,depth*lampD+.05]).castShadow=false;
  const o=part('lift-light',lamp,[x,height-.013,z],[width*lampW,.009,depth*lampD]);
  o.castShadow=false;
 }

 // The shallow display cases and control plate leave a local contact shadow.
 const shade=texture(128,128,(c,w,h)=>{
  for(let i=0;i<16;i++){
   c.fillStyle='rgba(12,24,47,.12)';c.fillRect(i,i,w-i*2,h-i*2);
  }
 });
 const shadeMat=mat('#151f33',{map:shade,transparent:true,opacity:.55,depthWrite:false,roughness:1});
 function contact(name,x,y,z,w,h,angle){
  plane(name,shadeMat,[x,y-.025,z],w+.12,h+.13,angle);
 }
 function print(name,x,y,z,w,h,angle=0,sticker=false){
  const load=typeof document!=='undefined'&&typeof Image!=='undefined';
  const m=mat(sticker?'#17151a':'#a6a6a6',{visible:!load,roughness:1,transparent:sticker,depthWrite:!sticker});
  const file='lift-'+name+'376.webp';
  const map=load?new T.TextureLoader().load(new URL('./assets/posters/'+file,import.meta.url).href,()=>{m.visible=true;}):new T.Texture();
  map.name=file;map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;assets.add(map);m.map=map;
  if(!sticker){
   m.emissive.setHex(0xffffff);m.emissiveMap=map;m.emissiveIntensity=.68;
   const dx=Math.sin(angle),dz=Math.cos(angle);
   contact('lift-print-shade',x+dx*.002,y,z+dz*.002,w,h,angle);
   part('lift-print-edge',ceiling,[x+dx*.011,y,z+dz*.011],dx?[.018,h+.014,w+.014]:[w+.014,h+.014,.018]).castShadow=false;
   x+=dx*.021;z+=dz*.021;
  }
  return plane('lift-'+name,m,[x,y,z],w,h,angle);
 }
 print('thanks',cx,1.70,back,1.81,1.02);
 print('science',left,1.81,mid-.45,.68,1.02,Math.PI/2);
 print('welcome',right,1.87,mid-.05,1.025,1.538,-Math.PI/2);

 // A recess separates the clear opening from the graphite landing frame.
 const fascia=surfaceDetail(mat('#505248',{metalness:.19,roughness:.72,emissive:'#30342d'}),'steel');
 const revealDepth=.004,soffit=.012,clear=width-2*revealDepth,brushes=[];
 for(const [x,s] of [[left,-1],[right,1]]){
  for(const dz of [-skinOffset,skinOffset])
   part('lift-entry-steel-reveal',reveal,[x-s*revealDepth/2,center,doorZ+dz],[revealDepth,height,skin]);
  // The spring seal closes only once both panels have entered the
  // pocket. It retracts flush before the leading panel returns.
  const seal=part('lift-entry-brush',reveal,[x-s*revealDepth/2,center,doorZ],[revealDepth,height,2*pocketHalf]);
  markDynamic(seal);brushes.push({seal,scale:seal.scale.z});
  part('lift-jamb-face',silver,[x+s*.125,1.79,doorZ+.117],[.24,3.58,.031]);
  part('lift-jamb-seal',reveal,[x+s*.017,center,doorZ+.1415],[.033,height,.018]);
 }
 part('lift-entry-header-return',ceiling,[cx,height-soffit/2,doorZ],[clear,soffit,.20]);
 part('lift-lintel-face',fascia,[cx,3.35,doorZ+.116],[width+.01,.46,.03]);
 part('lift-lintel-seal',reveal,[cx,3.14,doorZ+.139],[width,.04,.016]);
 part('lift-cabin-sill',silver,[cx,.006,doorZ],[clear,.012,.20]);
 for(const dz of [-.058,.056])part('lift-guide',reveal,[cx,.013,doorZ+dz],[width-.015,.002,.012]);
 const screen=mat('#070a0e',{emissive:'#fff',emissiveIntensity:.84,roughness:.65});
 part('lift-indicator-case',reveal,[cx,3.35,doorZ+.142],[.64,.297,.025]);
 plane('lift-indicator',screen,[cx,3.35,doorZ+.156],.615,.275);
 const displays=new Map();
 function displayFloor(number){
  if(!displays.has(number))displays.set(number,texture(224,100,(c,w,h)=>{
   c.fillStyle='#080a10';c.fillRect(0,0,w,h);
   c.textBaseline='middle';c.textAlign='center';c.font='bold 82px monospace';
   c.fillStyle='#ff182a';c.fillText(number===0?'G':number+'F',w/2,54);
   c.fillStyle='rgba(5,7,10,.58)';
   for(let x=0;x<w;x+=5)c.fillRect(x,0,1,h);
   for(let y=0;y<h;y+=5)c.fillRect(0,y,w,1);
  }));
  screen.emissiveMap=displays.get(number);
  // The sill trim on the field return is higher than on the teaching floors.
  landingArrow.position.y=number===1?1.545:1.23;
  directionLabel.position.y=number===1?2.078:1.84;
 }

 // Split each leaf inside the pocket. The visible faces share the same
 // vertical light field and lap, without a second trim line midway across.
 const doorSkin=panelFinish(texture(8,256,(c,w,h)=>{
  wash(c,w,h,[[0,'#708699'],[.13,'#8aa3b9'],[.5,'#7892aa'],[.93,'#566d83'],[1,'#435979']]);
 }));
 const quarter=width/4,sections=[];
 const liftDoors=[-1,1].map(side=>{
  const group=new T.Group();group.name=side<0?'lift-door-left':'lift-door-right';
  group.position.set(cx+side*quarter,0,doorZ);lift.add(group);
  function section(name,m,x,z,w,d,motion){
   const object=part(name,m,[x,center,z],[w,height-2*(soffit+.001),d],group);
   sections.push({object,x,motion:motion*side});
  }
  // Telescopic panels pass on two separate tracks in the same pocket.
  // Keep the centre gasket on the leading track for the whole stroke.
  const leadingZ=.0235;
  section('lift-leading-panel',doorSkin,-side*(quarter*.5-.01),leadingZ,quarter+.012,.040,2*quarter+.04);
  section('lift-outer-panel',doorSkin,side*quarter*.5,-.021,quarter+.015,.045,quarter+.045);
  // A single gasket seals the meeting line from both sides.
  section('lift-meeting-edge',reveal,-side*(quarter-.002),leadingZ,.004,.043,2*quarter+.04);
  markDynamic(group);return group;
 });
 const pocketAt=Math.max(2*quarter/(2*quarter+.04),(quarter+.0075)/(quarter+.045));
 function placeLiftDoors(amount){
  const eased=amount*amount*(3-2*amount);
  for(const {object,x,motion} of sections)object.position.x=x+motion*eased;
  const extension=T.MathUtils.smoothstep(eased,pocketAt,1);
  for(const {seal,scale} of brushes){
   seal.visible=extension>0;
   if(seal.visible){
    seal.scale.z=scale*extension;
    seal.position.z=doorZ+pocketHalf*(1.-extension);
   }
  }
  for(const group of liftDoors)group.userData.openAmount=amount;
 }

 // Compact two-column panel. G sits to the left of 1 and 2. Preserve all
 // twelve destinations including 11, with a separate close/confirm key.
 const liftPanel=new T.Group();liftPanel.name='floor-selection';
 const pitch=.143,column=.175,rows=Math.ceil(Math.max(...OPEN_CAMPUS_MAPS.map(campusFloor))/2);
 // Compare the five shared rows with the open portal from the back
 // of the cabin. Scale the plate, labels and selection meshes together.
 const panelScale=.76,panelY=1.39,panelZ=front-.44,bodyH=pitch*rows+.032;
 liftPanel.scale.setScalar(panelScale);
 liftPanel.position.set(left,panelY,panelZ);lift.add(liftPanel);
 const casePaint=mat('#4c6176',{metalness:.22,roughness:.63,emissive:'#293649'});
 // Terminate the plate at 10. The extra floor sits on its own tab so
 // the empty top-right slot never reads as another, unlabeled key.
 const extraRow=OPEN_CAMPUS_MAPS.some(map=>campusFloor(map)===2*rows)?0:pitch;
 part('lift-key-plate',casePaint,[.016,-extraRow/2,0],[.031,bodyH-extraRow,.364],liftPanel);
 if(extraRow)part('lift-upper-tab',casePaint,[.016,(rows-1)*pitch/2+.016,column/2],[.031,pitch,column+.014],liftPanel);
 const bottom=-(rows-1)*pitch*.5;
 part('lift-ground-tab',casePaint,[.016,bottom,.182+column/2],[.031,pitch+.032,column],liftPanel);
 contact('lift-panel-shadow',left+.002,panelY-.017-extraRow*panelScale/2,panelZ,.37*panelScale,(bodyH-extraRow)*panelScale,Math.PI/2);
 const buttons=new Map();
 const keyFace=new T.PlaneGeometry(.117,.117);assets.add(keyFace);
 for(const map of OPEN_CAMPUS_MAPS){
  const n=campusFloor(map),row=n?Math.floor((n-1)/2):0,col=n?(n-1)%2:-1;
  const y=bottom+row*pitch,z=(.5-col)*column;
  const label=texture(96,96,c=>{
   c.fillStyle='#6a8099';c.fillRect(0,0,96,96);
   c.strokeStyle='#e5eef8';c.lineWidth=4;c.strokeRect(4,4,88,88);
   c.fillStyle='#fff';c.textAlign='center';c.textBaseline='middle';
   c.font='500 59px sans-serif';c.fillText(floorLabel(n),48,52,76);
  });
  const rim=mat('#1f2837',{metalness:.18,roughness:.64});
  const button=part('lift-key-'+floorLabel(n),rim,[.049,y,z],[.037,.126,.126],liftPanel);
  const face=mat('#9096a1',{map:label,emissiveMap:label,emissive:'#aabddb',roughness:.84});
  mesh(keyFace,face,[.068,y,z],[1,1,1],[0,Math.PI/2,0],liftPanel).castShadow=false;
  button.userData.floorMap=map;button.userData.floor=n;
  buttons.set(map,{rim,face});
 }
 function arrowPlate(inward){
  const map=texture(128,128,c=>{
   c.fillStyle=inward?'#7f9ebb':'#bac3c9';c.fillRect(0,0,128,128);
   c.fillStyle='#cd1223';
   for(const x of [12,116]){
    const root=inward?x:x===12?58:70;
    c.beginPath();c.moveTo(root,29);c.lineTo(inward?(x===12?59:69):x,64);c.lineTo(root,99);c.fill();
   }
  });
  return mat('#9ba0a9',{map,emissiveMap:map,emissive:inward?0:0x878787,roughness:.68});
 }
 const doorIndicator=arrowPlate(true);
 // Keep a blue-grey plate in shadow as well as a red, backlit symbol.
 doorIndicator.emissive.setHex(0x818b96);
 const confirm=part('lift-confirm',mat('#263140',{roughness:.84}),[.021,.065,-.319],[.043,.176,.176],liftPanel);
 plane('lift-confirm-face',doorIndicator,[.043,.065,-.319],.174,.174,Math.PI/2,liftPanel);
 confirm.userData.liftConfirm=true;
 markDynamic(liftPanel);liftPanel.visible=ELEVATOR_ENABLED;
 // Landing direction plaque stays outside the in-car selection ray.
 const signX=left-.608;
 const landingArrow=part('lift-landing-indicator',arrowPlate(false),[signX,1.23,doorZ+.123],[.307,.304,.038]);
 landingArrow.userData.animated=true;
 const directionLabel=print('next',signX-.004,1.84,doorZ+.105,.756,.756,0,true);
 directionLabel.userData.animated=true;

 let lastFloor,lastChoice,confirmLit=false;
 function lightKeys(map,state){
  const choice=state?.targetMap||state?.selectedMap;
  const ready=Boolean(state?.selectedMap&&state.canTravel);
  if(ready!==confirmLit){
   confirm.material.emissive.setHex(ready?0xb62c39:0);
   doorIndicator.emissive.setHex(ready?0xf28b96:0x818b96);confirmLit=ready;
  }
  if(map===lastFloor&&choice===lastChoice)return;
  lastFloor=map;lastChoice=choice;
  for(const [name,{rim,face}] of buttons){
   const current=name===map,selected=!current&&name===choice;
   rim.emissive.setHex(current?0xe7c747:selected?0xe22638:0);
   face.emissive.setHex(current?0xffed76:selected?0xff2736:0xaabddb);
   face.emissiveIntensity=current?2.6:selected?2.5:1.04;
   face.color.setHex(current?0xf6ed9f:selected?0xf78991:0x9096a1);
  }
 }
 return {lift,liftPanel,liftDoors,placeLiftDoors,lightKeys,displayFloor};
}
