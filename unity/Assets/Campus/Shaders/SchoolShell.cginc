#ifndef CAMPUS_SCHOOL_SHELL
#define CAMPUS_SCHOOL_SHELL
// In metres, with the same axes as the classroom on the web. The two
// coordinates meet at the same phase when a printed wall turns a corner.
sampler2D _WallPaper;

float3 schoolPaint(float3 base,float3 at,float2 edge){
    float trim=_SchoolShell.w,y=at.y;
    if(trim<.5||y<0.||at.x< -6.77||at.x>12.46||at.z< -12.2||at.z>14.12)return base;
    float u=at.x+at.z,dist=min(edge.x,edge.y)+.005;
    if(trim==5.&&dist>=0.&&dist<.045){
        if(y>=1.145)return base*float3(1.015,.96,.895)*(1.-.27*smoothstep(3.60,4.04,y));
        float r=saturate(y-.14);
        float2 tile=float2(u*2.,.04+.64*(1.-abs(2.*r-1.)));
        float3 glaze=tex2D(_WallPaper,tile).rgb;
        float tint=frac(dot(floor(float2(u,r)*8.),float2(.341,.731)));
        return glaze*float3(1.065,.942,.977)*(.78+.045*tint-.22*smoothstep(1.03,1.14,y));
    }
    if(trim==2.)return y<1.14&&at.x<7.30?float3(.011,.47,.72)*lerp(.76,1.,base.g):base;
    if(y>=1.5)return base;
    float4 ink=tex2D(_WallPaper,float2(u/.96,y/1.5));
    return lerp(base,ink.rgb,ink.a);
}
float3 schoolWall(float3 base,float3 at,float day,bool hall,float2 edge){
    float y=at.y;
    base*=lerp(float3(.895,.875,.838),float3(1.,1.005,1.01),day);
    if(!hall&&_SchoolShell.y>.5){
        float headroom=_SchoolShell.x-y;
        float cove=1.-smoothstep(.02,.58,headroom);
        if(_CampusRoom.y>.5){
            float reveal=(1.-smoothstep(.08,.52,abs(edge.x)))*(1.-smoothstep(.14,.94,abs(y-3.64)));
            base*=lerp(float3(.86,.875,.88),float3(.742,.846,.892),reveal);
            cove=max(cove,1.-smoothstep(.19,1.22,headroom));
        }
        if(_SchoolShell.z>.5){
            float bounce=smoothstep(.15,1.65,y)*(1.-smoothstep(2.3,3.95,y));
            base*=lerp(float3(.94,.916,.88),1.,smoothstep(.10,1.06,y));
            base*=lerp(float3(1.07,1.,.944),float3(1.02,1.02,1.01),day);
            base*=lerp(float3(.948,.904,.87),float3(1.,1.,1.01),day)*lerp(.95,1.02,bounce);
        }
        base*=float3(.962,.974,1.)*lerp(.77,1.,smoothstep(0.,.93,max(edge.x,edge.y)))*(1.-.32*cove);
        if(at.z< -9.90){
            float2 gap=abs(at.xy-float2(.55,2.4))-float2(3.75,1.09);
            float rim=1.-smoothstep(0.,.104,length(max(gap,0.)));
            float tray=(1.-smoothstep(0.,.235,abs(y-1.278)))*(1.-smoothstep(0.,.16,gap.x));
            base*=1.-.20*rim-.24*tray;
            if(_CampusRoom.y>.5){
                float rise=1.-smoothstep(.35,1.22,y);
                float along=1.-smoothstep(3.15,3.75,abs(at.x-.55));
                float west=smoothstep(-2.4,3.6,.55-at.x);
                base*=1.+along*rise*lerp(float3(.62,.57,.43),float3(.99,.92,.69),west);
                base*=lerp(.82,1.,smoothstep(.16,.23,y));
            }
        }
    }else if(hall){
        base*=lerp(float3(.87,.80,.75),float3(.998,.959,.905),smoothstep(0.,4.,14.12-at.z));
        base*=lerp(.73,1.,smoothstep(0.,.48,4.5-y));
    }
    if(_CampusPlace.w<.5){
        float chroma=max(max(base.r,base.g),base.b)-min(min(base.r,base.g),base.b);
        base*=lerp(float3(.955,1.01,1.075),1.,smoothstep(.08,.32,chroma));
    }
    return base*(1.-.165*(1.-smoothstep(.06,.65,y)));
}
float3 schoolSoffit(float3 base,float3 at,float day,float4 field,bool hall,float2 edge){
    if(hall){
        float2 t=float2((at.x-7.4)/.67,at.z/2.8);
        t.y+=frac(floor(t.x)*.5);
        float2 d=abs(frac(t+.5)-.5);
        float2 aa=max(.00025,fwidth(t));
        float2 rule=(1.-smoothstep(0.,aa+float2(.0045,.0012),d))*min(1.,float2(.015,.005)/aa);
        base*=float3(.755,.746,.724)*lerp(.82,1.25,.32*day+.68*field.b)*lerp(.78,1.,field.a);
        float foyer=_SchoolShell.w==4.?smoothstep(-1.,11.,at.z):0.;
        return base*lerp(1.,float3(.48,.55,.51),foyer)*(1.-(_SchoolShell.w==4.?lerp(.23,.56,foyer):.18)*max(rule.x,rule.y));
    }
    float wall=min(edge.x,edge.y);
    if(_SchoolShell.z>.5){
        base*=lerp(float3(.695,.72,.737),float3(1.045,1.02,1.01),smoothstep(.02,1.55,wall));
        if(_CampusRoom.y>.5)base*=lerp(float3(.68,.70,.71),float3(.726,.765,.790),smoothstep(.16,2.35,wall));
    }
    if(_CampusPlace.w<.5)base*=float3(1.085,1.01,.94);
    base*=lerp(float3(.80,.82,.80),float3(.88,.90,.91),field.a);
    base*=lerp(float3(.90,.90,.89),float3(.985,.99,1.),day)*lerp(.63,1.,field.a);
    base*=1.+float3(.155,.19,.235)*field.b;
    if(_SchoolShell.y>.5)base*=float3(.99,.99,1.)*lerp(.73,1.,smoothstep(.02,1.05,wall));
    return base;
}
void schoolTrim(float mode,float3 p,float3 n,float2 uv,inout float4 color){
    float3 at=webVector(p);
    bool plaster=mode==22.||mode==42.||mode==43.;
    float2 edge=min(at.xz+float2(6.65,10.),float2(7.2,8.80)-at.xz);
    if(plaster)color.rgb=schoolPaint(color.rgb,at,edge);
    if(_CampusGrade.w>.5)return;
    bool hall=p.x>7.30;
    float2 coord=at.xz*_CampusUV.xy+_CampusUV.zw;
    if(_CampusRoom.x<.5||any(coord<0.)||any(coord>1.)||(!hall&&edge.y<-.44))return;
    float4 field=tex2D(_CampusBounce,coord);
    float day=lerp(field.r,field.g,smoothstep(.4,2.25,p.y));
    if(plaster)color.rgb=schoolWall(color.rgb,at,day,hall,edge);
    else if(mode==24.)color.rgb=schoolSoffit(color.rgb,at,day,field,hall,edge);
    else if(mode==41.){
        color.rgb*=lerp(float3(.75,.74,.66),float3(.90,.87,.82),day);
        if(_SchoolShell.z>.5&&!hall&&p.y>.75){
            float gray=dot(color.rgb,float3(.21,.72,.07));
            color.rgb=lerp(gray.xxx,color.rgb,.72)*lerp(1.16,1.24,saturate(n.y));
        }
    }else if(mode==20.){
        float2 border=min(uv,1.-uv);
        float rim=1.-smoothstep(0.,.073,min(border.x,border.y));
        float3 eye=normalize(_WorldSpaceCameraPos.xyz-p);
        float grazing=1.-saturate(abs(dot(n,eye)));
        float sky=smoothstep(-.27,.44,reflect(-eye,n).y);
        float3 film=lerp(float3(.265,.438,.494),float3(.53,.735,.778),sky);
        color.rgb=lerp(color.rgb,film,.81)*(.96+.065*uv.y-.17*rim);
        color.a=min(.94,color.a+.17*grazing*grazing+.035*rim);
    }
}
// Low-opacity courtyard openings have separate glazing. Their reflections
// must be added after lighting or the direct key makes them look emissive.
void schoolCourtyard(float3 p,float3 n,inout float3 rgb,inout float alpha){
    float3 eye=normalize(_WorldSpaceCameraPos.xyz-p);
    float grazing=1.-saturate(abs(dot(n,eye)));
    float up=reflect(-eye,n).y;
    rgb=lerp(rgb,lerp(float3(.30,.51,.55),float3(.59,.76,.80),smoothstep(-.2,.45,up)),.75);
    alpha+=.24+.26*grazing*grazing;
    if(p.x>12.36&&-p.z>4.69){
        rgb=lerp(float3(.148,.303,.295),float3(.27,.485,.58),smoothstep(1.67,3.55,p.y));
        alpha+=.23+.17*grazing-.26*grazing*grazing;
    }
    if(_CampusRoom.y>.5&&p.x<0.){
        float transom=smoothstep(-.04,.36,up);
        rgb=lerp(float3(.29,.53,.62),float3(.475,.685,.795),transom);
        alpha+=.125+.096*transom-.11*grazing*grazing;
    }
    alpha=saturate(alpha);
}
#endif
