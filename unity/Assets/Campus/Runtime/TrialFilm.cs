#if UNITY_EDITOR || CAMPUS_TESTS
using System;
using System.IO;
using System.Collections;
using UnityEngine;

namespace AfterBell
{
    public sealed partial class CampusGame
    {
        // A repeatable input replay. Camera, meshes, physics and particles are
        // evaluated by the active game build. Capture does not synthesize poses.
        IEnumerator Capture(string path,string name){
            var dir=Path.Combine(path,name);
            Directory.CreateDirectory(dir);
            var start=state.cam;
            bool teacher=state.role=="teacher";
            bool drawer=!teacher&&state.map=="classroom";
            bool bed=!teacher&&state.map=="dorm";
            float startYaw=start.yaw,restoreYaw=0,restorePitch=0;
            int num=drawer?231:bed?125:teacher?132:120;
            var snack=-1;
            var target=Vector3.zero;
            int bites=foley.biteStarts,crumbs=0;
            float Smooth(int i,int from,int to)=>Mathf.SmoothStep(0,1,Mathf.InverseLerp(from,to,i));
            for(int i=0;i<num;i++){
                var q=new InputPacket{dt=1f/30,aspect=16f/9};
                if(drawer){
                    if(i<44){
                        q.aim=true;
                        q.yaw=startYaw;
                        q.pitch=Mathf.Lerp(start.pitch,1.088084f,Smooth(i,9,39));
                    }
                    if(i==44){Confirm(state.targetKind=="desk","aim at desk before opening");q.e=true;}
                    if(i==72){
                        Confirm(state.drawer,"opening drawer in film");
                        snack=Array.IndexOf(state.items,"snack");
                        Confirm(snack>=0&&inventory.SlotCentre(snack,out target),"snack in drawer");
                        restoreYaw=state.cam.yaw;restorePitch=state.cam.pitch;
                    }
                    if(i>=72&&i<93){
                        var delta=target-state.cam.Position;
                        q.aim=true;
                        float t=Smooth(i,72,85);
                        q.yaw=Mathf.LerpAngle(restoreYaw*Mathf.Rad2Deg,Mathf.Atan2(delta.x,-delta.z)*Mathf.Rad2Deg,t)*Mathf.Deg2Rad;
                        q.pitch=Mathf.Lerp(restorePitch,Mathf.Asin(-delta.normalized.y),t);
                    }
                    if(i==93){Confirm(state.targetKind=="item"&&state.targetId==snack.ToString(),"aim at held item");q.e=true;}
                    q.primary=i>=112&&i<132;
                    if(i==148){Confirm(state.selected=="snack","drawer retains item");q.jump=true;}
                    if(i==165){restoreYaw=state.cam.yaw;restorePitch=state.cam.pitch;}
                    if(i>=165){
                        q.aim=true;float t=Smooth(i,165,201);
                        q.yaw=Mathf.LerpAngle(restoreYaw*Mathf.Rad2Deg,(startYaw+.31f)*Mathf.Rad2Deg,t)*Mathf.Deg2Rad;
                        q.pitch=Mathf.Lerp(restorePitch,.12f,t);
                        q.z=i>=204?.64f:0;
                    }
                }else if(teacher){
                    q.aim=true;
                    float turn=Smooth(i,6,71);
                    q.yaw=startYaw+.19f-.45f*turn+.13f*Smooth(i,90,126);
                    q.pitch=Mathf.Lerp(.045f,.23f,turn);
                    q.primary=i==26;q.secondary=i==75;
                    q.z=i>=14&&i<61?.67f:0;
                }else if(bed){
                    q.crouch=i==21||i==87;
                    if(!state.player.lying&&i>35&&i<80)q.dx=2;
                }else{
                    if(i==20&&state.player.sit)q.jump=true;
                    q.aim=true;q.yaw=startYaw-.48f*Smooth(i,15,65)+.74f*Smooth(i,63,118);
                    q.pitch=.09f+.1f*Smooth(i,9,53);
                    q.z=i>=53&&i<97?.56f:0;
                }
                Advance(q);
                crumbs=Math.Max(crumbs,fragments.count);
                SaveFrame(Path.Combine(dir,i.ToString("D4")+".jpg"));
                if((i+1)%30==0)Debug.Log("QA film "+name+" "+(i+1)+" / "+num+" "+state.player.action+" "+state.player.held);
                if(i%3==0)yield return null;
            }
            if(drawer){
                Confirm(!state.drawer&&!state.player.sit&&state.selected=="snack","stand up with snack");
                Confirm(crumbs>0&&fragments.count==0,"eating particles expire");
                Confirm(foley.biteStarts-bites==1,"single bite sound");
            }
            Debug.Log("QA film complete "+name+" frames="+num+" peak="+crumbs+" biteStarts="+(foley.biteStarts-bites));
        }
    }
}
#endif
