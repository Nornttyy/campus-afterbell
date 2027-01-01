import {mealAt, BUFFET_MENU} from './supply-list439.js?v=campus-439&rev=441';
// The camera passes between two separate counters at 32:51. The returns
// face inwards at the board and rear wall (32:49, 32:52 and 38:33).
// Retain the original end lines, desktop clearance, slot IDs and lap clock.
// Widths and aisle clearances are fitted to the classroom and desk meshes.
const width=.96,top=1.055,half=width/2,tip=.86;
const minZ=-6.55,maxZ=7.10;
export const SERVING_AISLE=Object.freeze({minZ:.92,maxZ:2.10});
export const SERVING_LAP=(maxZ-minZ-.42)/.53;
function lane(x,id){
 const side=Math.sign(x);
 function run(front){
  const key=id+(front?'-front':'-rear');
  const end=front?minZ:maxZ,elbow=end+(front?half:-half);
  const gap=front?SERVING_AISLE.minZ:SERVING_AISLE.maxZ;
  const solid=(name,x1,x2,z1,z2)=>Object.freeze({id:'serving-counter-'+key+'-'+name,
   minX:Math.min(x1,x2),maxX:Math.max(x1,x2),minZ:Math.min(z1,z2),maxZ:Math.max(z1,z2),minY:0,maxY:top});
  const long=solid('long',x-half,x+half,end,gap);
  const arm=solid('arm',side*tip,x-side*half,elbow-half,elbow+half);
  const point=(x,z)=>Object.freeze({x,z});
  const path=[point(side*tip,elbow),point(x,elbow),point(x,gap)];
  if(front!==(id===0))path.reverse();
  const distance=(a,b)=>Math.hypot(b.x-a.x,b.z-a.z);
  const bend=distance(path[0],path[1]),length=bend+distance(path[1],path[2]);
  return Object.freeze({key,front,long,arm,path:Object.freeze(path),bend,length});
 }
 return Object.freeze({id,x,minZ,maxZ,width,top,runs:Object.freeze([run(true),run(false)])});
}
export const SERVING_BELTS=Object.freeze([lane(-3.84,0),lane(3.84,1)]);
export const SERVING_SOLIDS=Object.freeze(SERVING_BELTS.flatMap(b=>b.runs.flatMap(r=>[r.long,r.arm])));
export const CAFETERIA_SEATS=Object.freeze([4.82,2.55,-.37,-2.65,-4.93].flatMap((deskZ,row)=>
 SERVING_BELTS.flatMap(b=>[-1,1].map((side,i)=>{
  const col=2*b.id+i,deskX=b.x+side*(b.width/2+.60+.02);
  return Object.freeze({id:row*4+col,row,col,deskX,deskZ,x:deskX,z:deskZ+.78,yaw:Math.PI,map:'cafeteria',pattern:'counter-rows'});
 }))
));
export const SERVING_MENU=BUFFET_MENU;
export const MEAL_COUNT=10;
export function mealPortion(id,time=0){
 if(!Number.isInteger(id)||id<0||id>=MEAL_COUNT)return null;
 const count=MEAL_COUNT/2,belt=SERVING_BELTS[Math.floor(id/count)],slot=id%count;
 // Three slots on the longer front run, two on the rear one. A meal
 // belongs to one physical L for its whole lap, never crossing the aisle.
 const run=belt.runs[slot%2];
 const travel=slot/count+Math.max(0,time)/SERVING_LAP,lap=Math.floor(travel);
 const span=run.length-.42,offset=(travel-lap)*span,distance=offset+.21;
 const i=distance<run.bend?0:1,a=run.path[i],b=run.path[i+1];
 const t=i?(distance-run.bend)/(run.length-run.bend):distance/run.bend;
 const dish=mealAt(id,lap);
 return {id,lap,action:dish,dish,x:a.x+(b.x-a.x)*t,y:belt.top+.012,z:a.z+(b.z-a.z)*t,edge:Math.min(offset,span-offset)};
}
export function mealInReach(p,portion){return !!portion&&Math.hypot(p.x-portion.x,p.z-portion.z)<1.72;}
export const EXAM_QUESTIONS=Object.freeze([
 ['上课铃迟到了，谁来罚它站门口？','下课铃'],
 ['粉笔写完自己的遗书，还剩下什么？','一地遗言'],
 ['作业本说它被狗吃了。这句话谁写的？','狗'],
 ['黑板擦擦掉了值日表，今天谁值日？','黑板擦'],
 ['蜗牛从第一排爬去交卷，要带什么？','毕业证'],
 ['课桌吞了我的便当，哪个抽屉会打嗝？','装汽水的那个'],
 ['体育老师请假了，跳绳代课先点谁？','两个摇绳的'],
 ['饭卡余额是负数，去食堂能打到什么？','一勺欠饭'],
 ['同桌的影子举手了，该叫谁答题？','关灯的人'],
 ['橡皮想把昨天擦掉，先擦哪里？','日历的背面'],
 ['电风扇转了一节课，为什么还在原地？','它没交走读证'],
 ['监考老师也是一道题，交卷时要交谁？','把老师交上去']
]);
export const QUESTION_COUNT=EXAM_QUESTIONS.length;
export const EXAM_CARD_SLOTS=3;
export const validCardSlot=slot=>Number.isInteger(slot)&&slot>=0&&slot<EXAM_CARD_SLOTS;

// Keep unread slips in their own positions. A read slip is replaced only
// when put back. Never deal a solved question or duplicate a live hint.
export function examCards(actor,now){
 let used=actor._examAnswers||0;
 for(const h of actor._examHints||[])if(h.until>now)used|=1<<h.question;
 const tray=Array(EXAM_CARD_SLOTS).fill(null);
 for(let slot=0;slot<tray.length;slot++){
  const q=actor._examTray?.[slot];
  if(q==null||used&(1<<q))continue;
  tray[slot]=q;used|=1<<q;
 }
 let cursor=((actor.seatId??0)*2+(actor._examReads||0))%QUESTION_COUNT;
 for(let slot=0;slot<tray.length;slot++){
  if(tray[slot]!=null)continue;
  for(let i=0;i<QUESTION_COUNT;i++){
   const q=cursor;cursor=(cursor+1)%QUESTION_COUNT;
   if(used&(1<<q))continue;
   tray[slot]=q;used|=1<<q;break;
  }
 }
 return tray;
}
