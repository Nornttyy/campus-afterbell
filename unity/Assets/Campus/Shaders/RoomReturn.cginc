#ifndef CAMPUS_ROOM_RETURN
#define CAMPUS_ROOM_RETURN
// Sun-facing panes are on the far side of the coach. Local seat and
// luggage-bay coordinates remain stable while the exterior moves.
void coachReturn(float3 p,float3 n,float3 v,float mode,float occlusion,inout float3 indirect,inout float3 key){
    float height=p.y-.70;
    float across=abs(13.30-p.z);
    float reach=(15.81-p.z)/max(.001,_CampusToSun.z);
    float2 hit=p.xy+reach*_CampusToSun.xy;
    float py=.5+(hit.y-2.378)/1.224;
    if(reach>0.&&hit.x>-6.7&&hit.x<10.95&&py>0.&&py<1.){
        float opacity=lerp(.835,.605,smoothstep(.22,1.,py));
        key*=1.-opacity*float3(.524,.515,.478);
    }
    if(mode<11.5){
        float aisle=1.-smoothstep(.42,2.47,across);
        indirect*=occlusion;key*=lerp(1.,occlusion,.43);
        if(height<1.){
            indirect*=lerp(float3(.815,.849,.865),float3(.924,.905,.858),aisle);
            key*=float3(1.035,.952,.862);
            float foot=smoothstep(.01,.19,occlusion)*(1.-smoothstep(.23,.78,occlusion));
            indirect*=1.+foot*float3(.73,.68,.58);
            float3 reflected=reflect(-v,n);
            float gap=(reflected.x<0.?-6.624:13.4)-p.x;
            float2 through=p.yz+reflected.yz*(gap/(sign(reflected.x)*max(.001,abs(reflected.x))+.00001));
            float aperture=(1.-smoothstep(.48,.89,abs(through.x-2.378)))*(1.-smoothstep(1.80,2.50,abs(through.y-13.3)));
            indirect+=float3(.16,.20,.25)*aperture*occlusion;
        }else indirect*=1.+float3(.36,.48,.59)*pow(1.-saturate(dot(v,n)),4.);
    }else if(mode==13.){
        float rim=smoothstep(.32,2.21,across);
        float lining=smoothstep(1.20,1.72,across)*(1.-smoothstep(1.72,2.12,across));
        indirect*=(lerp(float3(.863,.956,1.14),float3(.619,.764,.895),rim)+float3(.09,.11,.17)*lining)*(1.-.27*smoothstep(1.75,2.12,across));
    }else if(height<2.58&&across<2.60){
        float band=smoothstep(.04,1.24,height);
        float edge=smoothstep(.08,2.22,across);
        float cover=1.-.28*smoothstep(1.96,2.45,height);
        float seats=1.-smoothstep(2.9,4.9,abs(p.x-1.48));
        float shade=1.-.33*seats*edge*(1.-band);
        float3 sky=lerp(float3(.648,.682,.72),float3(1.165,1.139,1.113),band*(.81+.19*edge));
        float bounce=smoothstep(.025,.46,height)*(1.-smoothstep(.58,1.10,height));
        indirect*=(sky+float3(.271,.217,.169)*bounce)*cover*shade;
        if(mode==12.)indirect*=1.+.181*(1.-smoothstep(.14,.8,abs(n.y)))*smoothstep(.44,.92,height);
        if(mode==15.){
            float sill=1.-smoothstep(0.,.145,abs(height-.995));
            float foot=1.-smoothstep(.02,.20,height);
            float low=1.-smoothstep(.18,.94,height);
            indirect*=1.-smoothstep(2.295,2.39,across)*(.52*sill+.22*foot+.32*low);
        }
        if(mode==16.||mode==18.){
            float casing=smoothstep(.27,.94,height);
            indirect*=lerp(float3(.63,.659,.697),float3(.997,1.01,1.035),casing);
            indirect*=(1.-.54*max(0.,-n.y))*(1.-.19*(1.-abs(n.y))*smoothstep(.54,1.45,across)*abs(n.z));
        }
    }else if(across<2.60){
        indirect*=lerp(float3(.55,.55,.62),float3(1.01,1.01,1.01),smoothstep(.05,.96,height-2.58));
        if(mode==16.){
            float2 offset=float2(p.x-3.06,13.28-p.z);
            float below=4.043-p.y;
            float under=1.-smoothstep(.865,.915,max(abs(offset.x),abs(offset.y)));
            float3 exposure=lerp(float3(.115,.098,.084),float3(.50,.48,.46),smoothstep(0.,.22,below));
            indirect*=lerp(1.,exposure,under);
            float2 reachUnder=abs(offset+float2(_CampusToSun.x,-_CampusToSun.z)*(below/max(.01,_CampusToSun.y)));
            key*=1.-.97*(1.-smoothstep(.865,.915,max(reachUnder.x,reachUnder.y)))*step(0.,below);
        }
    }
}
float3 coachTrim(float3 c,float3 p,float3 n,float3 v,float mode){
    float roll=1.-saturate(dot(n,v));
    if(mode==12.){
        float hot=max(0.,c.r-.415);
        float red=c.r;
        c*=lerp(1.,float3(.61,.43,.22),smoothstep(.17,1.02,hot))*(1.-.59*hot/(.43+hot));
        float height=p.y-.70;
        float h=height-(height>2.58?2.58:0.);
        float lumbar=1.-smoothstep(0.,.315,abs(h-.387));
        float panel=1.-smoothstep(.01,.72,abs(n.y));
        float side=smoothstep(.35,.96,abs(n.z));
        float lip=smoothstep(1.01,1.24,h);
        float hem=1.-smoothstep(.002,.045,abs(h-1.093));
        float cushion=smoothstep(.36,.93,n.y)*(1.-lip);
        float3 dye=lerp(float3(.69,.64,.64),float3(.68,.712,.76),panel);
        c*=lerp(dye,float3(.89,.977,.748),cushion)*(1.-.68*hem);
        c*=lerp(1.,float3(.39,.19,.29),lumbar*panel*(1.-.52*side));
        c*=lerp(float3(.98,.82,.91),float3(.51,.61,.937),side)*(1.-.18*max(0.,-n.x));
        c+=float3(1.,.41,.095)*(.105*lip+.044*max(0.,n.y))*red;
        c+=float3(1.,.71,.56)*(.013+.174*red)*roll*roll;
    }else if(mode==19.){
        float y=reflect(-v,n).y,red=c.r;
        float sky=smoothstep(.14,.46,y)*(1.-smoothstep(.53,.85,y));
        float face=saturate(n.y);
        c*=lerp(float3(.69,.62,.26),float3(.975,1.13,.40),face);
        c+=float3(.905,1.,.55)*face*(.025+.144*roll*roll+.128*sky)*red;
        c*=lerp(.52,1.,smoothstep(-.24,.56,n.y));
        c+=float3(.115,.081,.018)*red*(1.-face)*roll;
    }
    return c;
}
void dormReturn(float3 p,float3 n,float3 v,float mode,inout float3 indirect,inout float3 lamp){
    // Mirror the four identical rooms about the corridor. Local z points
    // from the room threshold to its end window on either bank.
    float x=p.z>2.6?8.-p.z:-2.8-p.z;
    float z=p.x<9.92?7.2-p.x:p.x-12.64;
    if(p.x>9.92)x=-x;
    float rows=min(abs(z-3.2),abs(z-6.08));
    float ax=abs(x),up=saturate(n.y);
    float windowSide=smoothstep(.7,9.62,z);
    float high=smoothstep(.18,1.92,p.y)*(1.-smoothstep(2.9,3.48,p.y));
    float3 bounce=float3(.030,.024,.011)*(.32+.68*high+.72*up)+float3(.011,.021,.036)*windowSide*(.15+.85*up);
    float aisle=1.-smoothstep(2.05,3.10,ax);
    bounce+=float3(.020,.023,.020)*(.28+.72*high)*(.35+.65*aisle);
    bounce*=1.-.69*(1.-smoothstep(.9,1.24,p.y))*(1.-aisle);
    float wall=smoothstep(2.28,3.09,ax);
    float shelf=1.-smoothstep(.07,.68,min(abs(p.y-.98),abs(p.y-2.23)));
    float bed=1.-(mode==36.?.35:.69)*(1.-smoothstep(1.11,1.52,rows))*wall*shelf;
    if(mode==29.){
        float2 desk=float2(ax,abs(z-2.42)),bunk=float2(abs(ax-2.19),rows);
        float foot=min(length(desk-float2(.445,.65)),length(bunk-float2(.65,1.22)));
        float tableEdge=length(max(0.,desk-float2(.34,.56)));
        float bedEdge=length(max(0.,bunk-float2(.57,1.12)));
        float contact=(.36+.64*smoothstep(.02,.17,foot))*(.74+.26*smoothstep(0.,.46,min(tableEdge,bedEdge)));
        float sash=(1.-smoothstep(1.8,2.976,ax))*smoothstep(.1116,.434,ax);
        contact*=lerp(.44,.91,smoothstep(0.,.52,bedEdge));
        indirect+=float3(.011,.009,.006)+float3(.014,.024,.033)*smoothstep(3.46,9.24,z)*sash;
        indirect*=contact*lerp(.74,1.,smoothstep(.372,1.736,3.10-ax));
        lamp*=contact;
        return;
    }
    if(mode==30.){
        float rim=min(3.1-ax,min(z,9.62-z));
        bounce=float3(.126,.132,.133)*(.59+.57*windowSide)*(.15+.85*smoothstep(0.,.66,rim));
        indirect*=.43;lamp*=1.48;
    }else if(mode==32.){
        float along=z+sign(x)*.84;
        float pillow=min(abs(along-3.20),abs(along-6.08));
        float bedding=lerp(.32,1.,smoothstep(0.,.14,length(max(0.,float2(pillow,abs(ax-2.19))-float2(.206,.395)))));
        bedding*=(1.-.64*smoothstep(2.44,2.85,ax))*lerp(1.,.18,saturate(-n.y));
        bounce+=float3(.151,.172,.164)*(1.-abs(n.y))*(.67+.33*windowSide);
        bounce*=bedding*lerp(1.,.87,up);
        bounce+=float3(.016,.029,.026)*up*bedding*(1.-smoothstep(.0,.60,abs(p.y-1.21)));
        indirect*=bedding;lamp*=bedding;
    }else if(mode==31.){
        bounce+=float3(.075,.079,.065)*up*(.47+.53*windowSide);
        bounce+=float3(.015,.018,.017)*pow(saturate(1.-abs(dot(n,v))),2.)*(.12+.88*up);
    }else if(mode==33.){
        float depth=smoothstep(0.,.34,ax-2.72);
        float exposed=1.-smoothstep(0.,.043,ax-2.72);
        bounce+=float3(.014,.017,.007)*exposed+float3(.019,.017,.013)*up+float3(.011,.012,.012)*abs(n.x);
        float occlusion=lerp(1.,.115,depth)*(1.-.14*abs(n.x));
        bounce*=occlusion;indirect*=occlusion;lamp*=lerp(.52,1.,1.-.885*depth);
    }else if(mode==36.){
        float level=abs(p.y-1.54);
        float fade=1.-.88*smoothstep(2.92,3.45,p.y);
        float gap=length(max(0.,float2(rows,level)-float2(.24,.29)));
        indirect*=lerp(.29,1.,wall)*fade;
        bed*=lerp(.52,1.,smoothstep(0.,.13,gap));
    }
    indirect=(indirect+bounce)*bed;
}
#endif
