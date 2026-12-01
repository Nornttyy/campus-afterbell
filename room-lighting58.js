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
const classroom={ambient:4.20,sky:'#f4f4f7',ground:'#e9e2d7',fill:.73,teaching:.78,sunColor:'#fff0df',ceiling:'#d3dbe2'};
const mapDay={
 classroom,
 tiered:{...classroom,ambient:4.36,ground:'#e9e1d5',fill:.80,teaching:.83},
 computer:{ambient:4.42,sky:'#f3f5f9',ground:'#e3e5e3',fill:.82,teaching:.79,sunColor:'#f9f4e9',ceiling:'#d4dde4'},
 toilet:{ambient:4.42,sky:'#eef3f8',ground:'#dfe5e6',fill:.84,teaching:.77,sunColor:'#faf3e7',ceiling:'#d6dfe4'},
 exam:{...classroom,ambient:4.34,sky:'#f5f4f2',ground:'#ebe3d7',fill:.81,teaching:.82},
 cafeteria:{...classroom,ambient:4.35,sky:'#f6f3ef',ground:'#eddfd1',fill:.80,teaching:.80},
 bus:{ambient:3.28,sky:'#e9eff3',ground:'#c5c1b5',fill:.59,teaching:.55,sunColor:'#fff0d8',ceiling:'#d6d7d0'},
 playground:{ambient:4.39,sky:'#eaf5ff',ground:'#e1e5d4',fill:.79,teaching:.76,sunColor:'#fff3dd',ceiling:'#dde2dc'}
};
export function applyDayMapLighting(map,{ambient,sun,fill,teachingFill,ceilingMaterial}){
 const profile=mapDay[map]||classroom;
 ambient.color.set(profile.sky);ambient.groundColor.set(profile.ground);ambient.intensity=profile.ambient;
 fill.intensity=profile.fill;teachingFill.intensity=profile.teaching;
 sun.color.set(profile.sunColor);sun.intensity=(map==='classroom'?4.50:4.48)*DAY_SUN_SCALE;
 ceilingMaterial.color.set(profile.ceiling);
}
