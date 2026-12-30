#if UNITY_EDITOR || CAMPUS_TESTS
using UnityEngine;
using System.Collections;
using System.IO;
namespace AfterBell
{
    public sealed partial class CampusGame
    {
        IEnumerator CheckFocus(string path,string map){
            var pose=view.transform.position;var turn=view.transform.rotation;
            string kind=state.targetKind,id=state.targetId;
            bool grab=state.grabReady;
            void sample(string key,string type,string who){
                focus.Clear();
                string prefix=Path.Combine(path,map+"-focus-"+key);
                SaveFrame(prefix+"-clear.png");
                state.targetKind=type;state.targetId=who;state.grabReady=true;
                focus.Update(state,stage,inventory,cast,fp,displays);
                SaveFrame(prefix+".png");
            }
            if(state.player.sit){
                view.transform.rotation=Space3.Look(state.cam.yaw,.8f,0);
                sample("desk","desk",state.player.seat.ToString());
            }
            fp.Hide();
            foreach(var a in state.actors){
                if(a.id<0||a.z>2.1f||a.z< -4.7f)continue;
                var actor=cast.people[a.id];
                Vector3 target=actor.Point(6)-Vector3.up*.12f;
                view.transform.position=target+Space3.Y(a.bodyYaw)*new Vector3(.48f,.32f,-1.7f);
                view.transform.LookAt(target);
                sample("capture","student",a.id.ToString());
                break;
            }
            foreach(var t in stage.head.hits){
                if(t.kind!="lift"||t.id!="dorm")continue;
                var p=t.bounds.center;
                view.transform.position=p+new Vector3(-.62f,.08f,.11f);
                view.transform.LookAt(p+new Vector3(0,.09f,0));
                sample("lift","lift","dorm");
                break;
            }
            state.targetKind=kind;state.targetId=id;state.grabReady=grab;
            view.transform.SetPositionAndRotation(pose,turn);
            ApplyFrame(0);yield return null;
        }
    }
}

#endif
