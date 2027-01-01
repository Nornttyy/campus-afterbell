// Rendering policy only: never changes simulation time, authored motion or meshes.
export function prefersMobileRendering({coarse=false,hover=true,touchPoints=0}={}){
 return coarse&&(!hover||touchPoints>1);
}
export function initialQuality(saved,mobile=false){
 if(mobile&&saved==='ultra')return saved;
 return ['high','low'].includes(saved)?saved:'high';
}
// Leave headroom on dense displays and phones. At desktop high quality
// avoid downscaling a 1x canvas only to stretch it back over the HUD.
const sceneScale=.90;
export function renderPixelRatio({width=1,height=1,dpr=1,quality='high',mobile=false,scale=1}={}){
 const pixels=Math.max(1,width)*Math.max(1,height),budget=3600000;
 const native=Math.max(.5,Number.isFinite(dpr)?dpr:1);
 // Let dense phone screens opt into a sharper canvas. Never supersample
 // a low-DPI screen, and keep the same total pixel limit on tablets.
 const limit=quality==='low'?1:mobile&&quality==='ultra'?2.25:1.6;
 const cap=Math.min(limit,Math.sqrt(budget/pixels))*sceneScale;
 const density=!mobile&&quality==='high'?Math.max(Math.min(native,1),native*sceneScale):native*sceneScale;
 return Math.max(.35,Math.min(density,cap)*scale);
}
// Keep the selected rendering resolution fixed under load. Optimizations must
// remove redundant work, not quietly blur the image after a slow frame.
export function createRenderBudget(){
 return{get scale(){return 1;},reset(){},sample(){return false;}};
}
