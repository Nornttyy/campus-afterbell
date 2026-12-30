Shader "AfterBell/Hotpot steam"{
 SubShader{
  Tags{"Queue"="Transparent" "RenderType"="Transparent" "IgnoreProjector"="True"}
  Pass{
   Cull Off ZWrite Off Blend SrcAlpha OneMinusSrcAlpha
   CGPROGRAM
   #pragma target 3.0
   #pragma vertex vert
   #pragma fragment frag
   #include "UnityCG.cginc"
   uniform float _BrothTime;
   struct Pixel{float4 pos:SV_POSITION;float2 uv:TEXCOORD0;float phase:TEXCOORD1;};
   Pixel vert(float4 v:POSITION,float2 uv:TEXCOORD0){
    Pixel o;o.uv=uv;o.phase=dot(v.xz,float2(2.73,-1.19));
    float4 center=mul(UNITY_MATRIX_MV,v);
    center.xy+=(uv-.5)*float2(.65,1.18);
    center.x+=uv.y*uv.y*.083*sin(_BrothTime*.87+o.phase+uv.y*3.);
    o.pos=mul(UNITY_MATRIX_P,center);
    return o;
   }
   float rnd2(float2 p){return frac(sin(dot(p,float2(127.1,311.7)))*43758.5453);}
   float turbulence(float2 p){
    float2 i=floor(p),f=frac(p);f=f*f*(3.-2.*f);
    return lerp(lerp(rnd2(i),rnd2(i+float2(1,0)),f.x),lerp(rnd2(i+float2(0,1)),rnd2(i+1),f.x),f.y);
   }
   half4 frag(Pixel i):SV_Target{
    float h=i.uv.y,t=_BrothTime+i.phase;
    float curl=.075*sin(h*9.-t*1.1)+.05*sin(h*14.-t*.8);
    float2 q=(i.uv.x-float2(.36,.62)+float2(curl,-curl*.78)*h)/(.065+.17*h);
    float noiseVal=turbulence(float2(i.uv.x*7.+i.phase,h*6.-t*.9));
    float mask=smoothstep(0.,.09,h)*(1.-smoothstep(.44,1.,h));
    return half4(.94,.94,.91,dot(exp(-q*q),float2(.23,.18))*mask*(.18+noiseVal));
   }
   ENDCG
  }
 }
}
