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
 cleanup:{...classroom,ambient:2.63,sky:'#f4e0d2',ground:'#c4ad9d',sunColor:'#ffc281',fill:.40,teaching:.43,ceiling:'#e0d2c5',direct:4.21,exposure:1.10},
 classroom:{...classroom,ambient:4.00,sky:'#f1f5f9',ground:'#dedbd6',fill:.58,teaching:.64,sunColor:'#fff4e3',ceiling:'#eae9e5',direct:5.67,exposure:1.16},
 tiered:{...classroom,ambient:4.15,sky:'#f5f4f0',ground:'#dad6ce',fill:.60,teaching:.68,ceiling:'#e9e8e4',direct:5.19,exposure:1.14},
 computer:{ambient:3.96,sky:'#eff4f7',ground:'#d5d0c8',fill:.57,teaching:.62,sunColor:'#fff2df',ceiling:'#e7e1d6',direct:4.92,exposure:1.13},
 toilet:{ambient:3.74,sky:'#e9edf5',ground:'#cbccca',fill:.49,teaching:.52,sunColor:'#f6f6f0',ceiling:'#dcdddf',direct:4.48,exposure:1.11},
 hotpot:{...classroom,ambient:4.00,sky:'#f4ede6',ground:'#d3c6bb',fill:.57,teaching:.55,sunColor:'#ffe5c5',ceiling:'#e4d8c9',direct:5.14,exposure:1.14},
 exam:{...classroom,ambient:4.06,sky:'#f6f5f1',ground:'#ded6ca',fill:.57,teaching:.63,sunColor:'#fff1df',ceiling:'#e4e6e3',direct:5.21,exposure:1.14},
 cafeteria:{...classroom,ambient:4.08,sky:'#f4f1ed',ground:'#dbcfbf',fill:.58,teaching:.61,sunColor:'#ffedcf',ceiling:'#e6e1d9',direct:5.23,exposure:1.14},
 bus:{ambient:3.15,fog:'#cee3e1',sky:'#e5f2fc',ground:'#c7c2b8',fill:.50,teaching:.35,sunColor:'#fff3d9',ceiling:'#e9e1d7',direct:6.79,exposure:1.15},
 playground:{ambient:2.94,sky:'#e0edff',ground:'#a69f85',fill:.42,teaching:.36,sunColor:'#fff0db',ceiling:'#d8deda',direct:6.48,exposure:1.12}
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
