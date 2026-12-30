using UnityEngine;
using System;
using System.IO;
using System.Collections;
using System.Collections.Generic;
using System.Diagnostics;
using Debug=UnityEngine.Debug;

namespace AfterBell
{
    public sealed partial class CampusGame : MonoBehaviour
    {
        public Rules rules;
        World state;
        Camera view;
        Focus focus;
        Sun lighting;
        [HideInInspector] public AudioClip[] eventSounds;
        Foley foley;
        LocalLibrary radio;
        Fragments fragments;
        Effects effects;
        Portrait cut;
        Spells spells;
        Stage stage;
        Company cast;
        FirstPerson fp;
        Inventory inventory;
        Displays displays;
        ExamDesk examDesk;
        readonly Atlas shared=new Atlas();
        string fault;
        bool loading,testing,inMenu=true;
        Font font;
        static float Aspect=>Screen.width/(float)Math.Max(1,Screen.height);
        public static string Argument(string name){
            var args=Environment.GetCommandLineArgs();
            int i=Array.IndexOf(args,name);
            return i<0||i+1>=args.Length?null:args[i+1];
        }
        void Awake(){
            Application.runInBackground=true;
            Application.targetFrameRate=120;
            QualitySettings.vSyncCount=0;
            QualitySettings.antiAliasing=4;
            Screen.sleepTimeout=SleepTimeout.NeverSleep;
            view=new GameObject("Campus camera").AddComponent<Camera>();
            view.tag="MainCamera";
            view.gameObject.AddComponent<AudioListener>();
            view.nearClipPlane=.028f;view.farClipPlane=235;
            view.clearFlags=CameraClearFlags.SolidColor;
            view.allowHDR=false;
            view.allowMSAA=true;
            view.backgroundColor=new Color(.14f,.29f,.34f);
            view.renderingPath=RenderingPath.Forward;
            lighting=new Sun(view);focus=new Focus(view);
            font=Resources.Load<Font>("CampusFont");
            try{
                foley=new Foley(eventSounds);rules=new Rules();radio=new LocalLibrary(rules.catalog.tracks);
                notes=Resources.Load<Font>("CampusNotes");paper=Resources.Load<Font>("CampusPaper");
                BootControls();LoadPrefs();Debug.Log("Campus simulation active. "+rules.catalog.maps.Length+" maps, "+rules.catalog.tuning.Length+" numeric fields.");
            }catch(Exception e){Fail(e);return;}
#if UNITY_EDITOR || CAMPUS_TESTS
            string path=Argument("-campusQA");
#if (UNITY_EDITOR || !UNITY_WEBGL) && CAMPUS_TESTS
            string roomTest=Argument("-campusNetQA");
            if(!string.IsNullOrEmpty(roomTest)){testing=true;StartCoroutine(Safe(TestRoom(roomTest)));return;}
#endif
            if(!string.IsNullOrEmpty(path)){testing=true;StartCoroutine(Safe(Review(path)));return;}
#endif
            Set(Page.Main);
        }
        void Fail(Exception ex){
            Chunk.EndLoad();fault=ex.Message;Debug.LogException(ex);
            Cursor.lockState=CursorLockMode.None;Cursor.visible=true;
            if(testing)Application.Quit(2);
        }
        IEnumerator Safe(IEnumerator action){
            var calls=new Stack<IEnumerator>();calls.Push(action);
            while(calls.Count!=0){
                var current=calls.Peek();bool more;
                try{more=current.MoveNext();}catch(Exception ex){Fail(ex);yield break;}
                if(!more){calls.Pop();continue;}
                if(current.Current is IEnumerator next){calls.Push(next);continue;}
                yield return current.Current;
            }
        }
        void StartGame(InputPacket options){
            foley.Clear();inMenu=false;pending=null;ClearControls();
            options.boot=true;options.dt=0;options.aspect=Aspect;
            try{state=rules.Step(options);StartCoroutine(Safe(Enter()));}catch(Exception ex){Fail(ex);}
        }
        IEnumerator Enter(){
            focus.Clear();loading=true;loadMark=0;radio.Stop();cut?.Reset();spells?.Reset();
            examDesk?.Dispose();examDesk=null;
            displays?.Dispose();displays=null;
            if(stage!=null){stage.Dispose();stage=null;yield return null;}
            Chunk.Prefetch(state,!shared.ready,cast==null,fp==null,inventory==null,cast==null||!cast.readyClub,spells==null,cut==null);
            stage=new Stage(state.level,rules);
            yield return stage.Load(state,shared);
            if(stage.error!=null)throw new InvalidDataException(stage.error);
            if(state.map=="exam"){examDesk=new ExamDesk();yield return examDesk.Load();}
            if(state.map=="computer"){displays=new Displays();yield return displays.Load(state.level);}
            lighting.Setup(stage.head);loadMark=.03f;
            if(cast==null){cast=new Company();yield return cast.Load();}else cast.Reset();
            loadMark=.22f;
            cast.lesson=stage.lesson;
            if(fp==null){fp=new FirstPerson(view);yield return fp.Load(cast.wardrobe);}
            fp.lesson=stage.lesson;
            if(!string.IsNullOrEmpty(state.workshop?.kit)){
                yield return cast.LoadWorkshop();yield return fp.LoadWorkshop(cast);
                if(spells==null){spells=new Spells(view);yield return spells.Load();}
                if(cut==null){cut=new Portrait(view,fp,cast);yield return cut.Load();}
            }
            loadMark=.28f;
            if(inventory==null){inventory=new Inventory();yield return inventory.Load(cast.wardrobe);}else inventory.Clear();
            if(fragments==null)fragments=new Fragments(view,fp,cast);else fragments.Reset();
            if(effects==null)effects=new Effects(view,cast,fp,fragments);else effects.Reset();
            Chunk.EndLoad();loadMark=.36f;
            ApplyFrame(0);
            loading=false;
            if(!testing&&!inMenu){Lock(page==Page.Play);CheckRound();}
        }
        void Update(){
            try{Tick();}catch(Exception ex){Fail(ex);}
        }
        void Advance(InputPacket input){
            float limit=4.5f;var ray=new Ray(view.transform.position,view.transform.forward);
            input.hit=stage.Aim(ray,state,ref limit);
            displays?.Read(ray,input,state,ref limit);
            input.hit=inventory.Aim(ray,ref limit)??input.hit;
            input.hit=examDesk?.Aim(ray,state)??input.hit;
            state=rules.Step(input);
            if(state.level!=stage.key||!cast.readyClub&&!string.IsNullOrEmpty(state.workshop?.kit)){StartCoroutine(Safe(Enter()));return;}
            ApplyFrame(input.dt);
        }
        void ApplyFrame(float dt){
            displays?.Apply(state);
            foley.Sync(state);
            radio.Update(state.pa,!testing,prefs.volume,prefs.mute);
            var cam=state.cam;
            view.transform.SetPositionAndRotation(cam.Position,cam.Rotation);view.fieldOfView=cam.fov;
            lighting.Sync(state);stage.Sync(state,dt);cast.Sync(state,dt);inventory.Sync(state,stage);examDesk?.Apply(state,stage,cast);fp.Sync(state,dt,examDesk);
            stage.grounding.Finish(state,cast,fp);
            if(!state.paused){fragments.Sync(state);effects.Sync(state);fragments.Finish();}
            spells?.Apply(state);
            lighting.Shadows(stage,cast,inventory,fp);
            inventory.Monitor(state,view,cast,fp);
            focus.Update(state,stage,inventory,cast,fp,displays);
            cut?.Update(state,!prefs.motion,dt);
        }
        void OnGUI(){
            if(testing)return;
            DrawUI();
        }
#if UNITY_EDITOR || CAMPUS_TESTS
        IEnumerator Review(string path){
            Directory.CreateDirectory(path);
            string[] maps=(Argument("-maps")??"classroom").Split(',');
            string role=Argument("-role")??"student";
            foreach(string name in maps){
                string[] pair=name.Split('-');
                var boot=new InputPacket{boot=true,map=pair[0],role=role,quick=Argument("-lobby")==null,seed=pair.Length<2?73:int.Parse(pair[1]),aspect=16f/9,character=Argument("-face")??"boy",workshop=Argument("-club")!=null};
                state=rules.Step(boot);
                yield return Enter();
                for(int f=0;f<4;f++){Advance(new InputPacket{dt=1/60f,aspect=16f/9});yield return null;}
                if(Argument("-settle")!=null){
                    for(int i=0;i<45;i++){
                        Advance(new InputPacket{dt=1f/30,aspect=16f/9});
                        if(i%10==9)yield return null;
                    }
                }
                File.WriteAllText(Path.Combine(path,name+".json"),rules.lastResult);
                SaveFrame(Path.Combine(path,name+"-start.png"));
                string furniture=Argument("-furniture");
                if(furniture!=null)RecordFurniture(path,name,furniture);
                if(Argument("-measure")!=null)MeasurePose(path,name);
                if(Argument("-windows")!=null)TestGlazing(path,name);
                if(name=="bus"&&Argument("-roadTest")!=null)RouteTest(path);
                var palmPath=Argument("-palmTest");
                if(!string.IsNullOrEmpty(palmPath))yield return PalmTest(path,palmPath);
                if(Argument("-writingTest")!=null)yield return WritingTest(path,name);
                if(Argument("-boardTest")!=null)yield return LessonTest(path,name);
                if(Argument("-torchTest")!=null)yield return BeamTest(path,name);
                if(Argument("-film")!=null)yield return Capture(path,name);
                if(Argument("-skillTest")!=null&&spells!=null)yield return TestSpells(path,name);
                if(Argument("-cutTest")!=null&&cut!=null)yield return CutTest(path,name);
                if(Argument("-examTest")!=null&&examDesk!=null)yield return ExamTest(path,name);
                if(Argument("-lab")!=null&&displays!=null)yield return LabTest(path,name);
                if(Argument("-air")!=null)yield return AirTest(path,name);
                if(Argument("-focus")!=null)yield return CheckFocus(path,name);
                if(Argument("-actions")!=null)yield return Trial(path,name);
#if UNITY_EDITOR || CAMPUS_TESTS
                if(Argument("-handleTest")!=null)yield return TestHandles(path);
                if(Argument("-bowlTest")!=null)yield return CheckBowl(path,name);
                if(Argument("-storage")!=null)yield return StorageTest(path,name);
                if(Argument("-travel")!=null)yield return LiftTest(path,name);
#endif
                if(Argument("-fixtures")!=null)yield return FixtureTest(path,name,Argument("-fixtures"));
                fp.Hide();
                if(pair[0]=="classroom"){
                    view.transform.position=Space3.P(1.15f,1.54f,-6.88f);view.transform.LookAt(Space3.P(0,1.2f,5));view.fieldOfView=62;
                    SaveFrame(Path.Combine(path,name+"-reverse.png"));
                    if(Argument("-cover")!=null)yield return Cover(path);
                    if(Argument("-stride")!=null)yield return MotionTest(path);
                }
                Debug.Log("QA rendered "+state.level);yield return null;
            }
            Debug.Log("QA complete");Application.Quit(0);
        }
        void SaveFrame(string path,int width=1280,int height=720){
            RenderTexture target=RenderTexture.GetTemporary(width,height,24,RenderTextureFormat.ARGB32,RenderTextureReadWrite.Default,4);
            var prev=RenderTexture.active;
            view.targetTexture=target;view.aspect=width/(float)height;view.Render();fp?.Draw(target);
            RenderTexture.active=target;
            var image=new Texture2D(width,height,TextureFormat.RGB24,false);
            image.ReadPixels(new Rect(0,0,width,height),0,0);image.Apply(false);
            File.WriteAllBytes(path,path.EndsWith(".jpg",StringComparison.Ordinal)?image.EncodeToJPG(96):image.EncodeToPNG());
            Destroy(image);view.targetTexture=null;view.ResetAspect();RenderTexture.active=prev;RenderTexture.ReleaseTemporary(target);
        }
#endif
        void OnDestroy(){lighting?.Dispose();focus?.Dispose();radio?.Dispose();spells?.Dispose();cut?.Dispose();examDesk?.Dispose();displays?.Dispose();CancelRoom();if(flash)Destroy(flash);effects?.Dispose();fragments?.Dispose();foley?.Dispose();inventory?.Dispose();fp?.Dispose();cast?.Dispose();stage?.Dispose();shared.Dispose();rules?.Dispose();}
    }
}
