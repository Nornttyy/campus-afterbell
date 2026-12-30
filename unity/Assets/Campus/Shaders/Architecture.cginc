#ifndef AFTERBELL_ARCHITECTURE
#define AFTERBELL_ARCHITECTURE
sampler2D _CampusLower,_CampusUpper;
float4 _CoachUV;
float turfHash(float2 p){
    float3 q=frac(p.xyx*float3(.1031,.1030,.0973));
    q+=dot(q,q.yzx+33.33);
    return frac((q.x+q.y)*q.z);
}
float turfPatch(float2 p){
    float2 q=floor(p),f=frac(p);f=f*f*(3.-2.*f);
    return lerp(lerp(turfHash(q),turfHash(q+float2(1,0)),f.x),
                lerp(turfHash(q+float2(0,1)),turfHash(q+1.),f.x),f.y);
}
float3 schoolWindows(float3 rgb,float2 uv,float3 p){
    float2 cell=frac(uv);
    float2 footprint=max(fwidth(uv),.001),border=min(cell,1.-cell);
    float2 extent=smoothstep(float2(.093,.13)-.55*footprint,float2(.093,.13)+.55*footprint,border);
    float2 divider=smoothstep(float2(.026,.021)-.50*footprint,float2(.026,.021)+.50*footprint,abs(cell-float2(.5,.63)));
    float2 rim=smoothstep(float2(.052,.087)-.5*footprint,float2(.052,.087)+.5*footprint,border);
    float detail=1.-smoothstep(.22,.68,max(footprint.x,footprint.y));
    float blind=frac(dot(floor(uv),float2(.379,.571))+dot(floor(webVector(p)*.039),float3(.173,.21,.544)));
    float cool=1.-smoothstep(-.02,.016,rgb.r-rgb.g);
    float3 glass=lerp(float3(.019,.048,.036),float3(.062,.175,.124),.25+.68*blind);
    glass=lerp(glass,float3(.062,.128,.166)+blind*float3(.075,.12,.12),cool);
    glass*=lerp(.61,1.27,smoothstep(.14,.68,cell.y));
    float3 concrete=rgb*(1.-.24*(1.-smoothstep(.02,.10,cell.y)));
    float3 aluminum=lerp(float3(.020,.032,.029),float3(.069,.082,.072),blind);
    float3 inset=lerp(aluminum,glass,extent.x*extent.y*divider.x*divider.y);
    float3 elevation=lerp(concrete,inset,rim.x*rim.y);
    elevation=lerp(rgb*.38+float3(.029,.074,.058),elevation,detail);
    float glazing=step(0.,uv.x);
    rgb=lerp(rgb,elevation,glazing);
    float reflected=lerp(.04,.20,smoothstep(3.,32.,p.y));
    return lerp(rgb,float3(.15,.292,.287),reflected*extent.x*extent.y*glazing);
}
// Uniform per draw. Derivatives always evaluate in one material branch.
void finishSurface(float mode,float2 uv,float3 p,float3 n,float4 paint,float3 tint,inout float4 base,out float occlusion){
    occlusion=1.;
    if(mode<.5)return;
    float3 v=normalize(_WorldSpaceCameraPos.xyz-p);
    float glance=1.-saturate(abs(dot(n,v)));
    if(mode==44.){
        // The source panorama is already display-referred. Apply the sky
        // haze in linear RGB, then compensate for the world pass shoulder.
        float sky=smoothstep(.04,.46,base.g-base.r);
        float horizon=1.-smoothstep(0.,.27,abs(uv.y-.50));
        float3 paintSky=lerp(base.rgb,float3(.72,.905,.94),(.031+.38*horizon*horizon)*sky);
        float peak=min(.983,max(paintSky.r,max(paintSky.g,paintSky.b)));
        float scene=peak>.76?.52+.0576/max(.017,1.-peak):peak;
        float3 before=max(0.,(paintSky+(paintSky-peak)*(.15*(scene-peak)))*scene/max(.0001,peak));
        float toe=min(before.r,min(before.g,before.b));
        base.rgb=(before+(toe<.04?sqrt(.16*toe)-toe:.04))/max(.001,_CampusExposure);
    }else if(mode==45.){
        float up=smoothstep(.42,.94,n.y);
        // The veneer texture repeats every two metres across the slab.
        // Restore the radial distance from the centre in metres.
        float radius=length(uv*float2(2.,1.));
        float occluded=.13+.87*smoothstep(.55,1.09,radius);
        base.rgb*=lerp(float3(.57,.43,.35),float3(1.19,1.23,1.24)*occluded,up);
    }else if(mode==1.){
        float2 weave=float2(uv.x+uv.y,uv.x-uv.y);
        float2 pixel=max(fwidth(weave),.0001),radius=clamp(.33*pixel,.026,.074);
        float2 wire=1.-smoothstep(radius-.48*pixel,radius+.48*pixel,abs(frac(weave+.5)-.5));
        wire=lerp(wire,float2(.095,.095),smoothstep(.35,.97,pixel));
        base.a*=1.-(1.-wire.x)*(1.-wire.y);
        base.rgb*=lerp(.75,1.24,smoothstep(-.2,.7,sin(6.28318*uv.x)));
    }else if(mode==2.||mode==3.){
        base.rgb=schoolWindows(base.rgb,uv,p);
        if(mode==2.)base.rgb*=float3(1.06,1.08,1.1)+.38*smoothstep(.12,.36,base.r);
    }else if(mode==4.){
        base.rgb=lerp(paint.rgb,tint,.78+.18*smoothstep(.04,.42,paint.r));
    }else if(mode==5.){
        float chips=clamp(base.r-.39,-.17,.26);
        base.rgb*=float3(1.12,1.02,.91)*(1.+1.65*chips);
        base.rgb+=float3(.112,.068,.042)*smoothstep(.02,.16,chips);
    }else if(mode==6.){
        float2 metres=uv*1.6;
        float2 rotated=float2(.8*metres.x-.6*metres.y,.6*metres.x+.8*metres.y);
        float broad=turfPatch(rotated*float2(.255,.39));
        float wear=turfPatch(metres*float2(1.8,3.65)+float2(7.3,2.9));
        float nearGrass=1.-smoothstep(.035,.22,length(fwidth(metres)));
        float patchMix=smoothstep(.12,.88,lerp(broad,wear,.45*nearGrass));
        float3 blades=lerp(float3(.137,.185,.021),base.rgb,.67);
        base.rgb=blades*lerp(float3(.46,.56,.045),float3(.92,.99,.151),patchMix);
        float2 gap=abs(metres-float2(-20.8,7.))-float2(3.29,2.55);
        float distanceToStep=min(length(max(gap+float2(.54,0.),0.)),length(max(gap+float2(0.,.54),0.)));
        float2 shoe=abs(metres-float2(-20.8,11.75));
        shoe.x=abs(shoe.x-2.43);
        float2 footGap=max(shoe-float2(.08,.27),0.);
        float blocked=max(1.-smoothstep(0.,.093,distanceToStep),1.-smoothstep(0.,.18,length(footGap)));
        base.rgb*=1.-.37*blocked;
        occlusion=(.8+.36*wear)*(1.-.72*blocked);
    }else if(mode==7.){
        clip(.98-abs(n.y));
        float side=max(0.,.593-abs(uv.x)),back=max(0.,.4-uv.y);
        float height=smoothstep(.864,1.59,p.y);
        float edge=max(side,back);
        float corner=1.-smoothstep(.005,.283,edge);
        float rear=1.-smoothstep(.0,.34,back);
        float nearScreen=1.-smoothstep(.02,.43,abs(uv.y-.05));
        float open=smoothstep(-.27,.21,uv.y);
        float shade=(.56*corner+.24*rear+.26*open)*(1.-.59*height);
        base.rgb*=lerp(.90,1.15,height)*(1.-.65*shade);
        base.rgb+=float3(.026,.026,.024)*nearScreen;
        base.rgb*=.82+.18*smoothstep(.0,.047,min(.4+uv.y,edge));
        base.a+=.31*(1.-base.a)*glance*glance;
        base.rgb+=float3(.08,.09,.10)*glance*glance;
    }else if(mode==8.){
        base.rgb+=float3(.034,.026,.072)*(1.-smoothstep(.17,.35,uv.y));
        base.rgb+=float3(.008,.049,.088)*glance*glance*smoothstep(.53,.98,uv.y);
        base.a+=.14*(1.-base.a);
        base.a+=.19*glance*glance*(1.-base.a);

    }else if(mode==9.){
        float3 horizon=lerp(_CampusMist.rgb,float3(.004,.49,.82),smoothstep(-.07,.056,-v.y));
        base.rgb=lerp(horizon,base.rgb*float3(.73,1.02,1.02),smoothstep(.008,.19,-v.y));
    }else if(mode==10.||mode==11.){
        float2 at=uv*_CoachUV.xy+_CoachUV.zw;
        occlusion=mode==10.?tex2D(_CampusLower,at).r:tex2D(_CampusUpper,at).r;
    }else if(mode==12.){
        float nap=tex2D(_MainTex,uv*float2(2.1,3.1)).r;
        float variation=clamp(nap-.48,-.11,.11);
        base.rgb*=1.+.31*variation*(1.-smoothstep(1.,3.8,distance(_WorldSpaceCameraPos.xyz,p)));
    }else if(mode==18.){
        float2 d=min(uv,1.-uv);
        float bevel=1.-smoothstep(.001,.031,min(d.x,d.y));
        float trough=1.-smoothstep(.004,.041,d.y);
        float2 grip=max(abs(uv-float2(.5,.34))-float2(.204,.031),0.);
        base.rgb*=(1.-.23*bevel)*(1.-trough*float3(.074,.088,.11))*(1.-.32*(1.-smoothstep(0.,.089,length(grip))));
    }else if(mode==23.){
        float2 at=webVector(p).xz;
        float2 tile=at/1.62;
        float2 edge=min(frac(tile),1.-frac(tile)),pixel=max(fwidth(tile),.0001);
        float2 seam=(1.-smoothstep(.0008,.0008+pixel,edge))*min(1.,.003/pixel);
        float phase=dot(floor(tile),float2(13.1,27.7));
        float tone=frac(sin(phase-floor(phase/6.283)*6.283)*476.48);
        float strength=_CampusGrade.w>.5?.22:_CampusRoom.y>.5?.36:.69;
        base.rgb*=(.967+.045*tone)*(1.-strength*max(seam.x,seam.y));
        if(_CampusGrade.w>.5||_CampusRoom.x<.5)return;
        float2 roomUV=at*_CampusUV.xy+_CampusUV.zw;
        if(any(roomUV<0.)||any(roomUV>1.))return;
        float4 field=tex2D(_CampusBounce,roomUV);
        float daylight=lerp(field.r,field.g,smoothstep(.4,2.25,p.y));
        base.rgb*=lerp(float3(.85,.85,.82),float3(1.02,1.028,1.025),daylight)*lerp(.88,1.,field.a);
        if(at.x>7.30){
            base.rgb*=lerp(float3(.92,.96,1.),float3(1.15,1.15,1.11),smoothstep(.08,.80,field.r))*lerp(.84,1.04,field.a);
            return;
        }
        if(_CampusRoom.w>.5)base.rgb*=float3(.84,.81,.78);
        bool day=_CampusRoom.y>.5;
        float pool=day?0.:.75*windowLight(p,_SchoolShell.y>.5?2.35:2.8);
        float2 seat=(at-float2(-6.65,-10.))/float2(13.85,18.8);
        float strengthAO=saturate(_CampusGrade.z*1.27)*_CampusRoom.z;
        float below=tex2D(_CampusGround,seat).r*strengthAO;
        if(_SchoolShell.y>.5||_SchoolSeats.x>.5){
            float3 cement=float3(.395,.38,.346);
            float3 fleck=base.rgb-cement;
            float value=dot(fleck,float3(.27,.60,.13));
            float chip=1.-smoothstep(-.19,-.10,value);
            float3 mineral;
            if(day){
                float3 grain=tex2Dbias(_MainTex,float4(at*.068+float2(.31,.66),0.,3.4)).rgb-float3(.447,.425,.375);
                float stone=lerp(.29,.68,1.-smoothstep(-.18,-.02,value))+.17*chip;
                float ochre=smoothstep(.072,.157,fleck.r-fleck.b);
                mineral=max(.07,cement+fleck*stone+grain*.26+float3(.14,.081,-.096)*ochre);
            }else{
                float sizeContrast=smoothstep(.10,.255,abs(value));
                mineral=max(.065,cement+fleck*(lerp(.155,.38,sizeContrast)+.095*chip));
            }
            float grey=dot(mineral,float3(.27,.60,.13));
            base.rgb=lerp(grey.xxx,mineral,day?.66:.40)*float3(1.11,1.105,1.08);
            if(!day)base.rgb*=lerp(float3(.95,.94,.88),float3(1.084,1.08,1.04),pool)*(1.-below*.71);
            if(_SchoolSeats.x>.5){
                float soft=below;
                if(!day){
                    float2 shift=.23*float2(_CampusToSun.x,-_CampusToSun.z)/(max(.24,_CampusToSun.y)*float2(13.85,18.8));
                    soft=(.57*tex2D(_CampusGround,seat+shift*.48).r+.43*tex2D(_CampusGround,seat+shift).r)*strengthAO;
                    float3 shadowTint=_SchoolSeats.z>.5?float3(.80,.97,1.09):
                                      _CampusPlace.w>.5?float3(.93,1.01,1.08):float3(1.06,1.,.90);
                    base.rgb*=lerp(1.045,1.09,pool)*(1.-shadowTint*soft*(.24+.23*pool));
                    if(_SchoolSeats.z>.5)base.rgb*=lerp(1.,float3(1.24,.99,.79),below);
                }
                float towards=smoothstep(.20,.85,daylight)*(1.-below)*(1.-soft);
                base.rgb*=lerp(float3(.95,.96,.99),float3(1.10,1.105,1.09),towards);
            }
            if(_SchoolShell.y>.5&&p.y<.02&&at.y< -7.31){
                float gap=length(max(0.,float2(abs(at.x-.55)-3.32,at.y+7.53)));
                base.rgb*=.58+.27*smoothstep(0.,.044,gap)+.15*smoothstep(.01,.21,gap);
            }
        }else{
            base.rgb*=lerp(float3(.88,.91,.96),float3(1.07,1.045,1.01),pool);
            if(_SchoolSeats.y>.5)base.rgb*=1.-.70*below;
        }
    }
}
float3 finishFog(float3 color,float mode,float3 p){
    if(mode==8.||mode==9.||mode==39.||mode==44.)return toneCampus(color);
    if(mode==2.){
        float depth=dot(_WorldSpaceCameraPos.xyz-p,UNITY_MATRIX_V[2].xyz);
        return toneCampus(lerp(color,_CampusMist.rgb,.23*smoothstep(21.,94.,depth)));
    }
    return gradeCampus(color,p);
}
#endif
