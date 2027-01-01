import * as T from './vendor/three.module.js';
import {handFrame} from './hand-motion.js?v=campus-337&rev=444';
import {strugglePose} from './capture-poses.js?v=campus-83&rev=444';
import {gestureFrame} from './gesture-rules436.js?v=campus-436&rev=438';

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
        path=view?[[1,.14,-.174],[1,.135,-.11],[1,.17,-.038]]:[[1,.40,-.22],[1,.18,-.16],[1,.11,-.13]];
        break;
      case 'lower':
        path=view?[[.925,-.46,-.31],[.89,-.53,-.29],[.86,-.61,-.14]]:
          [[.51,-.85,-.205],[.35,-.94,-.18],[.24,-.97,-.08]];
        break;
      case 'xRear':
        path=[[.89,.42,.18],[.93,.51,.29],[.85,.53,.42]];
        break;
      case 'xFront':
        path=[[.46,.79,-.32],[.32,.88,-.24],[.09,.92,-.19]];
        break;
      case 'fanOpen':
        path=[[1,.22,-.4],[.91,.24,-.15],[.97,.25,-.02]];
        break;
      case 'fanGuard':
        path=[[.65,.76,-.31],[.32,.93,-.33],[.03,.95,-.41]];
        break;
      case 'pair':
        path=view?[[.36,.69,-.67],[-.31,.81,-.46],[-.81,.41,-.38]]:
          [[.54,.69,-.62],[.13,.84,-.55],[-.48,.76,-.46]];
        break;
      case 'index':
        path=view?[[.51,.71,-.49],[.06,.76,-.59],[-.65,.67,-.41]]:
          [[.54,.69,-.62],[.13,.84,-.55],[-.48,.76,-.46]];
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
        path=view?[[.07,.78,-.65],[-.47,.76,-.44],[-.97,.21,-.17]]:
          [[.60,.74,-.18],[.35,.79,-.38],[-.32,.84,-.42]];
        break;
      default:
        path=view?[[.20,.66,-.78],[-.5,.46,-.76],[-.78,.32,-.46]]:
          [[.54,.69,-.62],[.13,.84,-.55],[-.48,.76,-.46]];
    }
    const [x,y,z]=path[j];return V(side*x,y,z).normalize();
  }
  // Finger directions are absolute bends from the palm. The index,
  // middle and little fingers have different lengths and knuckle heights
  // on the close-up rig. Keep the unused ring chain moving with the hand.
  if(view){
    const i=f==='Index'?0:f==='Middle'?1:2;
    let bend,spread=0;
    switch(shape){
      case 'middle':
        bend=[[1.27,2.34,2.98],[.012,.033,.07],[1.34,2.35,3.03]][i];
        spread=[.092,.022,-.092][i];break;
      case 'lower':
        bend=[[1.20,2.39,3.06],[1.08,2.26,3.08],[1.02,2.24,3.03]][i];
        spread=[-.025,.008,.074][i];break;
      case 'thumb':
        bend=[[1.18,2.30,2.89],[1.09,2.27,2.91],[1.14,2.31,2.87]][i];
        spread=[.053,.012,.255][i];break;
      case 'index':
        bend=[[.055,.13,.20],[1.13,2.025,2.81],[.99,2.20,2.84]][i];
        spread=[.08,0,.18][i];break;
      case 'xRear':case 'xFront':
        bend=shape==='xFront'?[[.158,.254,.315],[.046,.16,.22],[.10,.18,.22]][i]:
          [[.045,.072,.113],[.018,.031,.079],[.038,.07,.096]][i];
        spread=(shape==='xFront'?[.083,.011,-.154]:[.12,.008,-.055])[i];break;
      case 'pair':
        bend=i===2?[1.26,2.34,2.97]:[.012,.034,.062];
        spread=[-.016,.005,.025][i];break;
      case 'hook':
        bend=i===2?[1.27,2.43,3.06]:[.50,1.03,1.33];
        spread=[-.03,.016,.033][i];break;
      case 'fanOpen':case 'fanGuard':
        bend=shape==='fanOpen'?[[.095,.125,.16],[.051,.09,.17],[.11,.17,.24]][i]:[[.055,.12,.18],[.075,.14,.21],[.105,.23,.33]][i];
        spread=(shape==='fanOpen'?[-.115,.02,.205]:[.022,0,-.03])[i];break;
      case 'palm':
        bend=[[.08,.25,.44],[.145,.31,.52],[.22,.38,.57]][i];
        spread=[.125,0,-.133][i];break;
      case 'loose':
        bend=[[.67,1.20,1.50],[.74,1.28,1.55],[.82,1.29,1.55]][i];
        spread=[.033,0,-.012][i];break;
    }
    if(bend)return V(side*spread,Math.cos(bend[j]),-Math.sin(bend[j])).normalize();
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
  return {mount,wrist,basis,apply(shape,save,flex=0){
    const relaxed=flex?pose('loose'):null;
    let i=0;
    for(const [bone,target] of pose(shape)){
      save(bone);bone.quaternion.copy(target);
      if(relaxed)bone.quaternion.slerp(relaxed[i++][1],flex);
    }
  }};
}

function viewTarget(f,s){
  const a=s*f.beat;
  // s=+1 is the student's left. View coordinates are right, up, back.
  // Each target describes a point inside the palm, not a moving wrist cap.
  switch(f.id){
    case 'struggle':{
      const [x,y,z]=s>0?f.pose.left:f.pose.right;
      const lift=.5+.5*s*f.pose.squeeze,out=s*f.pose.sweep;
      return ['palm',[(-x*.84-s*.026)*f.spread,-.182+y*.55,-.275-z*.56],
        [s*(.24+.22*out),.35+.56*lift,-.89+.32*lift],[-s*.68,.7,.42],.29+.69*lift];
    }
    case 'cross':return s>0?
      ['xRear',[.079,-.058,-.364],[.94,.716,.087],[.34,-.11,1]]:
      ['xFront',[.012,-.101,-.263],[-.96,.604,.182],[-.038,.96,.348]];
    case 'defy':return ['middle',[-s*.154,-.046-.009*s,-.334],[s*.24,.91,-.41],[-s*.34,-.105,-1]];
    case 'sign':return s>0?['pair',[-.037,-.10,-.30],[.203,.855,-.50],[-.188,.62,.79]]:
      ['hook',[.047,-.131,-.411],[-.80,.316,-.91],[.12,.90,-.12]];
    case 'like':return s<0?['thumb',[.142,-.104,-.316],[-.021,.076,-1],[1,.089,-.032]]:null;
    // Both palms are open. The left is below the eye line until
    // the player looks down. Keep it in the scene at all times.
    case 'shrug':return ['palm',[-s*.167,s>0?-.389:-.224,-.295],[s*.033,.814,-.598],[s*.073,-1,-.80]];
    case 'point':return s<0?['index',[.156,-.074,-.364],[-.257,.419,-.92],[.255,.91,.125]]:null;
    case 'down':{
      // Advance the high fist, turning its little-finger edge towards
      // the viewer. The lower thumb stays tucked alongside the wrist.
      // The right hand leads the pickup, then the left briefly springs
      // above the alternating stroke. Only the first lift has this accent.
      const pulse=(at,width)=>Math.max(0,1-((f.age-at)/width)**2)**2;
      const kick=.50*pulse(.236,.064)+.107*pulse(.294,.062)-.48*pulse(.167,.034);
      const stroke=s*(f.beat+kick),depth=.311-.041*stroke;
      const entry=s>0?pulse(.181,.093):0;
      return ['lower',[-s*(.095-.017*stroke)-.048*entry,.005+.062*stroke-.006*stroke*stroke+.023*kick+.012*pulse(.165,.032),-depth],
        [s*(.39-.13*stroke),.92,-.23-.076*stroke*stroke],[s*(.50+.11*stroke),.107,1]];
    }
    case 'fan':{
      // One slow weight shift carries both arms. The free hand turns
      // edge-on as it passes the guard, opening on the outer stroke.
      const {beat,guard,support,roll:turn}=f;
      if(s>0)return ['fanGuard',[-.071-.046*support+.009*guard,-.180+.009*guard-.002*beat,-.204],
        [1,.063+.05*beat,-.041],[.07,-.23,1]];
      // Roll through a vertical, edge-on palm. The shoulder moves the
      // middle of the arc, so only one stroke opens all the way out.
      const bend=turn*turn;
      return ['fanOpen',[.096+.013*beat+.048*turn-.014*bend,-.177-.014*guard-.01*beat-.014*bend,-.344-.006*turn],
        [.064+.904*turn-.098*bend,.935+.112*turn-.574*bend,-.33+.06*turn+.044*bend],
        [-.867+.144*turn+.581*bend,.26+.655*turn-.279*bend,.432+.075*turn+.253*bend]];
    }
    case 'rex':{
      const high=Math.max(a,0),low=Math.max(-a,0);
      // A short exchange separates two longer holds. The returning
      // fist passes under the chin, wrist out and knuckles inward.
      const tuck=low*(1.99-.99*low),swing=high*(2-high);
      return ['fist',[-s*(.184+.359*swing-.242*tuck),-.416-.155*tuck+.183*swing,-.063+.011*tuck+.125*swing],
        [s*(.26+.74*tuck-.83*swing),-.914+.956*tuck,-.12+.063*tuck+.75*swing],
        [-s*.71,.591-.97*tuck-.42*swing,.44+.046*swing]];
    }
    case 'sway':{
      const high=Math.max(a,0),low=Math.max(-a,0);
      // Wrists roll in as the low hand crosses the middle. The knees
      // are already changing direction at the apex of the swing.
      const trail=s*f.step,carry=trail*(1-a*a);
      return ['loose',[-s*(.249+.324*high-.363*low-.018*carry),-.544+.164*high+.073*low,-.303-.025*low+.175*high-.014*carry],
        [-s*(.228+1.16*a),-.85+.39*high+.084*carry,-.37-.18*low],[s*(.017+.71*low),.37,-1]];
    }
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
    case 'cross':arc(.057,.362,.068,-.39,-1.87+.88*k,s*.09-.073);break;
    case 'defy':arc(.081,.348,.117,-.69,-2.40+.71*k,s*.315-.012);break;
    case 'sign':
      if(s>0)arc(.119,.345,.094,-.61,-2.10,.5);
      else arc(.09,.347,.09,-.68,-.12,-.2);
      break;
    case 'down':arc(.131,.333,.10,-.69,1.45,-.11*s);break;
    case 'point':arc(.025,.259,.123,-.45,.08,.15);break;
    case 'like':arc(.035,.275,.096,-.68,.64,-.538);break;
    case 'shrug':arc(-.032,.238,.084,-.38,-.76,.192*s);break;
    case 'fan':arc(.054,.213,.075,-.18,.11,s*.67);break;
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
  if(!palms.every(Boolean))return {apply:()=>false,struggle:()=>false,restore(){}};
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
    return applyFrame(gestureFrame(event,clock),aspect);
  }
  function struggle(age,aspect){
    // Keep the lateral sweep in view on narrower displays. Only the
    // projection changes, the wrists follow the same beat at every aspect.
    const spread=Math.min(1,.25+.47*aspect);
    return applyFrame({id:'struggle',pose:strugglePose(age),spread,beat:0,weight:1},aspect);
  }
  function applyFrame(f,aspect){
    restore();
    if(!f||!root.visible)return false;
    active=true;
    for(const t of transforms){
      const o=t.o;t.visible=o.visible;t.p.copy(o.position);t.q.copy(o.quaternion);
      o.position.set(0,0,0);o.quaternion.identity();o.visible=true;
    }
    // The bus has a wider lens than the classroom. Fit the reach of
    // the face-level gestures to the lens without scaling a single bone
    // or steering the player's view. Low dance swings stay body-relative.
    const lens=root.userData.viewCamera?.fov;
    const reach=lens&&aspect>=.9&&f.id!=='rex'&&f.id!=='sway'?
      Math.tan(31*Math.PI/180)/Math.tan(T.MathUtils.clamp(lens,56,68)*Math.PI/360):1;
    for(const o of root.children)if(o.visible&&!groups.includes(o)){o.visible=false;hidden.push(o);}
    for(const {group,arm,palm,mount,offset,s} of palms){
      const target=viewTarget(f,s);
      arm.visible=!!target&&f.weight>0;
      if(!arm.visible)continue;
      const [shape,pos,along,back,flex]=target,basis=palmBasis(along,back);
      approach(f,s,pos,basis);
      group.quaternion.copy(basis).multiply(mount);
      group.position.set(pos[0],pos[1],pos[2]*reach);
      // Keep the same hand size on narrow screens. Increase the eye
      // distance only when the two hands otherwise leave the frustum.
      group.position.z-=Math.max(0,1.29-aspect)*.25;
      group.position.sub(V(0,.045,0).applyQuaternion(basis)).sub(offset.clone().applyQuaternion(group.quaternion));
      palm.apply(shape,save,flex);
    }
    root.updateMatrixWorld(true);
    return true;
  }
  return {apply,struggle,restore};
}
