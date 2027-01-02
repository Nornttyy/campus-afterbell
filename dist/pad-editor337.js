import {extras,locate,normalizeLayouts,padKeys,padPositions,playArea,profileId,saveCentre,sizeLimits} from './pad-layout337.js?v=campus-337&rev=458';
import {touchIcon} from './touch-pad336.js?v=campus-336&rev=458';

const icons={
 exit:'M6 6l12 12M6 18 18 6',undo:'M8 4 3 9l5 5M4 9h10a6 6 0 0 1 0 12h-3',
 reset:'M3 4v6h6M3 10a9 9 0 1 1 1 7',dock:'M4 4h16M4 20h16M12 7v10M9 10l3-3 3 3M9 14l3 3 3-3',
 resize:'M6 18 18 6M6 11v7h7M11 6h7v7', ok:'m4 12 5 5L20 6',pause:'M8 5v14M16 5v14',
 stick:'M12 4v16M4 12h16M9 7l3-3 3 3M9 17l3 3 3-3M7 9l-3 3 3 3M17 9l3 3-3 3'
};
const svg=id=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+icons[id]+'"/></svg>';
const faces={stick:['移动','stick'],use:['使用','use'],e:['交互','hand'],q:['返回','back'],jump:['跳跃','jump'],crawl:['爬行','crawl'],skill:['动作 / 技能','gesture'],torch:['手电筒','torch'],pause:['暂停','pause'],cast1:['技能一'],cast2:['技能二'],cast3:['技能三'],cast4:['大招']};
const tool=(id,label,name)=>'<button type="button" data-tool="'+id+'" title="'+label+'" aria-label="'+label+'">'+svg(name||id)+'</button>';

// This dialog owns a private draft. Opening it, cancelling, rotating and
// undoing edits never send partial changes to the active game.
export function editPad(doc,touch,commit){
 const dialog=doc.createElement('dialog');
 dialog.id='pad-editor';dialog.setAttribute('aria-label','自定义触屏按键');
 const $=s=>dialog.querySelector(s);
 dialog.innerHTML=`<div class="pad-field"><i class="pad-aim"></i><div class="pad-tip">拖动按键换位置，拖动角标调大小</div>
  <div class="pad-energy" hidden>咒力</div></div>
  <div class="pad-dock">
   <div class="pad-tools">${tool('exit','取消')}
    <div class="pad-tabs"><button type="button" data-kind="normal">普通</button><button type="button" data-kind="extra">工坊</button></div>
    ${tool('undo','撤销')}${tool('reset','重置当前布局')}${tool('dock','上下移动工具栏')}
    <button type="button" data-tool="save">${svg('ok')}保存</button>
   </div>
   <div class="pad-size"><strong></strong><input aria-label="选中按键大小" type="range" step="1"><output></output>${tool('single','还原当前按键','reset')}</div>
  </div>`;
 const areaEl=$('.pad-field'),dock=$('.pad-dock'),slider=$('input'),undo=$('[data-tool=undo]'),single=$('[data-tool=single]');
 const keys={},history={},layouts=normalizeLayouts(touch.layouts);
 let workshop=doc.querySelector('#workshop-hud')?.hasAttribute('data-kit')&&doc.querySelector('#pause-dialog')?.open||false;
 let area,id,selected='use',points,drag,sliderStart;
 for(const key of [...padKeys,...extras]){
  const b=doc.createElement('button'),[label,icon]=faces[key];
  b.type='button';b.dataset.pad=key;b.setAttribute('aria-label',label);
  b.innerHTML=extras.includes(key)?'<b>'+key.slice(-1)+'</b><span>'+label+'</span>':
   icons[icon]?svg(icon):touchIcon(icon)+'<span>'+label+'</span>';
  keys[key]=b;areaEl.append(b);
 }
 const grip=doc.createElement('button');grip.type='button';grip.className='pad-grip';
 grip.setAttribute('aria-label','拖动缩放');grip.innerHTML=svg('resize');areaEl.append(grip);
 const remember=before=>{
  if(JSON.stringify(before)===JSON.stringify(layouts[id]||{}))return;
  const stack=history[id]??=[];stack.push(before);if(stack.length>40)stack.shift();
  undo.disabled=false;
 };
 function paint(){
  points=padPositions(touch,area,workshop,layouts[id]);
  for(const [key,node] of Object.entries(keys)){
   node.hidden=!points[key];if(node.hidden)continue;
   node.setAttribute('aria-pressed',String(key===selected));locate(node,points[key]);
  }
  const p=points[selected],r=p.size*.365;
  // Put the corner grip on the free side of the rim, away from other keys.
  const choices=[];
  for(const dx of [-1,1])for(const dy of [-1,1]){
   const x=p.x+dx*(r+5),y=p.y+dy*(r+5);
   const free=Math.min(x-area.x,y-area.y,area.x+area.w-x,area.y+area.h-y,...Object.values(points).filter(o=>o!==p).map(o=>Math.hypot(o.x-x,o.y-y)-o.size/2));
   choices.push({x,y,free});
  }
  const best=choices.sort((a,b)=>b.free-a.free)[0];
  locate(grip,{x:best.x,y:best.y,size:30});
  const [min,max]=sizeLimits(selected);
  slider.min=min;slider.max=max;slider.value=p.size;
  slider.style.setProperty('--filled',100*(p.size-min)/(max-min)+'%');
  $('.pad-size strong').textContent=faces[selected][0];
  $('output').textContent=p.size+' px';
  undo.disabled=!history[id]?.length;single.disabled=!layouts[id]?.[selected];
 }
 function change(p){
  const next={...layouts[id]};delete next[selected];
  next[selected]=saveCentre(touch,area,p,selected);layouts[id]=next;
  paint();
 }
 function stopDrag(cancel){
  if(!drag)return;
  const {before,pointerId}=drag;drag=null;
  if(areaEl.hasPointerCapture(pointerId))areaEl.releasePointerCapture(pointerId);
  delete dialog.dataset.dragging;
  if(cancel)layouts[id]=before;else remember(before);
  paint();
 }
 function refresh(){
  stopDrag(true);sliderStart=null;
  area=playArea(areaEl);id=profileId(area.width,area.height,workshop);
  if(!workshop&&extras.includes(selected))selected='use';
  $('.pad-energy').hidden=!workshop;
  for(const b of dialog.querySelectorAll('[data-kind]'))b.setAttribute('aria-pressed',String(workshop===(b.dataset.kind==='extra')));
  paint();
 }
 function scale(value){
  const [min,max]=sizeLimits(selected);
  change({...points[selected],size:Math.round(Math.min(max,Math.max(min,value)))});
 }
 areaEl.addEventListener('pointerdown',e=>{
  const button=e.target.closest('button');
  if(!button||e.button!==0||drag)return;
  e.preventDefault();sliderStart=null;
  const gripMode=button===grip;
  if(!gripMode)selected=button.dataset.pad;
  const start=points[selected];
  drag={pointerId:e.pointerId,x:e.clientX,y:e.clientY,start,gripMode,before:layouts[id]||{}};
  areaEl.setPointerCapture(e.pointerId);paint();
 });
 areaEl.addEventListener('pointermove',e=>{
  if(drag?.pointerId!==e.pointerId)return;
  const {start,x,y,gripMode}=drag,dx=e.clientX-x,dy=e.clientY-y;
  if(!dialog.dataset.dragging&&Math.hypot(dx,dy)<3)return;
  dialog.dataset.dragging='true';
  if(gripMode)scale(start.size+2*(Math.hypot(e.clientX-start.x,e.clientY-start.y)-Math.hypot(x-start.x,y-start.y)));
  else change({...start,x:start.x+dx,y:start.y+dy});
 });
 areaEl.addEventListener('pointerup',e=>{
  if(drag?.pointerId!==e.pointerId)return;
  const moved=dialog.dataset.dragging;
  stopDrag(false);
  const box=dock.getBoundingClientRect(),p=points[selected];
  if(moved&&p.y>=box.top&&p.y<=box.bottom&&p.x>=box.left&&p.x<=box.right)dock.classList.toggle('at-bottom');
 });
 for(const type of ['pointercancel','lostpointercapture'])areaEl.addEventListener(type,e=>{if(drag?.pointerId===e.pointerId)stopDrag(true);});
 areaEl.addEventListener('keydown',e=>{
  const key=e.target.dataset.pad;if(!key)return;
  const v={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]}[e.key];
  if(!v)return;
  e.preventDefault();selected=key;const p=points[key],d=e.shiftKey?10:2,before=layouts[id]||{};
  change({...p,x:p.x+v[0]*d,y:p.y+v[1]*d});remember(before);
 });
 areaEl.addEventListener('click',e=>{
  const key=e.target.closest('[data-pad]')?.dataset.pad;
  if(key&&e.detail===0){selected=key;paint();}
 });
 slider.oninput=()=>{sliderStart??=layouts[id]||{};scale(Number(slider.value));};
 slider.onchange=()=>{if(sliderStart)remember(sliderStart);sliderStart=null;};
 dock.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b||drag)return;
  if(b.dataset.kind){workshop=b.dataset.kind==='extra';refresh();return;}
  const before=layouts[id]||{};
  switch(b.dataset.tool){
   case 'exit':dialog.close();return;
   case 'save':commit(normalizeLayouts(layouts));dialog.close();return;
   case 'dock':dock.classList.toggle('at-bottom');return;
   case 'single':layouts[id]={...before};delete layouts[id][selected];remember(before);break;
   case 'reset':delete layouts[id];remember(before);break;
   case 'undo':layouts[id]=history[id].pop();break;
  }
  paint();
 });
 doc.body.append(dialog);dialog.showModal();refresh();
 const observer=new ResizeObserver(()=>{if(dialog.open)refresh();});
 observer.observe(areaEl);
 dialog.addEventListener('close',()=>{observer.disconnect();dialog.remove();},{once:true});
 return ()=>{if(dialog.open)dialog.close();};
}
