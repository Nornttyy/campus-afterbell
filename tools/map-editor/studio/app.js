import * as T from '../game/vendor/three.module.js';
import {openScene,catalog} from './scene.js';
import {CAMPUS_SITES} from '../game/campus-world267.js';
import {newProject,readProject,updateCampusLayout,history,changeObject,copyObject,MAPS} from './document.js';

const $=id=>document.getElementById(id),native=window.webkit?.messageHandlers?.files;
let viewport,timeline,busy=false,limit=160,openKeys=new Set(),currentFile=null;
const say=message=>{$('status').textContent=message;};
const uid=()=>crypto.randomUUID();
for(const [value,title] of Object.entries(MAPS))$('map').add(new Option(title,value));
for(const [value,title] of Object.entries(MAPS))if(!['campus','empty','playground','bus'].includes(value))$('floorView').add(new Option(title,value));
$('floorView').onchange=()=>viewport?.viewFloor($('floorView').value);
for(const [value,title] of Object.entries(catalog))$('catalog').add(new Option(title,value));
$('catalog').value='desk';
const sharedClassrooms=new Set(['classroom','night','tiered','computer','toilet','hotpot','cafeteria','exam','cleanup']);
async function templateProject(map='classroom'){
  if(!sharedClassrooms.has(map))return newProject(map);
  const response=await fetch('./templates/普通教室.campusmap');
  if(!response.ok)throw Error('载入普通教室模板失败。');
  const doc=readProject(await response.text());
  if(map!=='classroom'){
    doc.map=map;
    // A hidden scratch copy belongs to the ordinary window bay. Some teaching
    // floors have other window types, so only inherit the visible construction.
    doc.additions=doc.additions.filter(spec=>{
      if(!doc.edits[spec.id]?.hidden)return true;
      delete doc.edits[spec.id];return false;
    });
  }
  return doc;
}
function filePicker(input){
  return new Promise(resolve=>{input.value='';input.onchange=()=>resolve(input.files[0]||null);input.oncancel=()=>resolve(null);input.click();});
}
const readData=file=>new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=()=>reject(r.error);r.readAsDataURL(file);});
function notice(e){say(e.message||String(e));console.error(e);}
function allowDiscard(){return !timeline?.dirty||confirm('当前工程有未保存的修改，仍要切换吗？');}
function toolbar(){
  $('undo').disabled=busy||!timeline?.canUndo;$('redo').disabled=busy||!timeline?.canRedo;
  for(const id of ['map','open','save','export','add','import'])$(id).disabled=busy;
  $('save').textContent=timeline?.dirty?'保存工程 •':'保存工程';
  native?.postMessage({action:'dirty',value:!!timeline?.dirty}).catch(()=>{});
}
async function install(doc,file=null,existingHistory=null){
  if(busy)return;doc=updateCampusLayout(doc,CAMPUS_SITES);busy=true;toolbar();const loading=$('loading'),oldCanvas=$('world');
  loading.hidden=false;loading.textContent='正在载入'+MAPS[doc.map]+'…';
  const canvas=document.createElement('canvas');canvas.style.cssText='position:absolute;inset:0;width:100%;height:100%;opacity:0;touch-action:none';
  canvas.setAttribute('aria-label',oldCanvas.getAttribute('aria-label'));$('viewport').insertBefore(canvas,loading);let next;
  try{
    next=await openScene(canvas,doc,{loading:s=>{loading.textContent=s;},select:inspect,transform:(id,fields)=>commit(changeObject(timeline.current,id,fields),id),parts:()=>$('part').checked,top:v=>{$('plan').setAttribute('aria-pressed',v);$('cutControl').hidden=!v;}});
    await next.sync(doc);
    viewport?.dispose();oldCanvas.remove();canvas.id='world';canvas.removeAttribute('style');viewport=next;
    timeline=existingHistory||history(doc);currentFile=file;openKeys=new Set();limit=160;$('search').value='';$('map').value=doc.map;
    $('floorView').hidden=doc.map!=='campus';$('floorView').value='';loading.hidden=true;$('cutControl').hidden=true;$('plan').setAttribute('aria-pressed','false');$('cut').value='2.5';viewport.select(null);setTool('translate');tree();say(file||MAPS[doc.map]+' · 已打开');return true;
  }catch(e){
    next?.dispose();canvas.remove();loading.textContent='载入失败：'+e.message;loading.hidden=!!viewport;if(viewport)$('map').value=timeline.current.map;notice(e);return false;
  }finally{busy=false;toolbar();}
}
function tree(){
  if(!viewport)return;const {reg,rootKeys}=viewport,host=$('tree'),frag=document.createDocumentFragment(),text=$('search').value.trim().toLowerCase();
  const added=timeline.current.additions.map(a=>a.id),showHidden=$('hidden').checked;let used=0,more=false;
  const revealable=r=>showHidden||!r.hidden;
  function row(r,depth,searching){
    if(!r||!revealable(r))return;if(used>=limit){more=true;return;}used++;
    const b=document.createElement('button'),toggle=document.createElement('span');b.type='button';b.setAttribute('role','treeitem');b.dataset.key=r.id;
    b.style.paddingLeft=(4+Math.min(depth,8)*11)+'px';b.classList.toggle('selected',viewport.selected===r);b.classList.toggle('muted',!!r.hidden);
    toggle.className='twisty';toggle.textContent=r.children.length?(openKeys.has(r.id)?'▾':'▸'):'·';b.append(toggle,document.createTextNode(r.title));b.title=r.title;
    b.onclick=e=>{if(r.children.length&&e.target===toggle){if(openKeys.has(r.id))openKeys.delete(r.id);else openKeys.add(r.id);tree();}else viewport.select(r.id);};b.ondblclick=()=>{viewport.select(r.id);viewport.focus();};frag.append(b);
    if(!searching&&openKeys.has(r.id))for(const key of r.children)row(reg.get(key),depth+1,false);
  }
  if(text){for(const r of reg.values()){if(r.id==='world'||!(r.title+' '+r.rawName+' '+r.object.material?.name).toLowerCase().includes(text))continue;
      let hidden=false;for(let x=r;x;x=reg.get(x.parent))if(x.hidden)hidden=true;if(!hidden||showHidden)row(r,0,true);}}
  else for(const key of [...added,...rootKeys])row(reg.get(key),0,false);
  if(more){const b=document.createElement('button');b.textContent='显示更多';b.onclick=()=>{limit+=200;tree();};frag.append(b);}
  host.replaceChildren(frag);$('count').textContent=Math.max(0,reg.size-1).toLocaleString();
}
for(const [key,title] of [['p','位置 · 米'],['r','旋转 · 度'],['s','缩放']]){
  const group=document.createElement('div');group.className='axes';const titleNode=document.createElement('span');titleNode.textContent=title;group.append(titleNode);
  const row=document.createElement('div');for(const [i,axis] of ['X','Y','Z'].entries()){
    const input=document.createElement('input');input.type='number';input.step=key==='r'?'5':'.05';input.id=key+i;input.setAttribute('aria-label',title+' '+axis);input.title=axis;
    input.onchange=()=>{const r=viewport.selected,vals=[0,1,2].map(n=>$(key+n).valueAsNumber);if(!r||vals.some(n=>!Number.isFinite(n))){inspect(r);return;}
      if(key==='s'&&vals.some(n=>Math.abs(n)<.00001)){inspect(r);say('缩放值需要大于或小于零。');return;}
      const fields=key==='r'?{q:new T.Quaternion().setFromEuler(new T.Euler(...vals.map(T.MathUtils.degToRad),'XYZ')).toArray()}:{[key]:vals};
      commit(changeObject(timeline.current,r.id,fields),r.id);};row.append(input);
  }group.append(row);$('xyz').append(group);
}
function inspect(r){
  $('props').hidden=!r;$('empty').hidden=!!r;
  if(!r){tree();return;}const o=r.object;$('name').value=r.title;
  const e=new T.Euler().setFromQuaternion(o.quaternion,'XYZ');
  for(const [k,v] of [['p',o.position.toArray()],['s',o.scale.toArray()],['r',[e.x,e.y,e.z].map(T.MathUtils.radToDeg)]])
    for(let i=0;i<3;i++)$(k+i).value=Number(v[i].toFixed(4));
  const m=Array.isArray(o.material)?o.material[0]:o.material;
  $('surface').hidden=!m?.color&&!o.isLight;$('powerRow').hidden=!o.isLight;
  $('roughness').parentElement.hidden=!m||!('roughness' in m);$('metalness').parentElement.hidden=!m||!('metalness' in m);$('texture').hidden=!m||!('map' in m);
  $('color').value='#'+(o.isLight?o.color:m?.color)?.getHexString();if(m?.roughness!==undefined)$('roughness').value=m.roughness;if(m?.metalness!==undefined)$('metalness').value=m.metalness;
  if(o.isLight)$('power').value=o.intensity;$('parent').disabled=!r.parent||r.parent==='world';$('remove').textContent=r.hidden?'恢复物件':'移除物件';
  tree();
}
async function show(doc,id){
  await viewport.sync(doc);viewport.select(id&&viewport.reg.has(id)?id:null);
}
async function commit(doc,selection){
  if(busy||!viewport)return;busy=true;toolbar();
  try{await show(doc,selection);timeline.push(doc);tree();say('已修改');}
  catch(e){const original=timeline;busy=false;await install(original.current,currentFile,original);notice(e);return;}
  finally{busy=false;toolbar();}
}
async function step(undo){
  if(busy||!timeline||!(undo?timeline.canUndo:timeline.canRedo))return;busy=true;toolbar();const id=viewport.selected?.id;
  try{await show(undo?timeline.undo():timeline.redo(),id);say(undo?'已撤销':'已重做');}
  catch(e){if(undo)timeline.redo();else timeline.undo();busy=false;await install(timeline.current,currentFile,timeline);notice(e);}finally{busy=false;toolbar();}
}
function add(kind,file=null){
  const id='add-'+uid(),doc=timeline.current,spec={kind,id},p=viewport.target.toArray();let h=0;
  if(doc.map==='campus'&&$('floorView').value)spec.room=$('floorView').value;
  if(['sphere','box','cylinder'].includes(kind))h=.5;if(kind==='plane')h=.04;if(kind==='point'||kind==='spot')h=2.1;
  if(file){spec.file=file.id;spec.label=file.label;}
  const next={...doc,files:file?{...doc.files,[file.id]:file.data}:doc.files,additions:[...doc.additions,spec]};
  return commit(changeObject(next,id,{p:[p[0],Math.max(0,p[1]-.95)+h,p[2]],label:spec.label||catalog[kind]}),id);
}
function setProp(field,value){const r=viewport?.selected;if(r)commit(changeObject(timeline.current,r.id,{[field]:value}),r.id);}
function duplicate(){
  const r=viewport?.selected;if(!r)return;const o=r.object,p=o.getWorldPosition(new T.Vector3());p.x+=.35;
  const doc=timeline.current,room=doc.map==='campus'&&($('floorView').value||doc.additions.find(a=>a.id===r.id.split('/')[0])?.room);
  const id='add-'+uid(),next=copyObject(doc,r.id,id,p.toArray(),r.title+' 副本',o.getWorldQuaternion(new T.Quaternion()).toArray(),o.getWorldScale(new T.Vector3()).toArray(),room);commit(next,id);
}
async function save(){
  if(busy||!timeline)return;const doc=timeline.current,json=JSON.stringify(doc),name=currentFile||MAPS[doc.map]+'.campusmap';
  try{
    if(native){const result=await native.postMessage({action:'save',name,text:json});if(!result)return;currentFile=result;}
    else{const url=URL.createObjectURL(new Blob([json],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);}
    timeline.markSaved(doc);toolbar();say('已保存 '+(currentFile||name));
  }catch(e){notice(e);}
}
async function openFile(){
  if(busy||!allowDiscard())return;
  try{
    if(native){const result=await native.postMessage({action:'open'});if(result)await install(readProject(result.text),result.name);}
    else{const f=await filePicker($('fileOpen'));if(f)await install(readProject(await f.text()),f.name);}
  }catch(e){notice(e);}
}
$('open').onclick=openFile;$('save').onclick=save;
$('cut').oninput=()=>viewport?.setCut($('cut').valueAsNumber);
$('export').onclick=async()=>{
  if(busy||!viewport)return;busy=true;toolbar();say('正在导出场景和贴图…');
  try{
    const bytes=await viewport.exportGLB(),url=URL.createObjectURL(new Blob([bytes],{type:'model/gltf-binary'})),a=document.createElement('a');
    a.href=url;a.download=(currentFile?.replace(/\.campusmap$/i,'')||MAPS[timeline.current.map])+'.glb';a.click();
    setTimeout(()=>URL.revokeObjectURL(url),60000);say('场景已生成，请选择保存位置');
  }catch(e){notice(e);}finally{busy=false;toolbar();}
};
$('map').onchange=()=>{const map=$('map').value;if(allowDiscard())templateProject(map).then(doc=>install(doc)).catch(notice);else $('map').value=timeline.current.map;};
$('add').onclick=()=>add($('catalog').value);
$('import').onclick=async()=>{try{const f=await filePicker($('fileModel'));if(f)await add('import',{id:uid(),label:f.name.replace(/\.glb$/i,''),data:(await readData(f)).replace(/^data:[^;]*;/,'data:model/gltf-binary;')});}catch(e){notice(e);}};
$('texture').onclick=async()=>{const r=viewport.selected;if(!r)return;try{const f=await filePicker($('fileTexture'));if(!f)return;if(!['image/png','image/jpeg','image/webp'].includes(f.type))throw Error('请选择 PNG、JPEG 或 WebP 图片。');const key=uid(),doc=timeline.current;await commit(changeObject({...doc,files:{...doc.files,[key]:await readData(f)}},r.id,{texture:key}),r.id);}catch(e){notice(e);}};
$('remove').onclick=()=>{const r=viewport?.selected;if(r)setProp('hidden',!r.hidden);};
$('name').onchange=()=>setProp('label',$('name').value.trim()||viewport.selected.title);$('color').onchange=()=>setProp('color',$('color').value);
for(const [id,prop] of [['power','intensity'],['roughness','roughness'],['metalness','metalness']])$(id).onchange=()=>{if($(id).validity.valid&&Number.isFinite($(id).valueAsNumber))setProp(prop,$(id).valueAsNumber);else inspect(viewport.selected);};
$('parent').onclick=()=>viewport.select(viewport.selected.parent);$('duplicate').onclick=duplicate;$('focus').onclick=()=>viewport?.focus();$('home').onclick=()=>{if(timeline?.current.map==='campus'){$('floorView').value='';viewport.viewFloor();}else viewport?.home();};$('plan').onclick=()=>viewport?.setTop(!viewport.top);
$('undo').onclick=()=>step(true);$('redo').onclick=()=>step(false);$('search').oninput=()=>{limit=160;tree();};$('hidden').onchange=tree;
function setTool(tool){viewport?.tool(tool);for(const b of document.querySelectorAll('[data-tool]'))b.setAttribute('aria-pressed',String(b.dataset.tool===tool));}
for(const b of document.querySelectorAll('[data-tool]'))b.onclick=()=>setTool(b.dataset.tool);
window.addEventListener('keydown',e=>{
  if((e.metaKey||e.ctrlKey)&&['s','o'].includes(e.key.toLowerCase())){e.preventDefault();if(e.key.toLowerCase()==='s')save();else openFile();return;}
  if(busy||!viewport||e.target.closest('input,select,textarea'))return;const k=e.key.toLowerCase();
  if(e.ctrlKey||e.metaKey){if(k==='z'){e.preventDefault();step(!e.shiftKey);}if(k==='d'){e.preventDefault();duplicate();}return;}
  if(k==='delete'||k==='backspace'){e.preventDefault();$('remove').click();}if(k==='escape')viewport.select(null);if(k==='f')viewport.focus();
  if({w:1,e:1,r:1}[k])setTool({w:'translate',e:'rotate',r:'scale'}[k]);
});
window.addEventListener('beforeunload',e=>{if(!native&&timeline?.dirty){e.preventDefault();e.returnValue='';}});
window.campusFileAction=action=>{if(action==='open')openFile();else if(action==='save')save();};
await install(await templateProject());
