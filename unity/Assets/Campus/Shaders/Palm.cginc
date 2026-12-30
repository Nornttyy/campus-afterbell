#ifndef AFTERBELL_PALM_SHADOWS
#define AFTERBELL_PALM_SHADOWS
// One set per view, sampled from the same row as the hand skeleton.
// Measurements use the undeformed skin's own frame, before the live
// projection that moves the pen along a sheet or up to a board.
float4 _ViewPads[24];
float4 _GripHalf;
float4x4 _ToGrip;

float3 palmToLink(float3 p,float3 a,float3 b){
    float3 axis=b-a;
    return a-p+axis*saturate(dot(axis,p-a)/max(1.e-8,dot(axis,axis)));
}
float fingerCover(float3 p,float3 normal,float4 a,float4 b,float4 c){
    float3 u=palmToLink(p,a.xyz,b.xyz),v=palmToLink(p,b.xyz,c.xyz);
    float3 d=dot(u,u)<dot(v,v)?u:v;
    float inv=rsqrt(max(1.e-8,dot(d,d)));
    float facing=smoothstep(-.20,.85,dot(normal,d)*inv);
    float cover=saturate(a.w*inv);
    return facing*cover*cover;
}
float4 palmRegion(float3 rest,float3 p,bool right){
    float digits=max(smoothstep(.025,.073,rest.y),smoothstep(.071,.102,abs(rest.x)));
    float wrist=smoothstep(-.072,-.046,rest.y)*(1.-smoothstep(-.046,.004,rest.y));
    float touch=0.;
    if(!right&&_GripHalf.x>.001){
        float3 q=abs(mul(_ToGrip,float4(p,1.)).xyz);
        float3 gap=q-_GripHalf.xyz;
        if(_GripHalf.w>0.)gap.xz=float2(length(q.xz)-_GripHalf.x,0.);
        touch=1.-smoothstep(0.,.024,length(max(gap,0.)));
    }
    return float4(digits,wrist,smoothstep(-.012,.034,-rest.z),touch);
}
float3 palmPigment(float3 skin,float3 p,float3 n,float4 region,float4 own,bool right,bool teacher,bool night){
    int first=right?12:0;
    float cover=0.;
    [unroll] for(int i=0;i<4;i++){
        int k=first+i*3;
        cover=max(cover,(1.-own[i])*fingerCover(p,n,_ViewPads[k],_ViewPads[k+1],_ViewPads[k+2]));
    }
    float receive=region.x*(1.-.55*region.z);
    float fold=smoothstep(.008,teacher?.36:.74,cover);
    float3 local=lerp(1.,teacher?float3(.51,.34,.22):float3(.197,.088,.072),fold*receive);
    local*=1.-region.w*float3(.48,.59,.62);
    if(night)return skin*lerp(1.,local,.36);
    float3 ink=teacher?float3(.958,.773,.421):float3(.858,.477,.37);
    float3 pigment=lerp(ink,skin,.51)*(teacher?.66:.75);
    return pigment*local*(1.-region.y*float3(.044,.096,.102));
}
float3 heldShade(float3 p){
    float near2=1.;
    [unroll] for(int i=0;i<4;i++){
        float3 delta=_ViewPads[i*3+2].xyz-p;
        near2=min(near2,dot(delta,delta));
    }
    return 1.-float3(.53,.59,.63)*(1.-smoothstep(.013,.031,sqrt(near2)));
}
#endif
