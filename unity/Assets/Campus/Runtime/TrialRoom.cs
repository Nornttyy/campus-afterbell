#if (UNITY_EDITOR || !UNITY_WEBGL) && CAMPUS_TESTS
using UnityEngine;
using System;
using System.IO;
using System.Collections;

namespace AfterBell
{
    public sealed partial class CampusGame
    {
        // The runner owns two local player processes and an isolated loopback server.
        // It never makes a public listing or contacts the public signaling service.
        IEnumerator TestRoom(string dir){
            Directory.CreateDirectory(dir);
            bool host=Argument("-joinTest")==null;
            string side=host?"host":"guest";
            string path=Path.Combine(dir,"room.txt");
            string serverAddress="http://127.0.0.1:"+int.Parse(Argument("-loopPort"));
            prefs.floor=Array.FindIndex(rules.catalog.maps,v=>v.id==(Argument("-netMap")??"classroom"));
            prefs.host=Argument("-localPeer")==null?serverAddress:"";prefs.nickname=host?"老师甲":"同学乙";prefs.face=host?0:1;
            roleIndex=host?1:0;prefs.privateRoom=true;prefs.workshop=false;prefs.capacity=4;
            float start=Time.realtimeSinceStartup;
            if(!host)while(!File.Exists(path)&&Time.realtimeSinceStartup-start<19)yield return null;
            OpenRoom(host?"":File.ReadAllText(path));
            while(connecting||loading){TickLobby();yield return null;}
            if(terminal||!online)throw new Exception("Join: "+networkError);
            if(host)File.WriteAllText(path,roomCode);
            Debug.Log("Test joined "+side+" seats "+stage.head.seats.Length);
            bool both=false,send=false,heard=false,lost=false,back=false,done=false,ready=false;
            float first=0,netStart=0;long seq=state.sequence,seqOut=0;
            Vector3 initial=state.player.Position;
            int phases=0;
            bool trip=Argument("-trip")!=null;
            int travel=0,bellFrames=0;
            float actionAt=0,traceAt=0;
            while(Time.realtimeSinceStartup-start<(trip?111:45)){
                TickLobby();
                if(!online||terminal)throw new Exception("Stream: "+networkError);
                if(loading){yield return null;continue;}
                float now=Time.realtimeSinceStartup;
                var q=new InputPacket{dt=Mathf.Min(.15f,Time.unscaledDeltaTime),aspect=Aspect};
                if(!both&&state.room?.members.Length>=2){
                    both=true;first=now;Debug.Log("Test together "+side);
                }
                float t=now-first;
                if(both){
                    if(t<.8f){q.z=.4f;q.dx=2f;}
                    else if(host&&t>1&&!send){
                        send=true;q.command="social";q.operation="message";q.member=state.room.members[1].id;q.message="春日测试";
                    }
                    if(state.room.notes!=null&&Array.Exists(state.room.notes,n=>n.text=="春日测试"))heard=true;
                    if(t>1.8f&&!lost&&heard){
                        seqOut=state.sequence;Debug.Log("Test interrupt at "+seqOut+" dx "+Vector3.Distance(initial,state.player.Position));
                        lost=true;StreamReset();
                    }
                    if(lost&&!back&&state.sequence>seqOut&&t>3.2f&&state.linked){
                        back=true;netStart=now;Debug.Log("Test recovered at "+state.sequence);
                    }
                    if(back&&now-netStart>.3f&&!done){
                        done=true;q.command="switch";q.role=host?"teacher":"student";q.select=host?"boy":"ponytail";
                    }
                    if(done&&state.room.members.Length>=2&&(travel>=3||state.room.members[1].character=="ponytail")&&state.sequence>seq+3&&now-netStart>1){
                        if(trip){
                            if(now>traceAt){
                                traceAt=now+2f;
                                Debug.Log($"QA shared lift {side} {state.map} {state.stage} {travel} at {state.player.x:F2},{state.player.z:F2} passengers={state.lift.inside}/{state.lift.total} preview={state.lift.selectedMap} {state.lift.phase} hit={state.targetKind} {state.notice}");
                            }
                            if(state.map!="bus"&&state.lift.phase=="idle"&&!state.onLift){
                                float dx=10.38f-state.player.x;
                                float dz=Mathf.Abs(dx)>.21f?0:15f-state.player.z;
                                q.aim=true;q.yaw=Mathf.Atan2(dx,dz);q.pitch=0;
                                q.z=Mathf.Min(1,Mathf.Sqrt(dx*dx+dz*dz)*1.65f);
                            }
                            if(host&&now>=actionAt&&state.map!="bus"&&state.lift.canTravel){
                                if(travel==0){q.command="floor";q.map="hotpot";travel=1;}
                                else if(travel==1&&state.lift.selectedMap=="hotpot"){q.command="floor";q.map="bus";travel=2;}
                                else if(travel==2&&state.lift.selectedMap=="bus"){q.command="floor";q.confirm=true;travel=3;}
                                actionAt=now+.35f;
                            }
                            if(state.map=="bus"&&state.lift.phase=="idle"&&stage.key==state.level&&state.stage=="gathering"){
                                if(travel==3||!host&&travel==0){
                                    Confirm(state.onLift&&state.lift.used,"network floor transfer");
                                    travel=4;actionAt=now+2.5f;
                                    SaveFrame(Path.Combine(dir,side+"-cabin.png"));
                                    Debug.Log("QA both aboard "+side+" "+state.map+" "+state.level);
                                }
                                if(host&&travel==4&&now>=actionAt&&state.canStart){
                                    var bell=PanelKey("bell").bounds.center;
                                    float dz=-bell.z-state.player.z;
                                    float dx=Mathf.Abs(dz)>.30f?0:bell.x+1.14f-state.player.x;
                                    float length=Mathf.Sqrt(dx*dx+dz*dz);
                                    q.aim=true;
                                    if(length>.16f){
                                        bellFrames=0;
                                        q.yaw=Mathf.Atan2(dx,dz);
                                        q.z=Mathf.Min(1,length*1.55f);
                                    }else{
                                        Vector3 d=bell-state.cam.Position;
                                        q.yaw=Mathf.Atan2(d.x,-d.z);q.pitch=Mathf.Asin(-d.normalized.y);
                                        var ray=new Ray(view.transform.position,view.transform.forward);
                                        float max=2.2f;
                                        var hit=stage.Aim(ray,state,ref max);
                                        bellFrames=(hit?.kind=="bell"&&state.targetKind=="bell"&&Vector3.Angle(view.transform.forward,d)<2f)?bellFrames+1:0;
                                        if(bellFrames>=4){
                                            SaveFrame(Path.Combine(dir,side+"-bell.png"));
                                            Debug.Log("QA press E on bell "+state.map);
                                            q.e=true;travel=5;
                                        }
                                    }
                                }
                            }
                        }
                        if((!trip||state.map=="bus"&&state.stage=="class"&&stage.key==state.level)&&!ready){
                            ready=true;
                            SaveFrame(Path.Combine(dir,side+".png"));
                            Debug.Log("Network verified "+side+" snapshots="+phases+" latest="+state.sequence+" floor="+state.map);
                            File.WriteAllText(Path.Combine(dir,side+".ok"),state.sequence.ToString());
                        }
                        if(ready&&File.Exists(Path.Combine(dir,host?"guest.ok":"host.ok")))break;
                    }
                }
                ReadNetwork(q);var before=state.sequence;
                Advance(q);SendNetwork();
                if(q.e)Confirm(q.hit?.kind=="bell","press E on live bell ray");
                if(trip&&state.outbox?.Contains("startBell")==true)Debug.Log("QA bell command dispatched");
                if(state.sequence>before)phases++;
                if(state.resync)Debug.LogWarning("Test packet rejected");
                yield return null;
            }
            if(!both||!ready||!heard||!back||phases<5)throw new Exception("Network test timed out "+side+" "+both+"/"+send+"/"+heard+"/"+back+"/"+done+"/"+phases+" "+state.notice);
            CancelRoom();yield return new WaitForSecondsRealtime(.4f);
            Application.Quit(0);
        }
    }
}
#endif
