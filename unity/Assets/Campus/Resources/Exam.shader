Shader "AfterBell/Exam" {
 Properties { _MainTex("Blank",2D)="white"{} _Answer("Printed",2D)="white"{} _Info("Mask, hint, sheet, back",Vector)=(0,-1,0,0) }
 SubShader{
  Tags {"RenderType"="Opaque" "Queue"="Geometry+25"}
  Cull Off Offset -1,-2
  Pass{
   Tags {"LightMode"="ForwardBase"}
   CGPROGRAM
   #pragma vertex vert
   #pragma fragment frag
   #pragma target 3.5
   #pragma multi_compile_fwdbase nolightmap nodirlightmap nodynlightmap novertexlight
   #include "UnityCG.cginc"
   #include "AutoLight.cginc"
   #include "../Shaders/Daylight.cginc"
   struct Input{float4 vertex:POSITION;float2 uv:TEXCOORD0;};
   struct Vary{ float4 pos:SV_POSITION;float2 uv:TEXCOORD0; float3 world:TEXCOORD1;float3 n:TEXCOORD2; SHADOW_COORDS(3) };
   sampler2D _MainTex,_Answer;
   float4 _Info;
   Vary vert(Input v){
    Vary o;o.pos=UnityObjectToClipPos(v.vertex);o.uv=v.uv;
    o.world=mul(unity_ObjectToWorld,v.vertex).xyz;o.n=UnityObjectToWorldNormal(float3(0,0,1));
    TRANSFER_SHADOW(o);
    return o;
   }
   half4 frag(Vary i):SV_Target {
    float2 uv=i.uv;
    float3 base=tex2D(_MainTex,uv).rgb;
    if(_Info.z>.5){
      float2 xy=(float2(uv.x,1.-uv.y)-float2(.044,.193))/float2(.465,.120);
      float2 ij=floor(xy);
      float id=ij.x*6.+ij.y;
      float3 solved=tex2D(_Answer,uv).rgb;
      if(all(ij>=0.)&&all(ij<float2(2.,6.))){
        if(fmod(floor(_Info.x/exp2(id)),2.)>.5)base=solved;
        if(abs(id-_Info.y)<.25&&all(frac(xy)<.95))base*=float3(.71,.888,.575);
      }
      base*=float3(.855,.823,.769);
    }
    float3 n=normalize(i.n);
    n*=dot(_WorldSpaceCameraPos-i.world,n)>0.?1.:-1.;
    return half4(gradeCampus(campusLight(base,n,i.world,SHADOW_ATTENUATION(i),.98,0.,0.),i.world),1.);
   }
   ENDCG
  }
 }
}
