export const MAPS = {
  campus:'教学楼（全部教室）', classroom:'普通教室', night:'停电教室', tiered:'阶梯教室', computer:'电脑教室',
  toilet:'洗手间', hotpot:'火锅教室', dorm:'宿舍', cafeteria:'食堂', exam:'考场',
  cleanup:'大扫除', playground:'操场', bus:'双层校巴', empty:'空白地图'
};
export function newProject(map='classroom') {
  const doc={format:'campus-map',version:1,map,seed:6,additions:[],edits:{},files:{}};
  if(map==='campus')doc.layoutVersion=2;
  return doc;
}
const plain = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const tuple = (value,n) => Array.isArray(value) && value.length===n && value.every(Number.isFinite);
const validPath = key => typeof key==='string' && /^(world|add-[\w-]+)(\/[^/]+)*$/.test(key);
export function readProject(text) {
  const doc=JSON.parse(text);
  const bad=()=>{throw Error('地图工程格式有误，或来自不兼容的版本。');};
  if(!plain(doc)||doc.format!=='campus-map'||doc.version!==1||!Object.hasOwn(MAPS,doc.map)||!Number.isSafeInteger(doc.seed)||
    !plain(doc.files)||!Array.isArray(doc.additions)||!plain(doc.edits))bad();
  if(doc.map==='campus'&&doc.layoutVersion!==undefined&&![1,2].includes(doc.layoutVersion))bad();
  for(const [id,data] of Object.entries(doc.files)){
    if(!/^[\w-]+$/.test(id)||!/^data:(model\/gltf-binary|image\/(png|jpeg|webp));base64,[\w+/=]+$/.test(data))bad();
  }
  const seen=new Set();
  for(const spec of doc.additions){
    if(!plain(spec)||typeof spec.id!=='string'||!/^add-[\w-]+$/.test(spec.id)||seen.has(spec.id)||typeof spec.kind!=='string')bad();
    if(spec.kind==='import'&&!doc.files[spec.file]?.startsWith('data:model/gltf-binary;'))bad();
    if(spec.kind==='copy'&&(!validPath(spec.from)||(!spec.from.startsWith('world/')&&!seen.has(spec.from.split('/')[0]))))bad();
    seen.add(spec.id);
  }
  for(const [key,v] of Object.entries(doc.edits)){
    if(!validPath(key)||(!key.startsWith('world/')&&!seen.has(key.split('/')[0]))||!plain(v))bad();
    for(const [prop,n] of [['p',3],['q',4],['s',3]])if(v[prop]!==undefined&&!tuple(v[prop],n))bad();
    if(v.label!==undefined&&typeof v.label!=='string'||v.hidden!==undefined&&typeof v.hidden!=='boolean')bad();
    if(v.color!==undefined&&!/^#[0-9a-f]{6}$/i.test(v.color))bad();
    for(const prop of ['roughness','metalness','intensity'])if(v[prop]!==undefined&&(!Number.isFinite(v[prop])||v[prop]<0))bad();
    if(v.texture!==undefined&&!doc.files[v.texture]?.startsWith('data:image/'))bad();
  }
  return doc;
}
// Version 1 campus exports used absolute coordinates for new objects and
// local coordinates for furnishings. Move only the former with their old room.
const stackedHeights={classroom:6.2,night:11.28,tiered:16.15,computer:21.87,toilet:26.74,
  hotpot:31.61,dorm:36.48,cafeteria:41.35,exam:46.22,cleanup:51.09};
export function updateCampusLayout(doc,sites){
  if(doc.map!=='campus'||doc.layoutVersion===2)return doc;
  const edits={...doc.edits};
  const shifted=(p,delta)=>p.map((value,i)=>value+delta[i]);
  const rooms=Object.entries(stackedHeights).map(([map,y])=>{
    const key='world/'+encodeURIComponent(MAPS[map])+'~0',p=edits[key]?.p,site=sites[map];
    const delta=[site[0],site[1]-y,site[2]];
    if(p)edits[key]={...edits[key],p:shifted(p,delta)};
    return {origin:p||[0,y,0],delta};
  }).sort((a,b)=>b.origin[1]-a.origin[1]);
  for(const {id} of doc.additions){
    const p=edits[id]?.p;if(!p)continue;
    const room=rooms.find(({origin:[x,y,z]})=>p[0]>=x-7&&p[0]<=x+23&&p[2]>=z-21&&p[2]<=z+18&&p[1]>=y-.001&&p[1]<y+5.72);
    if(room)edits[id]={...edits[id],p:shifted(p,room.delta)};
  }
  return {...doc,layoutVersion:2,edits};
}
export function changeObject(doc,id,fields) {
  return {...doc,edits:{...doc.edits,[id]:{...doc.edits[id],...fields}}};
}
export function copyObject(doc,source,id,position,label,quaternion,scale) {
  const fields={};
  for(const [key,patch] of Object.entries(doc.edits)){
    if(key===source||key.startsWith(source+'/'))fields[id+key.slice(source.length)]=patch;
  }
  fields[id]={...fields[id],hidden:false,p:position,q:quaternion,s:scale,label};
  return {...doc,additions:[...doc.additions,{id,kind:'copy',from:source}],edits:{...doc.edits,...fields}};
}
export function history(initial) {
  let states=[initial],index=0,saved=initial;
  return {
    get current(){return states[index];}, get dirty(){return states[index]!==saved;},
    get canUndo(){return index>0;},get canRedo(){return index<states.length-1;},
    push(doc){if(doc===states[index])return;states=states.slice(0,index+1);states.push(doc);if(states.length>101)states.shift();index=states.length-1;},
    undo(){if(index)index--;return states[index];},redo(){if(index<states.length-1)index++;return states[index];},
    markSaved(doc=states[index]){saved=doc;}
  };
}
