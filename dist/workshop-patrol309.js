// Ink, embers and calligraphic cutting arcs. World-space only. The host supplies
// the clock, so the pulse crosses its centre at the same time as the interruption.
const vertex=`
 varying vec2 xy;
 void main(){
   xy=uv*2.-1.;
   gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
 }
`;
const ink=`
 varying vec2 xy;
 uniform float age,phase,alpha;
 float hash(vec2 p){
   vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
   q+=dot(q,q.yzx+33.33);
   return fract((q.x+q.y)*q.z);
 }
 float grain(vec2 p){
   vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
   return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
 }
 float edge(float x,float width){
   return 1.-smoothstep(width,width+max(.0008,fwidth(x)),abs(x));
 }
 float light(float x,float width){return exp(-abs(x)/width);}
 vec3 heat(float v){
   vec3 base=mix(vec3(.15,.012,.051),vec3(.98,.042,.035),smoothstep(.02,.41,v));
   base=mix(base,vec3(1.,.52,.075),smoothstep(.39,.76,v));
   return mix(base,vec3(1.,.985,.76),smoothstep(.69,1.1,v));
 }
 void paint(vec3 rgb,float a){gl_FragColor=vec4(rgb,clamp(a*alpha,0.,1.));}
`;
const seal=ink+`
 void main(){
   float r=length(xy),theta=atan(xy.y,xy.x),t=age*.22;
   float noise=grain(xy*15.+t)*.65+grain(xy*42.-2.*t)*.35;
   float rr=r+.014*(noise-.5);
   // Two interlocked squares, an inner rosette and discontinuous brush rings.
   vec2 p=abs(xy);
   float d=min(abs(max(p.x,p.y)-.34),abs(.7071*(p.x+p.y)-.34));
   float spokes=sin(theta*12.+t);
   float petals=abs(rr-.235-.055*cos(8.*theta-t));
   float brush=light(petals,.005)*.84+light(d,.003);
   float fine=edge(r-.17,.001)+edge(r-.491,.002)*step(.0,spokes);
   float band=light(rr-.52,.011)*(.4+.6*noise)+edge(r-.544,.002);
   float ticks=edge(r-.51,.006)*step(.44,cos(theta*96.));
   float rings=light(rr-.79,.018)*noise+edge(r-.81,.002)+light(rr-.96,.009)*.85;
   float pulse=fract(age*.5);
   float wave=light(rr-pulse*.99,.013)+.55*light(rr-pulse*.99+.05,.004);
   float rim=1.-smoothstep(.96,1.,r);
   float power=brush+band+fine+ticks+rings+wave;
   vec3 c=heat(power+.11*noise+.07);
   paint(c,rim*(.27+.27*noise+.88*power));
 }
`;
const flame=ink+`
 void main(){
   float h=xy.y*.5+.5;
   vec2 q=vec2(xy.x*5.,h*2.3-age*4.1);
   q.x+=.48*sin(h*5.+age*6.);
   float n=.62*grain(q)+.28*grain(q*2.7)+.10*grain(q*6.);
   float v=(n+.1-h*.83-.48*pow(abs(xy.x),3.));
   float fade=(1.-smoothstep(.79,1.,abs(xy.x)))*(1.-smoothstep(.84,1.,h));
   paint(heat(1.5*v+.08),smoothstep(.0,.24,v)*fade*smoothstep(0.,.11,h));
 }
`;
const edgeGlow=ink+`
 void main(){
   float x=xy.x;
   float y=xy.y+.24-.68*x*x+.032*sin(x*6.+age*8.);
   float w=max(.002,1.-x*x);
   float taper=smoothstep(0.,.38,w);
   float s=light(y,.16*w)*.8+light(y,.033*w)*1.2;
   float split=light(y+.22*w,.017)*.68*step(-.67,x);
   float haze=grain(vec2(x*18.,y*9.-age*32.));
   vec3 rgb=heat(s+split+.085*haze);
   paint(rgb,taper*(s*2.+split+.64*light(y+.11*w,.28*w)*haze));
 }
`;
const flare=ink+`
 void main(){
   float r=length(xy);
   float n=grain(xy*6.-age*7.);
   float v=light(r,.45)*.72+light(r-.31-n*.14,.085)*.72+light(xy.y,.015)*(1.-abs(xy.x));
   float core=1.-smoothstep(.28,.41,r-.12*n);
   paint(heat(v+core),(v+core)*(1.-smoothstep(.67,1.,r)));
 }
`;
const TAU=2*Math.PI,clamp=x=>Math.min(1,Math.max(0,x));
const accepted=new Set(['fireZone','fire','slash','cleave']);

export function createPatrolFX(T,scene,camera){
 const plane=new T.PlaneGeometry(2,2),bar=new T.OctahedronGeometry(1);
 const sparksMat=new T.MeshBasicMaterial({vertexColors:false,transparent:true,depthWrite:false,toneMapped:false});
 const batches=new Map(),disposed=new Set(),dummy=new T.Object3D(),hue=new T.Color();
 const start=new T.Vector3(),end=new T.Vector3(),at=new T.Vector3();
 function batch(key){
   if(batches.has(key))return batches.get(key);
   const group=new T.Group(),materials=new Map(),sheets=[],data={group,materials,sheets,count:0};
   group.name='patrol-'+key;scene.add(group);
   batches.set(key,data);return data;
 }
 // Each distinct shader has a shared program and at most one set of uniforms
 // per active cast. Reuse the planes on consecutive frames and subsequent casts.
 function sheet(b,source,position,width,height,angle=0,axis=null){
   let m=b.materials.get(source);
   if(!m){
     m=new T.ShaderMaterial({uniforms:{age:{value:0},phase:{value:0},alpha:{value:1}},
       vertexShader:vertex,fragmentShader:source,side:T.DoubleSide,transparent:true,depthWrite:false,toneMapped:false});
     m.forceSinglePass=true;
     b.materials.set(source,m);disposed.add(m);
   }
   const u=m.uniforms;u.age.value=b.age;u.phase.value=b.phase;u.alpha.value=b.opacity;
   let mesh=b.sheets[b.count++];
   if(!mesh){mesh=new T.Mesh(plane,m);b.sheets.push(mesh);b.group.add(mesh);}
   mesh.visible=true;mesh.material=m;mesh.position.copy(position);mesh.scale.set(width,height,1);
   if(axis==='floor')mesh.rotation.set(-Math.PI*.5,0,angle);
   else if(axis!=null)mesh.rotation.set(0,axis,angle,'YXZ');
   else{mesh.quaternion.copy(camera.quaternion);mesh.rotateZ(angle);}
   mesh.renderOrder=source===seal?2:source===flame?3:5;
 }
 function sparks(b,n,center,radius,height,burst=false){
   if(!b.sparks){
     const s=b.sparks=new T.InstancedMesh(bar,sparksMat,126);
     s.frustumCulled=false;s.renderOrder=6;
     b.group.add(s);disposed.add(s);
     for(let i=0;i<126;i++)s.setColorAt(i,hue.setHex([0xffbf54,0xff5636,0xffefb5,0xf42312][i%4]));
   }
   const mesh=b.sparks;mesh.visible=true;mesh.count=n;
   for(let i=0;i<n;i++){
     const theta=i*2.39996+b.age*(burst?.12:.36);
     const t=burst?b.phase:(b.age*(.46+(i%9)*.043)+i*.7427)%1;
     const r=radius*(.22+.78*((i*.618)%1))*(burst?Math.sin(t*1.57):1);
     const s=(burst?.021:.014)*Math.sin(Math.PI*Math.sqrt(t))*b.opacity;
     dummy.position.set(center.x+r*Math.cos(theta),center.y+height*t*(.64+.36*Math.sin(i))+.04,center.z+r*Math.sin(theta));
     dummy.rotation.set(.21*Math.cos(i),-theta,burst?-1.08:.45);
     dummy.scale.set(s,s*(3+i%4),s);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);
   }
   mesh.instanceMatrix.needsUpdate=true;
 }
 function area(b,e){
   const domain=e.owner===-1;
   const a=b.age,k=clamp(a/(domain?.78:.39)),r=e.r*(1-Math.pow(1-k,3));
   b.opacity=clamp(e.left*2.5)*clamp(a*15);
   at.copy(start);at.y+=.03;
   sheet(b,seal,at,r,r,0,'floor');
   if(domain){
     // Eight revolving red cuts ripple outwards. No camera post-process,
     // and no depth override through school walls.
     const beat=(a*.5)%1;
     const sweep=Math.min(1,beat*1.62);
     const d=1.4+e.r*sweep;
     b.opacity*=1.-sweep*sweep;
     if(b.opacity>.01)for(let i=0;i<8;i++){
       const angle=i*TAU/8+.35*a;
       at.set(e.x+Math.sin(angle)*d,e.y+.65+1.77*sweep+.28*Math.cos(3*angle),e.z+Math.cos(angle)*d);
       sheet(b,edgeGlow,at,d*.54,.45,.26*Math.sin(i*4),angle);
     }
     b.opacity=clamp(e.left*2);
     sparks(b,120,start,Math.min(8,r),3.9);
   }else{
     b.opacity*=.89;
     for(let i=0;i<8;i++){
       const t=i*2.4,scale=.37+.09*Math.sin(a*5+i);
       at.set(e.x+Math.cos(t)*r*.69,e.y+scale-.02,e.z+Math.sin(t)*r*.69);
       sheet(b,flame,at,r*.38,scale,0,t);
     }
     sparks(b,74,start,r,2.25);
   }
 }
 function fire(b,e){
   const t=b.phase;
   if(e.r<1){
     const release=clamp((t-.7)/.3),pct=.12+.88*release*release;
     at.copy(start).lerp(end,pct);at.y+=.38*Math.sin(pct*Math.PI);
     const size=(.21+Math.min(t,.7)*.69)*(1+.07*Math.sin(t*49));
     sheet(b,flare,at,size*1.5,size*1.5);sparks(b,44,at,size*1.7,size);
     for(let i=0;i<3;i++)sheet(b,edgeGlow,at,size*1.21,size*.4,TAU*i/3+t*4.5);
   }else{
     const r=e.r*Math.pow(t,.43);
     at.copy(start);at.y+=.71;
     sheet(b,flare,at,r*1.2,r);
     at.y+=.65;
     for(let i=0;i<4;i++)sheet(b,flame,at,r*.77,1.55,0,i*.78);
     sparks(b,96,start,e.r,4,true);
   }
 }
 function cut(b,e){
   const t=b.phase;
   if(e.kind==='slash'){
     const k=.1+.88*(1-Math.pow(1-t,2));
     at.copy(start).lerp(end,k);at.y+=.32*Math.sin(t*3.);
     sheet(b,edgeGlow,at,.92+t,.61,-.29,Math.atan2(e.tx-e.x,e.tz-e.z));
     at.copy(start).lerp(end,k*.84);
     sheet(b,edgeGlow,at,.84+t,.38,-.32);
     sparks(b,30,at,1.43,.67,true);
   }else{
     for(let i=0;i<4;i++){
       if(t<i*.08)continue;
       at.copy(start);at.y+=.11*(i-1);
       sheet(b,edgeGlow,at,e.r*(1.15+t*.33),e.r*.27,[.98,-.7,.16,-1.17][i]);
     }
     sheet(b,flare,start,e.r*.53,e.r*.53);
     sparks(b,47,start,e.r*1.6,e.r*1.15,true);
   }
 }
 function update(state){
   for(const b of batches.values())b.group.visible=false;
   const used={};
   for(const e of state?.workshop?.fx||[]){
     if(!accepted.has(e.kind))continue;
     const n=used[e.kind]=(used[e.kind]||0)+1;
     if(n>12)continue;
     const b=batch(e.kind+n);
     b.group.visible=true;b.count=0;if(b.sparks)b.sparks.visible=false;
     b.age=e.duration-e.left;b.phase=clamp(b.age/e.duration);
     b.opacity=clamp((1-b.phase)*3.4);
     start.set(e.x,e.y,e.z);end.set(e.tx,e.ty,e.tz);
     if(e.kind==='fireZone')area(b,e);
     else if(e.kind==='fire')fire(b,e);
     else cut(b,e);
     for(let i=b.count;i<b.sheets.length;i++)b.sheets[i].visible=false;
   }
 }
 return {update,dispose(){
   for(const b of batches.values())scene.remove(b.group);
   for(const v of disposed)v.dispose();
   batches.clear();disposed.clear();plane.dispose();bar.dispose();sparksMat.dispose();
 }};
}
