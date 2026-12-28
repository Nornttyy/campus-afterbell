import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.js';
import {createRoomVariants} from '../dist/room-variants.js';
import {hotpotHelpers} from './hotpot70-helpers.mjs';

test('patrol beam is focused on the bunk at close range, outage and daylight profiles are restored on exit',()=>{
 const scene=new T.Scene(),helpers=hotpotHelpers(scene);
 const variants=createRoomVariants({...helpers,scene});
 try{
  const beam=variants.light;
  const settings=()=>[beam.angle,beam.penumbra,beam.decay,beam.intensity,beam.color.getHex(),beam.visible];
  variants.setMap('night');const original=settings();
  assert.deepEqual(original,[.43,.65,1.4,75,0xfff4d5,true]);
  variants.setMap('dorm');const patrol=settings();
  assert.equal(beam.visible,true);
  assert.ok(beam.castShadow&&beam.angle<original[0]);
  assert.ok(beam.intensity<original[3]&&beam.decay<original[2]);
  assert.ok(beam.intensity/Math.pow(10,beam.decay)>original[3]/Math.pow(10,original[2]));
  variants.setMap('classroom');assert.equal(beam.visible,false);
  variants.setMap('dorm');assert.deepEqual(settings(),patrol);
  variants.setMap('night');assert.deepEqual(settings(),original);
 }finally{variants.dispose();helpers.dispose();}
});
