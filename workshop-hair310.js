import {BufferGeometry,Float32BufferAttribute,Vector3} from './vendor/three.module.js';

// Bind coordinates. Locks are swept in a local frame, not billboards.
// The callback batches each cap and its locks into the cached head mesh.
const {sin,cos,PI,abs,max,min}=Math;
const point=(x,y,z=0)=>new Vector3(x,y,z);
const polar=(a,r,y)=>point(sin(a)*r,y,cos(a)*r);
const pow=(x,p)=>Math.sign(x)*abs(x)**p;
const clamp=x=>min(1,max(0,x));

function shell(part,color,n,rows,sample,reverse=false){
  const positions=[],index=[];
  for(let r=0;r<=rows;r++)for(let i=0;i<n;i++){
    const v=sample(r,i*2*PI/n);
    positions.push(v.x,v.y,v.z);
    if(!r)continue;
    const a=(r-1)*n+i,b=(r-1)*n+(i+1)%n;
    if(reverse)index.push(a,a+n,b,b,a+n,b+n);
    else index.push(a,b,a+n,b,b+n,a+n);
  }
  const geo=new BufferGeometry();
  geo.setAttribute('position',new Float32BufferAttribute(positions,3));
  geo.setIndex(index);
  geo.computeVertexNormals();
  part(geo,color);
}

// A tapered, curved lock with a broad root and an increasingly sharp ridge.
// Controls can lean independently in all three axes, including over the crown.
function lock(part,color,normal,width,depth,points,shape=[.73,1,.87,.6,.3,.105,.008]){
  const [p,q,r,s]=points;
  let w,d,c;
  shell(part,color,8,shape.length-1,(j,a)=>{
    if(!a){
      const t=j/(shape.length-1),u=1-t;
      c=p.clone().multiplyScalar(u**3).addScaledVector(q,3*t*u*u)
        .addScaledVector(r,3*t*t*u).addScaledVector(s,t**3);
      const dir=q.clone().sub(p).multiplyScalar(u*u)
        .addScaledVector(r.clone().sub(q),2*t*u)
        .addScaledVector(s.clone().sub(r),t*t).normalize();
      w=dir.clone().cross(normal).normalize();
      d=w.clone().cross(dir);
    }
    return c.clone().addScaledVector(w,cos(a)*width*shape[j]).addScaledVector(d,sin(a)*depth*shape[j]);
  },true);
}

function cap(part,color,edge,lift=0,wrapped=false){
  // Rounded temples and a short nape follow the base face contour.
  const rows=[[.0,.84],[.07,1],[.32,1],[.64,1],[1,1],[900,1],[936,1],[959,1],[974,1],[979,1]];
  const profile=[[688,112,111],[739,130,126],[790,141,133],[860,146,135],[900,138,126],
    [936,118,111],[959,87,79],[974,52,47],[979,.1,.1]];
  shell(part,color,40,rows.length-1,(j,a)=>{
    const [v,f]=rows[j],hairline=edge(a);
    const y=v<=1?hairline+(870-hairline)*v:v;
    const k=profile.findIndex(p=>p[0]>=y);
    const [y0,w0,d0]=profile[max(0,k-1)],[y1,w1,d1]=profile[k];
    const t=(y-y0)/(y1-y0||1);
    // The blindfold compresses the hair, including behind the ears.
    const fit=wrapped?1-.052*clamp((y-711)/19)*clamp((861-y)/19):
      lift ? .983+.043*clamp((v-.10)*4) : 1;
    return point(pow(sin(a),.88)*(w0+(w1-w0)*t)*f*fit,y+lift+(j===0?5:0),
      -6+pow(cos(a),.80)*(d0+(d1-d0)*t)*f*fit);
  });
}

function shortCut(part,role){
  const white=role==='glasses',ink=role==='ponytail';
  const [base,main,light,shade,low]=white?[0xc4bbdb,0xe5e3f4,0xf9f8ff,0xd6cfe9,0xb8afce]:
    ink?[0x121624,0x1a2034,0x252f48,0x151b2a,0x0d101a]:
    [0x37242c,0xdb938a,0xeba89a,0xc57e7a,0x9d5659];
  const edge=a=>695+165*clamp((cos(a)+.61)/1.25)+4*cos(a*4);
  cap(part,base,edge,0,white);
  if(!white&&!ink)cap(part,shade,a=>786+73*clamp((cos(a)+.35)/1.25),9);
  const forward=point(0,0,1);
  function face(col,w,d,...p){lock(part,col,forward,w,d,p.map(v=>point(...v)))}
  function fan(a,col,w,d,rows){
    lock(part,col,polar(a,1,0),w,d,rows.map(([r,y,turn=0])=>polar(a+turn,r,y)));
  }

  // Radial layers anchor behind the temples and fill the side and rear views.
  const count=ink?11:white?14:17;
  for(let i=0;i<=count;i++){
    const a=1.09+i*(2*PI-2.18)/count,k=sin(11*i+.8),side=cos(a);
    const hue=[shade,main,shade,low,shade,main][i%6];
    const y=ink?819+max(-.8,side)*41+k*13:white?862+side*19+k*9:821+side*23+k*14;
    if(ink){
      fan(a,hue,37,27,[[101,y+55],[157,y+48],[177,y-4],[197+11*k,y-4,.10]]);
      fan(a+.14,main,46,33,[[92,918],[146,907],[192,862+17*k],[222+8*k,885+22*k,-.14]]);
      fan(a, i%3===2?light:main,40,36,[[70,946],[138,953],[180,927],[196+8*k,965+28*k,.14]]);
    }else if(white){
      fan(a,hue,34,24,[[138,y+39],[154,y+27],[159,y-14],[186+13*k,y-4,.1]]);
      fan(a+.09,i%3?main:shade,37,29,[[111,867],[162,883],[174,879],[182+k*12,927+35*k,.17]]);
      fan(a,i%3?main:light,38,27,[[93,910],[148,942],[150,946],[163+k*24,1018+31*k,-.17]]);
    }else{
      fan(a,hue,28,20,[[129,y+61],[148,y+46],[157,y+7],[170+11*k,y-13,.12]]);
      fan(a-.08,i%4?main:shade,26,22,[[130,845],[154,864],[150,845],[187+k*10,894+31*k,-.16]]);
      fan(a,i%3?main:light,26,21,[[106,895],[142,894],[136,923],[166+20*k,959+34*k,.2]]);
    }
  }
  for(let i=0;i<12;i++){
    const a=i*PI/6,k=sin(i*8.7);
    const tall=white?1035:ink?1006:998;
    fan(a,i%3===0?light:main,white||ink?45:35,36,[[46,916],[94,946],[103,970],[111+14*k,tall+13*k,.16]]);
  }
  for(const s of [-1,1]){
    if(!white)fan(s*1.25,base,21,16,[[122,858],[141,823],[143,798],[134,750,-.04*s]]);
  }

  if(white){
    // Swept up from the top of the eye wrap. The highest lock curves right.
    face(main,53,41,[-14,918,47],[-26,1021,77],[0,1063,13],[64,1098]);
    face(light,42,30,[-82,920,57],[-91,957,89],[-90,998,62],[-95,1050,22]);
    face(light,43,25,[-77,915],[-57,979],[-95,1011],[-43,1071]);
    face(light,38,31,[59,909],[97,953],[99,998],[80,1062]);
    const rise=[
      [-120,-107,-163,-174,915],[-97,-133,-128,-148,984],[-78,-96,-124,-101,1031],
      [-53,-55,-67,-56,984],[-26,-29,-59,-12,1028],[9,-8,44,35,1059],
      [34,45,88,72,1016],[67,90,119,115,991],[92,98,156,139,975],[116,141,151,181,922]
    ];
    rise.forEach(([x,q,r,s,h],i)=>{
      const z=123-x*x*.0036;
      face(i%3===1?light:main,32,27,[x,831,z-13],[q,889,z+6],[r,h-45,z-8],[s,h,z-23]);
    });
    for(const s of [-1,1]){
      face(shade,15,17,[110*s,829,76],[130*s,862,93],[170*s,861,63],[197*s,857,54]);
      face(light,20,21,[119*s,834,70],[141*s,868,84],[166*s,859,61],[192*s,899,38]);
    }
  }else if(ink){
    face(main,44,39,[-23,905,78],[-35,994,91],[-94,1018,43],[-69,1092]);
    face(light,39,36,[-63,934,69],[-82,975,110],[-121,931,96],[-175,986,44]);
    face(main,42,39,[52,931,69],[112,966,120],[159,934,96],[185,993,49]);
    face(light,46,35,[5,921,65],[37,969,122],[-8,1043,36],[43,1076]);
    face(main,32,35,[-44,934,49],[-106,971],[-111,960],[-158,1044]);
    face(main,43,31,[61,936,42],[86,979],[143,965],[154,1035]);
    const fringe=[[-91,-124,-128,-116,768],[-82,-76,-118,-117,826],[-43,-32,-81,-81,808],
      [-10,4,-46,-44,798],[6,18,-8,-19,744],[44,51,30,11,785],[56,81,61,66,819],[87,109,103,95,788],[103,142,118,111,755]];
    fringe.forEach(([x,q,r,s,h],i)=>{
      const z=124-x*x*.003;
      face(i===1||i===6?light:main,31,25,[x,938,z-51],[q,890,z+6],[r,h+48,z+27],[s,h,z+9]);
    });
  }else{
    for(let i=0;i<6;i++){
      const a=i*PI/3+.29;
      fan(a,i%2?main:light,34,34,[[12,938],[54,989],[62,971],[63+17*sin(i*17),1001+16*cos(i*7),.3]]);
    }
    face(main,35,25,[-34,928,63],[-55,972,81],[-54,971,58],[-85,996,43]);
    face(main,32,30,[-27,938,55],[-16,982,76],[-41,970,44],[-26,1006,23]);
    face(light,27,24,[38,946,65],[48,985,84],[51,968,54],[73,1011,44]);
    face(light,24,29,[20,945,6],[36,991,13],[23,992,13],[51,1023,9]);
    for(let i=-5;i<=5;i++){
      const x=i*22,z=127-x*x*.0033,k=sin(i*61.3);
      face(i%3?main:shade,25,22,[x,921,z-28],[x+1,891,z+14],[x+13*k,857,z+10],[x+6+15*k,833+15*k-abs(x)*.17,z+2]);
      face(i%4?main:light,26,24,[x,879,z-19],[x-7,910,z+21],[x-16,912,z+9],[x*1.40+12*k,963+18*k,z-16]);
    }
  }
}

function bob(part){
  const warm=0xb66233,copper=0xc57740,shine=0xd5874b,shadow=0x66311f;

  const drape=[.84,1,1,.96,.88,.78,.47,.035];
  const bang=[.5,1,.94,.9,.81,.65,.4,.034];
  // Thick continuous bell behind the ears with a curved, tucked-in hem.
  const rows=[[807,126,120],[729,123,124],[664,116,108],[643,125,116],[640,145,128],[653,162,153],[721,166,157],[825,164,153],
    [900,153,138],[955,118,114],[982,72,70],[992,.1,.1]];
  shell(part,0xa9582e,48,rows.length-1,(j,a)=>{
    const [h,w,d]=rows[j],c=clamp((cos(a)-.28)*2);
    const x=pow(sin(a),.89)*w;
    const hairline=clamp(1-abs(x-38)/96);
    return point(x,max(h,634+205*c+100*hairline*c),pow(cos(a),.83)*d-9);
  });
  for(let i=0;i<=16;i++){
    const a=1.05+i*(2*PI-2.1)/16,k=sin(i*19.94);
    lock(part,[warm,copper,warm,warm,copper][i%5],polar(a,1,0),32,17,
      [polar(a+.05,34,974),polar(a+.03,204,911),polar(a,167,688),polar(a-.04,144,641+10*k)],drape);
  }
  const face=(h,w,d,path,profile=bang)=>lock(part,h,point(0,0,1),w,d,path.map(p=>point(...p)),profile);
  // Long screen-left fringe sweeps away from an off-centre part.
  for(const s of [-1,1]){
    face(shadow,28,37,[[95*s,897,68],[135*s,795,64],[141*s,686,67],[111*s,650,55]],drape);
    face(warm,25,36,[[114*s,919,47],[151*s,799,77],[154*s,687,83],[129*s,636,72]],drape);
    face(copper,21,25,[[111*s,923,65],[144*s,821,104],[132*s,683,93],[114*s,641,96]],drape);
    face(shine,10,17,[[124*s,891,75],[137*s,801,111],[146*s,725,99],[135*s,672,104]]);
  }
  face(warm,34,34,[[41,952,67],[-25,936,114],[-120,868,101],[-133,750,93]]);
  face(copper,33,30,[[41,953,69],[7,901,158],[-71,869,143],[-130,789,99]]);
  face(warm,35,32,[[34,957,27],[-29,999,36],[-141,933,64],[-148,830,76]]);
  face(shine,25,25,[[40,965,51],[-26,984,109],[-121,903,114],[-151,833,75]]);
  face(copper,31,22,[[45,962,41],[93,993,73],[144,942,69],[154,836,71]]);
  face(warm,33,37,[[33,952,65],[93,959,100],[122,896,114],[131,764,93]]);
  face(copper,24,25,[[36,945,73],[66,920,140],[91,857,123],[123,790,99]]);
}

export function buildWorkshopHair(role,part){
  if(role==='girl')bob(part);
  else if(role==='boy'||role==='glasses'||role==='ponytail')shortCut(part,role);
}
