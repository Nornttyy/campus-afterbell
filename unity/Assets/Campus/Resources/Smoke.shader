Shader "AfterBell/Smoke"
{
 Properties { _Field("Advected density",3D)="white"{} _Bounds("Cloud",Vector)=(0,0,0,0) _Extent("Extent",Vector)=(1,1,1,0) _FX("Clock",Vector)=(0,0,1,0) }
 SubShader{
  Tags{"RenderType"="Transparent" "Queue"="Transparent+20" "DisableBatching"="True"}
  Cull Front ZWrite Off ZTest Always Blend One OneMinusSrcAlpha
  Pass{
   CGPROGRAM
   #pragma vertex vert
   #pragma fragment frag
   #pragma target 3.5
   #include "UnityCG.cginc"
   sampler3D _Field;
   UNITY_DECLARE_DEPTH_TEXTURE(_CameraDepthTexture);
   float4 _FX,_Bounds,_Extent;
   struct Pixel {float4 p:SV_POSITION;float4 screen:TEXCOORD0;float3 world:TEXCOORD1;};
   Pixel vert(float4 p:POSITION){
     Pixel o;o.p=UnityObjectToClipPos(p);o.screen=ComputeScreenPos(o.p);
     o.world=mul(unity_ObjectToWorld,p).xyz;return o;
   }
   float density(float3 w){
      float3 p=(w-_Bounds.xyz)/_Extent.xyz*1.22;
      float3 a=w+float3(sin(_FX.x*.6+w.y)*.13,-_FX.x*.22,cos(_FX.x*.45+w.x)*.12)+_FX.w;
      float b=tex3Dlod(_Field,float4(a*.045,0)).r;
      float curls=tex3Dlod(_Field,float4((a+float3(b,-b,b))*.15,0)).r;
      float fine=tex3Dlod(_Field,float4(a*.32,0)).r;
      float n=b*.58+curls*.30+fine*.12;
      float lobes=min(length(p-float3(-.21,-.14,.1)),min(length((p-float3(.24,-.12,-.15))*float3(1.,1.1,1.)),length((p-float3(-.05,.22,-.1))*float3(1.16,1.,1.12))));
      lobes=min(lobes,length(float3(p.x*2.2,(p.y+.65)*.72,p.z*2.2)));
      float edge=1.-smoothstep(.38,.85,lobes+(n-.5)*.95);
      float floorFade=smoothstep(_Bounds.w-.06,_Bounds.w+.14,w.y);
      return edge*floorFade*(.08+smoothstep(.22,.76,n)*1.35)*_FX.z;
   }
   half4 frag(Pixel i):SV_Target{
      float3 eye=_WorldSpaceCameraPos;
      float3 ray=normalize(i.world-eye);
      float depth=SAMPLE_DEPTH_TEXTURE_PROJ(_CameraDepthTexture,UNITY_PROJ_COORD(i.screen));
      float surface=LinearEyeDepth(depth)/max(.001,-mul((float3x3)UNITY_MATRIX_V,ray).z);
      ray.z*=-1.;eye.z*=-1.;
      float3 inv=rcp(ray+1e-7);
      float3 t0=(_Bounds.xyz-_Extent.xyz-eye)*inv,t1=(_Bounds.xyz+_Extent.xyz-eye)*inv;
      float3 mn=min(t0,t1),mx=max(t0,t1);
      float start=max(0.,max(mn.x,max(mn.y,mn.z))),stop=min(surface,min(mx.x,min(mx.y,mx.z)));
      if(stop<=start)discard;
      float stride=(stop-start)/40.;
      float jitter=frac(sin(dot(floor(i.p.xy),float2(12.9898,78.233)))*43758.5453);
      float4 sum=0.;
      const float3 lightDir=normalize(float3(-.8,.72,-.22));
      [loop] for(int j=0;j<40;j++){
        float3 w=eye+ray*(start+(float(j)+jitter)*stride);
        float d=density(w);
        if(d>.012){
          float shade=exp(-density(w+lightDir*.38)*2.6-density(w+lightDir*.85)*1.4);
          float h=saturate((w.y-_Bounds.w)/2.7);
          float3 color=lerp(float3(.25,.28,.32),float3(.95,.95,.93),.18+shade*.62+h*.18);
          float alpha=1.-exp(-d*stride*9.);
          sum.rgb+=(1.-sum.a)*color*alpha;sum.a+=(1.-sum.a)*alpha;
          if(sum.a>.998)break;
        }
      }
      if(sum.a<.002)discard;
      return sum;
   }
   ENDCG
  }
 }
}
