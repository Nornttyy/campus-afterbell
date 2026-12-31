// Floor-plane contacts shared by movement, sliding panels and hinged doors.
export function contactBox(x,z,yaw,halfWidth,halfDepth,back=0){
 const s=Math.sin(yaw),c=Math.cos(yaw);
 return {x:x-back*s,z:z-back*c,c,s,halfWidth,halfDepth,
  boundX:Math.abs(c)*halfWidth+Math.abs(s)*halfDepth,
  boundZ:Math.abs(s)*halfWidth+Math.abs(c)*halfDepth};
}

export function panelBox(x,z,dx,dz,thickness){
 return contactBox(x+dx/2,z+dz/2,Math.atan2(dx,dz),thickness,Math.hypot(dx,dz)/2);
}
// Signed separation from an oriented rectangle. Rounded corners let a
// circular body slide past the tip without blocking the adjacent aisle.
export function separation(box,x,z){
 const u=x-box.x,v=z-box.z;
 const a=Math.abs(u*box.c-v*box.s)-box.halfWidth,b=Math.abs(u*box.s+v*box.c)-box.halfDepth;
 return a>0&&b>0?Math.sqrt(a*a+b*b):Math.max(a,b);
}
export function contactClear(shapes,x,z,r,oldX,oldZ){
 for(const box of shapes){
  if(Math.abs(x-box.x)>=box.boundX+r||Math.abs(z-box.z)>=box.boundZ+r)continue;
  const gap=separation(box,x,z);
  // A moving leaf, a respawn or a correction may overlap the body.
  // Permit escaping or sliding along that surface, never moving deeper.
  if(gap<r-1e-8&&(oldX===undefined||gap<separation(box,oldX,oldZ)-1e-8))return false;
 }
 return true;
}

// The leading edge of a swinging panel moves a standing body by the
// shortest distance to the surface. Never relocate an embedded body.
export function pushOutside(box,x,z,r){
 const a=(x-box.x)*box.c-(z-box.z)*box.s;
 const b=(x-box.x)*box.s+(z-box.z)*box.c;
 const u=Math.sign(a)*Math.max(Math.abs(a)-box.halfWidth,0);
 const v=Math.sign(b)*Math.max(Math.abs(b)-box.halfDepth,0);
 const length=Math.hypot(u,v);
 if(length<1e-6)return null;
 const scale=(r+1e-5)/length-1;
 return {x:x+(u*box.c+v*box.s)*scale,z:z+(v*box.c-u*box.s)*scale};
}

// Horizontal reach measured on the four deployed crawl rigs. The origin
// is near the hips. Sweep the head, shoulders and feet as well as that
// origin; keeping separate circles leaves room beside a desk leg.
export function crawlProbes(actor,dx,dz){
 if(!actor.crouched||actor.id===-1)return null;
 // Route probes have only a travel vector. Players retain their facing
 // when moving sideways or backing out.
 const yaw=Number.isFinite(actor.yaw)?actor.yaw:Math.atan2(dx,dz);
 const s=Math.sin(yaw),c=Math.cos(yaw);
 return [
  {dx:.585*s,dz:.585*c,r:.267},
  {dx:.275*s,dz:.275*c,r:.235},
  {dx:-.21*s,dz:-.21*c,r:.201},
  {dx:-.415*s,dz:-.415*c,r:.191}
 ];
}
export function footprintBox(v){
 return contactBox((v.minX+v.maxX)/2,(v.minZ+v.maxZ)/2,0,(v.maxX-v.minX)/2,(v.maxZ-v.minZ)/2);
}
