// Sample with each room actually mounted, independently of the animation baker.
// Coordinates are relative to the rendered floor and teacher, in metres.
(async()=>{
 const {teacherRoot:root,THREE:T}=w;
 const result={};
 for(const map of ['classroom','bus']){
  await load(map,73);
  const state=r.snapshot(),t=state.teacher,plane=w.boardSurface(map);
  Object.assign(t,{visible:true,writing:true,markingBoard:false,phase:'board',intent:'write',pitch:0,seated:false,carriedId:null,still:false});
  const frames=[];
  const world=new T.Vector3(),inverse=new T.Matrix4();
  for(let i=-40;i<=146;i++){
   state.sceneElapsed=state.elapsed=i/100;
   v.setGameplay(state);
   w.updateState(state,.01);
   root.updateWorldMatrix(true,true);
   if(i<0)continue;
   const chalk=root.getObjectByName('teacher-writing-chalk');
   let wrist;
   root.traverseVisible(o=>{
    if(o.isSkinnedMesh)wrist=wrist||o.skeleton.bones.find(b=>b.name.endsWith('RightHand'));
   });
   if(!chalk?.visible||!wrist)throw Error('Missing writing rig '+[map,root.visible,chalk?.visible,wrist?.name]);
   inverse.makeRotationY(root.rotation.y).setPosition(root.position).invert();
   chalk.localToWorld(world.set(0,.055,0));
   const gap=Math.abs(world.z-plane.z);
   const tip=world.applyMatrix4(inverse).toArray();
   frames.push({gap,tip,wrist:wrist.getWorldPosition(world).applyMatrix4(inverse).toArray()});
  }
  result[map]={frames,plane};
  console.log('BAKE: board reference '+map+' '+frames.length+' '+JSON.stringify(frames[0]));
 }
 await writePose('contacts.json',btoa(JSON.stringify(result)));
})()
