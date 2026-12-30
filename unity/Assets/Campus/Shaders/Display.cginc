#ifndef CAMPUS_DISPLAY_INCLUDED
#define CAMPUS_DISPLAY_INCLUDED
float4 _CampusGrade;
float _CampusExposure,_CampusLinearScene;
float3 displayCampus(float3 c){
    // Khronos PBR Neutral curve used by the web renderer. Work in linear
    // space so the toe treats baked ink, skin, steel and shadows identically.
    c=max(0.,c*(_CampusExposure*_CampusGrade.x));
    float x=min(c.r,min(c.g,c.b));
    c-=x<.08?x-6.25*x*x:.04;
    float peak=max(c.r,max(c.g,c.b));
    if(peak>.76){
        float shoulder=1.-.0576/(peak-.52);
        c*=shoulder/peak;
        float keep=rcp(1.+.15*(peak-shoulder));
        c=lerp(shoulder.xxx,c,keep);
    }
    float luminance=dot(c,float3(.2126,.7152,.0722));
    return saturate(lerp(luminance.xxx,c,_CampusGrade.y));
}
float3 toneCampus(float3 linearRGB){
    return _CampusLinearScene>.5?linearRGB:displayCampus(linearRGB);
}
#endif
