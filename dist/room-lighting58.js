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
// The shaded half of the room is lit by the sky and by colour reflected off
// the floor. Keep the direct beam on its existing scale, including outdoors.
const classroom={ambient:4.72,sky:'#f7f7f8',ground:'#ede7dd',fill:.84,teaching:.86,sunColor:'#fff0df',ceiling:'#d7d7d8'};
const mapDay={
 cleanup:{ambient:2.48,sky:'#ffe5d5',ground:'#c1a6a0',sunColor:'#ffbd79',fill:.28,teaching:.36,ceiling:'#f0d9c9',direct:5.30,exposure:1.12},
 classroom:{ambient:4.10,sky:'#f0f8ff',ground:'#e2e1dc',fill:.35,teaching:.49,sunColor:'#fff8e9',ceiling:'#f0f2f0',direct:5.16,exposure:1.17},
 tiered:{ambient:4.30,sky:'#f6faff',ground:'#e1dfd8',fill:.30,teaching:.43,sunColor:'#fff9f1',ceiling:'#f5f8f7',direct:4.48,exposure:1.18},
 computer:{ambient:3.86,sky:'#e9f6ff',ground:'#d8d7d4',fill:.35,teaching:.48,sunColor:'#fff9ed',ceiling:'#e6e6e3',direct:4.70,exposure:1.15},
 toilet:{ambient:3.84,sky:'#f2f7fc',ground:'#c7cdd1',fill:.27,teaching:.37,sunColor:'#fbfffc',ceiling:'#e3e7ed',direct:4.32,exposure:1.10},
 hotpot:{ambient:3.84,sky:'#fff6ec',ground:'#d7c6b5',fill:.38,teaching:.42,sunColor:'#ffe8c7',ceiling:'#eee7db',direct:5.33,exposure:1.12},
 exam:{ambient:4.13,sky:'#f7f9fd',ground:'#e1dfdb',fill:.41,teaching:.51,sunColor:'#fff7ec',ceiling:'#f4f5f1',direct:4.85,exposure:1.15},
 cafeteria:{ambient:4.16,sky:'#f4f6f8',ground:'#e2d9c8',fill:.39,teaching:.44,sunColor:'#fff3d9',ceiling:'#f2f1e9',direct:5.31,exposure:1.17},
 bus:{ambient:3.00,fog:'#c6dded',sky:'#def1ff',ground:'#b9b3a8',fill:.31,teaching:.27,sunColor:'#fff0d8',ceiling:'#ece8dd',direct:7.14,exposure:1.12},
 playground:{ambient:2.70,sky:'#daebff',ground:'#a3a16c',fill:.28,teaching:.26,sunColor:'#fff0d8',ceiling:'#d8deda',direct:7.56,exposure:1.12}
};
export function applyDayMapLighting(map,{ambient,sun,fill,teachingFill,ceilingMaterial}){
 const profile=mapDay[map]||classroom;
 ambient.color.set(profile.sky);ambient.groundColor.set(profile.ground);// A high ceiling and open sky need different amounts of ground bounce.
 // Keep shafts of light distinct from the indirect sky, without a screen
 // tint. Cool lab light and the dining room's warmer bounce stay independent.
 const indirect=map==='playground'?.79:map==='bus'?.95:map==='toilet'?.93:map==='cleanup'?.93:.855;
 ambient.intensity=profile.ambient*indirect;
 fill.intensity=profile.fill;teachingFill.intensity=profile.teaching;
 sun.color.set(profile.sunColor);sun.intensity=(profile.direct??4.45)*DAY_SUN_SCALE;
 ceilingMaterial.color.set(profile.ceiling);
 return profile;
}
