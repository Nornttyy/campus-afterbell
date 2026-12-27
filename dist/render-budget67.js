// Rendering policy only: never changes simulation time, authored motion or meshes.
export function prefersMobileRendering({coarse=false,hover=true,touchPoints=0}={}){
 return coarse&&(!hover||touchPoints>1);
}
export function initialQuality(saved,mobile=false){
 if(mobile&&saved==='ultra')return saved;
 return ['high','low'].includes(saved)?saved:'high';
}
// Scale only the 3D drawing buffer. HTML controls and the HUD stay at
// display resolution. Applying this after the cap also helps large displays.
const sceneScale=.90;
export function renderPixelRatio({width=1,height=1,dpr=1,quality='high',mobile=false,scale=1}={}){
 const pixels=Math.max(1,width)*Math.max(1,height),budget=3600000;
 const native=Math.max(.5,Number.isFinite(dpr)?dpr:1);
 // Let dense phone screens opt into a sharper canvas. Never supersample
 // a low-DPI screen, and keep the same total pixel limit on tablets.
 const limit=quality==='low'?1:mobile&&quality==='ultra'?2.25:1.6;
 return Math.max(.35,Math.min(native,limit,Math.sqrt(budget/pixels))*sceneScale*scale);
}
// Keep the selected rendering resolution fixed under load. Optimizations must
// remove redundant work, not quietly blur the image after a slow frame.
export function createRenderBudget(){
 return{get scale(){return 1;},reset(){},sample(){return false;}};
}
