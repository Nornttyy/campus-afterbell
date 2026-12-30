Shader "AfterBell/CampusSurface"
{
 Properties
 {
  _MainTex("Surface",2D)="white"{}
  _Palette("Motion palette",2D)="black"{}
  _Clip("Cutout",Float)=0
  _Finish("Material family",Float)=0
  _Glow("Local feedback",Color)=(0,0,0,0)
  _Unlit("Unlit",Float)=0
  _Wrap("Repeat U and V",Vector)=(0,0,0,0)
  [NoScaleOffset] _PropDetail("Normal XY, roughness, metalness",2D)="white"{}
  _Emissive("Emissive",Vector)=(0,0,0,0)
  _Bias("Bias",Float)=0
  [Enum(UnityEngine.Rendering.CullMode)] _Cull("Cull",Float)=2
  _Src("Source",Float)=1
  _Dst("Destination",Float)=0
  _ZWrite("Depth",Float)=1
  _Coverage("Glass coverage",Float)=1
 }
 SubShader
 {
   Tags {"RenderType"="Opaque" "DisableBatching"="True"}
   Cull [_Cull]
   CGINCLUDE
   #include "UnityCG.cginc"
   #include "../Shaders/Daylight.cginc"
    #include "../Shaders/PropDetail.cginc"
   sampler2D _Palette,_MainTex;
   float4 _MainTex_TexelSize,_Glow,_Emissive;
   float _Clip,_Unlit,_Finish;
   struct SurfaceIn {
       float4 vertex:POSITION;
       float4 normal:NORMAL;
       float4 col:COLOR;
       float2 uv:TEXCOORD0;
       float4 info:TEXCOORD1;
       UNITY_VERTEX_INPUT_INSTANCE_ID
   };
   #include "../Shaders/Street.cginc"
   void animate(inout SurfaceIn v){
       if(_Finish>=48.&&_Finish<=52.){streetVertex(v);return;}
       if(v.info.x<.001)return;
       float y=(floor(v.info.x*255.+.5)+.5)/256.;
       float4 a=tex2Dlod(_Palette,float4(.125,y,0,0));
       float4 b=tex2Dlod(_Palette,float4(.375,y,0,0));
       float4 c=tex2Dlod(_Palette,float4(.625,y,0,0));
       v.vertex.xyz=float3(dot(a,v.vertex),dot(b,v.vertex),dot(c,v.vertex));
       v.normal.xyz=float3(dot(a.xyz,v.normal.xyz),dot(b.xyz,v.normal.xyz),dot(c.xyz,v.normal.xyz));
   }
   float4 colorAt(float2 uv){
       return tex2D(_MainTex,wrapUV(uv,_MainTex_TexelSize.xy));
   }
   ENDCG

   Pass
   {
     Tags {"LightMode"="ForwardBase"}
     ZWrite [_ZWrite]
     Blend [_Src] [_Dst], [_Coverage] Zero
     Offset 0, [_Bias]
     CGPROGRAM
     #pragma target 3.5
     #pragma vertex vert
     #pragma fragment frag
     #pragma multi_compile_local __ POT_MALA
     #pragma multi_compile_local __ FINE_PROPS
        #pragma multi_compile_fwdbase nolightmap nodirlightmap nodynlightmap novertexlight
     #pragma multi_compile_instancing
     #include "AutoLight.cginc"
     struct Vary {
         float4 pos:SV_POSITION;
         float2 uv:TEXCOORD0;
         float3 world:TEXCOORD1;
         float3 normal:TEXCOORD2;
         float4 col:COLOR;
         float3 surface:TEXCOORD3;
         SHADOW_COORDS(4)
     };
     uniform float _BrothTime;
     Vary vert(SurfaceIn v){
         UNITY_SETUP_INSTANCE_ID(v);
         animate(v);
         #if defined(POT_MALA)
         v.vertex.y+=.0016*sin(v.uv.x*19.+_BrothTime*1.5)*cos(v.uv.y*17.-_BrothTime);
         #endif
         Vary o;
         o.world=mul(unity_ObjectToWorld,v.vertex).xyz;
         o.pos=UnityObjectToClipPos(v.vertex);
         o.normal=UnityObjectToWorldNormal(v.normal.xyz);
         o.col=float4(v.col.rgb*v.col.rgb,v.col.a);
         o.uv=v.uv;
         o.surface=v.info.yzw;
         TRANSFER_SHADOW(o);
         return o;
     }
     #include "../Shaders/Architecture.cginc"
     #include "../Shaders/SchoolShell.cginc"
     half4 frag(Vary i, float face:VFACE):SV_Target{
         float2 uv=i.uv;
         if(_Finish==23.&&_CampusRoom.y>.5&&i.world.x<7.30)uv*=.259;
         float4 paint;
         bool deskMetal=_Finish==26.||_Finish==54.;
         if(deskMetal)paint=1.;
         else if(_Finish==50.){
             paint=streetWindow(uv,i.surface);
             i.surface=float3(.68,0.,1.);
         }else paint=colorAt(uv);
         float4 base=paint*i.col;
         if(_Emissive.w>1.5&&_Emissive.w<2.5)base=i.col;
         #if defined(POT_MALA)
         base.rgb*=lerp(float3(1.24,.9,.84),float3(.33,.23,.21),smoothstep(.425,.5,length(i.uv-.5)));
         #endif
         float3 n=normalize(i.normal)*(face>=0?1.:-1.);
         #ifdef FINE_PROPS
         float2 propSurface=i.surface.xy;
         applyProp(uv,i.world,n,propSurface);
         i.surface.xy=propSurface;
         #endif
         if(_Finish==48.)base.rgb*=1.-.36*(1.-smoothstep(.03,1.10,i.world.y))*(1.-abs(n.y));
         if(_Finish==49.){
             float across=abs(i.uv.y-11.8);
             float curb=smoothstep(10.27,10.66,across);
             float divider=1.-smoothstep(.05,.39,abs(across-5.63));
             base.rgb*=float3(1.96,1.61,1.34)*(1.-.34*curb-.16*divider);
         }
         if(_Finish==51.){
             float3 bend=mul((float3x3)UNITY_MATRIX_I_V,float3((i.uv.x-.5)*.66,(i.uv.y-.5)*.57,.16));
             n=normalize(normalize(i.normal)+bend);
         }
         if(_Finish==52.){
             float d=length(i.uv);
             float foot=max(abs(i.uv.x),abs(i.uv.y));
             base.a=lerp(.37*(1.-smoothstep(.08,1.,d))+.29*(1.-smoothstep(0.,.35,d)),.52*(1.-smoothstep(.68,1.,foot)),i.surface.x);
         }
         float occlusion;
         finishSurface(_Finish,i.uv,i.world,n,paint,i.col.rgb,base,occlusion);
         if(deskMetal){
             bool tube=_Finish==26.;
             float3 pieceCoord=float3(i.uv,i.surface.x-.5);
             occlusion=deskContact(pieceCoord,tube);
             float3 axes=float3(i.surface.y*i.surface.y,n.y*n.y,0.);
             axes.z=saturate(1.-axes.x-axes.y);
             axes*=axes;
             axes/=max(.00001,axes.x+axes.y+axes.z);
             pieceCoord*=tube?1./(.56*.81):1./.41;
             float2 data=(tex2D(_MainTex,pieceCoord.zy).rg*axes.x+
                          tex2D(_MainTex,pieceCoord.xz).rg*axes.y+
                          tex2D(_MainTex,pieceCoord.xy).rg*axes.z)*2.-1.;
             base.rgb*=1.+data.x*(tube?.1026:.084);
             i.surface.xy=tube?float2(.52+.0756*data.y,.165):float2(.62+.096*data.y,.081);
         }
         if(_Finish==20.||_Finish==22.||_Finish==24.||(_Finish>=41.&&_Finish<=43.))
             schoolTrim(_Finish,i.world,n,i.uv,base);
         if(_Finish==40.){
             float2 local=(i.surface.xy-.5)*float2(1.25,.82);
             float lcd=abs(local.y-.05);
             float contact=1.-smoothstep(0.,.084,length(max(abs(local-float2(0.,.05))-float2(.145,.109),0.)));
             float keys=1.-smoothstep(0.,.035,length(max(abs(local-float2(-.08,-.19))-float2(.284,.094),0.)));
             float mouse=1.-smoothstep(.7,1.55,length((local-float2(-.46,-.18))/float2(.034,.071)));
             float hood=(1.-smoothstep(.19,.51,abs(local.x)))*(1.-smoothstep(.0,.29,lcd));
             float edge=smoothstep(0.,.125,min(.593-abs(local.x),.4-local.y));
             base.rgb*=(1.-.36*hood)*lerp(.44,1.02,edge)*(1.-.56*contact)*(1.-.48*max(keys,mouse));
             i.surface.xy=float2(.6,0.);
         }
         clip(base.a-_Clip);
         float shadow=lerp(1.,SHADOW_ATTENUATION(i),i.surface.z);
         float3 rgb=_Unlit>.5?base.rgb:campusLit(base.rgb,n,i.world,shadow,i.surface.x,i.surface.y,0.,0.,_Finish,occlusion);
         if(_Finish==12.||_Finish==19.)rgb=coachTrim(rgb,i.world,n,normalize(_WorldSpaceCameraPos.xyz-i.world),_Finish);
         // Indicators and cabin panels receive light through their own artwork.
         // Adding flat white emission here loses every digit and all the steel grain.
         float3 emission=_Emissive.rgb*(_Emissive.w>.5?paint.rgb:float3(1.,1.,1.));
         if(_Emissive.w>2.5)rgb*=.062;
         if(_Finish==21.&&_CampusGrade.w<.5)schoolCourtyard(i.world,n,rgb,base.a);
         return half4(finishFog(rgb+emission+_Glow.rgb,_Finish,i.world),base.a);
     }
     ENDCG
   }
   Pass
   {
     Tags {"LightMode"="ShadowCaster"}
     ZWrite On ZTest LEqual
     CGPROGRAM
     #pragma target 3.5
     #pragma vertex vert
     #pragma fragment frag
     #pragma multi_compile_shadowcaster
     #pragma multi_compile_instancing
     struct Shadow { V2F_SHADOW_CASTER;float2 uv:TEXCOORD1; };
     Shadow vert(SurfaceIn v){
         UNITY_SETUP_INSTANCE_ID(v);
         animate(v);
         Shadow o;o.uv=v.uv;
         TRANSFER_SHADOW_CASTER_NORMALOFFSET(o)
         return o;
     }
     half4 frag(Shadow i):SV_Target{
         clip(colorAt(i.uv).a-_Clip);
         SHADOW_CASTER_FRAGMENT(i)
     }
     ENDCG
   }
   Pass
   {
     Name "FOCUS"
     Tags {"LightMode"="CampusMask"}
     Cull Off ZWrite On ZTest LEqual Blend Off
     CGPROGRAM
     #pragma target 3.5
     #pragma vertex maskV
     #pragma fragment maskF
     #pragma multi_compile_instancing
     float4 _CampusFocus;
     struct FocusPoint {float4 pos:SV_POSITION;float2 uv:TEXCOORD0;};
     FocusPoint maskV(SurfaceIn v){
         UNITY_SETUP_INSTANCE_ID(v);
         FocusPoint o; o.uv=v.uv;
         // Collapse the other items of this instanced batch before rasterization.
         if(abs(v.normal.w*127.-_CampusFocus.x)>.45&&abs(_CampusFocus.x)>.5){
             o.pos=float4(2.,2.,2.,1.);
             return o;
         }
         animate(v);
         o.pos=UnityObjectToClipPos(v.vertex);
         return o;
     }
     half4 maskF(FocusPoint i):SV_Target{
         clip(colorAt(i.uv).a-max(.03,_Clip));
         return half4(1.-_CampusFocus.y,_CampusFocus.y,0.,1.);
     }
     ENDCG
   }
   Pass
   {
     Name "TORCH"
     Tags {"LightMode"="CampusTorchDepth"}
     Cull Off ZWrite On ZTest LEqual Blend Off
     CGPROGRAM
     #pragma target 3.5
     #pragma vertex beamV
     #pragma fragment beamF
     #pragma multi_compile_instancing
     #include "../Shaders/BeamCast.cginc"
     ENDCG
   }
 }
}
