import * as T from './vendor/three.module.js';
import {mergeGeometries} from './vendor/addons/utils/BufferGeometryUtils.js';

export function playgroundTrackRing(track,outerRadius,innerRadius){
 const positions=[],uv=[],index=[],samples=[];
 for(let half=0;half<2;half++)for(let i=0;i<=48;i++){const a=half*Math.PI+i/48*Math.PI;samples.push({a,z:half===0?track.straightHalf:-track.straightHalf});}
 for(const {a,z}of samples)for(const r of[outerRadius,innerRadius]){const x=track.cx+Math.cos(a)*r,zz=track.cz+z+Math.sin(a)*r;positions.push(x,0,zz);uv.push(x/.85,zz/.85);}
 for(let i=0;i<samples.length;i++){const a=i*2,b=((i+1)%samples.length)*2;index.push(a,a+1,b,b,a+1,b+1);}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(index);g.computeVertexNormals();return g;
}
export function playgroundField(track,radius){
 const position=[track.cx,0,track.cz],uv=[track.cx/1.6,track.cz/1.6],index=[];
 for(let half=0;half<2;half++)for(let i=0;i<=48;i++){
  const a=half*Math.PI+i/48*Math.PI,x=track.cx+Math.cos(a)*radius,z=track.cz+(half===0?track.straightHalf:-track.straightHalf)+Math.sin(a)*radius;
  position.push(x,0,z);uv.push(x/1.6,z/1.6);
 }
 const count=position.length/3-1;for(let i=0;i<count;i++)index.push(0,1+(i+1)%count,1+i);
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(position,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(index);g.computeVertexNormals();return g;
}

// Only the ground finish is shared with the teaching building. All triangles
// lie on one plane; its three material groups export as ordinary textured faces.
export function createWindowField(track,mat,finishes,assets,pitchHalf=track.straightHalf){
 const parts=[playgroundField(track,track.innerRadius-track.lineWidth/2)],rubber=[],paint=[];
 for(let i=0;i<=track.laneCount;i++){
  const radius=track.innerRadius+i*track.laneWidth,half=track.lineWidth/2;
  paint.push(playgroundTrackRing(track,radius+half,radius-half));
  if(i<track.laneCount)rubber.push(playgroundTrackRing(track,radius+track.laneWidth-half,radius+half));
 }
 const fieldW=track.innerRadius*1.45,fieldL=pitchHalf*2+track.innerRadius*1.05;
 const stripe=(x,z,width,length)=>new T.PlaneGeometry(width,length).rotateX(-Math.PI/2).translate(x,0,z);
 for(const side of [-1,1])paint.push(stripe(track.cx+side*fieldW/2,track.cz,.065,fieldL));
 for(const offset of [-1,0,1])paint.push(stripe(track.cx,track.cz+offset*fieldL/2,fieldW,.065));
 paint.push(new T.RingGeometry(1.36,1.42,64).rotateX(-Math.PI/2).translate(track.cx,0,track.cz));
 const aggregate=pieces=>{
  const geometry=mergeGeometries(pieces);
  for(const piece of pieces)piece.dispose();
  return geometry;
 };
 parts.push(aggregate(rubber),aggregate(paint));
 const geometry=mergeGeometries(parts,true);
 for(const piece of parts)piece.dispose();
 assets.add(geometry);
 const surface=new T.Mesh(geometry,[
  mat(finishes?.turf?'#eff3d2':'#70822f',{map:finishes?.turf,roughness:.95}),
  mat(finishes?.track?'#fff4f3':'#b25746',{map:finishes?.track,roughness:.9}),
  mat('#eee9d7',{roughness:.92,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1})
 ]);
 surface.name='window-track-and-grass';surface.receiveShadow=true;
 return surface;
}
