#if UNITY_EDITOR || CAMPUS_TESTS
using System.Collections;
using System.IO;
using UnityEngine;

namespace AfterBell
{
    public sealed partial class CampusGame
    {
        IEnumerator ExamTest(string path,string name){
            float heading=state.player.seatYaw;
            void Act(int cycles=1,InputPacket q=null){
                for(int j=0;j<cycles;j++){var step=q??new InputPacket();step.aspect=16f/9;step.dt=1/45f;Advance(step);}
            }
            void AimAt(float pitch,float offset=0){Act(1,new InputPacket{aim=true,yaw=heading+offset,pitch=pitch});Act(3);}
            void Press(){Act(1,new InputPacket{e=true});Act(20);}
            void Back(){Act(1,new InputPacket{q=true});Act(18);}
            void Frame(string which){
                var prefix=Path.Combine(path,name+"-"+which);
                SaveFrame(prefix+".png");File.WriteAllText(prefix+".json",rules.lastResult);
                Debug.Log("QA paper "+which+" mode="+state.exam?.mode+" t="+state.targetKind+" hint="+state.exam?.hint+" score="+state.score+" slot="+state.exam?.cardSlot);
            }
            AimAt(1.23f);Press();Frame("tray");yield return null;
            AimAt(1.27f,.25f);Press();Frame("card");yield return null;
            Act(96,new InputPacket{primary=true});Act();Frame("learn");yield return null;
            Back();if(state.drawer)Back();AimAt(.71f);Press();Frame("begin");yield return null;
            Act(22,new InputPacket{primary=true});Frame("trace");yield return null;
            Act(74,new InputPacket{primary=true});Act();Frame("result");yield return null;
            Back();
        }
    }
}

#endif
