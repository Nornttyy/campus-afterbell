import {BufferAttribute} from './vendor/three.module.js';

// Re-index the non-indexed stream produced by merging material buckets.
// Keep the first occurrence of each complete vertex, including all UV,
// normal and colour discontinuities. Neither triangle order nor winding
// changes. This happens at bake time, never during the frame loop.
export function shareBakedVertices(geometry){
  const {position,normal,uv,color}=geometry.attributes;
  const n=position.count;
  if(geometry.index||n<48)return;
  const p=position.array,normals=normal.array,u=uv.array,c=color.array,size=color.itemSize;
  const bits=new Uint32Array(p.buffer,p.byteOffset,p.length);
  const mask=(1<<Math.ceil(Math.log2(n*2)))-1;
  const lookup=new Uint32Array(mask+1),indices=new Uint32Array(n);
  let length=0;
  for(let i=0;i<n;i++){
    const a=i*3;
    let h=Math.imul(bits[a],73856093)^Math.imul(bits[a+1],19349663)^Math.imul(bits[a+2],83492791);
    h=(h^(h>>>16))&mask;
    while(lookup[h]){
      const j=lookup[h]-1,b=j*3;
      if(p[a]===p[b]&&p[a+1]===p[b+1]&&p[a+2]===p[b+2]&&
         normals[a]===normals[b]&&normals[a+1]===normals[b+1]&&normals[a+2]===normals[b+2]&&
         u[i*2]===u[j*2]&&u[i*2+1]===u[j*2+1]&&
         c[i*size]===c[j*size]&&c[i*size+1]===c[j*size+1]&&c[i*size+2]===c[j*size+2]&&
         (size===3||c[i*size+3]===c[j*size+3]))break;
      h=(h+1)&mask;
    }
    if(lookup[h])indices[i]=indices[lookup[h]-1];
    else{lookup[h]=i+1;indices[i]=length++;}
  }
  if(length>.9*n)return;
  for(const [key,attribute] of Object.entries(geometry.attributes)){
    const stride=attribute.itemSize,arr=attribute.array,packed=new Float32Array(length*stride);
    for(let i=0,next=0;i<n;i++){
      if(indices[i]!==next)continue;
      for(let k=0;k<stride;k++)packed[next*stride+k]=arr[i*stride+k];
      next++;
    }
    geometry.setAttribute(key,new BufferAttribute(packed,stride));
  }
  geometry.setIndex(new BufferAttribute(length<65535?new Uint16Array(indices):indices,1));
}
