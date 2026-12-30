Shader "Campus/Trap volume" {
 Properties {
  _Reach ("Distance to furniture",2D)="white"{}
  _Alert ("Alarm",Float)=0
 }
 SubShader {
  Tags {"Queue"="Transparent+11" "RenderType"="Transparent" "IgnoreProjector"="True" "DisableBatching"="True"}
  Pass {
   Cull Front ZTest Always ZWrite Off Blend SrcAlpha OneMinusSrcAlpha
   CGPROGRAM
   #pragma target 3.5
   #pragma vertex vert
   #pragma fragment frag
   #include "UnityCG.cginc"
   UNITY_DECLARE_DEPTH_TEXTURE(_CameraDepthTexture);
   sampler2D _Reach;
   float _Alert;
   static const float aperture=.034, lengthLimit=12., slope=.265115859;
   struct Varying { float4 pos:SV_POSITION; float3 lens:TEXCOORD0;float4 screen:TEXCOORD1;float3 eye:TEXCOORD2; };
   Varying vert(float4 v:POSITION){
    Varying o;
    o.pos=UnityObjectToClipPos(v);
    o.lens=v.xyz*float3(1,1,-1);
    o.screen=ComputeScreenPos(o.pos);
    o.eye=mul(unity_WorldToObject,float4(_WorldSpaceCameraPos,1.)).xyz*float3(1,1,-1);
    return o;
   }
   bool limitRay(float3 eye,float3 dir,inout float nearT,inout float farT){
    if(abs(dir.z)>.00001){
     float2 plane=(float2(0.,lengthLimit)-eye.z)/dir.z;
     nearT=max(nearT,min(plane.x,plane.y));farT=min(farT,max(plane.x,plane.y));
    }else if(eye.z<0.||eye.z>lengthLimit)return false;
    float z=eye.z+aperture/slope;
    float a=dot(dir.xy,dir.xy)-slope*slope*dir.z*dir.z;
    float b=dot(eye.xy,dir.xy)-slope*slope*z*dir.z;
    float c=dot(eye.xy,eye.xy)-slope*slope*z*z;
    if(abs(a)<.00001){
     if(abs(b)<.00001){if(c>0.)return false;}
     else if(b<0.)nearT=max(nearT,-.5*c/b);
     else farT=min(farT,-.5*c/b);
    }else{
     float det=b*b-a*c;
     if(det<0.){if(a>0.)return false;}
     else{
      float root=sqrt(det);
      float2 pair=(-b+float2(-root,root))/a;
      float lo=min(pair.x,pair.y),hi=max(pair.x,pair.y);
      if(a>0.){nearT=max(nearT,lo);farT=min(farT,hi);}
      else if(dir.z>0.)nearT=max(nearT,hi);
      else farT=min(farT,lo);
     }
    }
    return farT>nearT+.0001;
   }
   float lit(float3 p){
    float2 f=saturate(.5+.5*p.xy/(max(p.z,.015)*(slope+aperture/lengthLimit)))*12.;
    float2 uv=(floor(f)+.5)/13.;float2 dd=float2(1./13.,0.);
    float4 d=float4(tex2Dlod(_Reach,float4(uv,0,0)).r,tex2Dlod(_Reach,float4(uv+dd,0,0)).r,
      tex2Dlod(_Reach,float4(uv+dd.yx,0,0)).r,tex2Dlod(_Reach,float4(uv+dd.xx,0,0)).r);
    float4 passMask=smoothstep(-.065,.035,d*lengthLimit-p.z);
    float2 w=frac(f);
    float falloff=lerp(lerp(passMask.x,passMask.y,w.x),lerp(passMask.z,passMask.w,w.x),w.y);
    float radial=length(p.xy)/(aperture+max(0.,p.z)*slope);
    return falloff*(1.-smoothstep(.76,1.,radial))*(1.-.48*saturate(radial*radial))*(1.-smoothstep(9.,12.,length(p)));
   }
   float4 frag(Varying i):SV_Target{
    float3 dir=normalize(i.lens-i.eye);
    float depth=SAMPLE_DEPTH_TEXTURE_PROJ(_CameraDepthTexture,UNITY_PROJ_COORD(i.screen));
    float3 viewDir=mul((float3x3)UNITY_MATRIX_MV,dir*float3(1,1,-1));
    float surface=LinearEyeDepth(depth)/max(.001,-viewDir.z);
    float edge=length(i.lens-i.eye),nearT=0.,farT=min(edge,surface);
    if(!limitRay(i.eye,dir,nearT,farT))discard;
    float stepSize=(farT-nearT)/10.,mass=0.;
    [loop]for(int k=0;k<10;k++){
     float3 s=i.eye+dir*(nearT+(k+.5)*stepSize);
     mass+=lit(s)*stepSize/(.45+aperture+s.z*slope);
    }
    float alpha=(1.-exp(-mass*lerp(.83,1.21,_Alert)))*lerp(.77,.86,_Alert);
    if(i.eye.z>0.&&i.eye.z<lengthLimit)
     alpha*=1.-.37*smoothstep(0.,.45,saturate(1.-length(i.eye.xy)/(aperture+i.eye.z*slope)));
    if(surface<edge)alpha+=(1.-alpha)*lit(i.eye+dir*surface)*lerp(.24,.35,_Alert);
    clip(alpha-.003);
    return float4(lerp(float3(1.,.021,.012),float3(1.,.037,.017),_Alert),alpha);
   }
   ENDCG
  }
 }
}
