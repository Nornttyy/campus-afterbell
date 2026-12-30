using System;
using System.Runtime.InteropServices;
using System.Text;
using UnityEngine;

namespace AfterBell
{
    // Only the embedded, build-time bundle can be executed. Commands and state
    // always cross the engine boundary as data. One VM owns one session.
    public sealed class Rules : IDisposable
    {
#if UNITY_WEBGL && !UNITY_EDITOR
        const string Library = "__Internal";
#else
        const string Library = "CampusRules";
#endif
        [DllImport(Library, CallingConvention=CallingConvention.Cdecl)] static extern IntPtr campus_new();
        [DllImport(Library, CallingConvention=CallingConvention.Cdecl)] static extern IntPtr campus_init(IntPtr vm, byte[] program);
        [DllImport(Library, CallingConvention=CallingConvention.Cdecl)] static extern IntPtr campus_step(IntPtr vm, byte[] packet);
        [DllImport(Library, CallingConvention=CallingConvention.Cdecl)] static extern void campus_drop(IntPtr vm);
        IntPtr vm;
        byte[] buffer=new byte[2048];
        public readonly Catalog catalog;
        public string lastResult;
        public Rules()
        {
            vm=campus_new();
            if(vm==IntPtr.Zero)throw new InvalidOperationException("Could not allocate rules context");
            try
            {
#if UNITY_WEBGL && !UNITY_EDITOR
                Decode(campus_init(vm,new byte[1]));
#else
                TextAsset rules=Resources.Load<TextAsset>("Rules");
                if(!rules)throw new InvalidOperationException("Missing Rules.txt");
                var blob=rules.bytes;
                Array.Resize(ref blob,blob.Length+1);
                Decode(campus_init(vm,blob));
                Resources.UnloadAsset(rules);
#endif
                catalog=JsonUtility.FromJson<Catalog>(Send("{\"catalog\":true}"));
            } catch {Dispose();throw;}
        }
        static string Decode(IntPtr address){
            if(address==IntPtr.Zero)throw new InvalidOperationException("Missing rules response");
            string result=Marshal.PtrToStringUTF8(address);
            if(result.Length>0 && result[0]=='!')throw new InvalidOperationException(result.Substring(1));
            return result;
        }
        public string Send(string json){
            int capacity=Encoding.UTF8.GetMaxByteCount(json.Length)+1;
            if(buffer.Length<capacity) Array.Resize(ref buffer,Mathf.NextPowerOfTwo(capacity));
            int n=Encoding.UTF8.GetBytes(json,0,json.Length,buffer,0);buffer[n]=0;
            return Decode(campus_step(vm,buffer));
        }
        public World Step(InputPacket input){
            lastResult=Send(JsonUtility.ToJson(input));
            return JsonUtility.FromJson<World>(lastResult);
        }
        public void Dispose(){
            if(vm!=IntPtr.Zero)campus_drop(vm);
            vm=IntPtr.Zero;
        }
    }

    [Serializable] public class Catalog {public string[] tracks; public Destination[] maps; public Field[] tuning; public Kit[] kits; }
    [Serializable] public class Destination { public string id,title,floor; public int plans; }
    [Serializable] public class Kit { public string id,title,reference; public Technique[] skills; }
    [Serializable] public class Technique { public string name,description; public float cost; }
    [Serializable] public class Field { public string key,label,unit; public float initial,value; }
    [Serializable] public class Hit { public string kind,id,app; public Hit(string type,string key){kind=type;id=key;} }
    [Serializable] public class InputPacket
    {
        public string command,map,role,character,select,app,direction,operation,member;
        public bool reducedMotion,boot,quick,chalkStamina,workshop,layout,confirm;
        public int seed,soloTeammates,slot,skill;
        public float duration,target,dt,aspect,x,z,dx,dy,pitch,yaw;
        public bool e,q,jump,crouch,primary,secondary,aim;
        public Field[] tuning;
        public Hit hit;
        public PanelHit monitor;
        public Playback playback;
        public Stick stick;
        public string connect,endpoint;
        public bool send,disconnect,makeRoom,hostBell,privateRoom,sessionTest;
        public int capacity;
        public string reply,message,nickname,roomTitle,code;
        public string[] packets;
    }
    [Serializable] public class World
    {
        public int boardLesson;public float boardAmount,boardOpacity;
        public string map,title,level,pattern,floor,role,lobby,stage,status,targetKind,targetId,selected,reason,notice;
        public int frame,slot,team,caught,routeSeed;
        public long seed;
        public float time,countdown,stamina,progress,elapsed,sceneElapsed,noticeAlpha,score,goal,actionProgress,heldFor;
        public bool continued,paused,drawer,holding,eating,penTaken,twirling,office,still,hidden,departed;
        public float slide,battery,burp,busDistance,stationDistance;
        public string officeId;
        public string[] items;
        public Guide guide;
        public bool onLift,canStart,grabReady;
        public string verb,useIcon,interactIcon;
        public Address pa;public Contacts contacts;public Actor player;
        public Actor[] actors;
        public CameraState cam;
        public Seat[] seats;public ContactPost[] posts;
        public Element[] doors,drawers,books;
        public ActionHint intent;
        public Rank[] leaderboard;
        public Lift lift;
        public Vision vision;
        public Effect[] effects;
        public Sound[] sounds;
        public Cue[] cues;
        public bool finishBite,usingBite;
        public float biteTime;
        public Item[] ground,meals,peels,burps,bubbles,smokes,chalks,projectiles,contents,tools,stock;
        public ConsoleState pc;
        public ConsoleState[] screens;
        public ExamState exam;
        public float[] coolerLids,binLids;
        public int hookBits;
        public Item[] chilled,servings,bowls;
        public CameraSystem surveillance;
        public WatchUnit[] cameras;
        public bool HasBeam{
            get{if(cameras!=null)foreach(var c in cameras)if(c.live)return true;return false;}
        }
        public Workshop workshop;
        public long sequence;
        public Room room;
        public bool linked,resync;
        public string outbox;
    }
    [Serializable] public class Room {
        public string code,hostId,selfId,stage,map;
        public int maxPlayers;
        public Member[] members;
        public Note[] notes;
        public Options settings;
        public bool Host=>hostId==selfId;
    }
    [Serializable] public class Options {public string title,visibility,bellAccess,workshop; public bool chalkStamina;public float duration,target;public Field[] fields;}
    [Serializable] public class Member {public string role,rolePreference,character,id,name;public bool connected,friendSent,friendReceived;}
    [Serializable] public class Note {public string from,to,text,name;public long seq;}
    [Serializable] public class CameraState
    {
        public float x,y,z,yaw,pitch,roll,fov,body,phase,walk;
        public bool remote;
        public Vector3 Position=>Space3.P(x,y,z);
        public Quaternion Rotation=>Space3.Look(yaw,pitch,roll);
    }
    [Serializable] public class Actor
    {
        public int id,seat,examWritten;public bool readingAnswer;
        public float flash,blow,radius;public bool orange;
        public string kind,variant,held,dish,activity,action,captivity,mood,phase,attackKind,seatSurface;
        public bool classDesk;
        public float x,y,z,eye,yaw,pitch,speed,progress,seatYaw,throwAge,attackAge,jumpHeight;
        public float bodyYaw,lookYaw,lookPitch,ink,stun,casting,gait;
        public bool backwards,still,twirling,office,breathing,sweeping,eating;
        public bool walk,sit,run,crouch,usingItem,sleep,lying,raisedBook,writing,onBed,drawerOpen,pen,reading,carrying;
        public Vector3 Position=>Space3.P(x,y,z);
        public bool Teacher=>kind=="teacher";
    }
    [Serializable] public class Element { public string id;public float value,amount,slide;public bool open,raised; }
    [Serializable] public class Lift { public string phase,targetMap,selectedMap;public bool canTravel,used,disabled,doorClosed;public int inside,total;public float remaining,doorAmount; }
    [Serializable] public class Vision { public bool flashBack;public float flashAlpha,inkAlpha,inkAge,gumAlpha,gumSize;public string gumKind; }
    [Serializable] public class Stick { public float x,y,radius; }
    [Serializable] public class Workshop {public string kit,note; public float energy,frozen,left; public int marks;public bool shield;public Effect[] fx;}
    [Serializable] public class Guide { public string map,location,role,intro,task; public bool teacher; }
    [Serializable] public class ActionHint { public string key,use,back,info; public bool held; }
    [Serializable] public class Rank { public int id; public string name; public float points; public bool caught,isSelf; }
    [Serializable] public class Seat
    {
        public int id,row,col,busDeck,level,roomId;
        public float x,y,z,deskX,deskZ,yaw,supportHeight;
        public string surface,pattern;
        public Vector3 Desk=>Space3.P(deskX,supportHeight,deskZ);
    }
    [Serializable] public class Cue {public float bearing,age;}
    [Serializable] public class Address {
        public float x,y,z,yaw,width,height,gain,age;
        public int activation;public string track,title;public bool run;
        public Vector3 Position=>Space3.P(x,y,z);
    }
    [Serializable] public class Sound {public string kind;public float gain;}
    [Serializable] public class Effect { public string type,text,action,kind,projectile,kit;
        public float x,y,z,radius,tx,ty,tz,left,duration,r,at,floor; public int id,owner,busDeck; public bool attached,pounced;public float windup,yaw;public float[] hops; }
    [Serializable] public class Item {
        public int id,lap,slot,penSeatId;public string action,dish,kind;
        public float x,y,z,yaw,spinX,spinZ,vx,vy,vz,age,duration,radius;
        public float[] rotation;
        public float tx,tz,windup,fadeAge,remaining,lifetime,charge,density;
        public bool attached,own,armed;
        public bool litter,settled,dead,sweeping;
        public Vector3 Position=>Space3.P(x,y,z);
    }
    [Serializable] public class CameraSystem { public int remaining,charges; public bool enabled,available;public string viewing; }
    [Serializable] public class WatchUnit{
        public string key;
        public int id;public float x,y,z,wall,yaw,pitch,sx,sy,sz,angle,ox,oy,oz;
        public bool live,viewing,alarm,riser;
        public int[] reach;
        public Vector3 Eye=>Space3.P(ox,oy,oz);
    }
    [Serializable] public class ConsoleState {
        public int stationId,selectedApp; public bool active,game;
        public string app; public ArcadeGrid snake,arcade;
    }
    [Serializable] public class ArcadeGrid {
        public bool alive;public int score,width,height,wave,time,lines,ghost,type,nextType,lives,remaining;
        public float angle,length,paddle,x,y; public string phase,cargo;
        public GridCell[] ore,body; public GridCell food;public string[] rows,shape,next; public int[] bits;
    }
    [Serializable] public class GridCell { public float x,y,r; public string kind; }
    [Serializable] public class PanelHit { public int id;public bool valid;public float pitch,yaw,fov,u,v; }
    [Serializable] public class Playback { public bool playing,visible;public float mediaTime; }
    [Serializable] public class ExamState {
        public string mode; public bool complete,known,usingCard;public int answered,copies,card,cardSlot,hint,seconds;
        public int[] cards;public Marker tip;public float progress;
    }
    [Serializable] public class Marker { public float x,y,z; }
    public static class Space3
    {
        public static Vector3 P(float x,float y,float z)=>new Vector3(x,y,-z);
        public static Vector3 V(float[] a)=>a!=null&&a.Length>=3?P(a[0],a[1],a[2]):Vector3.zero;
        public static Vector3 XYZ(float[] a)=>new Vector3(a[0],a[1],a[2]);
        public static Quaternion Look(float yaw,float pitch=0,float roll=0)=>Quaternion.Euler(Mathf.Rad2Deg*pitch,180-yaw*Mathf.Rad2Deg,roll*Mathf.Rad2Deg);
        public static Quaternion Y(float v)=>Quaternion.AngleAxis(-v*Mathf.Rad2Deg,Vector3.up);
    }
}
