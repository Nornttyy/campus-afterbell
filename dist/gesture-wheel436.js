import {GESTURES,gestureBlock} from './gesture-rules436.js?v=campus-436&rev=461';

const pages=[0,1].map(page=>GESTURES.filter(g=>g.page===page));
export function gestureSector(x,y){
  if(!Number.isFinite(x+y)||Math.hypot(x,y)<.148)return -1;
  return (Math.round(Math.atan2(x,-y)*4/Math.PI)+8)%8;
}
export function gestureReason(g,state){
  const p=state.player,d=state.drawer;
  return gestureBlock(g,p,!!(d?.open||d?.drawnSlot!=null||state.fixtureUse||state.holding||
    state.rescue?.id!=null||state.interaction?.kind||state.exam?.mode||p.bubble?.blowing));
}

// The locked cursor is virtual so opening the wheel never releases mouse
// capture or rotates the student's view. Touch users can tap an actual tile.
export function createGestureWheel({root,canvas,read,select}){
  const doc=root.ownerDocument;
  let layer,dial,title,subtitle,arrow,cursor,tiles=[],opened=false,page=0,hover=null,trigger=null;
  let dx=0,dy=0,rect,overArrow=false,scrollAt=-Infinity,touch=false;
  const disposers=[];
  function listen(target,type,fn,options){
    target.addEventListener(type,fn,options);
    disposers.push(()=>target.removeEventListener(type,fn,options));
  }
  function element(tag,cls,parent){
    const el=doc.createElement(tag);el.className=cls;parent.append(el);
    if(tag==='button'){el.type='button';el.tabIndex=-1;}
    return el;
  }
  function build(){
    layer=element('div','gesture-overlay',root);layer.id='gesture-wheel';
    layer.setAttribute('role','group');layer.setAttribute('aria-label','学生动作');
    dial=element('div','gesture-dial',layer);
    tiles=GESTURES.map((g,i)=>{
      const radians=g.slot*Math.PI/4;
      const el=element('button','gesture-slot',dial);
      el.dataset.gesture=g.id;el.setAttribute('aria-label',g.label);
      el.style.left=(50+36.2*Math.sin(radians))+'%';
      el.style.top=(50-36.2*Math.cos(radians))+'%';
      el.style.setProperty('--turn',(g.slot*45)+'deg');
      const art=element('i','gesture-figure',element('span','gesture-cut',el));
      art.style.backgroundPosition=(i%5*25)+'% '+(Math.floor(i/5)*100)+'%';
      return {g,el};
    });
    const middle=element('div','gesture-center',dial);middle.setAttribute('aria-live','polite');
    title=element('b','gesture-name',middle);
    subtitle=element('small','gesture-block',middle);
    arrow=element('button','gesture-next',dial);
    cursor=element('i','gesture-pointer',dial);cursor.setAttribute('aria-hidden','true');
    listen(layer,'contextmenu',e=>e.preventDefault());
    listen(doc,'wheel',e=>{
      if(!opened||!e.deltaY)return;
      e.preventDefault();e.stopPropagation();
      if(e.timeStamp-scrollAt>190){flip();scrollAt=e.timeStamp;}
    },{passive:false,capture:true});
    listen(doc,'pointerdown',e=>{
      if(!opened)return;
      if(!layer.contains(e.target)&&doc.pointerLockElement!==canvas)return;
      e.preventDefault();e.stopPropagation();
      if(e.button!==0){cancel();return;}
      if(e.target===arrow||(doc.pointerLockElement===canvas&&overArrow)){flip();return;}
      // Adjacent rectangular button boxes overlap in the corners. Pick
      // by angle here too, so the tap agrees with the visible sector.
      if(doc.pointerLockElement!==canvas||touch)move(e,true);
      if(hover||!touch)commit();
      else if(Math.hypot(dx,dy)<.148&&read().player.gesture){cancel();select(null);}
      else cancel();
    },true);
    listen(doc.defaultView,'resize',()=>{if(opened){rect=dial.getBoundingClientRect();resetPointer();}});
  }
  function highlight(g,state=read()){
    hover=g||null;
    for(const {el,g:item} of tiles){
      if(item.page!==page){el.classList.remove('selected');continue;}
      const disabled=String(!!gestureReason(item,state));
      if(el.getAttribute('aria-disabled')!==disabled)el.setAttribute('aria-disabled',disabled);
      el.classList.toggle('selected',item===hover);
    }
    const name=g?.label||'',reason=g?gestureReason(g,state):touch?(state.player.gesture?'点此停止':'点此关闭'):'';
    if(title.textContent!==name)title.textContent=name;
    if(subtitle.textContent!==reason)subtitle.textContent=reason;
  }
  function resetPointer(){
    dx=dy=0;overArrow=false;arrow.classList.remove('selected');
    cursor.style.left=cursor.style.top='50%';
    cursor.hidden=touch||doc.pointerLockElement!==canvas;
    highlight(null);
  }
  function showPage(n){
    page=n;layer.dataset.page=String(n+1);
    for(const {g,el} of tiles)el.hidden=g.page!==n;
    arrow.textContent=n?'‹':'›';arrow.setAttribute('aria-label',n?'上一页':'下一页');
    resetPointer();
  }
  function flip(){showPage(1-page);}
  function open(code=null){
    if(opened||!doc?.createElement)return false;
    if(!layer)build();
    trigger=code;touch=code===null;scrollAt=-Infinity;opened=true;
    layer.hidden=false;root.setAttribute('data-gesturing','');
    layer.classList.toggle('touch',touch);
    rect=dial.getBoundingClientRect();showPage(0);
    return true;
  }
  function cancel(){
    if(!opened)return;
    opened=false;trigger=null;hover=null;layer.hidden=true;root.removeAttribute('data-gesturing');
  }
  function commit(){
    const item=hover;
    if(item&&gestureReason(item,read())&&touch)return;
    cancel();
    if(item&&!gestureReason(item,read()))select(item.id);
  }
  function move(e,absolute=false){
    if(!opened)return false;
    if(touch&&!absolute)return true;
    const locked=doc.pointerLockElement===canvas&&!absolute;
    if(locked){
      dx+=e.movementX/rect.width*1.35;dy+=e.movementY/rect.height*1.35;
      const clamp=Math.max(1,Math.hypot(dx,dy)/.66);dx/=clamp;dy/=clamp;
    }else{
      dx=(e.clientX-rect.left)/rect.width-.5;dy=(e.clientY-rect.top)/rect.height-.5;
    }
    cursor.hidden=!locked;
    if(locked){cursor.style.left=(50+100*dx)+'%';cursor.style.top=(50+100*dy)+'%';}
    overArrow=Math.abs(dx-.46)<.066&&Math.abs(dy-.43)<.075;
    arrow.classList.toggle('selected',overArrow);
    const sector=overArrow||(!locked&&Math.hypot(dx,dy)>.59)?-1:gestureSector(dx,dy);
    const next=pages[page].find(g=>g.slot===sector)||null;
    if(next!==hover)highlight(next);
    return true;
  }
  function key(e,action){
    if(!opened)return false;
    const code=e.code;
    if(code===trigger)return true;
    if(action==='pause'||code==='Escape'){cancel();return true;}
    if(action==='return'){cancel();select(null);return true;}
    if(['forward','back','left','right'].includes(action))return false;
    if(e.repeat)return true;
    if(['Tab','PageDown','PageUp'].includes(code))flip();
    else if(code.startsWith('Arrow')){
      const list=pages[page],step=code==='ArrowLeft'||code==='ArrowUp'?-1:1;
      highlight(list[hover?(list.indexOf(hover)+list.length+step)%list.length:step<0?list.length-1:0]);cursor.hidden=true;
    }else if(code==='Enter'||code==='NumpadEnter')commit();
    return true;
  }
  return {
    open,move,key,cancel,get visible(){return opened;},
    release(code){if(!opened||trigger!==code)return false;commit();return true;},
    refresh(state,available){if(opened){if(!available)cancel();else highlight(hover,state);}},
    dispose(){cancel();for(const dispose of disposers)dispose();layer?.remove();}
  };
}
