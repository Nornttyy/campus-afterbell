(async()=>{
 const {makeCutArt,inks}=await import('/workshop-cut-art312.js');
 await document.fonts.ready;
 for(const kit of Object.keys(inks)){
   const a=makeCutArt(kit);
   for(const key of ['plate','title']){
    const frame=a[key].image;
    await writePose('cut-'+kit+'-'+key+'.webp',frame.toDataURL('image/webp',.992).split(',')[1]);
    console.log(kit,key,frame.width,frame.height);
   }
   a.dispose();
 }
})()
