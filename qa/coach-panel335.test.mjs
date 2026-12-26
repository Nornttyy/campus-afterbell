import test from 'node:test';
import assert from 'node:assert/strict';
import {coachPanelSpans} from '../dist/bus-room86.js';
import {BUS,BUS_FURNITURE,COACH_STORAGE} from '../dist/bus-layout86.js';

test('a continuous coach panel covers each pair of locker backs without extending into the aisle',()=>{
 const spans=coachPanelSpans();
 const backs=BUS_FURNITURE.filter(b=>b.id.startsWith('coach-bulkhead-'));
 assert.equal(spans.length,6);
 for(const {busDeck,deskX,start,end} of spans){
  const base=busDeck?BUS.high:BUS.low;
  const x=deskX+COACH_STORAGE.depth/2-COACH_STORAGE.endDepth;
  const pair=backs.filter(b=>b.minY===base&&Math.abs(b.minX-x)<1e-6&&b.minZ>=start-1e-6&&b.maxZ<=end+1e-6)
   .sort((a,b)=>a.minZ-b.minZ);
  assert.equal(pair.length,2);
  assert.ok(Math.abs(pair[0].minZ-start)<1e-6);
  assert.ok(Math.abs(pair[0].maxZ-pair[1].minZ)<1e-6);
  assert.ok(Math.abs(pair[1].maxZ-end)<1e-6);
 }
});
