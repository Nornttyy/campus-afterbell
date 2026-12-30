#ifndef CAMPUS_FIXTURES_INCLUDED
#define CAMPUS_FIXTURES_INCLUDED
sampler3D _CampusTubes;
float4 _TubeState,_TubeStaff,_TubeRoom,_TubeHall,_TubeStep,_TubeBias,_TubeHeights;
float4 _CampusLens,_CampusPlace,_CampusMist,_PaneResolution;
float3 webVector(float3 p){return p*float3(1.,1.,-1.);}
bool inSchoolRoom(float2 p,float4 r){return all(p>=r.xy)&&all(p<=r.zw);}
float3 tubeReturn(float3 p,float3 normal){
    float3 q=webVector(p);q.x-=_TubeState.z;
    bool staff=q.y<_TubeHeights.y&&inSchoolRoom(q.xz,_TubeStaff);
    bool room=inSchoolRoom(q.xz,_TubeRoom);
    bool day=_TubeState.w<1.5;
    bool on=day&&((room&&q.y<_TubeHeights.z+_TubeState.x)||(q.y<_TubeHeights.x&&inSchoolRoom(q.xz,_TubeHall)));
    if(_TubeState.w<.5||q.y<-.035||!(on||staff))return 0.;
    if(room)q.y-=_TubeState.x;
    float4 field=tex3Dlod(_CampusTubes,float4(q*_TubeStep.xyz+_TubeBias.xyz,0.));
    float direct=saturate(dot(webVector(normal),field.rgb*2.-1.));
    float3 lamp=float3(.975,1.,1.)*(3.*field.a*(.19+.91*direct));
    if(!day)lamp=float3(1.,.97,.87)*(.76+field.a*(1.25+4.1*direct));
    else if(room)lamp*=_TubeState.y;
    return lamp*.318309886;
}
float lightRange(float squared,float inverseLimit,float exponent){
    float ratio=squared*inverseLimit,weight=saturate(1.-ratio*ratio);
    return weight*weight/max(.01,pow(max(.000001,squared),.5*exponent));
}
float spill(float3 q,float3 n){
    float3 ray=normalize(q);
    float edge=dot(ray,normalize(float3(4.08,-2.345,.98)));
    return .5411268*smoothstep(.72484,.99896,edge)*saturate(dot(n,-ray))*lightRange(dot(q,q),.013841,1.55);
}
float4x4 _CampusBeamVP;
float4 _CampusBeamMap,_CampusBeamPlane;
sampler2D _CampusTorchDepth;
float patrolVisibility(float3 p,float3 normal,float falloff){
    if(_CampusBeamMap.y<.0001)return 1.;
    float4 coord=mul(_CampusBeamVP,float4(p+normal*_CampusBeamMap.z,1.));
    float z=coord.w;
    if(z<_CampusBeamMap.w)return 1.;
    float2 uv=coord.xy/z*.5+.5;
    #if UNITY_UV_STARTS_AT_TOP
        uv.y=1.-uv.y;
    #endif
    if(any(uv<0.)||any(uv>1.))return 1.;
    float2 pixel=uv/_CampusBeamMap.x;
    float2 grid=floor(pixel),sub=pixel-grid;
    float bias=.002+.0019*z*z+z*_CampusBeamMap.x*lerp(5.,.8,falloff);
    if(_CampusBeamMap.w<0.){
        z=dot(_CampusBeamPlane,float4(p,1.));
        bias=.014;
    }
    float test=(z-bias)/24.;
    // Bilinear soft comparison over a stable 3x3 footprint. Never filter
    // the encoded depth itself; that leaks light across thin pipes and slats.
    float3 wx=float3(1.-sub.x,1.,sub.x),wy=float3(1.-sub.y,1.,sub.y);
    float result=0.;
    [unroll] for(int y=0;y<3;y++){
        [unroll] for(int x=0;x<3;x++){
            float2 pos=(grid+float2(x,y)-.5)*_CampusBeamMap.x;
            float depth=DecodeFloatRG(tex2Dlod(_CampusTorchDepth,float4(pos,0,0)).rg);
            result+=wx[x]*wy[y]*step(test,depth);
        }
    }
    return lerp(1.,result*.25,_CampusBeamMap.y);
}
float3 fixtureLight(float3 p,float3 n,float hand,out float3 beam,out float3 direction){
    beam=0.;direction=0.;
    float3 result=tubeReturn(p,n);
    if(_CampusBulb.x>.001){
        float3 delta=_CampusOffice.xyz-p;
        result+=_CampusBulb.rgb*saturate(dot(n,normalize(delta)))*lightRange(dot(delta,delta),_CampusOffice.w,1.6);
    }
    if(_CampusGrade.w>.5&&_CampusPlace.z<.5&&p.x<1.95){
        float fill=spill(p-float3(-6.55,3.22,5.30),n)+spill(p-float3(-6.55,3.22,-4.10),n);
        result+=float3(1.,.807,.591)*fill;
    }
    // The wielder's hands are drawn in a separate camera, behind the lamp.
    // Their warm response comes from the room, never a singular near-field spot.
    if(_CampusBeam.w>.01&&hand<1.5){
        float3 delta=p-_CampusTorch.xyz;
        float dist=dot(delta,delta);
        float3 ray=delta*rsqrt(max(.000001,dist));
        float edge=dot(ray,_CampusBeam.xyz);
        bool dorm=_CampusTorch.w>.5;
        float rim=dorm?smoothstep(.91062,.99955,edge):smoothstep(.908966,.98870,edge);
        if(dorm){
            float transverse=max(0.,1.-edge*edge)/max(.0001,.20594*edge*edge);
            rim*=.21+.79*exp(-3.35*transverse);
        }
        float incidence=saturate(dot(n,-ray));
        if(rim*incidence>.00001){
            float visibility=patrolVisibility(p,n,incidence);
            direction=-ray;
            beam=float3(1.,_CampusLens.xy)*(_CampusBeam.w*rim*incidence*visibility*lightRange(dist,_CampusLens.z,_CampusLens.w));
            result+=beam;
        }
    }
    return result;
}
float3 fixtureLight(float3 p,float3 n,float hand){
    float3 unused,dir;
    return fixtureLight(p,n,hand,unused,dir);
}
#endif
