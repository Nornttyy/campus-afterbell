import {MAX_ROOM_PLAYERS} from './room-size464.js?v=campus-464&rev=464';
import {validTuning} from './round-tuning93.js?v=campus-271&rev=271';
export const DEFAULT_ROUND_SETTINGS=Object.freeze({duration:600,target:120});
export function validRoundSettings(value){return !!value&&typeof value==='object'&&!Array.isArray(value)&&Number.isFinite(value.duration)&&value.duration>0&&Number.isFinite(value.target)&&value.target>0&&(value.visibility===undefined||['private','public'].includes(value.visibility))&&(value.title===undefined||typeof value.title==='string'&&value.title.trim().length>0&&value.title.length<=36)&&(value.bellAccess===undefined||['host','all'].includes(value.bellAccess))&&(value.workshop===undefined||value.workshop==='curse')&&validTuning(value.tuning)&&(value.capacity===undefined||Number.isInteger(value.capacity)&&value.capacity>=2&&value.capacity<=MAX_ROOM_PLAYERS)&&(value.chalkStamina===undefined||typeof value.chalkStamina==='boolean');}

export function chalkStaminaCost(round){return round.workshop==='curse'&&round.stage==='class'?5:round.chalkStamina&&round.stage==='class'?(round.tuning?.chalkCost??8):0;}
export function canThrowWithStamina(round){return round.teacher.stamina>0&&round.teacher.stamina>=chalkStaminaCost(round);}
