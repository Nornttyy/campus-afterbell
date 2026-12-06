import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {newProject,readProject,copyObject,changeObject,history,MAPS} from '../tools/map-editor/studio/document.js';
import {OPEN_CAMPUS_MAPS} from '../dist/campus-destinations.js';
import {commonSamples} from '../dist/smoke-effects.js';
test('standalone editor includes each playable map and has no game settings entry',async()=>{
  assert.deepEqual(Object.keys(MAPS).filter(m=>m!=='empty'&&m!=='campus').sort(),[...OPEN_CAMPUS_MAPS].sort());
  const html=await readFile(new URL('../dist/index.html',import.meta.url),'utf8');
  assert.doesNotMatch(html,/animation-editor\.html|map-editor/);assert.match(html,/grip-editor\.html/);
});
test('project edits round trip, deep copies keep part edits, undo returns to the saved state',()=>{
  const base=newProject(),key='world/seat~0',origin=changeObject(base,key+'/top~0',{color:'#12693a'});
  const cp=copyObject(origin,key,'add-copy',[1,2,3],'副本',[0,0,0,1],[1,1,1]);
  assert.deepEqual(readProject(JSON.stringify(cp)),cp);assert.equal(cp.edits['add-copy/top~0'].color,'#12693a');
  const h=history(base);h.push(origin);h.markSaved();h.push(cp);assert.equal(h.dirty,true);assert.equal(h.undo(),origin);assert.equal(h.dirty,false);assert.equal(h.redo(),cp);
  assert.throws(()=>readProject(JSON.stringify({...cp,additions:[{id:'add-copy',kind:'copy',from:'add-copy'}]})));
  assert.throws(()=>readProject(JSON.stringify({...cp,files:{image:'https://example.com/texture.png'}})));
});
test('render targets only use counts supported by both depth and colour, including a zero-sample monitor',()=>{
  const gl={RENDERBUFFER:1,DEPTH_COMPONENT24:2,SAMPLES:3,getInternalformatParameter:(_,f)=>f===2?[8,4,2]:[4,2]};
  assert.equal(commonSamples(gl,7,8),4);assert.equal(commonSamples(gl,7,2),2);assert.equal(commonSamples(gl,7,0),0);
  gl.getInternalformatParameter=()=>[];assert.equal(commonSamples(gl,7,8),0);
});
