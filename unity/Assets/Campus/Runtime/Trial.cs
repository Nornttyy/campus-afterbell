#if UNITY_EDITOR || CAMPUS_TESTS
using System;
using System.IO;
using System.Collections;
using UnityEngine;
namespace AfterBell
{
    public sealed partial class CampusGame
    {
        // Compose the menu from the same lit stage, character palette and item rigs.
        IEnumerator Cover(string path){
            Actor Add(int id,string type,float x,float z,float yaw,float look,string held=""){
                bool teacher=type=="teacher";
                return new Actor{id=id,variant=type,x=x,z=z,bodyYaw=Mathf.PI+yaw,lookYaw=look,lookPitch=.1f,held=held,walk=true,run=true,speed=3.35f,
                    throwAge=999,attackAge=999,kind=teacher?"teacher":"student",captivity="free"};
            }
            var crowd=new System.Collections.Generic.List<Actor>(state.actors);
            crowd.RemoveAll(a=>a.id==-1||a.z<-4&&a.x>2);
            crowd.RemoveAll(a=>a.z<-4);
            var chairs=new Seat[stage.head.seats.Length];
            for(int i=0;i<chairs.Length;i++){
                var s=stage.head.seats[i];
                if(s.z< -4)chairs[i]=new Seat{id=s.id,deskX=s.deskX,deskZ=s.deskZ,supportHeight=-35};
            }
            stage.SeatLayout(chairs);stage.Sync(state,0);
            Actor boy=Add(101,"boy",1.51f,-4.47f,.13f,-.26f,"snack"),girl=Add(102,"girl",.61f,-4.18f,.32f,-.36f);
            Actor glasses=Add(103,"glasses",2.52f,-3.92f,-.28f,.24f),pony=Add(104,"ponytail",-.46f,-3.97f,.66f,-.35f);
            Actor teacher=Add(-1,"teacher",1.47f,-2.12f,-.28f,-.03f);teacher.y=.14f;
            teacher.casting=.36f;girl.breathing=true;girl.blow=.243f;pony.held="drink";
            crowd.AddRange(new[]{boy,glasses,pony,girl,teacher});
            state.actors=crowd.ToArray();cast.Sync(state,0);
            foreach(var a in crowd)cast.people[a.id].phase=.042f*(a.id%9+2);
            for(int i=0;i<4;i++){
                if(i==2){girl.breathing=false;girl.blow=0;girl.held="drink";teacher.casting=.32f;}
                if(i==3){boy.held="";boy.jumpHeight=.16f;boy.y=.15f;}
                cast.Sync(state,.083f);effects.Sync(state);
                view.transform.position=Space3.P(i==1?2.18f:2.2f,i==1?1.15f:1.25f,i==1?-6.55f:-6.44f);
                view.transform.rotation=Space3.Look(i==1?-.073f:-.071f,i==1?.09f:.089f,-.041f);view.fieldOfView=i==1?55:61;
                SaveFrame(Path.Combine(path,"cover"+i+".png"),2400,1350);yield return null;
            }
        }
        IEnumerator AirTest(string path,string name){
            string id=Path.Combine(path,name+"-");
            Item At(float side,float lift,float depth){
                Vector3 p=view.transform.TransformPoint(side,lift,depth);
                return new Item{id=22,x=p.x,y=p.y,z=-p.z,radius=.21f,lifetime=3,density=1};
            }
            void save(string kind){
                ApplyFrame(0);SaveFrame(id+kind+".png");
                Debug.Log("QA air "+kind+" "+effects.visible+" visible, "+effects.livePowder+" dust.");
            }
            state.bubbles=new[]{At(-.26f,0,1.4f),At(.26f,0,1.4f)};
            state.bubbles[0].kind="orange";
            save("bubbles");yield return null;
            state.bubbles=null;
            var c=At(0,-.25f,1.85f);
            state.effects=new[]{new Effect{type="chalk-hit",x=c.x,y=c.y,z=c.z,projectile="eraser"}};
            save("impact");yield return null;
            state.effects=null;state.sceneElapsed+=.16f;save("dust");yield return null;
            state.sceneElapsed+=.6f;
            var m=At(0,-1.1f,3);m.age=2.1f;m.radius=1.6f;
            state.smokes=new[]{m};save("smoke");yield return null;
            state.smokes=null;m.z-=Mathf.Cos(state.cam.yaw)*85;m.x+=Mathf.Sin(state.cam.yaw)*85;
            state.smokes=new[]{m};save("hidden");yield return null;
            state=rules.Step(new InputPacket{dt=0,aspect=16f/9});effects.Reset();ApplyFrame(0);
        }
        IEnumerator Trial(string path,string name){
            string id=Path.Combine(path,name+"-");
            int frame=0;
            void sample(string label){
                string brief="Crumbs "+fragments.count+" SFX "+foley.issued+" bites "+foley.biteStarts+" Frame "+frame+" "+name+" "+label+" "+state.role+" "+fp.clip+" pitch "+state.cam.pitch.ToString("F2")+" seat "+state.player.sit+" drawer "+state.drawer+" selected "+state.selected+" held "+state.holding+" intent "+state.intent?.use;
                Debug.Log(brief);if(label=="drawer")Debug.Log(inventory.TestDrawer(state,view));
                File.AppendAllText(id+"frames.txt",brief+"\n");
                File.WriteAllText(id+label+".json",rules.lastResult);
                SaveFrame(id+label+".png");
            }
            void send(InputPacket packet,int repeat=1){
                packet.dt=1f/30;packet.aspect=16f/9;
                for(int i=0;i<repeat;i++){Advance(packet);frame++;}
            }
            send(new InputPacket{aim=true,pitch=.93f,yaw=state.cam.yaw},6);
            sample("desk");yield return null;
            if(state.role=="student"&&(state.map=="classroom"||state.map=="bus"||state.map=="toilet"||state.map=="computer"||state.map=="hotpot")){
                send(new InputPacket{e=true});send(new InputPacket(),18);sample("drawer");yield return null;
                send(new InputPacket{command="slot",slot=state.items.Length>1?1:0});
                send(new InputPacket(),16);
                sample("take");yield return null;
                send(new InputPacket{primary=true},22);
                sample("bite");yield return null;
                send(new InputPacket(),4);
                if(state.selected=="snack"){
                    send(new InputPacket(),7);
                    sample("release");
                    send(new InputPacket{primary=true},4);sample("replay");send(new InputPacket(),11);
                }
            }
            if(state.role=="teacher"){
                send(new InputPacket{primary=true},3);sample("chalk");yield return null;
                send(new InputPacket(),24);
                send(new InputPacket{secondary=true},3);sample("eraser");yield return null;
                send(new InputPacket(),21);
            }
            send(new InputPacket{jump=true});send(new InputPacket{aim=true,yaw=state.cam.yaw,pitch=1.21f},15);
            sample("rise");yield return null;
            send(new InputPacket{z=1},15);sample("forward");yield return null;
            send(new InputPacket{crouch=true,z=1},15);sample("crawl");yield return null;
            send(new InputPacket{crouch=true,jump=true},3);sample("crawlspace");yield return null;
            send(new InputPacket(),6);
        }
    }
}

#endif
