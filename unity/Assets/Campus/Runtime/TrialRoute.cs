#if UNITY_EDITOR || CAMPUS_TESTS
using System;
using System.Collections;
using System.IO;
using UnityEngine;

namespace AfterBell
{
    public sealed partial class CampusGame
    {
        static void Confirm(bool ok,string condition){
            if(!ok)throw new InvalidOperationException("Gameplay check failed: "+condition);
        }
        Trigger PanelKey(string kind,string id=null){
            foreach(var h in stage.head.hits)
                if(h.kind==kind&&(id==null||id==h.id))return h;
            throw new InvalidOperationException("Missing control "+kind+" "+id);
        }
        void LookAtPoint(Vector3 world){
            Vector3 d=world-state.cam.Position;
            for(int i=0;i<2;i++){
                Advance(new InputPacket{dt=1/60f,aspect=16f/9,aim=true,
                    yaw=Mathf.Atan2(d.x,-d.z),pitch=Mathf.Asin(-d.normalized.y)});
                d=world-state.cam.Position;
            }
        }
        IEnumerator StorageTest(string path,string room){
            string Make(string key)=>Path.Combine(path,room+"-storage-"+key+".png");
            void Press(bool e=false,bool q=false,bool bed=false){
                Advance(new InputPacket{dt=1/30f,aspect=16f/9,e=e,q=q,crouch=bed});
            }
            void WaitFrames(int ticks){for(int i=0;i<ticks;i++)Press();}
            bool pointed=false;
            Confirm(state.player.sit,"seated at "+room);
            if(state.player.lying){Press(bed:true);WaitFrames(10);}
            foreach(var h in stage.head.hits){
                if(h.kind!="drawer"||h.id!=state.player.seat.ToString())continue;
                var trans=h.rig<0?Matrix4x4.identity:stage.head.rigs[h.rig].layout;
                foreach(float near in new[]{.92f,.65f,.34f,.08f}){
                    Vector3 point=h.bounds.ClosestPoint(trans.inverse.MultiplyPoint3x4(view.transform.position));
                    point.y=h.bounds.center.y;
                    LookAtPoint(trans.MultiplyPoint3x4(Vector3.Lerp(h.bounds.center,point,near)));
                    WaitFrames(3);
                    if(state.targetKind=="desk"){pointed=true;break;}
                }
                if(!pointed&&!state.player.onBed){
                    // With the hotpot desks rotated by 45 degrees, a corner of
                    // a world-aligned box is not the centre of the handle.
                    var center=trans.MultiplyPoint3x4(h.bounds.center);var to=(view.transform.position-center);
                    to.y=0;
                    for(float slide=.1f;slide<.68f&&!pointed;slide+=.024f){
                        LookAtPoint(center+to.normalized*slide);
                        pointed=state.targetKind=="desk";
                    }
                }
                if(pointed)break;
            }
            SaveFrame(Make("aim"));
            Debug.Log("QA storage aim "+room+" "+state.targetKind+" "+state.targetId+" "+state.intent.use+" angle="+state.cam.pitch);
            Confirm(pointed,"drawer ray "+room);
            Press(true);WaitFrames(23);
            yield return null;
            SaveFrame(Make("open"));
            Debug.Log("QA storage "+room+" opened="+state.drawer+" slots="+string.Join(",",state.items));
            Confirm(state.drawer,"open drawer "+room);
            bool took=false;
            for(int i=0;i<state.items.Length&&!took;i++){
                if(!inventory.SlotCentre(i,out var pos))continue;
                LookAtPoint(pos);WaitFrames(5);
                Debug.Log("QA storage candidate "+room+" "+i+" "+state.targetKind+" "+state.targetId);
                if(state.targetKind!="item")continue;
                SaveFrame(Make("focus"));
                Press(true);WaitFrames(8);
                took=state.slot>=0||state.holding;
                yield return null;
            }
            SaveFrame(Make("hand"));
            Confirm(took,"take item "+room);
            Debug.Log("QA storage take "+room+" "+state.selected+" "+state.slot);
            if(Argument("-dropTest")!=null){
                string action=state.selected;
                Advance(new InputPacket{jump=true,dt=1/30f,aspect=16f/9});
                WaitFrames(17);
                Confirm(!state.player.sit&&!state.drawer&&state.selected==action,"stand up holding "+action);
                SaveFrame(Make("carry"));
                Press(q:true);WaitFrames(3);
                Confirm(string.IsNullOrEmpty(state.selected),"released "+action);
                Item FindDropped(){
                    Item latest=null;
                    foreach(var item in state.ground)
                        if(item.action==action&&(latest==null||item.id>latest.id))latest=item;
                    return latest;
                }
                var dropped=FindDropped();
                Confirm(dropped!=null,"new loose "+action);
                int id=dropped.id;
                LookAtPoint(dropped.Position);
                SaveFrame(Make("fall"));
                // A cylindrical item can remain awake on its side. Pickup is gated by
                // actual reach and the aim ray, not by the rigid-body sleep flag.
                var origin=dropped.Position;
                WaitFrames(75);dropped=FindDropped();
                Confirm(dropped!=null&&dropped.id==id&&
                        Vector3.Distance(origin,dropped.Position)>.1f,"drop trajectory "+action);
                var rest=dropped.Position;WaitFrames(12);dropped=FindDropped();
                Confirm(dropped!=null&&Vector3.Distance(rest,dropped.Position)<.03f,"drop motion "+action);
                // Source local origin is 75 mm above the bottom. Inverting a phone puts
                // the origin below the supporting plane while the display mesh stays on it.
                var root=inventory.Target("ground-item",id.ToString());
                Confirm(root!=null,"visible loose model "+action);
                // Rotated bounds overestimate the bottom radius of a cylinder.
                int points=0;Bounds box=default;
                var nearPoint=Vector3.zero;
                float reach=float.PositiveInfinity;
                foreach(var shape in root.GetComponentsInChildren<MeshFilter>()){
                    foreach(var p in shape.sharedMesh.vertices){
                        var point=shape.transform.TransformPoint(p);
                        if(points++==0)box=new Bounds(point,Vector3.zero);
                        else box.Encapsulate(point);
                        float distance=(point-state.cam.Position).sqrMagnitude;
                        if(distance<reach){nearPoint=point;reach=distance;}
                    }
                }
                Confirm(points>0,"loose geometry "+action);
                Debug.Log("QA ground "+action+" origin="+dropped.Position.y+" centre="+box.center.y+" bottom="+box.min.y);
                Confirm(box.center.y>0&&box.min.y>-.006f,"visible ground clearance "+action);
                LookAtPoint(box.center);WaitFrames(3);
                // The desk chair can obscure the packet centre. Verify the chair blocks E,
                // then try the exposed edge without bypassing the game's aim resolution.
                if(state.targetKind!="ground-item"||state.targetId!=id.ToString()){
                    SaveFrame(Make("obscured"));
                    Debug.Log("QA drop blocked by "+state.targetKind+" "+state.targetId);
                    LookAtPoint(Vector3.Lerp(box.center,nearPoint,.76f));WaitFrames(3);
                }
                SaveFrame(Make("floor"));
                Debug.Log("QA dropped "+action+" "+id+" at "+dropped.Position+" hit "+state.targetKind+" "+state.targetId);
                Confirm(state.targetKind=="ground-item"&&state.targetId==id.ToString(),"pickup ray "+action);
                Press(true);WaitFrames(9);
                Confirm(state.player.carrying&&state.selected==action,"recover "+action);
                SaveFrame(Make("recover"));
                yield break;
            }
            Press(q:true);WaitFrames(11);
            if(state.drawer){Press(q:true);WaitFrames(18);}
            if(state.player.onBed){
                Press(bed:true);WaitFrames(15);Press(true);WaitFrames(6);
                SaveFrame(Make("rest"));
                Debug.Log("QA bed "+room+" lying="+state.player.lying+" drawer="+state.drawer+" roll="+state.cam.roll);
                Confirm(state.player.lying&&!state.drawer,"no storage while resting");
                Press(bed:true);WaitFrames(12);
                Confirm(!state.player.lying&&state.player.sit,"sit upright again");
            }
        }
        IEnumerator LiftTest(string path,string room){
            Confirm(!loading&&state.stage=="gathering","use -lobby 1");
            string origin=state.map;
            string target=Argument("-travel");
            if(target=="swap")target=origin=="bus"?"classroom":"bus";
            void Step(bool press=false){Advance(new InputPacket{dt=.06666667f,aspect=16f/9,e=press});}
            void Photo(string id){SaveFrame(Path.Combine(path,room+"-lift-"+id+".png"));}
            bool touch=Argument("-touchTrip")!=null;
            void TapPanel(){
                LayoutPad(true);
                var center=new Vector2(Screen.width*.5f,Screen.height*.5f);
                var probe=new InputPacket{dt=1/30f,aspect=16f/9};
                Finger(1,center,Vector2.zero,TouchPhase.Began,probe);
                Finger(1,Vector2.zero,-center,TouchPhase.Ended,probe);
                Confirm(probe.command!="floor","cancel slide off button");
                Finger(2,center,Vector2.zero,TouchPhase.Began,probe);
                Finger(2,center,Vector2.zero,TouchPhase.Canceled,probe);
                Confirm(probe.command!="floor","cancel interrupted touch");
                Finger(3,center,Vector2.zero,TouchPhase.Began,probe);
                Finger(3,center,Vector2.zero,TouchPhase.Ended,probe);
                Confirm(probe.command=="floor","screen floor tap");
                Debug.Log("QA panel tap "+probe.map+" confirm="+probe.confirm);
                Advance(probe);
            }
            var confirm=PanelKey("lift-confirm");
            float stop=-confirm.bounds.center.z;
            foreach(float z in new[]{state.player.z,stop}){
                for(int i=0;i<180;i++){
                    float dx=10.38f-state.player.x,dz=z-state.player.z;
                    float len=Mathf.Sqrt(dx*dx+dz*dz);
                    if(len<.028f)break;
                    Advance(new InputPacket{dt=.08333333f,aspect=16f/9,aim=true,
                        yaw=Mathf.Atan2(dx,dz),pitch=0,z=Mathf.Min(1,len/.15f)});
                    if(i%8==0)yield return null;
                }
            }
            Debug.Log($"QA lift entered {origin} {state.onLift} @ {state.player.x} {state.player.z}");
            Confirm(state.onLift,"entered cabin");
            foreach(string map in new[]{target=="hotpot"||origin=="hotpot"?"night":"hotpot",target}){
                LookAtPoint(PanelKey("lift",map).bounds.center);
                Debug.Log("QA lift aim "+state.targetKind+" "+state.targetId+" "+state.intent.use+" "+state.intent.info);
                Confirm(state.targetKind=="lift"&&state.targetId==map,"aim "+map);
                if(touch)TapPanel();else Step(true);
                for(int i=0;i<4;i++)Step();
                Photo("select-"+map);
                Confirm(state.lift.selectedMap==map&&state.lift.phase=="idle"&&state.map==origin,"preview without moving");
                yield return null;
            }
            LookAtPoint(confirm.bounds.center);
            Confirm(state.targetKind=="lift-confirm","red door button");
            Photo("confirm");if(touch)TapPanel();else Step(true);
            for(int i=0;i<200;i++){
                while(loading&&!terminal)yield return null;
                Confirm(!terminal,"travel failure");
                if(state.map==target&&state.lift.phase=="idle")break;
                Step();
                if(i%8==0)yield return null;
            }
            while(loading&&!terminal)yield return null;
            Debug.Log($"QA lift trip {origin} -> {state.map}: {state.lift.phase}, inside={state.onLift}, stage={stage.key}");
            Confirm(state.map==target&&stage.key==state.level&&state.onLift&&state.lift.phase=="idle","arrived at "+target);
            Photo("arrive");
            for(int i=0;i<23;i++){
                Advance(new InputPacket{dt=.08333333f,aspect=16f/9,aim=true,yaw=Mathf.PI,pitch=.06f,z=1});
                if(i%6==0)yield return null;
            }
            Confirm(!state.onLift,"passenger can leave");
            Photo("leave");
            Debug.Log("QA lift exited "+state.map+" "+state.notice);
        }
    }
}
#endif
