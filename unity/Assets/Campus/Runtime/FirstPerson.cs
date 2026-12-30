using System;
using System.IO;
using System.Collections;
using UnityEngine;
using UnityEngine.Rendering;
using Object=UnityEngine.Object;
namespace AfterBell
{
    // Preserve the source's two depth policies. A resting hand is hidden by
    // the desk, a freely held prop can't be clipped by a nearby partition.
    // The second camera sees only the hand layer. The world and shadow
    // casters don't issue a second set of draw calls.
    public sealed class FirstPerson : IDisposable
    {
        public const int HandLayer=25;
        public readonly GameObject root=new GameObject("First-person rig");
        public readonly Camera overlay;
        readonly Camera main;
        
        readonly Character student=new Character(),teacher=new Character();
        readonly int mainMask;
        public Performer hands;
        public string clip;
        public Lesson lesson;
        public int layer;

        bool drawer;
        readonly Transform thisTransform;
        public FirstPerson(Camera main){
            this.main=main;mainMask=main.cullingMask;
            main.cullingMask&=~(1<<HandLayer);
            thisTransform=root.transform;
            overlay=new GameObject("Hand pass").AddComponent<Camera>();
            overlay.transform.SetParent(main.transform,false);
            overlay.clearFlags=CameraClearFlags.Depth;
            overlay.depth=main.depth+1;
            overlay.cullingMask=1<<HandLayer;
            overlay.renderingPath=RenderingPath.Forward;
            overlay.nearClipPlane=.012f;overlay.farClipPlane=12;
            overlay.allowHDR=false;overlay.allowMSAA=true;overlay.useOcclusionCulling=false;
            overlay.enabled=false;
        }
        public IEnumerator Load(Atlas atlas){
            yield return student.Read("studentView",atlas);
            yield return teacher.Read("teacherView",atlas);
        }
        Character clubStudent,clubTeacher;
        public IEnumerator LoadWorkshop(Company group){
            if(clubTeacher!=null)yield break;
            clubStudent=new Character();yield return clubStudent.Read("club-studentView",group.wardrobe,group.club);
            clubTeacher=new Character();yield return clubTeacher.Read("club-teacherView",group.wardrobe,group.club);
        }
        public void Hide(){
            overlay.enabled=false;root.SetActive(false);clip="";
        }
        Motion Pick(World s,Actor p,Character model,bool adult){
            bool torch=s.map=="night"||s.map=="dorm";
            string key;
            if(p.stun>0||p.captivity=="stunned")key="stunned";
            else if(p.captivity=="carried")key="carried";
            else if(adult&&p.carrying)key=p.walk?"carryWalk":"carry";
            else if(adult&&p.writing)key=torch?"torchBoard":"board";
            else if(adult&&p.attackKind=="eraser"&&p.attackAge>=0&&p.attackAge<.58f)key=torch?"torchEraser":"eraser";
            else if(adult&&p.throwAge>=0&&p.throwAge<.58f)key=torch?"torchThrow":"throw";
            else if(!adult&&p.throwAge>=0&&p.throwAge<.34f)key="release";
            else if(p.activity=="broom")key=p.sweeping?"sweep":"broom";
            else if(p.activity=="plunge")key="plunge";
            else if(p.held=="plunger")key="plunger";
            else if(!adult&&p.breathing)key="bubble";
            else if(!adult&&s.exam!=null&&s.exam.mode=="card")key="card";
            else if(!adult&&s.exam!=null&&s.exam.mode=="paper")key="paper";
            else if(!adult&&p.writing)key="write";
            else if(!adult&&s.twirling)key="twirl";
            else if(!adult&&p.raisedBook)key="read";
            else if(!adult&&!string.IsNullOrEmpty(p.held)){
                if(s.eating||p.eating||s.holding){
                    var use=p.crouch?model.FindHeld("lowuse-",p):null;
                    use=use??model.FindHeld(p.sit?"eat-":"use-",p);
                    if(use!=null)return use;
                }
                string type=p.sit?(s.drawer?"tray-":"seat-"):p.crouch?(p.walk?"crawl-":"low-"):p.walk?"walk-":"hold-";
                return model.FindHeld(type,p)??model.FindHeld(p.sit?"seat-":"hold-",p)??model.Find(type+"snack");
            }
            else if(p.office)key=s.pc?.active==true?"officePc":"office";
            else if(p.onBed)key="bed";
            else if(p.seatSurface=="toilet"&&p.sit)key="toilet";
            else if(p.seatSurface=="bus-seat"&&p.sit)key="coach";
            else if(p.sit&&!adult&&s.drawer)key=!drawer||(clip=="open"&&hands.phase<.4f)?"open":"drawer";
            else if(p.sit&&s.map=="computer")key=s.pc?.active==true?"keys":"lab";
            else if(p.sit)key="sit";
            else if(adult&&torch)key=p.walk?"torchWalk":"torch";
            else if(p.crouch)key=p.walk?"crawl":"low";
            else key=p.run?"run":p.walk?"walk":"idle";
            return model.Find(key)??model.Find("idle");
        }
        public void Sync(World s,float dt,ExamDesk exam=null){
            var a=s.player;var cam=s.cam;
            if(cam.remote||a.lying||a.captivity=="bound"||s.status!="playing"||s.hidden){
                Hide();return;
            }
            bool adult=(s.stage=="gathering"?s.lobby:s.role)=="teacher";
            var model=adult?teacher:student;
            if(clubTeacher!=null&&!string.IsNullOrEmpty(s.workshop?.kit))model=adult?clubTeacher:clubStudent;
            if(hands==null||hands.rig!=model){
                hands?.Dispose();hands=new Performer(model,thisTransform,0,true);
                drawer=false;
            }
            if(!root.activeSelf)root.SetActive(true);
            Motion motion=Pick(s,a,model,adult);
            drawer=s.drawer;
            if(motion==null){Hide();return;}
            clip=motion.key;
            bool world=motion.world;
            layer=world?0:HandLayer;
            hands.SetLayer(layer);
            overlay.enabled=!world;
            overlay.fieldOfView=main.fieldOfView;
            var body=Space3.Y(cam.body+Mathf.PI);
            thisTransform.SetPositionAndRotation(cam.Position,body);
            if(motion!=hands.current)hands.phase=0;
            else if(!s.paused)hands.phase+=dt*(motion.speed>0?Mathf.Clamp(a.speed/motion.speed,.33f,1.5f):1);
            float seconds=motion.synchronized?s.sceneElapsed:hands.phase;
            if(clip=="throw"||clip=="torchThrow")seconds=a.throwAge;
            if(clip=="eraser"||clip=="torchEraser")seconds=a.attackAge;
            if(clip=="release")seconds=a.throwAge;
            if(!motion.loop&&(clip.StartsWith("use-",StringComparison.Ordinal)||clip.StartsWith("eat-",StringComparison.Ordinal)))
                seconds=motion.Duration*Mathf.Clamp01(s.actionProgress);
            hands.Pose(motion,seconds,tool:ToolPose.Find(s,a.id,clip));
            if(adult&&motion.synchronized&&lesson!=null&&lesson.Active){
                var target=lesson.SightLine(s,hands,model==clubTeacher);
                // Rotate about the chalk tip to keep the shaft pointed at the
                // slate even when the player looks across a row of text.
                float turn=s.cam.body-(Mathf.Cos(a.yaw)<0?Mathf.PI:0);
                hands.ProjectChalk(thisTransform.InverseTransformPoint(target),turn);
            }
            if(exam!=null)hands.Exam(exam,s.exam);
        }
        public void Draw(RenderTexture target){
            if(!overlay.enabled)return;
            overlay.targetTexture=target;overlay.aspect=target.width/(float)target.height;
            overlay.Render();overlay.targetTexture=null;overlay.ResetAspect();
        }
        public void Dispose(){
            hands?.Dispose();student.Dispose();teacher.Dispose();clubStudent?.Dispose();clubTeacher?.Dispose();
            if(main)main.cullingMask=mainMask;
            if(overlay)Object.Destroy(overlay.gameObject);
            if(root)Object.Destroy(root);
        }
    }
}
