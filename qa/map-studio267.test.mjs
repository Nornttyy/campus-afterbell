import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {newProject,readProject,updateCampusLayout,copyObject,changeObject,history,MAPS} from '../tools/map-editor/studio/document.js';
import {CAMPUS_SITES} from '../dist/campus-world267.js';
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

test('saved campus items move with their old room once while yard objects and local furniture keep their positions',()=>{
  const roomKey='world/'+encodeURIComponent(MAPS.exam)+'~0',deskKey=roomKey+'/Mesh~0';
  const legacy={...newProject('campus'),layoutVersion:1,additions:[{id:'add-ball',kind:'sphere'},{id:'add-tree',kind:'box'}],
    edits:{[roomKey]:{p:[1,46.22,0]},[deskKey]:{p:[1,.5,2]},'add-ball':{p:[2,46.72,3]},'add-tree':{p:[-25,1,0]}}};
  const doc=updateCampusLayout(readProject(JSON.stringify(legacy)),CAMPUS_SITES),[x,y,z]=CAMPUS_SITES.exam;
  assert.ok(doc.edits[roomKey].p.every((v,i)=>Math.abs(v-[x+1,y,z][i])<1e-6));
  assert.deepEqual(doc.edits[deskKey].p,[1,.5,2]);
  assert.ok(Math.abs(doc.edits['add-ball'].p[1]-(y+.5))<1e-6);
  assert.deepEqual([doc.edits['add-ball'].p[0],doc.edits['add-ball'].p[2]],[x+2,z+3]);
  assert.deepEqual(doc.edits['add-tree'].p,[-25,1,0]);
  assert.equal(updateCampusLayout(doc,CAMPUS_SITES),doc);
  const ordinary=newProject();assert.equal(updateCampusLayout(ordinary,CAMPUS_SITES),ordinary);
});

test('two-row projects retain room, foundation and loose-object edits at the new addresses',()=>{
  const room='world/'+encodeURIComponent(MAPS.computer)+'~0';
  const base='world/'+encodeURIComponent('楼外地面与外墙')+'~0/campus-envelope-foundation~3';
  const previous={...newProject('campus'),layoutVersion:2,additions:[{id:'add-seat',kind:'chair'},{id:'add-grass',kind:'plane'}],
    edits:{[room]:{p:[35,6.2,82.39]},[base]:{p:[34.5,0,82.39]},'add-seat':{p:[36,6.7,85.39]},'add-grass':{p:[-30,0,84]}}};
  const doc=updateCampusLayout(readProject(JSON.stringify(previous)),CAMPUS_SITES),[x,y,z]=CAMPUS_SITES.computer;
  const near=(actual,want)=>assert.ok(actual.every((v,i)=>Math.abs(v-want[i])<1e-7));
  near(doc.edits[room].p,[x+1,y,z]);near(doc.edits[base].p,[x+.5,0,z]);near(doc.edits['add-seat'].p,[x+2,y+.5,z+3]);
  assert.equal(doc.additions[0].room,'computer');assert.equal(doc.additions[1].room,undefined);
  assert.deepEqual(doc.edits['add-grass'].p,[-30,0,84]);assert.equal(doc.layoutVersion,3);
  assert.deepEqual(updateCampusLayout(readProject(JSON.stringify(doc)),CAMPUS_SITES),doc);
});
