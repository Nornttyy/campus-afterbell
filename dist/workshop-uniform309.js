// Original club uniforms. Pattern coordinates are bound to the rest mesh, so
// the lapels, cuff bands and school crests follow the same skin as the jacket.
const clubs={
 boy:['.034,.023,.061','.56,.028,.037','1.,.61,.17','max(abs(y-.57*x)-.074,abs(y+.39)-.56)'],
 glasses:['.013,.025,.075','.035,.159,.47','.46,.91,1.','min(abs(r-.42)-.054,abs(x*y)-.019)'],
 girl:['.048,.013,.084','.37,.029,.177','1.,.49,.67','abs(r-.35-.125*cos(5.*a))-.06'],
 ponytail:['.009,.041,.07','.007,.224,.204','.23,.99,.68','min(max(r-.54,.40-length(q-vec2(.18,.13))),length(q-vec2(.23,.22))-.106)'],
 male:['.034,.008,.021','.36,.012,.022','.99,.66,.24','min(r-.21,max(abs(r-.44)-.145,abs(sin(a*6.))-.45))']
};
const uniforms=new WeakMap();
export function setWorkshopUniform(actor,enabled){
 if(!actor||actor.workshopUniform===enabled)return;
 actor.workshopUniform=enabled;
 actor.group.traverse(mesh=>{
   const flag=uniforms.get(mesh);
   if(flag)flag.value=enabled?1:0;
 });
}
export function bindWorkshopUniform(mesh,role){
 if(!clubs[role])return ()=>{};
 const [fabric,trim,metal,mark]=clubs[role];
 const teacher=role==='male';
 const flag={value:0};uniforms.set(mesh,flag);
 return shader=>{
   shader.uniforms.clubJacket=flag;
   const pattern=`
    uniform float clubJacket;
    float badgeLine(float d){
      float aa=max(.002,.6*fwidth(d));
      return 1.-smoothstep(-aa,aa,d);
    }
    vec3 clubFabric(vec3 p){
      vec3 base=vec3(${fabric}),band=vec3(${trim}),gold=vec3(${metal});
      float side=abs(p.x);
      float cuff=side-${teacher?'144.':'279.'};
      float front=step(0.,p.z);
      float collar=${teacher?'663.':'626.'};
      float hem=${teacher?'436.':'345.'};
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
      float badge=min(line,${mark});
      dye=mix(dye,base*.67,.78*badgeLine(r-.85)*(1.-front));
      dye=mix(dye,gold,badgeLine(max(badge,r-.91))*(1.-front));
      ${teacher?'':`
        if(p.y<199.){
          float piping=abs(side-103.);
          dye=mix(base,gold,badgeLine(piping-2.2));
          dye=mix(dye,band,badgeLine(p.y-107.));
          dye=mix(dye,vec3(.78,.74,.69),badgeLine(p.y-14.));
        }`}
      return dye;
    }
   `;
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
