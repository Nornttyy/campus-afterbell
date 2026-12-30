// No editor, checkout or npm install is required. Inspect the actual shipping streams.
import fs from "node:fs";
import vm from "node:vm";
import {gunzipSync} from "node:zlib";
import {fileURLToPath} from "node:url";
import assert from "node:assert/strict";
const root=fileURLToPath(new URL('../../Assets/',import.meta.url));
const configs=new Map();
const shell=globalThis;
vm.runInThisContext(fs.readFileSync(root+'Campus/Resources/Rules.txt','utf8'),{filename:'Campus/Resources/Rules.txt'});
export const run=q=>JSON.parse(shell.campusStep(JSON.stringify({aspect:16/9,dt:1/60,...q})));
const maps=run({catalog:true}).maps;
export function header(file){
 let data=fs.readFileSync(root+'StreamingAssets/Campus/'+file);
 if(data[0]===31)data=gunzipSync(data);
 assert.equal(data.subarray(0,4).toString(),'CAP3',file);
 return JSON.parse(data.subarray(8,8+data.readUInt32LE(4)));
}
export function layout(){
 let boots=0,seats=0,buttons=0,tests=0,relocated=0;
 let mis=[];
 for(const {id:map,plans:count} of maps){
  const loaded=new Set;
  for(const role of ['teacher','student'])for(const quick of [false,true])for(const seed of [0,1,2,3,4,5,762,92192,133757,9823761,938062812,999999999]){
   let s=run({map,role,quick,seed,boot:true});
   const key=s.level;
   loaded.add(key);boots++;
   if(!configs.has(key)){
    const h=header(key+'.camp');
    assert.equal(h.map,map);
    const floors=h.hits.filter(h=>h.kind==='lift').map(h=>h.id);
    assert.deepEqual([...new Set(floors)].sort(),maps.map(x=>x.id).sort(),key+' floor destinations');
    assert.ok(h.hits.some(h=>h.kind==='lift-confirm'),key+' confirmation');
    buttons+=floors.length+1;
    for(const t of h.hits){
     assert.ok(t.rig>=-1 && t.rig<h.rigs.length);
     assert.ok(t.box.length===6&&t.box.every(Number.isFinite));
     assert.ok(t.token!==0 && Math.abs(t.token)<128);
    }
    configs.set(key,h);
   }
   const ref=configs.get(key);
   assert.equal(s.map,map);
   assert.equal(s.seats.length,ref.seats.length,key);
   let wrong=[];
   for(const slot of s.seats){
    let other=ref.seats.find(d=>d.id===slot.id);
    assert.ok(other);
    // Stage.SeatLayout applies the per-round transforms before skinning and picking.
    // Mixed arrangements intentionally vary inside one preloaded classroom.
    if(other.deskX!==slot.deskX||other.deskZ!==slot.deskZ||other.yaw!==slot.yaw){
     for(const k of ['desk','book','drawer','pen']){
      const r=ref.rigs.findIndex(q=>q.k===k && Number(q.id)===slot.id);
      assert.ok(r>=0,'missing joint '+key+k+slot.id);
      for (const a of ref.hits.filter(h=>h.id===String(slot.id)&&(h.kind===k||k==='desk'&&h.kind==='chair'))) assert.equal(a.rig,r,'binding '+key+k+slot.id);
     }
     const dx=other.x-other.deskX,dz=other.z-other.deskZ, angle=slot.yaw-other.yaw;
     const X=slot.deskX+dx*Math.cos(angle)+dz*Math.sin(angle),Z=slot.deskZ-dx*Math.sin(angle)+dz*Math.cos(angle);
     other={...other,deskX:slot.deskX,deskZ:slot.deskZ,yaw:slot.yaw,x:X,z:Z};
     relocated++;
    }
    for(const field of ['x','z','yaw','deskX','deskZ','busDeck','supportHeight','bedId','surface']){
     const a=slot[field], b=other[field];tests++;
     if(a!==b && !(Math.abs(a-b)<1e-6))wrong.push([slot.id,field,a,b]);
    }
    seats++;
   }
   if(wrong.length)mis.push({map,key,seed,problem:wrong[0]});
  }
  console.log(map,loaded.size,'/',count);
  assert.equal(loaded.size,count);
 }
 console.log(JSON.stringify({boots,seats,tests,relocated,buttons,plans:configs.size,errors:mis.length}));
 if(mis.length){
  console.error([...new Set(mis.map(x=>x.map))].map(t=>mis.find(x=>x.map===t)));
  throw Error('Layout geometry does not match game state');
 }
}
if(process.argv[1]===fileURLToPath(import.meta.url))layout();
