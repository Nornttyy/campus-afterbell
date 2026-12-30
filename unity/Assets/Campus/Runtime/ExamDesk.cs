using System;
using System.IO;
using System.Collections;
using System.Collections.Generic;
using UnityEngine;
using UnityEngine.Rendering;
using Object=UnityEngine.Object;

namespace AfterBell
{
    // Printed sheets are physical meshes. Only the selected desk needs a live
    // answer mask. A room snapshot never needs to transmit a whole image.
    public sealed class ExamDesk : IDisposable
    {
        readonly Atlas atlas=new Atlas();
        readonly GameObject root=new GameObject("Exam desk");
        readonly MaterialPropertyBlock properties=new MaterialPropertyBlock();
        readonly static Quaternion flat=Quaternion.LookRotation(Vector3.down,Vector3.back);
        readonly MeshRenderer[] slips=new MeshRenderer[3];
        readonly Dictionary<int,MeshRenderer> reading=new Dictionary<int,MeshRenderer>();
        MeshRenderer page;
        Mesh sheet,quad;
        Material print;
        Seat[] seats;
        public string cardSurface;
        public Texture card;
        public float turn;
        int held=-1;
        public IEnumerator Load(){
            yield return atlas.Load("sheets");
            if(atlas.error!=null)throw new InvalidDataException(atlas.error);
            cardSurface=Resources.Load<TextAsset>("CardSurface").text.Trim();
            print=new Material(Resources.Load<Shader>("Exam"));
            print.mainTexture=atlas.Get("page00");print.SetTexture("_Answer",atlas.Get("page10"));
            sheet=Paper(12,6);quad=Paper(1,1);
            page=Surface("Live paper",sheet,.94f,.596f);
            for(int i=0;i<3;i++)slips[i]=Surface("Answer slip "+i,quad,.20f,.32f);
        }
        static Mesh Paper(int nx,int ny){
            var pts=new List<Vector3>();var uv=new List<Vector2>();var ids=new List<int>();
            for(int j=0;j<=ny;j++)for(int i=0;i<=nx;i++){
                float u=i/(float)nx,v=j/(float)ny,x=2*u-1,y=2*v-1;
                float dz=nx==1?0:.001f+.0018f*Mathf.Max(0,1-4*Mathf.Abs(x))*(1-.35f*y*y)+.002f*Mathf.Pow(Mathf.Abs(x),6)+.0025f*Mathf.Pow(Mathf.Max(x*y,0),7);
                pts.Add(new Vector3(u-.5f,v-.5f,-dz));uv.Add(new Vector2(u,v));
                if(i==0||j==0)continue;
                int d=pts.Count-1,b=d-nx-1;
                ids.Add(b-1);ids.Add(b);ids.Add(d);ids.Add(b-1);ids.Add(d);ids.Add(d-1);
            }
            var mesh=new Mesh{name="Paper surface"};
            mesh.SetVertices(pts);mesh.SetUVs(0,uv);mesh.SetTriangles(ids,0,true);mesh.UploadMeshData(true);return mesh;
        }
        MeshRenderer Surface(string name,Mesh mesh,float width,float depth){
            var obj=new GameObject(name);obj.transform.SetParent(root.transform,false);
            obj.transform.localScale=new Vector3(width,depth,1);
            obj.AddComponent<MeshFilter>().sharedMesh=mesh;
            var r=obj.AddComponent<MeshRenderer>();r.sharedMaterial=print;
            r.shadowCastingMode=ShadowCastingMode.Off;r.receiveShadows=true;r.enabled=false;
            return r;
        }
        Texture Slip(int id)=>atlas.Get("slip"+Mathf.Clamp(id,0,11));
        public void Apply(World w,Stage stage,Company cast){
            if(w.seats!=null&&w.seats.Length>0)seats=w.seats;
            foreach(var reader in reading.Values)reader.enabled=false;
            foreach(var actor in w.actors){
                if(!actor.sit||!actor.readingAnswer||actor.captivity!="free"||!cast.people.TryGetValue(actor.id,out var person))continue;
                if(!reading.TryGetValue(actor.id,out var back))reading[actor.id]=back=Surface("Held slip",quad,.20f,.32f);
                Quaternion facing=Space3.Y(actor.bodyYaw);
                back.enabled=true;
                back.transform.SetPositionAndRotation(person.Point(4)+facing*new Vector3(.066f,.125f,.03f),facing*Quaternion.Euler(28.65f,180,4.58f));
                properties.Clear();properties.SetTexture("_MainTex",Texture2D.whiteTexture);back.SetPropertyBlock(properties);
            }
            var p=w.player;var exam=w.exam;
            bool seated=exam!=null&&w.stage=="class"&&p.sit&&!p.office&&p.seat>=0&&p.seat<seats.Length;
            page.enabled=seated;
            foreach(var slip in slips)slip.enabled=false;
            card=null;
            if(!seated){held=-1;return;}
            var desk=seats[p.seat];Quaternion rot=Space3.Y(desk.yaw);
            Vector3 anchor=Space3.P(desk.deskX,0,desk.deskZ);
            page.transform.SetPositionAndRotation(anchor+rot*new Vector3(0,.888f,.035f),rot*flat);
            properties.Clear();properties.SetVector("_Info",new Vector4(exam.answered,exam.hint,1,0));page.SetPropertyBlock(properties);
            if(exam.mode=="card"){
                if(held!=exam.card){
                    turn=Mathf.Clamp(Mathf.DeltaAngle(desk.yaw*Mathf.Rad2Deg,p.yaw*Mathf.Rad2Deg)*Mathf.Deg2Rad,-1.05f,1.05f);
                    held=exam.card;
                }
                card=Slip(held);
            }else held=-1;
            float amount=stage.Amount(p.seat);
            if(!w.drawer||amount<.12f||exam.complete||exam.cards==null||exam.mode=="paper")return;
            for(int i=0;i<Math.Min(3,exam.cards.Length);i++){
                if(exam.cards[i]<0||held>=0&&i==exam.cardSlot)continue;
                var r=slips[i];r.enabled=true;
                r.transform.SetPositionAndRotation(anchor+rot*new Vector3(((exam.cards.Length-1)*.5f-i)*.232f,.671f,.138f+.4f*amount),rot*flat);
                properties.Clear();properties.SetTexture("_MainTex",Slip(exam.cards[i]));r.SetPropertyBlock(properties);
            }
        }
        static bool Over(Ray ray,Transform t,out float distance){
            distance=0;
            if(Mathf.Abs(ray.direction.y)<.00001f)return false;
            distance=(t.position.y-ray.origin.y)/ray.direction.y;
            if(distance<0||distance>4.5f)return false;
            var p=t.InverseTransformPoint(ray.GetPoint(distance));
            return Mathf.Abs(p.x)<=.5f&&Mathf.Abs(p.y)<=.5f;
        }
        public Hit Aim(Ray ray,World w){
            if(!page.enabled||w.exam.mode=="card"||w.slot>=0)return null;
            float nearest=4.5f;Hit hit=null;
            if(!w.drawer&&Over(ray,page.transform,out var d)){
                hit=new Hit("exam-paper",w.player.seat.ToString());nearest=d;
            }
            for(int i=0;i<slips.Length;i++)if(slips[i].enabled&&Over(ray,slips[i].transform,out d)&&d<nearest){
                hit=new Hit("exam-card",i.ToString());nearest=d;
            }
            if(w.exam.copies>=2)return hit;
            foreach(var a in w.actors){
                if(a.Teacher||!a.sit||a.office||(a.examWritten&~w.exam.answered)==0)continue;
                var body=new Bounds(a.Position+Vector3.up*.91f,new Vector3(.63f,1.26f,.67f));
                if(body.IntersectRay(ray,out d)&&d<nearest&&d>.04f){
                    nearest=d;hit=new Hit("exam-copy",a.id.ToString());
                }
            }
            return hit;
        }
        public void Dispose(){
            if(root){root.SetActive(false);Object.Destroy(root);}
            if(quad)Object.Destroy(quad);if(sheet)Object.Destroy(sheet);if(print)Object.Destroy(print);atlas.Dispose();
        }
    }
}
