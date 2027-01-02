import * as T from './vendor/three.module.js';
import {HALL,officePlan,END_ORIGIN} from './campus-ends.js?v=campus-101&rev=461';
import {SHOWER_OFFSET,WASHSTAND_MIRROR} from './toilet-layout70.js?v=campus-299&rev=452';
import {hallPrintUV} from './hall-signs448.js?v=campus-448&rev=450';

// Hall side only. The basin group uses local -X into the aisle and +Z
// towards the elevator. The coach has neither this wall nor the fixtures.
export function installWashFixtures({fixed,wash,own,material,render,box,steel,shadow,campusSheet}){
 const print=material('#ffffff',{roughness:.91,map:campusSheet});
 const enamel=material('#203437',{roughness:.58});
 const metal=material('#606669',{roughness:.39,metalness:.42});
 const nozzle=material('#182322',{roughness:.94});
 const trim=(m,p,s,parent=wash)=>box(m,p,s,null,parent);
 function face(key,w,h,p,parent,yaw=0){
  const plate=render(own(hallPrintUV(new T.PlaneGeometry(w,h),key)),print,p,parent,[0,yaw,0]);
  plate.name='washroom-hall-'+key;plate.castShadow=false;
 }
 function pipe(parent,m,points,r,segments=24){
  const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));
  return render(own(new T.TubeGeometry(curve,segments,r,10,false)),m,[0,0,0],parent);
 }
 function disc(parent,m,r,h,p,wall=false){
  return render(own(new T.CylinderGeometry(r,r,h,24)),m,p,parent,wall?[0,0,Math.PI/2]:null);
 }
 // Short swan neck and exposed water trap alongside the porcelain stem.
 disc(wash,steel,.053,.045,[-.115,1.033,0]);
 pipe(wash,metal,[[-.115,1.045,0],[-.12,1.131,0],[-.154,1.17,0],[-.225,1.18,0],[-.295,1.145,0],[-.327,1.092,0]],.023);
 disc(wash,steel,.032,.048,[-.327,1.082,0]);
 disc(wash,shadow,.019,.003,[-.327,1.057,0]);
 for(const s of [-1,1]){
  disc(wash,metal,.042,.066,[-.113,1.041,s*.196]);
  trim(steel,[-.113,1.079,s*.217],[.051,.018,.094]);
 }
 disc(wash,metal,.048,.036,[-.018,.494,0],true);
 pipe(wash,metal,[[0,.494,0],[-.05,.494,0],[-.082,.463,0],[-.089,.374,0],[-.128,.337,0],
  [-.169,.361,0],[-.179,.439,0],[-.179,.595,0],[-.18,.78,0]],.015);
 disc(wash,steel,.028,.06,[-.18,.596,0]);

 // Black frame stops just above the tiled cap. Its face sits slightly
 // inside the trim so the poster stays legible at a grazing angle.
 const panel=new T.Group();panel.name='washroom-flush-notice';wash.add(panel);
 const w=1.36,h=2.34,r=.063;
 const mirrorEnd=WASHSTAND_MIRROR.z+WASHSTAND_MIRROR.width/2+WASHSTAND_MIRROR.rim;
 panel.position.set(-.029,2.55,mirrorEnd-wash.position.z+.035+w/2);panel.rotation.y=-Math.PI/2;
 trim(enamel,[0,0,0],[w,h,.05],panel);
 for(const s of [-1,1]){
  trim(enamel,[0,s*(h-r)/2,.041],[w,r,.033],panel);
  trim(enamel,[s*(w-r)/2,0,.041],[r,h-2*r,.033],panel);
 }
 face('wash',w-2*r,h-2*r,[0,0,.027],panel);

 // Wall supply, cut-off, elbow, flat rain head. The long riser is straight
 // between collars. Only the two elbows use tubes; no reflection pass.
 const riser=new T.Group();riser.name='washroom-shower';wash.add(riser);
 riser.position.z=SHOWER_OFFSET;
 disc(riser,metal,.086,.036,[-.018,.566,0],true);
 disc(riser,shadow,.060,.046,[-.053,.566,0],true);
 pipe(riser,metal,[[-.052,.566,0],[-.089,.566,0],[-.119,.58,0],[-.124,.61,0],[-.124,.68,0]],.029,10);
 disc(riser,metal,.029,2.54,[-.124,1.94,0]).name='washroom-shower-pipe';
 for(const y of [1.37,1.49])disc(riser,steel,.043,.037,[-.124,y,0]);
 disc(riser,metal,.057,.125,[-.124,1.43,0]);
 disc(riser,steel,.049,.118,[-.195,1.43,0],true);
 disc(riser,shadow,.043,.029,[-.258,1.43,0],true);
 trim(metal,[-.272,1.43,0],[.041,.044,.204],riser).name='washroom-shower-valve';
 pipe(riser,metal,[[-.124,3.203,0],[-.124,3.235,0],[-.145,3.308,0],[-.198,3.338,0],[-.27,3.34,0],
  [-.67,3.34,0],[-.75,3.34,0],[-.789,3.307,0],[-.791,3.24,0]],.029);
 const head=new T.Group();head.position.set(-.791,3.175,0);riser.add(head);
 disc(head,metal,.048,.085,[0,.087,0]);
 const profile=[[0,-.033],[.258,-.033],[.276,-.031],[.281,-.017],[.281,.009],
  [.266,.029],[.16,.037],[.069,.061],[0,.061]];
 render(own(new T.LatheGeometry(profile.map(v=>new T.Vector2(...v)),32)),metal,[0,0,0],head).name='washroom-shower-head';
 disc(head,steel,.26,.011,[0,-.035,0]);
 disc(head,steel,.246,.005,[0,-.042,0]);
 const hole=own(new T.CircleGeometry(.013,8));
 for(const [radius,count] of [[0,1],[.052,6],[.105,12],[.16,18],[.216,24]]){
  for(let i=0;i<count;i++){
   const a=(i+.5)*Math.PI*2/count;
   const jet=render(hole,nozzle,[Math.cos(a)*radius,-.046,Math.sin(a)*radius],head,[Math.PI/2,0,0]);
   jet.castShadow=false;
  }
 }
 // Two blue plates on the narrow pier to the left of the staffroom door.
 const pier=(HALL.minX+END_ORIGIN.x-officePlan.doorMaxX)/2;
 for(const [left,id] of [[-.269,'women'],[.269,'men']]){
  const x=pier+left;
  trim(metal,[x,1.97,HALL.minZ+.02],[.448,.72,.036],fixed);
  face(id,.442,.711,[x,1.97,HALL.minZ+.040],fixed);
 }
}
