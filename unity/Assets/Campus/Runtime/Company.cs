using System;
using System.Collections;
using System.Collections.Generic;
using System.IO;
using UnityEngine;
using Object=UnityEngine.Object;
namespace AfterBell
{
    public sealed class Company : IDisposable
    {
        public Lesson lesson;
        public readonly GameObject root=new GameObject("Classmates");
        public readonly Dictionary<string,Character> models=new Dictionary<string,Character>();
        public readonly Dictionary<int,Performer> people=new Dictionary<int,Performer>();
        public readonly Atlas wardrobe=new Atlas();
        public readonly Atlas club=new Atlas();
        public bool readyClub;
        int serial;
        readonly HashSet<int> insideCamera=new HashSet<int>();
        public IEnumerator Load(){
            if(wardrobe.ready)yield break;
            yield return wardrobe.Load("stock");
            if(wardrobe.error!=null)throw new InvalidDataException(wardrobe.error);
            foreach(string name in Character.names){
                var model=new Character();models.Add(name,model);
                yield return model.Read(name,wardrobe);
            }
        }
        public IEnumerator LoadWorkshop(){
            if(readyClub)yield break;
            yield return club.Load("club");
            if(club.error!=null)throw new InvalidDataException(club.error);
            foreach(string name in Character.names){
                var model=new Character();models.Add("club-"+name,model);
                yield return model.Read("club-"+name,wardrobe,club);
            }
            readyClub=true;
        }
        public void Reset(){
            foreach(var p in people.Values)p.Dispose();
            people.Clear();insideCamera.Clear();
        }
        static Motion Select(Character model,Actor a,World s){
            string key;
            bool teacher=a.Teacher;
            if(a.stun>0||a.phase=="stunned"||a.captivity=="stunned")key="stunned";
            else if(a.captivity=="carried"||a.captivity=="bound")key=a.captivity;
            else if(a.mood=="rescuing")key="rescue";
            else if(teacher&&a.carrying)key=a.walk?"carryWalk":"carry";
            else if(teacher&&a.writing)key=s.map=="bus"?"bus.board":"board";
            else if(teacher&&a.attackKind=="eraser"&&a.attackAge<.55f)key="eraser";
            else if(teacher&&a.casting>0)key="throw";
            else if(!teacher&&a.throwAge<.62f)key="throw";
            else if(a.onBed)key=a.lying?"lying":"bed";
            else if(a.crouch)key=a.walk?"crawl":"low";
            else if(a.activity=="broom")key=a.sweeping?"sweep":"broom";
            else if(a.activity=="plunge"||a.activity=="hang")key=a.activity;
            else if(a.held=="plunger")key="plunger";
            else if(a.breathing)key="bubble";
            else if(a.writing&&!teacher)key="write";
            else if(a.raisedBook&&!teacher)key="read";
            else if(!teacher&&a.held!=""){
                if(a.usingItem||a.eating||a.twirling){
                    Motion use=model.FindHeld(a.sit?"eat-":"use-",a);if(use!=null)return use;
                }
                return model.FindHeld(a.sit?"seat-":"hold-",a)??model.Find(a.sit?"seat-snack":"hold-snack");
            }
            else if(a.sit){
                if(a.seatSurface=="toilet")key="toilet";
                else if(a.seatSurface=="bus-seat"){
                    bool right=(a.id&1)!=0;
                    key=a.drawerOpen?(right?"reachRight.coach":"reach.coach"):(right?"right.coach":"coach");
                }
                else if(a.seatSurface=="bus-table")key="busTable";
                else if(teacher)key="sit";
                else if(a.drawerOpen)key="drawer";
                else if(a.office)key="office";
                else if(s.map=="computer")key=a.mood=="computer"?"keys":"lab";
                else key=a.mood=="thinking"?"think":"sit";
            }else if(a.jumpHeight>.001f)key="jump";
            else key=a.walk?Stride(a):"idle";
            if(!teacher&&a.sit&&!a.classDesk&&
               (key=="sit"||key=="write"||key=="read"||key=="think"||key=="drawer"||key=="busTable")) {
                bool table=a.seatSurface=="bus-table";
                string support=table?"table.":"desk.";
                var study=model.Find(support+(key=="busTable"?(a.drawerOpen?"drawer":"sit"):key));
                if(study!=null)return study;
            }
            return model.Find(key)??model.Find("idle");
        }
        static string Stride(Actor a) => a.run?"run":a.speed<(a.Teacher?1.77f:1.45f)?"slow":"walk";
        // Upper-body interactions keep both hands and the prop in one
        // local frame. The legs keep walking, or stay on the seat support.
        static float LowerBody(Character model,Actor a,Motion action,World w){
            if(action.gait||action.passenger||a.stun>0||a.crouch||a.onBed||a.still||
               a.captivity!="free"||a.activity=="hang"||a.phase=="stunned")return -1;
            if(a.sit){
                if(string.IsNullOrEmpty(a.held)&&action.key!="bubble"&&action.key!="throw")return -1;
                if(a.seatSurface=="toilet")return model.Find("toilet")?.first??-1;
                if(a.seatSurface=="bus-table")return model.Find("table.sit")?.first??-1;
                if(a.seatSurface=="bus-seat"){
                    var seat=model.Find((a.id&1)!=0?"right.coach":"coach");
                    if(seat!=null){
                        float theta=w.sceneElapsed*(.63f+.021f*(a.id%5))+a.id*2.17f;
                        return seat.Row(seat.Duration*(.5f-.5f*Mathf.Cos(theta)));
                    }
                }
                if(action.key=="bubble"||action.key=="throw")return model.Find("sit")?.first??-1;
                return -1;
            }
            if(!a.walk||action.key=="board"||action.key=="bus.board"||action.key=="plunge"||action.key=="jump")return -1;
            var walk=model.Find(Stride(a));
            return walk==null?-1:walk.Row(a.gait);
        }
        public void Sync(World state,float dt){
            serial++;
            // Fellow passengers can occupy the exact same place after a floor
            // change. Keep the network transform intact, and skip only the
            // first-person pass while the camera is inside a passenger.
            bool cabin=state.onLift&&state.stage=="gathering"&&state.room!=null
                &&!state.cam.remote&&string.IsNullOrEmpty(state.surveillance?.viewing);
            if(!cabin)insideCamera.Clear();
            foreach(var actor in state.actors){
                if(cabin){
                    float dx=actor.x-state.cam.x,dz=actor.z-state.cam.z;
                    float radius=insideCamera.Contains(actor.id)?.31f:.235f;
                    if(dx*dx+dz*dz<radius*radius&&Mathf.Abs(state.cam.y-actor.eye)<.85f){
                        insideCamera.Add(actor.id);
                        continue;
                    }
                    insideCamera.Remove(actor.id);
                }
                Draw(actor,state,dt);
            }
            if(state.cam.remote||!string.IsNullOrEmpty(state.surveillance?.viewing)){
                Draw(state.player,state,dt);if(!state.cam.remote)people[state.player.id].root.SetActive(false);
            }
            foreach(var p in people.Values)if(p.seen!=serial&&p.root.activeSelf)p.root.SetActive(false);
        }
        void Draw(Actor a,World state,float dt){
            string prefix=readyClub&&!string.IsNullOrEmpty(state.workshop?.kit)?"club-":"";
            var model=models.TryGetValue(prefix+a.variant,out var skin)?skin:models[prefix+(a.Teacher?"teacher":"boy")];
            if(!people.TryGetValue(a.id,out var p)||p.rig!=model){
                p?.Dispose();people[a.id]=p=new Performer(model,root.transform);
            }
            p.seen=serial;
            if(!p.root.activeSelf)p.root.SetActive(true);
            Vector3 origin=a.Position;Quaternion orientation=Space3.Y(a.bodyYaw);
            if(a.Teacher&&a.writing)lesson?.Align(a,ref origin,ref orientation);
            p.root.transform.SetPositionAndRotation(origin,orientation);
            Motion clip=Select(model,a,state);
            if(clip!=p.current)p.phase=clip.loop&&clip.speed==0?clip.Duration*((a.id+7)*.618034f%1):0;
            else if(!a.still&&!state.paused){
                float rate=clip.speed==0?1:Mathf.Clamp(a.speed/clip.speed,.38f,1.45f);
                if(a.backwards&&clip.speed>0)rate=-rate;
                p.phase+=dt*rate;
            }
            float seconds=clip.gait?a.gait:p.phase;
            if(clip.passenger){
                float theta=(a.still?0:state.sceneElapsed)*(.63f+.021f*(a.id%5))+a.id*2.17f;
                seconds=clip.Duration*(.5f-.5f*Mathf.Cos(theta));
            }
            if(clip.study||clip.synchronized){
                float delay=a.Teacher?0:(float)((a.id*.61803399)%1*2.7);
                seconds=(a.still?0:state.sceneElapsed)+delay;
            }
            if(clip.key=="throw")seconds=a.Teacher?Mathf.Clamp01(a.casting)*.48f:a.throwAge;
            if(clip.key=="eraser")seconds=a.attackAge;
            float yaw=Mathf.Clamp(a.lookYaw,-.84f,.84f);
            float pitch=Mathf.Clamp(a.lookPitch,-.55f,.58f);
            if(a.lying||a.writing||a.still)yaw=pitch=0;
            float ink=Mathf.Clamp01(a.ink*4);
            bool pulse=state.pa!=null&&state.pa.height>0&&!a.still&&a.captivity!="carried"
                &&(!a.Teacher||!a.writing&&!a.carrying&&a.phase!="stunned");
            // The seated pass scales only the spine branch. Palms and any
            // held objects keep their contact points in the desk frame.
            float stretch=pulse?state.pa.height-1:0;
            p.root.transform.localScale=!pulse||a.sit?Vector3.one:
                new Vector3(state.pa.width,state.pa.height,state.pa.width);
            p.Pose(clip,seconds,yaw,pitch,a.stun>0?1:0,ink,a.sit?stretch:0,LowerBody(model,a,clip,state),ToolPose.Find(state,a.id,clip.key));
        }
        public void Dispose(){
            Reset();foreach(var model in models.Values)model.Dispose();
            club.Dispose();wardrobe.Dispose();Object.Destroy(root);
        }
    }
}
