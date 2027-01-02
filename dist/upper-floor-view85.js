import {streamedMap} from './streamed-map456.js?v=campus-456&rev=456';
import {hallPrintTexture,hallPrintUV} from './hall-signs448.js?v=campus-448&rev=450';
import {printAnswer} from './answer-card439.js?v=campus-439&rev=454';
import {isSupply} from './supply-list439.js?v=campus-439&rev=454';
import {createPageContact} from './desk-hand-shadows108.js?v=campus-285&rev=465';
import {DESK_DRAWER_TRAVEL} from './drawer-hand-target58.js?v=campus-334&rev=465';
import * as T from './vendor/three.module.js';
import {surfaceDetail} from './surface-detail330.js?v=campus-330&rev=330';
import {createDeskItem} from './game-actors.js?v=campus-334&rev=465';
import {CORRIDOR,CLASSROOM,CLASS_TURN,turnedClass,MAX_CAMPUS_SEATS} from './classroom-layout.js?v=campus-334&rev=465';
import {restDeskItem} from './prop-assets.js?v=campus-83';
import {SERVING_BELTS,SERVING_LAP,MEAL_COUNT,mealPortion,mealInReach,EXAM_QUESTIONS,EXAM_CARD_SLOTS} from './upper-floors85.js?v=campus-296&rev=454';

// Exam, 39:00. Keep the red-pen strip beyond the top edge of each sheet.
const paperWidth=.94,paperDepth=.596,paperY=.887;
const printWidth=1200,printHeight=760,answerStart=58,answerSize=24,answerBaseline=53;
function sheetRelief(x,y){
 const fold=.0018*Math.max(0,1-Math.abs(x)*4)*(1-.35*y*y);
 return .001+fold+.002*Math.abs(x)**6+.0025*Math.max(0,x*y)**7;
}
const paperFont='"PingFang SC","Microsoft YaHei",sans-serif';
const rowTop=.193,rowHeight=.120,columnLeft=.044,columnWidth=.465;
export function paperQuestion(u,v){
 const x=u-columnLeft,y=1-v-rowTop;
 if(x<0||x>=2*columnWidth||y<0||y>=6*rowHeight)return null;
 return Math.floor(x/columnWidth)*6+Math.floor(y/rowHeight);
}
// Mitre the belt at the elbow. Its centre vertices carry the same distance
// along the path as the server's dishes, including through the turn.
function runnerGeometry(run,width){
 const {path:[a,b,c],bend,length}=run;
 const dx=(b.x-a.x)/bend,dz=(b.z-a.z)/bend;
 const ex=(c.x-b.x)/(length-bend),ez=(c.z-b.z)/(length-bend);
 const points=[],uv=[],index=[];
 function section(x,z,nx,nz,d){
  const first=points.length/3;
  for(const side of [-1,0,1]){
   points.push(x+nx*side*width/2,0,z+nz*side*width/2);
   uv.push((side+1)/2,(d-.21)/(length-.42));
  }
  if(first)for(const i of [first-3,first-2])index.push(i,i+1,i+3,i+3,i+1,i+4);
 }
 section(a.x,a.z,-dz,dx,0);
 section(b.x-dx*width,b.z-dz*width,-dz,dx,bend-width);
 section(b.x,b.z,-dz-ez,dx+ex,bend);
 section(b.x+ex*width,b.z+ez*width,-ez,ex,bend+width);
 section(c.x,c.z,-ez,ex,length);
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(points,3));
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 geo.setIndex(index);geo.computeVertexNormals();return geo;
}
export function createUpperFloorView({hallPrints,daylight,scene,box,mat,texture,bakeStatic,drawerRecords}){
 const root=new T.Group();root.name='upper-floor-furnishings';root.visible=false;scene.add(root);
 const wings={},portions=[],paperSeats=new Map(),cards=[],cardPrint=new Map(),paperPrint=new Map();
 const geometry=new Set(),own=g=>(geometry.add(g),g);
 const prints=[];
 function printedMap(key){
  const t=streamedMap(key,new URL('./assets/posters/'+key+'190.webp',import.meta.url).href);
  t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;prints.push(t);return t;
 }
 const dishPool=new Map();
 let beltTexture=null;
 let mode=null,seats=[],held=null,activeCard=-1,lastPaper=null,liveSheet=null,examContact=null;
 function wing(name){const g=new T.Group();g.name=name;root.add(g);return g;}
 function surface(g,geo,material,x,y,z,flat=false){
  const m=new T.Mesh(geo,material);m.position.set(x,y,z);m.receiveShadow=true;
  if(flat)m.rotation.set(-Math.PI/2,0,Math.PI);g.add(m);return m;
 }
 function face(g,m,x,y,z,w,h,angle){
  const p=surface(g,own(new T.PlaneGeometry(w,h)),m,x,y,z);p.rotation.y=angle;return p;
 }
 function cafeteria(){
  const group=wing('cafeteria-serving-hall'),fixed=new T.Group();group.add(fixed);
  // Every straight and return panel has the same height. A vertical ramp
  // keeps the shadow under the overhanging cap continuous around the elbow.
  const underCap=texture(4,128,(c,w,h)=>{
   const g=c.createLinearGradient(0,0,0,h);
   g.addColorStop(0,'#ab7454');g.addColorStop(.045,'#eac3a5');g.addColorStop(.24,'#fff3e2');
   g.addColorStop(.69,'#fffdf5');g.addColorStop(1,'#d9cebc');c.fillStyle=g;c.fillRect(0,0,w,h);
  });
  // The broad apron catches light at its rolled edge. The reflected
  // orange falls onto the cupboard, not across the moving arrows.
  const apron=texture(4,64,(c,w,h)=>{
   const g=c.createLinearGradient(0,0,0,h);
   for(const [v,k] of [[0,'#ffc884'],[.045,'#efac66'],[.16,'#de8e49'],[.85,'#d88744'],[.97,'#c37439'],[1,'#874926']])g.addColorStop(v,k);
   c.fillStyle=g;c.fillRect(0,0,w,h);
  });
  const orange=surfaceDetail(mat('#c38344',{roughness:.46}),'enamel');
  const steel=surfaceDetail(mat('#bba486',{metalness:.45,roughness:.38}),'steel');
  const cream=surfaceDetail(mat('#e9d9c3',{map:underCap,roughness:.56}),'enamel',1.15);
  const lip=surfaceDetail(mat('#dccfbf',{map:apron,roughness:.47}),'polymer',1.1);
  steel.userData.campusReflection=.83;
  const runner=texture(256,512,(c,w,h)=>{
   // A soft edge shadow sits just inside the orange guides on the belt.
   const belt=c.createLinearGradient(0,0,w,0);
   for(const [u,color] of [[0,'#89624e'],[.045,'#a27961'],[.18,'#b98d72'],[.60,'#bc9377'],[.91,'#b78b70'],[.975,'#a87c61'],[1,'#895d44']])belt.addColorStop(u,color);
   c.fillStyle=belt;c.fillRect(0,0,w,h);
   // Draw the tread directly in the moving print. Object-space grain would
   // stay fixed while the arrows and food pass through both turns.
   let seed=89;
   const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
   for(let i=0;i<6200;i++){
    c.fillStyle=i%2?'rgba(255,242,213,.13)':'rgba(68,38,20,.10)';
    c.fillRect(rand()*w,rand()*h,1.5,1);
   }
   c.fillStyle='rgba(255,238,207,.075)';
   for(let y=1;y<h;y+=8)c.fillRect(0,y,w,1);
   c.fillStyle='rgba(70,52,43,.074)';
   for(let y=0;y<h;y+=8)c.fillRect(0,y,w,1.1);
   c.fillStyle='#edddc8';c.beginPath();c.moveTo(w*.5,h*.16);c.lineTo(w*.87,h*.76);c.quadraticCurveTo(w*.88,h*.79,w*.84,h*.79);c.lineTo(w*.16,h*.79);c.quadraticCurveTo(w*.12,h*.79,w*.13,h*.76);c.closePath();c.fill();
  });runner.wrapT=T.RepeatWrapping;runner.repeat.y=5;beltTexture=runner;
  const beltMat=mat('#e3d9ce',{map:runner,roughness:.70});
  for(const m of [beltMat,orange,steel,cream,lip])daylight?.bind(m,'fixture');
  for(const b of SERVING_BELTS)for(const run of b.runs){
   const {long,arm}=run;
   // Separate cabinet and steel feet leave the visible strip of floor in
   // 32:53. Both pieces of the countertop exactly cover their colliders.
   for(const part of [long,arm]){
    const x=(part.minX+part.maxX)/2,z=(part.minZ+part.maxZ)/2;
    const w=part.maxX-part.minX,d=part.maxZ-part.minZ;
    // 32:50–33:00. The belt has a thin rolled apron, a recessed
    // carcass and visible clearance beneath it. The two long rails sit
    // on corner posts with a low stretcher at each exposed end.
    const apronHeight=.085,carcassBase=.235,under=b.top-apronHeight;
    box(lip,[x,b.top-apronHeight/2,z],[w,apronHeight,d],null,fixed);
    box(cream,[x,(under+carcassBase)/2,z],[w-.098,under-carcassBase,d-.098],null,fixed);
    const dx=w/2-.072,dz=d/2-.072;
    for(const sx of [-1,1])for(const sz of [-1,1]){
     box(steel,[x+sx*dx,under/2,z+sz*dz],[.052,under,.052],null,fixed);
    }
    for(const sign of [-1,1]){
     if(part===long)box(steel,[x,.103,z+sign*dz],[dx*2-.052,.031,.031],null,fixed);
     else box(steel,[x+sign*dx,.103,z],[.031,.031,dz*2-.052],null,fixed);
    }
   }
   const top=surface(fixed,own(runnerGeometry(run,b.width-.12)),beltMat,0,b.top+.001,0);
   top.name='serving-run-'+run.key;
   // Stop the guide at the inside corner so no lip crosses the food.
   const side=Math.sign(b.x),end=run.front?-1:1;
   const bend=run.path[1],gap=run.front?long.maxZ:long.minZ;
   for(const sign of [-1,1]){
    // Butt the strips together above the apron. Their old outside
    // faces intersected the long fascia for its entire length.
    const x=b.x+sign*side*(b.width/2-.018);
    const z=bend.z+sign*end*(b.width/2-.018);
    const tip=side>0?arm.minX:arm.maxX;
    const stop=z-end*.018,corner=x+side*.018;
    box(orange,[x,b.top+.003,(gap+stop)/2],[.036,.006,Math.abs(gap-stop)],null,fixed);
    box(orange,[(tip+corner)/2,b.top+.003,z],[Math.abs(tip-corner),.006,.036],null,fixed);
   }
  }
  // The gold double rim belongs to the upper half of the wall. Keep the
  // plate on the yellow band and the phone outside the edge of the frame.
  const label=hallPrints?.dining||hallPrintTexture('dining');
  if(!hallPrints)prints.push(label);
  const signZ=CORRIDOR.minZ+6.97,signY=2.34,signH=2.08,signW=4.27;
  const gold=mat('#e8a337',{roughness:.55});
  box(orange,[CORRIDOR.maxX-.029,signY,signZ],[.058,signH+.184,signW+.184],null,fixed);
  box(gold,[CORRIDOR.maxX-.059,signY,signZ],[.026,signH+.128,signW+.128],null,fixed);
  box(orange,[CORRIDOR.maxX-.073,signY,signZ],[.012,signH+.052,signW+.052],null,fixed);
  const sign=face(fixed,mat('#fff',{map:label}),CORRIDOR.maxX-.082,signY,signZ,signW,signH,-Math.PI/2);
  sign.name='cafeteria-hall-sign';hallPrintUV(sign.geometry,'canteen');
  const cutlery=texture(640,240,(c,w,h)=>{
   c.fillStyle='#fff7de';c.strokeStyle=c.fillStyle;c.lineWidth=9;c.lineCap='round';
   c.beginPath();c.arc(w*.50,h*.51,h*.44,0,2*Math.PI);c.fill();
   c.strokeStyle='#efbc67';c.lineWidth=3;c.beginPath();c.arc(w*.50,h*.51,h*.35,0,2*Math.PI);c.stroke();
   c.strokeStyle=c.fillStyle;c.lineWidth=8;
   c.beginPath();for(const x of [148,160,172]){c.moveTo(x,23);c.lineTo(x,81);}
   c.moveTo(148,72);c.quadraticCurveTo(160,117,172,72);c.moveTo(160,94);c.lineTo(160,214);c.stroke();
   c.beginPath();c.moveTo(474,22);c.quadraticCurveTo(444,56,454,128);c.lineTo(466,128);c.lineTo(466,212);c.quadraticCurveTo(469,221,475,212);c.closePath();c.fill();
  });
  face(fixed,mat('#fff',{map:cutlery,transparent:true,alphaTest:.25}),CORRIDOR.maxX-.078,.61,signZ,2.37,.89,-Math.PI/2);
  bakeStatic?.(fixed);
  for(let id=0;id<MEAL_COUNT;id++){
   const carrier=new T.Group();carrier.name='serving-portion-'+id;group.add(carrier);
   portions.push({carrier,dish:null,model:null});
  }
  return group;
 }
 function drawSheet(c,w,h,answered=0,hint=null){
  // The fold and lifted margins are already in the mesh. Give the pressed
  // crease a narrow band of darker stock, underneath the changing print.
  const stock=c.createLinearGradient(0,0,w,0);
  for(const [u,color] of [[0,'#edeae2'],[.035,'#faf9f4'],[.462,'#faf9f4'],[.496,'#e8e5db'],[.5,'#fffef8'],[.53,'#faf9f4'],[.965,'#faf9f4'],[1,'#edeae2']])stock.addColorStop(u,color);
  c.fillStyle=stock;c.fillRect(0,0,w,h);
  const printFont='"Songti SC","SimSun",serif';
  c.fillStyle='#252421';c.textAlign='center';c.font='bold 25px '+printFont;c.fillText('期末考试',w/2,h*.10);
  c.strokeStyle='#bfbbb1';c.lineWidth=1;c.beginPath();c.moveTo(w*.5,h*.15);c.lineTo(w*.5,h*.92);c.stroke();
  c.textAlign='left';
  for(const [i,[question,answer]]of EXAM_QUESTIONS.entries()){
   const x=(columnLeft+Math.floor(i/6)*columnWidth)*w,y=(rowTop+i%6*rowHeight)*h;
   if(i===hint){c.fillStyle='#d6ebbd';c.fillRect(x-7,y,w*.439,h*rowHeight-3);}
   c.fillStyle='#312f2b';c.font='20px '+printFont;c.fillText((i+1)+'．'+question,x,y+24,w*.43);
   if(answered&(1<<i)){c.fillText('答：',x+12,y+52);c.font=answerSize+'px '+paperFont;c.fillStyle='#b92d31';c.fillText(answer,x+answerStart,y+answerBaseline);}
  }
 }
 function cardMaterial(n){
  if(!cardPrint.has(n)){
   const tex=texture(320,512,(c,w,h)=>{
    printAnswer(c,w,h,n);
   });
   cardPrint.set(n,surfaceDetail(mat('#fff',{map:tex,side:T.DoubleSide,roughness:.94}),'paper'));
  }return cardPrint.get(n);
 }
 function deskPaper(){
  const group=wing('examination-room'),plane=own(new T.PlaneGeometry(paperWidth,paperDepth,12,6)),card=own(new T.PlaneGeometry(.20,.32));
  // A player's answers update the print layer only. Use the same uncoated
  // stock for the live copy and every unmarked sheet in the classroom.
  const sheetMaterial=()=>surfaceDetail(mat('#eeeae3',{map:texture(printWidth,printHeight,drawSheet),roughness:.98}),'paper');
  const clean=sheetMaterial();
  const leaf=plane.attributes.position;
  for(let i=0;i<leaf.count;i++){
   const x=leaf.getX(i)/(paperWidth*.5),y=leaf.getY(i)/(paperDepth*.5);
   leaf.setZ(i,sheetRelief(x,y));
  }
  plane.computeVertexNormals();
  // The 42:20 classroom view shows a long banner almost as wide as the
  // blackboard. Crop the plain margins, keeping the printed glyphs square.
  const banner=printedMap('exam'),width=6.65,height=.812,turn=turnedClass('exam');
  banner.repeat.set(width/height/(1080/378)*.43,.43);banner.offset.set((1-banner.repeat.x)/2,.285);
  face(group,mat('#fff',{map:banner}),turn?CLASS_TURN.x:0,3.93,
   turn?CLASSROOM.minZ+.038:CLASSROOM.maxZ-.038,width,height,turn?0:Math.PI).name='exam-front-banner';
  liveSheet=sheetMaterial();
  for(const m of [clean,liveSheet])daylight?.bind(m,'fixture');
  examContact=createPageContact(liveSheet);
  paperPrint.set('blank',clean);
  const cardBack=surfaceDetail(mat('#faf2da',{side:T.DoubleSide,roughness:.94}),'paper');
  for(let id=0;id<MAX_CAMPUS_SEATS;id++){
   const desk=new T.Group();group.add(desk);desk.name='exam-writing-place-'+id;
   const sheet=surface(desk,plane,clean,0,paperY,-.035,true);sheet.name='exam-paper-'+id;
   const back=surface(desk,card,cardBack,.14,.977,-.52);back.rotation.set(-.41,Math.PI,0,'YXZ');back.visible=false;
   paperSeats.set(id,{desk,sheet,back});
  }
  for(let id=0;id<EXAM_CARD_SLOTS;id++){const cardMesh=surface(group,card,cardMaterial(id),0,0,0,true);cardMesh.name='drawer-answer-card-'+id;cards.push(cardMesh);}
  held=surface(group,own(new T.PlaneGeometry(.25,.40)),cardMaterial(0),0,0,0);held.name='answer-card-in-hand';
  return group;
 }
 function setSeats(next){
  seats=next;
  if(mode!=='exam')return;
  for(const {desk} of paperSeats.values())desk.visible=false;
  for(const s of seats){const place=paperSeats.get(s.id);if(!place)continue;place.desk.visible=true;place.desk.position.set(s.deskX,0,s.deskZ);place.desk.scale.set(s.unit??1,1,s.unit??1);place.desk.rotation.y=s.yaw||0;}
 }
 function setMap(map){
  if(held)held.visible=false;
  for(const {back} of paperSeats.values())back.visible=false;
  mode=map==='cafeteria'||map==='exam'?map:null;root.visible=!!mode;
  if(mode&&!wings[mode])wings[mode]=mode==='exam'?deskPaper():cafeteria();
  for(const [key,wing]of Object.entries(wings))wing.visible=key===mode;
  if(mode==='exam')setSeats(seats);
 }
 function update(state,dt=0){
  if(!mode||!state)return;
  if(mode==='cafeteria'){
   const elapsed=Math.max(0,state.sceneElapsed??state.elapsed??0);
   beltTexture.offset.y=-(elapsed/SERVING_LAP*beltTexture.repeat.y)%1;
   for(const [id,r]of portions.entries()){
    const p=mealPortion(id,elapsed);r.carrier.visible=state.mealsTaken?.[id]!==p.lap;
    r.carrier.position.set(p.x,p.y,p.z);
    // Both sides of a folded carton are printed. A quarter turn shows
    // its wide face to the two rows of diners along each long run.
    r.carrier.rotation.y=isSupply(p.dish)&&p.dish!=='cakeSlice'
      ? Math.atan2(-p.x/3.84,Math.sign(-p.z)*Math.max(0,3.84-Math.abs(p.x))*3) : 0;
    r.lap=p.lap;
    if(r.dish!==p.dish){
     if(r.model){r.carrier.remove(r.model);dishPool.get(r.dish).push(r.model);}
     if(!dishPool.has(p.dish))dishPool.set(p.dish,[]);
     let model=dishPool.get(p.dish).pop();
     if(!model){
      model=createDeskItem(p.dish);
      if(p.dish==='drink'||isSupply(p.dish)&&!['steamedBun','cakeSlice','friedChicken'].includes(p.dish))model.rotation.x=-Math.PI/2;
      if(p.dish==='snack')model.rotation.x=-Math.PI*.45;
      restDeskItem(model,-.012);
     }
     r.carrier.add(model);r.dish=p.dish;r.model=model;
    }
   }return;
  }
  const p=state.player,exam=state.exam,seat=p?.seated&&!p.officeChair?seats.find(s=>s.id===p.seatId):null;
  const place=seat&&paperSeats.get(seat.id);
  for(const spot of paperSeats.values())spot.back.visible=false;
  for(const actor of state.students||[]){
   const spot=paperSeats.get(actor.seatId);
   if(spot?.readerHand&&actor.readingAnswer&&!actor.isPlayer&&actor.seated&&!actor.caught&&!actor.officeChair){
    const hand=spot.readerHand;
    if(spot.back.parent!==hand)hand.add(spot.back);
    spot.back.position.set(.066,.125,-.03);spot.back.rotation.set(-.50,Math.PI,.08,'YXZ');spot.back.visible=true;
   }
  }
  for(const spot of paperSeats.values())spot.readerHand=null;
  if(lastPaper!==place){if(lastPaper)lastPaper.sheet.material=paperPrint.get('blank');lastPaper=place;activeCard=-1;for(const card of cards)delete card.userData.question;}
  if(place&&exam){
   const key=exam.answered+'-'+exam.hint;
   if(liveSheet.userData.key!==key){const map=liveSheet.map,c=map.image?.getContext?.('2d');if(c){drawSheet(c,map.image.width,map.image.height,exam.answered,exam.hint);map.needsUpdate=true;}liveSheet.userData.key=key;}place.sheet.material=liveSheet;
  }
  // Hide only the held slot. Older room snapshots may have a two-slot tray.
  const extension=place?(drawerRecords?.get(seat.id)?.open??1):0;
  const heldSlot=exam?.cardSlot??exam?.cards?.indexOf(exam.card);
  for(const [id,c]of cards.entries()){
   if(!place||!exam||exam.complete||!state.drawer?.open||extension<=.12){c.visible=false;continue;}
   c.userData.question=exam.cards[id];
   c.visible=c.userData.question!=null&&(!exam.mode||exam.mode==='card'&&id!==heldSlot);
   if(!c.visible)continue;
   if(c.parent!==place.desk)place.desk.add(c);
   c.position.set(((exam.cards.length-1)/2-id)*.232,.671,-.138-DESK_DRAWER_TRAVEL*extension);
   c.material=cardMaterial(c.userData.question);
  }
  const reading=!!(place&&exam?.mode==='card');
  if(reading&&(!held.visible||activeCard!==exam.card)){
   // Raise the paper towards the direction in which it was picked up.
   // Lock this pose until the slip is returned, so free look stays independent.
   const yaw=(p.yaw??seat.yaw??0)-(seat.yaw||0);
   const turn=T.MathUtils.clamp(Math.atan2(Math.sin(yaw),Math.cos(yaw)),-1.05,1.05);
   const depth=Number.isFinite(seat.x)?Math.hypot(seat.deskX-seat.x,seat.deskZ-seat.z)/(seat.unit??1):.78;
   slipPose.position.set(.048*Math.cos(turn)+.173*Math.sin(turn),.964,-depth+.173*Math.cos(turn)-.048*Math.sin(turn));
   slipPose.rotation.set(-1.22,Math.PI+turn,.035,'YXZ');slipPose.updateMatrix();
   held.material=cardMaterial(exam.card);activeCard=exam.card;
  }
  held.visible=reading;
 }
 function setReaderHand(id,hand){const place=paperSeats.get(id);if(place)place.readerHand=hand;}
 // Pose the wrist relative to its desk. Mount the printed slip in the hand's
 // render pass so the thumb can cover the front and the index sit behind it.
 const slipPose=new T.Object3D(),slipIndex=new T.Vector3(),slipThumb=new T.Vector3();
 // The large reading sheet has its own desk-space reference. Pose the
 // wrist from the sheet so turning to look around never moves the text.
 const slipGrip={
  Thumb:[.694882,-.214809,-.115892,.711042,.479327],
  Index:[-.339735,.043602,.403083,.078816],
  Middle:[.024535,.256423,.326388,-.108099],
  Pinky:[.064490,.367865,.264389,-.389376]
 };
 const slipWrist=new T.Quaternion(.48012977,.83459818,-.0861942,-.25591372).normalize();
 const sheetRotation=new T.Quaternion(),parentRotation=new T.Quaternion();
 function gripAnswerSlip(hand,poseFingers){
  if(mode!=='exam'||!held?.visible||!hand||!lastPaper)return;
  const palm=hand.group;
  lastPaper.desk.updateWorldMatrix(true,false);
  slipPose.matrixWorld.multiplyMatrices(lastPaper.desk.matrixWorld,slipPose.matrix);
  const fitted=poseFingers?.('Left',slipGrip);
  if(fitted){
   sheetRotation.setFromRotationMatrix(slipPose.matrixWorld);
   palm.parent.getWorldQuaternion(parentRotation).invert();
   palm.quaternion.copy(parentRotation).multiply(sheetRotation).multiply(slipWrist);
   palm.position.set(-.170908,-.1861755,-.0185461).applyMatrix4(slipPose.matrixWorld);
   palm.parent.worldToLocal(palm.position);
  }else{
   hand.setCurl(.52);
   slipIndex.set(-.113,-.128,-.005).applyMatrix4(slipPose.matrixWorld);
   palm.parent.worldToLocal(slipIndex);
   palm.position.copy(slipIndex).sub(hand.indexTip().multiply(palm.scale).applyQuaternion(palm.quaternion));
  }
  palm.updateWorldMatrix(true,false);
  if(held.parent!==palm)palm.add(held);
  held.matrix.multiplyMatrices(held.matrix.copy(palm.matrixWorld).invert(),slipPose.matrixWorld);
  held.matrix.decompose(held.position,held.quaternion,held.scale);
  if(!fitted){
   slipThumb.set(-.096,-.123,.005).applyMatrix4(slipPose.matrixWorld);
   hand.aimThumb(palm.worldToLocal(slipThumb));
  }
  return held;
 }
 function penContact(s){
  if(mode!=='exam'||s?.exam?.mode!=='paper'||!s.player?.seated)return null;
  const p=s.player,seat=seats.find(v=>v.id===p.seatId);if(!seat)return null;
  const q=s.exam.hint;
  // Follow the printed red answer from its first glyph to its last.
  // The same progress drives the tip on a rotated or networked desk.
  const progress=s.player.penWriting?T.MathUtils.clamp(s.exam.progress||0,0,1):0;
  const letters=EXAM_QUESTIONS[q]?.[1].length||1;
  const stroke=progress*letters*2*Math.PI;
  const u=q==null?.80:columnLeft+Math.floor(q/6)*columnWidth+
   (answerStart+answerSize*(.22+(letters-.44)*progress+.1*Math.sin(stroke*2)))/printWidth;
  const v=q==null?.20:1-rowTop-q%6*rowHeight-
   (answerBaseline-answerSize*.4+6*Math.sin(stroke*2.5))/printHeight;
  const y=paperY+sheetRelief(2*u-1,2*v-1);
  const x=-(u-.5)*paperWidth,z=(v-.5)*paperDepth-.035,a=seat.yaw||0;
  const k=seat.unit??1;
  const dx=(seat.deskX-p.x)/k+Math.cos(a)*x+Math.sin(a)*z;
  const dz=(seat.deskZ-p.z)/k-Math.sin(a)*x+Math.cos(a)*z;
  return {x:-Math.cos(a)*dx+Math.sin(a)*dz,y,z:-Math.sin(a)*dx-Math.cos(a)*dz};
 }
 function targets(s){
  const p=s.player;if(!mode||!p||s.role==='teacher'||s.stage!=='class'||p.caught)return [];
  if(mode==='cafeteria')return s.drawer?.drawnSlot==null?portions.flatMap(({carrier,lap},id)=>carrier.visible&&mealInReach(p,carrier.position)?[{object:carrier,kind:'meal',id,lap}]:[]):[];
  if(!p.seated||p.officeChair||!s.exam||s.exam.mode==='card')return [];
  const sheet=paperSeats.get(p.seatId)?.sheet;
  if(s.exam.mode==='paper')return sheet?[{kind:'exam-question',object:sheet,id:p.seatId}]:[];
  const answers=s.exam.complete?[]:cards.flatMap((object,id)=>object.visible?[{object,kind:'exam-card',id}]:[]);
  return sheet&&!s.drawer?.open?[{object:sheet,kind:'exam-paper',id:p.seatId},...answers]:answers;
 }
 function target(kind,id,s){
  if(kind==='meal')return portions[id]?.carrier;
  if(kind==='exam-card')return cards[id];
  if(kind==='exam-paper')return paperSeats.get(id)?.sheet;
  if(kind==='exam-question')return paperSeats.get(s?.player?.seatId)?.sheet;
  return null;
 }
 return {root,setMap,setSeats,update,targets,target,setReaderHand,gripAnswerSlip,penContact,updateExamContact(alignment,pen){return examContact?.(alignment,pen);},dispose(){for(const t of prints)t.dispose();held?.removeFromParent();for(const {back} of paperSeats.values())back.removeFromParent();for(const g of geometry)g.dispose();scene.remove(root);}};
}
