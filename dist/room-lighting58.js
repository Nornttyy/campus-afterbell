// Night values are the existing campus-58 profile, deliberately unchanged.
export const ROOM_LIGHTING=Object.freeze({
 day:Object.freeze({ambient:4.45,sun:4.6,fill:1.28,teaching:1.28,lamp:1.0,sky:'#fafbff',ground:'#f7f2e8',sunColor:'#fff6e7',ceiling:'#fff8ed',background:'#d2e7e9',fog:'#e3edf1'}),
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
 cleanup:{...classroom,ambient:3.72,sky:'#ffe0c4',ground:'#cbac96',sunColor:'#ffbb79',fill:.70,teaching:.71,ceiling:'#dabfae'},
 classroom:{...classroom,ceiling:'#d7cabe'},
 tiered:{...classroom,ambient:5.03,ground:'#eee8dd',fill:.91,teaching:.94},
 computer:{ambient:4.77,sky:'#f5f8fa',ground:'#e7e9e5',fill:.90,teaching:.85,sunColor:'#f9f4e9',ceiling:'#dcdfe1'},
 toilet:{ambient:4.84,sky:'#f3f5f5',ground:'#e1e6e5',fill:.88,teaching:.82,sunColor:'#faf3e7',ceiling:'#dce0df'},
 hotpot:{...classroom,ambient:4.96,ground:'#efe2d3',fill:.92,teaching:.84},
 exam:{...classroom,ambient:4.91,sky:'#f8f7f4',ground:'#ece5da',fill:.88,teaching:.86},
 cafeteria:{...classroom,ambient:4.94,sky:'#f8f6f2',ground:'#f0e3d7',fill:.90,teaching:.88},
 bus:{ambient:4.03,sky:'#f0f3f5',ground:'#d9d6cb',fill:.75,teaching:.68,sunColor:'#fff0d8',ceiling:'#deded6'},
 playground:{ambient:4.76,sky:'#f1f8ff',ground:'#e6ead6',fill:.86,teaching:.79,sunColor:'#fff3dd',ceiling:'#dde2dc'}
};
export function applyDayMapLighting(map,{ambient,sun,fill,teachingFill,ceilingMaterial}){
 const profile=mapDay[map]||classroom;
 ambient.color.set(profile.sky);ambient.groundColor.set(profile.ground);ambient.intensity=profile.ambient;
 fill.intensity=profile.fill;teachingFill.intensity=profile.teaching;
 sun.color.set(profile.sunColor);sun.intensity=(map==='classroom'?4.50:4.48)*DAY_SUN_SCALE;
 ceilingMaterial.color.set(profile.ceiling);
}
