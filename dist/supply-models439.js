import {fitHandItem} from './hand-sockets439.js?v=campus-439&rev=441';
import {pocketBell,pressBell} from './bell-hardware439.js?v=campus-439&rev=458';
import * as T from './vendor/three.module.js';
import {requireModelBudget} from './model-budget64.js';

// Art is authored in millimetres, with +Y up and +Z facing the person
// looking at the label. Bake the small details into one indexed colour mesh.
// A single atlas covers the labels, vial icons, breading, dials and material
// grain. Keep loading optional in the headless simulation / model tests.
let surface,textureJob;
export const facePrint439={value:null};
function supplySurface(){
  if(!surface)surface=new T.MeshStandardMaterial({vertexColors:true,roughness:.46,metalness:.025});
  if(!textureJob&&typeof document!=='undefined'&&document.createElementNS&&typeof Image!=='undefined'){
    textureJob=new T.TextureLoader().loadAsync(new URL('./assets/materials/supplies439.webp',import.meta.url).href)
      .then(map=>{
        map.colorSpace=T.SRGBColorSpace; map.anisotropy=2;
        surface.map=map;facePrint439.value=map;surface.needsUpdate=true;
        return map;
      },()=>null);
  }
  return surface;
}
export function loadSupplySurface(){supplySurface();return textureJob||Promise.resolve(null);}
const half=Math.PI/2, tau=2*Math.PI;
const paper=0xfff4dc, gold=0xffb834, red=0xe63547, deep=0x1c2c43, mint=0x37d2bc, ice=0xe4f3fe;
// A patch is indexed in (u,v) order. Keep the two UVs at the seam of a
// round item, but average their normals so light moves continuously over it.
// The optional last three components are linear occlusion and local print UV.
function patch(cols,rows,point,loop=false){
  const g=new T.BufferGeometry(),pos=[],uv=[],shade=[],ix=[];
  const stride=cols+1;
  for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
    const u=i/cols,v=j/rows,[x,y,z,t=1,s=u,h=v]=point(u,v,i,j);
    pos.push(x,y,z);shade.push(t);uv.push(s,h);
    if(i<cols&&j<rows){
      const a=j*stride+i,b=a+1,c=a+stride,d=c+1;
      ix.push(a,b,c,c,b,d);
    }
  }
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.setAttribute('tone',new T.Float32BufferAttribute(shade,1));
  g.setIndex(ix);g.computeVertexNormals();
  if(loop){
    const n=g.attributes.normal,p=g.attributes.position,v=new T.Vector3(),w=v.clone();
    for(let j=0;j<=rows;j++){
      const a=j*stride,b=a+cols;
      if(v.fromBufferAttribute(p,a).distanceToSquared(w.fromBufferAttribute(p,a+1))<1e-9){
        // A pole is shared by all the triangles of a cap.
        v.set(0,0,0);
        for(let i=a;i<=b;i++)v.add(w.fromBufferAttribute(n,i));
        v.normalize();
        for(let i=a;i<=b;i++)n.setXYZ(i,v.x,v.y,v.z);
      }else{
        v.fromBufferAttribute(n,a).add(w.fromBufferAttribute(n,b)).normalize();
        n.setXYZ(a,v.x,v.y,v.z);n.setXYZ(b,v.x,v.y,v.z);
      }
    }
  }
  return g;
}
// Profiles run from bottom to top. A point is [height, radius, shade,
// depth radius, horizontal offset, depth offset].
function turned(profile,cols=24,warp=null){
  return patch(cols,profile.length-1,(u,v,i,j)=>{
    const [y,r,t=1,d=r,x=0,z=0]=profile[j],a=(u-.5)*tau;
    const p=[x+r*Math.sin(a),y,z+d*Math.cos(a),t,u,v];
    return warp?warp(p,a,j):p;
  },true);
}
// Constant-radius corner arcs on an XZ cross section. A corner seam has
// two different tangents, so keep the straight stretches between the arcs.
function corner(i,n,w,d,r){
  const p=i%(4*(n+1)),k=Math.floor(p/(n+1)),a=(k+p%(n+1)/n)*half;
  return [(k<2?1:-1)*(w-r)+r*Math.sin(a),(k===0||k===3?1:-1)*(d-r)+r*Math.cos(a)];
}
function rounded(w,h,d,radius,bevel,n=3){
  const r=Math.min(w/2,d/2,radius);
  const b=Math.min(r*.9,bevel,h*.44);
  const bands=[[-h/2,r,.68],[-h/2,b,.82],[-h/2+b*.29,b*.29,.9],
    [-h/2+b,0,.97],[h/2-b,0,1],[h/2-b*.29,b*.29,1.04],[h/2,b,1],[h/2,r,1]];
  return patch(4*(n+1),bands.length-1,(u,v,i,j)=>{
    const [y,trim,t]=bands[j];
    if(j===0||j===bands.length-1)return [0,y,0,t];
    const [x,z]=corner(i,n,w/2-trim,d/2-trim,r-trim);
    return [x,y,z,t];
  },true);
}
function trace(points,radius,steps=16,around=10){
  return new T.TubeGeometry(new T.CatmullRomCurve3(points.map(v=>new T.Vector3(...v))),steps,radius,around,false);
}
function ridgedCap(art,y,r,h,c,grooves=36){
  const profile=[[-h/2,0],[-h/2,r-1.4,.65],[-h/2+1,r,.82],[-h/2+2,r],
    [h/2-2,r],[h/2-1,r],[h/2,r-1.5],[h/2,0]];
  const cap=turned(profile,grooves*2,(p,a,j)=>{
    if(j===3||j===4){
      const ridge=Math.cos(a*grooves);
      p[0]+=.42*ridge*Math.sin(a);p[2]+=.42*ridge*Math.cos(a);p[3]=.91+ridge*.1;
    }
    return p;
  });
  art.put(cap,c,0,y,0);
}

function painter(){
  const pos=[],nrm=[],rgb=[],uvs=[],indices=[];
  const v=new T.Vector3(),tint=new T.Color(),q=new T.Quaternion();
  function put(geometry,c,x=0,y=0,z=0,rotation=null,tile=7){
    if(rotation){
      if(rotation.isQuaternion)geometry.applyQuaternion(rotation);
      else geometry.rotateX(rotation[0]||0).rotateY(rotation[1]||0).rotateZ(rotation[2]||0);
    }
    geometry.translate(x,y,z);
    const {normal,position,uv}=geometry.attributes,offset=pos.length/3;
    const col=tile%3,row=Math.floor(tile/3),pad=tile===7?.15:tile===8?.006:.014;
    const guard=v=>pad+(1-2*pad)*Math.max(0,Math.min(1,v));
    if(geometry.index)for(const i of geometry.index.array)indices.push(offset+i);
    else for(let i=0;i<position.count;i++)indices.push(offset+i);
    for(let i=0;i<position.count;i++){
      // Cut faces on an extrusion use millimetre UVs. Planar fallback keeps
      // their neutral grain in the same cell as the surrounding trim.
      const a=uv?.getX(i)??.5,b=uv?.getY(i)??.5;
      const u=a<0||a>1?.5+position.getX(i)/500:a;
      const v0=b<0||b>1?.5+position.getY(i)/500:b;
      uvs.push((col+guard(u))/3,(5-row+guard(v0))/6);
      v.fromBufferAttribute(position,i);
      pos.push(v.x*.001,v.y*.001,v.z*.001);
      const shade=.94+Math.max(-.12,Math.min(.09,v.y*.0011));
      tint.set(c).multiplyScalar(shade*(geometry.attributes.tone?.getX(i)??1));
      const dye=geometry.attributes.color;
      if(dye){tint.r*=dye.getX(i);tint.g*=dye.getY(i);tint.b*=dye.getZ(i);}
      rgb.push(tint.r,tint.g,tint.b);
      v.fromBufferAttribute(normal,i);nrm.push(v.x,v.y,v.z);
    }
    geometry.dispose();
  }
  const ball=(c,x,y,z,w,h,d,r,n=12,tile=7)=>put(new T.SphereGeometry(1,n,Math.max(4,n>>1)).scale(w,h,d),c,x,y,z,r,tile);
  const box=(c,x,y,z,w,h,d,r,tile=7)=>put(new T.BoxGeometry(w,h,d),c,x,y,z,r,tile);
  const cylinder=(c,x,y,z,top,bottom,height,r,n=16,tile=7)=>put(new T.CylinderGeometry(top,bottom,height,n),c,x,y,z,r,tile);
  const ring=(c,x,y,z,radius,width,r,arc=tau,n=20)=>put(new T.TorusGeometry(radius,width,6,n,arc),c,x,y,z,r);
  const line=(c,from,to,r1,r2=r1,n=9)=>{
    const dir=new T.Vector3(...to).sub(new T.Vector3(...from)),len=dir.length();
    const [x,y,z]=from.map((a,i)=>(a+to[i])*.5);
    cylinder(c,x,y,z,r2,r1,len,q.setFromUnitVectors(new T.Vector3(0,1,0),dir.normalize()),n);
  };
  function panel(c,x,y,z,w,h,d,b=4,r){
    const g=rounded(w,d,h,b,Math.min(b*.45,3)).rotateX(half);
    put(g,c,x,y,z,r);
  }
  function mesh(name){
    const g=new T.BufferGeometry();
    for(const [key,values] of [['position',pos],['normal',nrm],['color',rgb]]){
      g.setAttribute(key,new T.Float32BufferAttribute(values,3));
    }
    g.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));
    g.setIndex(indices);g.computeBoundingBox();g.computeBoundingSphere();
    const m=new T.Mesh(g,supplySurface());
    m.name=name;m.castShadow=true;m.receiveShadow=true;
    return m;
  }
  // Print on both faces. Curved labels follow the tapered bottle / bucket
  // instead of a flat panel intersecting the sides when seen edge-on.
  function print(tile,y,z,w,h){
    for(const sign of [-1,1])put(new T.PlaneGeometry(w,h),0xffffff,0,y,sign*z,sign>0?null:[0,Math.PI],tile);
  }
  function wrap(tile,top,bottom,y,height,arc){
    for(const a of [0,Math.PI]){
      const band=new T.CylinderGeometry(top,bottom,height,20,1,true,a-arc/2,arc);
      put(band,0xffffff,0,y,0,null,tile);
    }
  }
  return {put,box,ball,cylinder,ring,line,panel,mesh,print,wrap};
}
// Turn the scales out of the skin. Each one has a slightly concave top,
// a darker underneath and a broad pink base blending to a pale green tip.
function bract(art,angle,root,radial,height,flare,width,bend,crown=false){
  const parts=10,rings=8,tints=[];
  const rose=new T.Color(0xe0165f),pink=new T.Color(0xff4b92);
  const gold=new T.Color(0xffdfa3),tip=new T.Color(crown?0xcce550:0xd4e94d);
  const leaf=patch(parts,rings,(u,t)=>{
    const a=tau*(u-.5),c=Math.cos(a),s=Math.sin(a);
    const k=(.70+.62*Math.sin(Math.PI*t))*Math.pow(1-t,.55);
    const x=width*k*s+bend*t*t;
    const center=radial+flare*Math.sin(t*1.63)-t*t*height*(crown?.12:.17)-11*(1-t)**3;
    const z=center+(c*(1.1+4.7*(1-t))+Math.abs(s)**1.8*3.8)*k;
    const y=root+height*t-3*k*s*s;
    const col=rose.clone().lerp(pink,Math.min(1,t*3));
    col.lerp(gold,T.MathUtils.smoothstep(t,crown?.28:.39,.85));
    col.lerp(tip,T.MathUtils.smoothstep(t,.68,1));
    tints.push(col.r,col.g,col.b);
    return [x,y,z,(.97+.06*c)*(.96+.12*t)];
  },true);
  leaf.setAttribute('color',new T.Float32BufferAttribute(tints,3));
  art.put(leaf,0xffffff,0,0,0,[0,angle]);
}
function pitaya(art){
  const outline=[[-63,0,.72],[-61,17,.74],[-55,29,.81],[-48,39,.84],[-34,49,.9],[-16,55],
    [0,55.7],[17,52],[31,45],[44,35],[51,23,.95],[55,11,.72],[55,0,.64]];
  art.put(turned(outline,28,([x,y,z,t,u],a)=>{
    const k=1+.017*Math.cos(5*a+y*.035)+.011*Math.sin(3*a-y*.05);
    return [x*k,y,z*k*.97,t,u,(y+63)/118];
  }),0xffffff,0,0,0,null,17);
  // root height, base radius, length, curl, width, number of scales
  for(const [y,r,h,c,w,n,offset] of [
    [-54,30,24,20,12,4,.31],[-43,42,37,19,17,5,1.08],
    [-15,50,43,17,21,5,.4],[10,44,54,16,22,5,1.11],[33,27,52,16,19,4,.1]
  ])for(let i=0;i<n;i++){
    const a=i*tau/n+offset,shift=Math.cos(3.2*a+y)*2;
    bract(art,a,y+shift,r,h+shift*1.65,c+shift,w,Math.sin(4*a)*8,y>0);
  }
  for(let i=0;i<3;i++)bract(art,i*tau/3+.55,42,6,55-i*4,13,14,4,true);
  art.put(turned([[-64,0],[-64,4],[-63,7],[-61,8]],12),0xa64a2a);
}
function coconutJar(art,opened=false){
  const {put,cylinder,wrap}=art;
  put(turned([[-52,0],[-52,38,.67],[-51,42,.8],[-48,44,.94],[-45,44.6],
    [-40,44.6,.93],[24,44.6],[29,44.6,.87],[34,43,.66],[36,40,.58],[37,37,.8],[37,0]],36),0x9bb1bf);
  put(turned([[-51,41,.85],[-49,44.4],[-47,44.6],[-46,44.6,.86]],32),0xd6e4e9);
  wrap(1,45.2,45.2,-10,63,1.73);
  if(!opened){
    ridgedCap(art,43.5,46.7,20,0x191827,44);
    cylinder(0xfaf6ee,0,53.55,0,44,44.5,.7,null,48);
    put(new T.CircleGeometry(43.8,48),0xffffff,0,54.15,0,[-half],0);
  }else{
    // The lid has come off. Recess the dark contents under a screw lip.
    cylinder(0x362933,0,37.3,0,37,37,.8,null,28);
    put(turned([[34,41],[36,42],[37,40],[39,40],[40,42],[42,41],[42,37],[37,36,.5]],28),0xd9e5ee);
  }
}
function bao(art){
  const section=[[-40,0,1],[-40,39,.8],[-38,48,.9],[-33,55,.93],[-22,61],[-10,63],
    [3,60],[14,54],[23,45],[31,34],[37,23],[40,15],[38,10],[33,7],[31,3],[31,0]];
  const dough=turned(section,90,([x,y,z,l,u,v],a,j)=>{
    const pinch=T.MathUtils.smoothstep(j,4,12);
    const q=a+pinch*.74+.028*Math.sin(a*3+.4);
    const crease=(.5+.5*Math.cos(q*9))**2;
    const expand=1+pinch*(.062-.34*crease)+.022*Math.sin(3*a+v);
    const height=y+pinch*(1.8*Math.sin(a*4)-4.8*crease);
    return [x*expand,height,z*expand*.986,l*(1-.36*pinch*crease)*(j>12?.72:1),.25+.48*u,.18+v*.55];
  });
  art.put(dough,0xfffcf2,0,0,0,null,7);
  art.put(rounded(94,1.4,95,7,.4),0xfff9e8,0,-40,0,[0,.18]);
}

function shortcake(art){
  const {put,ball,line}=art;
  // Shape is drawn in XY, then turned so the narrow end faces -Z.
  const slice=(color,y,depth,halfWidth)=>{
    const w=halfWidth,s=new T.Shape();
    s.moveTo(-w,-46);s.lineTo(-2,66);s.quadraticCurveTo(0,69,2,66);
    s.lineTo(w,-46);s.quadraticCurveTo(0,-68,-w,-46);
    const g=new T.ExtrudeGeometry(s,{depth:depth-1.4,bevelThickness:.7,bevelSize:.6,
      bevelSegments:1,curveSegments:8});
    put(g,color,0,y+.7,0,[-half]);
  };
  slice(0xe49746,-42,9,47.6);
  slice(0x571c14,-33,16,48.3);
  slice(0xffefd5,-17,7,48);
  slice(0x53121b,-10,15,48.4);
  slice(0x86212c,5,3.5,48.1);
  slice(0xfff9e9,8.5,13,49);
  // The crumb coat follows the arc across the back only. Leave the cut
  // sides clear so both chocolate layers are readable on the moving belt.
  const coat=patch(18,1,(u,v)=>[99*(u-.5),-33+54*v,58.8-11.25*(u*2-1)**2,.8+.22*v]);
  put(coat,0xffdbb7,0,0,0,null,11);
  for(let i=0;i<32;i++){
    const x=42*Math.sin(i*1.7),z=59.25-11.25*(x/49)**2;
    art.box(i%4?0x3f1819:0x70230f,x,-29+46*((i*.61)%1),z,2.6,6+(i%4),1.8,[0,x*.007,i]);
  }
  const cream=[[-1,0],[-1,8],[2,9],[6,7.5],[9,5],[11,3],[13,.1]];
  for(let i=-3;i<=3;i++){
    const g=turned(cream,12,([x,y,z,t],a)=>{
      const k=1+.17*Math.cos(a*6);
      const q=.064*y;
      return [(x*Math.cos(q)+z*Math.sin(q))*k+y*y*.016,y,(z*Math.cos(q)-x*Math.sin(q))*k,t];
    });
    put(g,0xfffcf3,i*12.75,21.5,45-8*(i/3)**2);
  }
  put(turned([[-19,0],[-17,11],[-12,17],[-4,19],[3,18],[11,14],[17,8],[20,0]],18),
    0xe21535,0,37,6,[.28,0,-.26]);
  for(let i=0;i<21;i++){
    const a=i*2.4,y=25+(i%7)*4.65,w=19*Math.sqrt(1-((y-34)/20)**2);
    ball(0xffcc6b,(y-37)*.2+Math.sin(a)*w,y,6+(y-37)*.22+Math.cos(a)*w,1,1.45,1,null,6);
  }
  for(let i=0;i<5;i++){
    const a=i*tau/5;
    line(0x57921d,[3,54,10],[4+Math.cos(a)*12,53+Math.sin(a)*3,10+Math.sin(a)*11],3.2,.4,6);
  }
  for(const d of [-1,1]){
    const v=[-20+d*5,21,19+d*2],end=[-33+d*4,50+d*5,20+d*3];
    line(0x56211a,v,end,3.3,3,9);
    for(let j=1;j<5;j++){
      const p=t=>v.map((x,k)=>x+(end[k]-x)*t);
      line(0xf6d1a0,p(j*.2-.042),p(j*.2),3.46,3.46,8);
    }
  }
}
function drumstick(art){
  const leg=[[-64,0],[-62,10],[-55,13],[-40,15],[-31,21],[-20,29],[-5,37],[14,44],
    [30,45],[46,42],[59,34],[70,26],[76,14],[79,0]];
  const g=turned(leg,32,([x,y,z,t,u,v],a,j)=>{
    const k=1+.044*Math.sin(3*a+j*.57)+.037*Math.cos(5*a-j*.2);
    const bump=1.4*Math.sin(a*9-j*.4)+.8*Math.cos(7*a+j*3.2);
    return [x*k+y*.125,y+bump,z*.94*k+3*Math.sin(v*6),t*(1.15+.11*Math.cos(a*5)),u,.09+v*.8];
  });
  art.put(g,0xfff7cd,0,0,0,null,9);
  // Skin uses its own unwrap. Keep the exposed bone ivory.
  art.cylinder(0xffedca,-7,-64,0,10,9,30);
  for(const s of [-1,1])art.ball(0xfff3d7,-7+s*7,-79,0,10,9,11,[0,0,s*.3],12);
}
function fries(art){
  // Open folded scoop. Its front has a deep thumb cutout, the back
  // rises above the shoulders. Print follows the bow in the paper.
  const rim=(i,v,offset=0)=>{
    const [X,Z]=corner(i,6,41+v*20,19+v*14,7);
    const x=X*(1-offset*.014),k=1-(X/(41+20*v))**2;
    const z=Z*(1-offset*.035)+Math.sign(Z)*k*4;
    const cut=Z>0?-23:9;
    return [x,-79+v*(99+cut*k),z];
  };
  const path=[[0,0,.68],[.05,0,.93],[.87,0,1],[1,0,1],[1,1,1],[.89,1,.92],[.1,1,.44]];
  const paperWall=patch(28,path.length-1,(u,v,i,j)=>{
    const [t,offset,shade]=path[j];return [...rim(i,t,offset),shade];
  },true);
  art.put(paperWall,0xf21429);
  art.put(rounded(82,2,38,6,.6),0xc11423,0,-78,0);
  for(const s of [-1,1]){
    const crest=patch(14,7,(u,v)=>{
      const x=59*(u-.5),y=-72+v*59;
      const e=y+79;
      const t=e/(s>0?76:108);
      const k=1-(x/(41+20*t))**2;
      const c=e/(99+(s>0?-23:9)*k);
      return [x,y,19.66+c*14+k*4,.91+v*.09];
    });
    art.put(crest,0xffffff,0,0,0,s<0?[0,Math.PI]:null,12);
  }
  // Three rows, with different widths, bends, tip colours and salt.
  for(let row=-1;row<=1;row++)for(let col=0;col<8;col++){
    const n=col+8*(row+1),l=col-3.5;
    const h=87+11*Math.sin(n*1.73)+9*Math.cos(n*3.72)-row*9;
    const w=10.4+1.6*Math.cos(n*2.2),potato=rounded(w,h,w*.94,1.9,1.35,2);
    const p=potato.attributes.position,ao=potato.attributes.tone;
    for(let i=0;i<p.count;i++){
      const t=p.getY(i)/h+.5;
      p.setX(i,p.getX(i)+1.42*Math.sin(t*Math.PI)*Math.cos(n*4));
      ao.setX(i,ao.getX(i)*(.42+.72*T.MathUtils.smoothstep(t,.06,.86)));
    }
    const a=-l*.119+.09*Math.sin(n*3.78),lean=row*.145+Math.sin(n)*.07;
    const c=[0xffedbd,0xffffd2,0xffefc3,0xfffed6,0xffedbb][n%5];
    art.put(potato,c,l*15.8,-13+h*.46,row*18,[lean,n*.41,a],13);
  }
}
function bucket(art){
  const {put,cylinder,wrap,ring}=art;
  // A shallow paper tub, not a sealed cylinder. The upper rim curls
  // over the liner and contact darkening remains underneath each piece.
  put(turned([[-51,0],[-51,67,.55],[-49,69,.72],[-46,69.5],[-9,77],[3,79],[5,79]],36),0xed0a22);
  put(turned([[5,79],[4,76],[-4,75,.9],[-34,69,.57],[-38,65,.44],[-38,0,.32]],36),paper);
  wrap(12,79.3,70.3,-22,46,.71);
  ring(paper,0,4,0,78.4,3.1,[half],tau,36);
  ring(paper,0,-50,0,68,1.8,[half],tau,36);
  cylinder(0xc77a35,0,-19,0,72,71,2,null,28);
  const nugget=(x,y,z,w,h,d,ang,tile)=>{
    const section=[[-1,0],[-.93,.52],[-.72,.8],[-.41,.95],[-.1,1],[.21,.94],[.53,.81],[.74,.67],[.93,.42],[1,0]];
    const g=turned(section,19,([X,Y,Z,t,u,v],a,j)=>{
      const lump=1+.105*Math.cos(4*a+j*.9)+.047*Math.sin(6*a+2*j)+.036*Math.cos(8*a-j*.6);
      return [X*w*lump,h*Y+1.6*Math.sin(a*3),Z*d*lump,t*(.75+.39*v),u,v];
    });
    put(g,0xffedab,x,y,z,[.05,ang,-.33],tile);
  };
  for(let i=0;i<6;i++)nugget(Math.sin(i*1.048)*45,-2+7*Math.sin(i*2),Math.cos(i*1.048)*45,25,24,26,i,6);
  nugget(-5,19,-6,29,45,30,.93,9);
  nugget(35,20,10,20,22,23,.4,6);
}

// Sports bottle with a moulded foot, waisted sleeve, translucent-colour
// shoulder and a stepped push nozzle. The print follows the waist itself.
function flask(art,small){
  const {put,cylinder}=art,ink=small?4:3;
  const foot=small?0xe85b06:0x0874db,water=small?0xff941b:0x41dfed;
  const mid=small?0xff7d10:0x31b5fb,light=small?0xfff5df:0xe8ffff;
  const shape=[[-91,0,.88],[-92,22],[-94,27],[-94,32],[ -92.5,35],[ -89,36],
    [-87,36],[-85.5,35.2],[-84.5,34.2],[-83,34.6],[-81.6,35.4],
    [-79,35.4],[-72,35],[-64,34],[-47,31.8],[-34,30.3],
    [-20,29.5],[-7,29.4],[8,30.3],[24,32.3],[38,34.6],[48,35.6],
    [53,35.6],[57,35],[63,31.6],[67,26],[70,18],[71,13],[71,0]];
  const dye=[water,water,water,water,water,water,water,water,foot,foot,foot,
    foot,foot,mid,light,0xffffff,0xffffff,0xffffff,0xffffff,0xffffff,0xffffff,
    light,water,water,water,water,water,water,water];
  const cols=40;
  const skin=turned(shape,cols);
  const color=new T.Color(),inkValues=[];
  for(const c of dye){
    color.setHex(c);
    for(let i=0;i<=cols;i++)inkValues.push(color.r,color.g,color.b);
  }
  skin.setAttribute('color',new T.Float32BufferAttribute(inkValues,3));
  put(skin,0xffffff);
  const label=patch(24,7,(u,v,i,j)=>{
    const [y,r]=shape[j+14],a=(u-.5)*2.38;
    return [(r+.32)*Math.sin(a),y,(r+.32)*Math.cos(a),1,u,(y+47)/95];
  });
  put(label,0xffffff,0,0,0,null,ink);
  put(turned([[69,12],[70,16],[71,16],[72,15],[72,13],[73,12],[74,12],[75,13],
    [81,13],[82,11],[83,7],[90,6.8],[91,7.4],[93,7.4],[94,6],[94,3.4],[91,3.2]],20),0xfffdf7);
  cylinder(0x7b96a9,0,91,0,3.5,3.2,1);
}
function bamboo(art){
  const {put,cylinder}=art;
  // Hollow all the way through. Two dark rims read clearly in the sights.
  const profile=[[-145,13,.6],[-145.1,16.6,.9],[-144,17.2],[-138,17.1],
    [-96,16.5],[-38,15.9],[19,15.4],[73,14.8],[122,14.2],[140,14],[144,14],
    [145,13.5],[145,10.3],[143,10.2,.4],[130,10,.09],[0,10,.05],[-126,11.6,.09],[-143,13,.44],[-145,13,.6]];
  put(turned(profile,26),0xffffbc,0,0,0,null,10);
  for(const y of [-135,-64,21,86,140]){
    const r=15.45-y*.011;
    const node=turned([[-3,r-.8,.64],[-2,r+1,.8],[-1,r+1.7],[.8,r+1.6],[1.7,r+.8],[2.2,r-.6]],20);
    put(node,0xffeab3,0,y,0);
    cylinder(0x898331,0,y-2.2,0,r+.95,r+.32,1,null,20);
  }
  for(const y of [-94,53,116]){
    const r=15.55-y*.011;
    const turns=6;
    const thread=Array.from({length:turns*8+1},(_,i)=>{
      const a=i*Math.PI/4;
      return [(r+.65)*Math.sin(a),y+(i/8-turns/2)*1.68,(r+.65)*Math.cos(a)];
    });
    put(trace(thread,1,turns*12,5),0xefd9ac);
    cylinder(0xcb8157,0,y,0,r+.66,r+.8,9.5,null,20);
    cylinder(0xb04932,0,y+4,0,r+1.52,r+1.54,1.6,null,18);
  }
}
function answerKey({put}){
  // Slight paper camber. Fill the small border with the same ivory stock.
  const page=(u,v)=>[115*(u-.5),184*(v-.5),3.2*(u-.5)**2+4*Math.max(0,u+v-1.54)**2+.5*Math.sin(v*4)];
  put(patch(10,16,page),0xffffff,0,0,0,null,5);
  put(patch(10,16,(u,v)=>page(1-u,v)),0xfffdf3,0,0,-.45);
}
function radio(art){
  // Single hand-set. Only the red cap moves, never the pupils' grip.
  const {panel,cylinder,put}=art;
  panel(0x121315,0,0,-10,71,123,19,5.6);
  panel(0x08090a,0,0,0,70.4,122.4,3,5.4);
  panel(0x191a1c,0,0,10,71,123,19,5.6);
  put(turned([[58,0],[59,8],[61.5,8],[64,7],[68,6.3],[68,0]],16),0x34373a);
  put(turned([[67,0],[67,5.4],[71,5.4],[72.5,4.1],[115,4.1],[116,3.2],
    [152,3.2],[152,4.1],[156,4.1],[157.3,3],[157.3,0]],14),0x999b9b);
  cylinder(0x666a70,0,114.5,0,4.6,4.6,2.6,null,14);
  put(turned([[18,0],[18,20],[20.8,20],[22.6,18.9],[22.6,16.2],
    [21,15.3],[21,0]],28),0x0b0c0e,0,28,0,[half]);
  const remote=art.mesh('drone-body'),button=painter();
  button.put(turned([[.6,0],[.6,15],[6.7,15],[8.3,14.3],
    [9.3,12.9],[10.1,7],[10.35,0]],28),0xf12e25,0,28,0,[half]);
  const cap=button.mesh('drone-button');
  cap.position.z=.0195;
  remote.add(cap);
  return remote;
}

const builders={
  dragonFruit:pitaya,
  coconutPowder:coconutJar,
  steamedBun:bao,
  cakeSlice:shortcake,drumstick:drumstick,fries:fries,friedChicken:bucket,
  invisibility:art=>flask(art,false),
  shrink:art=>flask(art,true),
  fakeBell:pocketBell,
  blowpipe:bamboo,
  tongs(art){
    for(const side of [-1,1])clawArm(art,side);
    clawAxle(art);
  },
  drone:radio,
  examKey:answerKey
};
const templates=new Map();
export function handSupply(kind){
  if(kind!=='tongs')return supplyModel(kind);
  const item=clawSight();
  item.name='supply-tongs';
  item.userData.supply=kind;
  return item;
}
export function supplyModel(kind){
  if(!Object.hasOwn(builders,kind))throw new RangeError('Unknown supply '+kind);
  if(!templates.has(kind)){
    let body;
    if(kind==='fakeBell')body=pocketBell();
    else if(kind==='drone')body=radio(painter());
    else {
      const art=painter();
      builders[kind](art);
      body=art.mesh(kind+'-body');
      // Keep a 148 mm rim clear of the drawer when the tub lies on its side.
      if(kind==='friedChicken')body.geometry.scale(.91,.91,.91);
    }
    const root=new T.Group();root.name='supply-'+kind;root.userData.supply=kind;
    root.add(body);
    templates.set(kind,requireModelBudget(root,kind));
  }
  return templates.get(kind).clone();
}
// Independent props share the same blade geometry. Keep the cabin, gear
// and electronics in a single draw, including the two-part deck inlay.
export function flightBody(){
  const art=painter(),{put,box,line,cylinder}=art;
  const hull=0xf9fcff;
  put(rounded(100,69,246,39,16,6),hull,0,0,0);
  put(rounded(100.4,2.2,246.2,39,1,4),0xcbd7e6,0,-8,0);
  put(rounded(74,4,205,30,1.3,6),0x123d97,0,35.3,4);
  for(const s of [-1,1]){
    // Two channels on the rear of the upper shell.
    const seam=[[8,-19],[9,-48],[13,-71],[18,-86],[28,-86],[35,-80],[37,-66],[37,-28]];
    put(trace(seam.map(([x,z])=>[s*x,37.8,z]),1.25,12,6),0xb8ddff);
    // Skids and slanted grounding struts.
    const feet=[[-75,-42],[-65,-49],[-45,-50],[45,-50],[65,-49],[75,-42]];
    put(trace(feet.map(([z,y])=>[s*39,y,z]),3.4,12,8),ice);
    for(const z of [-52,52])line(ice,[32*s,-28,z],[39*s,-49,z],6,4.5,8);
  }
  cylinder(0xf1112c,0,38.1,6,29.7,29.7,2,null,14);
  box(0xffffff,0,39.7,6,14,1.6,45);
  for(const s of [-1,1])box(0xffffff,s*14.7,39.7,6,15.4,1.6,14);
  const model=new T.Group();model.name='campus-rescue-drone';
  const rotor=painter();
  const vane=new T.Shape();
  vane.moveTo(-1,-6);vane.lineTo(47,-7);vane.quadraticCurveTo(65,-6,70,-1);
  vane.lineTo(68,7);vane.lineTo(32,10);vane.lineTo(12,7);vane.lineTo(-1,4);vane.closePath();
  for(const s of [-1,1]){
    const blade=new T.ExtrudeGeometry(vane,{depth:2,bevelEnabled:false,curveSegments:3});
    blade.translate(0,0,-1).rotateX(half+.1).rotateY(s===1?0:Math.PI);
    rotor.put(blade,hull);
  }
  rotor.cylinder(ice,0,-2,0,8,7.5,9);
  rotor.ball(hull,0,3,0,8.2,4.2,8.2);
  const blade=rotor.mesh('rotor');
  for(const x of [-1,1])for(const z of [-1,1]){
    const X=x*144,Z=z*104;
    const direction=new T.Vector3(X-23*x,20,Z-32*z);
    const arm=rounded(29,direction.length(),22,9,5);
    arm.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),direction.normalize()));
    put(arm,hull,(X+23*x)/2,0,(Z+32*z)/2);
    const motor=turned([[-17,0],[-17,13,.72],[-13,17,.91],[-4,18],[10,18],[14,15],[14,6],[19,6],[19,0]],14);
    put(motor,hull,X,11,Z);
    cylinder(0xd5e2f1,X,21,Z,18.15,18.15,1.5,null,14);
    const spin=blade.clone();spin.position.set(X*.001,.035,Z*.001);
    spin.userData.sign=x*z;spin.rotation.y=x*.74+z*.57;
    model.add(spin);
  }
  model.add(art.mesh('hull'));
  return requireModelBudget(model,model.name);
}
export function dartModel(){
  const art=painter();
  // A small rubber dart. The head points along the same +Z as the ray.
  art.cylinder(0xf3ce6c,0,0,0,5,5,143,[half],10);
  art.put(turned([[65,4.8],[67,7],[76,8],[79,13],[81,13],[83,12],[82,7],[81,0]],12),0xe44b2d,0,0,0,[half]);
  for(let i=0;i<3;i++){
    const fin=new T.Shape();
    fin.moveTo(2,-34);fin.lineTo(12,-54);fin.lineTo(12,-71);fin.lineTo(2,-67);fin.closePath();
    const vane=new T.ExtrudeGeometry(fin,{depth:1.5,bevelEnabled:false});
    art.put(vane,i===0?0xec6639:paper,0,0,0,[half,0,i*tau/3]);
  }
  return art.mesh('rubber-tip');
}

const scraps=new Map();
// Remains share their full item's print, surface colours and scale. Model
// actual empty containers: no intact food visible through an open bin.
function pitayaRind(art){
  const section=[[-17,0,.65],[-17,21,.73],[-14,31,.86],[-6,43],[6,53],[19,56],
    [21,55],[21,52],[18,50],[7,47],[-3,38,.92],[-10,26,.84],[-11,0,.8]];
  const dyes=[];
  const rind=turned(section,48,([x,y,z,t,u,v],a,j)=>{
    const edge=Math.min(1,Math.max(0,(y+7)/26));
    const fold=.86+.14*Math.cos(3*a+.34);
    const flap=Math.cos(5*a+.67);
    const radial=1+edge*.07*flap;
    const dye=new T.Color(j<=5?0xed1b60:j<=7?0xff5996:j===8?0xffadbe:0xffecdc);
    dyes.push(dye.r,dye.g,dye.b);
    return [x*radial,y+(edge*flap*5+edge*12*(fold-1)),z*radial*1.13,t,u,v];
  });
  rind.setAttribute('color',new T.Float32BufferAttribute(dyes,3));
  art.put(rind,0xffffff,0,0,0,[half]);
  for(let i=0;i<6;i++){
    const a=tau*i/6+.25,r=32+6*Math.cos(a);
    const leaf=turned([[-12,1],[-3,9],[10,9],[20,6],[31,0]],9,([x,y,z],theta,j)=>{
      const d=r+Math.sin(.048*(y+12))*34+z*.4;
      return [Math.sin(a)*d+x*Math.cos(a),-Math.cos(a)*d*1.1+x*Math.sin(a),y*.5-8+z*.26];
    });
    const color=[];
    for(let i=0;i<leaf.attributes.position.count;i++){
      const f=Math.floor(i/10)/4,c=new T.Color(0xff336f).lerp(new T.Color(0xd2de4a),f*f);
      color.push(c.r,c.g,c.b);
    }
    leaf.setAttribute('color',new T.Float32BufferAttribute(color,3));art.put(leaf,0xffffff);
  }
  for(let i=0;i<14;i++){
    const a=i*2.4,r=5+Math.sqrt(i)*5;
    art.ball(0x34252c,r*Math.cos(a),r*1.1*Math.sin(a),-10.6+r/24,1.25,2.2,.77,[0,0,a+.44],7);
  }
}
export function supplyWaste(dish){
  if(!scraps.has(dish)){
    const art=painter();
    if(dish==='dragonFruit')pitayaRind(art);
    else coconutJar(art,true);
    scraps.set(dish,requireModelBudget(art.mesh(dish+'-remains'),dish+'-remains'));
  }
  return scraps.get(dish).clone();
}

// The proxy and replacement use the same parent frame. Apply a grip
// offset in object space; never rescale or rotate any player's wrist.
const holdHeight={
  dragonFruit:.017,coconutPowder:.012,cakeSlice:.01,steamedBun:.01,
  drumstick:.047,tongs:.057,blowpipe:.038,fries:.023,friedChicken:.012,
  fakeBell:.014,examKey:.031,invisibility:.012,shrink:.012
};
// The index pad is the closest point to the cap in this particular 317
// pose. Use the skinned pad, not the index knuckle or the end of its bone.
// Work in the housing frame so movement, drawer travel and crouch carry
// both hands together. Never scale the wrist along with an enlarged prop.
const pressTurn=new T.Quaternion().setFromEuler(new T.Euler(-.137,-.34,.55,'ZXY'));
const pad=new T.Vector3(-.0628943,.13077786,-.07959885);
const reach=new T.Vector3(),turn=new T.Quaternion(),target=new T.Vector3();
const pressPose={curl:.75,fingers:{Index:.0375,Thumb:.36}};
function touchButton(prop,button,free,phase){
  const hand=free?.group;
  if(hand?.userData.viewHand!==317||!button||!prop.visible||!hand.visible||!hand.parent.visible)return;
  const beat=Math.min(phase,1-phase);
  const amount=T.MathUtils.smoothstep(beat,0,.105);
  if(!amount)return;
  const pocket=prop.userData.supply==='fakeBell';
  if(pocket){
    const mount=button.parent;
    const surface=mount.position.z+(button.position.x+button.scale.y/2)*mount.scale.x;
    target.set(.011,-.004,surface);
  }else target.set(.007,.025,button.position.z+.01035);
  target.multiply(prop.scale);
  // Curl in from the free side before moving along the normal. A direct
  // interpolation from the planted crawl hand crosses the housing.
  const hover=1-T.MathUtils.smoothstep(beat,.047,.15);
  target.x+=.119*hover;
  target.z+=.00045+.069*hover;
  target.applyQuaternion(prop.quaternion).add(prop.position);
  turn.copy(prop.quaternion).multiply(pressTurn);
  reach.copy(pad).multiply(hand.scale).applyQuaternion(turn);
  hand.position.lerp(target.sub(reach),amount);
  hand.quaternion.slerp(turn,amount);
  free.pose(pressPose,amount);
  hand.updateMatrix();
}
export function presentSupply(prop,proxy,state,local,hand,free){
  prop.visible=proxy.visible;proxy.visible=false;
  if(!prop.visible)return;
  prop.quaternion.copy(proxy.quaternion);
  prop.position.copy(proxy.position);
  const k=prop.userData.supply,amount=state.holding?T.MathUtils.clamp(state.progress||0,0,1):0;
  // Move the button in its housing. The housing never slides through the palm
  // while a press is held, interrupted or completed.
  let button;
  if(k==='fakeBell'||k==='drone'){
    // The finger lands first, then depresses the button, releases and lifts.
    const travel=T.MathUtils.clamp(Math.min(amount,1-amount)-.10,0,.26);
    if(k==='fakeBell')button=pressBell(prop,travel);
    else {
      button=prop.getObjectByName('drone-button');
      button.position.z=.0195-.0058*T.MathUtils.smoothstep(travel,.06,.15);
    }
  }
  if(local&&fitHandItem(prop,hand,k)){
    if(button)touchButton(prop,button,free,amount);
    return;
  }
  const scale=proxy.scale.x;
  prop.scale.setScalar(scale);
  if(holdHeight[k])prop.translateY(holdHeight[k]*scale);
  if(k==='drone'){
    prop.rotateY(Math.PI);
    prop.translateX(-.018*scale);
    prop.translateY(.017*scale);
    prop.translateZ(-.020*scale);
    prop.rotateY(-.18);
  }else if(k==='dragonFruit'){
    prop.rotateZ(.28);
    prop.translateY(.018*scale);
    prop.translateZ(.009*scale);
  }else if(k==='fries'||k==='coconutPowder'){
    prop.translateX(.013*scale);prop.translateZ(.019*scale);
  }else if(k==='blowpipe'){
    prop.translateX(.008*scale);prop.translateY(.014*scale);
  }
  else if(k==='invisibility'||k==='shrink'){
    prop.rotateY(Math.PI);
    prop.translateX(-.013*scale);prop.translateZ(-.015*scale);
  }
  else if(k==='examKey'&&local){
    prop.rotateX(-.09-.27*T.MathUtils.smoothstep(amount,0,.21));
  }
  prop.updateMatrix();
}

// The jaw and the opposite handle are one moving part. Offset only the
// overlapping steel near the axle, never the two grips or two tips.
export const TONG_HANDLE=Object.freeze({x:.061,y:-.106,angle:.146,radius:.014});
function clawArm({put},side,held=false){
  const jaw=0x246009,stem=0x266608;
  const s=side;
  const tips=[[0,0,s*4],[s*29,4,s*2],[s*55,13,0],[s*68,26,0],[s*69,41,0],[s*62,55,0],[s*54,65,0]];
  put(trace(tips,6.8,19),jaw);
  // Rounded outer face and the slightly flattened pad on the working end.
  put(turned([[-6,6.9],[-1,7.14],[5,7.1],[6.4,5.6],[6.4,0]],14),0x367308,s*54,65,0,[0,0,s*.66]);
  const path=held?[[0,0,s*4],[-s*24,-19,s*1.5],[-s*42,-39,0],[-s*53,-62,0],[-s*58,-87,0]]
    :[[0,0,s*4],[-s*27,-19,s*1.5],[-s*44,-39,0],[-s*56,-62,0],[-s*62,-87,0]];
  put(trace(path,8.5),stem);
  // Keep the entire contact zone cylindrical. The longer view sleeves
  // have room for all three curled fingers and the opposing thumb.
  const r=1000*TONG_HANDLE.radius;
  const grip=turned(held?[[-77,0,.55],[-76.5,10,.64],[-75,13,.8],[-73,r,.96],
    [-58,r],[-45,r],[-24,r],[0,r],[18,r],[25,r],[28,r+.25],[30,r+.3],
    [32,13.5],[32,10,.86],[31,8.3,.74],[28,7,.69],[28,0,.65]]:[[-37,0,.55],[-36.5,10,.64],[-35.4,13,.8],[-33,14.5,.96],
    [-30,14.8],[-26,14.5],[-12,13.9],[14,13.6],[25,13.95],[29,14.6],[31,14.5],
    [32,13.5],[32,10,.86],[31,8.3,.74],[28,7,.69],[28,0,.65]],18);
  const lever=held?TONG_HANDLE:{x:.067,y:-.106,angle:.206};
  put(grip,0xb21a16,-s*lever.x*1000,lever.y*1000,0,[0,0,-s*lever.angle]);
}
function clawAxle({put}){
  const hub=turned([[-16,0],[-16,6.8],[-15,8.6],[-12.3,9],[-12.3,16],[-11,18.1],
    [-9.6,18.5],[-7,18.4],[-6.3,17.5],[6.3,17.5],[7,18.4],[9.6,18.5],
    [11,18.1],[12.3,16],[12.3,9],[15,8.6],[16,6.8],[16,0]],22);
  put(hub,0x94be13,0,0,0,[half]);
}

// The two halves turn about a shared axle. The drawer and dropped item
// keep their single draw call. Both hands follow this one articulated tool.
// Shade along the curved steel and rubber, using local normals. Both
// handles still share the food atlas and follow the scene lighting.
function clawFinish(mesh){
  const {normal,color}=mesh.geometry.attributes;
  for(let i=0;i<normal.count;i++){
    const facing=normal.getZ(i),key=-.48*normal.getX(i)+.38*normal.getY(i)+.79*facing;
    const gloss=Math.pow(Math.max(0,key),8);
    const tone=.66+.45*Math.max(0,key)+.23*Math.max(0,facing);
    color.setXYZ(i,color.getX(i)*tone+.059*gloss,color.getY(i)*tone+.072*gloss,color.getZ(i)*tone+.02*gloss);
  }
  return mesh;
}
export function clawSight(){
  const root=new T.Group();
  for(const sign of [-1,1]){
    const part=painter();
    clawArm(part,sign,true);
    const arm=clawFinish(part.mesh('claw-arm'));
    arm.userData.sign=sign;
    root.add(arm);
  }
  const hub=painter();clawAxle(hub);root.add(clawFinish(hub.mesh('axle')));
  return requireModelBudget(root,'clawSight');
}

export function receiverBody(){
  const art=painter(),{put,cylinder,line}=art;
  const metal=0x373c41,bracket=0x262932,ceramic=0xfffefa;
  // Local +Z points into the room; the three stays converge at the horn.
  // Turn both sides of the shallow reflector so the back is also visible.
  const face=[[-47,0],[-46,44],[-42,77],[-33,112],[-21,154],[-1,204],
    [22,248],[40,275],[48,284],[55,285],[59,282],[60,278],
    [55,273],[34,244],[9,200],[-10,151],[-23,109],[-31,74],[-36,40],[-37,0]];
  put(turned(face,38),ceramic,0,0,0,[half]);
  cylinder(metal,0,0,-60,43,51,40,[half],20);
  cylinder(bracket,0,0,-123,26,24,96,[half],14);
  cylinder(metal,0,-1,-165,30,30,85,[0,0,half],14);
  cylinder(0x777c7f,0,-1,-165,17,17,92,[0,0,half],10);
  for(const x of [-1,1])for(const y of [-1,1]){
    const q=[x*59,y*62,-273];
    line(bracket,[x*29,-2,-165],q,9,7);
    cylinder(metal,q[0],q[1],-276,13,13,7,[half],10);
  }
  for(let i=0;i<3;i++){
    const a=(i+.25)*tau/3;
    const x=Math.sin(a),y=Math.cos(a);
    line(0xdbdeda,[x*247,y*247,29],[x*13,y*13,224],4.2,3.9);
    cylinder(0xabaeae,x*247,y*247,29,8,10,12,[half],10);
  }
  put(turned([[171,0],[171,29],[178,29],[193,17],[220,18],[222,24],
    [231,24],[235,20],[235,0]],16),ceramic,0,0,0,[half]);
  cylinder(metal,0,0,174,21,21,7,[half],16);
  const root=new T.Group();root.name='teacher-noise-radar';
  root.add(art.mesh('receiver'));
  const led=new T.Mesh(new T.CircleGeometry(.009,12),new T.MeshBasicMaterial({color:0x74cea9}));
  led.position.z=.2354;led.name='receiver-light';root.add(led);
  return requireModelBudget(root,root.name);
}
