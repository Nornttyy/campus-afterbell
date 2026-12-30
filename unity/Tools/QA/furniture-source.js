// Capture references through Tools/export.mjs in the existing WebGL renderer.
// The exact same file drives -furniture in the QA-only Unity player.
(async()=>{
 const {renderer,camera}=w;
 const {surfaceDetail}=await import('/surface-detail330.js');
 // Sample the two shared data maps made by the live materials. Both RG
 // channels are linear. The unused channels have no effect on transparency.
 for(const name of ['steel','enamel']){
   const mat=new w.THREE.MeshStandardMaterial();
   surfaceDetail(mat,name);
   const shader={uniforms:{},vertexShader:'',fragmentShader:''};
   mat.onBeforeCompile(shader,renderer);
   const {data,width,height}=shader.uniforms.surfaceTile330.value.image;
   const tile=document.createElement('canvas');tile.width=width;tile.height=height;
   const ctx=tile.getContext('2d'),image=ctx.createImageData(width,height);
   for(let y=0;y<height;y++)for(let x=0;x<width;x++){
     const i=2*(y*width+x),j=4*((height-1-y)*width+x);
     image.data[j]=data[i];image.data[j+1]=data[i+1];image.data[j+3]=255;
   }
   ctx.putImageData(image,0,0);
   await writePose('linear-school-'+name+'.png',tile.toDataURL('image/png').split(',')[1]);
   mat.dispose();
 }
 const draw=renderer.render.bind(renderer);
 renderer.render=()=>{};
 let ms=performance.now()+500;
 for(const map of new Set(furnitureViews.map(o=>o.map))){
   renderer.render=()=>{};
   globalThis.presentHands=null;
   const round=rnd({map,role:'student',seed:73,character:'boy'});
   round.start({gathering:false});
   v.setGameplay(null);v.setMap(map);await v.prepareEntry(round.snapshot());
   let s=round.snapshot();v.setGameplay(s);
   await new Promise(resolve=>setTimeout(resolve,150));
   w.renderFrame(ms+=1000/60);
   for(let f=0;f<49;f++){
     const dt=f<4?1/60:1/30;
     s=round.step(dt);v.setGameplay(s);w.renderFrame(ms+=dt*1000);
   }
   renderer.setPixelRatio(1);renderer.setSize(1280,720,false);
   camera.fov=52;camera.aspect=16/9;camera.updateProjectionMatrix();
   for(const {eye,aim,id} of furnitureViews.filter(o=>o.map===map)){
     renderer.render=draw;
     globalThis.presentHands=({firstPersonView,viewHands})=>{
       firstPersonView.render=()=>{};
       viewHands.group.visible=false;
       camera.fov=52;camera.aspect=16/9;camera.updateProjectionMatrix();
       camera.position.set(...eye);camera.lookAt(...aim);camera.updateMatrixWorld(true);
     };
     w.renderFrame(ms+=1000/60);
     await writePose('chair-'+map+'-'+id+'.png',renderer.domElement.toDataURL('image/png').split(',')[1]);
   }
 }
})()
