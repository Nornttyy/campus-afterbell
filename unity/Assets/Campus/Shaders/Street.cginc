#ifndef AFTERBELL_STREET
#define AFTERBELL_STREET
float _RouteMeters;

// Two bytes index the per-section transform. Only positions and normals turn
// with the object. The section is moved under a stationary cabin in metres.
float2 streetTurn(float2 p,float c,float s){
    return float2(c*p.x-s*p.y,s*p.x+c*p.y);
}
void streetVertex(inout SurfaceIn v){
    float ix=floor(v.info.x*255.+.5)+256.*floor(v.info.y*255.+.5);
    float slot=floor(ix/640.);
    float2 uv=float2((ix-slot*640.+.5)/640.,(3.*slot+.5)/21.);
    float4 t=tex2Dlod(_Palette,float4(uv,0.,0.));
    float4 size=tex2Dlod(_Palette,float4(uv+float2(0.,1./21.),0.,0.));
    float4 dye=tex2Dlod(_Palette,float4(uv+float2(0.,2./21.),0.,0.));
    if(size.x<=0.){
        v.vertex.xyz=float3(0.,-900.,0.);
        return;
    }
    float3 p=v.vertex.xyz*size.xyz;
    p.xz=streetTurn(p.xz,t.w,size.w);
    v.vertex.xyz=p+t.xyz-float3(_RouteMeters,0.,0.);
    float3 n=normalize(v.normal.xyz/max(size.xyz,.00001));
    n.xz=streetTurn(n.xz,t.w,size.w);
    v.normal.xyz=n;
    v.col.rgb*=sqrt(max(0.,dye.rgb));
    v.info.y=.83;
    if(_Finish==49.)v.info.y=.96;
    else if(_Finish==50.){
        float2 bay=dye.a<.5?float2(4.5,2.72):dye.a<1.5?float2(2.45,2.72):float2(2.74,2.68);
        v.info.yzw=float3(dye.a,v.uv);
        v.uv*=max(1.,floor(size.xy/bay+.5));
    }else if(_Finish==52.){
        v.uv=(v.uv-.5)*2.;
        v.info.y=step(10.,size.x);
    }
}
float4 streetWindow(float2 uv,float3 face){
    float2 tile=frac(uv)*.986+.007;
    float2 rate=float2(.2465,.986);
    float4 texel=tex2Dgrad(_MainTex,float2((face.x+tile.x)*.25,tile.y),ddx(uv)*rate,ddy(uv)*rate);
    float room=frac(sin(dot(floor(uv),float2(63.726,24.53)))*43758.54);
    float pane=face.x>=1.5?step(.24,tile.y)*step(.09,tile.x)*step(tile.x,.92)*step(tile.y,.86):
               face.x>=.5?1.:step(.25,tile.y);
    float silhouette=.16+.24*frac(sin(floor(face.y*5.)*23.7+4.9+face.x)*372.2);
    float shade=1.-smoothstep(silhouette-.016,silhouette+.016,face.z);
    texel.rgb*=1.+pane*((room-.5)*.12+.15*smoothstep(.05,.95,face.z)-.26*shade);
    texel.rgb*=lerp(.65,.93,smoothstep(0.,.19,face.z));
    return texel;
}
#endif
