(async()=>{
 const {scene,campus,THREE:T}=w;
 const boards=[];
 const maps={night:4,classroom:4,dorm:1,bus:1,hotpot:2,toilet:3,computer:3,playground:6,exam:4,cafeteria:1,cleanup:1,tiered:3};
 for(const [map,count]of Object.entries(maps))for(let k=0;k<count;k++){
   const seed=count===1?73:72+k,key=seed===73?map:map+'-'+seed;
   const round=rnd({map,role:'student',seed,character:'boy'});round.start({gathering:false});
   let s=round.snapshot();
   v.setGameplay(null);v.setMap(map);await v.prepareEntry(s);v.setGameplay(s);
   for(let f=0;f<4;f++)w.updateState(s,.05);
   scene.updateMatrixWorld(true);
   const pieces=[];
   scene.traverseVisible(o=>{
      if(!o.isMesh||o.material!==campus.boardInk.material)return;
      const {min,max}=new T.Box3().setFromObject(o);
      if(max.z-min.z>.05||max.x-min.x<.3||max.y-min.y<.3)return;
      const e=o.matrixWorld.elements;
      pieces.push({key,left:min.x,right:max.x,bottom:min.y,top:max.y,z:(min.z+max.z)*.5,flipX:e[0]<0,flipY:e[5]<0});
   });
   if(pieces.length>1)throw Error('Ambiguous board '+key);
   if(pieces.length)boards.push(pieces[0]);
   if(seed===73)console.log('BAKE: ink '+key+' '+JSON.stringify(pieces[0]||null));
 }
 await writePose('surfaces.json',btoa(JSON.stringify({boards})));
})()
