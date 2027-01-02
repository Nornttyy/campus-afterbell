// A saved position is the button centre as a fraction of the safe play area.
// Store only moved controls. The rest still follow the global spacing sliders.
export const padKeys=['stick','use','e','jump','q','crawl','skill','pause','torch'];
export const extras=['cast1','cast2','cast3','cast4'];
export const profileId=(w,h,workshop)=>(w>h?'landscape':'portrait')+(workshop?'Workshop':'');
const clamp=(v,min,max)=>Math.max(min,Math.min(v,max));
export const sizeLimits=key=>key==='stick'?[78,200]:key==='pause'?[44,84]:extras.includes(key)?[50,114]:[44,126];
export function normalizeLayouts(raw){
 const layouts={};
 for(const id of ['portrait','landscape','portraitWorkshop','landscapeWorkshop']){
  const group=raw?.[id];
  if(!group||typeof group!=='object')continue;
  const clean={};
  for(const [key,v] of Object.entries(group)){
   if(!padKeys.includes(key)&&!(id.endsWith('Workshop')&&extras.includes(key)))continue;
   if(!v||![v.x,v.y,v.size].every(Number.isFinite))continue;
   clean[key]={x:clamp(v.x,0,1),y:clamp(v.y,0,1),size:clamp(Math.round(v.size),...sizeLimits(key))};
  }
  if(Object.keys(clean).length)layouts[id]=clean;
 }
 return layouts;
}
export function playArea(el){
 const style=getComputedStyle(el);
 const safe=side=>parseFloat(style.getPropertyValue('--play-'+side))||0;
 const width=el.clientWidth,height=el.clientHeight,x=safe('left'),y=safe('top');
 return {width,height,x,y,w:width-x-safe('right'),h:height-y-safe('bottom')};
}
export function saveCentre(t,area,{x,y,size},key){
 const u=(x-area.x)/area.w;
 return {x:t.leftHanded&&key!=='pause'?1-u:u,y:(y-area.y)/area.h,size:Math.round(size)};
}
// Resolve collisions on edit or viewport change only. Most edits take the
// first branch. On a crowded screen try the nearest free neighbour edges.
function fit(rect,area,taken){
 const {x,y,w,h}=area;
 for(let size=rect.size;size>=rect.min;size=Math.max(rect.min,size-6)){
  const radius=size/2,lo=x+radius+4,hi=x+w-radius-4,top=y+radius+4,end=y+h-radius-4;
  const px=clamp(rect.x,lo,hi),py=clamp(rect.y,top,end);
  const free=(a,b)=>!taken.some(r=>Math.abs(r.x-a)<r.w/2+radius+2-1e-5&&Math.abs(r.y-b)<r.h/2+radius+2-1e-5);
  if(lo<=hi&&top<=end){
   if(free(px,py))return {x:px,y:py,size};
   const xs=[px,lo,hi],ys=[py,top,end];
   for(const r of taken){
    const dx=r.w/2+radius+2,dy=r.h/2+radius+2;
    if(r.x-dx>=lo)xs.push(r.x-dx);
    if(r.x+dx<=hi)xs.push(r.x+dx);
    if(r.y-dy>=top)ys.push(r.y-dy);
    if(r.y+dy<=end)ys.push(r.y+dy);
   }
   let best=Infinity,point;
   for(const a of xs)for(const b of ys){
    const d=(a-px)**2+(b-py)**2;
    if(d<best&&free(a,b)){point={x:a,y:b,size};best=d;}
   }
   if(point)return point;
  }
  if(size===rect.min)break;
 }
}
export function padPositions(t,area,workshop=false,edits={}){
 const {width:vw,height:vh,x,y,w,h}=area,portrait=vw<=vh,narrow=portrait&&workshop&&vw<=690;
 const pad=portrait?clamp(Math.min(t.size,vw*.172,vh*.12),49,96):
  workshop?clamp(Math.min(t.size,vw*.083,vh*.16),46,80):clamp(Math.min(t.size,vw*.102,vh*.166),50,96);
 const edge=Math.min(t.edge,vw*(portrait?.06:workshop?.027:.05));
 const bottom=workshop&&!portrait&&vw<=560?92:Math.min(t.bottom,vh*.13)+(narrow?91:0);
 const stick=portrait?clamp(Math.min(t.size*1.8,vw*.33,vh*.26),90,170):clamp(Math.min(t.size*1.78,vh*.33,vw*.25),100,172);
 const step=pad+Math.min(t.spacing,...(portrait?[vw*.024]:[vw*.02,vh*.023]));
 const positions={},mirror=u=>t.leftHanded?w-u:u;
 const put=(key,u,v,size)=>positions[key]={x:x+mirror(u),y:y+v,size:Math.round(size)};
 const button=(key,col,row,d=.89,dy=0)=>put(key,w-edge-pad/2-col*step,h-bottom-pad/2-row*step+pad*dy,Math.max(46,pad*d));
 put('stick',edge+stick/2,h-bottom-stick/2,stick);
 positions.pause={x:x+w-32,y:y+32,size:44};
 button('use',0,0,1.08);button('e',0,1,1);
 button('jump',portrait?0:1,portrait?2:1,.89,portrait?0:-.21);
 button('q',1,portrait?1:0,.89,portrait?.12:-.12);
 button('crawl',portrait?1:2,0);button('skill',portrait?1:2,portrait?2:1);
 button('torch',0,portrait?3:2);
 const reserved=[];
 if(workshop){
  const bar=narrow?Math.min(300,vw*.86):vw<=690?Math.max(212,vw*.36):Math.min(330,vw*.39);
  const base=y+h-(narrow?10:Math.max(0,vh*.028-(vh-h-y)));
  const d=Math.min(65,Math.max(50,Math.round((bar-18)/4)));
  reserved.push({x:vw/2,y:base-d-17,w:bar,h:24});
  extras.forEach((key,i)=>put(key,w/2+(i-1.5)*(d+5),base-d/2,d));
 }
 // Most recently dragged key takes precedence. Never write a reflow back
 // to storage. This lets a bigger screen restore the intended spacing.
 const order=[...new Set([...Object.keys(edits).reverse(),...Object.keys(positions)])].filter(k=>positions[k]);
 for(const limit of [Infinity,78,54]){
  const placed={},taken=reserved.slice();
  for(const key of order){
   const edit=edits[key],p=edit?{x:x+(key==='pause'?edit.x*w:mirror(edit.x*w)),y:y+edit.y*h,size:edit.size}:positions[key];
   const min=sizeLimits(key)[0],size=Math.max(min,Math.min(p.size,limit));
   const slot=fit({...p,size,min},area,taken);
   if(!slot)break;
   placed[key]=slot;taken.push({...slot,w:slot.size,h:slot.size});
  }
  if(Object.keys(placed).length===order.length)return placed;
 }
 return positions;
}
export function locate(node,p){
 node.style.setProperty('--key-x',(p.x-p.size/2)+'px');
 node.style.setProperty('--key-y',(p.y-p.size/2)+'px');
 node.style.setProperty('--key-size',p.size+'px');
}
export function watchPadLayout(root){
 let layout,enabled=false,workshop=false;
 const view=root?.ownerDocument?.defaultView;
 let active=[];
 function clear(){
  for(const el of active){
   el.removeAttribute('data-custom-pad');
   for(const k of ['x','y','size'])el.style.removeProperty('--key-'+k);
  }
  active=[];
 }
 function sync(){
  clear();
  if(!view||!enabled||!layout?.layouts||!root.clientWidth||!root.clientHeight)return;
  const area=playArea(root);
  const edits=layout.layouts[profileId(area.width,area.height,workshop)];
  if(!edits)return;
  const points=padPositions(layout,area,workshop,edits);
  for(const [key,point] of Object.entries(points)){
   const node=root.querySelector(key==='pause'?'#pause-game':extras.includes(key)?'.wk-skills button:nth-child('+key.at(-1)+')':'#touch-'+key);
   if(!node)continue;
   node.setAttribute('data-custom-pad','');locate(node,point);active.push(node);
  }
 }
 const observer=view?.ResizeObserver?new view.ResizeObserver(sync):null;
 return {
  set(prefs,on){
   layout=prefs.touch;enabled=on;
   observer?.disconnect();view?.removeEventListener('resize',sync);
   if(on&&layout?.layouts){
    observer?.observe(root);view?.addEventListener('resize',sync);
   }
   sync();
  },
  workshop(value){if(value!==workshop){workshop=value;sync();}},
  dispose(){observer?.disconnect();view?.removeEventListener('resize',sync);clear();}
 };
}
