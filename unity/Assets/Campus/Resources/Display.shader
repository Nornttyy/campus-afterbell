Shader "AfterBell/Display"{
 Properties { _MainTex("Display",2D)="white"{} _Pick("Focus",2D)="white"{} _Tile("Icon",Vector)=(0,0,0,0) }
 SubShader{
  Tags{"Queue"="Geometry+50" "RenderType"="Opaque"}
  Cull Off ZWrite Off ZTest LEqual Offset -2,-2 Blend SrcAlpha OneMinusSrcAlpha
  Pass{
   CGPROGRAM
   #pragma vertex vert
   #pragma fragment frag
   #include "UnityCG.cginc"
   struct Input{float4 p:POSITION;float4 color:COLOR;float2 uv:TEXCOORD0;};
   struct Output{float4 p:SV_POSITION;float4 color:COLOR;float2 uv:TEXCOORD0;};
   sampler2D _MainTex,_Pick; float4 _Tile;
   Output vert(Input v){
     Output o;o.p=UnityObjectToClipPos(v.p);o.uv=v.uv;o.color=v.color;
     #ifndef UNITY_COLORSPACE_GAMMA
      o.color.rgb=GammaToLinearSpace(o.color.rgb);
     #endif
     return o;
   }
   half4 frag(Output i):SV_Target{
     half4 color=tex2D(_MainTex,i.uv);
     if(_Tile.z>0){
       float2 tc=(i.uv-_Tile.xy)*_Tile.zw;
       half4 icon=tex2D(_Pick,tc);
       if(all(abs(tc-.5)<.5))color=icon;
     }
     return color*i.color;
   }
   ENDCG
  }
 }
}
