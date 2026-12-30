// Reuse the project's route generator without loading a second renderer.
// A request can never advance the round's random stream.
import {ROAD_SECTION_LENGTH as LENGTH,ROAD_RADIUS,sectionRandom} from 'web/excursion-journey91.js';
/*SECTION_PALETTE*/
export function streetSection({segment:key,routeSeed:seed,stationDistance:stationX}){
 if(!Number.isInteger(key)||!Number.isFinite(seed)||!Number.isFinite(stationX))throw TypeError('Bad road state');
 const rows=[];
 const at={ground:0,asphalt:108,shell:110,lamps:366,windows:372,foliage:444,contact:588};
 const ends={ground:108,asphalt:110,shell:366,lamps:372,windows:444,foliage:588,contact:628};
 /*SECTION_HEAD*/
   const index=at[kind]+counts[kind]++;
   if(!(index<ends[kind]))throw RangeError('Street budget '+kind+' '+index);
   const rgb=typeof color==='number'?color:parseInt(color.substring(1),16);
   rows.push(index,x,y,z,w,h,d,yaw,rgb,style);
  }
  /*SECTION_BODY*/
 return {key,rows};
}
