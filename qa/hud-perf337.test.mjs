import test from 'node:test';
import assert from 'node:assert/strict';
import {field,text,attribute} from '../dist/hud-write337.js';
import {createVisionEffects} from '../dist/vision-effects.js';
import {BUS,BUS_WALLS,busSight} from '../dist/bus-layout86.js';
import {createSeatLayout,createLayoutContext} from '../dist/classroom-layout.js';
import {simulateLooseItems} from '../dist/loose-rigid-body200.js';
import {GROUND_ITEM_ANCHOR} from '../dist/ground-item-size191.js';

test('unchanged HUD fields perform no mutations and still reconcile external edits',()=>{
 let writes=0;
 const element=new Proxy({
  getAttribute(k){return this[k];},setAttribute(k,v){this[k]=v;}
 },{set(n,k,v){writes++;n[k]=v;return true;}});
 function update(count){
  field(element,'hidden',count===0);
  text(element,count);
  attribute(element,'aria-valuenow',count);
 }
 update(0);
 for(let i=0;i<120;i++)update(0);
 assert.equal(writes,3);
 update(20);
 assert.equal(writes,6);
 element.hidden=true;
 update(20);
 assert.equal(writes,8);
 assert.equal(element.hidden,false);
});

test('hidden camera effects skip synchronous layout and still handle impact, resize and expiry',()=>{
 let reads=0,width=620,observer,visible;
 const win={devicePixelRatio:1,ResizeObserver:class{
  constructor(fn){observer=fn;}
  observe(){}disconnect(){}
 }};
 const ctx=new Proxy({createRadialGradient:()=>({addColorStop(){}})},{get:(o,k)=>o[k]??(()=>{})});
 const host={
  ownerDocument:{defaultView:win,createElement:()=>({style:{},getContext:()=>ctx,setAttribute(){},remove(){}})},
  appendChild(n){visible=n;},
  getBoundingClientRect(){reads++;return {width,height:340};}
 };
 const api=createVisionEffects(host),before=reads;
 for(let i=0;i<120;i++)api.update({player:{}});
 assert.equal(reads,before);
 api.update({player:{flashLeft:2}});
 assert.equal(visible.hidden,false);
 width=810;observer();
 assert.equal(visible.width,width);
 api.update(null);
 assert.equal(visible.hidden,true);
 const after=reads;
 api.update(null);
 assert.equal(reads,after);
 api.dispose();
});

test('coach sight still samples at 11 cm, including reversed, axis aligned and narrow door rays',()=>{
 const door={id:'toilet-door-0',minX:2,maxX:2.055,minZ:-18,maxZ:-8};
 const ctx={furnitureDynamicSolids:[door]};
 // Brute force oracle for open stationary coach, both endpoints on one deck.
 function sampled(a,b){
  const n=Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)/.11);
  const walls=BUS_WALLS.filter(w=>(w.minY>=BUS.high)===!!a.busDeck);
  if(!a.busDeck)walls.push(door);
  for(let i=1;i<n;i++){
   const x=a.x+(b.x-a.x)*(i/n),z=a.z+(b.z-a.z)*(i/n);
   if(walls.some(w=>x>w.minX&&x<w.maxX&&z>w.minZ&&z<w.maxZ))return false;
  }
  return true;
 }
 const {minX,minZ,maxX,maxZ}=BUS.body;
 let seed=337;
 const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const pos=busDeck=>({x:minX+(maxX-minX)*random(),z:minZ+(maxZ-minZ)*random(),busDeck});
 for(let i=0;i<800;i++){
  const a=pos(i%2),b=pos(i%2);
  if(i%3===0)b.z=a.z;
  if(i%5===0)b.x=a.x;
  if(i%7===0)b.x=a.x+1e-12;
  assert.equal(busSight(a,b,ctx),sampled(a,b));
  assert.equal(busSight(b,a,ctx),sampled(b,a));
 }
});

test('a stack of dropped items stays in contact and falls after removing its support',()=>{
 const map='tiered',layout=createLayoutContext(createSeatLayout(73,'rows-long',map));
 const groundItems=new Map([0,1].map(id=>[id,{id,x:0,z:-4.7,y:.25+id*.13,action:'phone',age:0,yaw:0}]));
 const round={map,layout,groundItems};
 const sim=()=>{for(let i=0;i<180;i++)simulateLooseItems(round,1/60,()=>[105,26,176]);};
 sim();
 const top=groundItems.get(1);
 assert.ok(Math.abs(top.y-GROUND_ITEM_ANCHOR-.026)<.002);
 groundItems.delete(0);
 sim();
 assert.ok(top.settled);
 assert.ok(Math.abs(top.y-GROUND_ITEM_ANCHOR)<.002);
});
