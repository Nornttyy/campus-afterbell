// Same rig and object transforms as the opaque pass, including skinned
// pupils and rotating cabinets. A linear two-byte distance works on WebGL2
// without depth texture comparison samplers or floating point color targets.
struct BeamVertex {
    float4 pos:SV_POSITION;
    float2 uv:TEXCOORD0;
    float depth:TEXCOORD1;
};
#if defined(AFTERBELL_SKIN_CAST)
BeamVertex beamV(ActorIn v){
    UNITY_SETUP_INSTANCE_ID(v);
    v.vertex.xyz=mul(skinMatrix(v,PLAY.x),v.vertex);
#else
BeamVertex beamV(SurfaceIn v){
    UNITY_SETUP_INSTANCE_ID(v);
    animate(v);
#endif
    BeamVertex o;
    float4 world=mul(unity_ObjectToWorld,v.vertex);
    o.pos=mul(_CampusBeamVP,world);
    o.uv=v.uv;
    o.depth=dot(_CampusBeamPlane.xyz,_CampusBeamPlane.xyz)>.5?dot(world,_CampusBeamPlane):o.pos.w;
    return o;
}
float4 beamF(BeamVertex i):SV_Target{
    clip(colorAt(i.uv).a-max(.04,_Clip));
    return float4(EncodeFloatRG(min(.99999,i.depth/24.)),0,1);
}
