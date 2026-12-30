#if UNITY_EDITOR || CAMPUS_TESTS
using System.Collections;
using System.IO;
using UnityEngine;
namespace AfterBell
{
    public sealed partial class CampusGame
    {
        // Observe each grip in a full stride with the display shader, as a
        // second player would. Check that the independent lower-body track
        // reaches the feet and that swapping an item does not stop the legs.
        IEnumerator MotionTest(string path){
            var saved=state.actors;
            string[] items={"chips","drink","smoke","pen"};
            string[] roles={"boy","girl","glasses","ponytail"};
            var peers=new Actor[4];
            var first=new Vector3[4];
            var excursion=new float[4];
            fp.Hide();
            int count=Argument("-captureMotion")!=null?60:32;
            var dir=Path.Combine(path,"stride");
            Directory.CreateDirectory(dir);
            for(int i=0;i<4;i++)peers[i]=new Actor{
                id=110+i,kind="student",variant=roles[i],held=items[i],action=items[i],
                captivity="free",seat=-1,throwAge=999,attackAge=999,speed=1.8f,
                x=(i-1.5f)*1.075f,y=.0f,z=-4.60f,bodyYaw=Mathf.PI,walk=true,carrying=true
            };
            // Remove front rows only for the isolated stance check.
            var rear=new Seat[stage.head.seats.Length];
            for(int i=0;i<rear.Length;i++){
                var seat=stage.head.seats[i];
                if(seat.z< -2.6f)rear[i]=new Seat{id=seat.id,deskX=seat.deskX,deskZ=seat.deskZ,supportHeight=-35};
            }
            stage.SeatLayout(rear);
            state.actors=peers;
            for(int k=0;k<=count;k++){
                var dt=count==32?.025f:1/30f;
                float t=k*dt;
                for(int i=0;i<4;i++){
                    peers[i].gait=(t+.17f*i)%.8f;
                    peers[i].bodyYaw=Mathf.PI+(count==32?0:Mathf.Sin(t*Mathf.PI)*.55f);
                }
                stage.Sync(state,dt);cast.Sync(state,dt);stage.grounding.Finish(state,cast,fp);
                for(int i=0;i<4;i++){
                    var p=cast.people[110+i];
                    if(k==0)first[i]=p.Point(0);
                    excursion[i]=Mathf.Max(excursion[i],Vector3.Distance(first[i],p.Point(0)));
                    Confirm(p.current!=null&&p.current.key.StartsWith("hold-"),"Grip active "+roles[i]);
                    if(k==32&&count==32)Confirm(Vector3.Distance(first[i],p.Point(0))<.001f,"stride closure "+roles[i]);
                }
                if(k==0&&Argument("-gripViews")!=null){
                    for(int i=0;i<peers.Length;i++)foreach(float az in new[]{0f,.94f,-.94f}){
                        var a=peers[i];
                        var target=Space3.P(a.x,1,a.z);
                        view.transform.position=target+Space3.P(-Mathf.Sin(az),0,-Mathf.Cos(az))*1.17f;
                        view.transform.LookAt(target);view.fieldOfView=43;
                        SaveFrame(Path.Combine(path,"check-"+roles[i]+"-hold-"+items[i]+(az==0?"-front":az>0?"-side":"-other")+".png"),600,480);
                        yield return null;
                    }
                }
                if(k%8==0||count!=32){
                    view.transform.position=Space3.P(0,.94f,-7.57f);
                    view.transform.LookAt(Space3.P(0,.87f,-4.60f));
                    view.fieldOfView=51;
                    if(count==32)SaveFrame(Path.Combine(path,"grip"+k+".png"));
                    else SaveFrame(Path.Combine(dir,k.ToString("D4")+".jpg"));
                    yield return null;
                }
            }
            for(int i=0;i<4;i++){
                Confirm(excursion[i]>.12f,"Step amplitude "+roles[i]);
                Debug.Log("QA walking with "+items[i]+" foot travel "+excursion[i].ToString("F4")+" m");
            }
            state.actors=saved;
            cast.Sync(state,0);
        }
    }
}
#endif
