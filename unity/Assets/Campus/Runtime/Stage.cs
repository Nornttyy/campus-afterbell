using System;
using System.Collections;
using System.Collections.Generic;
using UnityEngine;
using UnityEngine.Rendering;
using Object=UnityEngine.Object;

namespace AfterBell
{
    public sealed class Stage : IDisposable
    {
        public readonly GameObject root;
        public readonly Lesson lesson=new Lesson();
        public readonly Grounding grounding;
        readonly Irradiance lightMaps=new Irradiance();public readonly Atlas local=new Atlas();
        public string error;
        public CampusHead head;
        public string key;
        public bool ready;
        public float progress;
        public readonly List<Renderer> batches=new List<Renderer>();
        readonly List<Mesh> meshes=new List<Mesh>();
        readonly List<Material> materials=new List<Material>();
        readonly Dictionary<string,List<Material>> keys=new Dictionary<string,List<Material>>();
        readonly Dictionary<string,float> values=new Dictionary<string,float>();
        readonly Color[] palette=new Color[4*256];
        readonly Matrix4x4[] matrices=new Matrix4x4[256],inverse=new Matrix4x4[256];
        readonly float[] slides=new float[128],books=new float[128];
        readonly bool[] pens=new bool[128];
        readonly Vector3 margin=new Vector3(28,2.6f,30);
        Texture2D transforms;
        Selection selector;
        static readonly Hit blank=new Hit("none","");
        string preview;
        bool confirmReady;
        static Vector4 Emission(int hex,float power,bool mapped){
            var value=(new Color32((byte)(hex>>16),(byte)(hex>>8),(byte)hex,255));
            Color c=((Color)value).linear*power;
            return new Vector4(c.r,c.g,c.b,mapped?1:0);
        }
        void LightPanel(World w){
            var lift=w.lift;
            string next=!string.IsNullOrEmpty(lift?.targetMap)?lift.targetMap:lift?.selectedMap??"";
            bool ready=!string.IsNullOrEmpty(lift?.selectedMap)&&lift.canTravel;
            if(preview==next&&confirmReady==ready)return;
            preview=next;confirmReady=ready;
            foreach(var pair in keys){
                string k=pair.Key;
                Vector4 em;
                if(k=="confirm")em=Emission(ready?0xb62c39:0,1,false);
                else if(k=="confirmFace")em=Emission(ready?0xf28b96:0x818b96,1,true);
                else{
                    bool face=k.StartsWith("face#"),current=k.Substring(5)==w.map,select=k.Substring(5)==preview;
                    em=face?
                        Emission(current?0xffed76:select?0xff2736:0xaabddb,current?2.6f:select?2.5f:1.04f,true):
                        Emission(current?0xe7c747:select?0xe22638:0,1,false);
                }
                foreach(var m in pair.Value)m.SetVector("_Emissive",em);
            }
        }
        bool initialized,modified;
        public uint OccluderRevision{get;private set;}
        public Street street{get;private set;}
        readonly Rules rules;
        public Stage(string level,Rules owner){
            key=level;rules=owner;
            root=new GameObject("Floor "+level);
            grounding=new Grounding(root.transform);
            root.SetActive(false);
        }
        public IEnumerator Load(World w,Atlas shared){
            progress=.05f;
            var asset=new Chunk();
            yield return asset.Read(key+".camp");
            if(asset.error!=null){error=asset.error;yield break;}
            head=JsonUtility.FromJson<CampusHead>(asset.json);
            Chunk bank=null;
            if(!string.IsNullOrEmpty(head.bank)){
                if(!head.bank.StartsWith(head.map+"-",StringComparison.Ordinal)||head.bank.IndexOfAny(new[]{'/','\\',':','?'})>=0||!head.bank.EndsWith(".geom",StringComparison.Ordinal)){
                    error="Invalid layout bank";yield break;
                }
                Chunk.Prime(head.bank);
                bank=new Chunk();
            }
            progress=.23f;lightMaps.Configure(head,w,asset);
            if(!shared.ready){yield return shared.Load("shared");if(shared.error!=null){error=shared.error;yield break;}}
            progress=.49f;
            yield return local.Load(head.map);
            if(local.error!=null){error=local.error;yield break;}
            if(bank!=null){
                yield return bank.Read(head.bank);
                if(bank.error!=null){error=bank.error;yield break;}
                if(JsonUtility.FromJson<CampusHead>(bank.json).map!=head.map){error="Layout bank mismatch";yield break;}
            }
            var layout=new LayoutStream(head,asset,bank);
            progress=.67f;
            if(head.map=="bus")street=new Street(rules);
            transforms=new Texture2D(4,256,TextureFormat.RGBAFloat,false,true){filterMode=FilterMode.Point,wrapMode=TextureWrapMode.Clamp,name="Campus joints"};
            Set(0,Matrix4x4.identity);
            for(int i=0;i<head.rigs.Length;i++){
                var r=head.rigs[i];
                r.origin=Space3.V(r.pivot);r.travel=Space3.V(r.delta);
                if(!int.TryParse(r.id,out r.seat))r.seat=-1;
                r.key=r.k.StartsWith("dorm")||r.k.StartsWith("toilet")?r.k+r.id:r.id;

            }
            SeatLayout(w.seats);
            foreach(var trigger in head.hits){
                trigger.bounds=Geometry.Box(trigger.box,true); trigger.bounds.Expand(.025f);
                trigger.hit=new Hit(trigger.kind,trigger.id);
            }
            var shader=Resources.Load<Shader>("CampusSurface");
            if(!shader||!shader.isSupported){error="Campus surface shader unavailable";yield break;}
            double deadline=Time.realtimeSinceStartupAsDouble+.009;
            for(int i=0;i<head.meshes.Length;i++){
                Surface s=head.meshes[i];
                Texture2D texture=shared.Get(s.key)??local.Get(s.key);
                if(!texture){error="Missing map texture "+s.key;yield break;}
                Mesh mesh=Geometry.Read(layout.SurfaceData(s),s,margin);
                meshes.Add(mesh);
                Material mat=Geometry.Paint(shader,s,texture,s.label=="street"?street.texture:transforms);materials.Add(mat);
                int finish=s.flags>>10;
                if(finish==20||finish==21)mat.SetInt("_Coverage",0);
                var go=new GameObject((s.label.Length>0?s.label:"Batch")+" "+i);
                go.transform.SetParent(root.transform,false);
                go.AddComponent<MeshFilter>().sharedMesh=mesh;
                var renderer=go.AddComponent<MeshRenderer>();renderer.sharedMaterial=mat;batches.Add(renderer);
                renderer.shadowCastingMode=(s.flags&64)==0?ShadowCastingMode.Off:ShadowCastingMode.On;
                renderer.receiveShadows=true;renderer.motionVectorGenerationMode=MotionVectorGenerationMode.ForceNoMotion;
                renderer.lightProbeUsage=LightProbeUsage.Off;renderer.reflectionProbeUsage=ReflectionProbeUsage.Off;
                if(s.label.StartsWith("lift#")||s.label.StartsWith("face#")||s.label.StartsWith("confirm")){
                    if(!keys.TryGetValue(s.label,out var list))keys[s.label]=list=new List<Material>();
                    list.Add(mat);
                }
                progress=.67f+.32f*(i+1)/head.meshes.Length;
                if(Time.realtimeSinceStartupAsDouble>=deadline){yield return null;deadline=Time.realtimeSinceStartupAsDouble+.009;}
            }
            if(head.pots!=null&&head.pots.Length>=3)Steam(head.pots);
            if(head.selector)selector=new Selection(layout,head);
            layout.Complete();
            yield return lesson.Enter(this);
            Sync(w,0);
            Debug.Log($"Stage loaded {key} / {head.meshes.Length} batches / {head.rigs.Length} moving parts / {head.hits.Length} targets");
            root.SetActive(true);ready=true;progress=1;
        }
        // The same seed can have different seat coordinates in a shared room.
        // Apply the authoritative seat transform to everything attached to it.
        public void SeatLayout(Seat[] seats){
            foreach(var r in head.rigs){
                r.layout=Matrix4x4.identity;
                if(seats==null||r.seat<0||r.seat>=seats.Length||r.seat>=head.seats.Length)continue;
                if(r.k!="desk"&&r.k!="drawer"&&r.k!="book"&&r.k!="pen")continue;
                var a=head.seats[r.seat];var b=seats[r.seat];
                if(a==null||b==null||a.id!=b.id)continue;
                r.layout=Matrix4x4.TRS(b.Desk,Space3.Y(b.yaw-a.yaw),Vector3.one)*Matrix4x4.Translate(-a.Desk);
            }
        }
        // All plumes share a single mesh. Its vertices store centres so the
        // vertex shader faces the active camera, including the small CCTV view.
        void Steam(float[] poses){
            int n=poses.Length/3;
            var v=new Vector3[n*4];var uv=new Vector2[n*4];var ix=new int[n*6];
            for(int j=0;j<n;j++){
                int a=j*4,b=j*6;
                for(int i=0;i<4;i++){
                    v[a+i]=Space3.P(poses[j*3],poses[j*3+1],poses[j*3+2]);
                    uv[a+i]=new Vector2(i&1,(i>>1)&1);
                }
                ix[b]=a;ix[b+1]=a+1;ix[b+2]=a+2;ix[b+3]=a+1;ix[b+4]=a+3;ix[b+5]=a+2;
            }
            var mesh=new Mesh{name="Steam",vertices=v,uv=uv,triangles=ix};
            var bounds=mesh.bounds;bounds.Expand(1.5f);mesh.bounds=bounds;mesh.UploadMeshData(true);
            var steam=new GameObject("Cooking vapour");steam.transform.SetParent(root.transform,false);
            steam.AddComponent<MeshFilter>().sharedMesh=mesh;meshes.Add(mesh);
            var r=steam.AddComponent<MeshRenderer>();r.shadowCastingMode=ShadowCastingMode.Off;r.receiveShadows=false;
            var m=new Material(Resources.Load<Shader>("Steam"));r.sharedMaterial=m;materials.Add(m);
        }
        void Set(int id,Matrix4x4 m){
            if(matrices[id]==m)return;
            matrices[id]=m;inverse[id]=m.inverse;modified=true;
            // The turning wheels and scenery outside a bus should not
            // invalidate the interior occlusion atlas each frame.
            if(id!=0){
                string kind=head.rigs[id-1].k;
                if(kind!="wheel"&&kind!="station"&&kind!="route")OccluderRevision++;
            }
            int at=id*4;
            for(int k=0;k<3;k++)palette[at+k]=m.GetRow(k);
        }
        static Matrix4x4 Around(Vector3 p,Quaternion rotation)=>Matrix4x4.TRS(p,rotation,Vector3.one)*Matrix4x4.Translate(-p);
        static Matrix4x4 Pitch(Vector3 p,float yaw,float t){
            var axis=Space3.Y(yaw)*Vector3.right;
            return Around(p,Quaternion.AngleAxis(-t*Mathf.Rad2Deg,axis));
        }
        static float Smooth(float current,float target,float dt,bool first,float speed=11)=>
            first||Mathf.Abs(current-target)<.001f?target:Mathf.Lerp(current,target,1-Mathf.Exp(-dt*speed));
        public void Sync(World w,float dt){
            if(w.seats!=null&&w.seats.Length>0&&initialized) SeatLayout(w.seats);
            if(w.paused&&initialized)return;
            if(head.map=="hotpot")Shader.SetGlobalFloat("_BrothTime",w.elapsed);
            if(street!=null){
                street.Sync(w);
                var tube=Shader.GetGlobalVector("_TubeState");
                tube.z=w.stationDistance-w.busDistance;
                Shader.SetGlobalVector("_TubeState",tube);
            }
            LightPanel(w);lesson.Sync(w);
            grounding.Begin(w,head.seats);
            bool litDesk=w.map!="dorm"&&w.map!="night";
            values.Clear();
            foreach(var d in w.doors)values[d.id]=d.value;
            Array.Clear(slides,0,slides.Length);Array.Clear(books,0,books.Length);Array.Clear(pens,0,pens.Length);
            if(w.drawers!=null)foreach(var d in w.drawers)if(int.TryParse(d.id,out int seat)&&seat>=0&&seat<slides.Length)slides[seat]=d.value;
            if(w.books!=null)foreach(var b in w.books)if(int.TryParse(b.id,out int seat)&&seat>=0&&seat<books.Length)books[seat]=b.amount;
            if(w.map=="exam"){
                if(w.player.sit&&w.player.seat>=0&&w.player.seat<pens.Length)pens[w.player.seat]=true;
                foreach(var a in w.actors)if(a.sit&&a.seat>=0&&a.seat<pens.Length)pens[a.seat]=true;
            }
            if(w.penTaken&&w.player.seat>=0)pens[w.player.seat]=true;
            foreach(var actor in w.actors)if(actor.seat>=0&&actor.pen)pens[actor.seat]=true;
            for(int i=0;i<head.rigs.Length;i++){
                var r=head.rigs[i];
                Matrix4x4 m=Matrix4x4.identity;
                var p=r.origin;
                values.TryGetValue(r.key,out float v);
                float tray=r.seat>=0&&r.seat<slides.Length?slides[r.seat]:0;
                switch(r.k){
                    case "bracket":
                        if(w.pa!=null&&w.pa.height>0)
                            m=Matrix4x4.TRS(w.pa.Position,Space3.Y(w.pa.yaw-r.yaw),Vector3.one)*Matrix4x4.Translate(-p);
                        break;
                    case "speaker":
                        if(w.pa!=null&&w.pa.height>0&&r.parentRig>=0)
                            m=matrices[r.parentRig+1]*Matrix4x4.TRS(p,Quaternion.identity,Vector3.one*w.pa.height)*Matrix4x4.Translate(-p);
                        break;
                    case "doors": case "dormDoors": case "toiletDoors": case "knuckle":
                        if(w.departed&&r.id=="front")v=0;
                        m=Around(p,Space3.Y(r.angle*v-r.offset));
                        if(r.parentRig>=0)m=matrices[r.parentRig+1]*m;
                        break;
                    case "lift":
                        m=Matrix4x4.Translate(r.travel*((w.lift?.doorAmount??1)-r.offset));
                        if(r.parentRig>=0)m=matrices[r.parentRig+1]*m;
                        break;
                    case "drawer": m=Matrix4x4.Translate(r.travel*tray);break;
                    case "officeDrawer":
                        r.value=Smooth(r.value,v,dt,!initialized,8);
                        m=Matrix4x4.Translate(r.travel*r.value);break;
                    case "cab":
                        r.value=Smooth(r.value,v,dt,!initialized,8);
                        m=Matrix4x4.Translate(r.travel*r.value-Vector3.right*r.offset);break;
                    case "toiletCabinets": m=Matrix4x4.Translate(r.travel*v);break;
                    case "dormCabinets":
                        Vector3 change=r.travel*v;
                        float scale=Mathf.Clamp01((r.limit-change.y)/r.height);
                        m=Matrix4x4.TRS(p+change,Quaternion.identity,new Vector3(1,scale,1))*Matrix4x4.Translate(-p);
                        break;
                    case "pen":
                        if(pens[r.seat])m=Matrix4x4.Translate(Vector3.down*200);
                        break;
                    case "book":
                        var seat=head.seats[r.seat];
                        float y=seat.yaw,t=books[r.seat],angle=Mathf.Lerp(Mathf.PI*.5f,.025f,t);
                        bool raised=Mathf.Abs(p.x-seat.deskX)+Mathf.Abs(-p.z-seat.deskZ)<.1f;
                        float old=r.offset;
                        float shift=((t>.5f?1:0)-(raised?1:0))*.268f;
                        Vector3 offset=Space3.P(shift*Mathf.Sin(y),.0113f*(Mathf.Sin(angle)-Mathf.Sin(old)),shift*Mathf.Cos(y));
                        m=Matrix4x4.Translate(offset)*Pitch(p,y,angle-old);break;
                    case "busSlide":
                        var slide=r.travel*Mathf.Clamp01(tray/.12f);
                        slide.y=r.travel.y*Mathf.Clamp01((tray-.12f)/.88f);
                        m=Matrix4x4.Translate(slide);break;
                    case "busFold":m=Pitch(p,r.yaw,r.angle*tray);break;
                    case "hook":
                        if((w.hookBits&(1<<r.seat))!=0)m=Matrix4x4.Translate(Vector3.down*200);
                        break;
                    case "bin":case "cooler":
                        var lids=r.k=="bin"?w.binLids:w.coolerLids;
                        float open=lids!=null&&r.seat>=0&&r.seat<lids.Length?lids[r.seat]:0;
                        r.value=Smooth(r.value,open,dt,!initialized,r.k=="bin"?12:11);
                        m=Pitch(p,r.yaw,r.angle*r.value);
                        break;
                    case "wheel":
                        m=Around(p,Quaternion.AngleAxis(-Mathf.Repeat(w.busDistance/.60f,Mathf.PI*2)*Mathf.Rad2Deg,Vector3.forward));break;
                    case "station":m=Matrix4x4.Translate(Vector3.right*(w.stationDistance-w.busDistance));break;
                    case "route":continue;
                }
                var matrix=r.layout*m;
                Set(i+1,matrix);
                if(r.k=="book"||r.k=="pen"){
                    grounding.SchoolObject(r.k,r.seat,matrix.MultiplyPoint3x4(p),r.k=="book"?Mathf.Lerp(Mathf.PI*.5f,.025f,books[r.seat]):0,w.map=="bus",litDesk);
                }
            }
            if(modified){transforms.SetPixels(palette);transforms.Apply(false,false);modified=false;}
            initialized=true;
        }
#if UNITY_EDITOR || CAMPUS_TESTS
        public Matrix4x4 InspectRig(int i)=>matrices[i+1];
#endif
        public float Amount(int seat)=>seat<0||seat>=slides.Length?0:slides[seat];
        public float CoolerAngle(int id){
            foreach(var r in head.rigs)if(r.k=="cooler"&&r.seat==id)return Mathf.Abs(r.angle)*r.value;
            return 0;
        }
        public float DeskAmount(string desk){
            foreach(var r in head.rigs)if(r.k=="officeDrawer"&&r.id==desk)return r.value;
            return 0;
        }
        public Hit Aim(Ray ray,World w,ref float nearest){
            if(selector!=null)return selector.Aim(ray,w,inverse,ref nearest)??blank;
            Hit best=null;
            foreach(var t in head.hits){
                var inv=inverse[t.rig+1];
                var localRay=t.rig<0?ray:new Ray(inv.MultiplyPoint3x4(ray.origin),inv.MultiplyVector(ray.direction));
                if(!t.bounds.IntersectRay(localRay,out float dist)||dist<.025f||dist>=nearest)continue;
                float reach=2.48f;
                switch(t.kind){
                    case "bell":case "lift":case "lift-confirm":case "locker":
                        if(w.stage!="gathering")continue;break;
                    case "book":case "pen":
                        if(w.drawer||!w.player.sit||!int.TryParse(t.id,out var id)||w.player.seat!=id)continue;break;
                    case "desk":case "drawer":
                        if(!w.player.sit&&w.map!="cleanup")continue;break;
                    case "chair":case "bed":if(w.player.sit||w.lobby=="teacher")continue;break;
                    case "hook":case "bin":case "wheel":case "computer":case "toiletCabinets":case "dormCabinets":case "knuckle":case "busSlide":case "busFold":case "station":case "route":continue;
                    case "radio":reach=3.4f;break;
                    case "toiletDoors":if(w.player.sit)reach=3.65f;break;
                }
                if(dist>reach)continue;
                nearest=dist;best=t.hit;
            }
            return best;
        }
        public void Dispose(){
            if(root){root.SetActive(false);Object.Destroy(root);}
            foreach(var mat in materials)Object.Destroy(mat);
            foreach(var mesh in meshes)Object.Destroy(mesh);
            street?.Dispose();grounding.Dispose();lesson.Dispose();local.Dispose();lightMaps.Dispose();
            if(transforms)Object.Destroy(transforms);
        }
    }
}
