// Night values are the existing campus-58 profile, deliberately unchanged.
export const ROOM_LIGHTING=Object.freeze({
 day:Object.freeze({ambient:4.984,sun:4.6,fill:1.5104,teaching:1.5104,lamp:1.0,sky:'#fafbff',ground:'#f7f2e8',sunColor:'#fff6e7',ceiling:'#fff8ed',background:'#d2e7e9',fog:'#e3edf1'}),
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
 cleanup:{...classroom,castShade:.59,ambient:3.12,sky:'#ebe2e4',ground:'#cbad90',sunColor:'#ffc777',fill:.37,teaching:.43,ceiling:'#cdbdb3',direct:4.54,exposure:1.30,fog:'#e7d6bf'},
 classroom:{...classroom,ambient:3.98,sky:'#eff3f6',ground:'#d9d2c7',fill:.44,teaching:.53,sunColor:'#fff0de',ceiling:'#d6d3c9',direct:4.88,exposure:1.40},
 tiered:{...classroom,ambient:3.78,sky:'#f2f4ee',ground:'#cec8b6',fill:.44,teaching:.49,sunColor:'#fff3dd',ceiling:'#dadad2',direct:4.75,exposure:1.37},
 computer:{ambient:3.62,sky:'#eef2f3',ground:'#bdc0bc',fill:.47,teaching:.54,sunColor:'#faf3df',ceiling:'#d6d5ca',direct:4.25,exposure:1.35},
 toilet:{ambient:3.52,sky:'#e7eff1',ground:'#bdc6c6',fill:.41,teaching:.48,sunColor:'#eef3ef',ceiling:'#c9d4d2',direct:4.00,exposure:1.30},
 hotpot:{...classroom,ambient:3.82,sky:'#f3f1ed',ground:'#d6bc98',fill:.47,teaching:.51,sunColor:'#fff1d6',ceiling:'#d8ccbf',direct:4.66,exposure:1.35},
 exam:{...classroom,ambient:3.86,sky:'#eff2f3',ground:'#d2cbbc',fill:.54,teaching:.58,sunColor:'#fff3e2',ceiling:'#dcd7ce',direct:4.30,exposure:1.36},
 cafeteria:{...classroom,ambient:3.82,sky:'#f3eee6',ground:'#ccbba9',fill:.51,teaching:.57,sunColor:'#fff0d8',ceiling:'#dfd4c7',direct:4.35,exposure:1.34},
 bus:{castShade:.60,ambient:3.28,sky:'#e3eff7',ground:'#c7c4b5',fill:.46,teaching:.44,sunColor:'#fff1d8',ceiling:'#d4d8d3',direct:5.00,exposure:1.32,fog:'#d6e4e7'},
 playground:{castShade:.962,ambient:2.62,sky:'#d9eff9',ground:'#ada57a',fill:.33,teaching:.28,sunColor:'#fff1d6',ceiling:'#cbd4cb',direct:5.45,exposure:1.33,fog:'#d5e8e9'}
};
export function applyDayMapLighting(map,{ambient,sun,fill,teachingFill,ceilingMaterial}){
 const profile=mapDay[map]||classroom;
 ambient.color.set(profile.sky);ambient.groundColor.set(profile.ground);ambient.intensity=profile.ambient*1.12;
 fill.intensity=profile.fill*1.18;teachingFill.intensity=profile.teaching*1.18;
 sun.color.set(profile.sunColor);sun.intensity=(profile.direct??4.45)*DAY_SUN_SCALE;
 ceilingMaterial.color.set(profile.ceiling);
 return profile;
}
