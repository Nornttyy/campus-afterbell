// Slots run clockwise from twelve o'clock. Times are in seconds on the
// simulation clock. Neither the camera nor the walk cycle drives the beat.
function entry(id,label,page,slot,lead,rise,full=false){
  return Object.freeze({id,label,page,slot,lead,rise,full,duration:full?12:8});
}
export const GESTURES=Object.freeze([
  entry('cross','双手交叉',0,0,.16,.11),
  entry('defy','双手鄙视',0,1,.09,.24),
  entry('rex','霸王龙',0,2,0,.14,true),
  entry('sway','摇摆舞步',0,3,0,.13,true),
  entry('sign','以下犯上',0,4,.19,.08),
  entry('point','指向前方',0,5,.13,.13),
  entry('fan','扇鼻',0,6,.03,.14,true),
  entry('down','双手倒赞',0,7,.09,.15),
  entry('like','竖拇点赞',1,1,.22,.18),
  entry('shrug','摊手无奈',1,2,.22,.18)
]);
const byId=new Map(GESTURES.map(g=>[g.id,g]));
export const gestureById=id=>byId.get(id);
export const validGestureArgs=args=>Array.isArray(args)&&args.length===1&&(args[0]===null||byId.has(args[0]));
export const LOWER_TIME=.095;
export function gestureBlock(g,p,busy=false){
  if(!g||!p||p.id<0)return '仅学生可用';
  if(p.captivity==='stunned'||p.stunLeft>0||p.still||p.hiddenInShadow)return '暂时无法做动作';
  if(p.onBed||p.mapActivity)return '先结束当前互动';
  if(busy||p.penTaken||p.computerActive||p.broomHook!=null||p.readingAnswer||p.eating||p.bookRaised)return '先腾出双手';
  if(g.full&&(p.seated||p.captivity==='bound'||p.captivity==='carried'))return '需要站立';
  return '';
}
export function gestureFrame(event,clock){
  const g=byId.get(event?.id);
  if(!g||!Number.isFinite(event.at)||!Number.isFinite(clock))return null;
  const age=clock-event.at;
  if(age<0||age>=g.duration+LOWER_TIME)return null;
  const k=Math.max(0,Math.min(1,(age-g.lead)/g.rise,1-(age-g.duration)/LOWER_TIME));
  const weight=k*k*(3-2*k);
  const wave=(period,peak)=>Math.cos((age-peak)*2*Math.PI/period);
  let beat=0,fan=0;
  switch(g.id){
    case 'down':beat=wave(5/6,.4);break;
    case 'rex':beat=wave(.92,.18);break;
    case 'sway':beat=wave(.82,.13);break;
    case 'fan':beat=wave(1,.25);fan=wave(.20,.17);break;
    case 'shrug':beat=wave(.86,.50);break;
  }
  // The knees lead the arm swing. They pass back through centre as
  // the outer hand reaches the end of its arc.
  const step=g.id==='sway'?wave(.82,-.035):beat;
  return {id:g.id,age,weight,beat,step,fan,full:g.full};
}
