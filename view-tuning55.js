// Perspective of the teacher looking down the centre aisle. Use the same
// optical axis for aim and rendering. Ease the small change through the door
// and retain the wider vertical framing on narrow screens.
export function gameplayFov(role,aspect=1.6,classroomDepth=0){
 const student=aspect<.9?69:62;
 if(role!=='teacher')return student;
 const teacher=student-6;
 if(!(classroomDepth>0)||!(aspect>1.5))return teacher;
 const inside=Math.min(1,classroomDepth/1.6);
 const wide=Math.min(1,(aspect-1.5)/(16/9-1.5));
 return teacher-inside*inside*(3-2*inside)*wide*wide*(3-2*wide);
}
// Fit the outer knuckles in the narrowest seated view. Never change the
// aim ray or move the palms with the camera, including when turning a page.
export function deskViewFov(base,aspect){
 if(!(aspect>0)||aspect>=.9)return base;
 const vertical=2*Math.atan(.535/aspect)*180/Math.PI;
 return Math.max(base,Math.min(102,vertical));
}
export function fatigueTarget(stamina){
 if(!Number.isFinite(stamina)||stamina>=15)return 0;
 const t=Math.max(0,Math.min(1,(15-stamina)/15));return t*t*(3-2*t);
}
export function smoothFatigue(current,stamina,dt){
 const target=fatigueTarget(stamina),time=Math.max(0,Math.min(.25,Number.isFinite(dt)?dt:0));
 return current+(target-current)*(1-Math.exp(-time*(target>current?3.6:2.7)));
}
