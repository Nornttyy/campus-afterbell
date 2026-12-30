Shader "AfterBell/CampusActor"
{
 Properties
 {
  _MainTex("Surface",2D)="white"{}
  [NoScaleOffset] _Palette("Skin matrices",2D)="black"{}
  _Clip("Cutout",Float)=0
  _HandPass("First person",Float)=0
  _Unlit("Unlit",Float)=0
  _Wrap("Repeat U and V",Vector)=(0,0,0,0)
  [NoScaleOffset] _PropDetail("Normal XY, roughness, metalness",2D)="white"{}
  _Emissive("Emissive",Vector)=(0,0,0,0)
  _Bias("Bias",Float)=0
  _Costume("ID, unit, sleeve, head",Vector)=(0,0,0,0)
  _Anchors("Hip, chest, width, height",Vector)=(0,0,1,1)
  _Eye("Eye centre and pupil",Vector)=(0,0,0,0)
  _Hair("Hair",Vector)=(0,0,0,0)
  _HairSky("Hair bounce",Vector)=(0,0,0,0)
  _Tone("Face",Vector)=(1,1,1,1)
  _Play("Motion",Vector)=(.5,0,0,0)
  _Locomotion("Spine delta and lower-body row",Vector)=(0,0,0,0)
  _Look("Head local yaw and pitch",Vector)=(0,0,0,0)
  _PenShift("Pen contact",Vector)=(0,0,0,0)
  _SlipTurn("Card grip",Vector)=(0,1,0,0)
  _Pivot("Neck",Vector)=(0,0,0,0)
  [Enum(UnityEngine.Rendering.CullMode)] _Cull("Cull",Float)=2
  _Src("Source",Float)=1
  _Dst("Destination",Float)=0
  _ZWrite("Depth",Float)=1
 }
 SubShader
 {
    Tags {"RenderType"="Opaque" "DisableBatching"="True"}
    Cull [_Cull]
    CGINCLUDE
// Upgrade NOTE: excluded shader from OpenGL ES 2.0 because it uses non-square matrices
#pragma exclude_renderers gles
    #include "UnityCG.cginc"
    #include "../Shaders/Daylight.cginc"
    #include "../Shaders/PropDetail.cginc"
    sampler2D _Palette,_MainTex;
    float4 _MainTex_TexelSize,_Costume,_Anchors,_Eye,_Tone,_Hair,_HairSky;
    float _Clip,_HandPass;
    UNITY_INSTANCING_BUFFER_START(Sample)
        UNITY_DEFINE_INSTANCED_PROP(float4, _Play)
        UNITY_DEFINE_INSTANCED_PROP(float4, _Look)
        UNITY_DEFINE_INSTANCED_PROP(float4, _Pivot)
        UNITY_DEFINE_INSTANCED_PROP(float4, _Spine)
        UNITY_DEFINE_INSTANCED_PROP(float4, _Axis)
        UNITY_DEFINE_INSTANCED_PROP(float4, _Locomotion)
    UNITY_INSTANCING_BUFFER_END(Sample)
    #define PLAY UNITY_ACCESS_INSTANCED_PROP(Sample, _Play)
    #define ANGLES UNITY_ACCESS_INSTANCED_PROP(Sample, _Look)
    #define PIVOT UNITY_ACCESS_INSTANCED_PROP(Sample, _Pivot)
    struct ActorIn {
        float4 vertex:POSITION;
        float3 normal:NORMAL;
        float4 color:COLOR;
        float2 uv:TEXCOORD0;
        float4 garment:TEXCOORD1;
        float4 weights:TEXCOORD2;
        float4 bone:TEXCOORD3;
        float4 info:TEXCOORD4;
        float2 torso:TEXCOORD5;
        UNITY_VERTEX_INPUT_INSTANCE_ID
    };
    float3x4 joint(float n,float row){
        float x=(n*3.+.5)*_Anchors.z;
        float4 a=tex2Dlod(_Palette,float4(x,row,0,0));
        float4 b=tex2Dlod(_Palette,float4(x+_Anchors.z,row,0,0));
        float4 c=tex2Dlod(_Palette,float4(x+2.*_Anchors.z,row,0,0));
        return float3x4(a,b,c);
    }
    float4 _PenShift,_SlipTurn,_InkStudio;
    float3 turn(float3 p,float4 sc){
        p.yz=float2(sc.w*p.y-sc.z*p.z,sc.z*p.y+sc.w*p.z);
        p.xz=float2(sc.y*p.x+sc.x*p.z,-sc.x*p.x+sc.y*p.z);
        return p;
    }
    float3x4 weightedFrame(ActorIn v,float row){
        float3x4 M=joint(v.bone.x,row)*v.weights.x;
        if(v.weights.y>0.)M+=joint(v.bone.y,row)*v.weights.y;
        if(v.weights.z>0.)M+=joint(v.bone.z,row)*v.weights.z;
        if(v.weights.w>0.)M+=joint(v.bone.w,row)*v.weights.w;
        return M;
    }
    float3x4 skinMatrix(ActorIn v,float row,out float3x4 localPose){
        float3x4 M=weightedFrame(v,row);
        if(_Costume.w>=0. && v.info.x>.001){
            float weight=v.info.x>.013?1.:dot(1.-step(.25,abs(v.bone-_Costume.w)),v.weights);
            if(weight>.001){
                float3 origin=PIVOT.xyz;
                float4 angles=ANGLES;
                float3x4 N=transpose(float4x3(
                    turn(float3(M[0][0],M[1][0],M[2][0]),angles),
                    turn(float3(M[0][1],M[1][1],M[2][1]),angles),
                    turn(float3(M[0][2],M[1][2],M[2][2]),angles),
                    turn(float3(M[0][3],M[1][3],M[2][3])-origin,angles)+origin));
                M=M+(N-M)*weight;
            }
        }
        float stretch=PLAY.w;
        if(abs(stretch)>.0001&&v.torso.x>.0001){
            float3 pivot=UNITY_ACCESS_INSTANCED_PROP(Sample,_Spine).xyz;
            float3 axis=UNITY_ACCESS_INSTANCED_PROP(Sample,_Axis).xyz;
            float width=-max(0.,stretch)/6.;
            float3x4 D=M;
            D[0][3]-=pivot.x;D[1][3]-=pivot.y;D[2][3]-=pivot.z;
            float4 along=mul(axis,D)*(stretch-width);
            M[0]+=(D[0]*width+axis.x*along)*v.torso.x;
            M[1]+=(D[1]*width+axis.y*along)*v.torso.x;
            M[2]+=(D[2]*width+axis.z*along)*v.torso.x;
        }
        float4 lower=UNITY_ACCESS_INSTANCED_PROP(Sample,_Locomotion);
        if(lower.w>0.){
            M[0][3]+=lower.x;M[1][3]+=lower.y;M[2][3]+=lower.z;
            if(v.info.x>.002&&v.info.x<.006){
                float height=v.vertex.y/_Costume.y;
                float t=_Costume.x>3.5?smoothstep(368.,502.,height):smoothstep(285.,395.,height);
                if(t<1.)M=weightedFrame(v,lower.w)*(1.-t)+M*t;
            }
        }
        localPose=M;
        if(_Costume.x<0.){
            if(abs(255.*v.info.z-254.)<.25){
                if(_HandPass>1.5){
                    float4 x=M[0],z=M[2];
                    M[0]=x*_SlipTurn.y-z*_SlipTurn.x;M[2]=x*_SlipTurn.x+z*_SlipTurn.y;
                }
                M[0][3]+=_PenShift.x;M[1][3]+=_PenShift.y;M[2][3]+=_PenShift.z;
            }else if(abs(255.*v.info.z-253.)<.25&&abs(_SlipTurn.x)>.0001){
                float4 x=M[0],z=M[2];
                M[0]=x*_SlipTurn.y-z*_SlipTurn.x;M[2]=x*_SlipTurn.x+z*_SlipTurn.y;
            }
        }
        if(_Costume.x<0.&&abs(255.*v.info.z-253.)<.25&&_PenShift.w>0.){
            M[0][3]-=.209*_PenShift.w;
            M[2][3]-=.015*_PenShift.w;
        }
        return M;
    }
    float3x4 skinMatrix(ActorIn v,float row){
        float3x4 unused;
        return skinMatrix(v,row,unused);
    }
    float4 colorAt(float2 uv){
        return tex2D(_MainTex,wrapUV(uv,_MainTex_TexelSize.xy));
    }
    ENDCG

    Pass
    {
        Tags {"LightMode"="ForwardBase"}
        ZWrite [_ZWrite]
        Blend [_Src] [_Dst]
        CGPROGRAM
// Upgrade NOTE: excluded shader from OpenGL ES 2.0 because it uses non-square matrices
#pragma exclude_renderers gles
        #pragma target 3.5
        #pragma vertex vert
        #pragma fragment frag
        #pragma multi_compile_local __ FINE_PROPS
        #pragma multi_compile_fwdbase nolightmap nodirlightmap nodynlightmap novertexlight
        #pragma multi_compile_instancing
        #include "AutoLight.cginc"
        #include "../Shaders/Cloth.cginc"
        #pragma multi_compile_local __ WORKSHOP_CAST
        #include "../Shaders/CastLight.cginc"
        #include "../Shaders/Palm.cginc"
        #if defined(WORKSHOP_CAST)
          #include "../Shaders/Workshop.cginc"
        #endif
        struct Vary {
            float4 pos:SV_POSITION;
            float4 uv:TEXCOORD0;
            float3 world:TEXCOORD1;
            float3 normal:TEXCOORD2;
            float4 tint:COLOR;
            float4 surface:TEXCOORD3;
            SHADOW_COORDS(4)
            float4 garment:TEXCOORD5;
            float4 skin:TEXCOORD6;
            float4 chart:TEXCOORD7;
        };
        Vary vert(ActorIn v){
            UNITY_SETUP_INSTANCE_ID(v);
            Vary o;
            float4 play=PLAY;
            float3x4 pre;
            float3x4 M=skinMatrix(v,play.x,pre);
            float3 p=mul(M,v.vertex);
            bool portrait=v.info.x>.013;
            float unit=portrait?1.:_Costume.y;
            float3 orig=v.vertex.xyz/unit;
            float3 bind=orig*float3(1,1,-1);
            float3 chart=bind;
            if(_HandPass<.5&&v.garment.w>0.&&bind.y>212.){
                float3x4 A=joint(v.garment.y*640.>449.?_Anchors.y:_Anchors.x,play.x);
                float3 up=float3(A[0][1],A[1][1],A[2][1]);
                float3 offset=UNITY_ACCESS_INSTANCED_PROP(Sample,_Locomotion).xyz;
                chart=mul(p-offset-float3(A[0][3],A[1][3],A[2][3]),(float3x3)A)*float3(1,1,-1)/(_Costume.y*max(dot(up,up),.000001));
            }
            o.uv=float4(v.uv,0,0);
            if((v.info.x>.002&&v.info.x<.006&&v.uv.y>.5)||(portrait&&v.uv.y>1.5)){
                float3 center=(portrait?float3(64.,776.,111.):_Eye.xyz)*float3(sign(bind.x),1,-1);
                float3 anchor=mul(unity_ObjectToWorld,float4(mul(M,float4(center*unit,1)),1)).xyz;
                float3 ray=normalize(_WorldSpaceCameraPos-anchor);
                float3x3 axes=mul((float3x3)unity_ObjectToWorld,(float3x3)M);
                float3 vertical=mul(axes,float3(0,1,0));
                float3 right=normalize(cross(vertical,ray));
                float3 delta=mul(axes,orig-center)*rsqrt(max(dot(vertical,vertical),.000001));
                o.uv.zw=float2(dot(delta,right),dot(delta,cross(ray,right)));
            }
            o.chart=float4(chart,play.y);
            o.skin=float4(bind,play.z);
            o.garment=v.garment;
            if(_HandPass>.5){
                o.skin.xyz=mul(pre,v.vertex);
                if(v.info.x>.006&&v.info.x<.010){
                    o.chart.xyz=mul((float3x3)pre,v.normal);
                    o.uv=palmRegion(v.vertex.xyz,o.skin.xyz,v.info.w>.5);
                }
            }
            v.vertex=float4(p,1);
            float3 n=mul((float3x3)M,v.normal);
            o.normal=UnityObjectToWorldNormal(n);
            o.world=mul(unity_ObjectToWorld,v.vertex).xyz;
            o.pos=UnityObjectToClipPos(v.vertex);
            o.tint=float4(v.color.xyz*v.color.xyz,v.color.a);
            o.surface=v.info;
            o.surface.x=floor(v.info.x*255.+.5);
            TRANSFER_SHADOW(o);
            return o;
        }
        half4 frag(Vary i,float face:VFACE):SV_Target{
            float3 n=normalize(i.normal)*(face>=0?1.:-1.);
            float slot=i.surface.x;
            float4 base=i.tint;
            float style=_Costume.x;
            float shadow=SHADOW_ATTENUATION(i);
            if(_HandPass>.5&&_CampusBeamMap.w<0.)
                shadow=lerp(1.,patrolVisibility(i.world,n,1.),saturate(_CampusGrade.z/.78));
            float glossy=.84;
            float metal=0.;
            if(slot<.5){
                base*=colorAt(i.uv.xy);
                float2 propSurface=i.garment.xy;
                #ifdef FINE_PROPS
                applyProp(i.uv.xy,i.world,n,propSurface);
                #endif
                if(propSurface.x>0.)glossy=propSurface.x;
                metal=propSurface.y;
            }else if(slot<1.5){
                if(i.uv.y>.5){
                    float2 projected=i.uv.zw;
                    if(style>.5&&style<1.5&&_CampusGrade.w<.5)projected*=float2(.846,1.15);
                    float d=length(projected);
                    float aa=max(.36,.55*fwidth(d));
                    float pupil=1.-smoothstep(_Eye.w-aa,_Eye.w+aa,d);
                    if(style>3.5){
                        float2 q=abs(projected)/float2(13.8,28.45);
                        d=sqrt(.39*dot(q,q)+.61*length(q*q));
                        aa=clamp(.55*fwidth(d),.01,.38);
                        pupil=1.-smoothstep(1.-aa,1.+aa,d);
                    }
                    base.rgb=lerp(float3(.93,.889,.875),float3(.005,.003,.004),pupil);
                    float crease=1.-smoothstep(1.,3.,abs(i.skin.y-_Eye.y));
                    base.rgb=lerp(base.rgb,lerp(float3(1.,.68,.47),float3(.05,.02,.01),crease),i.chart.w);
                }else if(i.garment.w>.00001&&style<3.5){
                    #if defined(WORKSHOP_CAST)
                    base.rgb=jacket(i.garment.xyz*640.-float3(320.,0.,128.),style)*i.garment.w;
                    #else
                    base.rgb=uniformColor(i.garment,i.chart.xyz,i.skin.xyz,style,_Costume.z);
                    #endif
                }else if(i.surface.w>.5){
                    if(_CampusGrade.w<.5)base.rgb=lerp(base.rgb,_Hair.rgb,.88);
                }
                #if defined(WORKSHOP_CAST)
                 if(style>3.5&&i.surface.z>.5&&i.skin.z>24.&&i.skin.y>752.){
                    float2 uvMark=float2(abs(i.skin.x),i.skin.y-752.)/192.;
                    float4 tattoo=lerp(colorAt(uvMark),colorAt(float2(1.-uvMark.x,uvMark.y)),i.chart.w);
                    base.rgb=lerp(base.rgb,tattoo.rgb,tattoo.a*smoothstep(24.,36.,i.skin.z));
                 }
                 if(style<3.5&&i.garment.w<.00001&&i.surface.z<.5&&i.skin.y>602.&&i.skin.y<646.&&base.b>base.r*2.)
                    base.rgb=jacket(float3(i.skin.x,630.,i.skin.z),style);
                #endif
                base.rgb=lerp(base.rgb,float3(.002,.002,.003),saturate(i.uv.x*i.skin.w));
            }else if(slot>3.5){
                if(i.uv.y>1.5){
                    float d=length(i.uv.zw);
                    float aa=max(.36,.55*fwidth(d));
                    float pupil=1.-smoothstep(6.1-aa,6.1+aa,d);
                    float crease=1.-smoothstep(1.,3.,abs(i.skin.y-776.));
                    float3 iris=lerp(float3(.93,.889,.875),float3(.005,.003,.004),pupil);
                    base.rgb=lerp(iris,lerp(float3(1.,.68,.47),float3(.05,.02,.01),crease),i.chart.w);
                }else if(i.uv.y>0.&&i.uv.y<1.){
                    float4 detail=colorAt(i.uv.xy);base.rgb=lerp(base.rgb,detail.rgb,detail.a);
                }
                if(i.uv.x>=0.)base.rgb=lerp(base.rgb,float3(.002,.002,.003),i.skin.w);
            }else if(slot>2.5){
                float peripheral=smoothstep(.12,.54,length(i.uv.xy-.5));
                base.rgb=lerp(float3(.924,.92,.834),float3(.678,.685,.612),peripheral);
                glossy=.44;
            }
            clip(base.a-_Clip);
            #if defined(WORKSHOP_CAST)
            if (_InkStudio.w>.5) {
                float key=saturate(dot(n,float3(-.46852,.6247,-.6247)))*.86;
                float rim=saturate(dot(n,float3(.6396,.6396,.4264)))*1.2732;
                float3 hemi=lerp(float3(.125,.11,.19),float3(.504,.482,.504),n.y*.5+.5);
                float3 studio=base.rgb*(key*float3(1.,.831,.739)+hemi+_InkStudio.rgb*rim);
                return half4(studio,1.);
            }
            #endif
            float3 rgb;
            bool handSkin=slot>1.5&&slot<2.5&&_HandPass>.5;
            if(handSkin)base.rgb=palmPigment(base.rgb,i.skin.xyz,normalize(i.chart.xyz),i.uv,i.garment,i.surface.w>.5,_HandPass>1.5,_CampusGrade.w>.5);
            if(handSkin&&_CampusGrade.w<.5){
                // Foreground palms follow the cast's irradiance field. A
                // held item still uses its own metal / roughness response.
                // The overlay camera clears depth and has no room casters.
                // Project across the real window apertures for that pass.
                float visibility=shadow;
                if(_CampusBeamMap.w>=0.&&_CampusRoom.x>.5&&i.world.x>-6.68&&i.world.x<7.2&&i.world.z>-8.8&&i.world.z<10.)
                    visibility=min(visibility,windowLight(i.world,2.8));
                if(_CampusBeamMap.w>=0.&&_CampusPlace.x>.5&&i.world.z>10.75&&i.world.z<15.85&&i.world.x>-6.7&&i.world.x<13.4)
                    visibility=min(visibility,smoothstep(3.0,3.30,i.world.y));
                if(_CampusBeamMap.w>=0.)visibility=lerp(1.,visibility,saturate(_CampusGrade.z/.78));
                CastFill field=castLightAt(i.world,n,visibility);
                rgb=castBase(base.rgb,n,i.world,visibility,false,field);
                rgb+=base.rgb*fixtureLight(i.world,n,_HandPass);
                rgb*=lerp(1.,float3(.46,.395,.375),smoothstep(.025,.76,i.surface.y));
            }else if(slot>.5&&slot<2.5&&style>=0.&&_CampusGrade.w<.5){
                rgb=castSurface(base.rgb,n,i.world,shadow,i.skin,i.surface,i.garment,i.chart.w,slot<1.5&&i.uv.y>.5);
            }else{
                rgb=campusLit(base.rgb,n,i.world,shadow,glossy,metal,1.,_HandPass,metal>0.?53.:0.,1.);
                if(slot<.5)rgb=lerp(rgb,base.rgb,i.surface.w);
                if(_CampusGrade.w<.5)rgb*=1.-i.surface.y*.68;
                else if(slot>.5&&slot<1.5&&style>=0.&&i.surface.z>.5&&i.uv.y<.5){
                    CastFill unlit=(CastFill)0;
                    rgb=castFace(rgb,i.skin.xyz,style,i.skin.w,i.chart.w,unlit,false,false);
                }
            }
            if(_HandPass>.5&&slot<.5&&_GripHalf.x>.001)rgb*=heldShade(i.skin.xyz);
            return half4(gradeCampus(rgb,i.world),slot>0.5?.96:base.a);
        }
        ENDCG
    }
    Pass
    {
        Tags {"LightMode"="ShadowCaster"}
        ZWrite On ZTest LEqual
        CGPROGRAM
// Upgrade NOTE: excluded shader from OpenGL ES 2.0 because it uses non-square matrices
#pragma exclude_renderers gles
        #pragma target 3.5
        #pragma vertex vert
        #pragma fragment frag
        #pragma multi_compile_shadowcaster
        #pragma multi_compile_instancing
        struct Shadow {V2F_SHADOW_CASTER;float2 uv:TEXCOORD1;};
        Shadow vert(ActorIn v){
            UNITY_SETUP_INSTANCE_ID(v);
            float3x4 M=skinMatrix(v,PLAY.x);
            v.vertex.xyz=mul(M,v.vertex);
            v.normal=normalize(mul((float3x3)M,v.normal));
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
     FocusPoint maskV(ActorIn v){
         UNITY_SETUP_INSTANCE_ID(v);
         FocusPoint o; o.uv=v.uv;
         v.vertex.xyz=mul(skinMatrix(v,PLAY.x),v.vertex);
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
     #define AFTERBELL_SKIN_CAST 1
     #include "../Shaders/BeamCast.cginc"
     ENDCG
   }
 }
}
