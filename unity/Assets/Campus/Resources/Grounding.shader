Shader "AfterBell/Grounding" {
    SubShader {
        Tags { "Queue"="Transparent-45" "RenderType"="Transparent" }
        Pass {
            ZWrite Off Cull Off ZTest LEqual ColorMask RGB
            Blend SrcAlpha OneMinusSrcAlpha
            Offset -1,-1
            CGPROGRAM
            #pragma target 3.5
            #pragma vertex vert
            #pragma fragment frag
            #include "UnityCG.cginc"
            struct In {
                float4 vertex:POSITION;
                float4 coord:TEXCOORD0;
                float3 a:TEXCOORD1;
                float3 b:TEXCOORD2;
                float3 c:TEXCOORD3;
                float3 d:TEXCOORD4;
            };
            struct Out {
                float4 pos:SV_POSITION;
                float4 coord:TEXCOORD0;
                float3 a:TEXCOORD1;
                float3 b:TEXCOORD2;
                float3 c:TEXCOORD3;
                float3 d:TEXCOORD4;
            };
            Out vert(In v){
                Out o;
                o.pos=UnityObjectToClipPos(v.vertex);
                o.coord=v.coord;o.a=v.a;o.b=v.b;o.c=v.c;o.d=v.d;
                return o;
            }
            float4 _CampusGrade;
            // Project a short segment from the middle finger towards
            // the elbow onto the desk, or onto the two tilted page leaves.
            float hand(float3 p,float3 a,float3 b,bool page){
                float3 axis=b-a;
                float s=saturate(dot(p.xz-a.xz,axis.xz)/max(.00001,dot(axis.xz,axis.xz)));
                float3 at=lerp(a,b,s);
                float h=max(0.,at.y-p.y);
                float2 offset=p.xz-at.xz-(page?float2(.16,.045):float2(.22,.07))*h;
                float r=page?.041+.031*s+.21*h:.048+.017*s+.22*h;
                float d=dot(offset,offset)/(r*r);
                if(page)return exp(-d)*(1.-smoothstep(.01,.21,h))*.64;
                return (.23*exp(-.38*d)+.34*exp(-1.5*d))*(1.-smoothstep(.027,.28,h));
            }
            half4 frag(Out o):SV_Target{
                float gain=clamp(_CampusGrade.z/.78,0.,1.26);
                if(o.coord.w>1.5){
                    float3 at=o.coord.xyz;
                    bool page=o.coord.w>2.5;
                    float scale=max(hand(at,o.a,o.b,page),hand(at,o.c,o.d,page));
                    float2 edge=float2(.59,.415)-abs(at.xz);
                    scale*=smoothstep(0.,.058,min(edge.x,edge.y));
                    return half4(.075,.060,.049,saturate(gain*scale));
                }
                float2 d=abs(o.coord.xy);
                float box=o.coord.w;
                float radius=lerp(dot(d,d),max(d.x,d.y),box);
                float fade=1.-smoothstep(.02+.64*box,1.,radius);
                if(box>.8){
                    float turn=smoothstep(.02,.92,d.x);
                    float2 edge=1.-smoothstep(float2(.58,.77-.22*turn),1.,d);
                    fade=edge.x*edge.y*lerp(1.,.57,turn);
                }
                return half4(.014,.012,.009,gain*o.coord.z*fade);
            }
            ENDCG
        }
    }
}
