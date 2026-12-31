import * as T from './vendor/three.module.js';
import {handFrame} from './hand-motion.js?v=campus-337&rev=395';
import {gestureFrame} from './gesture-rules436.js?v=campus-436&rev=436';

const V=(...xyz)=>new T.Vector3(...xyz),Q=()=>new T.Quaternion();
const at=b=>b.getWorldPosition(V()),rotation=b=>b.getWorldQuaternion(Q());
export function palmBasis(along,back){
  const y=V(...along).normalize(),x=V().crossVectors(y,V(...back)).normalize();
  return Q().setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,V().crossVectors(x,y)));
}

// One vocabulary for two rigs. Directions are expressed in an anatomical
// frame: toward index, along the palm, away from the palm. The view hands
// have shorter palms, longer distal joints and a different thumb socket.
const fingers=['Thumb','Index','Middle','Ring','Pinky'];
function direction(shape,f,j,side,view){
  if(f==='Thumb'){
    const path=shape==='thumb'?
      (view?[[1,.12,-.12],[1,.06,-.15],[1,.01,-.16]]:[[1,.37,-.31],[1,.15,-.17],[1,0,-.08]]):
      (shape==='flat'||shape==='palm'?
        [[.75,.7,-.17],[.58,.83,-.09],[.42,.91,-.08]]:
        (view?[[.20,.66,-.78],[-.5,.46,-.76],[-.78,.32,-.46]]:
          [[.54,.69,-.62],[.13,.84,-.55],[-.48,.76,-.46]]));
    const [x,y,z]=path[j];return V(side*x,y,z).normalize();
  }
  const open=shape==='flat'||shape==='palm'||shape==='pair'&&['Index','Middle'].includes(f)
    ||shape==='index'&&f==='Index'||shape==='middle'&&f==='Middle';
  const spread=shape==='pair'?(f==='Index'?-.14:.07):shape==='flat'||shape==='palm'?
    ({Index:.12,Middle:0,Ring:-.065,Pinky:-.15})[f]:0;
  const flex=open?(shape==='palm'?[.11,.27,.45]:[.01,.045,.10]):
    view?[1.10,2.24,2.94]:[1.17,2.31,2.94];
  const angle=flex[j];
  return V(open?side*spread:0,Math.cos(angle),-Math.sin(angle)).normalize();
}
export function makePalm(bones,name,view=false){
  const wrist=bones[name+'Hand'],s=name==='Left'?1:-1,frame=handFrame(bones,name);
  if(!frame||!wrist)return null;
  const basis=palmBasis(frame.along.toArray(),frame.normal.toArray());
  const inverse=basis.clone().invert(),mount=inverse.clone().multiply(rotation(wrist));
  const chains=[];
  for(const f of fingers){
    const joints=[];
    for(let i=1;i<=3;i++){
      const bone=bones[name+'Hand'+f+i];
      if(!bone)break;
      const next=bones[name+'Hand'+f+(i+1)];
      const tangent=next?at(next).sub(at(bone)):at(bone).sub(at(bone.parent));
      joints.push({bone,tangent:tangent.normalize().applyQuaternion(inverse),rest:inverse.clone().multiply(rotation(bone))});
    }
    chains.push({f,joints});
  }
  // Solve once in bind space. Never integrate angles on top of the last
  // walking frame or on top of a previously selected sign.
  const poses=new Map();
  function pose(shape){
    if(!poses.has(shape)){
      const list=[];
      for(const {f,joints} of chains){
        let parent=mount;
        joints.forEach(({bone,tangent,rest},j)=>{
          const target=Q().setFromUnitVectors(tangent,direction(shape,f,j,s,view)).multiply(rest);
          list.push([bone,parent.clone().invert().multiply(target)]);
          parent=target;
        });
      }
      poses.set(shape,list);
    }
    return poses.get(shape);
  }
  return {mount,wrist,basis,apply(shape,save){
    for(const [bone,target] of pose(shape)){save(bone);bone.quaternion.copy(target);}
  }};
}

function viewTarget(f,s){
  const a=s*f.beat;
  // s=+1 is the student's left. View coordinates are right, up, back.
  // Each target describes a point inside the palm, not a moving wrist cap.
  switch(f.id){
    case 'cross':return ['flat',[s*.006,-.034,-.339-s*.048],[s*1.0,.92,.05],[s*3.3,0,1]];
    case 'defy':return ['middle',[-s*.147,-.026,-.324],[s*.10,1,-.1],[s*.15,-.1,-1]];
    case 'sign':return s>0?['pair',[-.032,-.074,-.274],[.05,1,-.14],[0,.25,1]]:
      ['pair',[.072,-.016,-.356],[-.15,-1,.02],[.1,.1,1]];
    case 'like':return s<0?['thumb',[.076,-.017,-.306],[-.98,.13,-.20],[.10,-.05,-1]]:null;
    case 'shrug':return ['palm',[-s*.163,-.043,-.333],[-s*.87,.50,-.37],[0,-1,-.54]];
    case 'point':return s<0?['index',[.088,-.078,-.318],[-.53,.42,-1],[.52,.88,0]]:null;
    case 'down':{
      const d=.324-.057*a;
      return ['thumb',[-s*.295*d,d*(.04+.17*a),-d],[s*.95,.31,-.22],[-s*.12,.10,1]];
    }
    case 'fan':return s>0?['flat',[-.054,-.079,-.239],[.96,.21,-.13],[0,.24,-1]]:
      ['flat',[.153+.065*f.fan,-.046-.021*f.beat,-.342-.028*f.fan],[-.58+.52*f.fan,.81,-.15],[.18,.03,1]];
    case 'rex':return ['fist',[-s*(.144+.066*a),-.139+.16*Math.abs(a),-.362+.043*a],
      [s*.61,.53+.42*a,-.29+.31*a],[-s,.2,.33]];
    case 'sway':return ['fist',[-s*(.142+.105*a),-.207+.118*Math.max(a,0),-.377+.031*a],
      [-s*(.17+.90*a),-.70+.45*a,.12],[0,.74,.93]];
    default:return null;
  }
}
function viewPalm(hand,name){
  const group=hand?.group;if(!group||!hand.poseCurl)return null;
  const arm=group.parent,bones={};
  group.traverse(o=>{if(o.isBone)bones[o.name.replace(/^mixamorig[:_]?/,'')]=o;});
  if(!bones[name+'Hand'])return null;
  const original=Object.values(bones).map(b=>[b,b.quaternion.clone()]);
  hand.poseCurl(0);
  const palm=makePalm(bones,name,true);
  for(const [b,q] of original)b.quaternion.copy(q);
  if(!palm)return null;
  const offset=group.worldToLocal(at(palm.wrist)).multiply(group.scale);
  const mount=palm.basis.clone().invert().multiply(rotation(group));
  return {group,arm,palm,offset,mount,s:name==='Left'?1:-1};
}
export function createGestureView(hands){
  const palms=['Left','Right'].map(side=>viewPalm(hands.getHand(side.toLowerCase()),side));
  if(!palms.every(Boolean))return {apply:()=>false,restore(){}};
  const root=hands.group,groups=[root,...palms.flatMap(p=>[p.arm,p.group])];
  const transforms=groups.map(o=>({o,p:V(),q:Q(),visible:true}));
  const saved=new Map(),hidden=[];
  function save(bone){saved.set(bone,bone.quaternion.clone());}
  let active=false;
  function restore(){
    if(!active)return;
    for(const [b,q] of saved)b.quaternion.copy(q);
    saved.clear();
    for(const o of hidden)o.visible=true;
    hidden.length=0;
    for(const {o,p,q,visible} of transforms){o.position.copy(p);o.quaternion.copy(q);o.visible=visible;}
    root.updateMatrixWorld(true);active=false;
  }
  function apply(event,clock,aspect=16/9,pitch=0){
    restore();
    const f=gestureFrame(event,clock);
    if(!f||!root.visible)return false;
    active=true;
    for(const t of transforms){
      const o=t.o;t.visible=o.visible;t.p.copy(o.position);t.q.copy(o.quaternion);
      o.position.set(0,0,0);o.quaternion.identity();o.visible=true;
    }
    // The two low, travelling arm swings stay visible when looking down
    // at the track. Static signs remain body-relative, even when turning.
    if(f.id==='sway'||f.id==='rex')root.rotation.x=-Math.min(.59,Math.max(0,pitch)*.58);
    for(const o of root.children)if(o.visible&&!groups.includes(o)){o.visible=false;hidden.push(o);}
    for(const {group,arm,palm,mount,offset,s} of palms){
      const target=viewTarget(f,s);
      arm.visible=!!target&&f.weight>0;
      if(!arm.visible)continue;
      const [shape,pos,along,back]=target,basis=palmBasis(along,back);
      group.quaternion.copy(basis).multiply(mount);
      group.position.set(...pos);
      // Keep the same hand size on narrow screens. Increase the eye
      // distance only when the two hands otherwise leave the frustum.
      group.position.z-=Math.max(0,1.29-aspect)*.25;
      group.position.y-=.54*(1-f.weight);
      group.position.sub(V(0,.045,0).applyQuaternion(basis)).sub(offset.clone().applyQuaternion(group.quaternion));
      palm.apply(shape,save);
    }
    root.updateMatrixWorld(true);
    return true;
  }
  return {apply,restore};
}
