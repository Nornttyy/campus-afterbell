import {campusFloor,mapKind} from './classroom-layout.js?v=campus-287&rev=287';
import {destinations} from './reference-notices55.js?v=campus-287&rev=287';
import {QUESTION_COUNT} from './upper-floors85.js?v=campus-286&rev=286';

// Only use the public snapshot here. A teacher must never learn who is
// actually misbehaving, or which desk has stock, through a hint.
const lessons={
 classroom:['坐下后对准抽屉，拿出零食，按住使用。','留意桌下的小动作。趁同学眩晕时靠近抓住，再带到空柱旁。'],
 night:['看清手电照到哪排，再找机会拿抽屉里的东西。','沿过道转动手电，检查课桌两侧。'],
 tiered:['后排看得远，也容易从侧面被看见。试试立起书本。','沿台阶换个高度，从侧面观察后排。'],
 computer:['对准屏幕选应用，返回桌面后再退出电脑。','从侧面查看屏幕，别漏掉靠窗的一排。'],
 toilet:['打开隔间门，坐下后查看门边的柜子。','沿两排隔间巡查，留意开门和冲水声。'],
 hotpot:['拿出食材，对准锅下菜。煮熟后再夹起来吃。','一桌共用一口锅。观察谁在夹菜。'],
 dorm:['坐在床上开柜取物。躺下后要先坐起来。','留意床底和过道，逐间查寝。'],
 cafeteria:['对准传送带上的餐点取餐。每份只有一人能拿。','沿传送带巡查两边的餐桌。'],
 exam:['看答案卡获得灵感，换红笔后对准试卷答题。','沿过道观察谁在看别人的试卷。'],
 cleanup:['窗边取扫帚，按住清扫旧包装，再捡起发现物。','巡视桌脚和垃圾桶，留意捡起物品的同学。'],
 art:['对准画纸拿笔，按住上色。画好后放笔，打开抽屉取物。','留意画完后打开抽屉的同学。'],
 bus:['走前后楼梯换层，坐下后查看座旁的柜子。','两座楼梯都能换层，别漏掉上层的桌区。'],
 playground:['在补给站打开推车，或捡起售货机掉出的零食。','沿跑道巡查，留意补给站和牌子后面。']
};
const itemUses={bananaPeel:'扔蕉皮',banana:'吃香蕉',drink:'喝饮料',burger:'吃汉堡',hotpotPlate:'下食材',hotpotBite:'吃涮菜',snack:'吃零食',chips:'吃零食',noodles:'吃零食',lunch:'吃便当',phone:'玩手机',smoke:'投掷',flash:'投掷',ink:'投掷'};
export function heldUseLabel(action){return itemUses[action]||'使用';}
export function useVerb(s){
 const p=s.player;
 if((s.lobbyRole||s.role)==='teacher')return s.teacher?.variant==='doubao'?'横劈':'扔粉笔';
 if(p.captivity==='bound')return '吹泡泡';
 if(p.burpReadyLeft>0)return '打嗝';
 if(s.art?.active&&!s.art.finished)return '上色';
 if(s.exam?.mode)return s.exam.mode==='card'?'看答案':'答题';
 if(s.drawer?.drawnSlot!=null)return heldUseLabel(s.selected);
 if(s.cleanup&&p.broomHook!=null)return '清扫';
 return '使用';
}
export function courseInfo(s){
 const map=mapKind(s.map),teacher=(s.stage==='gathering'?s.lobbyRole||s.role:s.role)==='teacher';
 const floor=campusFloor(s.map),role=teacher?'老师':'学生',location=(floor?floor+'F':'G 层')+' · '+(destinations[map]||'校园');
 const intro=(lessons[map]||lessons.classroom)[Number(teacher)];
 const p=s.player;
 let task='';
 if(s.stage==='gathering')task=s.elevator?.used?'到走廊的上课铃处集合':'进电梯选楼层，或在走廊按铃上课';
 else if(s.stage==='seating')task=teacher?'等同学就位，准备巡查':map==='cleanup'?'去窗边找扫帚':map==='playground'?'前往操场':map==='dorm'?'找一张空床':map==='toilet'?'打开空隔间，坐下准备上课':p.seated?'已就座':'找个空位坐下';
 else if(s.stage==='class'){
  if(p.captivity==='stunned')task='眩晕中，操作已中断';
  else if(teacher){
   if(s.teacher?.carriedId!=null)task=s.bindPost!=null?'对准空柱，完成抓捕':'带同学到空柱旁';
   else if(s.teacher?.writing)task='板书中 · 恢复体力';
   else if(s.surveillance?.viewing!=null)task='正在查看监控';
   else if(s.teacherAim?.grabReady)task='靠近眩晕的同学，抓住后带到空柱旁';
  }else if(p.captivity==='bound')task='等待同学救援，按住使用可以吹泡泡';
  else if(p.captivity==='carried')task='被老师抓住了，挂上木桩后才算被捕';
  else if(s.art&&p.seated&&!p.officeChair){
   if(s.art.finished)task='放下画笔后，打开抽屉取物';
   else if(s.art.active)task=s.art.using?'正在上色 · '+Math.floor(s.art.progress*100)+'%':s.art.progress?'已上色 '+Math.floor(s.art.progress*100)+'% · 松手保留进度':'';
   else if(s.art.full&&!s.drawer?.open)task='抽屉已满，先取出一件物品';
  }else if(s.exam&&p.seated&&!p.officeChair){
   let count=0;
   for(let bits=s.exam.answered>>>0;bits;bits&=bits-1)count++;
   task='已答 '+count+' / '+QUESTION_COUNT+'　灵感 '+s.exam.hints.length+' / 4　可抄 '+Math.max(0,2-s.exam.copies)+' 次';
  }else if(s.cleanup&&p.broomHook!=null&&s.drawer?.drawnSlot==null)task='全班已清扫 '+s.cleanup.cleaned+' 处 · 对准地上的旧包装';
  else if(p.onBed&&p.lying)task='躺卧中 · 坐起后才能打开柜子';
  else if(s.selected==='hotpotPlate'&&s.drawer?.drawnSlot!=null)task='对准锅面下菜，等煮熟后夹起';
 }
 return {map,location,role,teacher,intro,task};
}

export function createRoundGuide({root,pause,result,make}){
 const label=make('div','course-strip'),badge=make('b'),place=make('span'),task=make('div','course-task');
 label.append(badge,place);root.append(label,task);
 const paper=make('section','lesson-sheet'),title=make('strong'),tip=make('p');
 paper.append(title,tip);pause.insertBefore(paper,pause.querySelector('.controls-guide'));
 const set=(node,text)=>{if(node.textContent!==text)node.textContent=text;};
 let lastRound,firstSeen=0;
 function update(s){
  const g=courseInfo(s),key=[s.seed,s.map,s.stage,g.role].join('/');
  if(key!==lastRound||s.elapsed<firstSeen){
   lastRound=key;firstSeen=s.elapsed||0;
   set(place,g.location);set(badge,g.role);set(title,g.location+'　'+g.role);set(tip,g.intro);
   root.dataset.lesson=g.map;root.dataset.side=g.teacher?'teacher':'student';
  }
  root.dataset.lastMinute=String(s.stage==='class'&&s.timed!==false&&s.timeLeft<=60);
  root.dataset.screenUse=String(!!s.player.computerActive||s.surveillance?.viewing!=null);
  label.hidden=s.elevator?.phase==='travel'||s.paused||s.status!=='playing';
  const intro=s.stage==='class'&&s.elapsed-firstSeen<6&&!s.art?.active&&s.drawer?.drawnSlot==null&&!s.drawer?.open;
  const text=g.task||(intro?g.intro:'');
  task.hidden=label.hidden||!text||root.dataset.screenUse==='true'||s.holding||s.fixtureUse!=null||s.rescue?.id!=null||s.exam?.mode==='card';
  if(!task.hidden)set(task,text);
 }
 function finish(s,model){
  const g=courseInfo(s),index=model.rows.findIndex(p=>p.isSelf);
  const line=g.teacher?'抓捕 '+model.caught+' 人':index<0?'学生':'个人第 '+(index+1)+' 名 · '+Math.floor(model.rows[index].points+1e-8)+' 分';
  set(result.querySelector('#result-detail'),g.location+'　'+model.reason+'　'+line);
 }
 return {update,finish,dispose(){paper.remove();label.remove();task.remove();}};
}
