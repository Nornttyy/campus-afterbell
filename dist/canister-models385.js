import * as T from './vendor/three.module.js';
import {mergeGeometries} from './vendor/addons/utils/BufferGeometryUtils.js';

// Local Y is the can axis. Preserve the grip origin and the drawer's +Z face.
// Profiles use millimetres until the shared mesh is baked into game units.
const TAU=Math.PI*2;
const templates=new Map();

function tint(geometry,colour){
  const rgb=new T.Color(colour),colors=new Float32Array(geometry.attributes.position.count*3);
  for(let i=0;i<colors.length;i+=3)rgb.toArray(colors,i);
  geometry.setAttribute('color',new T.BufferAttribute(colors,3));
  return geometry;
}

function turned(profile,segments=32){
  const path=profile.map(([r,y])=>new T.Vector2(r,y));
  const g=new T.LatheGeometry(path,segments,-Math.PI);
  const colors=profile.map(([, ,color=0xffffff])=>new T.Color(color));
  const rgb=new Float32Array(g.attributes.position.count*3);
  for(let i=0;i<rgb.length/3;i++)colors[i%profile.length].toArray(rgb,i*3);
  g.setAttribute('color',new T.BufferAttribute(rgb,3));
  return g;
}

function addParts(group,name,parts,material){
  // Batch by finish, keeping the wrap UVs and the darker recessed edges.
  for(const g of parts){
    if(!g.index)g.setIndex(Array.from({length:g.attributes.position.count},(_,i)=>i));
  }
  const combined=(parts.length===1?parts[0]:mergeGeometries(parts,false)).scale(.001,.001,.001);
  const mesh=new T.Mesh(combined,material);
  mesh.name=name;
  mesh.castShadow=mesh.receiveShadow=true;
  group.add(mesh);
}

function stencil(){
  if(typeof window==='undefined'||typeof document==='undefined')return null;
  const page=document.createElement('canvas');
  page.width=1024;page.height=512;
  const ctx=page.getContext('2d');
  ctx.fillStyle='#62501c';ctx.fillRect(0,0,page.width,page.height);
  ctx.fillStyle='#efe3b9';ctx.fillRect(0,357,page.width,104);
  ctx.fillStyle='#fff4cf';ctx.textAlign='center';ctx.textBaseline='middle';
  for(const x of [0,512,1024]){
    for(const [text,y,size] of [['M18',129,50],['SMOKE',183,51],['CA08-351',235,39]]){
      ctx.font='bold '+size+'px Arial, sans-serif';
      ctx.fillText(text,x,y);
    }
  }
  const map=new T.CanvasTexture(page);
  map.colorSpace=T.SRGBColorSpace;
  map.wrapS=T.RepeatWrapping;
  map.anisotropy=4;
  return map;
}

// The folded strap is one solid strip over the crown and down the side.
// Keep the ring and its lug connected even in the top-down drawer view.
function fittings(flash){
  const steel=flash?0x727e80:0x899099, edge=0x778189;
  const x=flash?-32:-24,y=flash?107:98;
  const parts=[
    turned([[0,81,0x353c41],[22,81,0x353c41],[22,85,0x465255],
      [19,87,steel],[17,89,0x657175],[17,y-4,0x586469],[15,y-2,steel],[0,y-2,steel]],24),
    tint(new T.TorusGeometry(17,2.4,8,32).translate(x,y,0),edge),
    tint(new T.CylinderGeometry(3.5,3.5,24,12).rotateX(Math.PI/2).translate(x+17,y,0),steel)
  ];
  // The upper hinge inset remains legible when the player looks into a drawer.
  for(const sign of [-1,1]){
    parts.push(tint(new T.CylinderGeometry(1.8,1.8,1,12).rotateX(Math.PI/2).translate(x+17,y,sign*12),0x465155));
  }
  const side=flash?52.2:46.2;
  const path=new T.Shape();
  path.moveTo(x+13,y+6);
  for(const [u,v] of [[19,y+6],[side-3,89],[side,77],[side,16],[side-4,16],
    [side-4,76],[side-7,86],[17,y+1],[x+13,y+1]])path.lineTo(u,v);
  path.closePath();
  const strap=new T.ExtrudeGeometry(path,{depth:15,bevelSize:1,bevelThickness:1,bevelSegments:2}).translate(0,0,-7.5);
  parts.push(tint(strap,steel));
  parts.push(tint(new T.BoxGeometry(20,10,16).translate(x+23,y-1,0),0x59646b));
  return parts;
}

function smoke(group){
  const olive=0x62501c;
  const shell=turned([
    [0,-81,0x483e1e],[37,-81,0x55441b],[40,-83.5,0x4f3c18],[43,-83.5,0x857237],[44,-81,0x786126],[43,-78,0x534319],
    [43,-74,olive],[43,-67,olive],[43,-66.8,0xeadfb3],[44,-33,0xefe3b9],
    [44,-32.8,olive],[44,-30,olive],[43,0,olive],[43,69,olive],
    [42.5,73,0x695721],[40,77,0x67521c],[34,81,0x59471b],[20,83,0x473916],[0,83,0x382f18]
  ],40);
  // Put the ink directly on the curved wall, with the same depth and normal.
  const print=stencil();
  if(print){
    const {uv,position,color}=shell.attributes;
    for(let i=0;i<uv.count;i++){
      const y=position.getY(i);
      uv.setY(i,(y+83.5)/166.5);
      const shade=y>73?.78:y<-77?.84:1;
      color.setXYZ(i,shade,shade,shade);
    }
  }
  addParts(group,'olive-enamel',[shell],new T.MeshStandardMaterial({map:print,vertexColors:true,roughness:.61,metalness:.08}));
  addParts(group,'folded-steel',fittings(false),metalFinish());
}

function metalFinish(){
  return new T.MeshStandardMaterial({vertexColors:true,metalness:.34,roughness:.43});
}

// Each opening has its own small patch of cylindrical wall. Matching perimeter
// points on adjacent patches prevent triangles spanning the hollow centre.
function ventedSleeve(){
  const segments=16,radius=45.2,arc=TAU/8;
  const positions=[],normals=[],colors=[],indices=[];
  const rims=[0x99ada4,0x99ada4,0xc2cec1,0x637371,0x20302f,0x394946].map(hex=>new T.Color(hex));
  for(let row=-1;row<=1;row++)for(let col=0;col<8;col++){
    const base=positions.length/3;
    for(let i=0;i<segments;i++){
      const phase=i*TAU/segments,x=Math.cos(phase),y=Math.sin(phase);
      const k=1/Math.max(Math.abs(x),Math.abs(y));
      const rings=[
        [k*x*arc/2,k*y*23,radius,0],
        [x*9.8/radius,y*9.8,radius,0],
        [x*8.3/radius,y*8.3,radius,0],
        [x*6.9/radius,y*6.9,radius-1.35,.95],
        [x*6.9/radius,y*6.9,41.5,Math.PI/2],
        [k*x*arc/2,k*y*23,41.5,Math.PI]
      ];
      for(const [j,[da,dy,r,tilt]] of rings.entries()){
        const angle=(col+.5)*arc+da,s=Math.sin(angle),c=Math.cos(angle);
        positions.push(s*r,row*46+dy,c*r);
        const d=Math.sin(tilt),out=Math.cos(tilt);
        normals.push(s*out-c*x*d,-y*d,c*out+s*x*d);
        colors.push(...rims[j].toArray());
      }
      const a=base+i*rings.length,b=base+((i+1)%segments)*rings.length;
      for(let j=0;j<rings.length-1;j++){
        indices.push(a+j,b+j,b+j+1,a+j,b+j+1,a+j+1);
      }
      // Close just the two end boundaries under the rims.
      const upper=row===1&&i>=2&&i<6,lower=row===-1&&i>=10&&i<14;
      if(upper||lower){
        const back=rings.length-1;
        indices.push(a+back,b+back,b,a+back,b,a);
      }
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  g.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(positions.length/3*2),2));
  g.setIndex(indices);
  return g;
}

function flash(group){
  const lip=[[0,68,0x394548],[45,68,0x48575a],[47,70,0x6b7879],[47,72,0x93a09e],[46.4,73,0x56625f],[46.4,74,0x394646],[47,75,0x869492],
    [47,81.8,0x75817f],[46,84,0x9ba5a1],[44,85,0x919d9a],[38,85,0x75817f],
    [36,83.5,0x566362],[0,83.5,0x596566]];
  const ends=[turned(lip),turned(lip).rotateX(Math.PI)];
  addParts(group,'perforated-sleeve',[ventedSleeve()],new T.MeshStandardMaterial({
    vertexColors:true,roughness:.49,metalness:.24
  }));
  const liner=tint(new T.CylinderGeometry(34,34,139,32),0x1d2c2e);
  addParts(group,'caps-and-liner',[liner,...ends,...fittings(true)],metalFinish());
}

export function canisterModel(kind){
  if(!templates.has(kind)){
    const group=new T.Group();
    group.name=kind==='flash'?'flash-perforated-canister':'smoke-canister';
    group.userData.throwableKind=kind;
    (kind==='flash'?flash:smoke)(group);
    group.userData.restRadius=new T.Box3().setFromObject(group,true).max.z;
    templates.set(kind,group);
  }
  return templates.get(kind).clone(true);
}
