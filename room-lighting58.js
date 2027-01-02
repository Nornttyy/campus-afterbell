// Night values are the existing campus-58 profile, deliberately unchanged.
export const ROOM_LIGHTING=Object.freeze({
 day:Object.freeze({ambient:4.984,sun:4.6,fill:1.5104,teaching:1.5104,lamp:2.8,sky:'#fafbff',ground:'#f7f2e8',sunColor:'#fff6e7',ceiling:'#fff8ed',background:'#d2e7e9',fog:'#e3edf1'}),
 night:Object.freeze({ambient:.30,sun:.035,fill:.055,teaching:.055,lamp:.015,sky:'#7890c5',ground:'#9ca5b5',sunColor:'#7084ac',ceiling:'#3c4b67',background:'#0a1428',fog:'#15223a'})
});
export function applyRoomLighting(night,{ambient,sun,fill,teachingFill,lampMat,ceilingMaterial,scene}){
 const p=ROOM_LIGHTING[night?'night':'day'];
 ambient.intensity=p.ambient;sun.intensity=p.sun;fill.intensity=p.fill;teachingFill.intensity=p.teaching;lampMat.emissiveIntensity=p.lamp;
 ambient.color.set(p.sky);ambient.groundColor.set(p.ground);sun.color.set(p.sunColor);ceilingMaterial.color.set(p.ceiling);scene.background.set(p.background);scene.fog.color.set(p.fog);
 return p;
}

// Linear illumination. Separate the reflected room light from the beam so that
// opening the shadows does not also bleach out a paper sheet or painted wall.
export const DAY_SUN_SCALE=.75;
export const DAY_STONE_SCALE=.294;
// One daylight exposure and white balance for the teaching block. Windows
// differ in height and direction, not in the colour of the plaster. Only
// change the light that really differs (tiles, warm counters, sunset).
const classroom={ambient:4.22,sky:'#f5f9fc',ground:'#efe7db',fill:.438,teaching:.51,
 sunColor:'#fff5e6',ceiling:'#e8e9e7',direct:5.84,exposure:1.455};
const mapDay={
 classroom:{...classroom,direct:6.69},
 tiered:{...classroom,ambient:4.24,direct:5.85},
 exam:classroom,
 computer:{...classroom,ambient:4.10,ground:'#e5e5e0',direct:5.35},
 cafeteria:{...classroom,ground:'#efe4d5',direct:5.61},
 hotpot:{...classroom,ground:'#ecdfcd',sunColor:'#fff1da',ceiling:'#e9e8e4',direct:5.63},
 toilet:{...classroom,ambient:3.66,sky:'#f3f8fc',ground:'#d7dce0',sunColor:'#fff5ef',ceiling:'#dfe5eb',direct:4.74,exposure:1.32},
 cleanup:{...classroom,ambient:2.38,sky:'#fcf5ef',ground:'#ece1d2',sunColor:'#ffbf82',fill:.285,teaching:.357,ceiling:'#e9e6de',direct:5.12,exposure:1.294},
 // The coach and the field have much longer sightlines than the hall.
 bus:{ambient:3.26,mistStart:24,mistEnd:98,fog:'#cde6e8',sky:'#eaf6ff',ground:'#e9dcc5',fill:.36,teaching:.31,sunColor:'#fff4e2',ceiling:'#ece8dd',direct:7.18,exposure:1.41},
 playground:{ambient:2.70,mistStart:92,mistEnd:160,sky:'#daebff',ground:'#c8bf90',fill:.28,teaching:.26,sunColor:'#fff0d8',ceiling:'#d8deda',direct:6.79,exposure:1.27}
};
export function applyDayMapLighting(map,{ambient,sun,fill,teachingFill,ceilingMaterial}){
 const profile=mapDay[map]||classroom;
 ambient.color.set(profile.sky);ambient.groundColor.set(profile.ground);
 // Broad cool skylight and a warmer floor return. Keep direct illumination
 // separate so white books remain readable when the shaded side gets brighter.
 const indirect=map==='playground'?.835:map==='bus'?1.02:map==='cleanup'?1.27:map==='toilet'?.815:.735;
 ambient.intensity=profile.ambient*indirect;
 fill.intensity=profile.fill*.82;teachingFill.intensity=profile.teaching;
 sun.color.set(profile.sunColor);sun.intensity=(profile.direct??4.45)*DAY_SUN_SCALE;
 ceilingMaterial.color.set(profile.ceiling);
 return profile;
}

// Keep the light direction, its shadow frustum and window projection in
// the same world frame. Reset all bounds on a floor change.
export function placeCampusSun(map,sun,track){
 const camera=sun.shadow.camera;
 if(map==='playground'){
  sun.position.set(track.cx-48,33,track.cz+36);
  sun.target.position.set(track.cx,0,track.cz);
  Object.assign(camera,{left:-56,right:56,top:56,bottom:-56,far:160});
 }else if(map==='bus'){
  // Keep the diagonal shallow in plan. In elevation the centre-aisle
  // ray must pass above the inner locker and below the window seal.
  sun.position.set(-1.48,29.32,-40.5);
  sun.target.position.set(3,1,-9);
  // Enclose the apron, both decks and the G lift at the far end.
  // Spend the remaining texels on narrow uprights and locker shadows.
  Object.assign(camera,{left:-15,right:15,top:18.8,bottom:-10.5,far:87});
 }else{
  sun.target.position.set(0,.65,-2);
  if(map==='classroom'){
   // The outer sash reaches the centre walk. Keep the first crossbar
   // on the floor, beyond the timber step, rather than behind the lectern.
   sun.position.set(-17,8.67,1.46);
  }else if(map==='cleanup')sun.position.set(-17,5.45,3.1);
  else if(map==='toilet'){
   // The high windows look straight through the break between the two banks.
   // Clear the end screen and centre the light on the transverse walk.
   sun.position.set(-17,10.96,-1.626);
  }else if(map==='tiered')sun.position.set(-17,8.48,2.19);
  else if(map==='computer')sun.position.set(-17,9.76,.18);
  else if(map==='cafeteria')sun.position.set(-17,8.96,.64);
  else if(map==='exam')sun.position.set(-17,8.47,1.11);
  else if(map==='hotpot')sun.position.set(-17,8.64,1.62);
  else sun.position.set(-17,7.4,.4);
  if(map==='classroom'){
   // Fit the hall and office too. No larger shadow atlas on phones.
   Object.assign(camera,{left:-16.94,right:18.78,top:12.68,bottom:-4.9,far:65});
  }else Object.assign(camera,{left:-19,right:map==='cleanup'?19.5:19,top:16,bottom:-16,far:65});
 }
 camera.updateProjectionMatrix();
}
