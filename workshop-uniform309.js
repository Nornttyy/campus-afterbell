import {setWorkshopClothes} from './workshop-clothes310.js?v=campus-310&rev=310';

// Keep all colour boundaries in the original authored garment coordinates.
// These follow the skinned sleeves and legs, including the rolled cuffs.
const students={
 boy:      ['.021,.022,.042','.067,.082,.17','.54,.022,.031','.36,.022,.03'],
 ponytail: ['.018,.020,.039','.056,.070,.14','.014,.015,.024','.22,.132,.035'],
 glasses:  ['.019,.014,.026','.056,.038,.087','.013,.010,.021','.012,.011,.016'],
 girl:     ['.023,.024,.048','.065,.076,.17','.8,.78,.83','.262,.079,.026']
};
function studentFabric(role){
 const [base,light,cuff,shoe]=students[role];
 return `
    vec3 clubFabric(vec3 p){
      float x=abs(p.x),y=p.y,z=p.z;
      vec3 cloth=vec3(${base}),lit=vec3(${light});
      vec3 dark=cloth*.38;
      vec3 dye=mix(cloth,lit,.12+.18*smoothstep(380.,604.,y));
      float front=smoothstep(15.,44.,z);
      if(y<340.){
        float ankle=${role==='boy'?'142.':role==='ponytail'?'132.':'99.'};
        ${role==='girl'?`dye=vec3(.047,.032,.027);`:`
         dye=mix(cloth,vec3(.008,.008,.011),badgeLine(y-ankle));
         dye=mix(dye,dark,badgeLine(abs(y-ankle)-3.));`}
        float tongue=${role==='girl'?'72.':'96.'}+.17*z;
        vec3 shoe=vec3(${shoe});
        ${role==='boy'?`
          float laces=abs(mod(z-7.+4.*sign(p.x),14.)-7.);
          float laced=max(abs(x-62.)-22.,max(18.-z,z-72.));
          shoe=mix(shoe,vec3(.013,.011,.018),badgeLine(max(laced,laces-2.2)));
        `:role==='girl'?`
          shoe=mix(shoe,shoe*.48,badgeLine(abs(z-51.)-7.));
          shoe=mix(shoe,vec3(.63,.38,.09),badgeLine(max(abs(x-61.)-9.,abs(z-52.)-2.)));
        `:''}
        dye=mix(dye,shoe,badgeLine(y-tongue));
        dye=mix(dye,vec3(.008,.008,.014),badgeLine(y-14.));
        return dye;
      }
      // Shoulder darts, asymmetric front closure and narrow cuff hems.
      float chest=front*badgeLine(x-110.);
      float fold=abs(y-(435.-.38*p.x))-.05*max(0.,96.-x);
      float sideFold=badgeLine(fold)*front*smoothstep(30.,87.,x);
      dye=mix(dye,cloth*.5,.62*sideFold);
      dye=mix(dye,lit,.45*badgeLine(abs(y-568.-.16*x)-6.));
      ${role==='boy'||role==='ponytail'?`
        float flap=max(p.x-79.+.08*(y-545.),y-515.-.36*p.x);
        float overlap=max(-p.x-48.,y-552.);
        dye=mix(dye,lit,.35*badgeLine(max(abs(flap-5.)-3.,overlap))*chest);
        dye=mix(dye,dark,badgeLine(max(abs(flap)-2.,overlap))*chest);
      `:`
        float seam=abs(p.x-${role==='girl'?'11.':'0.'});
        dye=mix(dye,cloth*.62,badgeLine(seam-10.)*chest);
        dye=mix(dye,dark,badgeLine(abs(seam-10.)-1.7)*chest);
      `}
      dye=mix(dye,dark,badgeLine(abs(y-344.)-3.));
      dye=mix(dye,dark,badgeLine(abs(x-291.)-2.));
      dye=mix(dye,vec3(${cuff}),badgeLine(293.-x));
      return dye;
    }
 `;
}
const uniforms=new WeakMap();
export function setWorkshopUniform(actor,enabled){
 if(!actor||actor.workshopUniform===enabled)return;
 actor.workshopUniform=enabled;
 const bodies=[];
 actor.group.traverse(mesh=>{
   const flag=uniforms.get(mesh);
   if(flag)flag.value=enabled?1:0;
   if(flag&&students[mesh.userData.cast300])bodies.push(mesh);
 });
 // Additions must happen outside traversal. Reapply the current day/night
 // materials even when an existing classmate is reused in the same room.
 for(const mesh of bodies)setWorkshopClothes(mesh,mesh.userData.cast300,enabled);
 if(enabled&&bodies.length)actor.characterLighting=null;
}
export function bindWorkshopUniform(mesh,role){
 const teacher=role==='male';
 if(!teacher&&!students[role])return ()=>{};
 const flag={value:0};uniforms.set(mesh,flag);
 return shader=>{
   shader.uniforms.clubJacket=flag;
   const pattern=`
    uniform float clubJacket;
    float badgeLine(float d){
      float aa=max(.002,.6*fwidth(d));
      return 1.-smoothstep(-aa,aa,d);
    }
   `+(teacher?`
    vec3 clubFabric(vec3 p){
      vec3 base=vec3(.034,.008,.021),band=vec3(.36,.012,.022),gold=vec3(.99,.66,.24);
      float side=abs(p.x);
      float cuff=side-144.;
      float front=step(0.,p.z);
      float collar=663.;
      float hem=436.;
      float seam=p.y-hem;
      vec3 dye=mix(base,band*.64,smoothstep(hem,collar+40.,p.y)*.52);
      float edge=p.y-collar+67.-.39*side;
      // Diagonal yoke across the back, inset stripes around the wrists.
      dye=mix(dye,band,badgeLine(-edge));
      dye=mix(dye,gold,.82*badgeLine(abs(edge+4.)-1.9));
      dye=mix(dye,band,badgeLine(abs(cuff)-11.));
      dye=mix(dye,gold,badgeLine(abs(abs(cuff)-14.)-1.8));
      dye=mix(dye,base,badgeLine(seam));
      dye=mix(dye,band,.86*badgeLine(abs(seam-13.)-7.));
      dye=mix(dye,gold,.8*badgeLine(abs(seam-24.)-1.5));
      float opening=p.x-.29*(p.y-hem)+27.;
      float lapel=abs(opening);
      float chest=front*step(0.,seam)*step(20.,p.z);
      dye=mix(dye,base*.66,badgeLine(lapel-9.)*chest);
      dye=mix(dye,gold,badgeLine(abs(lapel-8.)-1.4)*chest);
      float button=length(vec2(opening,mod(p.y-hem,45.)-24.));
      dye=mix(dye,gold,badgeLine(button-3.45)*chest);
      vec2 q=(p.xy-vec2(0.,collar-119.))/60.;
      float x=abs(q.x),y=q.y,r=length(q),a=atan(y,q.x);
      float line=min(abs(r-.866)-.021,abs(r-.771)-.036);
      float badge=min(line,min(r-.21,max(abs(r-.44)-.145,abs(sin(a*6.))-.45)));
      dye=mix(dye,base*.67,.78*badgeLine(r-.85)*(1.-front));
      dye=mix(dye,gold,badgeLine(max(badge,r-.91))*(1.-front));
      return dye;
    }
   `:studentFabric(role));
   const assign=`if(clubJacket>.5){
     ${teacher?`if(skinPoint.w<.5&&skinPoint.y>422.&&skinPoint.y<700.){
       diffuseColor.rgb=clubFabric(skinPoint.xyz)*clamp(.51+.62*diffuseColor.r,.54,1.);
     }`:`if(pattern300.w>0.){
       vec3 rest=pattern300.xyz*640.-vec3(320.,0.,128.);
       diffuseColor.rgb=clubFabric(rest)*pattern300.w;
     }else if(skinPoint.w<.5&&skinPoint.y>602.&&skinPoint.y<646.&&diffuseColor.b>diffuseColor.r*2.){
       diffuseColor.rgb=clubFabric(vec3(skinPoint.x,630.,skinPoint.z));
     }`}
   }`;
   shader.fragmentShader=pattern+shader.fragmentShader.replace('// workshop-fabric-slot',assign);
 };
}
