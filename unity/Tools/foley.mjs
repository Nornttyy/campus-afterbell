// Capture only the event effects. Tracks are deliberately outside this bank.
import {resolve,join} from 'node:path';
import {readFileSync as read,writeFileSync as write,mkdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {execFileSync as run} from 'node:child_process';
const root=fileURLToPath(new URL('../',import.meta.url));
const web=resolve(process.env.CAMPUS_WEB||join(root,'../campus-afterbell/dist'));
const dest=join(root,'Assets/Campus/Sounds');mkdirSync(dest,{recursive:true});
const info=join(root,'Assets/Campus/Resources/Foley');mkdirSync(info,{recursive:true});
const source=read(join(web,'foley-audio54.js'),'utf8')+'\nexport {recordingFiles}';
const {createFoleySamples,FOLEY_KINDS,recordingFiles}=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
function wav(samples,rate){
 const bytes=Buffer.alloc(44+samples.length*2);
 bytes.write('RIFF');bytes.writeUInt32LE(bytes.length-8,4);bytes.write('WAVEfmt ',8);
 bytes.writeUInt32LE(16,16);bytes.writeUInt16LE(1,20);bytes.writeUInt16LE(1,22);
 bytes.writeUInt32LE(rate,24);bytes.writeUInt32LE(rate*2,28);bytes.writeUInt16LE(2,32);bytes.writeUInt16LE(16,34);
 bytes.write('data',36);bytes.writeUInt32LE(bytes.length-44,40);
 for(let i=0;i<samples.length;i++)bytes.writeInt16LE(Math.round(samples[i]*32767),44+2*i);
 return bytes;
}
const recorded=Object.keys(recordingFiles);
for(const [id,name]of Object.entries(recordingFiles)){
 const file=join(web,'assets/audio',name),out=join(dest,id+'.wav');
 run('afconvert',[file,out,'-f','WAVE','-d','LEI16@44100']);
}
// These four recordings are quiet. Bake the exact gain into the PCM data,
// preserving an independent 0..1 voice volume on WebGL and desktop alike.
for(const [kind,gain] of Object.entries({'chalk-throw':7,'chalk-hit':10.5,'eraser-hit':15.75,'food-complete':2})){
 const file=join(dest,kind+'.wav'),b=read(file);
 let p=12;
 while(p<b.length-8&&b.toString('ascii',p,p+4)!=='data')p+=8+b.readUInt32LE(p+4)+(b.readUInt32LE(p+4)&1);
 const end=p+8+b.readUInt32LE(p+4);
 for(let i=p+8;i<end;i+=2){
  const v=Math.round(b.readInt16LE(i)*gain);
  if(Math.abs(v)>29000)throw Error(kind+' needs a limiter');
  b.writeInt16LE(v,i);
 }
 write(file,b);
}
const generated=FOLEY_KINDS.filter(k=>!recorded.includes(k)&&k!=='drink-complete'&&k!=='step');
for(const kind of generated)for(let variant=0;variant<6;variant++){
 const samples=createFoleySamples(kind,{variant,sampleRate:24000});
 write(join(dest,kind+'-'+variant+'.wav'),wav(samples,24000));
}
write(join(info,'index.txt'),JSON.stringify({recorded,generated}));
await import('./foley-web.mjs');
console.log('Recordings',recorded.length,'Foley variants',generated.length*6);

