export const SOCIAL_ACTIONS=Object.freeze({cross:'比叉',wave:'招手',rex:'霸王龙舞步',swing:'摇摆舞',edg:'EDG 手势',point:'指向前方',step:'左右踏步',down:'倒竖拇指'});
export function canEmote(actor){
 return !!actor&&!actor.seated&&!actor.crouched&&!actor.caught&&(!actor.captivity||actor.captivity==='free')&&
  !actor.jumpHeight&&!actor.jumpSpeed&&actor.broomHook==null&&!actor.mapActivity&&!actor.holding&&!actor._computerActive&&!actor.computerActive&&
  actor._drawnSlot==null&&actor.drawer?.drawnSlot==null&&!actor._drawerOpen&&!actor._penTaken;
}
export function actorEmote(actor,stage){
 const move=actor?._emote;
 if(!move)return null;
 if(move.stage!==stage||!canEmote(actor)){actor._emote=null;return null;}
 return {id:move.id,start:move.start};
}
