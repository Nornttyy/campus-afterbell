#ifndef AFTERBELL_PROP_DETAIL
#define AFTERBELL_PROP_DETAIL
float4 _Wrap;
float2 wrapUV(float2 uv,float2 texelSize){
    float2 lo=abs(texelSize)*.5;
    return lerp(clamp(uv,lo,1.-lo),uv,_Wrap.xy);
}
#ifdef FINE_PROPS
sampler2D _PropDetail;
float4 _PropDetail_TexelSize;
// The same packed material is used at the desk, in a hand and after a drop.
// Recover the tangent plane from the posed triangle, not from its bind pose.
void applyProp(float2 uv,float3 p,inout float3 n,inout float2 surface){
    float4 data=tex2D(_PropDetail,wrapUV(uv,_PropDetail_TexelSize.xy));
    surface*=float2(data.b,saturate((data.a*255.-128.)/127.));
    float2 rg=data.rg*2.-1.;
    float3 dp=ddx(p),dq=ddy(p);
    float2 du=ddx(uv),dv=ddy(uv);
    float signUV=sign(du.x*dv.y-du.y*dv.x);
    float3 t=dp*dv.y-dq*du.y,b=dq*du.x-dp*dv.x;
    t-=dot(t,n)*n;b-=dot(b,n)*n;
    float inv=rsqrt(max(max(dot(t,t),dot(b,b)),1.e-22));
    float3 bump=(t*rg.x+b*rg.y)*signUV*inv;
    n=normalize(n*sqrt(max(1.-dot(rg,rg),.001))+bump);
}
#endif
#endif
