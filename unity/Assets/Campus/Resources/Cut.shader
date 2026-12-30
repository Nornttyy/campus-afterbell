Shader "Campus/Ink portrait"
{
    SubShader
    {
        Tags { "Queue"="Overlay" "RenderType"="Transparent" }
        Pass
        {
            Blend SrcAlpha OneMinusSrcAlpha
            ZWrite Off ZTest Always Cull Off
            CGPROGRAM
            #pragma vertex vert
            #pragma fragment frag
            #pragma target 3.5
            #pragma exclude_renderers gles
            #include "UnityCG.cginc"
            sampler2D _Plate,_Title,_Portrait;
            float4 _Cue,_Edge;
            struct Vary{float4 pos:SV_Position;float2 uv:TEXCOORD0;};
            Vary vert(float4 vertex:POSITION){
                Vary o;
                o.pos=float4(vertex.x,vertex.y*_ProjectionParams.x,0.,1.);
                o.uv=vertex.xy*.5+.5;
                return o;
            }
            float inkHash(float x){return frac(sin(x*765.71)*187.45);}
            half4 frag(Vary i):SV_Target{
                float2 p=i.uv;
                float aspect=_Cue.x,progress=_Cue.y,texel=_Cue.w;
                float3 accent=_Edge.rgb;
                float t=lerp(progress,.48,_Cue.z);
                float fade=smoothstep(0.,.08,progress)*(1.-smoothstep(.77,1.,progress));
                float entry=1.-pow(1.-smoothstep(0.,.23,t),2.);
                float leave=smoothstep(.77,1.,t);
                float w=min(1.06,1.84/aspect);
                float h=clamp(w*aspect*.165,.17,.294);
                float x=(p.x-.5)/w+.5;
                float y=(p.y-.706)/h+.5-(x-.5)*.246;
                float edge=floor(x*780.);
                float grain=.009*inkHash(edge)+.007*inkHash(floor(edge*.23));
                float l=.025+.090*(1.-y)-.07*inkHash(floor(y*88.));
                float r=.918+.07*y+.09*inkHash(floor(y*125.));
                float sweep=1.40*entry-.13+y*.1;
                float cut=min(min(r-x,x-l),min(sweep-x,x+.05-1.2*leave));
                if(y<-.08||y>1.49||cut<-.035)discard;
                float lip=.487-abs(y-.5)-grain;
                float opacity=smoothstep(-.01,.003,cut)*smoothstep(-.009,.004,lip);
                float3 ink=LinearToGammaSpace(tex2D(_Plate,float2(x+.022*(t-.5),y)).rgb);
                float ridge=abs(lip-.029);
                ink=lerp(ink,float3(.023,.009,.063),1.-smoothstep(.013,.02,lip));
                ink=lerp(ink,accent,1.-smoothstep(.004,.012,ridge));
                float flick=frac(x*.98+inkHash(floor(y*160.))*4.-t*1.53);
                ink+=accent*.52*smoothstep(.77,.99,flick)*smoothstep(.23,.46,abs(y-.5));
                float size=h*1.54;
                float cx=.353-.14*(1.-entry)+.042*t+.15*leave;
                float2 q=float2((x-cx)*w*aspect,p.y-.73)/size+.5;
                if(min(q.x,q.y)>0.&&max(q.x,q.y)<1.){
                    float4 bust=tex2D(_Portrait,q);
                    float2 d=float2(texel*2.,0.);
                    float rim=max(max(tex2D(_Portrait,q-d).a,tex2D(_Portrait,q+d).a),
                                  max(tex2D(_Portrait,q-d.yx).a,tex2D(_Portrait,q+d.yx).a));
                    float gate=smoothstep(.01,.04,y)*smoothstep(0.,.05,cut);
                    float alpha=bust.a*gate;
                    float3 skin=LinearToGammaSpace(max(0.,bust.rgb/max(bust.a,.01)));
                    ink=lerp(ink,accent,rim*gate);
                    ink=lerp(ink,skin,alpha);
                    opacity=max(opacity,max(rim*gate,alpha));
                }
                float lettering=min(.454,.91*h/(w*aspect)*2.66);
                float2 v=float2((x-.68-.17*(1.-entry)+.018*t)/lettering,
                               (y-.51)*h*2.66/(lettering*w*aspect))+.5;
                if(min(v.x,v.y)>0.&&max(v.x,v.y)<1.){
                    float4 caption=tex2D(_Title,v);
                    ink=lerp(ink,LinearToGammaSpace(caption.rgb),caption.a*smoothstep(.025,.17,t));
                }
                ink+=accent*.44*max(0.,1.-abs(x-sweep+.051)*9.);
                float scratch=1.-smoothstep(.0,.012,abs(lip+.014));
                opacity=max(opacity,scratch*smoothstep(.02,.15,cut)*step(.53,inkHash(floor(x*62.))));
                return float4(GammaToLinearSpace(max(ink,0.)),opacity*fade);
            }
            ENDCG
        }
    }
}
