Shader "Campus/Techniques"
{
 SubShader {
   Tags{"Queue"="Transparent" "RenderType"="Transparent" "DisableBatching"="True"}
   Pass{
     ZWrite Off Cull Off Blend SrcAlpha OneMinusSrcAlpha
     CGPROGRAM
     #pragma vertex vert
     #pragma fragment frag
     #pragma target 3.5
     #pragma exclude_renderers gles
     #pragma multi_compile_local FOR_GLOW FOR_RUNE FOR_STREAM FOR_SEAL FOR_EDGE FOR_FLARE FOR_FLAME
     #include "UnityCG.cginc"
     float4 _Stroke,_Size;
     float3 ink,base,light;
     #define age (_Stroke.x)
     #define phase (_Stroke.y)
     #define opacity (_Stroke.z)
     #define mode (_Stroke.w)
     #define span (_Size.x)
     #define reach (_Size.y)
     #include "../Shaders/Spells.cginc"
     struct Vary{float4 pos:SV_Position;float2 uv:TEXCOORD0;float tint:TEXCOORD1;};
     Vary vert(float4 vertex:POSITION,float2 uv:TEXCOORD0){
        Vary o;
        o.uv=uv*2.-1.;o.tint=1.;
        #if defined(FOR_GLOW)
           float4 center=mul(UNITY_MATRIX_MV,float4(0,0,0,1));
           float r=min(length(mul((float3x3)UNITY_MATRIX_MV,float3(1,0,0))),max(.001,-center.z*1.48));
           center.xy+=o.uv*r;
           o.pos=mul(UNITY_MATRIX_P,center);
        #elif defined(FOR_STREAM)
           float u=vertex.x,id=vertex.z;
           o.tint=seed(id*1.9+24.);
           float width=(.58+.76*o.tint)*(.055+.10*seed(id*5.))*span;
           width*=mode<.5?.42:mode<1.5?.26:.83;
           float3 flip=float3(1,1,-1);
           float4 view=mul(UNITY_MATRIX_MV,float4(flip*path(u,id),1.));
           float3 tangent=mul((float3x3)UNITY_MATRIX_MV,flip*(path(min(1.,u+.016),id)-path(max(0.,u-.016),id)));
           float2 side=normalize(float2(-tangent.y,tangent.x)+.000001);
           view.xy+=side*width*vertex.y;
           o.pos=mul(UNITY_MATRIX_P,view);o.uv=vertex.xy;
        #else
           o.pos=UnityObjectToClipPos(vertex);
           #if defined(FOR_RUNE)
              o.uv.y=-o.uv.y;
           #endif
        #endif
        return o;
     }
     half4 frag(Vary i):SV_Target{
        #if defined(FOR_GLOW)
        return glowPaint(i.uv,i.tint);
        #elif defined(FOR_RUNE)
        return runePaint(i.uv,i.tint);
        #elif defined(FOR_STREAM)
        return streamPaint(i.uv,i.tint);
        #elif defined(FOR_SEAL)
        return sealPaint(i.uv);
        #elif defined(FOR_EDGE)
        return edgeGlowPaint(i.uv);
        #elif defined(FOR_FLAME)
        return flamePaint(i.uv);
        #else
        return flarePaint(i.uv);
        #endif
     }
     ENDCG
   }
 }
}
