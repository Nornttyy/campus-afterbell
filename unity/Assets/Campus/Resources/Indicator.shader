Shader "AfterBell/Indicator"{
 Properties{_Color ("Emitted colour",Color)=(1,1,1,1)}
 SubShader{
  Tags{"RenderType"="Opaque" "Queue"="Geometry+30"}
  Pass{
   CGPROGRAM
   #pragma vertex vert
   #pragma fragment frag
   #include "UnityCG.cginc"
   fixed4 _Color;
   float4 vert(float4 v:POSITION):SV_POSITION{return UnityObjectToClipPos(v);}
   fixed4 frag():SV_Target{return _Color;}
   ENDCG
  }
 }
}
