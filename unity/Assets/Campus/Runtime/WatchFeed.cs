using System;
using System.Collections.Generic;
using UnityEngine;
using UnityEngine.Rendering;
using Object=UnityEngine.Object;

namespace AfterBell
{
    public sealed partial class Inventory
    {
        sealed class Trap:IDisposable {
            public Transform lens,arm,panel;
            public GameObject cone;
            public MeshRenderer led,strip;
            public Material beam;
            public Texture2D reach;
            public readonly byte[] grid=new byte[169];
            public void Dispose(){
                Object.Destroy(beam);Object.Destroy(reach);Object.Destroy(cone);
                if(led)Object.Destroy(led.gameObject);if(strip)Object.Destroy(strip.gameObject);
            }
            public void Visible(bool visible){
                cone.SetActive(visible);lens.gameObject.SetActive(visible);arm.gameObject.SetActive(visible);
            }
        }
        readonly List<Trap> traps=new List<Trap>();
        Mesh hull,lamp;
        Material green,red,black;
        Shader beam;
        Camera observer;
        double nextImage;
        public int channel{get;private set;}
        public RenderTexture picture{get;private set;}

        // One closed frustum for all cameras. The volume shader integrates
        // the ray up to the depth of the first solid surface.
        static Mesh Hull(){
            const int n=40;
            var verts=new Vector3[2*n+2];
            var indices=new int[n*12];
            verts[2*n]=Vector3.zero;verts[2*n+1]=Vector3.back*12;
            for(int i=0;i<n;i++){
                float a=2*Mathf.PI*i/n;
                var v=new Vector3(Mathf.Cos(a),Mathf.Sin(a),0);
                verts[i]=v*.034f;verts[i+n]=verts[n*2+1]+v*(12*Mathf.Tan(15*Mathf.Deg2Rad));
                int j=(i+1)%n,k=i*12;
                indices[k++]=i;indices[k++]=i+n;indices[k++]=j;
                indices[k++]=j;indices[k++]=i+n;indices[k++]=j+n;
                indices[k++]=2*n;indices[k++]=i;indices[k++]=j;
                indices[k++]=2*n+1;indices[k++]=j+n;indices[k++]=i+n;
            }
            var model=new Mesh{name="Surveillance cone",vertices=verts,triangles=indices};model.UploadMeshData(true);
            return model;
        }
        static MeshRenderer Part(Transform parent,Mesh mesh,string name,Vector3 pos,Vector3 size){
            var g=new GameObject(name);
            g.transform.SetParent(parent,false);g.transform.localPosition=pos;g.transform.localScale=size;
            g.AddComponent<MeshFilter>().sharedMesh=mesh;
            var r=g.AddComponent<MeshRenderer>();r.receiveShadows=false;r.shadowCastingMode=ShadowCastingMode.Off;
            r.lightProbeUsage=LightProbeUsage.Off;r.reflectionProbeUsage=ReflectionProbeUsage.Off;
            return r;
        }
        void BuildTraps(World w){
            if(w.cameras==null||w.cameras.Length==0){
                if(traps.Count!=0)ClearTraps();
                return;
            }
            if(!hull){
                hull=Hull();lamp=AirGeometry.Cube();
                var shader=Resources.Load<Shader>("Indicator");
                green=new Material(shader){color=new Color32(153,206,134,255)};
                red=new Material(shader){color=new Color32(255,36,28,255)};
                black=new Material(shader){color=new Color32(81,74,74,255)};
                beam=Resources.Load<Shader>("Beam");
            }
            foreach(var c in w.cameras){
                var pos=Space3.P(c.x,c.y,c.z);
                var rotation=Rotate(c.pitch,c.yaw,0,true);
                var lens=Place(Tag(11,c.id),"camera:head",pos,rotation,Vector3.one,"surveillance",c.key).root.transform;
                var arm=Place(Tag(12,c.id),c.riser?"camera:riser":"camera:mount",pos,Space3.Y(c.wall),Vector3.one,"surveillance",c.key).root.transform;
                var panel=Place(Tag(13,c.id),"camera:panel",Space3.P(c.sx,c.sy,c.sz),Space3.Y(c.angle),Vector3.one,"surveillance",c.key).root.transform;
                if(c.id==traps.Count){
                    var light=Part(root.transform,hull,"Scan "+c.key,Vector3.zero,Vector3.one);
                    var texture=new Texture2D(13,13,TextureFormat.R8,false,true){filterMode=FilterMode.Point,wrapMode=TextureWrapMode.Clamp};
                    var mat=new Material(beam);mat.SetTexture("_Reach",texture);light.sharedMaterial=mat;
                    traps.Add(new Trap{
                        arm=arm,lens=lens,panel=panel,cone=light.gameObject,beam=mat,reach=texture,
                        strip=Part(panel,lamp,"Switch",Space3.P(0,-.073f,.022f),new Vector3(.020f,.006f,.0045f)),
                        led=Part(lens,lamp,"Record",Space3.P(.065f,.101f,.238f),new Vector3(.007f,.0055f,.0045f))
                    });
                }
                var t=traps[c.id];
                t.led.sharedMaterial=c.alarm?red:c.live?green:black;
                t.strip.sharedMaterial=c.alarm?red:c.live||w.surveillance.available?green:black;
                if(t.cone.activeSelf!=c.live)t.cone.SetActive(c.live);
                if(!c.live)continue;
                t.cone.transform.SetPositionAndRotation(c.Eye,rotation);
                t.beam.SetFloat("_Alert",c.alarm?1:0);
                if(c.reach?.Length==169){
                    for(int i=0;i<169;i++)t.grid[i]=(byte)c.reach[i];
                    t.reach.SetPixelData(t.grid,0);t.reach.Apply(false,false);
                }
            }
        }
        public void Monitor(World w,Camera main,Company cast,FirstPerson fp){
            if(w.paused||string.IsNullOrEmpty(w.surveillance?.viewing)||w.cameras==null){channel=0;return;}
            foreach(var c in w.cameras){
                if(!c.viewing||!c.live||c.id>=traps.Count)continue;
                double now=Time.unscaledTimeAsDouble;
                if(channel==c.id+1&&now<nextImage)return;
                channel=c.id+1;nextImage=now+.125;
                if(!observer){
                    observer=new GameObject("CCTV view").AddComponent<Camera>();observer.enabled=false;
                    picture=new RenderTexture(384,216,24,RenderTextureFormat.ARGB32){name="Remote feed",antiAliasing=1};
                    picture.Create();
                }
                observer.CopyFrom(main);observer.enabled=false;
                observer.targetTexture=picture;observer.aspect=16f/9;observer.rect=new Rect(0,0,1,1);
                observer.nearClipPlane=.10f;observer.farClipPlane=55;observer.fieldOfView=79;
                observer.allowMSAA=false;observer.cullingMask&=~(1<<FirstPerson.HandLayer);
                observer.transform.SetPositionAndRotation(c.Eye,Space3.Look(c.yaw,c.pitch));
                var trap=traps[c.id];
                cast.people.TryGetValue(w.player.id,out var local);
                bool handsOn=fp.root.activeSelf;
                try{
                    trap.Visible(false);fp.root.SetActive(false);
                    if(local!=null)local.root.SetActive(true);
                    observer.Render();
                }finally{
                    trap.Visible(true);fp.root.SetActive(handsOn);
                    if(local!=null)local.root.SetActive(false);
                }
                return;
            }
            channel=0;
        }
        void ClearTraps(){
            foreach(var t in traps)t.Dispose();
            traps.Clear();channel=0;
            if(observer){observer.targetTexture=null;Object.Destroy(observer.gameObject);observer=null;}
            if(picture){picture.Release();Object.Destroy(picture);picture=null;}
        }
        void DisposeTraps(){
            ClearTraps();
            if(!hull)return;
            Object.Destroy(hull);Object.Destroy(lamp);Object.Destroy(green);Object.Destroy(black);Object.Destroy(red);
        }
    }

    public sealed partial class CampusGame
    {
        void CameraHUD(World w){
            if(w.role!="teacher"||w.surveillance==null||w.paused)return;
            if(w.surveillance.available)Halo(R(vw-288,vh*.18f,258,32),"可布置陷阱 ×"+w.surveillance.charges,18,TextAnchor.MiddleRight);
            if(inventory.channel==0||!inventory.picture)return;
            float width=Mathf.Min(384,vw*(Mobile?.33f:.40f)),height=width*9/16;
            var r=R(vw*.98f-width,(Mobile?vh*.23f:vh*.96f-height-36),width,height);
            Block(R(r.x-3,r.y-3,width+6,height+38),Milk,5);
            Block(R(r.x,r.y,width,height+32),C(0x182629),2);
            GUI.DrawTexture(r,inventory.picture,ScaleMode.StretchToFill,false);
            Label(R(r.x+11,r.yMax,width-22,32),"监控 "+inventory.channel+"   "+(Mobile?"返回关闭":Key(5)+" 关闭"),17,Milk,TextAnchor.MiddleLeft);
        }
    }
}
