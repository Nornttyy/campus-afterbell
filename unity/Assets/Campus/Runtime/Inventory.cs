using System;
using System.Collections;
using System.Collections.Generic;
using System.IO;
using UnityEngine;
using UnityEngine.Rendering;
using Object=UnityEngine.Object;
namespace AfterBell
{
    [Serializable] public class Template {
        public string name;
        public Surface[] meshes;
        public float[] bounds;
        [NonSerialized] public Bounds box;
        [NonSerialized] public Mesh[] geometry;
        [NonSerialized] public Material[] materials;
        [NonSerialized] public Stack<GameObject> pool;
    }
    [Serializable] public class Socket {
        public string key,layout,id;
        public int slot;
        public float[] x,end;
        [NonSerialized] public Matrix4x4 local;
        [NonSerialized] public Vector3 travel;
        public void Init(){
            // Column-major Three.js coordinates are reflected about Z.
            local=new Matrix4x4();
            for(int col=0;col<4;col++)for(int row=0;row<4;row++)local[row,col]=x[col*4+row]*((col==2)^(row==2)?-1:1);
            if(end!=null&&end.Length==16)travel=Space3.P(end[12]-x[12],end[13]-x[13],end[14]-x[14]);
        }
    }
    [Serializable] public class ItemLayout {
        public string label;
        public Socket[] items;
        [NonSerialized] public Dictionary<string,Socket[]> lookup;
    }
    [Serializable] public class ObjectPack {
        public Template[] models;
        public ItemLayout[] fits;
        public Socket[] poses;
    }
    public sealed partial class Inventory : IDisposable
    {
        class Visible {
            public GameObject root;
            public Template template;
            public Hit hit;
            public int serial;
            public Bounds box;
            public Matrix4x4 inv;
            public void Retire(){
                root.SetActive(false);template.pool.Push(root);
            }
        }
        public readonly GameObject root=new GameObject("Interactive objects");
        readonly Dictionary<string,Template> models=new Dictionary<string,Template>();
        readonly Dictionary<string,Socket> anchors=new Dictionary<string,Socket>();
        readonly Dictionary<string,ItemLayout> fits=new Dictionary<string,ItemLayout>();
        readonly Dictionary<long,Visible> current=new Dictionary<long,Visible>();
        readonly List<long> removed=new List<long>();
        int frame;
        Seat[] seats;
        string lastCabinet;
        Socket mount;
        int lastSeat=-2;
        public IEnumerator Load(Atlas atlas){
            var file=new Chunk();
            yield return file.Read("items.camp");
            if(file.error!=null)throw new InvalidDataException(file.error);
            var pack=JsonUtility.FromJson<ObjectPack>(file.json);
            var shader=Resources.Load<Shader>("CampusSurface");
            foreach(var template in pack.models){
                template.pool=new Stack<GameObject>();
                template.box=Geometry.Box(template.bounds);
                template.geometry=new Mesh[template.meshes.Length];
                template.materials=new Material[template.meshes.Length];
                for(int j=0;j<template.meshes.Length;j++){
                    var s=template.meshes[j];var tex=atlas.Get(s.key);
                    if(!tex)throw new InvalidDataException("Missing item texture "+s.key);
                    template.geometry[j]=Geometry.Read(file,s,Vector3.zero);
                    var m=template.materials[j]=Geometry.Paint(shader,s,tex,null,atlas);
                    m.enableInstancing=SystemInfo.supportsInstancing;
                }
                models.Add(template.name,template);
            }
            file.Complete();
            foreach(var fit in pack.fits){
                fit.lookup=new Dictionary<string,Socket[]>();
                foreach(var p in fit.items){
                    p.Init();
                    if(!fit.lookup.TryGetValue(p.key,out var array))array=fit.lookup[p.key]=new Socket[3];
                    if(p.slot>=0&&p.slot<array.Length)array[p.slot]=p;
                }
                fits.Add(fit.label,fit);
            }
            foreach(var pose in pack.poses){pose.Init();anchors.Add(pose.key,pose);}
        }
        GameObject Spawn(Template model){
            if(model.pool.Count>0){
                var recycled=model.pool.Pop();recycled.SetActive(true);return recycled;
            }
            var g=new GameObject(model.name);g.transform.SetParent(root.transform,false);
            for(int j=0;j<model.geometry.Length;j++){
                var part=model.geometry.Length==1?g:new GameObject("surface");
                if(part!=g)part.transform.SetParent(g.transform,false);
                part.AddComponent<MeshFilter>().sharedMesh=model.geometry[j];
                var r=part.AddComponent<MeshRenderer>();r.sharedMaterial=model.materials[j];
                r.lightProbeUsage=LightProbeUsage.Off;r.reflectionProbeUsage=ReflectionProbeUsage.Off;
                r.motionVectorGenerationMode=MotionVectorGenerationMode.ForceNoMotion;
            }
            return g;
        }
        static long Tag(int type,int id)=>((long)type<<32)|(uint)id;
        static Quaternion Rotate(float x,float y,float z,bool yFirst=false){
            var a=Quaternion.AngleAxis(-x*Mathf.Rad2Deg,Vector3.right);
            var b=Space3.Y(y);
            return (yFirst?b*a:a*b)*Quaternion.AngleAxis(z*Mathf.Rad2Deg,Vector3.forward);
        }
        static readonly Vector3 up=Vector3.up;
        public void Clear(){
            foreach(var v in current.Values)v.Retire();current.Clear();
            ClearTraps();lastCabinet=null;lastSeat=-2;mount=null;seats=null;
        }
        Visible Place(long id,string name,Vector3 position,Quaternion rotation,Vector3 scale,string interact=null,string key=null){
            if(name==null||!models.TryGetValue(name,out var model))return null;
            if(!current.TryGetValue(id,out var item)||item.template!=model){
                item?.Retire();
                item=new Visible{root=Spawn(model),template=model,box=model.box};
                item.box.Expand(.033f);current[id]=item;
            }
            item.serial=frame;
            var t=item.root.transform;
            t.SetPositionAndRotation(position,rotation);t.localScale=scale;
            if(interact==null)item.hit=null;
            else{
                if(item.hit==null||item.hit.kind!=interact||item.hit.id!=key)item.hit=new Hit(interact,key);
                item.inv=t.worldToLocalMatrix;
            }
            return item;
        }
        string Model(Item a,string prefix=""){
            var action=a.action;
            string k=prefix+action;
            if(!string.IsNullOrEmpty(a.dish)&&(action=="hotpotPlate"||action=="hotpotBite"||action=="foodWaste")){
                string special=k+":"+a.dish;
                if(models.ContainsKey(special))return special;
            }
            return k;
        }
        void Drawer(World w,Stage stage){
            if(w.map=="exam"&&w.exam!=null&&!w.exam.complete&&!w.office)return;
            var a=w.player;
            if(!a.sit||a.lying||a.captivity!="free"||w.contents==null||w.contents.Length==0||seats==null)return;
            string location=w.office?w.officeId:w.map;
            bool cabinet=w.map=="toilet"||w.map=="dorm"||w.map=="bus";
            if(!w.office&&(!cabinet&&w.map=="playground"||a.seat<0||a.seat>=seats.Length))return;
            if(lastSeat!=a.seat||lastCabinet!=location){
                lastSeat=a.seat;lastCabinet=location;
                string key=w.office?"office-"+w.officeId:cabinet?"cab-"+w.map+"-"+a.seat:
                    w.map=="hotpot"||w.map=="computer"?w.map:"classroom";
                anchors.TryGetValue(key,out mount);
            }
            if(mount==null||!fits.TryGetValue(mount.layout,out var layout))return;
            var t=mount.local;
            float pos=stage.Amount(a.seat);
            if(w.office)pos=stage.DeskAmount(w.officeId);
            var offset=mount.travel*pos;
            t=Matrix4x4.Translate(offset)*t;
            if(!w.office&&!cabinet){
                var seat=seats[a.seat];
                var desk=Space3.P(seat.deskX,a.y,seat.deskZ);
                t=Matrix4x4.TRS(desk,Space3.Y(seat.yaw),Vector3.one)*t;
            }
            foreach(var content in w.contents){
                if(content.id==w.slot||content.id<0||content.id>2||string.IsNullOrEmpty(content.action))continue;
                if(!layout.lookup.TryGetValue(content.action,out var slots))continue;
                var slot=slots[content.id];
                if(slot==null)continue;
                var m=t*slot.local;
                Place(Tag(1,content.id),Model(content),m.GetColumn(3),m.rotation,m.lossyScale,w.drawer?"item":null,content.id.ToString());
            }
        }
        void Tool(Item a){
            var pose=new ToolPose(a);
            string key=a.action=="plunger"?(a.own?"pump-view":"pump"):a.action;
            Place(Tag(7,a.id),key,pose.origin,pose.turn,Vector3.one);
        }
        public void Sync(World w,Stage stage){
            frame++;
            if(w.seats!=null&&w.seats.Length!=0){seats=w.seats;lastSeat=-2;}
            Drawer(w,stage);BuildTraps(w);
            if(w.ground!=null)foreach(var a in w.ground){
                Quaternion rotation=a.rotation!=null&&a.rotation.Length==4?
                    new Quaternion(-a.rotation[0],-a.rotation[1],a.rotation[2],a.rotation[3]):Rotate(a.settled?0:a.spinX,a.yaw,a.settled?0:a.spinZ,true);
                string name=w.map=="toilet"&&a.action=="plunger"?"mounted:plunger":Model(a,"loose:");
                Place(Tag(2,a.id),name,a.Position,rotation,Vector3.one,"ground-item",a.id.ToString());
            }
            if(w.meals!=null)foreach(var a in w.meals)
                Place(Tag(3,a.id),"meal:"+a.action,a.Position,Quaternion.identity,Vector3.one,"meal",a.id.ToString());
            if(w.chalks!=null)foreach(var a in w.chalks){
                if(a.dead||a.windup>0||a.kind=="vertical"||a.kind=="horizontal")continue;
                string kind=string.IsNullOrEmpty(a.kind)?"chalk":a.kind;
                var rotation=kind=="eraser"?Rotate(a.age*9,a.yaw,a.age*4):Quaternion.FromToRotation(up,Space3.P(a.vx,a.vy,a.vz));
                Place(Tag(4,a.id),kind,a.Position,rotation,Vector3.one);
            }
            if(w.projectiles!=null)foreach(var a in w.projectiles){
                var kind=string.IsNullOrEmpty(a.kind)?"smoke":a.kind;
                var turn=Rotate(a.settled?Mathf.PI*.5f:a.spinX,0,a.settled?0:a.spinZ);
                Place(Tag(5,a.id),kind,a.Position,turn,Vector3.one*(a.settled?1.63f:1));
            }
            if(w.stock!=null&&seats!=null)foreach(var a in w.stock){
                if(a.id<0||a.id>=seats.Length)continue;
                var desk=seats[a.id];var q=Space3.Y(desk.yaw);
                Place(Tag(6,a.id),a.action,desk.Desk+q*new Vector3(0,.69f,.65f),q,Vector3.one,"clean-stock","clean-stock-"+a.id);
            }
            if(w.tools!=null)foreach(var a in w.tools)Tool(a);
            if(w.bowls!=null)foreach(var a in w.bowls)
                Place(Tag(9,a.id),Model(a),a.Position,Space3.Y(a.yaw),Vector3.one);
            if(w.chilled!=null)foreach(var a in w.chilled){
                if(stage.CoolerAngle(a.id/3)>.75f)
                    Place(Tag(8,a.id),"cooler:"+a.action,a.Position,Quaternion.identity,Vector3.one,"cooler-item",a.id.ToString());
            }
            if(w.servings!=null)foreach(var a in w.servings)
                Place(Tag(20+a.slot,a.id),"soup:"+a.kind+":"+a.dish,a.Position,Space3.Y(a.yaw),Vector3.one*2.5f,"hotpot",a.slot.ToString());
            removed.Clear();
            foreach(var entry in current)if(entry.Value.serial!=frame){entry.Value.Retire();removed.Add(entry.Key);}
            foreach(var key in removed)current.Remove(key);
        }
        internal string TestDrawer(World w,Camera view){
            string record=$"QA tray {w.level} seats {seats?.Length} actor {w.player.seat} at {w.cam.Position} exam {w.exam!=null} office {w.office} mount {mount?.layout}";
            if(w.contents!=null)foreach(var x in w.contents){
                if(current.TryGetValue(Tag(1,x.id),out var obj)){
                    record+=$" {x.action} at {obj.root.transform.position} visible {obj.root.activeSelf} projected {view.WorldToViewportPoint(obj.root.transform.position)}";
                }else record+=$" {x.action} missing";
            }
            return record;
        }
#if UNITY_EDITOR || CAMPUS_TESTS
        public bool SlotCentre(int id,out Vector3 pos){
            pos=default;
            if(!current.TryGetValue(Tag(1,id),out var item)||item.hit==null)return false;
            pos=item.root.transform.TransformPoint(item.box.center);
            return true;
        }
#endif
        public GameObject Target(string kind,string id){
            foreach(var prop in current.Values)if(prop.hit!=null&&prop.hit.kind==kind&&prop.hit.id==id)return prop.root;
            return null;
        }
        public Hit Aim(Ray ray,ref float nearest){
            Hit hit=null;
            foreach(var prop in current.Values){
                if(prop.hit==null)continue;
                Vector3 dir=prop.inv.MultiplyVector(ray.direction);
                var local=new Ray(prop.inv.MultiplyPoint3x4(ray.origin),dir);
                if(!prop.box.IntersectRay(local,out float t))continue;
                t/=Mathf.Max(.000001f,dir.magnitude);
                if(t>=nearest||t>2.65f||t<.02f)continue;
                nearest=t;hit=prop.hit;
            }
            return hit;
        }
        public void Dispose(){
            DisposeTraps();
            foreach(var template in models.Values){
                foreach(var m in template.geometry)Object.Destroy(m);
                foreach(var m in template.materials)Object.Destroy(m);
            }
            if(root)Object.Destroy(root);
        }
    }
}
