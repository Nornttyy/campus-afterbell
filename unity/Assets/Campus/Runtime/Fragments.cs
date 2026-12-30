using System;
using System.Collections.Generic;
using UnityEngine;
using UnityEngine.Rendering;
using Object=UnityEngine.Object;
namespace AfterBell
{
    // Each convex chip has 12 flat faces. A whole classroom submits at
    // most two meshes, one for the free-hand depth pass and one for the room.
    sealed class FragmentBatch:IDisposable
    {
        static readonly Vector3[] normals=new Vector3[12];
        static readonly Vector3[] points=new Vector3[60];
        static FragmentBatch(){
            var vertices=new List<Vector3>();
            float g=(1+Mathf.Sqrt(5))*.5f;
            int n=0;
            for(int i=-1;i<=1;i+=2)for(int j=-1;j<=1;j+=2){
                vertices.Add(new Vector3(i,j,1));vertices.Add(new Vector3(i,j,-1));
                vertices.Add(new Vector3(0,i/g,j*g));vertices.Add(new Vector3(i/g,j*g,0));vertices.Add(new Vector3(i*g,0,j/g));
                normals[n++]=new Vector3(0,i*g,j).normalized;
                normals[n++]=new Vector3(j,0,i*g).normalized;
                normals[n++]=new Vector3(i*g,j,0).normalized;
            }
            for(int f=0;f<12;f++){
                var axis=normals[f];var u=Vector3.Cross(axis,Vector3.up).normalized;var v=Vector3.Cross(axis,u);
                var face=vertices.FindAll(p=>Vector3.Dot(p,axis)>1.35f);
                face.Sort((a,b)=>Mathf.Atan2(Vector3.Dot(a,v),Vector3.Dot(a,u)).CompareTo(Mathf.Atan2(Vector3.Dot(b,v),Vector3.Dot(b,u))));
                for(int k=0;k<5;k++)points[f*5+k]=face[k].normalized;
            }
        }
        readonly GameObject root;
        readonly Mesh mesh;
        readonly List<Vector3> position=new List<Vector3>(960),normal=new List<Vector3>(960);
        readonly List<Color32> colors=new List<Color32>(960);
        readonly int[] indices;
        readonly MeshRenderer renderer;
        public FragmentBatch(Transform parent,Material paint,int max){
            root=new GameObject("Flying fragments");
            root.transform.SetParent(parent,false);
            mesh=new Mesh{name="Fragment pool"};mesh.MarkDynamic();
            root.AddComponent<MeshFilter>().sharedMesh=mesh;
            renderer=root.AddComponent<MeshRenderer>();renderer.sharedMaterial=paint;
            renderer.shadowCastingMode=ShadowCastingMode.Off;renderer.receiveShadows=false;renderer.enabled=false;
            indices=new int[max*12*9];
            for(int i=0;i<max*12;i++)for(int j=0;j<3;j++){
                int p=i*9+j*3;indices[p]=i*5;indices[p+1]=i*5+j+1;indices[p+2]=i*5+j+2;
            }
        }
        public void Start(){position.Clear();normal.Clear();colors.Clear();}
        public void Add(Vector3 center,Quaternion q,Vector3 radius,Color32 c){
            for(int f=0;f<12;f++){
                var face=q*normals[f];
                for(int k=0;k<5;k++){
                    position.Add(center+q*Vector3.Scale(radius,points[f*5+k]));
                    normal.Add(face);colors.Add(c);
                }
            }
        }
        public void Finish(int layer){
            root.layer=layer;renderer.enabled=position.Count>0;
            if(!renderer.enabled)return;
            mesh.Clear(false);mesh.SetVertices(position);mesh.SetNormals(normal);mesh.SetColors(colors);
            mesh.SetIndices(indices,0,position.Count/5*9,MeshTopology.Triangles,0,true);
        }
        public void Dispose(){Object.Destroy(mesh);Object.Destroy(root);}
    }

    sealed class Fragments:IDisposable
    {
        readonly struct Source
        {
            public readonly string food;
            public readonly float next,angle;
            public readonly int frame;
            public Source(string kind,float t,float a,int f){food=kind;next=t;angle=a;frame=f;}
        }
        struct Particle {public Vector3 v,p,size;public float spin,phase,born;public bool local;public Color32 tint;}
        readonly Particle[] bits=new Particle[320];
        readonly Dictionary<int,Source> active=new Dictionary<int,Source>();
        readonly System.Random random=new System.Random(172841);
        readonly FragmentBatch local,scene;
        readonly Material material;
        readonly FirstPerson fp;
        readonly Transform cam;
        readonly Company cast;
        public int count{get;private set;}
        int serial;
        float time;
        float Unit()=>(float)random.NextDouble();
        public static Color32 RGB(int v,byte emissive=0)=>new Color32((byte)(v>>16),(byte)(v>>8),(byte)v,emissive);
        static readonly Dictionary<string,int[]> foodColors=new Dictionary<string,int[]>{
            {"drink",new[]{0x411e0c,0x633016,0x32190f}},{"chips",new[]{0xf9bc43,0xe3962a,0xffdc79}},
            {"snack",new[]{0xab4218,0xe57626,0xf29a39}},{"noodles",new[]{0xf4bd60,0xffdd8a,0xca8130}},
            {"banana",new[]{0xffe097,0xf6c350,0xffecbc}},{"burger",new[]{0xc57630,0xf4b950,0x834424}},
            {"lunch",new[]{0xeeb36b,0xffedcb,0xa85226}},{"hotpotBite",new[]{0xa33414,0xda601d,0xed8c38}}
        };
        public Fragments(Camera camera,FirstPerson first,Company everyone){
            fp=first;cam=camera.transform;cast=everyone;
            material=new Material(Resources.Load<Shader>("Fragments"));
            scene=new FragmentBatch(null,material,350);
            local=new FragmentBatch(fp.root.transform,material,320);
        }
        public void Reset(){
            active.Clear();count=0;serial=0;time=0;
            local.Start();local.Finish(0);scene.Start();scene.Finish(0);
        }
        void Emit(Actor a,bool own){
            if(!a.eating||a.still||a.stun>0||a.Teacher||string.IsNullOrEmpty(a.held)||(a.captivity!=""&&a.captivity!=null&&a.captivity!="free"))return;
            if(!foodColors.TryGetValue(a.held,out var palette))return;
            Performer rig=null;
            if(own)rig=fp.hands;else cast.people.TryGetValue(a.id,out rig);
            if(rig==null||!rig.root.activeInHierarchy)return;
            float next=time,angle;
            if(active.TryGetValue(a.id,out var src)&&src.frame==serial-1&&src.food==a.held){
                next=src.next;angle=src.angle;
                if(next<time-.18f)next=time;
            }else angle=Unit()*Mathf.PI*2;
            Vector3 p=rig.Point(8);
            if((p-rig.root.transform.position).sqrMagnitude<.00001f)return;
            var anchor=fp.root.transform;
            if(own)p=anchor.InverseTransformPoint(p);
            while(next<=time&&count<bits.Length){
                float radius=(own?.0039f:.006f)*(1+.76f*Unit());
                angle+=2.4f+(Unit()-.5f)*.94f;
                Vector3 v=(cam.right*Mathf.Cos(angle)+cam.up*Mathf.Sin(angle))*(own?.218f:.42f)*(.82f+.5f*Unit())-cam.forward*(own?.14f:.17f)*(.7f+Unit()*.6f);
                bits[count++]=new Particle{born=next,v=own?anchor.InverseTransformDirection(v):v,p=p,local=own,spin=(Unit()-.5f)*26,phase=Unit()*6.28f,
                    tint=RGB(palette[random.Next(3)]),size=(a.held=="drink"?new Vector3(.88f,1.19f,.93f):new Vector3(1.3f,.48f+Unit()*.36f,.89f))*radius};
                next+=.062f*(.78f+.44f*Unit());
            }
            active[a.id]=new Source(a.held,next,angle,serial);
        }
        public void Sync(World w){
            if(w.stage!="class"||w.status!="playing"||w.sceneElapsed<time){Reset();if(w.stage!="class"||w.status!="playing")return;}
            if(w.paused)return;
            time=w.sceneElapsed;serial++;
            local.Start();scene.Start();
            if(w.slot>=0&&w.role=="student")Emit(w.player,true);
            foreach(var a in w.actors)Emit(a,false);
            for(int i=0;i<count;){
                var p=bits[i];float age=time-p.born;
                if(age>=.299999f){bits[i]=bits[--count];continue;}
                Quaternion q=Quaternion.AngleAxis((p.phase+age*p.spin)*Mathf.Rad2Deg,Vector3.right)
                   *Quaternion.AngleAxis(p.phase*.7f*Mathf.Rad2Deg,Vector3.up)*Quaternion.AngleAxis(age*p.spin*.81f*Mathf.Rad2Deg,Vector3.back);
                (p.local?local:scene).Add(p.p+age*p.v,q,p.size*Mathf.Min(1,(.30f-age)/.135f),p.tint);i++;
            }
        }
        public void Powder(Vector3 p,float a,float scale){
            if(a>=.42f)return;
            for(int j=0;j<5;j++){
                float angle=j*2.39996f,dist=a*(.21f+j*.035f);
                var offset=new Vector3(Mathf.Cos(angle)*dist,.015f+a*(.22f+j*.025f)-a*a*.8f,-Mathf.Sin(angle)*dist);
                scene.Add(p+scale*offset,Quaternion.Euler(57.3f*(3*a+j),-57.3f*(5*a+j),0),Vector3.one*(scale*.009f),RGB(0xfffcee,255));
            }
        }
        public void Finish(){local.Finish(fp.layer);scene.Finish(0);}
        public void Dispose(){scene.Dispose();local.Dispose();Object.Destroy(material);}
    }
}
