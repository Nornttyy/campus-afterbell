using System;
using System.IO;
using System.IO.Compression;
using System.Collections;
using System.Runtime.InteropServices;
using System.Collections.Generic;
using System.Text;
using UnityEngine;
using UnityEngine.Rendering;
using UnityEngine.Networking;
using Object=UnityEngine.Object;
namespace AfterBell
{
    [Serializable] public class CampusHead {
        public string map,bank; public int[] planes; public int seed; public bool selector;
        public float[] transform,pots,mist; public TubeVolume tubes; public FieldTexture[] fields; public SourceLight[] lights; public Seat[] seats;public Trigger[] hits;
        public Rig[] rigs; public Surface[] meshes; public Picture[] images;
    }
    [Serializable] public class Picture { public string key;public int n;public bool linear; }
    [Serializable] public class SourceLight { public string type; public float[] pos,target,color,ground; public float power,d,decay;public bool casts; }
    [Serializable] public class Surface {
        public string key,label,detail;public int flags,count,indices,wrap;public int[] mask;
        public float cut,poly;public float[] em,bounds;
    }
    [Serializable] public class Trigger {
        public string kind,id; public int rig,token; public float[] box;
        [NonSerialized] public Bounds bounds;
        [NonSerialized] public Hit hit;
    }
    [Serializable] public class Rig {
        public string k,id; public int parentRig; public float yaw,angle,offset,height,limit;
        public float[] pivot,delta;
        [NonSerialized] public Vector3 origin,travel;
        [NonSerialized] public int seat;
        [NonSerialized] public Matrix4x4 layout;
        [NonSerialized] public float value;
        [NonSerialized] public string key;
    }

    // CAP3 streams are individually addressable. The Web build does not put
    // other floors in its initial .data file. Desktop reads the same bytes.
    public sealed class Chunk
    {
        public byte[] data;
        public int cursor;
        public string json;
        public string error;
        public static string root;
        static string Address(string leaf)=>(root??Application.streamingAssetsPath)+"/Campus/"+leaf;
#if UNITY_WEBGL && !UNITY_EDITOR
        [DllImport("__Internal")]static extern void campus_prime(string url);
        [DllImport("__Internal")]static extern int campus_fetch_size(string url);
        [DllImport("__Internal")]static extern int campus_fetch_take(string url,IntPtr destination,int size);
        [DllImport("__Internal")]static extern void campus_fetch_done();
#endif
        public static void Prefetch(World w,bool shared,bool cast,bool view,bool items,bool workshop,bool spells,bool portrait){
#if UNITY_WEBGL && !UNITY_EDITOR
            void Queue(string leaf){campus_prime(Address(leaf));}
            campus_fetch_done();
            Queue(w.level+".camp");
            if(shared)Queue("shared.tex");
            Queue(w.map+".tex");
            if(w.map=="exam")Queue("sheets.tex");
            if(w.map=="computer")Queue("monitors.tex");
            if(cast){
                Queue("stock.tex");
                foreach(var name in Character.names)Queue(name+".rig");
            }
            if(view){Queue("studentView.rig");Queue("teacherView.rig");}
            if(!string.IsNullOrEmpty(w.workshop?.kit)){
                if(workshop){
                    Queue("club.tex");
                    foreach(var name in Character.names)Queue("club-"+name+".rig");
                    Queue("club-studentView.rig");Queue("club-teacherView.rig");
                }
                if(spells)Queue("spirits.rig");
                if(portrait)Queue("cut.tex");
            }
            if(items)Queue("items.camp");
#endif
        }
        public static void Prime(string leaf){
#if UNITY_WEBGL && !UNITY_EDITOR
            campus_prime(Address(leaf));
#endif
        }
        public static void EndLoad(){
#if UNITY_WEBGL && !UNITY_EDITOR
            campus_fetch_done();
#endif
        }
        public IEnumerator Read(string leaf){
            string url=Address(leaf);
#if UNITY_WEBGL && !UNITY_EDITOR
            int length;
            while((length=campus_fetch_size(url))==0)yield return null;
            if(length>0&&length<304*1024*1024){
                var candidate=new byte[length];
                GCHandle pinned=GCHandle.Alloc(candidate,GCHandleType.Pinned);
                try{
                    if(campus_fetch_take(url,pinned.AddrOfPinnedObject(),length)==length)data=candidate;
                }finally{pinned.Free();}
            }
#endif
            if(data==null){
            if(!url.Contains("://"))url=new Uri(url).AbsoluteUri;
            using(var req=UnityWebRequest.Get(url)){
                req.timeout=90;
                yield return req.SendWebRequest();
                if(req.result!=UnityWebRequest.Result.Success){error=leaf+" "+req.error;yield break;}
                data=req.downloadHandler.data;
            }
            }
            if(data.Length<8){error=leaf+" is empty";yield break;}
            if(data[0]==31&&data[1]==139){
#if UNITY_WEBGL && !UNITY_EDITOR
                using(var input=new GZipStream(new MemoryStream(data),CompressionMode.Decompress)){
                    int len=BitConverter.ToInt32(data,data.Length-4);
                    if(len<8||len>304*1024*1024)throw new InvalidDataException(leaf);
                    data=new byte[len];int done=0;
                    while(done<len){
                        int n=input.Read(data,done,Math.Min(1024*1024,len-done));
                        if(n==0)break;
                        done+=n;
                        if(done<len)yield return null;
                    }
                    if(done!=len){error=leaf+" compressed payload incomplete";yield break;}
                }
#else
                var task=System.Threading.Tasks.Task.Run(()=>Inflate(data));
                while(!task.IsCompleted)yield return null;
                if(task.IsFaulted){error=task.Exception.Message;yield break;}
                data=task.Result;
#endif
            }
            if(Encoding.ASCII.GetString(data,0,4)!="CAP3"){error=leaf+" unrecognized asset";yield break;}
            cursor=8+BitConverter.ToInt32(data,4);
            if(cursor>data.Length||cursor<=8){error=leaf+" header size";yield break;}
            json=Encoding.UTF8.GetString(data,8,cursor-8);
        }
        static byte[] Inflate(byte[] input){
            int n=BitConverter.ToInt32(input,input.Length-4);
            if(n<=0||n>536870912)throw new InvalidDataException();
            using(var src=new GZipStream(new MemoryStream(input),CompressionMode.Decompress))
            using(var dst=new MemoryStream(n)){
                src.CopyTo(dst);if(dst.Length!=n)throw new InvalidDataException();
                return dst.GetBuffer();
            }
        }
        public byte[] Take(int n){var copy=new byte[n];Buffer.BlockCopy(data,cursor,copy,0,n);cursor+=n;return copy;}
        public void Complete(){if(cursor!=data.Length)throw new InvalidDataException("Trailing bytes: "+(data.Length-cursor));data=null;json=null;}
    }

    public class Atlas : IDisposable {
        public readonly Dictionary<string,Texture2D> textures=new Dictionary<string,Texture2D>();
        public string error;
        public bool ready;
        public IEnumerator Load(string name){
            if(ready)yield break;
            var pack=new Chunk();yield return pack.Read(name+".tex");
            if(pack.error!=null){error=pack.error;yield break;}
            var header=JsonUtility.FromJson<CampusHead>(pack.json);
            double t=Time.realtimeSinceStartupAsDouble;
            foreach(var picture in header.images){
                var texture=new Texture2D(2,2,TextureFormat.RGBA32,true,picture.linear){name=picture.key,anisoLevel=4,wrapMode=TextureWrapMode.Repeat,filterMode=FilterMode.Trilinear};
                if(!texture.LoadImage(pack.Take(picture.n),true)){
                    Object.Destroy(texture);error="Invalid texture "+picture.key;yield break;
                }
                textures.Add(picture.key,texture);
                if(Time.realtimeSinceStartupAsDouble-t>.009){yield return null;t=Time.realtimeSinceStartupAsDouble;}
            }
            pack.Complete();ready=true;
        }
        public Texture2D Get(string key){
            if(string.IsNullOrEmpty(key))return Texture2D.whiteTexture;
            textures.TryGetValue(key,out var texture);return texture;
        }
        public void Dispose(){foreach(var tex in textures.Values) Object.Destroy(tex);textures.Clear();ready=false;}
    }

    public static class Geometry
    {
        public static readonly VertexAttributeDescriptor[] Standard={
            new VertexAttributeDescriptor(VertexAttribute.Position,VertexAttributeFormat.Float32,3),
            new VertexAttributeDescriptor(VertexAttribute.Normal,VertexAttributeFormat.SNorm8,4),
            new VertexAttributeDescriptor(VertexAttribute.Color,VertexAttributeFormat.UNorm8,4),
            new VertexAttributeDescriptor(VertexAttribute.TexCoord0,VertexAttributeFormat.Float32,2),
            new VertexAttributeDescriptor(VertexAttribute.TexCoord1,VertexAttributeFormat.UNorm8,4)
        };
        public static Bounds Box(float[] b,bool mirror=false) {
            var bounds=new Bounds();
            bounds.SetMinMax(new Vector3(b[0],b[1],mirror?-b[5]:b[2]), new Vector3(b[3],b[4],mirror?-b[2]:b[5]));
            return bounds;
        }
        const MeshUpdateFlags Fast=MeshUpdateFlags.DontRecalculateBounds|MeshUpdateFlags.DontValidateIndices|MeshUpdateFlags.DontResetBoneBounds;
        public static Mesh Read(Chunk file,Surface s,Vector3 margin,VertexAttributeDescriptor[] format=null,int stride=32){
            var mesh=new Mesh{name="Campus "+(s.label.Length==0?s.key:s.label)};
            bool small=s.count<65536;
            mesh.SetVertexBufferParams(s.count,format??Standard);
            int n=stride*s.count;
            mesh.SetVertexBufferData(file.data,file.cursor,0,n,0,Fast);file.cursor+=n;
            int size=small?2:4;
            mesh.SetIndexBufferParams(s.indices,small?IndexFormat.UInt16:IndexFormat.UInt32);
            n=s.indices*size;
            mesh.SetIndexBufferData(file.data,file.cursor,0,n,Fast);file.cursor+=n;
            var bounds=Box(s.bounds);bounds.Expand(margin);
            mesh.subMeshCount=1;
            mesh.SetSubMesh(0,new SubMeshDescriptor(0,s.indices){bounds=bounds,vertexCount=s.count},Fast);
            mesh.bounds=bounds;
#if UNITY_EDITOR || CAMPUS_TESTS
            // Only loose pickups need CPU vertices for the ground-clearance replay.
            mesh.UploadMeshData(!s.label.StartsWith("loose:",StringComparison.Ordinal));
#else
            mesh.UploadMeshData(true);
#endif
            return mesh;
        }
        public static Material Paint(Shader shader,Surface s,Texture texture,Texture rigs=null,Atlas atlas=null){
            int flags=s.flags;
            bool two=(flags&2)!=0, transparent=(flags&12)!=0, additive=(flags&8)!=0;
            var m=new Material(shader){name="Campus/"+s.key,mainTexture=texture};
            if(flags>=1024)m.SetFloat("_Finish",flags>>10);
            if(s.label=="broth")m.EnableKeyword("POT_MALA");
            m.SetFloat("_Unlit",flags&1);
            int wrap=(flags&16)!=0?3:s.wrap;
            m.SetVector("_Wrap",new Vector4(wrap&1,(wrap>>1)&1,0,0));
            if(!string.IsNullOrEmpty(s.detail)){
                var detail=atlas?.Get(s.detail);
                if(!detail)throw new InvalidDataException("Missing prop material "+s.detail);
                m.SetTexture("_PropDetail",detail);m.EnableKeyword("FINE_PROPS");
            }
            m.SetFloat("_Clip",s.cut);var light=Space3.XYZ(s.em);
            m.SetVector("_Emissive",new Vector4(light.x,light.y,light.z,(flags&512)!=0?3:(flags&256)!=0?2:(flags&128)!=0?1:0));
            m.SetInt("_Cull",two?0:(int)CullMode.Back);
            m.SetFloat("_Bias",s.poly);m.SetInt("_ZWrite",(flags&32)!=0?1:0);
            m.SetInt("_Src",(int)(transparent?BlendMode.SrcAlpha:BlendMode.One));
            m.SetInt("_Dst",(int)(additive?BlendMode.One:transparent?BlendMode.OneMinusSrcAlpha:BlendMode.Zero));
            if(rigs)m.SetTexture("_Palette",rigs);
            m.renderQueue=transparent?(additive?3010:3000):s.cut>0?2450:2000;
            if(transparent)m.SetOverrideTag("RenderType","Transparent");
            return m;
        }
    }
}
