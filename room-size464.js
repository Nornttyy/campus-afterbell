// Capacity only controls admission. Count connected humans, including the
// teacher, when the bell rings. Keep that plan until returning to the hall.
export const MAX_ROOM_PLAYERS=12;
export const STANDARD_MAX=6;
export const LARGE_MAP_SCALE=1.18;
export const SMALL_FIELD_SCALE=.85;
export function scaleForPlayers(humans,map='classroom'){
 if(!(humans>0))return 1;
 if(map==='playground')return humans<=STANDARD_MAX?SMALL_FIELD_SCALE:1;
 return humans>STANDARD_MAX?LARGE_MAP_SCALE:1;
}
