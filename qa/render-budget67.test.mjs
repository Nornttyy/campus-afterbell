import test from 'node:test';
import assert from 'node:assert/strict';
import {prefersMobileRendering,initialQuality,renderPixelRatio,createRenderBudget} from '../dist/render-budget67.js';
test('touch phones default to desktop quality while explicit choices and mouse desktops survive',()=>{
 const mobile=prefersMobileRendering({coarse:true,hover:false,touchPoints:5});
 assert.equal(mobile,true);assert.equal(initialQuality(undefined,mobile),'high');
 assert.equal(initialQuality('high',mobile),'high');assert.equal(initialQuality('low',false),'low');
 assert.equal(prefersMobileRendering({coarse:false,hover:true,touchPoints:10}),false);
 assert.equal(initialQuality(undefined,false),'high');
});
test('portrait, landscape and high-DPI displays stay within pixel budgets',()=>{
 for(const mobile of [true,false])for(const [width,height]of[[390,844],[844,390],[2560,1440],[3840,2160]])for(const quality of ['low','high','ultra']){
  const ratio=renderPixelRatio({width,height,dpr:3,quality,mobile});
  const budget=quality==='low'?2916000:mobile?(quality==='ultra'?3600000:3000000):quality==='ultra'?8294400:5760000;
  assert.ok(width*height*ratio*ratio<=budget+1);
  assert.ok(ratio<=(quality==='low'?.9:mobile?(quality==='ultra'?2.25:1.75):quality==='ultra'?2.5:2));
 }
});
test('sustained load, background stalls and recovery never silently reduce resolution',()=>{
 for(const mobile of [false,true]){const b=createRenderBudget({mobile});for(const frameMs of [16.67,33.3,50,3000])for(let i=0;i<2000;i++){assert.equal(b.sample(frameMs),false);assert.equal(b.scale,1);}b.reset();assert.equal(b.scale,1);}
});

import {createSmokeEffects} from '../dist/smoke-effects.js';
import * as T from '../dist/vendor/three.module.js';

test('desktop high and ultra keep full detail and supersample 1x, without undoing browser zoom or low',()=>{
 for(const [width,height] of [[1280,720],[1860,1054],[1920,1080]]){
  assert.equal(renderPixelRatio({width,height,dpr:.8}),.8);
  assert.equal(renderPixelRatio({width,height,dpr:1}),4/3);
  assert.equal(renderPixelRatio({width,height,dpr:1,quality:'ultra'}),2);
  assert.equal(renderPixelRatio({width,height,dpr:1,quality:'low'}),.9);
  assert.equal(renderPixelRatio({width,height,dpr:1,mobile:true}),1);
 }
});
test('dense displays retain native detail up to the preset budget; rotation keeps the same density',()=>{
 for(const [width,height,dpr,expected] of [[1280,720,1.25,4/3],[1440,900,2,2],[3840,2160,2,Math.sqrt(5760000/(3840*2160))]]){
  const ratio=renderPixelRatio({width,height,dpr});
  assert.ok(Math.abs(ratio-expected)<1e-6);
  assert.equal(renderPixelRatio({height:width,width:height,dpr}),ratio);
  assert.ok(renderPixelRatio({width,height,dpr,quality:'ultra'})>ratio);
 }
 assert.ok(renderPixelRatio({width:2560,height:1440,dpr:1})>=1);
 assert.ok(renderPixelRatio({width:32000,height:16000,dpr:2,quality:'ultra'})<=.128);
});

test('scene AA keeps MSAA and handles unsupported hardware without a separate screen pass',()=>{
 function frame(quality,hardware,samples,glass=false,monitor=false,depth=samples,width=920){
  let target=null;
  const passes=[];
  const renderer={
   getContext:()=>({DEPTH_COMPONENT24:7,getInternalformatParameter:(_,format)=>format===7?depth:samples,getContextAttributes:()=>({antialias:hardware})}),
   getDrawingBufferSize:v=>v.set(width,540),getRenderTarget:()=>target,setRenderTarget:t=>{target=t;},
   getClearAlpha:()=>1,getClearColor:()=>{},setClearColor:()=>{},
   render(scene){const uniforms=scene.children[0]?.material.uniforms;passes.push({samples:target?.samples,blend:uniforms?.edgeAA?.value,taps:uniforms?.paneTaps?.value});}
  };
  const effects=createSmokeEffects(renderer,{glassInView:()=>glass,samples:monitor?0:4});
  try{effects.render(new T.Scene(),new T.PerspectiveCamera(),quality);return passes;}
  finally{effects.dispose();}
 }
 const high=frame('high',true,[8,4,2]);
 assert.equal(high.length,2);
 assert.equal(frame('ultra',true,[8,4,2])[0].samples,8);
 assert.equal(frame('low',true,[4,2],true)[0].samples,2);
 assert.equal(frame('low',true,[4,2],true,false,[4])[0].samples,0);
 assert.equal(frame('low',true,[4,2],true,false,[4,2],3100)[0].samples,0);
 assert.equal(frame('ultra',true,[8,4,2],false,false,[4])[0].samples,4);
 assert.equal(frame('ultra',true,[8,4,2],false,false,[8,4],7040)[0].samples,4);
 assert.equal(frame('high',false,[4,2],false,false,[8])[0].samples,0);
 assert.equal(frame('ultra',true,[8,4],false,true)[0].samples,0);
 assert.ok(frame('ultra',true,[8,4])[1].blend>high[1].blend);
 assert.ok(high[1].blend>.48);
 assert.equal(high[0].samples,4);
 assert.ok(high[1].blend>0&&high[1].blend<1);
 assert.equal(frame('low',true,[4]).length,1);
 for(const passes of [frame('low',false,[]),frame('low',true,[4],true),frame('high',false,[])]){
  assert.equal(passes.length,2);
  assert.equal(passes[0].samples,0);
  assert.ok(passes[1].blend>high[1].blend);
 }
 assert.equal(frame('high',true,[4],false,true)[1].blend,0);
 assert.equal(frame('low',true,[4],true)[1].taps,6);
 assert.equal(frame('high',true,[4],true,true)[1].taps,6);
 assert.equal(frame('high',true,[4],true)[1].taps,12);
});
