// Offline capture helpers. No dynamic evaluation, web renderer or DOM needed
// by the resulting Unity player. Matrices are sampled after the last IK pass.
globalThis.prepareDishes=async()=>{
 const {hotpotFood}=await import('/hotpot-food94.js?v=campus-94&rev=206');
 const materials=new Set();
 for(const style of ['plate','cooked','raw'])hotpotFood(style,'beef').traverse(n=>{
  if(n.material?.userData.finish){materials.add(n.material);n.material.onBeforeRender();}
 });
 for(let i=0;i<300&&!Array.from(materials).every(m=>m.map?.image?.width);i++)await new Promise(r=>setTimeout(r,15));
 if(materials.size<2||!Array.from(materials).every(m=>m.map?.image?.width))throw Error('Cannot bake incomplete hotpot textures');
};
globalThis.dishNames=['cabbage','meatball','lotus','luncheon','shiitake'];
globalThis.wasteKinds=['snack','burger','noodles','drink','lunch','banana'];
globalThis.captureRig=(name,view=false)=>{
 const club=name.startsWith('club-'),role=club?name.slice(5):name;
 const T=w.THREE,objects=new Map(),nodes=[],bytes=[],bones=[],tracks=[],clips=[],pictures=new Map();
 let count=0,total=0,active,slots;
 function append(a){
  const offset=total;total+=a.byteLength;bytes.push(new Uint8Array(a.buffer,a.byteOffset,a.byteLength));return offset;
 }
 function img(texture,linear=false){
  const im=texture?.image;if(!im?.width||!im.height)return '';
  if(pictures.has(im))return pictures.get(im);
  const canvas=document.createElement('canvas');
  canvas.width=im.width;canvas.height=im.height;
  const ctx=canvas.getContext('2d');
  if(im.data){
   if(im.data.length!==4*im.width*im.height)return '';
   ctx.putImageData(new ImageData(new Uint8ClampedArray(im.data),im.width,im.height),0,0);
  }else ctx.drawImage(im,0,0);
  const key=storeImage(linear?canvas.toDataURL('image/png'):canvas.toDataURL('image/webp',.982));
  pictures.set(im,key);canvas.width=1;
  return key;
 }
 const dest=new T.Matrix4(),root=new T.Matrix4(),temp=new T.Matrix4(),objWorld=new T.Matrix4(),scale=new T.Vector3();
 const id=new T.Matrix4();
 const floats=(a,i,n,out,k)=>{
    if(!a)return;
    out[k]=a.getX(i);if(n>1)out[k+1]=a.getY(i);if(n>2)out[k+2]=a.getZ(i);if(n>3&&a.itemSize>3)out[k+3]=a.getW(i)
 };
 const numbers=m=>{
    const e=m.elements;return [e[0],e[4],e[8],e[12],e[1],e[5],e[9],e[13],e[2],e[6],e[10],e[14]];
 };
 function add(o,k){
  const g=o.geometry,n=g.attributes.position.count,a=g.attributes,skin=o.isSkinnedMesh;
  const lenses=o.name==='Lenses',palm=o.name==='Hands'||view||o.name==='Workshop tailoring';
  const clubHead=o.name.startsWith('workshop-head-');
  const mat=Array.isArray(o.material)?o.material:[o.material];
  const unit=skin&&!palm&&!lenses?(o.userData.unitScale||1)*(role==='teacher'?.00182:.00145):.001;
  const item={key:k,name:o.name,parts:[],skin:!!skin,slot:skin?(lenses?3:palm?2:1):clubHead?4:0,unit,n};
  const vertex=new Float32Array(n*26);
  for(let i=0;i<n;i++){
   let j=i*26;
   floats(a.position,i,3,vertex,j);floats(a.normal,i,3,vertex,j+3);
   vertex.fill(1,j+6,j+10);
   floats(a.color,i,4,vertex,j+6);floats(a.uv,i,2,vertex,j+10);
   floats(a._garment,i,4,vertex,j+12);floats(a.campusOcclusion,i,1,vertex,j+16);floats(a.castSkin,i,1,vertex,j+17);
   floats(a.skinIndex,i,4,vertex,j+18);floats(a.skinWeight,i,4,vertex,j+22);
   if(!skin)vertex[j+22]=1;
  }
  item.buffer=append(vertex);
  const max=g.index?.count??n;
  for(const group of Array.isArray(o.material)?g.groups:[{start:0,count:max,materialIndex:0}]){
   const m=mat[group.materialIndex];if(!m||!m.visible||m.opacity<.012)continue;
   const start=Math.max(group.start,g.drawRange.start),end=Math.min(group.start+group.count,max,g.drawRange.start+g.drawRange.count);
   if(end-start<3)continue;
   const index=new Uint32Array(Math.floor((end-start)/3)*3);
   for(let i=0;i<index.length;i++)index[i]=g.index?g.index.getX(i+start):i+start;
   if(m.userData.finish&&!m.map?.image?.width)throw Error('Unresolved '+m.userData.finish+' texture');
   if(m.map?.matrixAutoUpdate)m.map.updateMatrix();
   const layers=item.slot===0?[m.normalMap,m.roughnessMap,m.metalnessMap]:[];
   const channels=layers.some(Boolean)?layers.map(t=>t?{image:img(t,true),flip:!!t.flipY}:null):null;
   item.parts.push({n:index.length,offset:append(index),color:m.color?.toArray()||[1,1,1],
     vertex:m.vertexColors,side:m.side,tex:img(clubHead||club&&role==='teacher'&&item.slot===1?globalThis.clubPaint:m.map),uv:m.map?.matrix?.elements.slice(),flip:clubHead||club&&role==='teacher'&&item.slot===1||!!m.map?.flipY,
     channels,normalScale:channels?m.normalScale?.toArray():null,
     repeatU:m.map?.wrapS===T.RepeatWrapping,repeatV:m.map?.wrapT===T.RepeatWrapping,
     roughness:m.roughness??.84,metal:m.metalness??0,
     unlit:!!m.isMeshBasicMaterial,transparent:!!m.transparent,alpha:m.opacity??1,cut:m.alphaTest||0,mat:m.name});
  }
  const indices=[...new Set(skin?Array.from(a.skinIndex.array):[0])].sort((a,b)=>a-b);
  if(skin&&item.slot===1){
   for(const suffix of ['Spine2','Hips','Head','RightHand','LeftHand','Spine','LeftFoot','RightFoot','LeftToeBase','RightToeBase']){
    let i=o.skeleton.bones.findIndex(b=>b.name.endsWith(suffix));if(i>=0&&!indices.includes(i))indices.push(i);
   }
  }
  item.bones=indices.map(i=>({id:count++,name:skin?o.skeleton.bones[i].name.replace(/^mixamorig/,''):o.name,index:i}));
  nodes.push(item);objects.set(k,item);return item;
 }
 function start(key,rate,speed,loop,extra={}){
    active={key,rate,speed,loop,first:tracks.length,n:0,...extra};
    clips.push(active);
 }
 function frame(container,reference=container,include=[],extra={}){
  container.updateWorldMatrix(true,true);
  if(reference.isObject3D)root.copy(reference.matrixWorld).invert();else root.copy(reference).invert();
  const values=new Map(),anchors={},hist=new Map();
  function inspect(o){
   if(!o.isMesh||o.material?.visible===false||o.name.includes('outline')||o.name==='page-occlusion')return;
   if(o.isInstancedMesh||o.material?.colorWrite===false)return;
   const skin=o.isSkinnedMesh;
   const slot=skin?'body-'+o.name+'-'+o.geometry.attributes.position.count:(o.userData.chalkGrip?'nib-':'rigid-')+o.geometry.uuid+'-'+(o.material.uuid||o.name);
   const n=hist.get(slot)||0;hist.set(slot,n+1);
   const k=slot+'-'+n;
   const node=objects.get(k)||add(o,k);
   if(o.userData.chalkGrip)node.chalkGrip=true;
   objWorld.multiplyMatrices(root,o.matrixWorld);
   if(skin){
    if(o.bindMode==='attached')temp.copy(root);else temp.multiplyMatrices(objWorld,o.bindMatrixInverse);
    for(const b of node.bones){
      const bone=o.skeleton.bones[b.index];
      dest.multiplyMatrices(temp,bone.matrixWorld);
      if((node.slot===1||view)&&['Head','LeftFoot','LeftToeBase','RightFoot','RightToeBase','LeftHand','RightHand','Neck'].includes(b.name))
        anchors[b.name]=[dest.elements[12],dest.elements[13],dest.elements[14]];
      if((node.slot===1||node.slot===2)&&o.name!=='Workshop lower arms'&&
         (view?['LeftHandMiddle3','RightHandMiddle3','LeftForeArm','RightForeArm']:
               ['LeftHandMiddle2','RightHandMiddle2','LeftForeArm','RightForeArm']).includes(b.name))
        anchors[b.name]=[dest.elements[12],dest.elements[13],dest.elements[14]];
      if((active.key==='plunge'||active.key==='plunger'||active.key==='sweep'||active.key==='broom')&&
         (node.slot===1||node.slot===2)&&o.name!=='Workshop lower arms'&&
         /^(?:Left|Right)(?:Arm|HandMiddle1|HandMiddle3|HandThumb3)$/.test(b.name))
        anchors[b.name]=[dest.elements[12],dest.elements[13],dest.elements[14]];
      if(node.slot===1&&b.name==='Spine'&&o.name!=='Workshop lower arms'){
        anchors.Spine=[dest.elements[12],dest.elements[13],dest.elements[14]];
        anchors.SpineAxis=[dest.elements[4],dest.elements[5],dest.elements[6]];
      }
      dest.multiply(o.skeleton.boneInverses[b.index]).multiply(o.bindMatrix);
      values.set(b.id,numbers(dest));
    }
   }else values.set(node.bones[0].id,numbers(objWorld));
  }
  container.traverseVisible(inspect);
  for(const o of include){o.updateWorldMatrix(true,true);o.traverseVisible(inspect);}
  tracks.push({values,anchors,...extra});active.n++;
 }
 async function write(key,blob){
  for(let i=0;i<blob.size;i+=1200000){
    const b64=await new Promise(resolve=>{const f=new FileReader();f.onload=()=>resolve(f.result);f.readAsDataURL(blob.slice(i,i+1200000))});
    await writePose(key,b64.split(',')[1]);
  }
 }
 async function save(){
  for(const node of nodes)for(const part of node.parts){
   part.tex=await part.tex;
   if(part.channels)for(const ch of part.channels)if(ch)ch.image=await ch.image;
  }
  const header={name,nodes,count,frames:tracks.length,clips,view};
  const anim=new Float32Array(tracks.length*count*12);
  header.anchors=tracks.map(({values,...other},i)=>{
    for(const [b,m] of values)anim.set(m,12*(i*count+b));
    return other;
  });
  header.anim=append(anim);
  console.log('BAKE: '+name+' '+nodes.length+' meshes '+count+' joints '+clips.length+' clips '+tracks.length+' frames '+total+' bytes');
  await write(name+'.raw',new Blob(bytes));
  await write(name+'.json',new Blob([JSON.stringify(header)]));
 }
 return {start,frame,save,nodes,clips};
};
