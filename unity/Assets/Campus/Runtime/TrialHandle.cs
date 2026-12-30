#if UNITY_EDITOR || CAMPUS_TESTS
using System.Collections;
using System.IO;
using UnityEngine;

namespace AfterBell {
    public sealed partial class CampusGame {
        IEnumerator TestHandles(string path){
            var oldActors=state.actors;var oldTools=state.tools;var oldPlayer=state.player;var oldCam=state.cam;
            var types=new[]{"boy","girl","glasses","ponytail"};
            var peers=new Actor[4];
            var handles=new Item[4];
            for(int i=0;i<4;i++){
                peers[i]=new Actor{id=151+i,kind="student",variant=types[i],held="",captivity="free",seat=-1,
                    throwAge=999,attackAge=999,speed=1.8f,x=(i-1.5f)*1.28f,z=-4.6f,bodyYaw=Mathf.PI};
                handles[i]=new Item{id=peers[i].id};
            }
            state.actors=peers;
            state.tools=handles;
            float maxOffset=0;int count=0;
            void Check(Performer actor,Item tool,string action){
                var pose=new ToolPose(tool);
                Confirm(actor.current.key==action,actor.current.key+" expected "+action);
                float left=Vector3.Distance(actor.Point(pose.broom?17:4),pose.Contact(true));
                float right=pose.broom&&!pose.sweeping?0:Vector3.Distance(actor.Point(pose.broom?18:5),pose.Contact(false));
                maxOffset=Mathf.Max(maxOffset,Mathf.Max(left,right));
                count+=pose.broom&&!pose.sweeping?1:2;
                Confirm(left<.001f&&right<.001f,actor.current.key+" drift "+left+" "+right);
            }
            foreach(string action in new[]{"broom","sweep","plunger","plunge"}){
                bool broom=action=="broom"||action=="sweep",sweeping=action=="sweep";
                for(int frame=0;frame<25;frame++){
                    float t=frame/25f;
                    for(int i=0;i<peers.Length;i++){
                        var a=peers[i];var h=handles[i];
                        a.activity=broom?"broom":action=="plunge"?"plunge":"";
                        a.held=broom?"":"plunger";a.sweeping=sweeping;
                        a.walk=action=="broom"||action=="plunger";a.gait=(t+.17f*i)%.8f;
                        float yaw=Mathf.PI+.34f*Mathf.Sin(t*Mathf.PI*2+.37f*i);
                        a.yaw=a.bodyYaw=h.yaw=yaw;
                        h.sweeping=sweeping;h.action=broom?"broom":"plunger";h.age=t;
                        float reach=action=="plunge"?.68f+.22f*Mathf.Cos(i*1.2f):.48f;
                        h.x=a.x+(broom?0:reach*Mathf.Sin(yaw));
                        h.z=a.z+(broom?0:reach*Mathf.Cos(yaw));
                        h.y=broom?0:action=="plunge"?.22f+.065f*Mathf.Sin(t*4*Mathf.PI):.34f;
                        h.tx=a.x+.91f*Mathf.Sin(yaw+.23f*(i-2));h.tz=a.z+.91f*Mathf.Cos(yaw+.23f*(i-2));
                    }
                    // Contact while watched, then in the player's own hands.
                    state.player=oldPlayer;
                    fp.Hide();cast.Sync(state,.04f);inventory.Sync(state,stage);
                    for(int i=0;i<peers.Length;i++)Check(cast.people[peers[i].id],handles[i],action);
                    if(frame==7||frame==14){
                        view.transform.position=Space3.P(frame==7?0:-1.9f,1.28f,-7.25f);
                        view.transform.LookAt(Space3.P(0,.81f,-4.86f));
                        SaveFrame(Path.Combine(path,action+"-class-"+frame+".png"));
                    }
                    var p=peers[2];
                    state.player=p;
                    state.cam=new CameraState{x=p.x,y=1.53f,z=p.z,fov=62,pitch=.91f,body=p.bodyYaw,yaw=p.yaw};
                    view.transform.SetPositionAndRotation(state.cam.Position,state.cam.Rotation);
                    cast.people[p.id].root.SetActive(false);
                    fp.Sync(state,.04f);
                    Check(fp.hands,handles[2],action);
                    if(frame==8||frame==15){
                        SaveFrame(Path.Combine(path,action+"-view-"+frame+".png"));
                        yield return null;
                    }
                }
            }
            state.actors=oldActors;state.player=oldPlayer;state.cam=oldCam;state.tools=oldTools;
            ApplyFrame(0);
            Debug.Log("QA tool tracking "+count+" contacts, maximum positional error "+maxOffset*1000+" mm.");
        }
    }
}
#endif

