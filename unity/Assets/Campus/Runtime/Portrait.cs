using System;
using System.IO;
using System.Collections;
using UnityEngine;
using UnityEngine.Rendering;
using Object=UnityEngine.Object;

namespace AfterBell
{
    // Separate foreground layer: the camera never leaves the player and this
    // actor never participates in selection, shadows, CCTV or the simulation.
    public sealed class Portrait : IDisposable
    {
        const int Layer=26;
        readonly Atlas art=new Atlas();
        readonly Company cast;
        readonly Camera lens,view;
        readonly FirstPerson fp;
        readonly Material ink;
        readonly Mesh quad;
        readonly CommandBuffer paint;
        static readonly int Studio=Shader.PropertyToID("_InkStudio");
        Camera output;
        Performer speaker;
        RenderTexture bust;
        Vector4 rim;
        bool playing,wasStill;
        float stamp=-1,age;
        string kit;
        public bool Active=>playing;
        public Portrait(Camera view,FirstPerson fp,Company cast){
            this.view=view;this.fp=fp;this.cast=cast;
            lens=new GameObject("Workshop portrait").AddComponent<Camera>();
            lens.enabled=false;lens.clearFlags=CameraClearFlags.SolidColor;lens.backgroundColor=Color.clear;
            lens.cullingMask=1<<Layer;lens.fieldOfView=31;lens.aspect=1;
            lens.nearClipPlane=.05f;lens.farClipPlane=10;lens.allowHDR=false;
            lens.useOcclusionCulling=false;lens.allowMSAA=true;lens.renderingPath=RenderingPath.Forward;
            ink=new Material(Resources.Load<Shader>("Cut"));
            quad=new Mesh{name="Full screen ink"};
            quad.vertices=new[]{new Vector3(-1,-1,0),new Vector3(3,-1,0),new Vector3(-1,3,0)};
            quad.triangles=new[]{0,1,2};
            paint=new CommandBuffer{name="Workshop ink"};
            paint.DrawMesh(quad,Matrix4x4.identity,ink,0,0);
        }
        public IEnumerator Load(){
            yield return art.Load("cut");
            if(art.error!=null)throw new InvalidDataException(art.error);
            foreach(Texture2D t in art.textures.Values)t.wrapMode=TextureWrapMode.Clamp;
        }
        public void Reset(){
            End();stamp=-1;
        }
        void End(){
            playing=false;
            if(output)output.RemoveCommandBuffer(CameraEvent.AfterEverything,paint);
            output=null;
        }
        static Color RGB(int hex)=>new Color32((byte)(hex>>16),(byte)(hex>>8),(byte)hex,255);
        void Start(string which){
            age=0;playing=true;
            if(kit==which)return;
            kit=which;
            speaker?.Dispose();
            speaker=new Performer(cast.models["club-"+kit],null,Layer,true);
            speaker.root.SetActive(false);
            ink.SetTexture("_Plate",art.Get("cut-"+kit+"-plate"));
            ink.SetTexture("_Title",art.Get("cut-"+kit+"-title"));
            int glow,border;
            switch(kit){
                case "boy":glow=0xf01738;border=0xffb188;break;
                case "glasses":glow=0x6749ff;border=0x71edff;break;
                case "ponytail":glow=0x008e87;border=0x84ffcf;break;
                case "girl":glow=0xd31c70;border=0xffc1de;break;
                default:glow=0xbe2711;border=0xffca5f;break;
            }
            rim=RGB(glow).linear;
            ink.SetVector("_Edge",(Vector4)RGB(border));
        }
        static float Smooth(float a,float b,float x)=>Mathf.SmoothStep(0,1,Mathf.InverseLerp(a,b,x));
        public void Update(World s,bool reduced,float dt){
            if(s.paused||s.status!="playing"||s.workshop==null||string.IsNullOrEmpty(s.workshop.kit)){
                if(playing)End();
                return;
            }
            age+=dt;
            if(s.effects!=null)foreach(var e in s.effects){
                if(e.type!="workshop-ultimate"||e.kit!=s.workshop.kit||e.at<=stamp||s.elapsed-e.at>1.25f)continue;
                stamp=e.at;
                if(cast.models.ContainsKey("club-"+e.kit))Start(e.kit);
            }
            if(!playing)return;
            float t=age/(reduced?.92f:1.42f);
            if(t>=1||kit!=s.workshop.kit){End();return;}
            int side=Mathf.Clamp(Mathf.RoundToInt(Screen.height*.62f),320,768);
            bool resize=!bust||bust.width!=side||!bust.IsCreated();
            if(resize){
                lens.targetTexture=null;
                if(bust){bust.Release();Object.Destroy(bust);}
                var descriptor=new RenderTextureDescriptor(side,side,RenderTextureFormat.ARGB32,24){msaaSamples=2,sRGB=true};
                descriptor.msaaSamples=Mathf.Max(1,SystemInfo.GetRenderTextureSupportedMSAASampleCount(descriptor));
                bust=new RenderTexture(descriptor){name="Cut portrait",wrapMode=TextureWrapMode.Clamp};
                lens.targetTexture=bust;
                ink.SetTexture("_Portrait",bust);
            }
            ink.SetVector("_Cue",new Vector4((float)Screen.width/Mathf.Max(1,Screen.height),t,reduced?1:0,1f/side));
            var camera=fp.overlay.enabled?fp.overlay:view;
            if(camera!=output){
                if(output)output.RemoveCommandBuffer(CameraEvent.AfterEverything,paint);
                output=camera;output.AddCommandBuffer(CameraEvent.AfterEverything,paint);
            }
            // Still mode can fade the same texture without redrawing the bust.
            if(!resize&&reduced&&wasStill&&age>0)return;
            wasStill=reduced;
            Draw(reduced?.48f:t);
        }
        void Draw(float u){
            float v=1-Smooth(.025f,.36f,u),turn=1-v*v,ease=Smooth(.08f,.86f,u);
            bool teacher=kit=="teacher";
            float yaw=(kit=="girl"?-1:1)*(-.48f+.78f*turn-.13f*ease);
            speaker.root.transform.SetPositionAndRotation(Vector3.zero,Space3.Y(yaw));
            speaker.Pose(speaker.rig.Find("idle"),u*1.4f,-yaw*(teacher?.48f:.45f),.12f*(1-turn)-.025f);
            float y=teacher?2.06f:kit=="glasses"?1.408f:1.354f;
            float span=(teacher?1.23f:kit=="glasses"?1.12f:1.02f)*(.99f+.19f*(1-turn)-.03f*ease);
            var eye=Space3.P(.15f*(1-turn),y-.075f,span/(2*Mathf.Tan(15.5f*Mathf.Deg2Rad)));
            var rotation=Quaternion.LookRotation(new Vector3(0,y,0)-eye)*Quaternion.AngleAxis((.048f+.045f*(1-turn))*Mathf.Rad2Deg,Vector3.forward);
            lens.transform.SetPositionAndRotation(eye,rotation);
            try{
                speaker.root.SetActive(true);Shader.SetGlobalVector(Studio,rim);lens.Render();
            }finally{
                Shader.SetGlobalVector(Studio,Vector4.zero);speaker.root.SetActive(false);
            }
        }
        public void Dispose(){
            End();speaker?.Dispose();art.Dispose();paint.Release();
            if(lens){lens.targetTexture=null;Object.Destroy(lens.gameObject);}
            if(bust){bust.Release();Object.Destroy(bust);}
            Object.Destroy(ink);Object.Destroy(quad);
        }
    }

#if UNITY_EDITOR || CAMPUS_TESTS
    public sealed partial class CampusGame
    {
        IEnumerator CutTest(string path,string name){
            var club=state.workshop;var original=club.kit;var events=state.effects;
            foreach(string kit in Character.names){
                club.kit=kit;
                cut.Reset();state.effects=new[]{new Effect{type="workshop-ultimate",kit=kit,at=state.elapsed}};
                cut.Update(state,false,0);yield return null;
                cut.Update(state,false,.61f);
                if(!cut.Active)throw new InvalidDataException("Missed ultimate "+kit);
                SaveFrame(Path.Combine(path,name+"-ultimate-"+kit+".png"));
                cut.Update(state,false,.82f);
                if(cut.Active)throw new InvalidDataException("Replayed ultimate "+kit);
            }
            cut.Reset();club.kit=original;state.effects=events;
        }
    }
#endif
}
