import * as T from './vendor/three.module.js';

// The lobby shows the appearance currently chosen at the locker. Once class
// starts, use the assigned role, even if several players volunteered to teach.
export function visibleClassmates(state) {
  const names = new Map();
  const room = state?.room;
  if (!state?.network) {
    if (state?.soloTeammates && state.role === 'student' && state.stage !== 'gathering') {
      for (const pupil of state.students) {
        if (pupil.isTeammate && !pupil.isPlayer && pupil.visible !== false) names.set(pupil.id, pupil.name);
      }
    }
    return names;
  }
  if (!room) return names;
  const roleOf = member => state.stage === 'gathering' ? member.rolePreference : member.role;
  const self = room.members.find(member => member.id === room.selfId);
  if (!self?.connected) return names;
  for (const peer of room.members) {
    if (peer.id !== self.id && peer.connected && roleOf(peer) === roleOf(self)
        && Number.isInteger(peer.studentId) && peer.studentId >= 0 && peer.name) {
      names.set(peer.studentId, peer.name);
    }
  }
  return names;
}

function makeLabel(name) {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  const font = '600 56px "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.font = font;
  canvas.width = Math.ceil(ctx.measureText(name).width) + 16;
  canvas.height = 80;
  ctx.font = font;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 3;
  ctx.strokeStyle = 'rgba(38,40,42,.48)';
  ctx.strokeText(name,canvas.width/2,40);
  ctx.fillStyle = '#fffdf4';
  ctx.fillText(name,canvas.width/2,40);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  const sprite = new T.Sprite(new T.SpriteMaterial({map, transparent:true, depthTest:true, depthWrite:false, toneMapped:false}));
  sprite.scale.set(.30*canvas.width/canvas.height,.30,1);
  sprite.center.set(.5,0);
  sprite.name = 'teammate-name';
  sprite.userData.playerName = name;
  return sprite;
}

// Bound the head and hair once in head-bone space. Only the eight corners
// need transforming when the character sits, crawls, turns or changes scale.
function headBounds(actor,head) {
  const box=new T.Box3(), point=new T.Vector3(), transform=new T.Matrix4();
  actor.group.traverse(mesh=>{
    if (!mesh.isSkinnedMesh) return;
    const index=mesh.skeleton.bones.indexOf(head);
    if (index<0) return;
    const {position,skinIndex,skinWeight}=mesh.geometry.attributes;
    transform.multiplyMatrices(mesh.skeleton.boneInverses[index],mesh.bindMatrix);
    for(let i=0;i<position.count;i++){
      for(let j=0;j<4;j++){
        if(skinIndex.getComponent(i,j)!==index || skinWeight.getComponent(i,j)<.35) continue;
        box.expandByPoint(point.fromBufferAttribute(position,i).applyMatrix4(transform));
        break;
      }
    }
  });
  if(box.isEmpty()) {
    head.updateWorldMatrix(true,true);
    const inverse=head.matrixWorld.clone().invert(), part=new T.Box3();
    head.traverse(mesh=>{
      if(!mesh.isMesh || mesh.isSkinnedMesh)return;
      mesh.geometry.computeBoundingBox();
      box.union(part.copy(mesh.geometry.boundingBox).applyMatrix4(transform.multiplyMatrices(inverse,mesh.matrixWorld)));
    });
  }
  if(box.isEmpty())return [];
  const corners=[];
  for(const x of [box.min.x,box.max.x])for(const y of [box.min.y,box.max.y])for(const z of [box.min.z,box.max.z])corners.push(new T.Vector3(x,y,z));
  return corners;
}

export function createPlayerNames(scene) {
  const entries = new Map(), shapes=new WeakMap();
  const point=new T.Vector3(), projected=new T.Vector3();
  function remove(id, entry) {
    entry.sprite.removeFromParent();
    entry.sprite.material.map.dispose();
    entry.sprite.material.dispose();
    entries.delete(id);
  }
  return {
    update(state, records, camera) {
      if (!state?.network && !state?.soloTeammates && !entries.size) return;
      const names = visibleClassmates(state);
      for (const [id,entry] of entries) if (names.get(id) !== entry.name) remove(id,entry);
      for (const [id,name] of names) {
        const record = records[id], actor = record?.actor;
        const head = actor?.bones?.Head || actor?.head;
        let entry = entries.get(id);
        if (!head || !record.group.visible || !actor.group.visible) {
          if (entry) entry.sprite.visible = false;
          continue;
        }
        if (!entry) {
          const sprite = makeLabel(name);
          scene.add(sprite);
          entries.set(id,entry={name,sprite});
        }
        let corners=shapes.get(actor);
        if(!corners){corners=headBounds(actor,head);shapes.set(actor,corners);}
        const anchor=entry.sprite.position;
        head.getWorldPosition(anchor);
        let top=anchor.y,screenTop=-Infinity;
        for(const corner of corners){
          point.copy(corner).applyMatrix4(head.matrixWorld);
          top=Math.max(top,point.y);
          if(camera && point.applyMatrix4(camera.matrixWorldInverse).z < -camera.near){
            screenTop=Math.max(screenTop,point.applyMatrix4(camera.projectionMatrix).y);
          }
        }
        anchor.y=top+(corners.length ? .20 : .67);
        if(camera && Number.isFinite(screenTop)){
          projected.copy(anchor).project(camera);
          if(projected.z>=-1 && projected.z<=1 && projected.y<screenTop+.012){
            projected.y=screenTop+.012;
            anchor.copy(projected.unproject(camera));
          }
        }
        entry.sprite.visible = true;
      }
    },
    dispose() { for (const [id,entry] of entries) remove(id,entry); }
  };
}
