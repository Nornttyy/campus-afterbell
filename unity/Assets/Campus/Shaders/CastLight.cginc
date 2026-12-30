#ifndef CAMPUS_CAST_LIGHT
#define CAMPUS_CAST_LIGHT
// World-space part of the web cast lighting. No screen-space normal or
// view-dependent tint on the moving jacket, crown or face.
float4 _CastSky;
float3 _CastSun;
struct CastFill {
    float3 window,sky;
    float facing;
    float sun;
};
CastFill castLightAt(float3 p,float3 n,float visibility) {
    CastFill f;
    float2 at=float2(p.x,-p.z);
    float2 tile=(at+float2(6.65,10.))/float2(13.85,18.8);
    float2 samples=at*_CampusUV.xy+_CampusUV.zw;
    float2 level=tex2D(_CampusBounce,samples).rg;
    float2 leg=tex2D(_CampusSeatFeet,tile).rg;
    f.window=1.;
    if(_CampusPlace.x>.5){
        float2 dist=min(at-float2(-6.7,-15.85),float2(13.4,-10.75)-at);
        float high=smoothstep(.92,2.16,p.y);
        float3 cabin=lerp(float3(.94,.93,.98),float3(1.32,1.29,1.19),high);
        cabin+=high*smoothstep(.3,2.22,abs(at.y+13.30))*float3(.035,.092,.15);
        float3 coach=lerp(cabin,float3(1.08,1.12,1.10),smoothstep(2.64,3.76,p.y));
        f.window=lerp(1.,coach,smoothstep(0.,.27,min(dist.x,dist.y)));
    }else if(_CampusRoom.x>.5){
        float2 dist=min(tile,1.-tile)*float2(13.85,18.8);
        float energy=lerp(level.r,level.g,smoothstep(.4,2.25,p.y));
        float3 fill=lerp(float3(.88,.91,.96),float3(1.14,1.13,1.08),smoothstep(.09,.78,energy));
        float below=1.-smoothstep(.43,.89,p.y-leg.y*1.59375);
        fill*=1.-.52*smoothstep(.035,.59,leg.x)*below*_CampusRoom.z;
        f.window=lerp(1.,fill,smoothstep(0.,.32,min(dist.x,dist.y)));
    }
    f.sky=(.27+.69*_CastSky.w)*float3(.98,1.,1.07)*_CastSky.xyz*f.window;
    f.facing=dot(n,_CampusToSun.xyz);
    f.sun=(1.-_CastSky.w)*visibility;
    return f;
}
float3 castBase(float3 albedo,float3 n,float3 p,float shadow,bool darkHair,CastFill f){
    float3 light=lerp(_CampusBelow.rgb,_CampusAbove.rgb,n.y*.5+.5);
    float3 key=_CampusSun.rgb*saturate(f.facing)*shadow
        +_CampusFill0.rgb*saturate(dot(n,_CampusToFill0.xyz))
        +_CampusFill1.rgb*saturate(dot(n,_CampusToFill1.xyz));
    float facing=smoothstep(-.65,.8,f.facing+.25*n.y);
    float3 wrap=lerp(float3(.92,.955,1.02),float3(1.1,1.084,1.038),facing);
    wrap+=float3(.22,.17,.13)*smoothstep(.23,.59,albedo.b-albedo.r)*(1.-.67*facing);
    float roll=smoothstep(-.48,1.,n.y+.47*facing);
    float white=smoothstep(.31,.78,min(min(albedo.r,albedo.g),albedo.b));
    float reflected=lerp(.023,.061,roll)*(1.-.84*white);
    if(darkHair)reflected*=lerp(.16,.42,roll*roll);
    if(_CampusPlace.x>.5)reflected*=lerp(.36,.78,smoothstep(2.76,4.02,p.y));
    float3 reflection=lerp(float3(.90,.81,.72),float3(1.,.98,.94),facing)*reflected;
    return albedo*key+(albedo*light*wrap+reflection)*f.window;
}
float3 castCrown(float3 rgb,float3 pos,float up,float cavity,float style,float ink,CastFill f,bool school){
    bool boy=style<.5,bob=style>.5&&style<1.5,shortHair=style>1.5&&style<2.5,adult=style>3.5;
    float3 p=float3(abs(pos.x),pos.yz);
    float top=adult?smoothstep(900.,989.,p.y):(boy?smoothstep(893.,982.,p.y):smoothstep(862.,967.,p.y));
    float exposed=smoothstep(-.95,.35,up);
    float crown=.58*exposed+.42*top;
    float room=_CampusRoom.x>.5?1.:(_CampusPlace.x>.5?.26:0.);
    float fringe=adult?smoothstep(12.,74.,p.z):smoothstep(16.,128.,p.z);
    float edge=bob?smoothstep(668.,742.,p.y):(adult?smoothstep(795.,910.,p.y):smoothstep(714.,802.,p.y));
    float spread=(.52+.48*exposed)*(.18+.82*edge)*(1.-fringe*((boy||shortHair)?.88:.28));
    rgb*=float3(1.,.95,.97)*lerp(.31,.83,crown);
    rgb+=f.sky*_HairSky.rgb*room*spread*(1.-ink);
    if(!boy&&!shortHair&&!adult)rgb*=1.-.31*smoothstep(.16,.62,rgb.r);
    if(school&&!adult){
        float skyward=smoothstep(-.14,.92,up);
        float3 key=f.sky*(1.-.46*smoothstep(.04,.62,cavity))*(1.-ink);
        if(boy){
            float h=saturate((p.y-921.-.69*(p.z-141.))/48.);
            float x=pos.x+32.*h;
            float gap=min(min(abs(x-4.)*.68,abs(x+78.)),abs(x-81.));
            float root=138.+30.*saturate((p.y-923.)/60.);
            float lock=gap-23.*(1.-h)+.8;
            float aa=clamp(.65*fwidth(lock),2.6,8.);
            float rake=(1.-smoothstep(-aa,aa,lock))*(1.-smoothstep(.85,1.,h));
            float brow=1.-smoothstep(930.,943.,p.y);
            float dark=max(smoothstep(root-7.,root+2.,p.z)*brow,rake*smoothstep(91.,127.,p.z));
            dark=max(dark,smoothstep(93.,119.,p.z)*brow);
            float cut=(1.-dark)*lerp(.12,.94,.64*top+.24*skyward+.12*h)*lerp(.54,1.,smoothstep(836.,972.,p.y));
            rgb=rgb*lerp(.43,.10,dark)+key*float3(.26,.229,.178)*cut;
        }else if(shortHair){
            rgb*=.64+.07*skyward;
        }else{
            float3 bounce=key*(bob?float3(.127,.090,.122):float3(.162,.116,.081));
            rgb*=(bob?float3(.371,.355,.348):float3(.34,.275,.252))*(.81+.19*edge);
            rgb+=bounce*(.11+.43*skyward*smoothstep(823.,934.,p.y));
            if(bob){
                float side=smoothstep(53.,170.,p.x-.35*max(0.,p.y-758.))*(1.-smoothstep(753.,897.,p.y+.17*(147.-p.x)));
                rgb*=lerp(1.,float3(.16,.074,.068),side)*(1.-.235*smoothstep(896.,965.,p.y));
            }
        }
    }
    if(!boy&&!adult){
        float start=shortHair?869.:879.;
        float rise=smoothstep(start,start+70.,p.y);
        float groove=abs(p.x-(pos.x<0.?45.:41.)+4.*rise);
        if(bob)groove=pos.x<0.?min(abs(p.x-37.),abs(p.x-72.)):abs(p.x-47.);
        else if(!shortHair)groove=min(abs(p.x-(pos.x<0.?35.:38.)+4.*rise),abs(p.x-(pos.x<0.?87.:97.)+5.*rise));
        float aa=clamp(.5*fwidth(groove),.45,2.2);
        float width=lerp(school?6.1:5.1,1.15,rise);
        float seam=(1.-smoothstep(width-aa,width+aa+1.9,groove))*smoothstep(92.,119.,p.z)*(1.-rise*rise);
        rgb*=1.-.91*seam;
    }
    return rgb;
}

// Face coordinates are the original millimetre chart. This keeps the shadow
// below the hair and the crease above the eye attached through a head turn.
float2 castOrbit(float3 pos,float style){
    float4 bounds=style<.5?float4(64,805,45,44):
        style<1.5?float4(62,804,47,44):
        style<2.5?float4(66,805,55,54):
        style<3.5?float4(63,807,44,44):float4(46,862,30,32);
    return (float2(abs(pos.x),pos.y)-bounds.xy)/bounds.zw;
}
float3 castEye(float3 rgb,float3 base,float3 pos,float up,float style,float ink,float shut,CastFill f,bool school){
    float wrap=smoothstep(-1.,1.,f.facing+.39*up);
    float3 sky=lerp(float3(.95,.92,.89),float3(1.60,1.58,1.50),smoothstep(-.95,.66,up+.16*f.facing));
    float3 light=f.sky*sky+_CastSun*f.sun*(.09+.91*wrap);
    float2 rim=castOrbit(pos,style);
    light*=1.-float3(.136,.19,.227)*smoothstep(.57,1.,dot(rim,rim));
    if(school&&style<3.5){
        float3 shell=(style>.5&&style<1.5?float3(.712,.562,.437):float3(.641,.561,.486))*(.94+.06*wrap)*f.window;
        shell*=1.-.064*smoothstep(.66,1.03,dot(rim,rim));
        light=lerp(light,shell,.90);
    }
    return lerp(rgb,base*light,(school&&style<3.5?.97:.81)*(1.-shut)*(1.-ink));
}
float3 castSkin(float3 rgb,float3 base,float up,CastFill f){
    float w=smoothstep(-.87,1.04,f.facing+.39*up);
    float3 sky=f.sky*lerp(float3(.96,1.02,1.05),float3(1.62,1.77,1.72),w);
    float3 fill=base*(sky+float3(1.65,1.48,1.29)*_CastSun*f.sun*w);
    fill+=f.sky*float3(.145,.088,.059)*(1.-.61*w)*smoothstep(.01,.2,base.r);
    rgb=lerp(rgb,fill,.55)*_Tone.rgb*lerp(float3(1.04,.985,.957),float3(1.026,1.047,1.04),w);
    rgb*=lerp(1.,float3(.82,.695,.618),smoothstep(.10,.99,-up));
    return rgb*lerp(1.,float3(.90,1.112,1.29),smoothstep(.25,.54,_CastSun.r-_CastSun.b));
}
float3 castThroat(float y,CastFill f){
    return lerp(float3(.63,.293,.181),float3(.385,.144,.092),smoothstep(580.,610.,y))*f.window;
}
float3 castFace(float3 rgb,float3 pos,float style,float ink,float shut,CastFill f,bool school,bool day){
    bool adult=style>3.5,bob=style>.5&&style<1.5,fringed=bob||(style>2.5&&!adult);
    float3 p=float3(abs(pos.x),pos.yz);
    if(adult&&day)rgb*=1.-(1.-smoothstep(175.,203.,p.x))*smoothstep(125.,154.,p.x)*float3(.25,.31,.34);
    if(p.y<(adult?680.:590.))return rgb;
    float front=adult?smoothstep(25.,66.,p.z):smoothstep(48.,110.,p.z);
    float brow=adult?936.:(fringed?(bob?879.:880.):(style<.5?908.:869.));
    float fringe=smoothstep(brow-(adult?20.:37.),brow+4.,p.y)*front;
    float temple=adult?smoothstep(54.,83.,p.x)*smoothstep(850.,913.,p.y):
       fringed?smoothstep(83.,118.,p.x)*smoothstep(686.,751.,p.y):
       smoothstep(98.,136.,p.x)*smoothstep(775.,851.,p.y);
    float ear=adult?(1.-smoothstep(4.,16.,abs(p.x-84.)))*smoothstep(772.,817.,p.y):
                    (1.-smoothstep(7.,29.,abs(p.x-137.)))*smoothstep(716.,764.,p.y);
    float2 delta=castOrbit(p,style);
    float socket=(1.-smoothstep(.91,1.21,length(delta)))*front;
    float shade=max(max(fringe,.75*temple),.62*ear*(1.-front));
    float side=(adult?smoothstep(32.,86.,p.x):smoothstep(55.,137.,p.x))*front;
    float cheek=side*(1.-smoothstep(.12,1.58,abs(delta.y+1.10)));
    float jaw=(1.-(adult?smoothstep(706.,761.,p.y):smoothstep(642.,707.,p.y)))*front;
    float3 pigments=(1.-shade*float3(.405,.55,.59))*(1.-socket*float3(.216,.317,.368));
    float throat=adult?(1.-smoothstep(27.,64.,p.z))*smoothstep(673.,727.,p.y)*(1.-smoothstep(733.,754.,p.y)):
                       (1.-smoothstep(57.,105.,p.z))*smoothstep(601.,646.,p.y)*(1.-smoothstep(659.,695.,p.y));
    if(day){
        pigments*=1.-throat*float3(.31,.445,.48);
        pigments*=1.-socket*(1.-smoothstep(-.85,.47,delta.y))*float3(.12,.22,.24)*(1.-shut);
    }
    pigments*=1.-jaw*(adult?float3(.089,.152,.194):float3(.098,.17,.198));
    pigments*=1.-side*float3(.182,.216,.245)+cheek*float3(.063,.041,.043);
    if(school&&!adult){
        if(style<.5){
            float border=length(float2(p.x*.89,max(0.,abs(p.y-719.)-3.)*1.89));
            pigments*=1.-float3(.095,.27,.32)*front*(1.-smoothstep(23.,35.,border));
            float arc=length(float2(delta.x,delta.y+.055));
            float aa=clamp(fwidth(arc),.013,.22);
            float fold=(1.-smoothstep(.01,.048+aa,abs(arc-1.14)))*(.047/(.047+aa));
            pigments*=1.-float3(.33,.58,.68)*fold*smoothstep(.15,.65,delta.y)*front;
        }
        float upper=smoothstep(.06,.81,delta.y)*(1.-smoothstep(.87,1.23,length(delta)))*front;
        pigments*=1.-float3(.19,.36,.40)*upper;
        pigments*=1.-float3(.14,.195,.20)*max(shade,.6*jaw);
        if(bob){
            float edge=max(smoothstep(81.,133.,p.x),smoothstep(848.,891.,p.y));
            pigments=lerp(pigments,1.,.36*front);
            pigments*=1.-float3(.01,.145,.21)*front*(1.-smoothstep(.28,1.,length(float2(p.x/25.,(p.y-721.)/7.))));
            pigments*=1.-float3(.125,.216,.28)*edge*front;
        }
        rgb*=(bob?float3(1.05,.944,.778):float3(.979,.862,.782));
        rgb+=float3(.118,.071,.051)*f.sky*throat;
    }
    rgb*=lerp(1.,pigments,1.-ink);
    if(school&&!adult&&!fringed&&p.y<656.){
        float amount=(1.-smoothstep(631.,656.,p.y))*smoothstep(-8.,15.,p.z)*(1.-ink);
        rgb=lerp(rgb,castThroat(p.y,f),amount);
    }
    return rgb;
}

float3 castCloth(float3 rgb,float3 base,float4 garment,float3 pos,float up,float style,float cavity,CastFill f,bool school){
    if(style>3.5){
        if(pos.y>=105.&&pos.y<=700.){
            float collar=smoothstep(607.,688.,pos.y)*(1.-smoothstep(19.,94.,abs(pos.x)));
            float3 cottonLight=lerp(float3(.48,.53,.60),float3(.79,.81,.84),smoothstep(-.75,.95,f.facing+.26*up));
            rgb*=lerp(1.,cottonLight*(1.-.33*collar),smoothstep(400.,440.,pos.y));
            float cotton=smoothstep(.20,.50,base.g);
            float3 tint=lerp(float3(.74,.87,1.01),float3(.855,.895,.925),cotton);
            rgb*=lerp(1.,tint,max(cotton,1.-smoothstep(445.,480.,pos.y)));
        }
    }else if(garment.w>0.){
        float shoulder=smoothstep(510.,619.,pos.y)*(1.-smoothstep(44.,115.,abs(pos.x)));
        float sky=smoothstep(-.84,1.,f.facing+.32*up);
        rgb*=lerp(float3(.63,.68,.79),float3(1.05,1.06,1.045),sky)*(1.-.3*shoulder);
        #ifndef WORKSHOP_CAST
        float3 cut=garment.xyz*640.-float3(320.,0.,128.);
        float coverage=smoothstep(118.,123.,cut.y);
        float share=_CampusRoom.x>.5?1.:(_CampusPlace.x>.5?.42:0.);
        float3 dye=base/max(garment.w,.001);
        float blue=smoothstep(.49,.78,dye.b-dye.r);
        float ivory=smoothstep(.23,.53,dye.r);
        float seam=smoothstep(539.,617.,pos.y)*(1.-smoothstep(60.,117.,abs(pos.x)));
        float fold=max(smoothstep(.025,.53,cavity),.84*seam);
        float under=smoothstep(.22,.90,-up);
        float3 bounce=_CastSky.rgb*lerp(1.,f.window,.15)*(.86+.22*sky)*(1.-.41*fold-.34*under);
        float3 blueLight=lerp(rgb*float3(.56,.77,.93),lerp(rgb,bounce*float3(.077,.469,.984),float3(.88,.59,.61)),share);
        float3 whiteLight=lerp(rgb*float3(.91,.88,.84),lerp(rgb*float3(1.016,.970,.920),bounce*float3(.78,.738,.722),.28),share);
        if(school){
            float facing=smoothstep(-.36,1.,f.facing+.42*up);
            float sleeve=smoothstep(114.,174.,abs(cut.x));
            float gloss=facing*facing*(.28+.72*sleeve);
            float3 fill=bounce*float3(.006,.18,.469)*lerp(.76,1.10,facing);
            blueLight=lerp(rgb*float3(.056,.565,.68),fill,.54)+bounce*float3(.0,.111,.139)*gloss;
            blueLight*=(1.-.26*fold-.16*under)*lerp(float3(.96,.91,.91),float3(1.,.75,.84),sleeve*(1.-gloss));
            whiteLight=lerp(whiteLight,_CastSky.rgb*f.window*float3(.57,.54,.508),.48)*(1.-.39*fold-.16*under);
            if(cut.y<100.)rgb*=lerp(1.,float3(.22,.37,.354),smoothstep(-.045,.045,base.g*.48-base.r));
        }
        rgb=lerp(rgb,blueLight,blue*coverage);
        rgb=lerp(rgb,whiteLight,ivory*coverage)*(1.-.19*seam*coverage);
        if((style<.5||(style>1.5&&style<2.5))&&school){
            float edge=min(min(cut.y-578.-abs(cut.x)*.63,58.-abs(cut.x)),cut.z-25.);
            rgb*=1.-.59*panel(edge+2.8)*coverage*(1.-smoothstep(593.,626.,cut.y));
            rgb=lerp(rgb,castThroat(pos.y,f),panel(edge)*coverage);
        }
        #endif
    }
    return rgb;
}
float3 castSurface(float3 paint,float3 n,float3 world,float shadow,float4 pos,float4 surface,float4 garment,float shut,bool eye) {
    float style=_Costume.x;
    float cavity=surface.y;
    bool isPalm=surface.x>1.5;
    bool hair=surface.w>.5&&!isPalm;
    bool face=surface.z>.5&&!isPalm&&!eye&&!hair;
    bool dark=hair&&(style<.5||(style>1.5&&style<2.5)||style>3.5);
    bool school=_CampusRoom.y>.5;
    #ifdef WORKSHOP_CAST
     school=false;
    #endif
    CastFill f=castLightAt(world,n,shadow);
    float3 rgb=castBase(paint,n,world,shadow,dark,f);
    rgb*=lerp(1.,float3(.46,.395,.375),smoothstep(.025,.76,cavity));
    if(eye)rgb=castEye(rgb,paint,pos.xyz,n.y,style,pos.w,shut,f,school);
    else if(hair)rgb=castCrown(rgb,pos.xyz,n.y,cavity,style,pos.w,f,school);
    else if(face||isPalm){
        rgb=castSkin(rgb,paint,n.y,f);
        if(isPalm){
            if(_CampusRoom.y>.5){
                rgb*=lerp(float3(.80,.65,.57),float3(1.12,1.10,1.01),smoothstep(-.28,.65,n.y));
                rgb*=lerp(1.,float3(.41,.22,.17),smoothstep(.065,.53,cavity));
            }
        }else rgb=castFace(rgb,pos.xyz,style,pos.w,shut,f,school,true);
    }else rgb=castCloth(rgb,paint,garment,pos.xyz,n.y,style,cavity,f,school);
    return rgb+paint*fixtureLight(world,n,0.);
}
#endif
