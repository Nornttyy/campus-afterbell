// Take the lesson regions from the current scene export and the R/A
// channels of the web game's chalk atlas. No generated writing or fonts.
import {readFileSync,writeFileSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';
import {join} from 'node:path';
const root=fileURLToPath(new URL('../',import.meta.url)),require=createRequire(import.meta.url);
const web=process.env.CAMPUS_WEB||join(root,'../campus-afterbell/dist');
const out=join(root,'Assets/Campus/Resources');
const sharp=require(process.env.SHARP||'sharp');
const {data,info}=await sharp(join(web,'assets/chalk-lessons196.webp')).ensureAlpha().raw().toBuffer({resolveWithObject:true});
if(info.width!==3072||info.height!==1280||info.channels!==4)throw Error('Review the input atlas dimensions');
const packed=Buffer.alloc(data.length/2);
for(let k=0;k<packed.length;k+=2){
  packed[k]=data[k*2];packed[k+1]=data[k*2+3];
}
const file=JSON.parse(readFileSync(join(root,'BuildCache/actors/surfaces.json')));
if(new Set(file.boards.map(b=>b.key)).size!==32)throw Error('Review writing surfaces for each layout');
writeFileSync(join(out,'Boards.txt'),JSON.stringify(file));
writeFileSync(join(out,'ChalkInk.bytes'),gzipSync(packed,{level:9}));
