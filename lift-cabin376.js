import * as T from './vendor/three.module.js';
import {liftPlan as plan} from './campus-ends.js?v=campus-101&rev=376';
import {campusFloor,ELEVATOR_ENABLED} from './classroom-layout.js?v=campus-334&rev=376';
import {OPEN_CAMPUS_MAPS,floorLabel} from './campus-destinations.js?v=campus-334&rev=376';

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
 const corners=[[0,'#0e233e72'],[.035,'#0b254434'],[.16,'#13355200'],[.84,'#13355200'],[.965,'#0b254434'],[1,'#0e233e72']];
 function panelFinish(map){
  const m=mat('#596169',{map,emissiveMap:map,emissive:'#ffffff',emissiveIntensity:.90,metalness:.045,roughness:.94});
  // Sun shadow maps end inside the lift on some floors. Limit the external
  // light contribution to avoid a sharp line through the key plate.
  m.onBeforeCompile=shader=>{
   shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',
    'outgoingLight=mix(totalEmissiveRadiance,outgoingLight,.045);\n#include <opaque_fragment>');
  };
  m.customProgramCacheKey=()=>'lift-diffuse-376';
  return m;
 }
 const wall=panelFinish(texture(256,256,(c,w,h)=>{
  wash(c,w,h,[[0,'#668098'],[.028,'#9eb6ce'],[.13,'#91a5b6'],[.39,'#7d91a6'],[.78,'#60768d'],[.96,'#506882'],[1,'#394f6a']]);
  wash(c,w,h,corners,true);
 }));
 const deck=panelFinish(texture(256,256,(c,w,h)=>{
  wash(c,w,h,[[0,'#44607c'],[.06,'#6e8ba9'],[.25,'#778b9d'],[.68,'#798da0'],[.95,'#7692b0'],[1,'#59718f']]);
  wash(c,w,h,corners,true);
 }));
 const deckFloor=floor(left,right,back,front+.2,deck,lift);
 const {position,uv}=deckFloor.geometry.attributes;
 for(let i=0;i<uv.count;i++)uv.setXY(i,.5+position.getX(i)/width,.5+position.getZ(i)/(depth+.2));
 const ceiling=mat('#192030',{emissive:'#354961',roughness:.88});
 const reveal=mat('#172130',{emissive:'#10121a',metalness:.17,roughness:.69});
 const silver=mat('#656960',{metalness:.27,roughness:.56,emissive:'#30343c'});
 for(const x of [left-.1,right+.1])part('lift-cabin-side-wall',wall,[x,center,mid],[.2,height,depth]);
 part('lift-cabin-back-wall',wall,[cx,center,back-.1],[width+.4,height,.2]);
 part('lift-cabin-ceiling',ceiling,[cx,height+.08,mid-.1],[width+.4,.16,depth+.2]);
 const lamp=mat('#18202c',{emissive:'#d6eaff',emissiveIntensity:.94,roughness:.94});
 for(const i of [-1,1])for(const j of [-1,1]){
  const o=part('lift-light',lamp,[cx+i*width*.238,height-.005,mid+j*depth*.245],[width*.32,.009,depth*.318]);
  o.castShadow=false;
 }

 // The shallow display cases and control plate leave a local contact shadow.
 const shade=texture(128,128,(c,w,h)=>{
  for(let i=0;i<16;i++){
   c.fillStyle='rgba(12,24,47,.12)';c.fillRect(i,i,w-i*2,h-i*2);
  }
 });
 const shadeMat=mat('#151f33',{map:shade,transparent:true,opacity:.42,depthWrite:false,roughness:1});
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
  plane('lift-'+name,m,[x,y,z],w,h,angle);
 }
 print('thanks',cx,1.78,back,1.81,1.02);
 print('science',left,1.89,mid-.45,.76,1.14,Math.PI/2);
 print('welcome',right,1.89,mid,1.05,1.575,-Math.PI/2);

 // A recess separates the clear opening from the graphite landing frame.
 const fascia=mat('#444740',{metalness:.19,roughness:.72});
 for(const [x,s] of [[left,-1],[right,1]]){
  part('lift-entry-steel-reveal',reveal,[x+s*.046,center,doorZ],[.10,height,.204]);
  part('lift-jamb-face',silver,[x+s*.125,1.79,doorZ+.117],[.24,3.58,.031]);
  part('lift-jamb-seal',reveal,[x+s*.017,center,doorZ+.137],[.033,height,.018]);
 }
 part('lift-entry-header-return',reveal,[cx,height+.027,doorZ],[width,.056,.204]);
 part('lift-lintel-face',fascia,[cx,3.35,doorZ+.116],[width+.01,.46,.03]);
 part('lift-lintel-seal',reveal,[cx,3.14,doorZ+.138],[width,.04,.016]);
 part('lift-cabin-sill',silver,[cx,.006,doorZ],[width,.012,.20]);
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
   const object=part(name,m,[x,center,z],[w,height+.002,d],group);
   sections.push({object,x,motion:motion*side});
  }
  section('lift-leading-panel',doorSkin,-side*(quarter*.5-.01),0,quarter+.012,.087,2*quarter+.04);
  section('lift-outer-panel',doorSkin,side*quarter*.5,.003,quarter+.015,.085,quarter+.045);
  // A single gasket seals the meeting line from both sides.
  section('lift-meeting-edge',reveal,-side*(quarter-.002),0,.004,.086,2*quarter+.04);
  markDynamic(group);return group;
 });
 function placeLiftDoors(amount){
  const eased=amount*amount*(3-2*amount);
  for(const {object,x,motion} of sections)object.position.x=x+motion*eased;
  for(const group of liftDoors)group.userData.openAmount=amount;
 }

 // Compact two-column panel. G sits to the left of 1 and 2. Preserve all
 // twelve destinations including 11, with a separate close/confirm key.
 const liftPanel=new T.Group();liftPanel.name='floor-selection';
 const pitch=.143,column=.175,rows=Math.ceil(Math.max(...OPEN_CAMPUS_MAPS.map(campusFloor))/2);
 // Compare the five shared rows with the open portal from the back
 // of the cabin. Scale the plate, labels and selection meshes together.
 const panelScale=.82,panelY=1.30,panelZ=front-.54,bodyH=pitch*rows+.032;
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
 part('lift-landing-indicator',arrowPlate(false),[signX,1.23,doorZ+.123],[.307,.304,.038]);
 print('next',signX-.004,1.82,doorZ+.105,.756,.756,0,true);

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
