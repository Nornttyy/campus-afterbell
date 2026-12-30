using System;
using System.Collections.Generic;
using UnityEngine;
using UnityEngine.Rendering;
using Object=UnityEngine.Object;

namespace AfterBell
{
    sealed class Effects:IDisposable
    {
        struct Puff {public Vector3 hit;public float birth,scale;}
        sealed class Sprite
        {
            public Transform tr;
            public MeshRenderer renderer;
            public MeshFilter filter;
        }
        readonly GameObject root=new GameObject("World effects");
        readonly List<Sprite> pool=new List<Sprite>();
        readonly MaterialPropertyBlock props=new MaterialPropertyBlock();
        readonly Puff[] puffs=new Puff[6];
        readonly Material film,pink,solid,volume,free;
        readonly Mesh sphere,billboard,box,peel,waveUp,waveSide;
        readonly Camera camera;
        readonly FirstPerson first;
        readonly Company people;
        readonly Fragments chips;
        readonly DepthTextureMode normalDepth;
        readonly Texture3D field;
        static readonly int Shape=Shader.PropertyToID("_FX"),Center=Shader.PropertyToID("_Bounds"),Size=Shader.PropertyToID("_Extent");
        int used,head;
        public int visible=>used;
        public int livePowder{get;private set;}
        public Effects(Camera cam,Company cast,FirstPerson fp,Fragments fragments){
            camera=cam;normalDepth=cam.depthTextureMode;first=fp;people=cast;chips=fragments;
            film=new Material(Resources.Load<Shader>("Air"));
            free=new Material(film);free.SetFloat("_Cull",0);
            pink=new Material(film);pink.SetFloat("_Depth",(float)CompareFunction.Always);pink.renderQueue=3090;
            solid=new Material(free);solid.renderQueue=2450;solid.SetFloat("_Write",1);
            volume=new Material(Resources.Load<Shader>("Smoke"));
            sphere=AirGeometry.Sphere();billboard=AirGeometry.Quad();box=AirGeometry.Cube();
            peel=AirGeometry.Peel();waveUp=AirGeometry.Wave(true);waveSide=AirGeometry.Wave(false);
            var data=new byte[32*32*32];uint seed=17831;
            for(int i=0;i<data.Length;i++){seed=unchecked(seed*1664525+1013904223);data[i]=(byte)(seed>>24);}
            field=new Texture3D(32,32,32,TextureFormat.R8,false){wrapMode=TextureWrapMode.Repeat,filterMode=FilterMode.Bilinear};
            field.SetPixelData(data,0);field.Apply(false,true);
            volume.SetTexture("_Field",field);
        }
        public void Reset(){
            if(camera)camera.depthTextureMode=normalDepth;used=head=0;Array.Clear(puffs,0,puffs.Length);
            foreach(var prop in pool)prop.renderer.enabled=false;
        }
        void Draw(Mesh mesh,Material material,Vector3 pos,Quaternion rotation,Vector3 scale,Vector4 parameters,int layer=0){
            if(used==pool.Count){
                var go=new GameObject("Effect "+used);
                go.transform.SetParent(root.transform,false);
                var m=go.AddComponent<MeshFilter>();var r=go.AddComponent<MeshRenderer>();
                r.shadowCastingMode=ShadowCastingMode.Off;r.receiveShadows=false;
                pool.Add(new Sprite{filter=m,renderer=r,tr=go.transform});
            }
            Sprite a=pool[used++];
            if(a.filter.sharedMesh!=mesh)a.filter.sharedMesh=mesh;
            if(a.renderer.sharedMaterial!=material)a.renderer.sharedMaterial=material;
            if(a.tr.gameObject.layer!=layer)a.tr.gameObject.layer=layer;
            a.tr.SetPositionAndRotation(pos,rotation);a.tr.localScale=scale;
            props.Clear();
            if(material==volume){
                props.SetVector(Center,new Vector4(pos.x,pos.y,-pos.z,pos.y-scale.y*.86f));
                props.SetVector(Size,scale);
            }
            props.SetVector(Shape,parameters);a.renderer.SetPropertyBlock(props);
            a.renderer.enabled=true;
        }
        void Both(Actor a,bool local){
            if(a.blow>0){
                float fill=Mathf.SmoothStep(0,1,Mathf.Clamp01(a.blow)),r=a.radius>0?a.radius:.035f+.88f*fill;
                if(local){
                    if(!a.orange)r=.035f+fill*Mathf.Tan(camera.fieldOfView*Mathf.Deg2Rad*.5f)*.56f*Mathf.Sqrt(camera.aspect*camera.aspect+1)*1.12f;
                    var pos=camera.transform.TransformPoint(0,a.orange?-.13f:-.13f*(1-fill),a.orange?.28f+r*1.08f:.56f);
                    Draw(sphere,a.orange?film:pink,pos,camera.transform.rotation,new Vector3(r,r,a.orange?r:Mathf.Min(.16f,r)),new Vector4(0,1,a.orange?1:0,a.orange?0:fill),first.overlay.enabled?first.layer:0);
                }else{
                    var pos=a.Position+Space3.Y(a.yaw)*new Vector3(0,a.stun>0?1.08f:a.sit?1.42f:1.65f,-.28f-r*1.08f);
                    Draw(sphere,film,pos,Quaternion.identity,Vector3.one*r,new Vector4(0,1,a.orange?1:0,0));
                }
            }
            if(local||(a.flash<=0&&a.stun<=0)||!people.people.TryGetValue(a.id,out Performer rig))return;
            Vector3 center=rig.Point(6);
            if(a.flash>0){
                var p=center+Vector3.up*(a.Teacher?.26f:.22f);
                p+=(camera.transform.position-p).normalized*.21f;
                float radius=(a.Teacher?.94f:.86f)*(.9f+.1f*Mathf.Min(1,a.flash/.2f));
                Draw(billboard,free,p,camera.transform.rotation,Vector3.one*radius,new Vector4(3,1,0,0));
            }
            if(a.stun>0&&!a.still){
                for(int i=0;i<3;i++){
                    float k=elapsed*2.25f+i*Mathf.PI*2/3;
                    var p=center+new Vector3(Mathf.Cos(k)*.39f,(a.Teacher?.65f:.48f)+Mathf.Sin(k)*.11525f+Mathf.Sin(k*2)*.012f,-Mathf.Sin(k)*.3726f);
                    Draw(billboard,free,p,camera.transform.rotation*Quaternion.Euler(0,0,15*Mathf.Sin(k)),Vector3.one*.28f,new Vector4(4,1,0,0));
                }
            }
        }
        float elapsed;
        public void Sync(World w){
            used=0;elapsed=w.elapsed;livePowder=0;
            int clouds=w.smokes?.Length??0;
            var mode=clouds>0||w.HasBeam?normalDepth|DepthTextureMode.Depth:normalDepth;
            if(camera.depthTextureMode!=mode)camera.depthTextureMode=mode;
            if(clouds>0)foreach(var a in w.smokes){
                float r=a.radius<=0?.22f:a.radius,h=r*.83f+.15f;
                Draw(box,volume,a.Position+Vector3.up*(h*.86f),Quaternion.identity,new Vector3(r*1.28f,h,r*1.28f),
                 new Vector4(a.age,a.remaining,a.density,a.id*3.137f));
            }
            if(w.effects!=null)foreach(var e in w.effects)if(e.type=="chalk-hit"){
                puffs[head]=new Puff{hit=Space3.P(e.x,e.y,e.z),birth=w.sceneElapsed,scale=e.projectile=="eraser"?(e.radius>0?e.radius:1.8f)*2.6f:1};
                head=(head+1)%puffs.Length;
            }
            foreach(var puff in puffs){
                float age=w.sceneElapsed-puff.birth;
                if(puff.scale<=0||age>=.55f||age<0)continue;
                livePowder++;
                chips.Powder(puff.hit,age,puff.scale);
                var p=puff.hit+Vector3.up*((.025f+age*.1f)*puff.scale);
                Draw(billboard,free,p,camera.transform.rotation,Vector3.one*((.055f+.38f*(1-Mathf.Exp(-age*7)))*puff.scale),new Vector4(2,Mathf.Pow(1-age/.55f,1.7f)*.8f,0,0));
            }
            if(w.peels!=null)foreach(var a in w.peels){
                var turn=Quaternion.AngleAxis((a.armed?0:-a.spinX)*Mathf.Rad2Deg,Vector3.right)*Space3.Y(a.id*.74f)*Quaternion.AngleAxis((a.armed?0:a.spinZ)*Mathf.Rad2Deg,Vector3.forward);
                Draw(peel,solid,a.Position+Vector3.down*(a.armed?.06f:0),turn,Vector3.one*(a.armed?1.63f:1),new Vector4(6,1,0,0));
            }
            if(w.burps!=null)foreach(var a in w.burps){
                float fade=Mathf.Min(1,Mathf.Min(a.age/.12f,Mathf.Max(0,(a.lifetime-a.age)/.45f)));
                for(int j=0;j<3;j++){
                    float g=.10f+.11f*Mathf.Min(1,a.age/.4f),k=a.age*2+j*2.1f;
                    var p=a.Position+Space3.Y(a.yaw)*new Vector3(Mathf.Sin(k)*.035f,Mathf.Cos(k)*.025f,j*.13f);
                    Draw(sphere,film,p,Space3.Y(a.yaw),new Vector3(g*(1+j*.12f),g*.72f,g*1.25f),new Vector4(1,fade,0,0));
                }
            }
            if(w.chalks!=null)foreach(var a in w.chalks){
                if(a.windup>0||a.dead||(a.kind!="horizontal"&&a.kind!="vertical"))continue;
                bool up=a.kind=="vertical";float fade=1-Mathf.SmoothStep(0,1,a.fadeAge/(up?.85f:.75f));
                var q=Space3.Y(a.yaw)*(up?Quaternion.identity:Quaternion.Euler(10.313f,0,4.87f));
                Draw(up?waveUp:waveSide,free,a.Position+Vector3.up*.22f,q,new Vector3(up?1:1.05f,up?1.35f:1,.8f),new Vector4(5,.98f*fade,0,0));
            }
            Both(w.player,true);
            if(w.actors!=null)foreach(var a in w.actors)Both(a,false);
            if(w.bubbles!=null)foreach(var a in w.bubbles){
                if(a.own)continue;
                float r=a.attached?.28f:a.radius>0?a.radius:.035f+.88f*Mathf.SmoothStep(0,1,a.charge);
                var pos=a.Position+(a.attached?Space3.Y(a.yaw)*Vector3.back*.18f:Vector3.zero);
                float life=a.lifetime<=0?4:a.lifetime;
                Draw(sphere,film,pos,Quaternion.identity,new Vector3(r,a.attached?r*.88f:r,a.attached?r*.72f:r),
                 new Vector4(0,Mathf.SmoothStep(0,1,(life-a.age)/Mathf.Min(.7f,life)),a.kind=="orange"?1:0,0));
            }
            for(int i=used;i<pool.Count;i++)pool[i].renderer.enabled=false;
        }
        public void Dispose(){
            if(camera)camera.depthTextureMode=normalDepth;
            foreach(var a in new Object[]{field,sphere,billboard,peel,box,waveUp,waveSide,film,pink,volume,free,solid,root})Object.Destroy(a);
        }
    }
}
