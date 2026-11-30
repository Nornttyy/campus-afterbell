// One strip on screen at a time. A second event never cuts the first one's
// full reading time short, even when both arrive in one network snapshot.
export function createNoticeQueue(box,visibleClass){
 const waiting=[];
 let timer=null;
 function showNext(){
  const next=waiting.shift();
  if(!next){timer=null;return;}
  box.textContent=next.text;
  if(next.kind)box.dataset.kind=next.kind;
  box.classList.add(visibleClass);
  timer=setTimeout(()=>{
   box.classList.remove(visibleClass);
   timer=setTimeout(showNext,800);
  },3000);
 }
 return {
  show(text,kind){waiting.push({text,kind});if(timer===null)showNext();},
  reset(){clearTimeout(timer);timer=null;waiting.length=0;box.classList.remove(visibleClass);box.textContent='';}
 };
}
