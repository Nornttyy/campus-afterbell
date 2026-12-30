Shader "AfterBell/Air"
{
 Properties { _FX("Shape, intensity, orange, fill",Vector)=(0,1,0,0) _Cull("Culling",Float)=2 _Depth("Depth",Float)=4 _Write("Write depth",Float)=0 }
 SubShader{
  Tags{"RenderType"="Transparent" "Queue"="Transparent" "DisableBatching"="True"}
  Cull [_Cull] ZWrite [_Write] ZTest [_Depth] Blend SrcAlpha OneMinusSrcAlpha
  Pass{
   CGPROGRAM
   #pragma vertex vert
   #pragma fragment frag
   #pragma target 3.5
   #include "UnityCG.cginc"
   #include "../Shaders/Daylight.cginc"
   struct Vertex {float4 p:POSITION;float3 n:NORMAL;float2 uv:TEXCOORD0;float4 c:COLOR;};
   struct Pixel {float4 p:SV_POSITION;float3 n:TEXCOORD0;float2 uv:TEXCOORD1;float3 wp:TEXCOORD2;float4 c:COLOR;};
   float4 _FX;
   Pixel vert(Vertex v){
     Pixel o;o.p=UnityObjectToClipPos(v.p);o.wp=mul(unity_ObjectToWorld,v.p).xyz;
     o.n=UnityObjectToWorldNormal(v.n);o.uv=v.uv;o.c=v.c;return o;
   }
   half4 frag(Pixel p,float flip:VFACE):SV_Target{
     float3 normal=normalize(p.n),eye=normalize(_WorldSpaceCameraPos-p.wp);
     float f=saturate(dot(normal,eye));
     if(_FX.x<.5){
       float rim=pow(1.-f,2.8);
       float gloss=pow(saturate(dot(mul((float3x3)UNITY_MATRIX_V,normal),normalize(float3(-.45,.65,1.)))),55.);
       float3 base=lerp(float3(1.,.28,.58),float3(1.,.55,.12),_FX.z);
       float3 edge=lerp(float3(1.,.72,.86),float3(1.,.83,.40),_FX.z);
       float3 color=lerp(lerp(base,edge,.75*rim),float3(1.,.96,.99),gloss*.9);
       return half4(color,(.13+_FX.w*.28+rim*.50+gloss*.23)*_FX.y);
     }
     if(_FX.x<1.5)return half4(lerp(float3(.24,.40,.10),float3(.64,.76,.24),f),smoothstep(0.,.6,f)*.27*_FX.y);
     float2 q=(p.uv-.5)*2.;
     float d=length(q);
     if(_FX.x<2.5){
       float t=saturate((d-.041667)/.9375);
       float a=t<.3?lerp(.88,.65,t/.3):t<.7?lerp(.65,.16,(t-.3)/.4):.16*(1.-t)/.3;
       return half4(1.,.975,.86+.14*t,a*_FX.y);
     }
     if(_FX.x<3.5){
       float crossRay=pow(saturate((1.-abs(q.x*q.y)*39.)*(1.-d)),3.);
       float core=1.-smoothstep(.04,.33,d);
       float ring=1.-smoothstep(.01,.045,abs(d-.58));
       return half4(1.,.97,.84,saturate(core+ring*.5+crossRay*3.+.3*(1.-smoothstep(0.,1.,d)))*_FX.y);
     }
     if(_FX.x<4.5){
       float angle=atan2(q.x,q.y)*5.;
       float a=abs(frac(angle/6.2831853+.5)-.5)*1.2566371;
       float edge=.79/(cos(a)+2.58*sin(a));
       float star=1.-smoothstep(edge-.028,edge+.016,d);
       float core=1.-smoothstep(.0,.05,d-.67*edge);
       return half4(1.,.64+.25*core,.035+core*.45,saturate(star+.24*(1.-smoothstep(.0,1.,d)))*_FX.y);
     }
     if(_FX.x<5.5){
       float a=(1.-smoothstep(.16,1.,p.uv.x))*(1.-smoothstep(.83,1.,abs(p.uv.y)));
       return half4(1.,1.,1.,a*_FX.y);
     }
     if(_FX.x<6.5){
       float3 c=GammaToLinearSpace(p.c.rgb);
       if(p.c.a<.5&&flip<0.)c=float3(.905,.625,.056);
       return half4(gradeCampus(campusLight(c,normal*sign(flip),p.wp,1.,.74,0.,1.),p.wp),1.);
     }
     return half4(p.c.rgb,p.c.a*_FX.y);
   }
   ENDCG
  }
 }
}
