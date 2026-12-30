using System;
using System.Collections;
using System.Collections.Generic;
using System.IO;
using UnityEngine;
using UnityEngine.Rendering;
using Object=UnityEngine.Object;
namespace AfterBell
{
    [Serializable] public class Motion {
        public string key;
        public int first,n;
        public float rate,speed;
        public bool loop,world,study,passenger,gait,synchronized;
        [NonSerialized] public int id;
        public float Duration=>Mathf.Max(1,n-1)/rate;
        public float Row(float seconds){
            if(n<2)return first;
            float f=seconds*rate;
            return first+(loop?Mathf.Repeat(f,n-1):Mathf.Clamp(f,0,n-1));
        }
    }
    [Serializable] public class ActorStream {
        public string name;
        public int w,h,markers,chest,hips,head,fingers;
        public float handScale;
        public int[] limbs;
        public float unit;
        public Motion[] clips;
        public Surface[] meshes;
    }

    public sealed class Character : IDisposable
    {
        public static readonly string[] names={"boy","girl","glasses","ponytail","teacher"};
        static readonly Vector4[] eye={
            new Vector4(64.25f,805,115,6.025f), new Vector4(62.25f,804,115,8.1f),
            new Vector4(64.25f,805,117.5f,4.2f),new Vector4(63,807,115,11.3f),new Vector4(47.7f,861.5f,82,1)
        };
        static readonly float[] sleeves={518,513,511,495,0};
        static readonly Vector4[] hair={
            new Vector4(.015f,.014f,.012f),new Vector4(.245f,.136f,.239f),new Vector4(.034f,.027f,.021f),new Vector4(.184f,.114f,.068f),new Vector4(.021f,.014f,.011f)
        };
        static readonly Vector4[] hairSky={
            new Vector4(.252f,.247f,.180f),new Vector4(.254f,.161f,.232f),new Vector4(.197f,.176f,.139f),new Vector4(.196f,.147f,.087f),new Vector4(.025f,.023f,.022f)
        };
        static readonly Vector4[] tone={
            new Vector4(.986f,.943f,.914f),new Vector4(1.023f,1.061f,1.018f),new Vector4(.871f,.854f,.862f),new Vector4(.938f,.875f,.819f),new Vector4(.98f,.945f,.949f)
        };
        static readonly VertexAttributeDescriptor[] format={
            new VertexAttributeDescriptor(VertexAttribute.Position,VertexAttributeFormat.Float32,3),
            new VertexAttributeDescriptor(VertexAttribute.Normal,VertexAttributeFormat.SNorm8,4),
            new VertexAttributeDescriptor(VertexAttribute.Color,VertexAttributeFormat.UNorm8,4),
            new VertexAttributeDescriptor(VertexAttribute.TexCoord0,VertexAttributeFormat.Float32,2),
            new VertexAttributeDescriptor(VertexAttribute.TexCoord1,VertexAttributeFormat.Float16,4),
            new VertexAttributeDescriptor(VertexAttribute.TexCoord2,VertexAttributeFormat.Float16,4),
            new VertexAttributeDescriptor(VertexAttribute.TexCoord3,VertexAttributeFormat.Float16,4),
            new VertexAttributeDescriptor(VertexAttribute.TexCoord4,VertexAttributeFormat.UNorm8,4),
            new VertexAttributeDescriptor(VertexAttribute.TexCoord5,VertexAttributeFormat.Float16,2)
        };
        public class Group {
            public Mesh mesh;public Material material;
            public int[] members;
        }
        public ActorStream stream;
        public Group[] groups;
        public int[][] groupsByMotion;
        public readonly Dictionary<string,Motion> clips=new Dictionary<string,Motion>();
        Texture2D palette;
        internal ReachSamples reach;
        float[] tracks;
        public IEnumerator Read(string name,Atlas textures,Atlas extra=null){
            var file=new Chunk();
            yield return file.Read(name+".rig");
            if(file.error!=null)throw new InvalidDataException(file.error);
            stream=JsonUtility.FromJson<ActorStream>(file.json);
            var src=stream;
            palette=new Texture2D(src.w,src.h,TextureFormat.RGBAHalf,false,true){name=name+" motion",filterMode=FilterMode.Bilinear,wrapMode=TextureWrapMode.Clamp};
            if(src.limbs?.Length==src.w/3&&src.markers>=19)
                reach=new ReachSamples(src,file.data,file.cursor,name.EndsWith("View",StringComparison.Ordinal));
            palette.SetPixelData<byte>(file.data,0,file.cursor);file.cursor+=src.w*src.h*8;
            palette.Apply(false,true);
            tracks=new float[src.markers*3*src.h];
            Buffer.BlockCopy(file.data,file.cursor,tracks,0,tracks.Length*4);file.cursor+=tracks.Length*4;
            int id=0;
            foreach(var c in src.clips){c.id=id++;clips.Add(c.key,c);}
            var shader=Resources.Load<Shader>("CampusActor");
            if(!shader||!shader.isSupported)throw new InvalidOperationException("Actor shader not available on "+SystemInfo.graphicsDeviceType);
            bool variant=name.StartsWith("club-",StringComparison.Ordinal);
            int role=Array.IndexOf(names,variant?name.Substring(5):name);
            groups=new Group[src.meshes.Length];
            for(int i=0;i<groups.Length;i++){
                var section=src.meshes[i];
                var tex=textures.Get(section.key)??extra?.Get(section.key);
                if(!tex)throw new InvalidDataException(name+" missing "+section.key);
                var mat=Geometry.Paint(shader,section,tex,palette,textures);
                mat.enableInstancing=SystemInfo.supportsInstancing;
                mat.SetFloat("_HandPass",name.EndsWith("teacherView",StringComparison.Ordinal)?2:name.EndsWith("studentView",StringComparison.Ordinal)?1:0);
                mat.SetVector("_Anchors",new Vector4(src.hips,src.chest,1f/src.w,1f/src.h));
                mat.SetVector("_Costume",new Vector4(role,src.unit,role<0?0:sleeves[role],src.head));
                if(variant&&role>=0)mat.EnableKeyword("WORKSHOP_CAST");
                if(role>=0){
                    mat.SetVector("_Eye",eye[role]);mat.SetVector("_Hair",hair[role]);
                    mat.SetVector("_HairSky",hairSky[role]);mat.SetVector("_Tone",tone[role]);
                }
                int[] members=string.IsNullOrEmpty(section.label)?null:Array.ConvertAll(section.label.Split(','),int.Parse);
                groups[i]=new Group{mesh=Geometry.Read(file,section,Vector3.zero,format,60),material=mat,members=members};
            }
            groupsByMotion=new int[src.clips.Length][];
            for(int j=0;j<groupsByMotion.Length;j++){
                var enabled=new List<int>(4);
                for(int k=0;k<groups.Length;k++)
                    if(groups[k].members==null||Array.IndexOf(groups[k].members,j)>=0)enabled.Add(k);
                groupsByMotion[j]=enabled.ToArray();
            }
            file.Complete();
        }
        public Motion FindHeld(string prefix,Actor a){
            string key=prefix+a.held;
            if(!string.IsNullOrEmpty(a.dish))return Find(key+":"+a.dish)??Find(key);
            return Find(key);
        }
        public Motion Find(string name){
            return name!=null&&clips.TryGetValue(name,out var result)?result:null;
        }
        Vector3 Marker(int index,int key){
            int j=(index*stream.markers+key)*3;
            return new Vector3(tracks[j],tracks[j+1],tracks[j+2]);
        }
        public Vector3 Mark(float row,int key){
            int first=Mathf.FloorToInt(row);
            if(row<=first||first>=stream.h-1)return Marker(first,key);
            return Vector3.LerpUnclamped(Marker(first,key),Marker(first+1,key),row-first);
        }
        public void Dispose(){
            if(groups!=null)foreach(var g in groups)if(g!=null){Object.Destroy(g.mesh);Object.Destroy(g.material);}
            if(palette)Object.Destroy(palette);
        }
    }

    // Each actor allocates only the renderers that were actually visible in a
    // pose. The mesh, materials, matrices and textures are immutable and shared.
    public sealed class Performer : IDisposable
    {
        public readonly Character rig;
        public readonly GameObject root;
        public Motion current;
        public float phase,row;
        float lowerRow=-1;
        Vector3 follow;
        static readonly int Locomotion=Shader.PropertyToID("_Locomotion");
        public int seen;
        readonly Renderer[] display;
        internal Renderer[] VisibleGroups=>display;
        readonly MaterialPropertyBlock block=new MaterialPropertyBlock();
        static readonly int Spine=Shader.PropertyToID("_Spine"),Axis=Shader.PropertyToID("_Axis");
        static readonly int Play=Shader.PropertyToID("_Play"), Look=Shader.PropertyToID("_Look"), Pivot=Shader.PropertyToID("_Pivot");
        int layer;
        bool firstPerson,adjusted;
        ToolReach toolReach;
        static readonly int padsId=Shader.PropertyToID("_ViewPads"),shapeId=Shader.PropertyToID("_GripHalf"),matrixId=Shader.PropertyToID("_ToGrip");
        Vector4[] fingerPads;
        void HandContact(bool solve){
            int offset=rig.stream.fingers;
            if(offset<1||rig.stream.markers!=offset+29)return;
            if(fingerPads==null)fingerPads=new Vector4[24];
            for(int i=0;i<24;i++){
                var p=rig.Mark(row,offset+i);
                if(solve)p=toolReach.SolveMark(p,i<12?4:5);
                float radius=(i%12>=9?.024f:.022f)*rig.stream.handScale;
                fingerPads[i]=new Vector4(p.x,p.y,p.z,radius);
            }
            block.SetVectorArray(padsId,fingerPads);
            var shape=rig.Mark(row,offset+24);
            block.SetVector(shapeId,new Vector4(shape.x,shape.y,Mathf.Abs(shape.z),Mathf.Sign(shape.z)));
            if(shape.x>.001f){
                var local=Matrix4x4.identity;
                for(int c=0;c<4;c++){
                    Vector3 p=rig.Mark(row,offset+25+c);
                    local.SetColumn(c,new Vector4(p.x,p.y,p.z,c==3?1:0));
                }
                block.SetMatrix(matrixId,local);
            }
        }
        static readonly int PoseSheet=Shader.PropertyToID("_Palette");
        public Performer(Character rig,Transform parent,int layer=0,bool firstPerson=false){
            this.rig=rig;this.layer=layer;this.firstPerson=firstPerson;
            root=new GameObject(rig.stream.name){layer=layer};
            root.transform.SetParent(parent,false);
            display=new Renderer[rig.groups.Length];
        }
        Renderer Show(int k){
            if(display[k])return display[k];
            var p=rig.groups[k];var g=new GameObject(p.mesh.name){layer=layer};
            g.transform.SetParent(root.transform,false);
            g.AddComponent<MeshFilter>().sharedMesh=p.mesh;
            var r=g.AddComponent<MeshRenderer>();
            r.sharedMaterial=p.material;
            r.lightProbeUsage=LightProbeUsage.Off;
            r.reflectionProbeUsage=ReflectionProbeUsage.Off;
            r.shadowCastingMode=firstPerson?ShadowCastingMode.Off:ShadowCastingMode.On;
            r.receiveShadows=true;
            r.motionVectorGenerationMode=MotionVectorGenerationMode.ForceNoMotion;
            return display[k]=r;
        }
        public void SetLayer(int id){
            if(layer==id)return;
            layer=root.layer=id;
            foreach(var renderer in display)if(renderer)renderer.gameObject.layer=layer;
        }
        public void Pose(Motion motion,float at,float yaw=0,float pitch=0,float blink=0,float ink=0,float stretch=0,float lower=-1,Item tool=null){
            if(motion==null)motion=rig.Find("idle")??rig.stream.clips[0];
            if(current!=motion){
                if(current!=null)foreach(int k in rig.groupsByMotion[current.id])display[k].enabled=false;
                foreach(int k in rig.groupsByMotion[motion.id])Show(k).enabled=true;
                current=motion;
            }
            row=motion.Row(at);
            lowerRow=lower;
            follow=lower<0?Vector3.zero:rig.Mark(lower,9)-rig.Mark(row,9);
            bool solve=tool!=null&&rig.reach!=null&&rig.reach.Has(row)&&(lower<0||rig.reach.Has(lower));
            if(adjusted&&!solve)block.Clear();
            adjusted=solve;
            if(solve){
                if(toolReach==null)toolReach=new ToolReach(rig,firstPerson);
                toolReach.Apply(root.transform,tool,row,follow,lower);
                block.SetTexture(PoseSheet,toolReach.palette);
            }
            if(firstPerson)HandContact(solve);
            block.SetVector(Locomotion,new Vector4(follow.x,follow.y,follow.z,lower<0?0:solve?.75f:(lower+.5f)/rig.stream.h));
            var pivot=rig.Mark(row,6);
            block.SetVector(Play,new Vector4(solve?.25f:(row+.5f)/rig.stream.h,blink,ink,stretch));
            if(Mathf.Abs(stretch)>.0001f&&rig.stream.markers>=11){
                block.SetVector(Spine,rig.Mark(row,9));block.SetVector(Axis,rig.Mark(row,10).normalized);
            }
            block.SetVector(Look,new Vector4(Mathf.Sin(-yaw),Mathf.Cos(yaw),Mathf.Sin(-pitch),Mathf.Cos(pitch)));
            block.SetVector(Pivot,new Vector4(pivot.x,pivot.y,pivot.z,0));
            foreach(int k in rig.groupsByMotion[motion.id])display[k].SetPropertyBlock(block);
        }
        static readonly int penShift=Shader.PropertyToID("_PenShift");
        static readonly int slipTurn=Shader.PropertyToID("_SlipTurn");
        public void ProjectChalk(Vector3 target,float angle){
            Vector3 nib=rig.Mark(row,15);
            float co=Mathf.Cos(angle),si=Mathf.Sin(angle);
            var offset=target-new Vector3(co*nib.x+si*nib.z,nib.y,co*nib.z-si*nib.x);
            block.SetVector(penShift,new Vector4(offset.x,offset.y,offset.z,0));
            block.SetVector(slipTurn,new Vector4(-si,co,0,0));
            foreach(int k in rig.groupsByMotion[current.id])display[k].SetPropertyBlock(block);
            block.SetVector(penShift,Vector4.zero);
            block.SetVector(slipTurn,new Vector4(0,1,0,0));
        }
#if UNITY_EDITOR || CAMPUS_TESTS
        MaterialPropertyBlock chalkProbe;
        public Vector3 ReadChalkContact(){
            if(chalkProbe==null)chalkProbe=new MaterialPropertyBlock();
            display[rig.groupsByMotion[current.id][0]].GetPropertyBlock(chalkProbe);
            Vector4 rot=chalkProbe.GetVector(slipTurn);
            Vector3 delta=chalkProbe.GetVector(penShift),nib=rig.Mark(row,15);
            return root.transform.TransformPoint(delta+new Vector3(nib.x*rot.y-nib.z*rot.x,nib.y,nib.x*rot.x+nib.z*rot.y));
        }
#endif
        public void Exam(ExamDesk desk,ExamState data){
            if(current==null||data==null)return;
            if(current.key=="paper"&&data.tip!=null){
                var t=data.tip;
                // The original clip was posed on the lower right pen rest.
                block.SetVector("_PenShift",new Vector4(t.x-.282f,t.y-.888f,-t.z-.5662f,(data.hint>=3&&data.hint<6)?1:0));
                foreach(int k in rig.groupsByMotion[current.id])display[k].SetPropertyBlock(block);
                block.SetVector("_PenShift",Vector4.zero);
            }else if(current.key=="card"&&desk.card){
                block.SetVector("_SlipTurn",new Vector4(Mathf.Sin(desk.turn),Mathf.Cos(desk.turn),0,0));
                foreach(int k in rig.groupsByMotion[current.id])display[k].SetPropertyBlock(block);
                foreach(int k in rig.groupsByMotion[current.id]){
                    if(rig.groups[k].material.mainTexture.name!=desk.cardSurface)continue;
                    block.SetTexture("_MainTex",desk.card);display[k].SetPropertyBlock(block);
                }
                block.Clear();
            }
        }
        public Vector3 Point(int which){
            if(lowerRow>=0&&which<4)return root.transform.TransformPoint(rig.Mark(lowerRow,which));
            var p=rig.Mark(row,which)+follow;
            if(adjusted)p=toolReach.SolveMark(p,which);
            return root.transform.TransformPoint(p);
        }
        public void Dispose(){toolReach?.Dispose();if(!root)return;root.SetActive(false);Object.Destroy(root);}
    }
}
