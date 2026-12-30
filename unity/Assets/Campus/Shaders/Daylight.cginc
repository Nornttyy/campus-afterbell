#ifndef AFTERBELL_DAYLIGHT_INCLUDED
#define AFTERBELL_DAYLIGHT_INCLUDED
// Game world has +Z forward. All vectors are reflected once at import,
// except lookups in the original irradiance fields and procedural materials.
float4 _CampusAbove,_CampusBelow,_CampusSun,_CampusToSun,_CampusFill0,_CampusFill1;
float4 _CampusToFill0,_CampusToFill1,_CampusOffice,_CampusBulb,_CampusBeam,_CampusTorch;
#include "Display.cginc"
float4 _CampusWeather,_CampusUV,_CampusRoom,_SchoolShell,_SchoolSeats;
float _CampusPatrol;
sampler2D _CampusGround,_CampusSeatFeet,_CampusWindow,_CampusBounce;
#include "Fixtures.cginc"
#include "RoomReturn.cginc"
#include "DeskFinish.cginc"
float windowLight(float3 p,float blur){
    float distanceToPane=max(0.,p.x+6.75);
    float reach=distanceToPane/max(.05,-_CampusToSun.x);
    float2 hit=float2(-p.z,p.y)+float2(-_CampusToSun.z,_CampusToSun.y)*reach;
    float2 uv=(hit+float2(10.,0.))/float2(18.8,4.51);
    float2 texels=uv*_PaneResolution.xy;
    float footprintWidth=max(length(ddx(texels)),length(ddy(texels)));
    float lod=log2(max(footprintWidth,1.+distanceToPane*blur*.087));
    float pane=tex2Dlod(_CampusWindow,float4(uv,0,lod)).g;
    return all(uv>=0.)&&all(uv<=1.)?pane:0.;
}
float3 campusReflection(float3 n,float3 v,float3 h,float falloff,float3 key,float3 base,float roughness,float metal){
    float noH=saturate(dot(n,h)),voH=saturate(dot(v,h));
    float noV=max(.0001,saturate(dot(n,v)));
    float a2=max(.0001,roughness*roughness*roughness*roughness);
    float denom=noH*noH*(a2-1.)+1.;
    float vis=.5/max(.00001,falloff*sqrt(noV*noV*(1.-a2)+a2)+noV*sqrt(falloff*falloff*(1.-a2)+a2));
    float3 f0=lerp(.04.xxx,base,metal);
    float3 fresnel=lerp(f0,1.,exp2((-5.55473*voH-6.98316)*voH));
    return fresnel*key*(a2*vis/(denom*denom));
}
float3 campusLit(float3 base,float3 n,float3 p,float shadow,float roughness,float metal,float actor,float hand,float mode,float occlusion){
    float3 eye=_WorldSpaceCameraPos.xyz-p;
    float3 v=normalize(eye);
    bool night=_CampusGrade.w>.5;
    bool deskMetal=mode==26.||mode==54.;
    float3 ambient=lerp(_CampusBelow.rgb,_CampusAbove.rgb,n.y*.5+.5);
    float3 indirect=ambient+_CampusFill0.rgb*saturate(dot(n,_CampusToFill0.xyz))+
                     _CampusFill1.rgb*saturate(dot(n,_CampusToFill1.xyz));
    float falloff=saturate((dot(n,_CampusToSun.xyz)+.065*actor)/(1.+.065*actor));
    float3 key=_CampusSun.rgb*falloff*shadow;
    float3 beam,beamDir;
    float3 indoor=fixtureLight(p,n,hand,beam,beamDir);
    float3 coat=0.;
    float2 room=float2(p.x,-p.z);
    float2 tile=(room-float2(-6.65,-10.))/float2(13.85,18.8);
    bool inside=all(tile>=0.)&&all(tile<=1.);
    float2 windowUv=room*_CampusUV.xy+_CampusUV.zw;
    float4 field=tex2D(_CampusBounce,windowUv);
    float daylight=lerp(field.r,field.g,smoothstep(.4,2.25,p.y));
    float floorLevel=step(.63,n.y)*(1.-smoothstep(.015,.085,p.y))*(1.-actor);
    if(_CampusRoom.w>.5)floorLevel=step(.73,n.y)*(1.-smoothstep(1.1,1.24,p.y))*(1.-actor);
    float contact=saturate(_CampusGrade.z*1.27)*_CampusRoom.z;
    float shelter=tex2D(_CampusGround,tile).r*contact;
    float2 footprint=tex2D(_CampusSeatFeet,tile).rg*contact;
    float distanceToPane=max(0.,p.x+6.75);
    float through=windowLight(p,_CampusRoom.y>.5?5.25:(_SchoolShell.y>.5?2.35:2.8));
    // The two tracks at the corridor window lie beyond the edge of the floor.
    // The depth texture there belongs to a locker or a wall behind the glass.
    bool paneInRoom=mode==20.&&room.x>=-7.09&&room.x<7.36&&abs(room.y+.6)<9.84;
    if((inside||paneInRoom)&&_CampusRoom.x>.5&&!night){
        if(deskMetal&&_SchoolSeats.x>.5)base*=deskTint(p.y,daylight,_CampusRoom.y>.5);
        float facing=smoothstep(-.85,.72,dot(n,float3(-.905,.425,0.)));
        float court=1.-smoothstep(0.,13.5,p.x+6.65);
        float amount=saturate(smoothstep(.02,.96,daylight)*.62+court*(.11+.44*facing));
        float3 returned=lerp(float3(.72,.777,.80),float3(1.22,1.215,1.195),amount);
        float height=smoothstep(.06,1.38,p.y);
        returned*=lerp(float3(.82,.86,.91),float3(1.05,1.045,1.035),height+(1.-height)*amount);
        returned*=1.-.32*(1.-smoothstep(.78,1.04,p.y))*(1.-smoothstep(-.88,-.28,n.y));
        if(_SchoolSeats.w>.5)returned*=float3(.89,.80,.74);
        if(_CampusPlace.w>.5){
            float3 dusk=lerp(float3(.911,.924,1.03),float3(1.14,1.015,.938),amount);
            returned*=dusk*lerp(.73,.42,smoothstep(-3.,8.,room.y))*lerp(lerp(.56,.89,amount),1.,smoothstep(.04,1.13,p.y));
            key*=float3(.85,.73,.65);
        }else returned+=float3(.09,.099,.103)*smoothstep(1.65,3.70,p.y);
        if(_CampusRoom.w>.5)returned*=float3(.93,.90,.86);
        if(_CampusRoom.y>.5){
            float inner=smoothstep(.30,.94,1.-amount);
            if(floorLevel>.5){
                float hall=1.-smoothstep(.52,2.3,7.2-p.x);
                float sill=1.-smoothstep(1.28,4.3,p.x+6.65);
                float shelterLight=(1.-shelter)*(1.-.46*footprint.g);
                float open=smoothstep(.04,1.,shelterLight);
                float grazing=1.-saturate(abs(dot(n,v)));
                float fill=lerp(.16+.84*shelterLight*shelterLight,.19+.81*shelterLight,pow(grazing,4.));
                fill*=1.-.23*contact*tex2Dlod(_CampusGround,float4(tile+float2(-.02816,.00798),0,0)).r;
                fill*=1.+.235*smoothstep(.714,.850,grazing)*(1.-smoothstep(3.,6.,length(eye)));
                returned=lerp(float3(.745,.758,.746),float3(.653,.663,.65),inner)*(1.-.56*sill)+float3(.315,.305,.280)*hall;
                returned*=lerp(float3(1.62,1.647,1.435),float3(1.74,1.562,1.488),open)*fill;
                returned*=1.-(1.-shadow*through)*lerp(.53,.215,open)*float3(.4,.38,.34);
                key*=through*lerp(.43,.285,open)*(1.-.39*sill);
                float3 reflection=reflect(-v,n);
                float2 projected=float2(room.y,p.y)+float2(-reflection.z,reflection.y)*distanceToPane/max(.08,-reflection.x);
                float2 specUV=(projected+float2(10.,0.))/float2(18.8,4.51);
                float aperture=tex2Dlod(_CampusWindow,float4(specUV,0.,4.8)).r;
                coat=float3(.119,.129,.131)*aperture*smoothstep(.08,.38,-reflection.x)*(1.-smoothstep(3.3,4.7,projected.y))*open*(1.44-roughness);
                base*=1.-.52*footprint.r;
                base*=lerp(float3(.74,.715,.695),float3(.945,.94,.91),smoothstep(.25,.93,1.-daylight));
            }else if(mode==25.||deskMetal){
                returned=lerp(returned,float3(.98,1.,.93),inner*.70);
                if(mode==25.){
                    returned*=lerp(.92,1.13,smoothstep(-.25,.8,n.y));
                    key*=float3(.79,.745,.66);
                }
                returned*=1.-(1.-shadow*through)*smoothstep(.50,.94,n.y)*float3(.27,.245,.21);
                key*=through;
            }else if(mode==22.||mode==43.)returned*=float3(1.,.955,.89)*lerp(.80,1.,smoothstep(.03,1.15,p.y))*1.06;
            else if(mode==24.)returned=lerp(returned,float3(1.01,.98,.96),.37)*1.06;
            else key*=lerp(.11,1.,through);
            returned*=lerp(float3(.97,.96,.955),float3(1.01,1.02,1.025),daylight);
        }else if(floorLevel>.5){
            float albedo=_CampusPlace.w>.5?.69:_CampusRoom.w>.5?.81:
                _SchoolSeats.y>.5?(_SchoolSeats.z>.5?.82:.70):_SchoolShell.y>.5?.77:1.;
            returned*=lerp(float3(1.46,1.37,1.235),float3(1.19,1.155,1.105),amount)*albedo;
            returned*=1.-(1.-shadow)*.66*float3(.40,.38,.34);
            key*=.63;
            if(mode!=23.)base*=1.-shelter*.71;
        }
        // A transparent strip has no depth sample of its own in ForwardBase.
        // Keep the sun within the actual apertures even if the opaque depth
        // behind the monitor is a different (outdoor) surface.
        if(mode==7.||mode==40.||mode==20.)key*=through;
        if(mode==7.){
            // Workstation dividers use the fixture tint. Calibrate their
            // transmitted light separately because blending here is linear
            // and takes place before the HDR resolve.
            float facingPane=through*saturate(dot(n,_CampusToSun.xyz));
            base*=lerp(float3(.80,.84,.89),float3(1.08,1.055,1.015),facingPane);
            base*=float3(.841,.874,.902);
        }
        indirect*=returned;
    }else if(_CampusRoom.x>.5&&all(windowUv>=0.)&&all(windowUv<=1.)&&room.x>=7.2&&!night){
        indirect*=lerp(float3(.796,.858,.884),float3(1.348,1.343,1.320),daylight);
    }
    if(mode>=10.&&mode<=19.)coachReturn(p,n,v,mode,occlusion,indirect,key);
    if(_CampusPlace.y>.5&&((mode>=4.&&mode<=6.)||mode==38.)){
        float3 tint=mode==38.?float3(.85,.79,.91):(mode==5.?float3(.47,.20,.35):float3(.31,.34,.26));
        float sun=smoothstep(.21,.79,shadow);
        indirect*=lerp(tint,float3(1.,1.,1.),sun);
        key=_CampusSun.rgb*falloff*sun*lerp(.78,1.,sun);
        if(mode==6.){
            float back=smoothstep(.53,1.,dot(v,_CampusToSun.xyz));
            float sheen=smoothstep(.48,.99,dot(v,reflect(-_CampusToSun.xyz,n)));
            coat+=float3(.032,.031,.006)*UNITY_PI*_CampusSun.rgb*falloff*sun*(.72*back+sheen)*occlusion;
        }
    }
    if(night){
        // For the blackout room the torch is a real light source. Tinting
        // its entire reflection by albedo made the enamel look emissive.
        if(_CampusPlace.z<.5&&actor<.5&&beam.r>0.){
            float3 halfRay=normalize(v+beamDir);
            coat+=campusReflection(n,v,halfRay,saturate(dot(n,beamDir)),beam,base,max(.21,roughness),metal);
        }
        if(_CampusPlace.z>.5&&mode>=29.&&mode<=36.){
            indoor*=rsqrt(1.+.11*indoor.g*indoor.g);
            dormReturn(p,n,v,mode,indirect,indoor);
            if(mode!=29.)indirect*=lerp(1.,.36,_CampusPatrol);
        }else if(inside&&_CampusPlace.z<.5){
            if(floorLevel>.5){
                base*=lerp(float3(.75,.79,.86),float3(.92,1.02,1.22),field.r)*(1.-.82*shelter)*lerp(.66,1.,field.a);
            }else if(mode==25.)base*=lerp(float3(.73,.59,.49),float3(1.30,1.04,.84),smoothstep(.61,.94,n.y))*lerp(.91,1.15,field.g);
            else if(deskMetal)base*=lerp(.48,.93,smoothstep(.04,.46,p.y));
        }
        if(hand>.5&&_CampusPlace.z>.5){
            float hall=smoothstep(-.9,.66,min(p.x-7.4,12.44-p.x));
            float3 top=hand>1.5?float3(1.,.515,.227):float3(.863,.456,.397);
            float3 sky=lerp(top,float3(1.,.768,.552),hall*.85);
            float3 low=lerp(float3(.337,.117,.070),float3(.799,.456,.254),hall*.85);
            float power=hand>1.5?1.21+.92*hall:.74+.46*hall;
            indirect=lerp(indirect,lerp(low,sky,n.y*.5+.5)*power*.09549,.91);
        }
    }
    if(inside&&_CampusRoom.z>.5&&floorLevel<.5)
        indirect*=1.-shelter*(1.-smoothstep(.1,1.04,p.y))*.36;
    if(mode==22.||mode==43.){
        float plinth=1.-smoothstep(.13,.43,p.y);
        float head=1.-smoothstep(0.,.22,abs(p.y-4.51));
        indirect*=1.-.16*plinth-.12*head;
    }
    float3 h=normalize(v+_CampusToSun.xyz);
    if(deskMetal){
        float3 highlight=campusReflection(n,v,h,falloff,key,base,roughness,metal);
        float3 lit=base*(indirect*occlusion+key+indoor)*(1.-metal)+highlight+coat;
        if(!night&&inside&&_CampusRoom.x>.5)
            lit=deskReflection(lit,n,v,p.y,daylight,shadow*through,mode==26.);
        return lit;
    }
    float shine=pow(saturate(dot(n,h)),lerp(90.,5.,roughness*roughness));
    float3 spec=lerp(.036.xxx,base,metal)*shine*key*(1.03-roughness)*.54;
    if(mode==46.||mode==47.||mode==4.||mode==5.||mode==6.||mode==53.){
        // Correlated GGX for metal items, spun steel, track and grass. A grazing
        // sun has a broad lobe even on a surface with high roughness.
        if(mode==53.)roughness=max(roughness,.21);
        spec=campusReflection(n,v,h,falloff,key,base,roughness,metal);
        return base*(indirect+key+indoor)*(1.-metal)+spec+coat;
    }
    return base*(indirect+key+indoor)*(1.-.16*metal)+spec+coat;
}
float3 campusLight(float3 base,float3 n,float3 p,float shadow,float roughness,float metal,float actor){
    return campusLit(base,n,p,shadow,roughness,metal,actor,0.,0.,1.);
}
float3 gradeCampus(float3 c,float3 wp){
    float depth=dot(_WorldSpaceCameraPos.xyz-wp,UNITY_MATRIX_V[2].xyz);
    float mist=smoothstep(_CampusWeather.x,_CampusWeather.y,depth);
    return toneCampus(lerp(c,_CampusMist.rgb,mist));
}
#endif
