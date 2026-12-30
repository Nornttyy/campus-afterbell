import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {homedir} from 'node:os';
import {join} from 'node:path';
const { chromium }=await import(process.env.PLAYWRIGHT_PATH||homedir()+'/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright/index.mjs');
const root=fileURLToPath(new URL('../',import.meta.url)),base=process.env.CAMPUS_WEB||root+'../campus-afterbell/dist';
const dest=join(root,'Assets/Campus/Resources/Paper');await mkdir(dest,{recursive:true});
const html=await readFile(join(base,'index.html'),'utf8');
const touch=await readFile(join(base,'touch-pad336.js'),'utf8')+'\nexport {glyphs}';
const {glyphs,touchIcon}=await import('data:text/javascript;base64,'+Buffer.from(touch).toString('base64'));
const svg={};
for(const m of html.matchAll(/<symbol id="i-([^"]*)" viewBox="([^"]*)">([\s\S]*?)<\/symbol>/g))svg['i-'+m[1]]='<svg viewBox="'+m[2]+'" stroke-width="2" stroke="white" stroke-linecap="round" stroke-linejoin="round" fill="none">'+m[3]+'</svg>';
for(const k of Object.keys(glyphs))svg[k]=touchIcon(k);
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true});
try{
 const p=await browser.newPage({viewport:{width:1280,height:720}});
 await p.route('**/*',route=>route.abort());
 for(const [k,v] of Object.entries(svg)){
  const b=await p.evaluate(async markup=>{
   const src=markup.replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160" ').replaceAll('currentColor','white');
   const img=new Image();img.src='data:image/svg+xml,'+encodeURIComponent(src);await img.decode();
   const c=document.createElement('canvas');c.width=192;c.height=192;c.getContext('2d').drawImage(img,16,16);
   return c.toDataURL().split(',')[1];
  },v);await writeFile(join(dest,k+'.png'),Buffer.from(b,'base64'));
 }
 console.log('Embedded control icons',Object.keys(svg).join(' '));
}finally{await browser.close()}

