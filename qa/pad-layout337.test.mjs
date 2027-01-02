import test from 'node:test';
import assert from 'node:assert/strict';
import {normalizeControls, readControls} from '../dist/control-settings64.js';
import {padKeys,extras,padPositions,playArea,profileId,saveCentre,normalizeLayouts,watchPadLayout} from '../dist/pad-layout337.js';

const defaults=normalizeControls().touch;
const rect=(width,height,x=0,y=0)=>({x,y,width,height,w:width-x*2,h:height-y*2});
test('thumb positions travel independently between devices, and use separate orientation and workshop profiles',()=>{
 const first=rect(850,400,32,10),second=rect(1100,500,15,8);
 const edit=saveCentre(defaults,first,{x:425,y:237,size:82},'e');
 const touch={...defaults,layouts:{landscape:{e:edit},portrait:{e:{x:.34,y:.52,size:65}},landscapeWorkshop:{cast4:{x:.88,y:.4,size:86}}}};
 const saved=readControls({getItem:()=>JSON.stringify({touch})});
 assert.deepEqual(saved.touch,touch);
 for(const a of [first,second,rect(400,850)]){
  const group=saved.touch.layouts[profileId(a.width,a.height,false)];
  const {e}=padPositions(touch,a,false,group);
  assert.equal(e.size,group.e.size);assert.equal(e.x,a.x+group.e.x*a.w);assert.equal(e.y,a.y+group.e.y*a.h);
 }
 const {cast4}=padPositions(touch,first,true,touch.layouts.landscapeWorkshop);
 assert.equal(cast4.size,86);
 assert.equal(cast4.x,32+first.w*.88);
 assert.deepEqual(normalizeControls(saved),saved);
});

test('invalid positions cannot hide buttons or inject unknown keys',()=>{
 assert.deepEqual(normalizeLayouts({other:{},landscape:{skill:{x:Infinity},cast1:{x:1,y:2,size:100},key:{},e:{x:2,y:-2,size:500},stick:{x:.3,y:.4,size:-1}}}),
  {landscape:{e:{x:1,y:0,size:126},stick:{x:.3,y:.4,size:78}}});
 assert.deepEqual(normalizeControls({touch:{layouts:null}}),normalizeControls());
});

test('dragging across other controls cannot make a thumb target unreachable',()=>{
 for(const a of [rect(320,568),rect(480,320),rect(667,375,32,12),rect(830,394,38,15),rect(375,812,0,44),rect(1024,768)]){
  for(const workshop of [false,true])for(const leftHanded of [false,true]){
   const keys=workshop?[...padKeys,...extras]:padKeys;
   const duplicate=Object.fromEntries(keys.map(key=>[key,{x:.55,y:.8,size:key==='stick'?180:84}]));
   const before=JSON.stringify(duplicate);
   const points=padPositions({...defaults,leftHanded},a,workshop,duplicate);
   const occupied=[];
   for(const key of keys){
    const p=points[key],r=p.size/2;
    assert.ok(r>=22&&p.x-r>=a.x&&p.x+r<=a.w+a.x&&p.y-r>=a.y&&p.y+r<=a.y+a.h,key+' outside '+a.width);
    for(const b of occupied)assert.ok(Math.max(Math.abs(b.x-p.x),Math.abs(b.y-p.y))>=r+b.size/2,key+' overlap '+a.width);
    occupied.push(p);
   }
   assert.equal(JSON.stringify(duplicate),before);
  }
 }
});

test('left-handed controls mirror their centres, leaving pause where it was placed',()=>{
 const a=rect(840,390,20,9),left={...defaults,leftHanded:true};
 for(const key of padKeys){
  const p={x:184,y:160,size:84},edit=saveCentre(left,a,p,key);
  assert.deepEqual(padPositions(left,a,false,{[key]:edit})[key],p);
  assert.equal(padPositions(defaults,a,false,{[key]:edit})[key].x,key==='pause'?184:656);
 }
});

test('only customized touch layouts observe size changes and clean up on desktop or exit',()=>{
 const old=globalThis.getComputedStyle;
 globalThis.getComputedStyle=()=>({getPropertyValue:()=>0});
 const free=new Set(),observed=new Set(),listeners=new Set();
 const view={ResizeObserver:class{observe(o){observed.add(o);}disconnect(){observed.clear();}},
  addEventListener:(k,fn)=>listeners.add(fn),removeEventListener:(k,fn)=>listeners.delete(fn)};
 const root={clientWidth:844,clientHeight:390,ownerDocument:{defaultView:view},
  querySelector:s=>({setAttribute:()=>free.add(s),removeAttribute:()=>free.delete(s),style:{setProperty(){},removeProperty(){}}})};
 const settings={touch:{...defaults,layouts:{landscape:{e:{x:.5,y:.5,size:80}}}}};
 const layout=watchPadLayout(root);
 try{
  assert.equal(playArea(root).w,844);
  layout.set(normalizeControls(),true);assert.equal(observed.size,0);
  layout.set(settings,true);assert.equal(observed.size,1);assert.equal(free.size,padKeys.length);
  layout.workshop(true);assert.equal(free.size,0);
  layout.workshop(false);assert.equal(free.size,padKeys.length);
  layout.set(settings,false);assert.equal(free.size,0);assert.equal(observed.size,0);
  layout.set(settings,true);layout.dispose();assert.equal(free.size,0);assert.equal(listeners.size,0);
 }finally{globalThis.getComputedStyle=old;}
});
