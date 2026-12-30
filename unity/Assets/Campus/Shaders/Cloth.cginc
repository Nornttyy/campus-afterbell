#ifndef CAMPUS_CLOTH_INCLUDED
#define CAMPUS_CLOTH_INCLUDED
// Coordinates are the original stitch pattern. Only the yoke and hem
// follow the inverse chest and hip frames. Keep the same derivative widths
// at distance, including when a stripe is less than one pixel across.
float panel(float d){
    float w=clamp(.74*fwidth(d),.76,18.);
    return smoothstep(-w,w,d);
}
float stitch(float d,float width){
    float w=clamp(.74*fwidth(d),.76,30.);
    return smoothstep(-w,w,d+width)-smoothstep(-w,w,d-width);
}
float3 uniformColor(float4 pattern,float3 seamPoint,float3 skin,float style,float sleeve){
    float3 p=pattern.xyz*640.-float3(320.,0.,128.);
    float x=abs(p.x),y=p.y,z=p.z;
    bool boy=style<.5;
    bool male=boy||(style>1.5&&style<2.5);
    float3 blue=float3(.001,.253,.803);
    float3 white=float3(.555,.554,.574);
    float3 rib=float3(.009,.137,.49);
    if(_CampusGrade.w>.5){
        blue=boy?float3(0,.223,.701):float3(.001,.289,.811);
        white=boy?float3(.672,.687,.716):float3(.98,.971,.953);
        rib=boy?float3(.001,.061,.326):male?float3(.002,.091,.495):float3(.002,.192,.616);
    }
    float3 fabric;
    if(y<205.){
        float3 sole=boy?float3(.776,.761,.73):float3(.964,.925,.91);
        float3 shoe=male?float3(.639,.005,.017):float3(.032,.415,.348);
        if(_CampusGrade.w>.5)shoe=boy?float3(.61,.0075,.023):male?float3(.716,.012,.025):float3(.001,.25,.193);
        if(male){
            float side=54.-z+.25*(y-13.);
            float top=y-59.,corner=max(0.,14.-abs(top-side));
            shoe=lerp(sole,shoe,panel(max(top,side)+corner*corner/56.));
        }
        fabric=lerp(sole,shoe,panel(y-13.));
        fabric=lerp(fabric,white,panel(y-96.));
        fabric=lerp(fabric,rib,panel(y-107.));
        fabric=lerp(fabric,blue,panel(y-118.));
    }else{
        float front=smoothstep(-3.,45.,seamPoint.z);
        float lateral=abs(seamPoint.x);
        float shoulder=male?564.:lerp(552.,505.+min(lateral,77.)*.62,front);
        float outer=smoothstep(male?62.:75.,149.,lateral);
        float cap=(male?172.:176.)-x;
        float blend=smoothstep(112.,174.,x)*smoothstep(12.,54.,abs(seamPoint.y-skin.y));
        float yoke=min(lerp(seamPoint.y-lerp(shoulder,sleeve,outer),cap,blend),cap);
        float level=lerp(skin.y,seamPoint.y,smoothstep(307.,351.,y)*(1.-smoothstep(394.,446.,y)));
        fabric=lerp(blue,white,panel(yoke));
        fabric=lerp(fabric,rib,panel(x-287.));
        if(male){
            float w=79.-.069*max(y-380.,0.)-4.*(1.-smoothstep(340.,355.,y))
                -4.*smoothstep(590.,625.,y)-24.*smoothstep(620.,642.,y);
            float trim=x-w;
            float body=panel(min(level-385.-.00022*x*x,z-17.));
            fabric=lerp(fabric,boy?float3(.68,.672,.658):float3(.911,.877,.844),body*panel(-trim));
            fabric=lerp(fabric,float3(.007,.046,.232),body*stitch(trim,2.2));
        }else{
            fabric=lerp(fabric,float3(.801,.926,.935),panel(min(level-371.,z-17.))*stitch(p.x,2.));
        }
    }
    float fold=skin.y-(male?610.:606.)-.00086*skin.x*skin.x;
    if(male)fold=min(fold,max(abs(skin.x)-57.+.28*(skin.y-611.),12.-z));
    return lerp(fabric,rib,panel(fold))*pattern.w;
}
#endif
