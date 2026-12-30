using System;
using System.Collections;
using System.Collections.Generic;
using System.IO;
using UnityEngine;
using UnityEngine.Rendering;
using static UnityEngine.Mathf;
using Object=UnityEngine.Object;
namespace AfterBell
{
    // Visuals consume authoritative effect ages. There is no client-side
    // gameplay clock, collision test or extra hit callback in this pass.
    sealed partial class Spells : IDisposable
    {
        enum Paint {Glow,Rune,Stream,Seal,Edge,Flare,Flame,Body,Fade,Spirit,Shadow,Marker,Core,Spark,Ember}
        struct Pigment {
            public Vector4 dark,middle,bright;
            public Pigment(int a,int b,int c){dark=Rgb(a);middle=Rgb(b);bright=Rgb(c);}
        }
        static readonly Pigment
            Tide=new Pigment(0x040753,0x1352ff,0x43f6ff),Nova=new Pigment(0x46001c,0xff1035,0xff9762),
            Orbit=new Pigment(0x250452,0x8c15fa,0xff91ff),Flint=new Pigment(0x370622,0xf13359,0xffc945),
            Song=new Pigment(0x720035,0xfb0760,0xffb6ea),Jet=new Pigment(0x051632,0x048ca8,0x79ffeb),
            Storm=new Pigment(0x100520,0xd91435,0xff8165),Shadow=new Pigment(0x030a27,0x214bb4,0x75ebff),
            Brass=new Pigment(0x100d23,0xffb124,0xffea91),Eclipse=new Pigment(0x080617,0x41285b,0xffdf82),
            Pearl=new Pigment(0x813864,0xff9fb4,0xfffad9);
        static Vector4 Rgb(int hex,float alpha=1){
            var rgb=((Color)new Color32((byte)(hex>>16),(byte)(hex>>8),(byte)hex,255)).linear;
            rgb.a=alpha;return rgb;
        }
        const float Tau=PI*2;
        static readonly Quaternion Flat=Quaternion.Euler(90,0,0);
        static readonly int
            Stroke=Shader.PropertyToID("_Stroke"),Size=Shader.PropertyToID("_Size"),
            Ink=Shader.PropertyToID("ink"),Base=Shader.PropertyToID("base"),Hot=Shader.PropertyToID("light"),
            Body=Shader.PropertyToID("_Body"),Edge=Shader.PropertyToID("_Fresnel"),Lines=Shader.PropertyToID("_Lines"),
            Warm=Shader.PropertyToID("_Base"),Light=Shader.PropertyToID("_Hot");

        sealed class Place{
            public Transform tr;
            public MeshRenderer renderer;
            public MeshFilter filter;
        }
        readonly GameObject root=new GameObject("Workshop effects");
        readonly Camera view;
        readonly List<Place> pool=new List<Place>();
        readonly Dictionary<string,Mesh> models=new Dictionary<string,Mesh>();
        readonly Dictionary<int,Mesh> meshes=new Dictionary<int,Mesh>();
        readonly MaterialPropertyBlock block=new MaterialPropertyBlock();
        readonly Material[] materials=new Material[15];
        Mesh plane,sphere;
        int next;
        float t,p,f,r,fade;
        Vector3 origin,point,end;
        public int Batches=>next;
        public Spells(Camera view){this.view=view;}
        public IEnumerator Load(){
            var file=new Chunk();yield return file.Read("spirits.rig");
            if(file.error!=null)throw new InvalidDataException(file.error);
            var data=JsonUtility.FromJson<CampusHead>(file.json);
            var format=new[]{
                new VertexAttributeDescriptor(VertexAttribute.Position,VertexAttributeFormat.Float32,3),
                new VertexAttributeDescriptor(VertexAttribute.Normal,VertexAttributeFormat.Float32,3),
                new VertexAttributeDescriptor(VertexAttribute.Color,VertexAttributeFormat.UNorm8,4),
                new VertexAttributeDescriptor(VertexAttribute.TexCoord0,VertexAttributeFormat.Float16,2)};
            foreach(var m in data.meshes)models.Add(m.key,Geometry.Read(file,m,Vector3.zero,format,32));
            file.Complete();
            plane=AirGeometry.Quad();sphere=AirGeometry.Sphere();
            Shader spell=Resources.Load<Shader>("Spell"),body=Resources.Load<Shader>("Spirits");
            if(!spell||!spell.isSupported||!body||!body.isSupported)throw new InvalidOperationException("Workshop shaders unavailable");
            int[] order={24,2,18,3,26,25,7,0,12,11,1,80,81,28,29};
            for(int i=0;i<materials.Length;i++){
                var key=(Paint)i;
                var m=materials[i]=new Material(i<7?spell:body){renderQueue=3000+order[i],name="Spirit "+key};
                if(i<7)m.EnableKeyword("FOR_"+key.ToString().ToUpperInvariant());
                else{
                    if(key==Paint.Marker||key==Paint.Core)m.SetInt("_Z",(int)CompareFunction.Always);
                    if(key==Paint.Body||key==Paint.Spirit)m.SetInt("_Write",1);
                    if(key==Paint.Shadow||key==Paint.Spark||key==Paint.Ember)m.SetInt("_Face",0);
                    if(key==Paint.Spark)m.EnableKeyword("SPARKS");
                    if(key==Paint.Ember)m.EnableKeyword("EMBERS");
                    m.enableInstancing=SystemInfo.supportsInstancing;
                }
            }
        }
        // Streak and ember meshes are created once per population. The GPU
        // evaluates positions at the supplied age including skipped frames.
        Mesh Cluster(int count,bool ribbon=false,bool bolt=false){
            int steps=ribbon?bolt?16:36:0,key=steps*256+count;
            if(meshes.TryGetValue(key,out var ready))return ready;
            int vertices=ribbon?(steps+1)*2:6;
            var v=new Vector3[count*vertices];
            var uv=new Vector2[v.Length];
            var indices=new List<int>(count*(ribbon?6*steps:24));
            for(int i=0;i<count;i++){
                int k=i*vertices;
                if(ribbon){
                    for(int j=0;j<=steps;j++,k+=2){
                        v[k]=new Vector3(j/(float)steps,-1,i);v[k+1]=new Vector3(j/(float)steps,1,i);
                        if(j>0)indices.AddRange(new[]{k-2,k-1,k,k,k-1,k+1});
                    }
                }else{
                    v[k]=Vector3.up;v[k+1]=Vector3.down;
                    v[k+2]=Vector3.left;v[k+3]=Vector3.forward;v[k+4]=Vector3.right;v[k+5]=Vector3.back;
                    for(int j=0;j<6;j++)uv[k+j].x=i;
                    for(int j=0;j<4;j++){
                        int a=k+2+j,b=k+2+(j+1)%4;
                        indices.AddRange(new[]{k,a,b,k+1,b,a});
                    }
                }
            }
            var batch=new Mesh{name="Cast group "+count,vertices=v,uv=uv};
            batch.SetTriangles(indices,0,false);
            batch.bounds=new Bounds(Vector3.zero,Vector3.one*64);
            batch.UploadMeshData(true);meshes[key]=batch;return batch;
        }
        void Emit(Paint key,Mesh mesh,Vector3 pos,Quaternion rot,Vector3 scale){
            if(next==pool.Count){
                var obj=new GameObject("Cast "+next);
                obj.transform.SetParent(root.transform,false);
                var renderer=obj.AddComponent<MeshRenderer>();
                renderer.shadowCastingMode=ShadowCastingMode.Off;renderer.receiveShadows=false;
                renderer.lightProbeUsage=LightProbeUsage.Off;renderer.reflectionProbeUsage=ReflectionProbeUsage.Off;
                renderer.motionVectorGenerationMode=MotionVectorGenerationMode.ForceNoMotion;
                pool.Add(new Place{tr=obj.transform,filter=obj.AddComponent<MeshFilter>(),renderer=renderer});
            }
            var pick=pool[next++];
            pick.tr.SetPositionAndRotation(pos,rot);pick.tr.localScale=scale;
            if(pick.filter.sharedMesh!=mesh)pick.filter.sharedMesh=mesh;
            if(pick.renderer.sharedMaterial!=materials[(int)key])pick.renderer.sharedMaterial=materials[(int)key];
            pick.renderer.SetPropertyBlock(block);pick.renderer.enabled=true;
        }
        void Set(Pigment col,float alpha,float mode=0){
            block.Clear();block.SetVector(Stroke,new Vector4(t,p,alpha,mode));
            block.SetVector(Ink,col.dark);block.SetVector(Base,col.middle);block.SetVector(Hot,col.bright);
        }
        void Rune(Pigment col,float mode,float alpha,Vector3 at,float radius){
            if(alpha<.005f||radius<.001f)return;
            Set(col,alpha,mode);
            Emit(Paint.Rune,plane,at+Vector3.up*.027f,Flat,Vector3.one*radius*2);
        }
        void Glow(Pigment col,float mode,float alpha,Vector3 at,float radius){
            if(alpha<.001f||radius<.001f)return;
            Set(col,alpha,mode);Emit(Paint.Glow,plane,at,view.transform.rotation,Vector3.one*radius);
        }
        void Stream(Pigment col,int mode,int count,float alpha,Vector3 at,float radius,float length=1,Quaternion rot=default){
            if(alpha<.001f||radius<.0001f)return;
            Set(col,alpha,mode);block.SetVector(Size,new Vector4(radius,length,0,0));
            Emit(Paint.Stream,Cluster(count,true,mode==1),at,rot==default?Quaternion.identity:rot,Vector3.one);
        }
        void Sparks(Pigment col,int count,bool swirl,float alpha,Vector3 at,float radius,float h=1,float phase=-1,bool fire=false){
            if(alpha<.002f)return;
            block.Clear();block.SetVector(Body,new Vector4(1,1,1,alpha));
            block.SetVector(Edge,new Vector4(0,0,0,swirl?1:0));
            block.SetVector(Warm,col.middle);block.SetVector(Light,col.bright);
            block.SetVector(Lines,new Vector4(t,phase<0?p:phase,radius,h));
            Emit(fire?Paint.Ember:Paint.Spark,Cluster(count),at,Quaternion.identity,Vector3.one);
        }
        void Solid(Mesh mesh,Vector3 at,Quaternion rot,Vector3 scale,int hex=0xffffff,float alpha=1,
                   Paint style=Paint.Body,int rim=0,float gloss=0){
            if(alpha<.001f)return;
            block.Clear();block.SetVector(Body,Rgb(hex,alpha));
            block.SetVector(Edge,Rgb(rim,gloss));block.SetVector(Lines,new Vector4(t,0,0,0));
            Emit(style,mesh,at,rot,scale);
        }
        static Vector3 XYZ(float x,float y,float z)=>new Vector3(x,y,-z);
        static Quaternion Y(float radians)=>Space3.Y(radians);
        static Quaternion X(float radians)=>Quaternion.AngleAxis(-radians*Rad2Deg,Vector3.right);
        static Quaternion Z(float radians)=>Quaternion.AngleAxis(radians*Rad2Deg,Vector3.forward);
        Vector3 At(float y)=>origin+Vector3.up*y;
        public void Apply(World w){
            int previous=next;next=0;
            if(w.workshop?.fx!=null)foreach(var e in w.workshop.fx){
                if(e.duration<=0||e.left<=0)continue;
                t=Max(0,e.duration-e.left);p=Clamp01(t/e.duration);
                f=e.floor;r=e.r>0?e.r:e.kind=="flock"?3.7f:1;
                fade=Clamp01(e.left/Min(.22f,e.duration*.55f));
                origin=XYZ(e.x,0,e.z);point=At(e.y);end=XYZ(e.tx,e.ty,e.tz);
                switch(e.kind){
                    case "shield":Solid(sphere,At(f+.93f),Quaternion.identity,new Vector3(.79f,.986f,.79f),0xffffff,fade,Paint.Fade,0,2);break;
                    case "hound":case "clone":Creature(e,w.player);break;
                    case "flock":Flock(e);break;
                    case "wheel":Wheel(e);break;
                    case "nail":case "locate":case "mark":Marker(e);break;
                    case "haste":case "shadows":Field(e.kind=="shadows");break;
                    case "pull":Pull();break;
                    case "punch":case "burst":case "echo":Impact(e.kind);break;
                    case "thrown":case "throw":case "rush":case "fusion":case "smash":case "push":Trail(e.kind);break;
                    case "fireZone":case "fire":case "slash":case "cleave":Patrol(e);break;
                }
            }
            for(int i=next;i<previous;i++)pool[i].renderer.enabled=false;
        }
        public void Reset(){for(int i=0;i<next;i++)pool[i].renderer.enabled=false;next=0;}
        public void Dispose(){
            Object.Destroy(root);Object.Destroy(plane);Object.Destroy(sphere);
            foreach(var m in models.Values)Object.Destroy(m);
            foreach(var m in meshes.Values)Object.Destroy(m);
            foreach(var m in materials)if(m)Object.Destroy(m);
        }
    }
}
