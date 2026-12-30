// Generated from the workshop draw code by Tools/spirits.mjs.

  float hash(float2 p){
   float3 v=frac(p.xyx*float3(.1031,.11369,.13787));
   v+=dot(v,v.yzx+19.19);return frac((v.x+v.y)*v.z);
  }
  float noise2D(float2 p){
   float2 i=floor(p),s=frac(p);s=s*s*(3.-2.*s);
   return lerp(lerp(hash(i),hash(i+float2(1,0)),s.x),lerp(hash(i+float2(0,1)),hash(i+1.),s.x),s.y);
  }
  float turbulence(float2 p){
   float2x2 rot=float2x2(1.6,1.23,-1.23,1.6);
   return .56*noise2D(p)+.29*noise2D(mul(p,rot)+3.2)+.15*noise2D(mul(mul(p,rot),rot)+7.1);
  }
  float lens(float x){return 1./(1.+x*x);}
  float2x2 turn(float a){float c=cos(a),s=sin(a);return float2x2(c,s,-s,c);}
 
  

  
  
  float seed(float s){return frac(17.8531*frac((s+.245)*.7213));}
  float3 path(float u,float id){
   float a=seed(id),b=seed(id*1.9+24.);
   float theta=6.283185*a;
   float time=age*4.;
   if(mode<.5){
    float z=sin(theta+time*.37);
    float angle=theta+time*(.71+.1*b)-u*(4.+b*3.);
    float d=(.285+.53*pow(1.-u,1.9)+.085*b)*(.74+.43*a)+sin(u*17.+time+theta)*.018;
    float3 pos=d*float3(cos(angle),.21*sin(angle+theta)+z*.1,sin(angle));
    pos.xy=mul(pos.xy,float2x2(.858,.512,-.512,.858));
    pos.yz=mul(pos.yz,float2x2(.922,.387,-.387,.922));
    return pos*span;
   }
   if(mode<1.5){
    float angle=theta+.06*age;
    float k=frac(id*1.378+floor(age*14.)*.708);
    float rough=(seed(floor(u*12.)+37.*k)-.5)*.11*sqrt(u);
    float d=u*span*(.40+.65*b);
    return d*float3(cos(angle),.25+.65*sin(id*2.9),sin(angle))+span*float3(rough,.85*rough,-.7*rough);
   }
   if(mode<2.5){
    float angle=theta+u*6.283185*(1.+a)+time;
    float d=span*(.3+.68*b)*(.45+.55*sin(3.14159*u));
    float jitter=sin(u*31.+theta+time)*.1;
    return float3(d*(cos(angle)+jitter),u*reach,d*(sin(angle)-jitter));
   }
   float angle=theta+time*.77+u*2.5;
   float d=span*(.7+.36*b)*(.67+.33*sin(u*4.+time+id));
   return float3(cos(angle)*d,u*reach*(.33+.67*b),sin(angle)*d);
  }
  
float4 glowPaint(float2 vUv,float tint){
  float2 u=vUv;
   float r=length(u);
   if(r>=1.)discard;
   float a=atan2(u.y,u.x+.00001);
   float rim=1.-smoothstep(.72,1.,r);
   if(mode>2.5){
    float crossLight=lens(u.x*55.)*lens(u.y*5.)+lens(u.x*4.)*lens(u.y*82.);
    float intensity=1.4*lens(r*6.)+crossLight;
    return float4(lerp(base,float3(1.,1.,1.),min(1.,intensity)),min(1.,intensity*1.9)*opacity*rim);
   }else{
    float time=age*4.5;
    float2 v=mul(u,turn(1.7*r-time*.6));
    float wisps=turbulence(v*6.+float2(.38*time,-.21*time));
    float outer=turbulence(mul(v,turn(-time*.32))*18.+wisps*2.+r*3.);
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
    float2 diagonal=mul(u,turn(.74));
    streak+=.45*(lens(diagonal.x*100.)+lens(diagonal.y*110.))*lens(3.6*r);
    float3 accent=base;
    if(mode>1.5)accent=lerp(float3(.014,.11,1.),float3(.92,.005,.48),smoothstep(-.7,.7,sin(a+3.*r-time)));
    float shape=1.-smoothstep(.22,.246,core);
    float power=clamp(1.17*halo+plume*.35,0.,1.);
    float3 rgb=lerp(ink,accent,power);
    rgb=lerp(rgb,light,corona*corona);
    float3 center=lerp(ink,accent,smoothstep(.06,.22,core)*flare);
    if(mode>.5)center=lerp(center,light,(1.-smoothstep(.02,.18,core))*.89);
    rgb=lerp(rgb,center,shape);
    rgb+=light*streak*.61+float3(1.,1.,1.)*(eddy*.73+streak*.64+ring*.73+lens(15.*r));
    if(mode>.5&&mode<1.5){
     float spoke=pow(abs(sin(9.*a+2.*wisps)),14.)+pow(abs(cos(16.*a+.25*time)),28.);
     rgb+=spoke*light*halo*1.6;
     plume+=spoke*halo;
    }
    float alpha=max(shape,.52*halo+.96*plume+.85*corona+streak+.8*strand);
    return float4(rgb,min(1.,alpha)*opacity*rim);
   }
}
float4 runePaint(float2 vUv,float tint){
  float r=length(vUv);if(r>=1.)discard;
   float d=atan2(vUv.y,vUv.x+.00001);
   float aa=min(.03,fwidth(r));
   float angle=d+.43*age;
   float rim=1.-smoothstep(.006,.015+aa,abs(r-.973));
   float marks=step(.1,cos(52.*angle))*(1.-smoothstep(.003,.018+aa,abs(r-.92)));
   float t=age*.48;
   float cloud=turbulence(mul(vUv,turn(-t*.32))*(mode>1.5?8.:3.)+float2(t,-t));
   float wave=sin(31.*r-age*5.+5.*cloud+sin(6.*d));
   float fire=pow(clamp(.5+.5*wave,0.,1.),6.)*.54;
   float filament=lens((r-.77-.03*wave)*84.);
   float3 col=lerp(ink,base,cloud+.4*fire);
   col=lerp(col,light,fire+.64*filament);
   float alpha=.15+.29*fire+filament*.47;
   if(mode<.5){
    float sigil=abs(r-.59-.18*cos(4.*angle));
    float braid=lens(sigil*107.)+lens((r-.39)*97.);
    alpha+=braid*.75;
    col+=light*braid;
   }
   if(mode>1.5){
    float crease=1.-smoothstep(.01,.10,abs(.51-cloud));
    col=lerp(ink,base,fire*.31+.15*cloud+.18*crease)+light*pow(crease,5.)*.12;
    alpha=.77+.16*cloud;
   }
   col=lerp(col,light,.85*marks+.69*rim)+float3(.36,.36,.36)*rim;
   return float4(col,opacity*min(1.,alpha+.85*marks+rim));
}
float4 streamPaint(float2 vUv,float tint){
  float w=abs(vUv.y);
   float tip=smoothstep(.0,.13,vUv.x)*(1.-smoothstep(.72,1.,vUv.x));
   float alpha=(1.-smoothstep(.04,.94,w))*tip;
   float3 col=lerp(base,light,1.-smoothstep(.05,.65,w));
   if(mode>.5&&mode<1.5&&tint>.67)col=lerp(ink,base,1.-smoothstep(0.,.28,w));
   col+=float3(1.,1.,1.)*(1.-smoothstep(.014,.139,w))*.88;
   return float4(col,alpha*opacity*(.48+.52*tint));
}

 float ash(float2 p){
   float3 q=frac(float3(p.xyx)*float3(.1031,.1030,.0973));
   q+=dot(q,q.yzx+33.33);
   return frac((q.x+q.y)*q.z);
 }
 float grain(float2 p){
   float2 i=floor(p),f=frac(p); f=f*f*(3.-2.*f);
   return lerp(lerp(ash(i),ash(i+float2(1,0)),f.x),lerp(ash(i+float2(0,1)),ash(i+1.),f.x),f.y);
 }
 float edge(float x,float width){
   return 1.-smoothstep(width,width+max(.0008,fwidth(x)),abs(x));
 }
 float emberLine(float x,float width){return exp(-abs(x)/width);}
 float3 heat(float v){
   float3 base=lerp(float3(.15,.012,.051),float3(.98,.042,.035),smoothstep(.02,.41,v));
   base=lerp(base,float3(1.,.52,.075),smoothstep(.39,.76,v));
   return lerp(base,float3(1.,.985,.76),smoothstep(.69,1.1,v));
 }
 float4 paint(float3 rgb,float a){return float4(rgb,saturate(a*opacity));}
float4 sealPaint(float2 xy){
 float r=length(xy),theta=atan2(xy.y,xy.x),t=age*.22;
   float noise=grain(xy*15.+t)*.65+grain(xy*42.-2.*t)*.35;
   float rr=r+.014*(noise-.5);
   // Two interlocked squares, an inner rosette and discontinuous brush rings.
   float2 p=abs(xy);
   float d=min(abs(max(p.x,p.y)-.34),abs(.7071*(p.x+p.y)-.34));
   float spokes=sin(theta*12.+t);
   float petals=abs(rr-.235-.055*cos(8.*theta-t));
   float brush=emberLine(petals,.005)*.84+emberLine(d,.003);
   float fine=edge(r-.17,.001)+edge(r-.491,.002)*step(.0,spokes);
   float band=emberLine(rr-.52,.011)*(.4+.6*noise)+edge(r-.544,.002);
   float ticks=edge(r-.51,.006)*step(.44,cos(theta*96.));
   float rings=emberLine(rr-.79,.018)*noise+edge(r-.81,.002)+emberLine(rr-.96,.009)*.85;
   float pulse=frac(age*.5);
   float wave=emberLine(rr-pulse*.99,.013)+.55*emberLine(rr-pulse*.99+.05,.004);
   float rim=1.-smoothstep(.96,1.,r);
   float power=brush+band+fine+ticks+rings+wave;
   float3 c=heat(power+.11*noise+.07);
   return paint(c,rim*(.27+.27*noise+.88*power));
}
float4 edgeGlowPaint(float2 xy){
 float x=xy.x;
   float y=xy.y+.24-.68*x*x+.032*sin(x*6.+age*8.);
   float w=max(.002,1.-x*x);
   float taper=smoothstep(0.,.38,w);
   float s=emberLine(y,.16*w)*.8+emberLine(y,.033*w)*1.2;
   float split=emberLine(y+.22*w,.017)*.68*step(-.67,x);
   float haze=grain(float2(x*18.,y*9.-age*32.));
   float3 rgb=heat(s+split+.085*haze);
   return paint(rgb,taper*(s*2.+split+.64*emberLine(y+.11*w,.28*w)*haze));
}
float4 flarePaint(float2 xy){
 float r=length(xy);
   float n=grain(xy*6.-age*7.);
   float v=emberLine(r,.45)*.72+emberLine(r-.31-n*.14,.085)*.72+emberLine(xy.y,.015)*(1.-abs(xy.x));
   float core=1.-smoothstep(.28,.41,r-.12*n);
   return paint(heat(v+core),(v+core)*(1.-smoothstep(.67,1.,r)));
}
float4 flamePaint(float2 xy){
 float h=xy.y*.5+.5;
   float2 q=float2(xy.x*5.,h*2.3-age*4.1);
   q.x+=.48*sin(h*5.+age*6.);
   float n=.62*grain(q)+.28*grain(q*2.7)+.10*grain(q*6.);
   float v=(n+.1-h*.83-.48*pow(abs(xy.x),3.));
   float fade=(1.-smoothstep(.79,1.,abs(xy.x)))*(1.-smoothstep(.84,1.,h));
   return paint(heat(1.5*v+.08),smoothstep(.0,.24,v)*fade*smoothstep(0.,.11,h));
}
