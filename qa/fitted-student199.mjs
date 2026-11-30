import {readFile} from 'node:fs/promises';
import {applyClassShape} from '../dist/model-delivery93.js';
import {fitUniform} from '../dist/uniform-detail102.js';
import {loadGeometry} from './gltf-geometry.mjs';

const packed=await readFile(new URL('../dist/assets/models/class-shapes103.bin',import.meta.url));
const offset=packed.readUInt32LE(0),shapes=JSON.parse(packed.toString('utf8',4,offset));
const indices=new Uint16Array(packed.buffer,packed.byteOffset+offset,(packed.length-offset)/2);
export async function fittedStudent(file,variant){
 const source=await loadGeometry(file+'.glb');
 applyClassShape(source,shapes[file],indices);fitUniform(source.scene,variant);
 return source;
}
