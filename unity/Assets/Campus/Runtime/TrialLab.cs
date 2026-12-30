#if UNITY_EDITOR || CAMPUS_TESTS
using System.Collections;
using System.IO;
using UnityEngine;

namespace AfterBell
{
    public sealed partial class CampusGame
    {
        IEnumerator LabTest(string path,string name){
            float yaw=state.cam.yaw;
            void Act(InputPacket q=null){if(q==null)q=new InputPacket();q.aspect=16f/9;q.dt=1/60f;Advance(q);}
            void Frame(string which){
                var prefix=Path.Combine(path,name+"-"+which);
                SaveFrame(prefix+".png");File.WriteAllText(prefix+".json",rules.lastResult);
                Debug.Log("QA lab "+which+" pc="+state.pc?.app+" actual="+state.targetKind+" fov="+state.cam.fov+" score="+state.score);
            }
            var config=JsonUtility.FromJson<DisplaySet>(Resources.Load<TextAsset>("Displays").text);
            var panel=System.Array.Find(System.Array.Find(config.layouts,a=>a.key==name).panels,p=>p.id==state.player.seat);
            var apps=new[]{"photoshop","unity","snake","miner","tetris","bricks","valorant"};
            int[] row={0,1,3,1,4,0,2};
            for(int i=0;i<apps.Length;i++){
                float u=((i==3||i==5)?213:74)/768f,v=1-(row[i]*82+48)/432f;
                var org=Space3.V(panel.bl);
                Vector3 d=org+u*(Space3.V(panel.br)-org)+v*(Space3.V(panel.tl)-org)-state.cam.Position;
                Act(new InputPacket{aim=true,yaw=Mathf.Atan2(d.x,-d.z),pitch=Mathf.Atan2(-d.y,new Vector2(d.x,d.z).magnitude)});
                Act();Act();if(i==0)Frame("hover");
                Act(new InputPacket{primary=true});Act();
                for(int j=0;j<22;j++)Act();
                if(i==3||i==5){Act(new InputPacket{e=true});Act();}
                if(i==4)Act(new InputPacket{direction="up"});
                if(i==6){
                    var start=Time.realtimeSinceStartupAsDouble;
                    double then=start;
                    while(Time.realtimeSinceStartupAsDouble-start<4.6){
                        yield return null;
                        var now=Time.realtimeSinceStartupAsDouble;
                        Advance(new InputPacket{dt=(float)(now-then),aspect=16f/9});then=now;
                    }
                }
                Frame(apps[i]);yield return null;
                Act(new InputPacket{q=true});Act();
                for(int j=0;j<22;j++)Act();
            }
            Act(new InputPacket{jump=true});Act();Frame("leave");yield return null;
        }
    }
}

#endif
