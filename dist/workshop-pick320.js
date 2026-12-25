import {KITS} from './workshop-kits309.js?v=campus-309&rev=322';
import {studentPortrait} from './workshop-menu309.js?v=campus-312&rev=322';

const students=['boy','glasses','girl','ponytail'];
const roundId=s=>s.room?.seed??s.seed;

// During assembly everyone has a student actor, even teacher volunteers.
// After the bell, use the actual assignment instead of the lobby preference.
export function canPickStudent(s){
  if(!s.workshop||s.status!=='playing'||s.elevator?.phase==='travel')return false;
  if(s.stage==='gathering')return (s.lobbyRole||s.role)==='student';
  return s.stage==='seating'&&s.role==='student';
}

export function pickStudent(round,id,seed){
  const s=round.snapshot();
  if(!students.includes(id)||!canPickStudent(s)||s.paused||roundId(s)!==seed)return false;
  if(round.network)return round.setPreference(undefined,id);
  Object.assign(round.player,{character:id,variant:id});
  return true;
}

export function createWorkshopPicker({getRound,enter,resume,reselect,onLocalPick}){
  const dialog=document.createElement('dialog');
  dialog.id='workshop-pick';
  dialog.setAttribute('aria-labelledby','pick-title');
  dialog.innerHTML=`
    <header><span><svg aria-hidden="true"><use href="#i-workshop"/></svg>咒力课堂</span>
      <h2 id="pick-title">选择本局角色</h2><time></time></header>
    <div class="pick-list" role="group" aria-label="学生角色">
      ${students.map((id,i)=>`<button type="button" data-student="${id}" aria-pressed="false">
        <span><img alt="" src="${studentPortrait(id,true)}"><kbd aria-hidden="true">${i+1}</kbd>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 5 5 9-10"/></svg></span>
        <strong>${KITS[id].reference}</strong><small>${KITS[id].title}</small></button>`).join('')}
    </div>
    <div class="pick-skills" role="group" aria-label="查看技能说明">
      ${['1','2','3','G'].map(key=>`<button type="button"><kbd>${key}</kbd><span></span></button>`).join('')}
    </div>
    <p aria-live="polite"></p>
    <footer><span>上课前可在暂停菜单改选</span><button type="button">确认选择</button></footer>`;
  document.body.append(dialog);
  const change=document.createElement('button');
  change.type='button';change.className='paper-button';change.textContent='改选角色';change.hidden=true;
  document.querySelector('#leave-game')?.before(change);
  const cards=[...dialog.querySelectorAll('[data-student]')],skills=[...dialog.querySelectorAll('.pick-skills button')];
  const detail=dialog.querySelector('p'),time=dialog.querySelector('time');
  let chosen=null,showing=null,selected;
  function inspect(i){
    const skill=KITS[selected].skills[i];
    skills.forEach((b,n)=>b.setAttribute('aria-pressed',String(i===n)));
    detail.innerHTML='<b>'+skill.cost+' 咒力</b>'+skill.description;
  }
  function select(id){
    selected=id;
    for(const card of cards)card.setAttribute('aria-pressed',String(card.dataset.student===id));
    skills.forEach((b,i)=>{b.querySelector('span').textContent=KITS[id].skills[i].name;});
    inspect(id==='ponytail'?2:0);
  }
  function close(){
    if(dialog.open)dialog.close();
    showing=null;
  }
  function confirm(){
    if(!dialog.open)return;
    const round=getRound();
    if(!pickStudent(round,selected,showing)){
      detail.textContent='选角未送达，请检查连接后重试。';
      return;
    }
    if(!round.network)onLocalPick(selected);
    chosen=showing;close();resume();
  }
  change.onclick=()=>{chosen=null;reselect();};
  cards.forEach(b=>b.onclick=()=>select(b.dataset.student));
  skills.forEach((b,i)=>b.onclick=()=>inspect(i));
  dialog.querySelector('footer button').onclick=confirm;
  dialog.addEventListener('cancel',e=>{e.preventDefault();chosen=showing;close();resume();});
  dialog.addEventListener('keydown',e=>{
    if(e.altKey||e.metaKey||e.ctrlKey)return;
    const index=students.indexOf(selected);
    const next=e.code==='ArrowRight'?(index+1)%4:e.code==='ArrowLeft'?(index+3)%4:
      ['Digit1','Digit2','Digit3','Digit4'].indexOf(e.code);
    if(next>=0){e.preventDefault();cards[next].focus();select(students[next]);}
    else if(e.key==='Enter'&&!skills.includes(e.target)){
      // A card reached with Tab still needs to be selected before confirming.
      if(cards.includes(e.target)&&e.target.dataset.student!==selected)return;
      e.preventDefault();
      if(!e.repeat)confirm();
    }
  });
  return {
    get open(){return dialog.open;},
    update(s,blocked){
      const eligible=canPickStudent(s),seed=roundId(s);
      change.hidden=!eligible;
      if(!eligible||blocked||s.paused||chosen===seed){
        if(dialog.open){close();if(!blocked&&!s.paused)resume();}
        return;
      }
      const label=s.stage==='seating'?'剩余 '+Math.ceil(s.stageTimeLeft)+' 秒':'学生方';
      if(label!==time.textContent)time.textContent=label;
      if(dialog.open&&showing===seed)return;
      enter();showing=seed;
      select(students.includes(s.workshop.kit)?s.workshop.kit:'boy');
      if(!dialog.open)dialog.showModal();
      cards[students.indexOf(selected)].focus({preventScroll:true});
    },
    reset(){close();chosen=null;change.hidden=true;},
    dispose(){close();change.remove();dialog.remove();}
  };
}
