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
 for(const mobile of [true,false])for(const [width,height]of[[390,844],[844,390],[2560,1440],[3840,2160]])for(const quality of ['low','high']){
  const ratio=renderPixelRatio({width,height,dpr:3,quality,mobile});
  assert.ok(width*height*ratio*ratio<=3600000+1);
  assert.ok(ratio<=(quality==='low'?1:1.6));
 }
});
test('sustained load, background stalls and recovery never silently reduce resolution',()=>{
 for(const mobile of [false,true]){const b=createRenderBudget({mobile});for(const frameMs of [16.67,33.3,50,3000])for(let i=0;i<2000;i++){assert.equal(b.sample(frameMs),false);assert.equal(b.scale,1);}b.reset();assert.equal(b.scale,1);}
});

import {createSmokeEffects} from '../dist/smoke-effects.js';
import * as T from '../dist/vendor/three.module.js';

test('desktop high quality preserves native detail at 1x without supersampling zoomed-out screens',()=>{
 for(const [width,height] of [[1280,720],[1860,1054],[1920,1080]]){
  for(const dpr of [.8,1])assert.equal(renderPixelRatio({width,height,dpr}),dpr);
  assert.equal(renderPixelRatio({width,height,dpr:1,quality:'low'}),.9);
  assert.equal(renderPixelRatio({width,height,dpr:1,mobile:true}),.9);
 }
});
test('dense and pixel-limited screens retain the ten percent headroom on each axis',()=>{
 for(const [width,height,dpr,old] of [[1280,720,1.25,1.25],[1040,600,2,1.6],[3840,2160,2,Math.sqrt(3600000/(3840*2160))]]){
  const ratio=renderPixelRatio({width,height,dpr});
  assert.ok(Math.abs(ratio/old-.9)<1e-6);
 }
});

test('scene AA keeps MSAA and handles unsupported hardware without a separate screen pass',()=>{
 function frame(quality,hardware,samples,glass=false,monitor=false){
  let target=null;
  const passes=[];
  const renderer={
   getContext:()=>({getInternalformatParameter:()=>samples,getContextAttributes:()=>({antialias:hardware})}),
   getDrawingBufferSize:v=>v.set(920,540),getRenderTarget:()=>target,setRenderTarget:t=>{target=t;},
   getClearAlpha:()=>1,getClearColor:()=>{},setClearColor:()=>{},
   render(scene){const uniforms=scene.children[0]?.material.uniforms;passes.push({samples:target?.samples,blend:uniforms?.edgeAA?.value,taps:uniforms?.paneTaps?.value});}
  };
  const effects=createSmokeEffects(renderer,{glassInView:()=>glass,samples:monitor?0:4});
  try{effects.render(new T.Scene(),new T.PerspectiveCamera(),quality);return passes;}
  finally{effects.dispose();}
 }
 const high=frame('high',true,[8,4,2]);
 assert.equal(high.length,2);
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
