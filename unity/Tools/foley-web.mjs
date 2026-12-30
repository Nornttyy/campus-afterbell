// Prepare the same event-only Web Audio engine used by the browser game.
// Leave tracks in the user's local library. Never copy a radio playlist.
import {resolve,join} from 'node:path';
import {readFileSync as read,writeFileSync as write,mkdirSync,copyFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
const tools=fileURLToPath(new URL('./',import.meta.url));
const web=resolve(process.env.CAMPUS_WEB||join(tools,'WebSources/dist'));
const source=read(join(web,'foley-audio54.js'),'utf8');
const {recordingFiles}=await import('data:text/javascript;base64,'+Buffer.from(source+'\nexport {recordingFiles}').toString('base64'));
const dest=join(tools,'EventAudio');
mkdirSync(dest,{recursive:true});
for(const name of Object.values(recordingFiles)){
 if(!/^[\w.-]+\.(wav|mp3|m4a)$/.test(name))throw Error('Bad event filename '+name);
 if(process.env.CAMPUS_WEB)copyFileSync(join(web,'assets/audio',name),join(dest,name));
 else if(!read(join(dest,name)).length)throw Error('Missing recording '+name);
}
const body=source.replaceAll('import.meta.url','document.baseURI').replaceAll(/^export /gm,'');
write(join(tools,'Browser/foley.js'),'(()=>{\n"use strict";\n'+body+'\n'+read(join(tools,'FoleyAdapter.js'),'utf8')+'\n})();\n');
