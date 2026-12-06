import * as T from '../game/vendor/three.module.js';
import {assembleCampus} from './campus.js';
import {CAMPUS_ELEVATION} from '../game/campus-world267.js';
import {OrbitControls} from '../game/vendor/addons/controls/OrbitControls.js';
import {TransformControls} from '../game/vendor/addons/controls/TransformControls.js';
import {GLTFLoader} from '../game/vendor/addons/loaders/GLTFLoader.js';
import {createClassroom} from '../game/classroom.js';
import {createSoloRound} from '../game/solo-round.js';
import {createDeskItem} from '../game/game-actors.js';
import {PLAYGROUND_LAYOUT} from '../game/playground-layout70.js';

export const catalog={
  box:'方块',sphere:'球体',cylinder:'圆柱',plane:'地面',point:'点光源',spot:'聚光灯',
  desk:'整套课桌椅',chair:'学生椅子',toilet:'马桶',cabinet:'储物柜',broom:'扫帚',bin:'垃圾桶',
  chips:'薯片',noodles:'干脆面',snack:'辣条',burger:'汉堡',drink:'可乐',gum:'泡泡糖',
  banana:'香蕉',lunch:'饭盒',pen:'笔',phone:'手机'
};
const models={chair:'chair-v2',toilet:'toilet-v78',cabinet:'cabinet-v67',broom:'cleanup-broom215',bin:'cleanup-bin218',desk:'desk-v2'};
const aliases=[[/^seat-furniture-(\d+)$/,(_,id)=>'课桌椅 '+(Number(id)+1)],[/^desk-book-(\d+)$/,'课本'],[/^desk-pen-(\d+)$/,'笔'],
  [/^floor-(.+)$/,(_,s)=>({playground:'操场',cleanup:'大扫除',bus:'校巴',toilet:'洗手间',hotpot:'火锅',dorm:'宿舍'}[s]||s)],
  [/longitudinal-fluorescent/,'教室日光灯'],[/school-start-bell/,'上课铃按钮'],[/school-plywood-top/,'桌面'],[/school-plywood-seat/,'椅面'],[/school-plywood-back/,'椅背'],
  [/^window-track-and-grass$/,'窗外跑道与草地'],[/^static$/,'场地构件'],[/^fence$/,'围网'],[/^city-shell$/,'远景楼体'],[/^city-window$/,'远景窗户']];
function label(o){
  for(const [re,text] of aliases)if(re.test(o.name))return o.name.replace(re,text);
  return o.name||o.material?.name||({Mesh:'网格',Group:'物件组',Object3D:'节点',DirectionalLight:'日照',HemisphereLight:'环境光',PointLight:'点光源',SpotLight:'聚光灯',Sprite:'标记'}[o.type]||o.type);
}
const materials=o=>o.material?(Array.isArray(o.material)?o.material:[o.material]):[];
const defaultMat=()=>new T.MeshStandardMaterial({color:'#c4d6c9',roughness:.62});
const transform=o=>({p:o.position.toArray(),q:o.quaternion.toArray(),s:o.scale.toArray()});
const localLoad=new T.LoadingManager();
localLoad.setURLModifier(url=>{if(url.startsWith('blob:')||url.startsWith('data:'))return url;throw Error('请选择已把纹理与缓冲区嵌入文件的 GLB 模型。');});
const localGLB=new GLTFLoader(localLoad),gameGLB=new GLTFLoader();
function importedModel(data){
  const s=atob(data.slice(data.indexOf(',')+1)),buf=new Uint8Array(s.length);
  for(let i=0;i<s.length;i++)buf[i]=s.charCodeAt(i);
  return localGLB.parseAsync(buf.buffer,'').then(g=>g.scene);
}
async function addition(spec,doc,reg){
  if(spec.kind==='copy'){
    const source=reg.get(spec.from);if(!source)throw Error('找不到复制来源 '+spec.from);
    const clone=rec=>{
      const src=rec.object;
      // Recreate only the authored tree. Runtime userData may reference other live nodes.
      const out=src.isMesh?new T.Mesh(src.geometry,rec.mat):src.isLight?src.clone(false):new T.Group();
      out.name=rec.rawName;out.position.fromArray(rec.base.p);out.quaternion.fromArray(rec.base.q);out.scale.fromArray(rec.base.s);
      out.castShadow=src.castShadow;out.receiveShadow=src.receiveShadow;out.renderOrder=src.renderOrder;
      for(const child of rec.children)out.add(clone(reg.get(child)));
      return out;
    };
    return clone(source);
  }
  if(spec.kind==='import')return importedModel(doc.files[spec.file]);
  if(!Object.hasOwn(catalog,spec.kind))throw Error('未识别的物件类型 '+spec.kind);
  if(spec.kind==='desk'||spec.kind==='chair'){
    const row=[...reg.values()].find(r=>/^seat-furniture-/.test(r.rawName));
    const sample=spec.kind==='desk'?row:row?.children.map(k=>reg.get(k)).find(r=>r.rawName==='椅子');
    if(sample)return addition({kind:'copy',from:sample.id},doc,reg);
  }
  if(models[spec.kind]){
    const g=await gameGLB.loadAsync(new URL('../game/assets/models/'+models[spec.kind]+'.glb',import.meta.url).href);
    const v=g.scene;
    if(spec.kind==='desk'){
      const chair=await addition({kind:'chair'},doc,reg);chair.position.z=-.78;v.add(chair);
    }
    return v;
  }
  if(spec.kind==='point'||spec.kind==='spot'){
    const light=spec.kind==='point'?new T.PointLight(0xffedde,15,14):new T.SpotLight(0xffedde,30,16,.68,.35);
    if(light.isSpotLight){light.add(light.target);light.target.position.y=-1;}
    return light;
  }
  const shapes={box:()=>new T.BoxGeometry(1,1,1),sphere:()=>new T.SphereGeometry(.5,32,20),cylinder:()=>new T.CylinderGeometry(.5,.5,1,32),plane:()=>new T.BoxGeometry(3,.08,3)};
  if(shapes[spec.kind])return new T.Mesh(shapes[spec.kind](),defaultMat());
  return createDeskItem(spec.kind);
}
function unpackInstances(root){
  const pending=[];root.traverseVisible(o=>{if(o.isInstancedMesh)pending.push(o);});
  const matrix=new T.Matrix4(),tint=new T.Color(),swatches=new Map(),elevations=new Map();
  for(const mesh of pending){
    const group=new T.Group();group.name=mesh.name||'重复物件';group.position.copy(mesh.position);group.quaternion.copy(mesh.quaternion);group.scale.copy(mesh.scale);
    for(let i=0;i<mesh.count;i++){
      mesh.getMatrixAt(i,matrix);if(Math.abs(matrix.determinant())<1e-12)continue;
      let geometry=mesh.geometry,material=mesh.material;
      if(mesh.instanceColor&&material.color){
        mesh.getColorAt(i,tint);const key=material.uuid+':'+tint.getHexString();
        if(!swatches.has(key)){const m=material.clone();m.onBeforeCompile=material.onBeforeCompile;m.customProgramCacheKey=material.customProgramCacheKey.bind(material);m.color.multiply(tint);swatches.set(key,m);}
        material=swatches.get(key);
      }
      const elevation=geometry.getAttribute('elevation');
      if(elevation?.isInstancedBufferAttribute){
        const style=elevation.getX(i),key=geometry.uuid+':'+style;
        if(!elevations.has(key)){const g=geometry.clone();g.setAttribute('elevation',new T.BufferAttribute(new Float32Array(g.attributes.position.count).fill(style),1));elevations.set(key,g);}
        geometry=elevations.get(key);
      }
      const part=new T.Mesh(geometry,material);part.name='实例 '+(i+1);
      matrix.decompose(part.position,part.quaternion,part.scale);part.castShadow=mesh.castShadow;part.receiveShadow=mesh.receiveShadow;group.add(part);
    }
    const parent=mesh.parent,index=parent.children.indexOf(mesh);parent.remove(mesh);parent.add(group);
    parent.children.splice(parent.children.indexOf(group),1);parent.children.splice(index,0,group);
  }
}
function watchAssetLoads(){
  const m=T.DefaultLoadingManager,begin=m.itemStart,end=m.itemEnd;let active=0;const waiters=new Set();
  m.itemStart=url=>{active++;begin.call(m,url);};m.itemEnd=url=>{end.call(m,url);if(!--active){for(const done of waiters)done();waiters.clear();}};
  return {async ready(){while(active)await new Promise(done=>waiters.add(done));await Promise.resolve();},close(){m.itemStart=begin;m.itemEnd=end;}};
}
export async function openScene(canvas,doc,events){
  let game,scene,renderer,whole,viewId='',homeEye=[3.9,2.15,5.4],homeTarget=[-.2,.95,-1.5];
  const loads=watchAssetLoads();
  try{
    if(doc.map==='empty'){
      scene=new T.Scene();scene.background=new T.Color('#384446');
      renderer=new T.WebGLRenderer({canvas,antialias:true});renderer.outputColorSpace=T.SRGBColorSpace;
      scene.add(new T.HemisphereLight(0xfaffff,0x6c7568,2));const sun=new T.DirectionalLight(0xfff2db,2);sun.position.set(4,8,3);scene.add(sun);
      homeEye=[6,5,8];homeTarget=[0,0,0];
    }else{
      game=await createClassroom(canvas,{active:false,sourceScene:doc.map==='campus'?'campus':true,onProgress:(_,s)=>events.loading(s)});
      const source=game.sourceScene;renderer=source.renderer;
      if(doc.map==='campus'){
        whole=await assembleCampus(source,doc.seed,loads,events.loading);scene=whole.scene;
      }else{
        const round=createSoloRound({role:'student',map:doc.map,seed:doc.seed});round.reset(doc.seed);round.start();
        source.prepare(round.snapshot());scene=source.scene;
      }
      if(doc.map==='playground'){const t=PLAYGROUND_LAYOUT.track;homeEye=[t.cx+16,10,t.cz+19];homeTarget=[t.cx,1,t.cz];}
      if(doc.map==='bus'){homeEye=[6,2.2,-13.1];homeTarget=[-.5,1.65,-13.2];}
      if(doc.map==='dorm'){homeEye=[8,2.3,2];homeTarget=[9,1.25,-4];}
      await loads.ready();
    }
  }catch(e){game?.dispose();throw e;}finally{loads.close();}
  unpackInstances(scene);
  const reg=new Map(),byObject=new WeakMap(),owned=new Set(),images=new Map(),rootKeys=[];
  const canIndex=o=>o.visible&&!o.isCamera&&!o.isBone&&!o.isLine&&!o.isPoints&&(!o.material||materials(o).some(m=>m.visible!==false&&!(m.transparent&&m.opacity<.015)));
  function index(o,id,parent){
    if(!canIndex(o))return null;
    const children=[];const ordinals=new Map();
    for(const child of o.children){
      if(!canIndex(child))continue;
      const name=encodeURIComponent(child.name||child.type),n=ordinals.get(name)||0;ordinals.set(name,n+1);
      const result=index(child,id+'/'+name+'~'+n,id);if(result)children.push(result.id);
    }
    if(!children.length&&!o.isMesh&&!o.isLight&&!o.isSprite)return null;
    const rec={id,parent,children,object:o,title:label(o),rawName:o.name,base:transform(o),mat:o.material,
      light:o.isLight?{color:o.color.clone(),intensity:o.intensity}:null};
    reg.set(id,rec);byObject.set(o,id);return rec;
  }
  const world=index(scene,'world',null);if(world)rootKeys.push(...world.children);
  const overviewScenery=[];
  scene.traverse(o=>{if(o.userData.campusOverviewOnly)overviewScenery.push(o);});
  const extra=new T.Group();scene.add(extra);
  const campusSize=whole?.bounds.getSize(new T.Vector3());
  const distanceLimit=campusSize?Math.max(180,campusSize.length()*6):180;
  const camera=new T.PerspectiveCamera(56,1,.04,whole?distanceLimit*1.4:300),orbit=new OrbitControls(camera,canvas);
  orbit.enableDamping=false;orbit.minDistance=.12;orbit.maxDistance=distanceLimit;
  const topCamera=new T.OrthographicCamera(-10,10,10,-10,.04,400);
  const decoration=new T.Scene(),grid=new T.GridHelper(100,100,0x789289,0x59726c);
  if(doc.map==='empty')scene.add(grid);
  const pivot=new T.Object3D(),box=new T.Box3(),outline=new T.Box3Helper(box,0x59f7ae);
  outline.material.depthTest=false;outline.material.transparent=true;outline.material.opacity=.82;outline.visible=false;
  const gizmo=new TransformControls(camera,canvas);gizmo.setSize(.84);decoration.add(pivot,outline,gizmo.getHelper());
  let activeCamera=camera,selected=null,raf=0,alive=true,previous={additions:[],edits:{}},start,top=false,dragged=false,downAt;
  const orbitOffset=new T.Vector3();let cut=2.5;
  const changed=()=>{if(raf||!alive)return;raf=requestAnimationFrame(()=>{raf=0;renderer.setRenderTarget(null);renderer.autoClear=true;renderer.render(scene,activeCamera);renderer.autoClear=false;renderer.clearDepth();renderer.render(decoration,activeCamera);renderer.autoClear=true;});};
  function resize(){
    const w=Math.max(1,canvas.clientWidth),h=Math.max(1,canvas.clientHeight);renderer.setPixelRatio(Math.min(1.6,devicePixelRatio,Math.sqrt(3600000/(w*h))));renderer.setSize(w,h,false);
    camera.aspect=w/h;camera.updateProjectionMatrix();topCamera.left=-10*w/h;topCamera.right=10*w/h;topCamera.updateProjectionMatrix();changed();
  }
  const ro=new ResizeObserver(resize);ro.observe(canvas);
  orbit.addEventListener('change',changed);gizmo.addEventListener('change',changed);
  function home(){
    if(top)setTop(false);
    camera.up.set(0,1,0);
    if(whole){
      whole.bounds.getCenter(orbit.target);
      // The long side of the school runs along Z. Frame that side horizontally
      // and include the grounds when the inspector or a narrow window is open.
      const halfV=Math.tan(T.MathUtils.degToRad(camera.fov/2));
      const depth=Math.hypot(campusSize.x,campusSize.y);
      const distance=Math.max(campusSize.z/camera.aspect,depth)*.56/halfV+depth/2;
      camera.position.set(-1,.85,0).normalize().multiplyScalar(distance).add(orbit.target);
    }else{camera.position.fromArray(homeEye);orbit.target.fromArray(homeTarget);}
    orbit.update();changed();
  }
  function cutHeight(){
    if(!whole)return cut;
    const room=whole.rooms.get(viewId);
    return cut+(room?room.floor.getWorldPosition(new T.Vector3()).y:CAMPUS_ELEVATION);
  }
  function setTop(value){
    const center=orbit.target.clone();top=value;activeCamera=top?topCamera:camera;
    if(top){
      const overview=whole&&!viewId;
      orbitOffset.copy(camera.position).sub(center);topCamera.position.copy(center);topCamera.position.y+=110;
      if(overview)topCamera.up.set(-1,0,0);else topCamera.up.set(0,0,-1);
      topCamera.lookAt(center);
      topCamera.zoom=overview?.92*Math.min((topCamera.right-topCamera.left)/campusSize.z,(topCamera.top-topCamera.bottom)/campusSize.x):Math.max(.3,16/camera.position.distanceTo(center));
      topCamera.near=Math.max(.04,Math.min(399,topCamera.position.y-cutHeight()));
    }
    else camera.position.copy(center).add(orbitOffset);
    orbit.object=activeCamera;orbit.enableRotate=!top;gizmo.camera=activeCamera;orbit.target.copy(center);activeCamera.updateProjectionMatrix();orbit.update();events.top(top);changed();
  }
  function select(id){
    selected=reg.get(id)||null;gizmo.detach();outline.visible=false;
    if(selected&&!selected.hidden){
      const node=selected.object;node.updateWorldMatrix(true,true);box.setFromObject(node);
      if(box.isEmpty())box.setFromCenterAndSize(node.getWorldPosition(new T.Vector3()),new T.Vector3(.3,.3,.3));
      box.getCenter(pivot.position);pivot.quaternion.identity();pivot.scale.setScalar(1);pivot.updateMatrixWorld(true);
      gizmo.attach(pivot);outline.visible=true;
    }
    events.select(selected);changed();
  }
  gizmo.addEventListener('dragging-changed',e=>{orbit.enabled=!e.value;});
  gizmo.addEventListener('mouseDown',()=>{
    if(!selected)return;dragged=true;selected.object.updateWorldMatrix(true,false);pivot.updateWorldMatrix(true,false);
    start={inverse:pivot.matrixWorld.clone().invert(),world:selected.object.matrixWorld.clone()};
  });
  gizmo.addEventListener('objectChange',()=>{
    if(!selected||!start)return;const o=selected.object;pivot.updateWorldMatrix(true,false);
    const m=o.parent.matrixWorld.clone().invert().multiply(pivot.matrixWorld).multiply(start.inverse).multiply(start.world);
    m.decompose(o.position,o.quaternion,o.scale);o.updateMatrixWorld(true);box.setFromObject(o);changed();
  });
  gizmo.addEventListener('mouseUp',()=>{if(start&&selected){start=null;events.transform(selected.id,transform(selected.object));}});
  const ray=new T.Raycaster();
  function pick(e){
    if(!downAt||dragged||e.button!==0||Math.hypot(e.clientX-downAt[0],e.clientY-downAt[1])>4)return;
    const rect=canvas.getBoundingClientRect();ray.setFromCamera(new T.Vector2((e.clientX-rect.left)/rect.width*2-1,1-(e.clientY-rect.top)/rect.height*2),activeCamera);
    ray.near=activeCamera.near;ray.far=activeCamera.far;
    const meshes=[];scene.traverseVisible(o=>{if((o.isMesh||o.isSprite)&&byObject.has(o))meshes.push(o);});
    const hit=ray.intersectObjects(meshes,false)[0];if(!hit){select(null);return;}
    let key=byObject.get(hit.object);
    if(!events.parts())for(let r=reg.get(key);r;r=reg.get(r.parent)){
      if(r.id.startsWith('add-')&&!r.parent||r.object.userData.assembly||/^seat-furniture-|^desk-book-|^computer-station-|^school-start-bell$|^longitudinal-fluorescent$|^toilet-stall-|^coach-seat-/.test(r.rawName)){key=r.id;break;}
    }
    select(key);
  }
  canvas.addEventListener('pointerdown',e=>{dragged=false;downAt=[e.clientX,e.clientY];},true);canvas.addEventListener('pointerup',pick);
  function focus(){
    if(!selected)return;const b=new T.Box3().setFromObject(selected.object),c=b.isEmpty()?selected.object.getWorldPosition(new T.Vector3()):b.getCenter(new T.Vector3()),radius=Math.max(.4,b.getSize(new T.Vector3()).length()*.67);
    if(top){topCamera.position.copy(c).add(new T.Vector3(0,110,.0001));topCamera.near=Math.max(.04,Math.min(399,topCamera.position.y-cut));topCamera.zoom=8/radius;topCamera.updateProjectionMatrix();}
    else camera.position.sub(orbit.target).normalize().multiplyScalar(radius/Math.tan(T.MathUtils.degToRad(camera.fov/2))).add(c);
    orbit.target.copy(c);orbit.update();changed();
  }
  async function texture(data){if(!images.has(data)){images.set(data,new T.TextureLoader().loadAsync(data).then(t=>{t.colorSpace=T.SRGBColorSpace;owned.add(t);return t;}));}return images.get(data);}
  async function apply(rec,edit,doc){
    const o=rec.object,base=rec.base;o.position.fromArray(edit.p||base.p);o.quaternion.fromArray(edit.q||base.q);o.scale.fromArray(edit.s||base.s);
    rec.hidden=Boolean(edit.hidden);o.visible=!rec.hidden;rec.title=edit.label??label(o);
    if(rec.light){o.color.copy(rec.light.color);if(edit.color)o.color.set(edit.color);o.intensity=edit.intensity??rec.light.intensity;}
    if(rec.mat){
      for(const m of rec.privateMats||[]){m.dispose();owned.delete(m);}rec.privateMats=[];o.material=rec.mat;
      if(edit.color||edit.texture||edit.roughness!==undefined||edit.metalness!==undefined){
        const map=edit.texture?await texture(doc.files[edit.texture]):null;
        const modify=m=>{const n=m.clone();n.onBeforeCompile=m.onBeforeCompile;n.customProgramCacheKey=()=>m.customProgramCacheKey();if(edit.color)n.color?.set(edit.color);if(map){n.map=map;n.needsUpdate=true;}if('roughness' in n&&edit.roughness!==undefined)n.roughness=edit.roughness;if('metalness' in n&&edit.metalness!==undefined)n.metalness=edit.metalness;owned.add(n);rec.privateMats.push(n);return n;};
        o.material=Array.isArray(rec.mat)?rec.mat.map(modify):modify(rec.mat);
      }
    }
    o.updateMatrixWorld(true);
  }
  async function sync(next){
    const ids=new Set(next.additions.map(s=>s.id));
    for(const spec of previous.additions)if(!ids.has(spec.id)){
      const old=reg.get(spec.id);old?.object.removeFromParent();for(const key of reg.keys())if(key===spec.id||key.startsWith(spec.id+'/'))reg.delete(key);
    }
    for(const spec of next.additions){
      if(reg.has(spec.id))continue;const o=await addition(spec,next,reg);
      if(spec.kind!=='copy'){o.name=spec.label||catalog[spec.kind]||'导入模型';o.traverse(n=>{if(n.isMesh)n.castShadow=n.receiveShadow=true;});}
      extra.add(o);unpackInstances(o);if(!index(o,spec.id,null))throw Error('模型中没有可编辑物件。');
    }
    const keys=new Set([...Object.keys(previous.edits),...Object.keys(next.edits)]);
    for(const key of keys){if(previous.edits[key]===next.edits[key])continue;const r=reg.get(key);if(!r){if(next.edits[key])throw Error('模板缺少工程中记录的物件：'+key);continue;}await apply(r,next.edits[key]||{},next);}
    previous=next;filterFloors();scene.updateMatrixWorld(true);changed();
  }
  function filterFloors(){
    const allowed=o=>!reg.get(byObject.get(o))?.hidden;
    for(const o of overviewScenery)o.visible=Boolean(whole&&!viewId)&&allowed(o);
    if(!whole)return;
    for(const [id,{floor,detail,envelope,plinth}] of whole.rooms){
      const show=!viewId||id===viewId;
      floor.visible=show&&allowed(floor);plinth.visible=show&&allowed(plinth);
      detail.visible=id===viewId&&allowed(detail);
      if(envelope)envelope.visible=!viewId&&allowed(envelope);
    }
    for(const spec of previous.additions){
      if(!spec.room)continue;
      const row=reg.get(spec.id);row.object.visible=(!viewId||spec.room===viewId)&&!row.hidden;
    }
  }
  function viewFloor(id=''){
    if(!whole||id&&!whole.rooms.has(id))return;
    viewId=id;filterFloors();if(top)setTop(false);select(null);
    if(!id){home();return;}
    const floor=whole.rooms.get(id).floor;floor.updateWorldMatrix(true,false);
    const eye=id==='dorm'?[7.8,2.12,2]:[3.9,2.15,5.4];
    const look=id==='dorm'?[8.8,1.38,-4]:[-.2,.95,-1.5];
    camera.position.copy(floor.localToWorld(new T.Vector3(...eye)));orbit.target.copy(floor.localToWorld(new T.Vector3(...look)));orbit.update();changed();
  }
  filterFloors();resize();home();
  return {reg,rootKeys,select,focus,home,setTop,viewFloor,sync,changed,get selected(){return selected;},get top(){return top;},
    setCut(y){if(Number.isFinite(y)){cut=y;topCamera.near=Math.max(.04,Math.min(399,topCamera.position.y-cutHeight()));topCamera.updateProjectionMatrix();changed();}},
    async exportGLB(){
      const {GLTFExporter}=await import('./vendor/GLTFExporter.js');
      const result=new T.Scene(),fallback=new Map();
      const portable=m=>{
        if(!m.isShaderMaterial)return m;
        if(!fallback.has(m)){const n=new T.MeshStandardMaterial({color:m.uniforms?.color?.value?.isColor?m.uniforms.color.value:0xb3b9b3,side:m.side,transparent:m.transparent,opacity:m.opacity});n.name=m.name;fallback.set(m,n);}
        return fallback.get(m);
      };
      function append(key,parent){
        const r=reg.get(key);if(!r||r.hidden)return;
        const o=r.object;if((whole&&o.name==='远景外墙')||(!whole&&o.userData.campusOverviewOnly))return;let node;
        if(o.isMesh)node=new T.Mesh(o.geometry,Array.isArray(o.material)?o.material.map(portable):portable(o.material));
        else if(o.isPointLight||o.isSpotLight||o.isDirectionalLight)node=o.clone(false);
        else node=new T.Group();
        node.name=r.title;node.userData={campusId:key};
        if(o.isLight)Object.assign(node.userData,{light:o.type,color:o.color.getHexString(),intensity:o.intensity});
        node.position.copy(o.position);node.quaternion.copy(o.quaternion);node.scale.copy(o.scale);
        parent.add(node);for(const child of r.children)append(child,node);
      }
      for(const key of [...rootKeys,...previous.additions.map(s=>s.id)])append(key,result);
      try{return await new GLTFExporter().parseAsync(result,{binary:true,onlyVisible:true});}
      finally{for(const m of fallback.values())m.dispose();}
    },
    get target(){return orbit.target.clone();},tool:mode=>gizmo.setMode(mode),get camera(){return activeCamera;},
    dispose(){alive=false;cancelAnimationFrame(raf);ro.disconnect();orbit.dispose();gizmo.dispose();outline.dispose();grid.dispose();
      for(const obj of owned)obj.dispose();if(whole)for(const m of whole.materials)m.dispose();renderer.forceContextLoss();if(game)game.dispose();else renderer.dispose();
    }};
}
