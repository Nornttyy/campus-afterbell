// Rendering policy only: never changes simulation time, authored motion or meshes.
export function prefersMobileRendering({coarse=false,hover=true,touchPoints=0}={}){
 return coarse&&(!hover||touchPoints>1);
}
export function initialQuality(saved,mobile=false){
 return ['high','low','ultra'].includes(saved)?saved:'high';
}
// Budget physical pixels including the whole screen, regardless of orientation.
// At 1x a modest oversample protects wires and diagonal rails. Above 1x, use
// native density up to the pixel ceiling. Browser zoom-out still works.
export function renderPixelRatio({width=1,height=1,dpr=1,quality='high',mobile=false,scale=1}={}){
 const w=Math.max(1,width),h=Math.max(1,height);
 const native=Math.max(.5,Number.isFinite(dpr)?dpr:1);
 const low=quality==='low',ultra=quality==='ultra';
 const pixels=low?2916000:mobile?(ultra?3600000:3000000):ultra?8294400:5760000;
 const limit=low?.9:mobile?(ultra?2.25:1.75):ultra?2.5:2;
 const density=low?native*.9:mobile||native<1?native:ultra?Math.max(2,native*1.125):Math.max(native,4/3);
 const maxAxis=mobile?4096:8192;
 return Math.min(density,limit,Math.sqrt(pixels/(w*h)),maxAxis/Math.max(w,h))*scale;
}
// Keep the selected rendering resolution fixed under load. Optimizations must
// remove redundant work, not quietly blur the image after a slow frame.
export function createRenderBudget(){
 return{get scale(){return 1;},reset(){},sample(){return false;}};
}

// Only request MSAA modes that the colour and depth renderbuffers share.
// Query once when building a pass, never on the per-frame path.
export function sampleSelector(gl,format,fallback=0){
 const counts=kind=>gl?.getInternalformatParameter?.(gl.RENDERBUFFER,kind,gl.SAMPLES);
 const color=counts(format);
 const depth=gl?.DEPTH_COMPONENT24!=null?counts(gl.DEPTH_COMPONENT24):null;
 const levels=color?Array.from(color).filter(n=>n>0&&(!depth||depth.includes(n))):[fallback];
 return cap=>Math.max(0,...levels.filter(n=>n<=cap));
}
