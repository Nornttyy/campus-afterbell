import {field,text as setText} from './hud-write337.js?v=campus-337&rev=337';
import {studentPortrait,teacherPortrait} from './workshop-menu309.js?v=campus-312&rev=465';
import {computerControls} from './computer-rules55.js?v=campus-287&rev=465';
import {attacks} from './teacher-attacks129.js?v=campus-334&rev=465';
import {readControls,keyLabel,gestureKey} from './control-settings64.js?v=campus-249&rev=458';
export function showCrosshair({player,paused}){
 // The post still allows aiming the bubble, including during its cooldown.
 return !paused&&(!player.caught||player.captivity==='bound');
}
// Presentation consumes authoritative scores; names and points are never
// invented from an animation or inferred from the number of eaten objects.
export function hud54Model(s){
 const rows=(s.leaderboard||[]).filter(p=>Number.isFinite(p.points)&&p.points>=0).map(p=>({id:p.id,name:String(p.name||'同学'),points:p.points,caught:!!p.caught,isSelf:!!p.isSelf})).sort((a,b)=>b.points-a.points||a.id-b.id);
 return {rows,score:s.score,target:s.target,caught:s.caughtCount,total:s.teamSize,winner:s.status==='won'?'学生':'老师',reason:s.status==='won'?'捣蛋度已满':s.resultReason==='timeout'?'下课时间到':s.resultReason==='teacher-left'?'老师已离开':'所有学生已抓捕',teacherName:s.teacher?.name||'老师'};
}
import {heldUseLabel,canTossDish} from './round-guide287.js?v=campus-334&rev=465';
export {heldUseLabel};
export function createReferenceHUD({document:doc=globalThis.document,root,bindings=readControls,touchMode=()=>false}){
 if(!doc?.createElement||!root?.append)return {update(){},finish(){},dispose(){}};
 const $=s=>doc.querySelector(s),make=(tag,cls,text)=>{const n=doc.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=text;return n;};
 const ranking=make('aside','live-ranking');ranking.id='live-ranking';ranking.setAttribute('aria-label','实时排名');ranking.append(make('h3',null,'实时排名'));const rankList=make('ol');ranking.append(rankList);root.append(ranking);
 const held=make('div','held-input-hint');held.id='held-input-hint';held.hidden=true;root.append(held);
 // A bound student has a single orange bubble. The slot mirrors the
 // simulation's cooldown, including when another player releases them.
 const bubble=make('div','bound-bubble'),timer=make('span');
 bubble.hidden=true;bubble.setAttribute('role','img');bubble.setAttribute('aria-label','吹泡泡');
 bubble.append(make('i'),timer);root.append(bubble);
 const bell=make('span','bell-countdown');
 bell.hidden=true;$('#round-clock').parentNode.append(bell);
 const skill=make('div','teacher-skill-meter'),skillText=make('span'),bar=make('progress');
 skill.append(skillText,bar);bar.setAttribute('aria-label','老师技能冷却');skill.hidden=true;
 const pause=$('#pause-dialog'),result=$('#result-dialog');pause.classList.add('reference-pause');result.classList.add('reference-result');
 const details=pause.querySelector('.controls-guide');if(details){details.querySelector('summary').textContent='操作说明';pause.append(details);}
 $('#resume-game').textContent='继续游戏';$('#leave-game').textContent='退出游戏';
 const settings=make('button','paper-button','设置');settings.id='pause-settings';settings.addEventListener('click',()=>{$('#settings-dialog')?.showModal();});pause.insertBefore(settings,$('#leave-game'));if(details)pause.insertBefore(details,$('#leave-game'));
 $('#student-controls').textContent='WASD 移动 · 鼠标转向\nE 拿取 / 打开 / 坐下\nQ 放回 / 关闭\n空格 坐时起身 / 站时跳跃\n拿笔后 E 切换转笔和写字\n长按左键使用 · 点击投掷\n长按 E 开门 · 长按 Q 关门\n按住 E 解救 · 按住 Shift 爬行\n机房方向键 / WASD 操作，E 确认，Q 返回\nM 麦克风 · ESC 暂停';
 $('#teacher-controls').textContent='WASD 移动 · 按住 Shift 奔跑 · 鼠标转向 · 空格 起身 / 跳跃\n左键投粉笔 · E 抓住眩晕同学\n木桩前 E 绑住 · Q 放下\n黑板前按住 E 写字\nE 打开 · Q 关闭\n长按 E 开门 · 长按 Q 关门\nQ 关闭播音器\nM 麦克风 · ESC 暂停';
 const summary=make('div','result-summary'),scoreBox=result.querySelector('.result-number'),caughtBox=make('div','result-number');
 const caught=make('strong'),caughtLabel=make('span',null,'被捕人数');caught.id='result-caught';caughtBox.append(caught,caughtLabel);summary.append(scoreBox,caughtBox);result.insertBefore(summary,$('#result-detail').nextSibling);
 const table=make('div','result-ranking');table.setAttribute('aria-label','本局成绩');result.insertBefore(table,$('#retry-game'));
 const gains=make('div','score-gains'),inspiration=make('aside','exam-inspiration');
 const speedBadge=make('div','music-speed-status');
 speedBadge.append(make('b',null,'音乐加速'));
 $('#round-target').parentNode.append(gains);root.append(inspiration);
 const ranks=[];
 let lastHeld='',lastPrompt=null,lastGuide=null,previousScore=null,previousRound=null,lastHints='';
 const row=(p,i,teacher=false)=>{const n=make('div',teacher?'rank-row teacher-result':'rank-row');n.dataset.self=String(p.isSelf);n.append(Object.assign(make('img','rank-avatar'),{src:teacher?teacherPortrait(p.workshop):studentPortrait(p.variant,p.workshop),alt:''}),make('span','rank-name',teacher&&p.name==='老师'?'老师':p.name+'（'+(teacher?'老师':'学生')+'）'),make('strong','rank-points',teacher?'抓捕：'+p.points:'+'+Math.floor(p.points+1e-8)));return n;};
 function keyLine(key,label){
  const line=make('span','input-line'),cap=make('kbd');
  if(key==='鼠标左键'||key==='鼠标右键'){
   cap.className='mouse-key';cap.dataset.button=key==='鼠标左键'?'left':'right';
   cap.title=key;
  }else{
   const compact={'空格':'SPACE','左 Shift':'SHIFT','右 Shift':'SHIFT'};
   cap.textContent=compact[key]||key;
   if(key.length>1)cap.className='wide-key';
  }
  cap.setAttribute('aria-label',key);
  line.append(cap,make('span',null,label));return line;
 }
 return{
  update(s,actionText,closeLabel='',showSweep=true,potHint=''){
   const mobile=touchMode(),key=bindings().keys;
   const wheelKey=gestureKey(key,!!s.workshop&&s.stage==='class');
   const guideKey=JSON.stringify([mobile,key,wheelKey]);
   if(lastGuide!==guideKey){
    lastGuide=guideKey;
    const move=[key.forward,key.left,key.back,key.right].map(keyLabel).join(' / '),use=keyLabel(key.use),e=keyLabel(key.interact),q=keyLabel(key.return);
    $('#student-controls').textContent=mobile?'摇杆移动 · 拖动画面转向 · 坐时起身 / 站时跳跃\n点交互打开、拿取或坐下，点返回关闭或放回\n长按开门或关门 · 对准音响长按换歌\n长按使用 · 点爬行切换姿势\n点动作打开轮盘 · 点箭头翻页':`${move} 移动 · 鼠标转向\n${e} 拿取 / 打开 / 坐下\n${q} 放回 / 关闭\n长按 ${e} 开门 · 长按 ${q} 关门\n对准音响长按 ${e} 播放或换歌\n拿笔后 ${e} 切换转笔和写字\n长按 ${use} 使用 · 点击投掷\n按住 ${e} 解救 · 按住 ${keyLabel(key.crawl)} 爬行 · ${keyLabel(key.jump)} 坐时起身 / 站时跳跃\n机房方向键选项 · ${e} 确认 · ${q} 返回\n按住 ${keyLabel(wheelKey)} 选动作 · 滚轮翻页 · 松开确认\n轮盘中按 ${q} 停止动作\n${keyLabel(key.mic)} 麦克风 · ${keyLabel(key.pause)} 暂停`;
    $('#teacher-controls').textContent=mobile?'摇杆移动 · 拖动画面转向 · 起身 / 跳跃\n点奔跑切换速度 · 使用普攻 · 技能键释放老师技能\n点交互打开、抓住或绑住同学，点返回关闭或放下\n长按开门或关门 · 对准黑板长按写字':`${move} 移动 · 按住 ${keyLabel(key.crawl)} 奔跑 · 鼠标转向 · ${keyLabel(key.jump)} 起身 / 跳跃\n${use} 普攻 · ${keyLabel(key.skill)} 老师技能 · ${e} 抓住眩晕同学\n木桩前 ${e} 绑住 · ${q} 放下\n${e} 打开 · ${q} 关闭\n长按 ${e} 开门 · 长按 ${q} 关门\n黑板前按住 ${e} 写字 · ${q} 关闭播音器\n${keyLabel(key.mic)} 麦克风 · ${keyLabel(key.pause)} 暂停`;
   }
   field(bell,'hidden',s.stage!=='seating'||s.elevator?.phase==='travel');
   if(!bell.hidden){
    const seconds=Math.max(0,Math.ceil(s.stageTimeLeft||0));
    setText(bell,'还剩'+String(Math.floor(seconds/60)).padStart(2,'0')+':'+String(seconds%60).padStart(2,'0')+'上课');
   }
   const roundKey=s.seed+'-'+s.map;
   if(previousRound===roundKey&&previousScore!=null&&s.score>previousScore+1e-7){
    const gain=make('b','score-gain','+'+Number((s.score-previousScore).toFixed(2)));
    gains.append(gain);gain.addEventListener('animationend',()=>gain.remove(),{once:true});
    while(gains.children.length>4)gains.firstChild.remove();
   }
   previousRound=roundKey;previousScore=s.status==='playing'?s.score:null;
   const speedActive=s.status==='playing'&&s.role==='student'&&s.radio?.studentSpeedBoost===true;
   const hints=s.exam?.hints||[],hintText=String(speedActive)+hints.map(h=>h.question+':'+h.seconds.toFixed(1)).join(',');
   if(lastHints!==hintText){lastHints=hintText;inspiration.replaceChildren(...hints.map(h=>{
    const line=make('div');line.append(make('b',null,'第'+(h.question+1)+'题灵感'),make('small',null,h.seconds.toFixed(1)+'s'));return line;
   }));
    if(speedActive)inspiration.append(speedBadge);
   }
   // Points can accrue fractionally at every tick. Keep each visible
   // rank's nodes stable and only change the name or displayed number.
   // The live board starts empty. Keep zero-point players on the final sheet.
   const rows=hud54Model(s).rows.filter(row=>row.points>=1);
   field(ranking,'hidden',s.stage!=='class');
   field(ranking.dataset,'long',String(rows.length>5));
   while(ranks.length>rows.length)ranks.pop().li.remove();
   for(let i=0;i<rows.length;i++){
    const p=rows[i];
    if(!ranks[i]){
     const li=make('li'),name=make('span','rank-name'),points=make('strong','rank-points');
     li.append(make('span','rank-place',(i+1)+'.'),name,points);
     rankList.append(li);ranks.push({li,name,points});
    }
    const slot=ranks[i];
    field(slot.li.dataset,'self',String(p.isSelf));
    setText(slot.name,p.name);
    setText(slot.points,Math.floor(p.points+1e-8));
   }
   const p=s.player,carrying=s.drawer.drawnSlot!=null,pen=carrying&&s.selected==='pen',reading=p.seated&&p.bookRaised&&!carrying;
   const pc=p.computerActive?p.computer:null,pcKeys=pc?computerControls(pc):null;
   const bound=s.stage==='class'&&p.captivity==='bound'&&s.role==='student';
   field(bubble,'hidden',!bound||s.paused);
   if(!bubble.hidden){
    const remaining=Math.ceil(p.bubble?.cooldown||0);
    setText(timer,remaining>0?remaining:'');
   }
   const closing=!!closeLabel;
   const heldKey=JSON.stringify([potHint,canTossDish(s),!!s.flight,s.flight?.target?.label,p.clampId,p.clampedBy,closing,pc?.app,pcKeys?.primary,s.drawer.canReturn,s.drawer.source?.meal,s.drawer.source?.pot,s.drawer.open,carrying,reading,s.selected,p.penWriting,p.caught,p.seated,p.officeChair,s.paused,s.stage,s.teacher?.variant,s.role,s.map,p.crouched,p.onBed,p.lying,p.broomHook,showSweep,s.exam?.mode,s.teacher?.carriedId,s.teacher?.torchOn,mobile,key,bound,p.bubble?.blowing,p.stunLeft>0,wheelKey]);
   if(heldKey!==lastHeld){
    lastHeld=heldKey;held.replaceChildren();
    held.hidden=(p.caught&&!bound)||s.paused||p.stunLeft>0;
    if(!held.hidden){
     const use=keyLabel(key.use),back=keyLabel(key.return),interact=keyLabel(key.interact);
     if(s.flight){
      const aim=s.flight.target;
      held.append(keyLine(aim?.close?back:interact,aim?.label||'救援'),keyLine(keyLabel(key.jump),'上升'),keyLine('SHIFT','下降'));
      if(!aim?.close)held.append(keyLine(back,'退出'));
     }else if(p.clampedBy!=null||p.clampId!=null){
      held.append(keyLine(back,p.clampedBy!=null?'挣脱':'松开'));
     }else if(bound){
      held.append(keyLine(use,p.bubble?.blowing?'松手吹出':'吹气'));
     }else if(pc){
      if(!mobile){
       if(pc.app==='bricks'){held.append(keyLine([key.left,key.right].map(keyLabel).join(' / '),'移动'));}
       else if(pc.app==='desktop'||pc.app==='snake'||pc.app==='tetris'){
        const move=[key.forward,key.left,key.back,key.right].map(keyLabel).join('');
        held.append(keyLine(move,pc.app==='desktop'?'选择':pc.app==='snake'?'转向':'移动 / 旋转'));
       }
       if(pcKeys.primary)held.append(keyLine(interact,pcKeys.primary));
       held.append(keyLine(back,pcKeys.back));
       if(p.seated)held.append(keyLine(keyLabel(key.jump),'起身'));
      }
     }else{
      if(s.role==='teacher'){
       if(s.stage==='class'&&s.teacher.torchOn!=null&&!mobile)held.append(keyLine(keyLabel(key.torch||'KeyF'),s.teacher.torchOn?'关闭手电筒':'打开手电筒'));
       if(s.teacher.carriedId!=null)held.append(keyLine(back,'放下同学'));
       held.append(keyLine(use,s.teacher.variant==='doubao'?'横劈':'扔粉笔'));
       if(s.stage==='class'){skill.replaceChildren(keyLine(keyLabel(key.skill),s.teacher.variant==='doubao'?'竖劈':'黑板擦'),skillText,bar);held.append(skill);}
      }
      if(s.exam?.mode)held.append(keyLine(back,s.exam.mode==='card'?'放回卡片':'放下红笔'),keyLine(use,s.exam.mode==='card'?'看答案':'答题'));
      if(s.cleanup&&p.broomHook!=null&&!carrying){
       if(!closing)held.append(keyLine(back,'放回扫帚'));
       if(showSweep)held.append(keyLine(use,'清扫'));
      }
      if(potHint==='cooking')held.append(make('span','pot-status','正在煮'));
      else if(potHint==='toss')held.append(make('span','pot-status','低头食用'));
      else if(potHint==='aim'){
       const cue=keyLine(interact,'对准锅口下锅');
       cue.setAttribute('aria-disabled','true');
       held.append(cue);
      }else if(potHint&&potHint!=='eat')held.append(keyLine(interact,potHint));
      if(carrying||reading){
       const canReturn=reading||s.drawer.canReturn!==false&&(p.seated||s.drawer.source?.meal!=null||s.drawer.source?.pot!=null);
       if(!closing)held.append(keyLine(back,canReturn?'放回':'放下'));
       if(pen&&!p.officeChair)held.append(keyLine(interact,p.penWriting?'转笔':'写字'));
       else if(!pen&&!reading){
        if(s.selected==='blowpipe')held.append(keyLine(keyLabel('Mouse2'),'瞄准'));
        held.append(keyLine(use,(potHint==='eat'?'按住':'')+heldUseLabel(s.selected,s)));
       }
      }
      if(p.onBed)held.append(keyLine(keyLabel(key.crawl),p.lying?'坐起':'躺下'));
      if(p.seated)held.append(keyLine(keyLabel(key.jump),p.onBed?'下床':'起身'));
      else held.append(keyLine(keyLabel(key.crawl),s.role==='teacher'?'奔跑':p.crouched?'松开站立':'趴下'));
      if(!mobile&&s.role==='student'&&!carrying&&!reading&&!p.onBed&&!s.drawer.open)held.append(keyLine(keyLabel(wheelKey),'动作'));
     }
    }
   }
   field(skill,'hidden',s.role!=='teacher'||s.stage!=='class'||s.status!=='playing');
   if(!skill.hidden){
    const duration=attacks[s.teacher.variant==='doubao'?'vertical':'eraser'].cooldown;
    const remaining=Math.max(0,Math.min(duration,s.teacher.skillCooldown||0));
    field(bar,'max',duration);field(bar,'value',duration-remaining);
    setText(skillText,remaining?Math.ceil(remaining)+'秒':'');
    const button=$('#touch-skill');
    if(button){button.style.setProperty('--skill-ready',100*bar.value/duration+'%');}
   }
   const prompt=$('#interaction-prompt');
   const duplicate=reading&&actionText?.includes('放下书本')||!mobile&&(bound&&actionText?.includes('泡泡')||carrying&&actionText==='Q 放下物品');
   const text=duplicate?'':actionText||'';
   const secondary=!mobile&&closing&&text.startsWith('E ')?closeLabel:'';
   const promptKey=JSON.stringify([text,secondary,mobile,key.interact,key.return,key.use]);
   if(promptKey!==lastPrompt){
    lastPrompt=promptKey;
    prompt.hidden=!text;
    const match=text.match(/^(.*?)([EQ]) (.*)$/);
    if(match){
     prompt.replaceChildren();
     if(match[1])prompt.append(make('span',null,match[1]));
     prompt.append(keyLine(mobile?(match[2]==='E'?'交互':'返回'):keyLabel(match[2]==='E'?key.interact:key.return),match[3]));
     if(secondary)prompt.append(keyLine(keyLabel(key.return),secondary));
    }else prompt.textContent=text;
   }
  },
  finish(s){
   const m=hud54Model(s),title=$('#result-title'),team=m.winner==='学生'?'student':'teacher';
   result.dataset.winner=team;
   const logo=make('img','result-wordmark');logo.alt=m.winner+'胜利';
   logo.onerror=()=>{title.replaceChildren(make('span','winner-team',m.winner),make('span','winner-victory','胜利'));};
   logo.src=new URL('./assets/'+team+'-victory205.webp',import.meta.url).href;
   title.replaceChildren(logo);
   $('#result-score').textContent=Math.floor(m.score+1e-8)+' / '+m.target;$('#result-goal').textContent='捣蛋度';caught.textContent=m.caught+' / '+m.total;$('#result-detail').textContent=m.reason;
   table.replaceChildren(row({name:m.teacherName,points:m.caught,workshop:s.workshop},0,true),...m.rows.map((p,i)=>{const skin=s.students?.find(a=>a.id===p.id)?.character;return row({...p,workshop:s.workshop,variant:['boy','girl','glasses','ponytail'].includes(skin)?skin:['boy','girl','glasses','ponytail'][p.id%4]||'boy'},i);}));
  },
  dispose(){ranking.remove();held.remove();bubble.remove();bell.remove();gains.remove();inspiration.remove();settings.remove();}
 };
}
