import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.js';
import {restoreOfficeBoardGrain} from '../dist/surface-materials.js';

function entryBoard(t,width=512){
 const board=new T.Texture({width,height:width});
 board.userData.fullGrain='board.webp';
 board.wrapS=T.MirroredRepeatWrapping;
 board.repeat.set(2,1);
 const calls=[],released=[];
 board.addEventListener('dispose',()=>released.push(board.image.width));
 t.mock.method(T.ImageLoader.prototype,'load',(url,ready,_,error)=>calls.push({url,ready,error}));
 return {board,calls,released};
}

test('a delayed full-size board releases small GPU storage before updating the same material',t=>{
 const {board,calls,released}=entryBoard(t);
 const material=new T.MeshStandardMaterial({map:board});
 restoreOfficeBoardGrain(board);
 restoreOfficeBoardGrain(board);
 assert.equal(calls.length,1);
 assert.equal(calls[0].url,'board.webp');
 assert.equal(board.image.width,512);
 assert.deepEqual(released,[]);
 calls[0].ready({width:1254,height:1254});
 assert.deepEqual(released,[512]);
 assert.equal(material.map,board);
 assert.equal(board.version,1);
 assert.equal(board.wrapS,T.MirroredRepeatWrapping);
 assert.deepEqual(board.repeat.toArray(),[2,1]);
 assert.equal(board.image.width,1254);
 restoreOfficeBoardGrain(board);
 assert.equal(calls.length,1);
});

test('failed upgrades keep the current board intact and allow a same-size retry without disposal',t=>{
 const {board,calls,released}=entryBoard(t,1254);
 const first=board.image;
 restoreOfficeBoardGrain(board);
 calls[0].error();
 assert.equal(board.image,first);
 assert.equal(board.version,0);
 restoreOfficeBoardGrain(board);
 assert.equal(calls[1].url,calls[0].url);
 calls[1].ready({width:1254,height:1254});
 assert.deepEqual(released,[]);
 assert.equal(board.version,1);
});
