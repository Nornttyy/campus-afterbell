Shader "AfterBell/Focus"
{
 Properties { _MainTex("Selection",2D)="black"{} }
 SubShader
 {
    ZWrite Off ZTest Always Cull Off
    Pass
    {
        Blend SrcAlpha OneMinusSrcAlpha, Zero One
        CGPROGRAM
        #include "UnityCG.cginc"
        #pragma target 3.5
        #pragma vertex vert_img
        #pragma fragment Edge
        sampler2D _MainTex;
        float4 _MainTex_TexelSize;
        half4 Edge(v2f_img i):SV_Target{
            // Four bilinear corner pairs cover a two-pixel rim. The green
            // channel suppresses drawing over a hand in front of the item.
            float2 t=abs(_MainTex_TexelSize.xy)*1.5;
            half2 c=tex2D(_MainTex,i.uv).rg;
            half r=0;
            [unroll] for(int y=-1;y<=1;y++){
                [unroll] for(int x=-1;x<=1;x++){
                    r=max(r,tex2D(_MainTex,i.uv+float2(x,y)*t).r);
                }
            }
            half a=saturate(r*1.9)*(1-max(c.r,c.g));
            return half4(.330,.710,1.,a*.95);
        }
        ENDCG
    }
    Pass
    {
        ZWrite On ZTest LEqual Blend Off
        CGPROGRAM
        #include "UnityCG.cginc"
        #pragma vertex vert
        #pragma fragment frag
        float4 vert(float4 v:POSITION):SV_POSITION{return UnityObjectToClipPos(v);}
        half4 frag():SV_Target{return half4(1,0,0,1);}
        ENDCG
    }
 }
}
