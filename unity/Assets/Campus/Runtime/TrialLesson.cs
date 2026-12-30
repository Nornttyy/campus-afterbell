#if UNITY_EDITOR || CAMPUS_TESTS
using System.Collections;
using System.IO;
using UnityEngine;
namespace AfterBell
{
    public sealed partial class CampusGame
    {
        IEnumerator WritingTest(string path,string name){
            Confirm(stage.lesson.Active&&state.role=="teacher","local writing test needs a teacher and board");
            var b=state.map=="bus";var p=state.map=="playground";var night=state.map=="night";
            var actor=state.player;
            float x=b?11.72f:p?-20.8f:-.7f;
            float z=b?-12.38f:p?12.54f:-8.65f;
            actor.x=x;actor.z=z;actor.y=b?.7f:p?0:.16f;
            actor.eye=actor.y+2.07f;actor.sit=actor.carrying=false;
            actor.writing=true;actor.bodyYaw=actor.yaw=Mathf.PI;actor.pitch=b?.54f:p?.23f:-.4f;
            state.boardOpacity=1;state.boardLesson=(state.boardLesson+5)%12;
            var eye=state.cam;
            eye.x=x;eye.z=z;eye.y=actor.eye;eye.yaw=eye.body=Mathf.PI;eye.pitch=actor.pitch;
            var log=new System.Text.StringBuilder("frame\tt\tx\ty\tz\n");
            float first=0,far=0;
            for(int i=1;i<=300;i++){
                state.sceneElapsed=.2f+i/30f;
                actor.progress=state.boardAmount=i/300f;
                bool shot=i==24||i==80||i==148||i==228||i==295;
                if(shot)ApplyFrame(1/30f);else fp.Sync(state,1/30f);
                Confirm(fp.clip==(night?"torchBoard":"board"),"writing pose "+fp.clip);
                Vector3 point=fp.hands.ReadChalkContact();
                log.AppendLine(System.FormattableString.Invariant($"{i}\t{state.sceneElapsed:F6}\t{point.x:F7}\t{point.y:F7}\t{-point.z:F7}"));
                if(i==1)first=point.x;
                far=Mathf.Max(far,Mathf.Abs(point.x-first));
                if(shot){
                    SaveFrame(Path.Combine(path,name+"-write-"+i+".png"));
                    yield return null;
                }
            }
            Confirm(far>.035f,"chalk moves across board");
            File.WriteAllText(Path.Combine(path,name+"-writing.tsv"),log.ToString());
            Debug.Log("QA writing "+name+" 300 frames, max X offset "+far);
            actor.writing=false;fp.Sync(state,1/30f);
            Confirm(!fp.hands.current.synchronized,"exit writing pose");
            state=rules.Step(new InputPacket{dt=1/30f,aspect=16f/9});
            ApplyFrame(1/30f);
        }
        IEnumerator LessonTest(string path,string name){
            Confirm(stage.lesson.Active==(state.map!="dorm"),"writing surface by level");
            if(!stage.lesson.Active)yield break;
            var teacher=state.player;
            if(!teacher.Teacher)foreach(var a in state.actors)if(a.Teacher)teacher=a;
            Debug.Log("QA lesson "+name+" mark="+state.boardAmount+" opacity="+state.boardOpacity+" id="+state.boardLesson);
            if(state.role=="student"&&teacher.writing&&cast.people.TryGetValue(teacher.id,out var p)){
                Confirm(state.boardAmount>0&&state.boardOpacity>0,"board advances for writing teacher");
                var pos=p.root.transform.position;
                Debug.Log("QA writing pose "+name+" "+pos+" authority "+teacher.Position);
            }
            if(state.map!="classroom"&&state.map!="bus"&&state.map!="playground")yield break;
            fp.Hide();
            view.transform.position=Space3.P(teacher.x+.48f,teacher.eye-.06f,teacher.z+(state.map=="bus"?1.18f:3.08f));
            view.transform.LookAt(Space3.P(teacher.x+.18f,teacher.eye-.19f,teacher.z-.74f));
            view.fieldOfView=53;
            foreach(var t in new[]{0,.36f,1}){
                state.boardAmount=t;state.boardOpacity=1;state.boardLesson=state.map=="classroom"?7:3;
                stage.lesson.Sync(state);
                SaveFrame(Path.Combine(path,name+"-ink-"+Mathf.RoundToInt(t*100)+".png"));
            }
            yield return null;
        }
    }
}
#endif
