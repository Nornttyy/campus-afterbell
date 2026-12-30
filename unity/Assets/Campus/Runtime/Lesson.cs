using UnityEngine;
using UnityEngine.Rendering;
using System;
using System.IO;
using System.IO.Compression;
using System.Collections;
using Object=UnityEngine.Object;

namespace AfterBell
{
    // The simulation uses the teacher's logical position for reach, light,
    // collision and interaction. Only the visible body steps up to write.
    public sealed class Lesson : IDisposable
    {
        [Serializable] sealed class Plane {
            public string key;public float left,right,top,bottom,z;
        }
        [Serializable] sealed class Index {public Plane[] boards;}
        static Plane[] boards;
        static Texture2D paper;
        Plane surface;
        Mesh mesh;
        Material paint;
        MeshRenderer strokes;
        public bool Active=>surface!=null;
        public void Align(Actor t,ref Vector3 origin,ref Quaternion orientation){
            if(surface==null||!t.Teacher||!t.writing||t.sit||t.carrying||t.phase=="stunned")return;
            bool front=Mathf.Cos(t.yaw)<0;
            origin.x=Mathf.Clamp(t.x,surface.left+.38f,surface.right-.38f);
            origin.z=-(surface.z+(front?.623f:-.623f));
            orientation=Space3.Y(front?Mathf.PI:0);
        }
        // Mirrors the user project's first-person alignment. The scene actor
        // writes short strokes. In the hand camera each line also travels across
        // the ink strip as the teacher's ten-second interaction progresses.
        public Vector3 SightLine(World s,Performer hand,bool workshop){
            var b=surface;var actor=s.player;
            float direction=Mathf.Cos(actor.yaw)<0?-1:1;
            var anchor=Space3.P(Mathf.Clamp(actor.x,b.left+.38f,b.right-.38f),actor.y,b.z-direction*.623f);
            Vector3 nib=hand.rig.Mark(hand.row,16);
            nib.y+=Mathf.Clamp(1.848f,b.bottom-actor.y+.08f,b.top-actor.y-.08f)-1.848f;
            Vector3 eye=s.cam.Position;
            Vector3 ray=anchor+nib*direction-eye;
            // Mirror X and Z only when writing towards decreasing web Z.
            ray.y=actor.y+nib.y-eye.y;
            if(!workshop){
                float line=actor.progress*4f;
                float phase=line-Mathf.Floor(line);
                float across=Mathf.SmoothStep(0,1,phase/.82f)-Mathf.SmoothStep(0,1,(phase-.82f)/.18f);
                float x=eye.x+ray.x+Mathf.Sign(ray.z)*(.014f+.67f*across);
                float y=b.top-.38f-.117f*(1f-Mathf.Cos(line*(2*Mathf.PI)))+.045f*Mathf.Sin(line*(12*Mathf.PI));
                ray.x=Mathf.Clamp(x,b.left+.03f,b.right-.03f)-eye.x;
                ray.y=Mathf.Clamp(y,b.bottom+.08f,b.top-.04f)-eye.y;
            }
            return eye+Vector3.ClampMagnitude(ray,workshop?.66f:.78f);
        }
        public IEnumerator Enter(Stage stage){
            if(boards==null)boards=JsonUtility.FromJson<Index>(Resources.Load<TextAsset>("Boards").text).boards;
            surface=Array.Find(boards,b=>b.key==stage.key);
            if(surface==null)yield break;
            if(!paper){
                const int width=3072,height=1280;
                var raw=new byte[width*height*2];
                var source=Resources.Load<TextAsset>("ChalkInk");
                using(var stream=new GZipStream(new MemoryStream(source.bytes,false),CompressionMode.Decompress)){
                    double last=Time.realtimeSinceStartupAsDouble;
                    for(int i=0;i<raw.Length;){
                        int size=stream.Read(raw,i,Math.Min(raw.Length-i,256*1024));
                        if(size==0)throw new InvalidDataException("Truncated writing atlas");
                        i+=size;
                        if(Time.realtimeSinceStartupAsDouble-last>.007){yield return null;last=Time.realtimeSinceStartupAsDouble;}
                    }
                }
                var tex=new Texture2D(width,height,TextureFormat.RG16,true,true){
                    name="Twelve chalk lessons",wrapMode=TextureWrapMode.Clamp,filterMode=FilterMode.Trilinear,anisoLevel=4
                };
                tex.SetPixelData<byte>(raw,0);tex.Apply(true,true);
                paper=tex;
            }
            var g=new GameObject("Chalk strokes");
            g.transform.SetParent(stage.root.transform,false);
            var b=surface;
            float z=-b.z;
            mesh=new Mesh{name="Board writing"};
            mesh.vertices=new[]{new Vector3(b.left,b.bottom,z),new Vector3(b.left,b.top,z),
                                new Vector3(b.right,b.top,z),new Vector3(b.right,b.bottom,z)};
            // The source byte array begins at the top-left of the first lesson.
            mesh.uv=new[]{new Vector2(0,1),new Vector2(0,0),new Vector2(1,0),new Vector2(1,1)};
            mesh.triangles=new[]{0,1,2,0,2,3};
            mesh.UploadMeshData(true);
            g.AddComponent<MeshFilter>().sharedMesh=mesh;
            paint=new Material(Resources.Load<Shader>("Lessons")){mainTexture=paper};
            strokes=g.AddComponent<MeshRenderer>();strokes.shadowCastingMode=ShadowCastingMode.Off;
            strokes.sharedMaterial=paint;strokes.enabled=false;
        }
        public void Sync(World w){
            if(!strokes)return;
            int index=Mathf.Clamp(w.boardLesson,0,11);
            strokes.enabled=w.boardOpacity>.0001f&&w.boardAmount>.0001f;
            if(strokes.enabled)paint.SetVector("_Progress",new Vector4(index%3,index/3,w.boardAmount,w.boardOpacity));
        }
        public void Dispose(){if(mesh)Object.Destroy(mesh);if(paint)Object.Destroy(paint);}
    }
}
