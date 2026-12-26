import {KITS} from './workshop-kits309.js?v=campus-309&rev=334';

const keys=['1','2','3','G'];
const cover=`<svg viewBox="0 0 276 184">
  <defs>
    <radialGradient id="wk-halo"><stop stop-color="#c9fcff"/><stop offset=".33" stop-color="#7ae4ff" stop-opacity=".9"/><stop offset="1" stop-color="#8295ff" stop-opacity="0"/></radialGradient>
    <linearGradient id="wk-book" x2="0" y2="1"><stop stop-color="#f9faff"/><stop offset="1" stop-color="#aca6ff"/></linearGradient>
  </defs>
  <circle cx="137" cy="85" r="88" fill="url(#wk-halo)"/>
  <g stroke="#b7deff" stroke-width="1">
    <ellipse cx="139" cy="77" rx="116" ry="31" transform="rotate(-18 139 77)" stroke-dasharray="156 12 56 10"/>
    <ellipse cx="139" cy="77" rx="103" ry="37" transform="rotate(16 139 77)" stroke-dasharray="97 15 40 8"/>
    <circle cx="138" cy="78" r="69" stroke-dasharray="1 7"/>
  </g>
  <g fill="#fff197" stroke="none">
    <path d="M49 18q1 13 12 15-11 2-12 15Q48 35 37 33q11-2 12-15ZM212 77q1 12 11 13-10 1-11 13-1-12-11-13 10-1 11-13ZM196 8l2 7 6 2-6 2-2 7-2-7-6-2 6-2Z"/>
    <circle cx="239" cy="44" r="4"/><circle cx="54" cy="114" r="4"/><circle cx="77" cy="17" r="2"/>
  </g>
  <path fill="#a6fcfc" stroke="#f4ffff" stroke-width="2" d="M182 62q10 30-21 43 8-8 6-18-20 29-47 16-24-10-15-44l7 13q-1-16 19-35l9-18 9 22q-20 23 1 28l13-31 4 20 10 15Z"/>
  <path fill="#4150af" stroke="white" stroke-width="3" d="M155 64q21 41-17 42-33-3-19-35l6 9 9-25 9 18 7 8Z"/>
  <path fill="#fff197" stroke="none" d="m145 71-14 17 6-1-4 11 15-16h-8Z"/>
  <g stroke="#252343" stroke-width="3">
    <path fill="#7167f4" d="m29 136 76-26 33 8 35-9 75 27-7 16-88 21q-17 12-30 0l-87-22Z"/>
    <path fill="#9e8cfa" d="m36 133 33-21 69 12 74-9 30 18-7 12-92 22-16-2-84-21Z"/>
    <path fill="url(#wk-book)" d="m39 134 44-35q41 5 55 20 12-13 55-21l45 36q-46 1-100 30-50-25-99-30Z"/>
    <path d="M138 119v44" stroke="#7778ba"/>
    <path d="M68 126q25 2 54 15m-44-24q24 3 43 14m88-5q-27 4-55 17m44-25q-22 4-44 14" stroke="#8b8dcc"/>
    <path fill="#ff8e53" d="m103 138-10 22 11-2 5 10 7-24Z" stroke-width="2"/>
  </g>
</svg>`;

function icon(id){
  const shapes={
    boy:'M4 13l5-8 8-2 4 4-2 8-7 6Zm0 0 7-2 2-7m-2 7 8 4',
    girl:'m5 4 4 4-3 3 7 7 3-3 4 4m-2-16-5 5m2-4 3 3m-10 9-6 6',
    glasses:'M2 12q10-15 20 0-10 15-20 0ZM16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z',
    ponytail:'M6 10C2 4 5 1 8 6m10 4c4-6 1-9-2-4M6 14c-6-1-5-7-2-6m14 6c6-1 5-7 2-6M6 17q6-15 12 0c2 6-4 2-6 2s-8 4-6-2Z',
    teacher:'m2 20 13-17-5 13 12-9-6 12',
  };
  return '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+shapes[id]+'"/></svg>';
}

// The guide and hotbar share these strokes, in kit skill order.
const sigils={
  boy:[
    'M18 2 5 18h9l-1 12 14-18h-9ZM4 10h4M23 23h5M3 24h5',
    'M5 13V9l4-2 2 6-1-7 4-1 2 7-1-8h5l1 8V5l5 1 2 12-6 10H11L4 18l2-3h10l-1 4-5 2M23 29l6-8',
    'M28 13a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM13 16q8 2 11-8M4 21l3-3M3 29l7-6M13 29l4-4',
    'M18 2 5 17h9l-2 13 15-18h-9ZM3 12l6-8M29 20l-7 9M5 24l3-4M25 7l2-3'
  ],
  glasses:[
    'M16 2 28 7v7q-1 10-12 16Q5 24 4 14V7ZM16 7l6 8-6 8-6-8Z',
    'M3 4l8 8V6m0 6H5M29 4l-8 8V6m0 6h6M3 28l8-8v6m0-6H5M29 28l-8-8v6m0-6h6M18 16a2 2 0 1 0-4 0 2 2 0 1 0 4 0',
    'M11 11 4 4v7m0-7h7M21 11l7-7v7m0-7h-7M4 21v7l7-7m-7 7h7M28 21v7l-7-7m7 7h-7M16 10l5 6-5 6-5-6Z',
    'M16 2v28M4 9l24 14M4 23 28 9M11 5l5 5 5-5M11 27l5-5 5 5M5 15l5-3-1-6M27 17l-5 3 1 6M5 17l5 3-1 6M27 15l-5-3 1-6'
  ],
  girl:[
    'M14 4l14 14 2-4L18 2ZM16 8 5 22l-1 6 6-1 14-11M4 14l-2-4M9 8 7 5M19 26l4 2',
    'M15 9 24 3l-2 10 8 3-9 4 2 9-8-6-8 5 2-9-7-5 9-1-1-9ZM17 14l-3 4',
    'M14 9q-7 0-7 7t7 7m-3-20Q1 6 2 16q0 9 9 13M18 9q7 0 7 7t-7 7m3-20q10 3 9 13 0 9-9 13M16 12l3 4-3 4-3-4Z',
    'M3 16h4l3-8 4 17 4-21 4 18 3-6h4M5 10a12 12 0 0 1 8-6M5 22a12 12 0 0 0 22-1M23 6l4 4'
  ],
  ponytail:[
    'M3 4l10 5h6l10-5-3 16-10 9L6 20ZM9 14l3 2m11-2-3 2m-7 4h6l-3 3Z',
    'M11 14Q4 3 10 2q4-1 6 11 4-13 8-10 4 2-3 12 9 9-1 13H10Q0 24 11 14ZM11 20v1m9-1v1m-6 3h3M3 10h2M2 15h2',
    'M16 5a11 11 0 1 0 0 22 11 11 0 1 0 0-22ZM16 12l4 4-4 4-4-4ZM16 2v10m0 8v10M2 16h10m8 0h10M6 6l8 8m4 4 8 8M26 6l-8 8m-4 4-8 8',
    'M16 3 8 16l8 13 8-13ZM6 8l-4 8 5 9m19-17 4 8-5 9M16 10l-3 6 3 6 3-6Z'
  ],
  teacher:[
    'M3 27Q12 9 29 4L12 24ZM12 19 28 5M18 27l9-10M4 13l7-7',
    'M12 3 3 7v8q1 8 10 13l-1-9 5-4-6-3 7-9 11 5v7q-1 8-10 13l2-9-4-4',
    'M14 2q2 9-6 14l-2-6Q0 25 14 29q-5-5 2-13 0 4 4 7l2-4q2 5-3 10 13-3 8-19l-4 5Q23 7 14 2Z',
    'M4 11V4h7m10 0h7v7m0 10v7h-7M4 21v7h7M2 16q14-16 28 0-14 16-28 0ZM20 16a4 4 0 1 1-8 0 4 4 0 1 1 8 0'
  ]
};
function sigil(id,i){
  return '<svg class="wk-sigil" aria-hidden="true" viewBox="0 0 32 32"><path d="'+sigils[id][i]+'"/></svg>';
}

// The guide, room notebook and result sheet must all use the same skin.
export function teacherPortrait(workshop){
  return workshop?'./assets/portraits/workshop-teacher312.webp':'./assets/portraits/teacher.webp';
}
export function studentPortrait(id,workshop){
  const role=['boy','girl','glasses','ponytail'].includes(id)?id:'boy';
  return './assets/portraits/'+(workshop?'workshop-'+role+'310':role)+'.webp';
}

export function setupWorkshop(dialog,settings,save){
  const $=selector=>dialog.querySelector(selector);
  const toggle=$('#workshop-toggle'),student=$('#workshop-student'),preview=$('#workshop-kit');
  const roles=$('.workshop-roles');
  $('.workshop-art').innerHTML=cover;
  student.value=settings.workshopStudent;
  toggle.checked=!!settings.workshop;
  function show(id){
    const kit=KITS[id];
    for(const b of roles.children)b.setAttribute('aria-pressed',String(b.dataset.kit===id));
    const title=kit.reference;
    const detail=id==='teacher'?'四臂老师':kit.title;
    preview.innerHTML='<h3>'+icon(id)+title+'<small>'+detail+'</small></h3>'+kit.skills.map((skill,i)=>
      '<div class="workshop-row"><kbd>'+keys[i]+'</kbd>'+sigil(id,i)+'<div><b>'+skill.name+'</b><p>'+skill.description+'</p></div><strong>'+skill.cost+'</strong></div>'
    ).join('');
  }
  for(const id of ['boy','glasses','girl','ponytail','teacher']){
    const button=document.createElement('button');
    button.type='button';button.dataset.kit=id;
    const src=id==='teacher'?teacherPortrait(true):studentPortrait(id,true);
    const image='<img width="52" height="52" alt="" src="'+src+'">';
    button.innerHTML=image+KITS[id].reference;
    button.addEventListener('click',()=>show(id));
    roles.append(button);
  }
  show(student.value||'boy');
  toggle.addEventListener('change',()=>{
    settings.workshop=toggle.checked?'curse':'';
    save();
  });
  student.addEventListener('change',()=>{
    settings.workshopStudent=student.value;
    if(student.value)show(student.value);
    save();
  });
  return dialog;
}

function setText(element,text){if(element.textContent!==text)element.textContent=text;}

// Keep touch events local to the four keys so pressing one never also throws an item.
export function createWorkshopHUD(root,cast){
  const bar=document.createElement('section');
  bar.id='workshop-hud';bar.setAttribute('aria-label','咒力与技能');bar.hidden=true;
  bar.innerHTML='<div class="wk-energy"><span>咒力</span><div><i></i></div><b></b><small>/100</small><span class="wk-marks"></span></div><div class="wk-skills"></div><div class="wk-note"></div>';
  const energy=bar.querySelector('b'),fill=bar.querySelector('i'),note=bar.querySelector('.wk-note');
  const skills=bar.querySelector('.wk-skills'),marks=bar.querySelector('.wk-marks');
  let locked=true,feedback;
  const buttons=keys.map((key,i)=>{
    const button=document.createElement('button');
    button.type='button';button.innerHTML='<i></i><kbd>'+key+'</kbd><span></span><b></b>';
    button.addEventListener('pointerdown',e=>{
      e.preventDefault();e.stopPropagation();
      if(!locked&&e.button===0)cast(i);
    });
    button.addEventListener('click',e=>{
      e.stopPropagation();
      if(!locked&&e.detail===0)cast(i);
    });
    skills.append(button);
    return {button,icon:button.querySelector('i'),label:button.querySelector('span'),cost:button.querySelector('b')};
  });
  root.append(bar);
  return {
    signal(i){
      if(locked||!buttons[i])return;
      const {button}=buttons[i];
      feedback?.cancel();
      const low=button.classList.contains('wk-low');
      const still=document.body.classList.contains('reduce-motion')||matchMedia('(prefers-reduced-motion: reduce)').matches;
      const flash=low?'inset 0 0 16px #ff5353,0 0 10px #ff5e49':'inset 0 0 21px #fff8,0 0 10px var(--wk-spark)';
      const frames=still?[{boxShadow:flash},{}]:low?
        [{boxShadow:flash,translate:'-3px'},{translate:'3px'},{translate:'-2px'},{}]:
        [{boxShadow:flash,translate:'0 -4px',filter:'brightness(1.7)'},{}];
      feedback=button.animate?.(frames,{duration:low?330:275,easing:'ease-out'});
    },
    update(s){
      const w=s?.workshop,kit=KITS[w?.kit];
      bar.hidden=!kit||s.stage!=='class'||s.status!=='playing'||s.paused||!!s.player?.computerActive;
      locked=bar.hidden||w.frozen>0;
      if(bar.hidden)return;
      marks.hidden=w.kit!=='girl';
      if(!marks.hidden)setText(marks,'印记 × '+(w.marks||0));
      if(bar.dataset.kit!==w.kit){
        bar.dataset.kit=w.kit;
        buttons.forEach(({button,icon,label,cost},i)=>{
          icon.innerHTML=sigil(w.kit,i);
          const skill=kit.skills[i];
          button.title=skill.description;
          button.setAttribute('aria-label',skill.name+'，消耗 '+skill.cost+' 咒力');
          label.classList.toggle('wk-long-name',skill.name.length>=5);
          setText(label,skill.name);setText(cost,String(skill.cost));
        });
      }
      const value=Math.max(0,Math.min(100,Math.floor(w.energy)));
      if(energy.textContent!==String(value)){
        energy.textContent=String(value);fill.style.width=value+'%';
      }
      buttons.forEach(({button},i)=>{
        const active=w.shield&&i===0;
        button.classList.toggle('wk-active',!!active);
        if(i===3)button.classList.toggle('wk-ready',value>=kit.skills[i].cost);
        button.classList.toggle('wk-low',!active&&value<kit.skills[i].cost);
      });
      setText(note,locked?'':w.note||(w.left>0?'领域 '+Math.ceil(w.left)+' 秒':''));
    },
    dispose(){feedback?.cancel();bar.remove();}
  };
}
