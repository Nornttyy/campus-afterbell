// Ranges and units are shared by both host forms and the authoritative round.
export const RULE_FIELDS=Object.freeze([
 ['chalkCost','每发粉笔消耗','体力',8],['chalkInterval','投掷间隔','毫秒',720],
 ['chalkStun','粉笔眩晕','秒',3],['correctGrabGain','抓对恢复','体力',20],
 ['wrongGrabCost','抓错扣除','体力',40],['writingRegen','板书每秒恢复','体力',10],
 ['forwardDrainMs','前进扣一点体力','毫秒',200],['backDrainMs','后退扣一点体力','毫秒',600],
 ['deskRefill','课桌刷新','秒',3],['labRefill','机房抽屉刷新','秒',3],
 ['foodPoints','普通食物得分','点',1],['lunchPoints','教师便当得分','点',3],
 ['smokeSeconds','烟雾持续','秒',7],['smokeDelayMs','烟雾落地等待','毫秒',500],
 ['inkSeconds','墨水遮挡时间','秒',7],['peelSeconds','香蕉皮眩晕','秒',4],
 ['sweepSeconds','清扫旧包装','秒',5],['binSeconds','翻找垃圾桶','秒',2],
 ['binCooldown','垃圾桶补货','秒',22],['litterRespawn','地面垃圾刷新','秒',45],['scorePerBag','每次清扫得分','点',0],
 ['trapsEnabled','陷阱摄像头','',1],['trapUnlockPercent','陷阱解锁进度','%',25]
].map(([key,label,unit,initial])=>Object.freeze({key,label,unit,initial})));
export const TUNING_DEFAULTS=Object.freeze(Object.fromEntries(RULE_FIELDS.map(f=>[f.key,f.initial])));
export function validTuning(value){
 if(value===undefined)return true;
 return value!==null&&typeof value==='object'&&!Array.isArray(value)&&Object.entries(value).every(([key,n])=>{
  const f=RULE_FIELDS.find(f=>f.key===key);return !!f&&Number.isFinite(n)&&n>=0&&(key!=='trapsEnabled'||n===0||n===1);
 });
}
export const expandTuning=value=>({...TUNING_DEFAULTS,...(validTuning(value)?value:{})});
export function tuningForm(prefix){
 const rows=fields=>fields.map(f=>f.key==='trapsEnabled'?`<label for="${prefix}-trapsEnabled"><span>陷阱摄像头</span><select id="${prefix}-trapsEnabled"><option value="1">开启</option><option value="0">关闭</option></select></label>`:`<label for="${prefix}-${f.key}"><span>${f.label}<small>${f.unit}</small></span><input id="${prefix}-${f.key}" type="number" min="0" step="any" required value="${f.initial}" inputmode="decimal"></label>`).join('');
 return '<details class="room-advanced"><summary>更多规则</summary><h4>老师与体力</h4><div>'+rows(RULE_FIELDS.slice(0,8))+'</div><h4>课桌与道具</h4><div>'+rows(RULE_FIELDS.slice(8,-2))+'</div><h4>老师陷阱</h4><div>'+rows(RULE_FIELDS.slice(-2))+'</div></details>';
}
export function readTuning(query,prefix){
 const data={};for(const f of RULE_FIELDS){
  const input=query('#'+prefix+'-'+f.key);if(!input)continue;
  const n=input.value===''?NaN:Number(input.value);
  if(!Number.isFinite(n)||n<0){input.reportValidity?.();return null;}
  if(n!==f.initial)data[f.key]=n;
 }
 return data;
}
