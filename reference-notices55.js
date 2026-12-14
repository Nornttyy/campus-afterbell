import {ART_NAMES} from './art-studio287.js?v=campus-287&rev=287';
import {CORRIDOR,LIFT,mapKind} from './classroom-layout.js?v=campus-288&rev=288';
// Only in-game notices verified in the supplied screenshots / reference audit.
// Never forward server text, AI observations or debug events into subtitles.
export function referenceNotice(event, role) {
  if(event?.type==='art-complete')return {text:'画好了！'+ART_NAMES[event.action]+'已放进抽屉第 '+(event.slotId+1)+' 格',kind:'good'};
  if(event?.type==='cleanup-find')return {text:'你从垃圾里发现了一些东西。',kind:'info'};
  if(event?.type==='cleanup-bin')return {text:'你从垃圾桶里翻出了一些东西。',kind:'info'};
  if(event?.type==='stage-changed'&&event.stage==='seating'&&event.map==='cleanup')return {text:'大扫除 · 去窗边领取扫帚',kind:'info'};
  if(event?.type==='music-speed-boost')return {text:'音乐加速！全体学生移速提升',kind:'info'};
  if(event?.type==='stage-changed'&&event.stage==='seating'&&role==='student')return {text:'上课铃响了 · 快去自己的座位，'+Math.ceil(event.duration??30)+' 秒后上课',kind:'info'};
  if(event?.type==='class-started'&&role==='student')return {text:'目标：别被抓到',kind:'info'};
  if (role !== 'teacher') return null;
  switch (event?.type) {
    case 'surveillance-ready': return {text:'获得陷阱次数 ×'+event.charges+'，可前往摄像头启用',kind:'info'};
    case 'surveillance-deployed': return {text:'监控已启用 · 剩余陷阱次数 '+event.charges,kind:'info'};
    case 'surveillance-alarm': return {text:'监控报警！镜头内发现可疑行为',kind:'bad'};
    case 'correct-capture': return {text:'抓到了！恢复'+(event.recovery??20)+'体力', kind:'good'};
    case 'wrong-grab': return {text:'抓错了！体力 -'+(event.penalty??40), kind:'bad'};
    case 'stamina-low': return {text:'讲课可恢复体力', kind:'info'};
    default: return null;
  }
}

export const destinations={classroom:'普通教室',night:'停电的夜晚教室',tiered:'阶梯教室',computer:'微机房',playground:'操场',toilet:'厕所教室',hotpot:'火锅教室',dorm:'宿舍查寝',cafeteria:'自助食堂',exam:'考场',cleanup:'大扫除',art:'美术课',bus:'秋游大巴',pool:'泳池'};
// Track each passenger at the destination threshold, including after reconnecting.
export function createHallNotice(){
 let inCabin=false,shown=false,stage;
 return state=>{
  const previous=stage;stage=state.stage;
  if(stage!=='gathering'||!state.elevator?.used||state.elevator.phase==='travel'){inCabin=false;shown=false;}
  if(previous==='dismissal'&&stage==='gathering')return '课间休息！';
  if(stage!=='gathering'||!state.elevator?.used||state.elevator.phase!=='idle'||shown)return null;
  const {x,z}=state.player;
  if(x>=LIFT.minX&&x<=LIFT.maxX&&z>=CORRIDOR.maxZ){inCabin=true;return null;}
  if(inCabin&&z<CORRIDOR.maxZ){shown=true;return destinations[mapKind(state.map)]??null;}
  return null;
 };
}
