Shader "AfterBell/Fragments"
{
    SubShader{
        Tags{"RenderType"="Opaque" "Queue"="Geometry+2"}
        Pass{
            CGPROGRAM
            #pragma vertex vert
            #pragma fragment frag
            #pragma target 3.5
            #include "UnityCG.cginc"
            #include "../Shaders/Daylight.cginc"
            struct Input {float4 vertex:POSITION;float3 normal:NORMAL;float4 color:COLOR;};
            struct Screen {float4 pos:SV_POSITION;float4 color:COLOR;float3 world:TEXCOORD0;float3 normal:TEXCOORD1;};
            Screen vert(Input v){
                Screen o;o.pos=UnityObjectToClipPos(v.vertex);
                o.world=mul(unity_ObjectToWorld,v.vertex).xyz;
                o.normal=UnityObjectToWorldNormal(v.normal);
                o.color=float4(GammaToLinearSpace(v.color.rgb),v.color.a);return o;
            }
            half4 frag(Screen i):SV_Target{
                float3 lit=campusLight(i.color.rgb,normalize(i.normal),i.world,1.,.96,0.,1.);
                return half4(lerp(gradeCampus(lit,i.world),i.color.rgb,i.color.a),1.);
            }
            ENDCG
        }
    }
}
