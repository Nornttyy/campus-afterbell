// The normal E / Q / use prompts are restored in the same frame the
// drone session ends. All counters are authoritative; none run on UI time.
export function supplyStatusText(s){
  if(s.paused||s.status!=='playing'||s.role!=='student')return '';
  if(s.flight)return '无人机遥控  '+s.flight.remaining+' 秒';
  const active=s.supply;
  if(!active)return '';
  const labels=[];
  if(active.grabs!=null)labels.push('夹子  '+active.grabs+' 次');
  if(active.small>0)labels.push('缩小  '+active.small+' 秒');
  if(active.invisible>0)labels.push('隐身  '+active.invisible+' 秒');
  if(active.mark>0)labels.push('嘴边有痕迹  '+active.mark+' 秒');
  if(active.indoors===false)labels.push('请到教室内按铃');
  return labels.join('  ·  ');
}
export function supplyIntent(s){
  const p=s.player;
  if(s.flight){
    const aim=s.flight.target;
    if(aim?.close!=null)return {use:aim.close?null:aim.label,back:aim.close?aim.label:'退出',
      text:'按住 '+(aim.close?'Q ':'E ')+aim.label+'（3 秒）'};
    return {use:aim?.label,back:'退出',text:aim?(aim.type==='rescue'||aim.type==='light'?'按住 ':'')+'E '+aim.label:''};
  }
  if(p.clampedBy!=null)return {back:'挣脱',text:'Q 挣脱'};
  if(p.clampId!=null)return {use:'松开',back:'松开',text:'E 松开'};
  return null;
}

// A short-lived rim arrow per noise, sharing a single DOM layer. No names,
// silhouettes, distances or projected world positions are drawn on the HUD.
export function radarHud(root){
  let layer=null;
  const arrows=[];
  return state=>{
    const marks=state?.role==='teacher'&&!state.paused&&state.surveillance?.viewing==null?state.radar?.marks:null;
    if(!marks?.length){
      if(layer)layer.hidden=true;
      return;
    }
    if(!layer){
      layer=document.createElement('div');layer.id='sound-radar';
      layer.setAttribute('aria-hidden','true');
      layer.style.cssText='position:absolute;inset:0;pointer-events:none;z-index:8';
      root.append(layer);
    }
    layer.hidden=false;
    while(arrows.length<marks.length){
      const arrow=document.createElement('i'),tip=document.createElement('i');
      arrow.style.cssText='position:absolute;top:50%;left:50%;width:0;height:0;filter:drop-shadow(0 1px 2px #142335b0)';
      tip.style.cssText='position:absolute;top:-28vmin;left:-2.3vmin;width:4.6vmin;height:2.6vmin;background:#fff5b1;clip-path:polygon(50% 0,100% 100%,50% 68%,0 100%)';
      arrow.append(tip);layer.append(arrow);arrows.push(arrow);
    }
    for(let i=0;i<arrows.length;i++){
      const mark=marks[i],a=arrows[i];
      a.hidden=!mark;if(!mark)continue;
      a.style.transform='rotate('+mark.bearing.toFixed(4)+'rad)';
      a.style.opacity=String(Math.min(1,mark.life*5));
    }
  };
}
