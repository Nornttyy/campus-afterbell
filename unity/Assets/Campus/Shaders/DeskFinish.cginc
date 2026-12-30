#ifndef AFTERBELL_DESK_FINISH
#define AFTERBELL_DESK_FINISH
// Frame and enamel use the same local coordinate convention as the source
// meshes. A floor-space approximation shades the wrong end of an inverted
// chair and slides across the return of an opening drawer.
float deskContact(float3 p, bool tube){
    p.x=abs(p.x);
    float a=1.;
    if(tube){
        if(p.x>.45){
            a-=.19*smoothstep(.75,.845,p.y);
            a-=.24*(1.-smoothstep(0.,.036,abs(abs(p.z)-.274)))*smoothstep(.60,.72,p.y);
        }else a-=.24*(1.-smoothstep(0.,.05,abs(p.y-.39)));
        a-=.42*(1.-smoothstep(.036,.088,p.y));
    }else if(p.z<-.385){
        float pull=length(float2(max(0.,p.x-.105),p.y-.722));
        a-=.47*(1.-smoothstep(.003,.023,length(p.xy-float2(.104,.7325))));
        a-=.23*(1.-smoothstep(0.,.038,pull));
        a-=.21*smoothstep(.778,.814,p.y);
        a-=.13*smoothstep(.460,.496,p.x);
    }else{
        a-=.18*smoothstep(.788,.837,p.y);
        a-=.18*(1.-smoothstep(.647,.705,p.y));
        a-=.08*smoothstep(.465,.50,p.x);
        a-=.17*(1.-smoothstep(0.,.022,length(p.yz-float2(.78,0.))));
    }
    return saturate(a);
}
float3 deskTint(float y,float daylight,bool ordinary){
    float under=smoothstep(.41,.81,y)*(1.-smoothstep(.825,.86,y));
    float foot=1.-smoothstep(.025,.31,y);
    if(ordinary)return (1.-.28*under-.15*foot)*lerp(float3(1.03,1.01,.98),float3(1.14,1.12,1.07),daylight);
    return (1.-.40*under-.42*foot)*lerp(float3(.94,.94,.96),float3(1.125,1.11,1.09),daylight);
}
// In the room, the broad window band moves with the eye. The white floor
// return ends at the foot. Night scenes have no artificial window strip.
float3 deskReflection(float3 rgb,float3 n,float3 v,float height,float day,float visibility,bool tube){
    float3 ray=reflect(-v,n);
    float strip=smoothstep(.36,.74,abs(ray.x))*(1.-smoothstep(.18,.65,abs(ray.y-.18)));
    float edge=1.-saturate(dot(n,v));
    float glancing=edge*edge*edge;
    if(tube){
        float band=smoothstep(.04,.28,ray.y)*(1.-smoothstep(.44,.84,ray.y));
        float low=1.-smoothstep(-.55,-.025,ray.y);
        float sky=.32+.68*day;
        rgb*=1.-.24*(1.-band)-.13*low;
        rgb+=float3(.29,.32,.33)*sky*band*(.35+.65*abs(ray.x));
        rgb+=float3(.061,.046,.027)*low*sky;
        if(_CampusRoom.y>.5){
            float foot=1.-smoothstep(.13,.53,height);
            float rim=smoothstep(.045,.084,height)*smoothstep(.68,.986,abs(ray.x));
            rgb*=(lerp(.92,1.,visibility)+.045*foot)*float3(.97,1.,1.01);
            rgb+=float3(.115,.115,.102)*rim*(.45+.55*foot)+float3(.057,.056,.046)*(1.-foot);
        }
    }else if(_SchoolShell.z>.5){
        float down=max(0.,-n.y);
        rgb*=1.-.40*(1.-smoothstep(0.,.16,abs(height-.835)))-.33*down;
        if(_CampusRoom.y>.5){
            float3 side=lerp(float3(.75,.83,.86),float3(1.02,1.07,1.09),1.-smoothstep(.61,.83,height));
            rgb*=lerp(side,float3(.41,.51,.53),down);
        }
        rgb+=float3(.061,.068,.073)*strip*(.35+.65*day);
    }
    return rgb+float3(.80,.91,1.)*(tube?.34:.13)*(.23+.77*glancing)*strip;
}
#endif
