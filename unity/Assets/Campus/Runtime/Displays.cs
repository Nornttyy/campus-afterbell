using UnityEngine;
using UnityEngine.Video;
using UnityEngine.Rendering;
using System;
using System.IO;
using System.Collections;
using Object=UnityEngine.Object;
namespace AfterBell
{
    [Serializable] class DisplayLayout { public string key;public ScreenPlane[] panels; }
    [Serializable] class DisplaySet { public DisplayLayout[] layouts;public Letter[] chars; }
    [Serializable] class Letter { public string ch;public float w; }
    [Serializable] class ScreenPlane {
        public int id;public float[] bl,br,tl;
        [NonSerialized] public Vector3 origin,right,up,normal;
        [NonSerialized] public MeshRenderer face;
        [NonSerialized] public MaterialPropertyBlock ink;
        [NonSerialized] public LabInk canvas;
        [NonSerialized] public ConsoleState current;
        [NonSerialized] public Texture picture;
        [NonSerialized] public int select=-1;
        [NonSerialized] public float nextUpdate;
        [NonSerialized] public string lastApp;
        [NonSerialized] public bool drawn;
        public void Picture(Mesh standard,Texture tex,int index,Atlas atlas){
            if(drawn){face.GetComponent<MeshFilter>().sharedMesh=standard;drawn=false;}
            if(picture==tex&&select==index)return;
            picture=tex;select=index;
            ink.Clear();ink.SetTexture("_MainTex",tex);
            if(index>=0&&index<7){
                int row=index==2?3:index==3?2:index==4?1:index==5?4:index==6?0:index;
                float left=(index==4||index==6?148:10)/768f;
                ink.SetTexture("_Pick",atlas.Get("pick"+index));
                ink.SetVector("_Tile",new Vector4(left,1-(86+row*82)/432f,768/131f,432/80f));
            }
            face.SetPropertyBlock(ink);
        }
    }

    // One shared video decoder and one atlas for the entire lab. The four games
    // paint directly onto the active monitor meshes with no additional cameras.
    sealed class Displays : IDisposable
    {
        public readonly GameObject root=new GameObject("Classroom displays");
        readonly Atlas atlas=new Atlas();
        readonly PanelHit sample=new PanelHit();
        readonly Playback playback=new Playback();
        Mesh screen;Material display;
        ScreenPlane[] all;
        internal void Mask(int id,System.Collections.Generic.List<Renderer> results){
            foreach(var p in all)if(p.id==id){results.Add(p.face);return;}
        }
        DisplaySet data;
        VideoPlayer video;
        bool requested,broken,prepared;
        double previous,movedAt=-100,prevAt=-1;
        public IEnumerator Load(string level){
            yield return atlas.Load("monitors");
            if(atlas.error!=null)throw new InvalidDataException(atlas.error);
            data=JsonUtility.FromJson<DisplaySet>(Resources.Load<TextAsset>("Displays").text);
            all=Array.Find(data.layouts,x=>x.key==level).panels;
            display=new Material(Resources.Load<Shader>("Display"));
            screen=new Mesh{name="Shared display"};
            screen.vertices=new[]{Vector3.zero,Vector3.right,Vector3.up,new Vector3(1,1,0)};
            screen.colors32=new Color32[]{Color.white,Color.white,Color.white,Color.white};
            screen.uv=new[]{Vector2.zero,Vector2.right,Vector2.up,Vector2.one};
            screen.triangles=new[]{0,1,2,2,1,3};
            screen.RecalculateBounds();screen.UploadMeshData(true);
            foreach(var p in all){
                p.origin=Space3.V(p.bl);p.right=Space3.V(p.br)-p.origin;p.up=Space3.V(p.tl)-p.origin;
                p.normal=Vector3.Cross(p.right,p.up).normalized;
                var go=new GameObject("Computer "+p.id);
                go.transform.SetParent(root.transform,false);
                go.transform.SetPositionAndRotation(p.origin,Quaternion.LookRotation(p.normal,p.up));
                go.transform.localScale=new Vector3(p.right.magnitude,p.up.magnitude,1);
                go.AddComponent<MeshFilter>().sharedMesh=screen;
                p.face=go.AddComponent<MeshRenderer>();p.face.sharedMaterial=display;
                p.face.shadowCastingMode=ShadowCastingMode.Off;p.face.receiveShadows=false;
                p.face.lightProbeUsage=LightProbeUsage.Off;p.face.reflectionProbeUsage=ReflectionProbeUsage.Off;
                p.ink=new MaterialPropertyBlock();
                p.Picture(screen,atlas.Get("desktop"),-1,atlas);
            }
        }
        void OpenMovie(){
            video=root.AddComponent<VideoPlayer>();video.playOnAwake=false;
            video.source=VideoSource.Url;video.renderMode=VideoRenderMode.APIOnly;
            video.audioOutputMode=VideoAudioOutputMode.None;
            video.isLooping=true;video.waitForFirstFrame=true;
            video.errorReceived+=OnError;video.prepareCompleted+=Prepared;
            string url=(Chunk.root??Application.streamingAssetsPath)+"/Campus/replay.mp4";
            video.url=url.Contains("://")?url:new Uri(url).AbsoluteUri;
            video.Prepare();
        }
        void OnError(VideoPlayer player,string error){
            Debug.LogWarning("Cannot play the lab video. No watch credit. "+error);broken=true;
        }
        void Prepared(VideoPlayer player){
            prepared=true;if(requested)player.Play();
        }
        void SampleMedia(bool viewing){
            bool visible=viewing&&(Application.isFocused||Application.isBatchMode);
            bool playing=visible&&video&&prepared&&!broken&&video.isPlaying&&video.texture!=null;
            double t=Time.realtimeSinceStartupAsDouble;
            double pos=playing?video.time:0;
            double delta=pos-previous;
            if(!playing||double.IsInfinity(pos)||double.IsNaN(pos)||pos<0){pos=0;movedAt=-100;}
            else if(prevAt>=0&&delta>.0001&&delta<=t-prevAt+.20)movedAt=t;
            else if(delta<0||delta>t-prevAt+.2)movedAt=-100;
            playback.playing=playing&&t-movedAt<.5;
            playback.visible=visible;playback.mediaTime=(float)pos;previous=pos;prevAt=t;
        }
        public void Apply(World state){
            bool movie=false;int count=0;
            foreach(var p in all)p.current=null;
            if(state.screens!=null)foreach(var c in state.screens){
                if(!c.active)continue;
                if(c.game)count++;
                if(c.app=="valorant")movie=true;
                foreach(var p in all)if(p.id==c.stationId){p.current=c;break;}
            }
            bool local=state.pc?.active==true;
            bool want=movie&&!state.paused&&state.status=="playing"&&state.stage=="class"&&(Application.isFocused||Application.isBatchMode);
            if(requested!=want){
                requested=want;
                if(!broken&&want){if(!video)OpenMovie();else if(prepared)video.Play();}
                else if(video&&video.isPlaying)video.Pause();
            }
            SampleMedia(want&&local&&state.pc.app=="valorant");
            var boot=state.stage=="seating"?atlas.Get("boot"+(Mathf.FloorToInt(state.sceneElapsed*5)%8)):null;
            foreach(var p in all){
                var app=p.id<0?"teacher":boot?"boot":p.current?.app??"desktop";
                if(p.lastApp!=app){p.nextUpdate=-1;p.lastApp=app;}
                switch(app){
                    case "boot":p.Picture(screen,boot,-1,atlas);break;
                    case "desktop":p.Picture(screen,atlas.Get(app),p.current?.selectedApp??-1,atlas);break;
                    case "photoshop":case "unity":p.Picture(screen,atlas.Get(app),-1,atlas);break;
                    case "valorant":
                        if(video&&prepared&&video.texture&&!broken)p.Picture(screen,video.texture,-1,atlas);
                        else p.Picture(screen,atlas.Get("desktop"),3,atlas);
                        break;
                    default:
                        if(state.sceneElapsed<p.nextUpdate)break;
                        if(p.drawn&&!p.face.isVisible&&!(local&&p.id==state.pc.stationId))break;
                        if(p.canvas==null)p.canvas=new LabInk(data.chars);
                        if(!p.drawn){
                            p.face.GetComponent<MeshFilter>().sharedMesh=p.canvas.mesh;
                            p.ink.Clear();p.ink.SetTexture("_MainTex",atlas.Get("type"));p.face.SetPropertyBlock(p.ink);
                            p.drawn=true;p.picture=null;
                        }
                        p.nextUpdate=state.sceneElapsed+(local&&p.id==state.pc.stationId?0:.08f);
                        p.canvas.Paint(app,p.current,count);break;
                }
            }
        }
        public void Read(Ray ray,InputPacket q,World state,ref float limit){
            // The old station collider also contained the keyboard, desk and PC.
            if(q.hit?.kind=="computer"){q.hit=null;limit=4.5f;}
            q.playback=playback;
            if(state.lobby!="student"||state.stage!="class"||state.drawer)return;
            sample.valid=false;
            foreach(var p in all){
                if(p.id<0)continue;
                var dot=Vector3.Dot(ray.direction,p.normal);
                if(Mathf.Abs(dot)<.0001f)continue;
                float t=Vector3.Dot(p.origin-ray.origin,p.normal)/dot;
                if(t<=0||t>limit||t>3.2f)continue;
                var pt=ray.GetPoint(t)-p.origin;
                float u=Vector3.Dot(pt,p.right)/p.right.sqrMagnitude,v=Vector3.Dot(pt,p.up)/p.up.sqrMagnitude;
                if(u<0||u>1||v<0||v>1)continue;
                Vector3 delta=p.origin+.5f*(p.right+p.up)-ray.origin;
                float extent=Mathf.Max(p.up.magnitude/.73f,p.right.magnitude/(Mathf.Max(.2f,q.aspect)*.76f));
                sample.id=p.id;sample.u=u;sample.v=v;sample.valid=true;
                sample.fov=Mathf.Rad2Deg*2*Mathf.Atan2(extent*.5f,delta.magnitude);
                sample.yaw=Mathf.Atan2(delta.x,-delta.z);
                sample.pitch=Mathf.Atan2(-delta.y,Mathf.Sqrt(delta.x*delta.x+delta.z*delta.z));
                q.hit=new Hit("computer",p.id.ToString());limit=t;
            }
            if(sample.valid)q.monitor=sample;
        }
        public void Dispose(){
            if(video){video.prepareCompleted-=Prepared;video.errorReceived-=OnError;video.Stop();}
            if(all!=null)foreach(var p in all)p.canvas?.Dispose();
            if(root){root.SetActive(false);Object.Destroy(root);}if(screen)Object.Destroy(screen);if(display)Object.Destroy(display);
            atlas.Dispose();
        }
    }
}
