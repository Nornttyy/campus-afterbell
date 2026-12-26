export const HELD_ITEMS=Object.freeze({
 snack:'辣条',chips:'薯片',noodles:'干脆面',gum:'泡泡糖',drink:'可乐',banana:'香蕉',
 lunch:'便当',burger:'汉堡',phone:'手机',ink:'墨水瓶',smoke:'烟雾弹',flash:'闪光弹',bananaPeel:'香蕉皮'
});

// The settings dialog and the actor renderer share this page's module instance.
const qa=new URLSearchParams(globalThis.location?.search||'').get('qaControls')==='1';
const key=qa?'campus-held-size-qa-v1':'campus-held-size-v1';
const storage=()=>qa?globalThis.sessionStorage:globalThis.localStorage;
const sizes=new Map();
try{
 const saved=JSON.parse(storage()?.getItem(key)||'{}');
 for(const kind of Object.keys(HELD_ITEMS)){
  const size=saved?.[kind];
  if(size==='small'||size==='large')sizes.set(kind,size);
 }
}catch{/* Keep standard sizes if the browser blocks access or the profile is damaged. */}

export function heldSize(kind){return sizes.get(kind)??'normal';}

function save(){
 try{storage().setItem(key,JSON.stringify(Object.fromEntries(sizes)));return true;}
 catch{return false;} // Changes still apply to the current page.
}
export function setHeldSize(kind,size){
 if(!Object.hasOwn(HELD_ITEMS,kind)||!['small','normal','large'].includes(size))return false;
 if(size==='normal')sizes.delete(kind);else sizes.set(kind,size);
 return save();
}
export function resetHeldSizes(){
 sizes.clear();
 return save();
}
