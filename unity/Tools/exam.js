(async()=>{
 await load("exam",73);
 const s=r.snapshot(),id=14;
 Object.assign(s.player,{seatId:id,seated:true,officeChair:false,seatYaw:s.seats[id].yaw});
 s.drawer.open=true;
 const upper=w.variants.upper.sheet;
 const paper=w.scene.getObjectByName('exam-paper-'+id);
 if(!paper)throw Error('no paper');
 const save=async(key,mat)=>writePose('exam-'+key+'.png',mat.map.image.toDataURL().split(',')[1]);
 for(const answered of [0,4095]){
  for(const hint of [null,0]){
   s.exam={...s.exam,answered,hint,mode:null};w.updateState(s,.04);
   await save('page'+(+!!answered)+(+!!(hint===0)),paper.material);
  }
 }
 for(let n=0;n<12;n++){
   s.exam={...s.exam,answered:0,hint:null,cards:[n,1,2],card:n,mode:'card'};
   w.updateState(s,.04);
   await save('slip'+n,w.scene.getObjectByName("answer-card-in-hand").material);
 }
})()
