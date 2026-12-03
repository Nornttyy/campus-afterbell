import * as T from './vendor/three.module.js';
export const CAMPUS_ARTWORK_SOURCES=Object.freeze({
 hotpotMenus:'./assets/posters/broth190.webp',
 hotpotGreens:'./assets/posters/vegetables190.webp',
 hotpotVegetables:'./assets/posters/hotpot-vegetables85.webp',
 classroomAward:'./assets/posters/award244.webp',
 dayChalkboard:'./assets/posters/classroom-gratitude90.webp',
 chalkNewspaper:'./assets/posters/chalk-newspaper72-ref-lossless93.webp',
 teacherTutorial:'./assets/posters/teacher-board243.webp',
 studentTutorial:'./assets/posters/student-wall243.webp',
 daily:'./assets/posters/daily244.webp',
 study:'./assets/posters/study244.webp',
 nospar:'./assets/posters/nospar190.webp',
 antibully:'./assets/posters/antibully190.webp',
 thanks:'./assets/posters/thanks190.webp',
 duty:'./assets/posters/duty244.webp',
 schedule:'./assets/posters/schedule244.webp',
 charter:'./assets/posters/charter244.webp',
 notice:'./assets/posters/notice244.webp',
 hours:'./assets/posters/hours244.webp',
 library:'./assets/posters/library244.webp',
 rota:'./assets/posters/rota244.webp',
 activities:'./assets/posters/activities244.webp',
 lost:'./assets/posters/lost244.webp',
 certificate:'./assets/posters/certificate190.webp',
 graffitiSnack:'./assets/posters/graffiti-snack64-lossless93.webp',
 graffitiHomework:'./assets/posters/graffiti-homework64-lossless93.webp'
});
export async function loadCampusArtwork(sources=CAMPUS_ARTWORK_SOURCES,{loader=new T.TextureLoader()}={}){
 const entries=await Promise.all(Object.entries(sources).map(async([key,path])=>{
  try{const image=await loader.loadAsync(new URL(path,import.meta.url).href);image.colorSpace=T.SRGBColorSpace;image.anisotropy=4;return[key,image];}
  catch{return null;}
 }));return Object.fromEntries(entries.filter(Boolean));
}

// The first playable position is in the corridor. Keep the tutorials on its
// critical path and stream the prints behind the classroom doors after entry.
export function prepareEntryArtwork(sources){
 const loader=new T.TextureLoader(),later=[],textures={},entry={};
 for(const [key,path] of Object.entries(sources)){
  if(key==='studentTutorial'||key==='teacherTutorial'){entry[key]=path;continue;}
  const map=new T.Texture();
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  textures[key]=map;
  later.push(async()=>{
   const loaded=await loader.loadAsync(new URL(path,import.meta.url).href);
   map.image=loaded.image;map.needsUpdate=true;
   loaded.dispose();
  });
 }
 let started=false;
 return {
  ready:loadCampusArtwork(entry).then(first=>Object.assign(textures,first)),
  start(){if(!started){started=true;for(const load of later)load().catch(error=>console.warn('Classroom print unavailable',error));}}
 };
}
