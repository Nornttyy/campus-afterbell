// Slots run clockwise from twelve o'clock. Times are in seconds on the
// simulation clock. Neither the camera nor the walk cycle drives the beat.
function entry(id,label,page,slot,lead,rise,full=false){
  return Object.freeze({id,label,page,slot,lead,rise,full,duration:full?12:8});
}
export const GESTURES=Object.freeze([
  entry('cross','双手交叉',0,0,.132,.138),
  entry('defy','双手鄙视',0,1,.073,.145),
  entry('rex','霸王龙',0,2,0,.14,true),
  entry('sway','摇摆舞步',0,3,0,.13,true),
  entry('sign','以下犯上',0,4,.061,.151),
  entry('point','指向前方',0,5,.118,.151),
  entry('fan','扇鼻',0,6,.064,.157,true),
  entry('down','双手倒赞',0,7,.067,.176),
  entry('like','竖拇点赞',1,1,.192,.159),
  entry('shrug','摊手无奈',1,2,.176,.186)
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
// The shoulder rocks once per second. The five wrist strokes within
// that second have unequal reach. Each pair is [reversal, palm roll].
// Blend extrema, not frame deltas, to preserve a smooth loop at any fps.
const fanStrokes=[
  [.036,-.99],[.145,.37],[.254,-1],[.363,.106],[.428,-.54],
  [.536,1],[.643,-.73],[.767,.66],[.869,-.69],[.925,-.17],[1.036,-.99]
];
function fanStroke(age){
  let t=age%1;
  if(t<fanStrokes[0][0])t++;
  let i=1;
  while(t>fanStrokes[i][0])i++;
  const [a,from]=fanStrokes[i-1],[b,to]=fanStrokes[i];
  const u=(t-a)/(b-a),k=u*u*(3-2*u);
  return {swing:(i%2?1:-1)*(2*k-1),roll:from+(to-from)*k};
}
// Only a host-authored bot event sets a shorter hold. Human commands accept
// just the gesture ID and keep the full wheel duration and beat.
export function gestureDuration(event,g){
  return Number.isFinite(event.duration)?Math.max(.5,Math.min(event.duration,g.duration)):g.duration;
}
export function gestureFrame(event,clock){
  const g=byId.get(event?.id);
  if(!g||!Number.isFinite(event.at)||!Number.isFinite(clock))return null;
  const age=clock-event.at,duration=gestureDuration(event,g);
  if(age<0||age>=duration+LOWER_TIME)return null;
  const k=Math.max(0,Math.min(1,(age-g.lead)/g.rise,1-(age-duration)/LOWER_TIME));
  const weight=k*k*(3-2*k);
  const wave=(period,peak)=>Math.cos((age-peak)*2*Math.PI/period);
  // Shape the trip through centre independently of the alternation
  // interval. The turnarounds have zero velocity, including on a late join.
  const dwell=(v,k)=>v+k*v*(1-v*v);
  let beat=0,fan=0,roll=0,guard=0,support=0;
  switch(g.id){
    case 'down':beat=dwell(wave(5/6,.41),.111);break;
    case 'rex':beat=wave(.92,.538);break;
    case 'sway':beat=dwell(wave(.8,.496),.125);break;
    case 'fan':
      beat=wave(1,.54);
      ({swing:fan,roll}=fanStroke(age));
      guard=wave(.50,.227);
      support=wave(1,.455);
      break;
    case 'shrug':beat=dwell(wave(.86,.503),.32);break;
  }
  // The knees lead the arm swing. They pass back through centre as
  // the outer hand reaches the end of its arc.
  const step=g.id==='sway'?wave(.8,.338):beat;
  return {id:g.id,age,weight,beat,step,fan,roll,guard,support,full:g.full};
}
