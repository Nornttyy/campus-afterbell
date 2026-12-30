Shader "Campus/Summon"
{
 Properties {
    [Enum(Off,0,On,1)] _Write ("Depth",Float)=0
    [Enum(UnityEngine.Rendering.CompareFunction)] _Z ("Test",Float)=4
    [Enum(UnityEngine.Rendering.CullMode)] _Face ("Face",Float)=2
 }
 SubShader {
    Tags {"Queue"="Transparent" "RenderType"="Transparent" "DisableBatching"="True"}
    Pass{
      ZWrite [_Write] ZTest [_Z] Cull [_Face]
      Blend SrcAlpha OneMinusSrcAlpha
      CGPROGRAM
      #pragma target 3.5
      #pragma exclude_renderers gles
      #pragma vertex vert
      #pragma fragment frag
      #pragma multi_compile_instancing
      #pragma multi_compile_local __ SPARKS EMBERS
      #include "UnityCG.cginc"
      float4 _Body,_Fresnel,_Lines,_Base,_Hot;
      struct Vertex{float4 vertex:POSITION;float3 normal:NORMAL;float4 color:COLOR;float2 uv:TEXCOORD0;UNITY_VERTEX_INPUT_INSTANCE_ID};
      struct Vary{float4 pos:SV_Position;float4 color:COLOR;float3 normal:TEXCOORD0;float3 eye:TEXCOORD1;float2 uv:TEXCOORD2;};
      float3 xrot(float3 p,float a){float c=cos(a),s=sin(a);return float3(p.x,c*p.y-s*p.z,s*p.y+c*p.z);}
      float3 yrot(float3 p,float a){float c=cos(a),s=sin(a);return float3(c*p.x+s*p.z,p.y,c*p.z-s*p.x);}
      float3 zrot(float3 p,float a){float c=cos(a),s=sin(a);return float3(c*p.x-s*p.y,s*p.x+c*p.y,p.z);}
      Vary vert(Vertex v){
        UNITY_SETUP_INSTANCE_ID(v);
        Vary o;
        o.uv=v.uv;
        o.normal=UnityObjectToWorldNormal(v.normal);
        o.eye=_WorldSpaceCameraPos-mul(unity_ObjectToWorld,v.vertex).xyz;
        o.color=_Body;
        float i=v.uv.x,clock=_Lines.x,p=_Lines.y,R=_Lines.z,height=_Lines.w;
        #if defined(SPARKS)
          bool swirl=_Fresnel.w>.5;
          float seed=frac(i*.6173);
          float u=swirl?1.-frac(seed+clock*.73):min(1.,p*(1.+.62*seed));
          float a=i*2.39996+(swirl?clock*2.7-3.5*u:clock*.21);
          float rise=(swirl?.48*cos(a+i):sin(i*3.23)*.59+.26)*u;
          float d=R*(.2+.8*frac(i*.213))*u;
          float w=(.007+.014*seed)*min(1.,R+.3)*(swirl?.86:1.-u*.67);
          float h=w*(1.+6.5*seed);
          float3 position=yrot(xrot(v.vertex.xyz*float3(w,w,h),-rise),a+(swirl?1.24:0.));
          position+=float3(sin(a)*d,rise*R*height,cos(a)*d);
          v.vertex.xyz=position*float3(1,1,-1);
          o.color.rgb=fmod(i,5.)<.25?float3(1.,.939,.88):fmod(i,3.)>.5?_Base.rgb:_Hot.rgb;
        #elif defined(EMBERS)
          bool burst=_Fresnel.w>.5;
          float theta=i*2.39996+clock*(burst?.12:.36);
          float t=burst?p:frac(clock*(.46+fmod(i,9.)*.043)+i*.7427);
          float r=R*(.22+.78*frac(i*.618))*(burst?sin(t*1.57):1.);
          float s=(burst?.021:.014)*sin(3.141593*sqrt(t))*_Body.a;
          float3 position=xrot(yrot(zrot(v.vertex.xyz*float3(s,s*(3.+fmod(i,4.)),s),burst?-1.08:.45),-theta),.21*cos(i));
          position+=float3(r*cos(theta),height*t*(.64+.36*sin(i))+.04,r*sin(theta));
          v.vertex.xyz=position*float3(1,1,-1);
          float k=fmod(i,4.);
          o.color=float4(k<.5?float3(1.,.521,.0887):k<1.5?float3(1.,.0931,.037):k<2.5?float3(1.,.863,.462):float3(.905,.0168,.006),1.);
        #else
          o.color.rgb*=v.color.rgb*v.color.rgb;
        #endif
        o.pos=UnityObjectToClipPos(v.vertex);
        return o;
      }
      half4 frag(Vary i):SV_Target{
        #if !defined(SPARKS)&&!defined(EMBERS)
          if(_Fresnel.w<-.5){
             float2 uv=i.uv*2.-1.;
             float a=saturate(1.-dot(uv,uv));i.color.a*=a*a;
          }else if(_Fresnel.w>0.){
             float rim=1.-saturate(dot(normalize(i.eye),normalize(i.normal)));
             if(_Fresnel.w>1.5){
               rim=pow(rim,2.4);
               return float4(lerp(float3(.02,.52,.91),float3(.59,1.,1.),rim),i.color.a*(.065+.86*rim));
             }
             float gleam=.71+.22*cos(mul((float3x3)UNITY_MATRIX_V,i.eye).y*17.+_Lines.x*6.);
             i.color.rgb+=_Fresnel.rgb*rim*rim*gleam;
          }
        #endif
        return i.color;
      }
      ENDCG
    }
 }
}
