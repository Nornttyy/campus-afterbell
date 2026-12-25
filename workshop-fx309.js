// World-space effects only. The host supplies positions and ages, so even
// late joiners see the same phase. A full freeze has no visual effect.
const TAU=Math.PI*2;
const {sin,cos,min,max}=Math;
const kinds=new Set(['haste','throw','shield','pull','push','fusion','rush','punch','smash','hound','flock','wheel','shadows','clone','nail','burst','echo','mark','locate']);

export function createWorkshopFX(T,scene,{floorAt=()=>0}={}){
 const root=new T.Group(),pool=new Map(),shapes=new Map(),resources=new Set();
 root.name='workshop-effects';root.visible=false;scene.add(root);
 const pose=new T.Object3D(),up=new T.Vector3(0,1,0),dir=new T.Vector3(),color=new T.Color();
 const own=value=>{resources.add(value);return value;};
 const shape=(key,make)=>{
  if(!shapes.has(key))shapes.set(key,own(make()));
  return shapes.get(key);
 };
 const ball=()=>shape('ball',()=>new T.SphereGeometry(1,16,10));
 const diamond=()=>shape('point',()=>new T.OctahedronGeometry(1));
 const ring=()=>shape('ring',()=>new T.TorusGeometry(1,.022,5,52));
 const rod=()=>shape('rod',()=>new T.CylinderGeometry(1,1,1,8));
 const floor=()=>shape('floor',()=>new T.PlaneGeometry(2,2).rotateX(-Math.PI/2));
 const fur=()=>shape('fur',()=>new T.SphereGeometry(1,8,6));
 const tip=()=>shape('tip',()=>new T.ConeGeometry(1,2,6));
 const bead=()=>shape('bead',()=>new T.SphereGeometry(1,6,4));
 // Bake each model into a single coloured buffer. All 30 rabbits share one
 // instanced draw, including their eyes, tails, paws and inner ears.
 function model(key,build){
  return shape(key,()=>{
   const xyz=[],rgb=[],index=[],v=new T.Vector3(),n=new T.Vector3();
   function part(geometry,hex,x,y,z,w,h,d,rx=0,ry=0,rz=0){
    pose.position.set(x,y,z);pose.rotation.set(rx,ry,rz);pose.scale.set(w,h,d);pose.updateMatrix();
    const start=xyz.length/3,attr=geometry.attributes;
    color.set(hex);
    for(let i=0;i<attr.position.count;i++){
     v.fromBufferAttribute(attr.position,i).applyMatrix4(pose.matrix);
     n.fromBufferAttribute(attr.normal,i).applyQuaternion(pose.quaternion);
     const light=.77+.2*n.y-.09*n.x+.06*n.z;
     xyz.push(v.x,v.y,v.z);rgb.push(color.r*light,color.g*light,color.b*light);
    }
    if(geometry.index)for(const i of geometry.index.array)index.push(start+i);
    else for(let i=0;i<attr.position.count;i++)index.push(start+i);
   }
   build(part);
   const g=new T.BufferGeometry();
   g.setIndex(index);g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
   g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));return g;
  });
 }
 function rabbit(p){
  p(fur(),0xfffefe,0,.145,0,.131,.135,.21);
  p(fur(),0xffffff,0,.245,.145,.134,.129,.124);
  p(bead(),0xffe7eb,0,.186,-.188,.068,.069,.066);
  p(bead(),0xe58895,0,.221,.269,.019,.013,.013);
  for(const sign of [-1,1]){
   p(fur(),0xfffbfe,sign*.061,.418,.119,.043,.147,.038,-.21,0,-sign*.15);
   p(bead(),0xff9ba8,sign*.063,.426,.145,.023,.107,.016,-.21,0,-sign*.15);
   p(bead(),0x292137,sign*.078,.256,.238,.017,.022,.016);
   p(bead(),0xfffaff,sign*.084,.05,.106,.047,.051,.10);
   p(bead(),0xfffaff,sign*.086,.078,-.077,.073,.075,.105);
  }
 }
 function hound(p){
  p(fur(),0x274e79,0,.385,-.07,.168,.18,.39);
  p(fur(),0xdfedff,0,.403,.135,.15,.163,.193);
  p(fur(),0x17314d,0,.57,.237,.179,.176,.18);
  p(fur(),0xe0f3ff,0,.511,.362,.105,.074,.12);
  p(fur(),0x091425,0,.547,.456,.068,.045,.037);
  p(fur(),0x1fe3f5,0,.451,.161,.177,.031,.176,-.23);
  p(fur(),0x17314d,0,.481,-.481,.056,.064,.21,.77);
  p(fur(),0x98faff,0,.593,-.6,.038,.047,.082,.77);
  for(const sign of [-1,1]){
   p(tip(),0x142741,sign*.109,.72,.236,.081,.137,.072,-.13,0,-sign*.22);
   p(fur(),0x61faff,sign*.094,.594,.379,.034,.018,.017,0,sign*.46,sign*.28);
  }
 }
 function phantom(p){
  p(fur(),0x2f416f,0,.871,0,.236,.315,.16);
  p(fur(),0x465585,0,1.414,0,.313,.308,.28);
  p(fur(),0x161e40,0,1.57,-.015,.322,.177,.28);
  p(fur(),0x778cc1,0,1.096,0,.194,.064,.151);
  for(const sign of [-1,1]){
   p(fur(),0xb6f1fc,sign*.118,1.39,.254,.04,.018,.018);
   p(fur(),0x273753,sign*.237,.921,sign*.076,.085,.233,.082,-sign*.51,0,sign*.19);
   p(fur(),0x6276a8,sign*.276,.683,sign*.166,.071,.095,.074);
  }
 }
 function pin(p){
  p(rod(),0x263547,0,.079,0,.018,.185,.018);
  p(rod(),0xf99072,0,.151,0,.023,.034,.023);
  p(rod(),0x491d38,0,.18,0,.048,.027,.048);
  p(rod(),0xffce91,0,.195,0,.033,.008,.033);
 }
 function token(p){
  p(rod(),0xffcf46,0,0,0,.044,.185,.044);
  p(rod(),0xfffadd,0,.016,0,.047,.157,.047);
  p(rod(),0xffdc73,0,-.036,0,.048,.022,.048);
 }
 function basic(hex,transparent=true){
  return own(new T.MeshBasicMaterial({color:hex,toneMapped:false,transparent,depthWrite:!transparent}));
 }
 function mesh(node,g,mat){
  const m=new T.Mesh(g,mat);m.raycast=()=>{};node.add(m);return m;
 }
 function instances(node,g,count,colored=false){
  const mat=basic(0xffffff,!colored);mat.vertexColors=colored;
  const m=own(new T.InstancedMesh(g,mat,count));m.instanceMatrix.setUsage(T.DynamicDrawUsage);
  m.raycast=()=>{};m.frustumCulled=false;node.add(m);return m;
 }
 function stamp(m,i,x,y,z,w=1,h=w,d=w,hex,rx=0,ry=0,rz=0){
  pose.position.set(x,y,z);pose.rotation.set(rx,ry,rz,'YXZ');pose.scale.set(w,h,d);
  pose.updateMatrix();m.setMatrixAt(i,pose.matrix);
  if(hex!==undefined)m.setColorAt(i,color.set(hex));
 }
 function upload(m){m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true;}
 function ray(m,i,x,y,z,u,v,w,width,hex){
  dir.set(u-x,v-y,w-z);
  const length=dir.length();
  pose.position.set((x+u)*.5,(y+v)*.5,(z+w)*.5);
  pose.scale.set(width,max(length*.5,.001),width);
  pose.quaternion.setFromUnitVectors(up,length>1e-5?dir.normalize():up);
  pose.updateMatrix();m.setMatrixAt(i,pose.matrix);m.setColorAt(i,color.set(hex));
 }
 // Keep dark borders under bright filaments so the effects read against
 // both a sunlit wall and the unlit floor. Colours are in linear space.
 const palette={
  tide:[0x040753,0x1352ff,0x43f6ff],nova:[0x46001c,0xff1035,0xff9762],
  orbit:[0x250452,0x8c15fa,0xff91ff],flint:[0x370622,0xf13359,0xffc945],
  song:[0x720035,0xfb0760,0xffb6ea],jet:[0x051632,0x048ca8,0x79ffeb],
  storm:[0x100520,0xd91435,0xff8165],shadow:[0x030a27,0x214bb4,0x75ebff],
  brass:[0x100d23,0xffb124,0xffea91],eclipse:[0x080617,0x41285b,0xffdf82],
  pearl:[0x813864,0xff9fb4,0xfffad9]
 };
 const noiseGLSL=`
  float hash(vec2 p){
   vec3 v=fract(p.xyx*vec3(.1031,.11369,.13787));
   v+=dot(v,v.yzx+19.19);return fract((v.x+v.y)*v.z);
  }
  float noise2D(vec2 p){
   vec2 i=floor(p),s=fract(p);s=s*s*(3.-2.*s);
   return mix(mix(hash(i),hash(i+vec2(1,0)),s.x),mix(hash(i+vec2(0,1)),hash(i+1.),s.x),s.y);
  }
  float turbulence(vec2 p){
   mat2 rot=mat2(1.6,1.23,-1.23,1.6);
   return .56*noise2D(p)+.29*noise2D(rot*p+3.2)+.15*noise2D(rot*rot*p+7.1);
  }
  float lens(float x){return 1./(1.+x*x);}
  mat2 turn(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
 `;
 const radiance=`
  uniform vec3 ink,base,light;
  uniform float age,opacity,phase,mode;
  varying vec2 vUv;
 `;
 function shader(colors,mode,vertexShader,fragmentShader,extra={}){
  const [ink,base,light]=palette[colors].map(c=>({value:new T.Color(c)}));
  return own(new T.ShaderMaterial({
   uniforms:{ink,base,light,mode:{value:mode},age:{value:0},phase:{value:0},opacity:{value:1},...extra},
   transparent:true,depthWrite:false,toneMapped:false,side:T.DoubleSide,forceSinglePass:true,
   vertexShader:radiance+vertexShader,fragmentShader:radiance+fragmentShader
  }));
 }
 function tick(mat,t,p,fade){
  const u=mat.uniforms;
  u.age.value=t;u.phase.value=p;u.opacity.value=fade;
 }
 // The plasma interior is always visible head-on. The orbital filaments
 // are swept in 3D around it to preserve parallax.
 const glowVertex=`
  void main(){
   vUv=uv*2.-1.;
   vec4 center=modelViewMatrix[3];
   float r=min(length(modelViewMatrix[0].xyz),max(.001,-center.z*1.48));
   center.xy+=vUv*r;
   gl_Position=projectionMatrix*center;
  }
 `;
 const glowFragment=noiseGLSL+`
  void main(){
   vec2 u=vUv;
   float r=length(u);
   if(r>=1.)discard;
   float a=atan(u.y,u.x+.00001);
   float rim=1.-smoothstep(.72,1.,r);
   if(mode>2.5){
    float crossLight=lens(u.x*55.)*lens(u.y*5.)+lens(u.x*4.)*lens(u.y*82.);
    float intensity=1.4*lens(r*6.)+crossLight;
    gl_FragColor=vec4(mix(base,vec3(1.),min(1.,intensity)),min(1.,intensity*1.9)*opacity*rim);
   }else{
    float time=age*4.5;
    vec2 v=turn(1.7*r-time*.6)*u;
    float wisps=turbulence(v*6.+vec2(.38*time,-.21*time));
    float outer=turbulence(turn(-time*.32)*v*18.+wisps*2.+r*3.);
    float fine=outer-.5;
    float arms=sin(a*5.+r*14.-time*1.6+5.*wisps);
    float branch=sin(-a*7.+r*29.-time*2.+5.*outer);
    float core=r+.056*fine+.045*(wisps-.5);
    float eddy=lens((core-.245)*120.)+.58*lens((core-.34+arms*.08)*100.);
    float strand=(.31*lens(arms*11.)+.26*lens(branch*19.))*smoothstep(.1,.28,r);
    float halo=lens((core-.24)*5.2);
    float flare=clamp(.65+wisps-.5+fine*.6,0.,1.);
    float plume=smoothstep(.32,.78,wisps+fine*.42+.17*arms)*halo;
    float ring=lens((core-.232)*45.);
    float corona=clamp(.33*halo+1.1*ring+.50*plume+strand+.32*eddy,0.,1.);
    float streak=(lens(125.*u.y)*lens(2.7*u.x)+lens(133.*u.x)*lens(6.*u.y));
    vec2 diagonal=turn(.74)*u;
    streak+=.45*(lens(diagonal.x*100.)+lens(diagonal.y*110.))*lens(3.6*r);
    vec3 accent=base;
    if(mode>1.5)accent=mix(vec3(.014,.11,1.),vec3(.92,.005,.48),smoothstep(-.7,.7,sin(a+3.*r-time)));
    float shape=1.-smoothstep(.22,.246,core);
    float power=clamp(1.17*halo+plume*.35,0.,1.);
    vec3 rgb=mix(ink,accent,power);
    rgb=mix(rgb,light,corona*corona);
    vec3 center=mix(ink,accent,smoothstep(.06,.22,core)*flare);
    if(mode>.5)center=mix(center,light,(1.-smoothstep(.02,.18,core))*.89);
    rgb=mix(rgb,center,shape);
    rgb+=light*streak*.61+vec3(1.)*(eddy*.73+streak*.64+ring*.73+lens(15.*r));
    if(mode>.5&&mode<1.5){
     float spoke=pow(abs(sin(9.*a+2.*wisps)),14.)+pow(abs(cos(16.*a+.25*time)),28.);
     rgb+=spoke*light*halo*1.6;
     plume+=spoke*halo;
    }
    float alpha=max(shape,.52*halo+.96*plume+.85*corona+streak+.8*strand);
    gl_FragColor=vec4(rgb,min(1.,alpha)*opacity*rim);
   }
   #include <colorspace_fragment>
  }
 `;
 function glow(node,colors,mode=0){
  const mat=shader(colors,mode,glowVertex,glowFragment);
  const disc=mesh(node,shape('glow',()=>new T.PlaneGeometry(2,2)),mat);
  disc.renderOrder=4;
  return (t,p,fade,x,y,z,width)=>{
   disc.visible=fade>.001&&width>.001;
   if(!disc.visible)return;
   tick(mat,t,p,fade);disc.position.set(x,y,z);disc.scale.setScalar(width);
  };
 }

 // Ribbons share a vertex buffer per count. The shader bends its centreline
 // in 3D and expands its taper in view space for clean, continuous streaks.
 function streamMesh(count,steps){
  return shape('stream-'+count+'-'+steps,()=>{
   const g=new T.BufferGeometry(),vertices=[],indices=[];
   for(let i=0;i<count;i++)for(let j=0;j<=steps;j++){
    const u=j/steps,index=vertices.length/3;
    vertices.push(u,-1,i,u,1,i);
    if(j)indices.push(index-2,index-1,index,index,index-1,index+1);
   }
   g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
   g.setIndex(indices);return g;
  });
 }
 const streamVertex=`
  varying float tint;
  uniform float span,reach;
  float seed(float s){return fract(17.8531*fract((s+.245)*.7213));}
  vec3 path(float u,float id){
   float a=seed(id),b=seed(id*1.9+24.);
   float theta=6.283185*a;
   float time=age*4.;
   if(mode<.5){
    float z=sin(theta+time*.37);
    float angle=theta+time*(.71+.1*b)-u*(4.+b*3.);
    float d=(.285+.53*pow(1.-u,1.9)+.085*b)*(.74+.43*a)+sin(u*17.+time+theta)*.018;
    vec3 pos=d*vec3(cos(angle),.21*sin(angle+theta)+z*.1,sin(angle));
    pos.xy=mat2(.858,.512,-.512,.858)*pos.xy;
    pos.yz=mat2(.922,.387,-.387,.922)*pos.yz;
    return pos*span;
   }
   if(mode<1.5){
    float angle=theta+.06*age;
    float k=fract(id*1.378+floor(age*14.)*.708);
    float rough=(seed(floor(u*12.)+37.*k)-.5)*.11*sqrt(u);
    float d=u*span*(.40+.65*b);
    return d*vec3(cos(angle),.25+.65*sin(id*2.9),sin(angle))+span*vec3(rough,.85*rough,-.7*rough);
   }
   if(mode<2.5){
    float angle=theta+u*6.283185*(1.+a)+time;
    float d=span*(.3+.68*b)*(.45+.55*sin(3.14159*u));
    float jitter=sin(u*31.+theta+time)*.1;
    return vec3(d*(cos(angle)+jitter),u*reach,d*(sin(angle)-jitter));
   }
   float angle=theta+time*.77+u*2.5;
   float d=span*(.7+.36*b)*(.67+.33*sin(u*4.+time+id));
   return vec3(cos(angle)*d,u*reach*(.33+.67*b),sin(angle)*d);
  }
  void main(){
   float u=position.x,id=position.z;
   tint=seed(id*1.9+24.);
   float width=(.58+.76*tint)*(.055+.10*seed(id*5.))*span;
   width*=mode<.5 ? .42:mode<1.5 ? .26:.83;
   vec4 view=modelViewMatrix*vec4(path(u,id),1.);
   vec3 tangent=mat3(modelViewMatrix)*(path(min(1.,u+.016),id)-path(max(0.,u-.016),id));
   vec2 side=normalize(vec2(-tangent.y,tangent.x)+1e-6);
   view.xy+=side*width*position.y;
   gl_Position=projectionMatrix*view;
   vUv=position.xy;
  }
 `;
 const streamFragment=`
  varying float tint;
  void main(){
   float w=abs(vUv.y);
   float tip=smoothstep(.0,.13,vUv.x)*(1.-smoothstep(.72,1.,vUv.x));
   float alpha=(1.-smoothstep(.04,.94,w))*tip;
   vec3 col=mix(base,light,1.-smoothstep(.05,.65,w));
   if(mode>.5&&mode<1.5&&tint>.67)col=mix(ink,base,1.-smoothstep(0.,.28,w));
   col+=vec3(1.)*(1.-smoothstep(.014,.139,w))*.88;
   gl_FragColor=vec4(col,alpha*opacity*(.48+.52*tint));
   #include <colorspace_fragment>
  }
 `;
 function stream(node,colors,mode,count=12){
  const mat=shader(colors,mode,streamVertex,streamFragment,{span:{value:1},reach:{value:1}});
  const strips=mesh(node,streamMesh(count,mode===1?16:36),mat);
  strips.frustumCulled=false;strips.renderOrder=3;
  return (t,p,fade,height,width,length=1)=>{
   strips.visible=fade>.001;
   tick(mat,t,p,fade);strips.position.y=height;
   mat.uniforms.span.value=width;mat.uniforms.reach.value=length;
  };
 }
 const runeFragment=noiseGLSL+`
  void main(){
   float r=length(vUv);if(r>=1.)discard;
   float d=atan(vUv.y,vUv.x+.00001);
   float aa=min(.03,fwidth(r));
   float angle=d+.43*age;
   float rim=1.-smoothstep(.006,.015+aa,abs(r-.973));
   float marks=step(.1,cos(52.*angle))*(1.-smoothstep(.003,.018+aa,abs(r-.92)));
   float t=age*.48;
   float cloud=turbulence(turn(-t*.32)*vUv*(mode>1.5?8.:3.)+vec2(t,-t));
   float wave=sin(31.*r-age*5.+5.*cloud+sin(6.*d));
   float fire=pow(clamp(.5+.5*wave,0.,1.),6.)*.54;
   float line=lens((r-.77-.03*wave)*84.);
   vec3 col=mix(ink,base,cloud+.4*fire);
   col=mix(col,light,fire+.64*line);
   float alpha=.15+.29*fire+line*.47;
   if(mode<.5){
    float sigil=abs(r-.59-.18*cos(4.*angle));
    float braid=lens(sigil*107.)+lens((r-.39)*97.);
    alpha+=braid*.75;
    col+=light*braid;
   }
   if(mode>1.5){
    float crease=1.-smoothstep(.01,.10,abs(.51-cloud));
    col=mix(ink,base,fire*.31+.15*cloud+.18*crease)+light*pow(crease,5.)*.12;
    alpha=.77+.16*cloud;
   }
   col=mix(col,light,.85*marks+.69*rim)+vec3(.36)*rim;
   gl_FragColor=vec4(col,opacity*min(1.,alpha+.85*marks+rim));
   #include <colorspace_fragment>
  }
 `;
 function rune(node,colors,mode=0){
  const mat=shader(colors,mode,`
   void main(){vUv=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
  `,runeFragment);
  const disc=mesh(node,floor(),mat);disc.renderOrder=1;
  return (t,p,fade,y,r)=>{
   tick(mat,t,p,fade);disc.position.y=y+.027;disc.scale.setScalar(r);
   disc.visible=fade>.005;
  };
 }

 // Animated Fresnel edges use the original vertex colours of the summon.
 // The body and its instanced feet run the same shader and fade together.
 function spirit(material,dog){
  const clock={value:0},tint={value:new T.Color(dog?0x38fff4:0x739eff)};
  material.transparent=true;
  material.onBeforeCompile=program=>{
   program.uniforms.clock=clock;program.uniforms.tint=tint;
   program.vertexShader='varying vec3 eye,face;\n'+program.vertexShader.replace('#include <project_vertex>',`
    #include <project_vertex>
    eye=-mvPosition.xyz;
    vec3 localNormal=normal;
    #ifdef USE_INSTANCING
      mat3 m=mat3(instanceMatrix);
      localNormal=m*(normal/vec3(dot(m[0],m[0]),dot(m[1],m[1]),dot(m[2],m[2])));
    #endif
    face=normalMatrix*localNormal;
   `);
   program.fragmentShader='uniform float clock; uniform vec3 tint; varying vec3 eye,face;\n'+program.fragmentShader.replace('#include <opaque_fragment>',`
    float rim=1.-clamp(dot(normalize(eye),normalize(face)),0.,1.);
    float gleam=.71+.22*cos(eye.y*17.+clock*6.);
    outgoingLight+=tint*rim*rim*gleam;
    #include <opaque_fragment>
   `);
  };
  return clock;
 }

 function bubble(node){
  const mat=own(new T.ShaderMaterial({
   transparent:true,depthWrite:false,toneMapped:false,uniforms:{fade:{value:1}},
   vertexShader:`varying vec3 n,v;
    void main(){vec4 p=modelViewMatrix*vec4(position,1.);v=-p.xyz;n=normalMatrix*normal;gl_Position=projectionMatrix*p;}`,
   fragmentShader:`varying vec3 n,v;uniform float fade;
    void main(){
      float rim=pow(1.-max(0.,dot(normalize(n),normalize(v))),2.4);
      gl_FragColor=vec4(mix(vec3(.02,.52,.91),vec3(.59,1.,1.),rim),fade*(.065+.86*rim));
      #include <colorspace_fragment>
    }`
  }));
  const shell=mesh(node,shape('shell',()=>new T.SphereGeometry(1,32,20)),mat);
  return (e,t,p,r,f,fade)=>{shell.position.y=f+.93;shell.scale.set(.79,.986,.79);mat.uniforms.fade.value=fade;};
 }
 // Soft contact on the local deck. No shadow-map pass or temporary lights.
 function contacts(node,count){
  const shadow=instances(node,floor(),count);
  shadow.material.map=shape('contact',()=>{
   const rgba=new Uint8Array(32*32*4);
   for(let y=0,i=0;y<32;y++)for(let x=0;x<32;x++,i+=4){
    const d=((x-15.5)**2+(y-15.5)**2)/256;
    rgba[i]=rgba[i+1]=rgba[i+2]=255;
    rgba[i+3]=max(0,1-d)**2*100;
   }
   const map=new T.DataTexture(rgba,32,32);
   map.minFilter=map.magFilter=T.LinearFilter;map.needsUpdate=true;return map;
  });
  shadow.material.color.set(0x231928);
  return shadow;
 }
 function creature(node,kind){
  const dog=kind==='hound',count=dog?4:2,legs=instances(node,fur(),count*2);
  const shadow=contacts(node,1);
  stamp(shadow,0,0,.016,0,.39,1,dog ? .73:.46);upload(shadow);
  const mat=basic(0xffffff,false);mat.vertexColors=true;
  const body=mesh(node,model(kind,dog?hound:phantom),mat);
  const paint=dog?'jet':'shadow';
  const portal=rune(node,paint),mist=stream(node,paint,3,dog?7:10);
  const clock=spirit(mat,dog),legClock=spirit(legs.material,dog);
  const spark=glow(node,paint,3);
  return (e,t,p,r,f,fade,map,player)=>{
   node.position.y=f;
   const distance=player?Math.hypot(player.x-e.x,player.z-e.z):10;
   const nearOwner=!dog&&player&&player.id===e.owner;
   const strength=nearOwner?min(1,max(0,(distance-1.08)/1.4)):1;
   const alpha=fade*strength*min(1,t*4);
   const emerging=max(0,1-t*.92);
   node.visible=alpha>.01;
   if(!node.visible)return;
   clock.value=legClock.value=t;
   mat.opacity=legs.material.opacity=alpha;
   legs.material.transparent=true;
   legs.material.depthWrite=mat.depthWrite=alpha>.52;
   portal(t,p,alpha*(.25+.63*emerging),0,(dog ? .63:.74)+emerging*.38);
   mist(t,p,alpha*(.6+.3*emerging),0,dog ? .32:.48,dog ? .92:2.);
   spark(t,p,alpha*.86,0,dog ? .54:1.13,dog ? .4:.19,dog ? .33:.25);
   node.rotation.y=e.yaw??Math.atan2((e.tx??e.x)-e.x,(e.tz??e.z)-e.z);
   const walking=!(dog&&e.pounced);
   const step=walking?sin(t*(dog?18:10)):0,bob=.019*Math.abs(step);
   body.position.y=bob;body.rotation.x=dog ? .06*step:.03;
   for(let i=0;i<count;i++){
    const side=i%2?1:-1,phase=side*(i<2?1:-1);
    const stride=phase*step*(dog ? .22:.31),lift=walking?max(0,cos(t*(dog?18:10))*phase)*.11:0;
    const x=side*(dog ? .106:.117),hip=dog?(i<2 ? .135:-.283):0,foot=dog ? .047:.073;
    const length=(dog ? .39:.69)+bob-foot-lift;
    stamp(legs,i,x,foot+lift+length*.5,hip+stride*.5,dog ? .054:.094,
     .5*Math.hypot(length,stride)+.03,dog ? .067:.106,dog?0x284974:0x2d3e65,-Math.atan2(stride,length));
    stamp(legs,i+count,x,foot+lift,hip+stride+(dog ? .025:.046),
     dog ? .061:.092,foot,dog ? .092:.143,dog?0xb1edff:0x7188bf);
   }
   upload(legs);
  };
 }
 function flock(node){
  const group=instances(node,model('rabbit',rabbit),30,true),shadow=contacts(node,30);
  const portal=rune(node,'pearl'),mist=stream(node,'pearl',3,14),confetti=sparks(node,'pearl',32,true);
  return (e,t,p,r,f,fade,map)=>{
   const emerging=max(0,1-t*.68);
   portal(t,p,fade*(.22+.65*emerging),f,r*min(1,.21+t));
   mist(t,p,fade*emerging,f,r*min(.76,t),1.);
   confetti(t,p,.72*fade,f+.47,r,.52);
   for(let i=0;i<30;i++){
    const a=i*2.39996+(Number(e.id)||0)*.619,tick=t*(7+i%4*.5)+i;
    const d=min(1,.08+t*.85)*r*(.26+.72*((i*17)%30)/30+.06*sin(i+3*t));
    const yaw=a+.37*sin(t*1.47+i*.73);
    const x=d*sin(yaw),z=d*cos(yaw),y=floorAt(e.x+x,e.z+z,map,e.busDeck);
    const hop=Math.abs(sin(tick)),size=min(1,.08+t*6,fade*2)*(.85+i%7*.044);
    stamp(shadow,i,x,y+.011,z,size*.212,1,size*.29,undefined,0,yaw);
    stamp(group,i,x,y+hop*(.19+.064*(i%5)),z,size,size,size,undefined,-.21*sin(tick*2),yaw+sin(i+t*2)*1.08);
   }
   upload(group);upload(shadow);
  };
 }
 function marker(node,kind){
  if(kind==='locate'){
   const base=mesh(node,diamond(),basic(0x3a1633)),gem=mesh(node,diamond(),basic(0xffbe58));
   for(const m of [base,gem])m.material.depthTest=false;
   base.renderOrder=801;gem.renderOrder=802;
   base.scale.set(.13,.194,.13);gem.scale.set(.099,.146,.099);
   return (e,t)=>{node.position.y=e.y+.052*sin(5*t);node.rotation.y=t*2;};
  }
  const mark=kind==='mark',mat=basic(0xffffff,false);mat.vertexColors=true;
  const body=mesh(node,model(kind,mark?token:pin),mat);
  const halo=mesh(node,ring(),basic(mark?0xffda52:0xff6575));
  halo.rotation.x=Math.PI*.5;
  const spark=glow(node,mark?'flint':'song',3),brace=mark?null:rune(node,'song');
  return (e,t,p,r,f)=>{
   node.position.y=mark?f:max(f,e.y??f);
   if(e.attached){
    const a=(Number(e.id)||0)*2.4;
    node.position.x+=.35*cos(a);node.position.z+=.35*sin(a);
   }
   body.position.y=mark ? .161+.028*sin(t*4):0;
   body.rotation.z=mark ? .25:-.1;
   spark(t,p,.93,0,body.position.y+(mark ? .12:.21),0,mark ? .18:.22);
   if(brace)brace(t,p,.68,0,.24+.02*cos(t*4));
   halo.position.y=.022;
   halo.scale.setScalar((mark ? .155:.109)*(1+.15*cos(t*4)));
   halo.material.opacity=.78+.2*sin(t*4);
  };
 }
 // A single instanced set of sparks per cast. Their positions are analytic
 // functions of cast age, never advanced by a client's frame count.
 function sparks(node,colors,count,swirl=false){
  const shards=instances(node,diamond(),count);
  const [,base,hot]=palette[colors];
  shards.renderOrder=5;
  return (t,p,fade,y,r,aspect=1)=>{
   shards.visible=fade>.002;
   if(!shards.visible)return;
   for(let i=0;i<count;i++){
    const seed=(i*.6173)%1,u=swirl?1-(seed+t*.73)%1:min(1,p*(1+.62*seed));
    const a=i*2.39996+(swirl?t*2.7-3.5*u:t*.21);
    const height=(swirl ? .48*cos(a+i):sin(i*3.23)*.59+.26)*u;
    const d=r*(.2+.8*((i*.213)%1))*u;
    const w=(.007+.014*seed)*min(1,r+.3)*(swirl ? .86:1-u*.67);
    const h=w*(1+6.5*seed);
    stamp(shards,i,sin(a)*d,y+height*r*aspect,cos(a)*d,w,w,h,
      i%5===0?0xfff8f1:i%3?base:hot,-height,a+(swirl?1.24:0));
   }
   shards.material.opacity=fade;upload(shards);
  };
 }
 function field(node,shadows){
  const paint=rune(node,shadows?'shadow':'jet',shadows?2:1);
  const threads=stream(node,shadows?'shadow':'jet',3,shadows?23:11);
  const sparksAt=sparks(node,shadows?'shadow':'jet',shadows?64:23,true);
  return (e,t,p,r,f,fade)=>{
   const growth=min(1,.17+2.5*t),size=shadows?r*growth:.56;
   paint(t,p,fade*(shadows?1:.82),f,size);
   threads(t,p,fade*(shadows ? .19:.68),f,size,shadows?1.24:1.77);
   sparksAt(t,p,fade*.89,f+.26,size,shadows ? .1:1);
  };
 }
 function attractor(node){
  const plasma=glow(node,'tide'),orbital=stream(node,'tide',0,15);
  const fragments=sparks(node,'tide',58,true),contacts=rune(node,'tide',1);
  return (e,t,p,r,f,fade)=>{
   const power=min(1,.1+t*6)*fade;
   const y=e.y??f+.75,size=(1.28+.075*sin(t*14))*power;
   plasma(t,p,power,0,y,0,size);
   orbital(t,p,power,y,min(r,size*2.24));
   fragments(t,p,power,y,r*.89,.71);
   contacts(t,p,power*.69,f,min(r*.65,size*2.2));
  };
 }
 function impact(node,kind){
  const colors=({burst:'flint',echo:'song',smash:'storm',punch:'tide',push:'nova'})[kind];
  const flash=glow(node,colors,1),bolts=stream(node,colors,1,kind==='smash'?20:13);
  const fragments=sparks(node,colors,kind==='smash'?58:29),wave=rune(node,colors,kind==='echo'?0:1);
  return (e,t,p,r,f,fade)=>{
   const radius=max(.5,r)*(1-(1-p)**3);
   const targeted=kind==='punch'||kind==='push';
   const y=max(f+.13,(targeted?e.ty:e.y)??f+.95);
   if(targeted){node.position.x=e.tx??e.x;node.position.z=e.tz??e.z;}
   const energy=fade*(1-.54*p),width=min(2.1,.65+r*.87);
   flash(t,p,energy,0,y+.13,0,width*(.45+.75*sin(Math.PI*Math.sqrt(p))));
   bolts(t,p,fade,y,max(.21,radius));
   fragments(t,p,fade,y,radius*1.14,1.1);
   wave(t,p,fade*.86,f,max(.08,radius));
  };
 }
 // A single shared mesh for the hub, spokes and tips. The wheel faces the
 // caster while charging, then tips onto the marked floor at impact.
 function wheelModel(part){
  const rim=shape('wheel-rim',()=>new T.TorusGeometry(.75,.055,8,64));
  part(rim,0xffb43d,0,0,0,1,1,1);
  part(ring(),0xffec9b,0,0,0,.85,.85,.85);
  part(rim,0xffcf49,0,0,0,.31,.31,.68);
  part(rod(),0x251734,0,0,0,.193,.074,.193,Math.PI/2);
  part(diamond(),0xffdf77,0,0,0,.132,.132,.145);
  for(let i=0;i<8;i++){
   const a=i*TAU/8,x=-sin(a),y=cos(a);
   part(rod(),0xfba83d,.5*x,.5*y,0,.035,.59,.035,0,0,a);
   part(diamond(),0xffed9b,.55*x,.55*y,0,.069,.176,.062,0,0,a);
   part(diamond(),0xffbe29,.842*x,.842*y,0,.092,.176,.098,0,0,a);
   part(bead(),0xfff8d9,.757*x,.757*y,0,.081,.081,.113);
  }
 }
 function wheel(node){
  const mat=basic(0xffffff);
  mat.vertexColors=true;
  const disc=mesh(node,model('wheel',wheelModel),mat);
  disc.rotation.order='YXZ';disc.renderOrder=2;
  const shadow=rune(node,'eclipse',2),wave=rune(node,'brass',1);
  const corona=glow(node,'brass',3),shards=sparks(node,'brass',48);
  const arcs=stream(node,'brass',1,16);
  return (e,t,p,r,f,fade)=>{
   // Derive every phase from the authoritative age, even on a late packet.
   const windup=e.windup||1,u=min(1,t/windup);
   const slam=max(0,(u-.73)/.27)**2;
   const after=max(0,(t-windup)/(e.duration-windup));
   const pulse=1-(1-after)**3;
   const size=.68*min(1,u*6),lift=(1-slam)*(2.1+.12*sin(u*TAU));
   const power=fade*(1-after);
   disc.position.y=f+.094+lift;
   disc.rotation.set(-Math.PI*.5*slam,e.yaw||0,TAU*(u*.61+u*u));
   disc.scale.setScalar(size*(1+pulse));mat.opacity=power;
   shadow(t,p,fade*.91,f,r*min(1,.13+u*4));
   corona(t,p,power,0,disc.position.y,0,size*(.59+2.8*slam));
   wave(t,p,after>0?fade:0,f+.012,r*pulse);
   arcs(t,p,after>0?power:0,f+.12,r*pulse);
   shards(t,after,after>0?fade:0,f+.27,r,.82);
  };
 }
 function tracer(node,kind){
  const colors=({rush:'storm',smash:'storm',push:'nova',fusion:'orbit',throw:'jet'})[kind];
  const fusion=kind==='fusion',smash=kind==='smash';
  const aura=glow(node,colors,fusion?2:1);
  const plasma=fusion?stream(node,'orbit',0,14):null;
  const trail=instances(node,diamond(),4);
  const hitNode=new T.Group();node.add(hitNode);
  const shock=kind==='push'||smash?impact(hitNode,kind):null;
  const axis=new T.Group();node.add(axis);axis.add(trail);
  const strands=stream(axis,colors,2,10);
  return (e,t,p,r,f,fade)=>{
   const x=e.x,z=e.z,y=e.y??f+.85;
   const dx=(e.tx??x)-x,dy=(e.ty??y)-y,dz=(e.tz??z)-z;
   const length=Math.hypot(dx,dy,dz);
   axis.position.y=y;
   axis.quaternion.setFromUnitVectors(up,length>.001?dir.set(dx,dy,dz).normalize():up);
   const progress=fusion?max(0,(p-.54)/.46):kind==='throw'?1:min(1,p*3.8);
   const energy=progress*length,beamWidth=fusion ? .4:.21;
   const width=fusion?1.2+.37*sin(Math.PI*p):kind==='throw' ? .38:.89;
   strands(t,p,fade*.91,0,beamWidth,energy);
   if(plasma)plasma(t,p,fade,y,width*1.53);
   aura(t,p,fade,dx*progress,y+dy*progress,dz*progress,width);
   for(let i=0;i<trail.count;i++){
    const a=i*TAU/3+t*6,w=i ? .054:0,u=sin(a)*w,v=cos(a)*w;
    ray(trail,i,u,i ? .24*energy:0,v,u,energy,v,i ? .016:beamWidth*.36,i?palette[colors][1]:palette[colors][2]);
   }
   trail.material.opacity=fade;upload(trail);
   if(shock){
    hitNode.visible=progress>=.95||smash;
    if(hitNode.visible){
     shock(e,t,p,r,f,fade);
     hitNode.position.x=smash?0:dx;hitNode.position.z=smash?0:dz;
    }
   }
  };
 }

 function build(kind){
  const node=new T.Group();node.name='workshop-'+kind;root.add(node);
  let draw;
  switch(kind){
   case 'shield':draw=bubble(node);break;
   case 'hound':case 'clone':draw=creature(node,kind);break;
   case 'flock':draw=flock(node);break;
   case 'wheel':draw=wheel(node);break;
   case 'nail':case 'locate':case 'mark':draw=marker(node,kind);break;
   case 'haste':case 'shadows':draw=field(node,kind==='shadows');break;
   case 'pull':draw=attractor(node);break;
   case 'punch':case 'burst':case 'echo':draw=impact(node,kind);break;
   default:draw=tracer(node,kind);
  }
  return {node,draw};
 }
 function update(s){
  for(const group of pool.values())group.count=0;
  root.visible=false;
  for(const e of s?.workshop?.fx??[]){
   if(!kinds.has(e.kind)||e.left<=0||!Number.isFinite(e.x+e.z))continue;
   const kind=e.kind;
   const key=kind;
   let group=pool.get(key);
   if(!group)pool.set(key,group={count:0,slots:[]});
   const index=group.count++;
   const slot=group.slots[index]??=build(kind);
   const duration=e.duration>0?e.duration:1,left=e.left??duration;
   const t=max(0,duration-left),p=min(1,t/duration),fade=min(1,left/min(.22,duration*.55));
   const f=floorAt(e.x,e.z,s.map,e.busDeck);
   root.visible=slot.node.visible=true;
   slot.node.position.set(e.x,0,e.z);
   slot.draw(e,t,p,e.r>0?e.r:kind==='flock'?3.7:1,f,fade,s.map,s.player);
  }
  for(const {slots,count} of pool.values())for(let i=count;i<slots.length;i++)slots[i].node.visible=false;
 }
 function dispose(){
  root.removeFromParent();root.clear();pool.clear();shapes.clear();
  for(const resource of resources)resource.dispose();
  resources.clear();
 }
 return {update,dispose};
}
