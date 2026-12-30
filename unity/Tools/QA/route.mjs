import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {existsSync,readFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../../',import.meta.url));
const require=createRequire(import.meta.url);
require(path.join(root,'Assets/Campus/Resources/Rules.txt'));
const starts={ground:0,asphalt:108,shell:110,lamps:366,windows:372,foliage:444,contact:588};
const source=path.join(root,'BuildCache/maps/bus.json');
const section=(segment,routeSeed=73,stationDistance=0)=>JSON.parse(globalThis.campusStep(JSON.stringify({route:true,segment,routeSeed,stationDistance}))).rows;
let count=0,values=0,err=0;
if(existsSync(source)){
 const map=JSON.parse(readFileSync(source,'utf8'));
 for(const n of map.nodes.filter(n=>n.colours)){
   const key=map.rigs[n.rig].x[9]/48;
   const rows=section(key,map.seed),start=starts[n.label.slice(5)];
   assert(Number.isInteger(start),n.label);
   const cmp=(x,y)=>{values++;err=Math.max(err,Math.abs(x-y));assert.ok(Math.abs(x-y)<.0001,`${key} ${n.label} #${count} ${x} vs ${y}`)};
   for(let i=0;i<n.transforms.length;i++){
     let k=0;
     while(k<rows.length&&rows[k]!==start+i)k+=10;
     assert(k<rows.length, n.label+' '+i);
     const [index,x,y,z,w,h,d,a,col,style]=rows.slice(k,k+10);
     const c=Math.cos(a),s=Math.sin(a);
     [w*c,0,-w*s,0,h,0,d*s,0,d*c,x+key*48,y,z].forEach((v,j)=>cmp(v,n.transforms[i][j]));
     for(let j=0;j<3;j++){
       const v=((col>>(16-j*8))&255)/255;
       cmp(v<=.04045?v/12.92:((v+.055)/1.055)**2.4,n.colours[i][j]);
     }
     if(n.bays)cmp(style,n.bays[i]);
     count++;
   }
 }
 assert(count>1000);
 assert.equal(count,Array.from({length:7},(_,i)=>section(i-3).length/10).reduce((a,b)=>a+b));
 console.log({count,values,err});
}
let min=Infinity,max=0,total=0;
for(let i=0;i<2048;i++){
 const key=i%128-4,seed=Math.imul(i+1,0xb879aa9);
 const rows=section(key,seed,i%5===1?key*48+13.5:0);
 assert(rows.every(Number.isFinite)&&rows.length%10===0);
 const unique=new Set();
 for(let j=0;j<rows.length;j+=10)unique.add(rows[j]);
 assert.equal(unique.size,rows.length/10);
 min=Math.min(min,unique.size);max=Math.max(max,unique.size);total+=unique.size;
}
assert.notDeepEqual(section(3),section(10));
assert.notDeepEqual(section(25,73),section(25,74));
assert.deepEqual(section(15,123),section(15,123));
console.log({segments:2048,total,min,max});
