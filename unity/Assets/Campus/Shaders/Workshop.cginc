#ifndef AFTERBELL_WORKSHOP
#define AFTERBELL_WORKSHOP
// The workshop patterns use the source rig's garment coordinates, before
// skinning, so seams and decorations bend with the clothing in motion.
float badgeLine(float d){
 float w=max(.002,.6*fwidth(d));
 return 1.-smoothstep(-w,w,d);
}
float3 jacket(float3 p,float style){
 bool boy=style<.5,girl=style>.5&&style<1.5,glasses=style>1.5&&style<2.5;
 float3 cloth=boy?float3(.021,.022,.042):girl?float3(.023,.024,.048):glasses?float3(.019,.014,.026):float3(.018,.020,.039);
 float3 lightFold=boy?float3(.067,.082,.17):girl?float3(.065,.076,.17):glasses?float3(.056,.038,.087):float3(.056,.070,.14);
 float3 cuff=boy?float3(.54,.022,.031):girl?float3(.8,.78,.83):glasses?float3(.013,.010,.021):float3(.014,.015,.024);
 float3 shoe=boy?float3(.36,.022,.03):girl?float3(.262,.079,.026):glasses?float3(.012,.011,.016):float3(.22,.132,.035);
 float x=abs(p.x),y=p.y,z=p.z;
 float3 dark=cloth*.38;
 float3 dye=lerp(cloth,lightFold,.12+.18*smoothstep(380.,604.,y));
 float front=smoothstep(15.,44.,z);
 if(y<340.){
  if(girl)dye=float3(.047,.032,.027);
  else{
   float ankle=boy?142.:glasses?99.:132.;
   dye=lerp(cloth,float3(.008,.008,.011),badgeLine(y-ankle));
   dye=lerp(dye,dark,badgeLine(abs(y-ankle)-3.));
  }
  if(boy){
   float d=z-7.+4.*sign(p.x);
   float laces=abs(d-14.*floor(d/14.)-7.);
   float laced=max(abs(x-62.)-22.,max(18.-z,z-72.));
   shoe=lerp(shoe,float3(.013,.011,.018),badgeLine(max(laced,laces-2.2)));
  }
  if(girl){
   shoe=lerp(shoe,shoe*.48,badgeLine(abs(z-51.)-7.));
   shoe=lerp(shoe,float3(.63,.38,.09),badgeLine(max(abs(x-61.)-9.,abs(z-52.)-2.)));
  }
  dye=lerp(dye,shoe,badgeLine(y-((girl?72.:96.)+.17*z)));
  dye=lerp(dye,float3(.008,.008,.014),badgeLine(y-14.));
 }else{
 float chest=front*badgeLine(x-110.);
 float fold=abs(y-(435.-.38*p.x))-.05*max(0.,96.-x);
 dye=lerp(dye,cloth*.5,.62*badgeLine(fold)*front*smoothstep(30.,87.,x));
 dye=lerp(dye,lightFold,.45*badgeLine(abs(y-568.-.16*x)-6.));
 if(boy||style>2.5){
  float flap=max(p.x-79.+.08*(y-545.),y-515.-.36*p.x);
  float overlap=max(-p.x-48.,y-552.);
  dye=lerp(dye,lightFold,.35*badgeLine(max(abs(flap-5.)-3.,overlap))*chest);
  dye=lerp(dye,dark,badgeLine(max(abs(flap)-2.,overlap))*chest);
 }else{
  float seam=abs(p.x-(girl?11.:0.));
  dye=lerp(dye,cloth*.62,badgeLine(seam-10.)*chest);
  dye=lerp(dye,dark,badgeLine(abs(seam-10.)-1.7)*chest);
 }
 dye=lerp(dye,dark,badgeLine(abs(y-344.)-3.));
 dye=lerp(dye,dark,badgeLine(abs(x-291.)-2.));
 dye=lerp(dye,cuff,badgeLine(293.-x));
 }
 return dye;
}
#endif
