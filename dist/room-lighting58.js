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
 cleanup:{...classroom,ambient:3.64,sky:'#f1e4d7',ground:'#c3afa0',sunColor:'#ffd39c',fill:.53,teaching:.55,ceiling:'#e5d9c9',direct:4.05,exposure:1.10},
 classroom:{...classroom,ambient:4.08,sky:'#eaf2fc',ground:'#d0c8bb',fill:.62,teaching:.68,sunColor:'#fff0dc',ceiling:'#d3cbbd',direct:4.50,exposure:1.14},
 tiered:{...classroom,ambient:4.08,sky:'#edf0f1',ground:'#d0cbc0',fill:.65,teaching:.69,direct:4.35,exposure:1.13},
 computer:{ambient:3.84,sky:'#e5edf1',ground:'#c6cfce',fill:.59,teaching:.62,sunColor:'#edf3f1',ceiling:'#c9d2d2',direct:4.25,exposure:1.12},
 toilet:{ambient:3.56,sky:'#e3eaeb',ground:'#bdc8c8',fill:.50,teaching:.53,sunColor:'#edf2ef',ceiling:'#c1cbca',direct:4.00,exposure:1.10},
 hotpot:{...classroom,ambient:3.96,sky:'#eee8df',ground:'#d0c0ad',fill:.61,teaching:.57,sunColor:'#fff0dc',ceiling:'#d1c1ae',direct:4.35,exposure:1.12},
 exam:{...classroom,ambient:3.96,sky:'#efeeeb',ground:'#d0c8bd',fill:.59,teaching:.63,sunColor:'#fff1df',ceiling:'#d0cbc1',direct:4.30,exposure:1.12},
 cafeteria:{...classroom,ambient:4.00,sky:'#f0e8df',ground:'#d6c6b6',fill:.62,teaching:.63,sunColor:'#fff0dc',ceiling:'#d6cabe',direct:4.35,exposure:1.12},
 bus:{ambient:3.55,sky:'#e2edf1',ground:'#c1c5bd',fill:.58,teaching:.50,sunColor:'#fff1d9',ceiling:'#cdd2cc',direct:5.00,exposure:1.11},
 playground:{ambient:3.12,sky:'#def3f5',ground:'#afab8e',fill:.53,teaching:.44,sunColor:'#ffefd6',ceiling:'#cbd4cb',direct:5.45,exposure:1.12}
};
export function applyDayMapLighting(map,{ambient,sun,fill,teachingFill,ceilingMaterial}){
 const profile=mapDay[map]||classroom;
 ambient.color.set(profile.sky);ambient.groundColor.set(profile.ground);// A high ceiling and open sky need different amounts of ground bounce.
 const indirect=map==='playground'?.85:map==='bus'?.95:map==='toilet'?1.01:map==='cleanup'?.93:.96;
 ambient.intensity=profile.ambient*indirect;
 fill.intensity=profile.fill;teachingFill.intensity=profile.teaching;
 sun.color.set(profile.sunColor);sun.intensity=(profile.direct??4.45)*DAY_SUN_SCALE;
 ceilingMaterial.color.set(profile.ceiling);
 return profile;
}
