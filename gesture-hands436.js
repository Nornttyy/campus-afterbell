import * as T from './vendor/three.module.js';
import {handFrame} from './hand-motion.js?v=campus-337&rev=395';
import {gestureFrame} from './gesture-rules436.js?v=campus-436&rev=437';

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
    let path;
    switch(shape){
      case 'thumb':
        path=view?[[1,.15,-.12],[1,.12,-.12],[1,.08,-.14]]:[[1,.40,-.22],[1,.18,-.16],[1,.11,-.13]];
        break;
      case 'lower':
        path=view?[[.73,-.79,-.36],[.54,-.79,-.49],[.61,-.83,-.37]]:
          [[.68,-.68,-.29],[.51,-.82,-.21],[.33,-.94,-.09]];
        break;
      case 'palm':case 'loose':
        path=[[.91,.67,-.44],[.62,.76,-.34],[.44,.81,-.41]];
        break;
      case 'flat':case 'cup':
        path=[[.64,.76,-.21],[.50,.85,-.14],[.38,.90,-.08]];
        break;
      case 'hook':
        path=[[.03,.91,-.39],[-.18,.92,-.46],[-.67,.52,-.52]];
        break;
      case 'middle':
        path=view?[[.44,.83,-.29],[-.42,.67,-.59],[-.79,.45,-.31]]:
          [[.60,.74,-.18],[.35,.79,-.38],[-.32,.84,-.42]];
        break;
      default:
        path=view?[[.20,.66,-.78],[-.5,.46,-.76],[-.78,.32,-.46]]:
          [[.54,.69,-.62],[.13,.84,-.55],[-.48,.76,-.46]];
    }
    const [x,y,z]=path[j];return V(side*x,y,z).normalize();
  }
  const pair=shape==='pair'||shape==='hook';
  const open=['flat','palm','cup','loose'].includes(shape)||pair&&['Index','Middle'].includes(f)
    ||shape==='index'&&f==='Index'||shape==='middle'&&f==='Middle';
  const spread=pair?(f==='Index'?-.056:.04):shape==='flat'||shape==='palm'?
    ({Index:.085,Middle:0,Ring:-.053,Pinky:-.114})[f]:0;
  let flex;
  if(!open)flex=view?[1.12,2.35,3.05]:[1.17,2.31,2.94];
  else switch(shape){
    case 'palm':flex=[.16,.37,.65];break;
    case 'cup':flex=[.06,.18,.32];break;
    case 'loose':flex=[.29,.60,.86];break;
    case 'hook':flex=[.74,1.34,1.48];break;
    default:flex=[.01,.038,.074];
  }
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
    case 'cross':return s>0?
      ['flat',[.061,-.029,-.390],[.90,.77,-.07],[.34,.05,1]]:
      ['cup',[.010,-.076,-.276],[-1,.64,-.22],[-.16,.9,.47]];
    case 'defy':return ['middle',[-s*.170,-.065,-.381],[s*.34,.96,.04],[s*.115,-.08,-1]];
    case 'sign':return s>0?['pair',[-.032,-.035,-.331],[.222,1,-.13],[0,.12,1]]:
      ['hook',[.088,-.049,-.457],[1,-.53,-.44],[.07,1,-.75]];
    case 'like':return s<0?['thumb',[.133,-.086,-.363],[-.277,.26,-1],[1,-.075,-.63]]:null;
    case 'shrug':return ['palm',[-s*.156,-.189,-.316],[-s*.12,.82,-.68],[0,-1,-.81]];
    case 'point':return s<0?['index',[.149,-.074,-.372],[-.44,.25,-1],[.18,.92,.03]]:null;
    case 'down':{
      const d=.344-.060*a;
      return ['lower',[-s*.385*d,d*(.048+.174*a),-d],[s*.315,.96,-.075],[s*.18,.05,1]];
    }
    case 'fan':return s>0?['cup',[-.067-.021*f.beat,-.138,-.203],[1,.12,-.23],[.11,-.09,-1]]:
      ['flat',[.093+.046*f.fan,-.128-.015*f.beat,-.311-.034*f.fan],[.74*f.fan,.75,-.21],[-.85,.13,.22-.6*f.fan]];
    case 'rex':return ['fist',[-s*(.271+.20*a),-.275+.134*Math.max(-a,0),-.351-.056*a],
      [s*(.54-.64*a),-.18-.53*a,-.77],[-s,.41+.39*a,.04]];
    case 'sway':return ['loose',[-s*(.179+.161*a),-.304+.130*Math.max(a,0),-.394+.050*a],
      [-s*(.35+.82*a),-.66+.38*a,-.28],[0,.78,.76]];
    default:return null;
  }
}
// Approach a held sign along a short arc. Weight is already eased and
// runs backwards on release. At full extension the view stays still.
function approach(f,s,pos,basis){
  if(f.weight>=1)return;
  const k=1-f.weight;
  const arc=(out,drop,reach,tilt,roll,lag=0)=>{
    const t=k+lag*k*(1-k);
    pos[0]-=s*out*t;
    pos[1]-=drop*t;
    pos[2]+=reach*t*(1-t);
    basis.premultiply(Q().setFromEuler(new T.Euler(tilt*t,0,s*roll*t)));
  };
  switch(f.id){
    case 'cross':arc(.122,.319,.116,-.66,.72,s*.24);break;
    case 'defy':arc(.054,.29,.092,-.79,.36);break;
    case 'sign':
      if(s>0)arc(.063,.312,.069,-.47,.22);
      else arc(.131,.270,.05,-.58,-.47,.21);
      break;
    case 'down':arc(.065,.329,.052,-1.32,-.68);break;
    case 'point':arc(.092,.244,.196,-.62,-.12);break;
    case 'like':arc(.039,.239,.09,-.66,.40);break;
    case 'shrug':arc(-.038,.206,.054,-.31,-.72);break;
    case 'fan':arc(.080,.22,.054,-.61,.23,-s*.26);break;
    case 'rex':case 'sway':arc(.042,.182,.127,-.66,.23);break;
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
    if(f.id==='sway'||f.id==='rex')root.rotation.x=-Math.min(.45,Math.max(0,pitch)*.32);
    for(const o of root.children)if(o.visible&&!groups.includes(o)){o.visible=false;hidden.push(o);}
    for(const {group,arm,palm,mount,offset,s} of palms){
      const target=viewTarget(f,s);
      arm.visible=!!target&&f.weight>0;
      if(!arm.visible)continue;
      const [shape,pos,along,back]=target,basis=palmBasis(along,back);
      approach(f,s,pos,basis);
      group.quaternion.copy(basis).multiply(mount);
      group.position.set(...pos);
      // Keep the same hand size on narrow screens. Increase the eye
      // distance only when the two hands otherwise leave the frustum.
      group.position.z-=Math.max(0,1.29-aspect)*.25;
      group.position.sub(V(0,.045,0).applyQuaternion(basis)).sub(offset.clone().applyQuaternion(group.quaternion));
      palm.apply(shape,save);
    }
    root.updateMatrixWorld(true);
    return true;
  }
  return {apply,restore};
}
