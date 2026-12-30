Shader "AfterBell/Resolve" {
    Properties { _MainTex("Scene",2D)="black"{} }
    SubShader {
        Cull Off ZWrite Off ZTest Always
        Pass {
            CGPROGRAM
            #pragma target 3.5
            #pragma vertex vert_img
            #pragma fragment resolve
            #include "UnityCG.cginc"
            #include "../Shaders/Display.cginc"
            sampler2D _MainTex;
            float4 _MainTex_TexelSize,_CameraSpan,_FrameSettings;
            UNITY_DECLARE_DEPTH_TEXTURE(_CameraDepthTexture);
            static const float2 disk[16]={
              float2(0.1767767,0.0000000),
          float2(-0.2257722,0.2068258),
          float2(0.0345581,-0.3937712),
          float2(0.2845712,0.3711728),
          float2(-0.5222232,-0.0923739),
          float2(0.4946954,-0.3146847),
          float2(-0.1654659,0.6155250),
          float2(-0.3155615,-0.6075944),
          float2(0.6846422,0.2500302),
          float2(-0.7122561,0.2940090),
          float2(0.3433545,-0.7337286),
          float2(0.2537302,0.8089320),
          float2(-0.7647459,-0.4431859),
          float2(0.8971340,-0.1972324),
          float2(-0.5475069,0.7787722),
          float2(-0.1264868,-0.9760897)
            };
            float3 pointAt(float2 uv){
                float2 at=clamp(uv,.001,.999);
                #if UNITY_UV_STARTS_AT_TOP
                    if(_MainTex_TexelSize.y<0.)at.y=1.-at.y;
                #endif
                float depth=LinearEyeDepth(SAMPLE_DEPTH_TEXTURE(_CameraDepthTexture,at));
                return float3((uv*2.-1.)*_CameraSpan.xy,-1.)*depth;
            }
            float contact(float2 uv,float coverage){
                float amount=lerp(.76,.52,_CampusGrade.w)*_FrameSettings.z;
                if(coverage>=.94)amount*=smoothstep(.96,.998,coverage);
                if(amount<.001||_FrameSettings.x<.5)return 1.;
                float3 p=pointAt(uv);
                if(p.z<-46.)return 1.;
                float2 px=_CameraSpan.zw;
                float3 left=pointAt(uv-float2(px.x,0)),right=pointAt(uv+float2(px.x,0));
                float3 lower=pointAt(uv-float2(0,px.y)),upper=pointAt(uv+float2(0,px.y));
                // A one-sided estimate keeps a near edge from casting onto
                // a different surface several metres behind it.
                float3 dx=abs(left.z-p.z)<abs(right.z-p.z)?p-left:right-p;
                float3 dy=abs(lower.z-p.z)<abs(upper.z-p.z)?p-lower:upper-p;
                float3 grad=cross(dx,dy);
                float3 n=grad*rsqrt(max(1e-16,dot(grad,grad)));
                if(dot(n,-p)<0.)n=-n;
                float2 footprint=.16/(max(-p.z,.1)*_CameraSpan.xy);
                float shade=0.;
                [unroll] for(int k=0;k<16;++k){
                    float3 d=pointAt(uv+footprint*disk[k])-p;
                    float dist=length(d);
                    float horizon=max(0.,dot(n,d)/max(.001,dist)-.075);
                    shade+=horizon*(1.-smoothstep(.048,.32,dist))*smoothstep(.003,.018,dist);
                }
                return 1.-min(.42,shade*.1875*amount);
            }
            float3 frosted(float2 uv,float3 center){
                float2 radius=min(6.5,.0065/_CameraSpan.w)*_CameraSpan.zw;
                float weight=1.;
                [unroll] for(int i=0;i<8;++i){
                    float2 delta=disk[2*i+1];
                    float4 tap=tex2Dlod(_MainTex,float4(saturate(uv+radius*delta),0,0));
                    float w=(1.-smoothstep(.08,.85,tap.a))*(1.-.75*dot(delta,delta));
                    center+=tap.rgb*w;weight+=w;
                }
                return center/weight;
            }
            float lightness(float3 c){return sqrt(max(0.,dot(c,float3(.2126,.7152,.0722))));}
            float3 soften(float2 uv,float3 center){
                float2 px=_CameraSpan.zw;
                float l=lightness(tex2Dlod(_MainTex,float4(uv-float2(px.x,0),0,0)).rgb);
                float r=lightness(tex2Dlod(_MainTex,float4(uv+float2(px.x,0),0,0)).rgb);
                float t=lightness(tex2Dlod(_MainTex,float4(uv+float2(0,px.y),0,0)).rgb);
                float b=lightness(tex2Dlod(_MainTex,float4(uv-float2(0,px.y),0,0)).rgb);
                float peak=max(lightness(center),max(max(l,r),max(t,b)));
                float2 along=float2(t-b,l-r);
                float span=length(along);
                if(span<max(.055,.14*peak))return center;
                along/=span;
                float diag=2.*abs(along.x*along.y);
                if(diag<.08)return center;
                float2 stepUV=along*px*.85;
                float3 pair=.5*(tex2Dlod(_MainTex,float4(uv+stepUV,0,0)).rgb+tex2Dlod(_MainTex,float4(uv-stepUV,0,0)).rgb);
                return lerp(center,pair,_FrameSettings.w*diag);
            }
            half4 resolve(v2f_img i):SV_Target {
                float4 c=tex2D(_MainTex,i.uv);
                float pane=_FrameSettings.y*(1.-smoothstep(.05,.94,c.a));
                if(pane>.01)c.rgb=lerp(c.rgb,frosted(i.uv,c.rgb),pane);
                else {
                    if(_FrameSettings.x>.5)c.rgb=soften(i.uv,c.rgb);
                    c.rgb*=contact(i.uv,c.a);
                }
                return half4(displayCampus(c.rgb),1.);
            }
            ENDCG
        }
    }
    Fallback Off
}
