Shader "AfterBell/Lessons" {
 Properties { _MainTex("Stroke order and density",2D)="white"{} }
 SubShader {
    Tags{"Queue"="Transparent-20" "RenderType"="Transparent" }
    Pass {
        Tags {"LightMode"="ForwardBase"}
        Blend SrcAlpha OneMinusSrcAlpha
        ZWrite Off
        Cull Back
        Offset -1,-1
        CGPROGRAM
        #pragma target 3.5
        #pragma vertex vert
        #pragma fragment frag
        #pragma multi_compile_fwdbase nolightmap nodirlightmap nodynlightmap novertexlight
        #include "UnityCG.cginc"
        #include "AutoLight.cginc"
        #include "../Shaders/Daylight.cginc"
        sampler2D _MainTex;
        float4 _Progress;
        struct Vary {float4 pos:SV_POSITION;float2 uv:TEXCOORD0;float3 world:TEXCOORD1;SHADOW_COORDS(2)};
        Vary vert(appdata_base v){
            Vary o;
            o.pos=UnityObjectToClipPos(v.vertex);
            o.world=mul(unity_ObjectToWorld,v.vertex).xyz;
            o.uv=(clamp(v.texcoord.xy,.002,.998)+_Progress.xy)/float2(3.,4.);
            TRANSFER_SHADOW(o);
            return o;
        }
        half4 frag(Vary i):SV_Target{
            float2 chalk=tex2D(_MainTex,i.uv).rg;
            float a=_Progress.w*chalk.y*smoothstep(chalk.x,chalk.x+.037,_Progress.z);
            clip(a-.004);
            float3 lit=campusLit(float3(.8796,.8796,.7379),float3(0,0,-1),i.world,
                                 SHADOW_ATTENUATION(i),.96,0.,0.,0.,0.,1.);
            return half4(gradeCampus(lit,i.world),a);
        }
        ENDCG
    }
 }
}
