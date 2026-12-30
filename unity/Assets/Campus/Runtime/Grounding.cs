using System;
using System.Collections.Generic;
using UnityEngine;
using UnityEngine.Rendering;
using Object=UnityEngine.Object;

namespace AfterBell
{
    // One dynamic mesh under the map root. The WebGL path and the desktop
    // player reuse their lists. This pass needs no shadow map or ray casts.
    public sealed class Grounding : IDisposable
    {
        readonly List<Vector3> verts=new List<Vector3>(1024);
        readonly List<Vector4> coord=new List<Vector4>(1024);
        readonly List<int> indices=new List<int>(1536);
        readonly List<Vector3>[] pads={
            new List<Vector3>(1024),new List<Vector3>(1024),
            new List<Vector3>(1024),new List<Vector3>(1024)
        };
        readonly Vector3[] joints=new Vector3[4];
        readonly Mesh mesh;
        readonly Material paper;
        readonly MeshRenderer draw;
        readonly bool[] flat=new bool[128];
        readonly float[] reach=new float[128];
        readonly Vector3[] center=new Vector3[128];
        readonly bool[] hasBoard=new bool[128];
        Vector3 right,front,origin;
        static readonly int[] Sides={-1,1};
        Seat[] seats;
        ContactPost[] posts;
        public int Count=>verts.Count/4;
        public Grounding(Transform parent){
            var go=new GameObject("Surface contacts");
            go.transform.SetParent(parent,false);
            mesh=new Mesh{name="Moving contacts"};
            mesh.MarkDynamic();
            go.AddComponent<MeshFilter>().sharedMesh=mesh;
            paper=new Material(Resources.Load<Shader>("Grounding"));
            draw=go.AddComponent<MeshRenderer>();
            draw.sharedMaterial=paper;
            draw.shadowCastingMode=ShadowCastingMode.Off;draw.receiveShadows=false;
            draw.lightProbeUsage=LightProbeUsage.Off;draw.reflectionProbeUsage=ReflectionProbeUsage.Off;
        }
        public void Begin(World w,Seat[] source){
            if(w.seats!=null&&w.seats.Length>0)seats=w.seats;
            if(seats==null)seats=source;
            if(w.posts!=null)posts=w.posts;
            verts.Clear();indices.Clear();coord.Clear();
            for(int i=0;i<4;i++)pads[i].Clear();
            Array.Clear(flat,0,flat.Length);Array.Clear(hasBoard,0,hasBoard.Length);
            if(w.map!="night"&&w.map!="dorm"&&posts!=null)foreach(var p in posts)
                if(p!=null)Blob(Space3.P(p.x,p.y+.005f,p.z),Vector3.back,.19f,.19f,.42f,0);
        }
        void Quad(){
            int i=verts.Count;
            indices.Add(i);indices.Add(i+1);indices.Add(i+2);
            indices.Add(i);indices.Add(i+2);indices.Add(i+3);
        }
        void Vertex(Vector3 p,Vector4 data,bool panel){
            verts.Add(p);coord.Add(data);
            for(int i=0;i<4;i++)pads[i].Add(panel?joints[i]:Vector3.zero);
        }
        void Blob(Vector3 p,Vector3 facing,float width,float depth,float shade,float box){
            if(shade<.002f)return;
            Vector3 d=depth*facing,u=width*new Vector3(-facing.z,0,facing.x);
            Quad();
            Vertex(p-u-d,new Vector4(-1,-1,shade,box),false);
            Vertex(p-u+d,new Vector4(-1,1,shade,box),false);
            Vertex(p+u+d,new Vector4(1,1,shade,box),false);
            Vertex(p+u-d,new Vector4(1,-1,shade,box),false);
        }
        void Shoe(Performer p,int side,float floor,float yaw,bool teacher,bool field){
            Vector3 foot=p.Point(side),toe=p.Point(side+2),dir=toe-foot;
            dir.y=0;
            if(dir.sqrMagnitude>.0001f){dir.Normalize();foot=Vector3.Lerp(foot,toe,.54f);}
            else dir=Space3.Y(yaw)*Vector3.back;
            float air=Mathf.Max(0,foot.y-floor-(teacher?.115f:.09f));
            if(air>=.33f)return;
            float fade=1-Mathf.SmoothStep(0,1,Mathf.InverseLerp(.014f,.33f,air));
            float size=((teacher?1.1f:1)+air*1.3f)*(field?1.13f:1);
            foot.y=floor+(field?.011f:.005f);
            Blob(foot,dir,.147f*size,.216f*size,(field?.62f:.49f)*fade,0);
        }
        // Use the very same matrix as the articulated prop. This also
        // follows rotated desks when a shared classroom selects another plan.
        public void SchoolObject(string kind,int id,Vector3 at,float angle,bool coach,bool show){
            if(id<0||id>=seats.Length||id>=flat.Length||at.y< -5||seats[id]==null)return;
            var desk=seats[id];var facing=Space3.Y(desk.yaw)*Vector3.back;
            if(kind=="book"){
                Vector3 deskPoint=desk.Desk;
                deskPoint.y=at.y-.0113f*Mathf.Sin(angle);
                center[id]=deskPoint;hasBoard[id]=true;
                reach[id]=Vector3.Dot(at-deskPoint,facing);
                flat[id]=Mathf.Abs(angle-Mathf.PI*.5f)<.001f;
                at.y=deskPoint.y+.001f;
                float half=.1975f*Mathf.Sin(angle);
                if(show)Blob(at+facing*(half+.003f),facing,.391f,half+.056f,.57f,.95f);
            }else if(show){
                at.y-=.012f;
                if(coach)facing=new Vector3(-facing.z,0,facing.x);
                Blob(at,facing,.119f,.024f,.47f,.28f);
            }
        }
        void Corner(float x,float z,float dy,int layer){
            var pos=origin+right*x+front*z+Vector3.up*(dy+.0008f);
            Vertex(pos,new Vector4(x,dy,z,layer),true);
        }
        void Panel(float x1,float x2,float z1,float z2,float y1=0,float y2=0,int layer=2){
            Quad();Corner(x1,z1,y1,layer);Corner(x1,z2,y1,layer);
            Corner(x2,z2,y2,layer);Corner(x2,z1,y2,layer);
        }
        void Hand(Actor actor,Performer p,World w,bool local){
            int id=actor.seat;
            if(!actor.sit||actor.Teacher||actor.onBed||actor.office||id<0||id>=seats.Length||id>=flat.Length||p.rig.stream.markers<15)return;
            Seat seat=seats[id];
            if(seat!=null&&seat.surface=="bus-seat"){
                var forward=Space3.Y(seat.yaw)*Vector3.back;
                var across=new Vector3(-forward.z,0,forward.x);
                var hip=Space3.P(seat.x,seat.supportHeight+.390f,seat.z);
                Blob(hip+forward*.04f,forward,.235f,.216f,.72f,0);
                foreach(int side in Sides)
                    Blob(hip+forward*.19f+across*(.093f*side),forward,.123f,.17f,.55f,0);
                return;
            }
            if(seat==null||(w.map!="classroom"&&w.map!="tiered"&&w.map!="computer"&&w.map!="exam"&&seat.surface!="bus-table"))return;
            origin=hasBoard[id]?center[id]:seat.Desk+Vector3.up*(w.map=="computer"?.8625f:.875f);
            front=Space3.Y(seat.yaw)*Vector3.back;
            right=new Vector3(-front.z,0,front.x);
            bool close=false;
            for(int i=0;i<4;i++){
                Vector3 pt=p.Point(local&&(i&1)!=0?(i==1?4:5):11+i)-origin;
                var rel=new Vector3(Vector3.Dot(right,pt),pt.y,Vector3.Dot(front,pt));
                if(!local&&(i&1)!=0)rel=Vector3.Lerp(rel,joints[i-1],.62f);
                joints[i]=rel;
                if(Mathf.Abs(rel.x)<.83f&&Mathf.Abs(rel.z)<.68f&&rel.y<.31f&&rel.y>-.085f)close=true;
            }
            if(!close)return;
            Panel(-.59f,.59f,-.415f,.415f);
            if(flat[id]){
                const float a=.14f;
                float width=.315f*Mathf.Cos(a);
                float spine=.0113f+.0092f/Mathf.Cos(a),edge=spine+.315f*Mathf.Sin(a);
                int layer=local?3:2;
                Panel(-width,0,reach[id],reach[id]+.395f,edge,spine,layer);
                Panel(0,width,reach[id],reach[id]+.395f,spine,edge,layer);
            }
        }
        public void Finish(World w,Company cast,FirstPerson fp){
            bool day=w.map!="night"&&w.map!="dorm";
            bool field=w.map=="playground";
            foreach(var a in w.actors){
                if(!cast.people.TryGetValue(a.id,out var p)||!p.root.activeSelf||p.current==null)continue;
                if(day&&!a.onBed&&a.captivity!="carried"&&a.activity!="hang"){
                    float floor=a.y-a.jumpHeight-(a.captivity=="bound"?.20f:0);
                    Shoe(p,0,floor,a.bodyYaw,a.Teacher,field);
                    Shoe(p,1,floor,a.bodyYaw,a.Teacher,field);
                }
                Hand(a,p,w,false);
            }
            if(!w.drawer&&w.player.sit&&fp.layer==0&&fp.hands!=null&&fp.root.activeSelf)Hand(w.player,fp.hands,w,true);
            draw.enabled=verts.Count>0;
            if(!draw.enabled)return;
            mesh.Clear(false);mesh.SetVertices(verts);mesh.SetUVs(0,coord);
            for(int i=0;i<4;i++)mesh.SetUVs(i+1,pads[i]);
            mesh.SetTriangles(indices,0,true);
        }
        public void Dispose(){Object.Destroy(mesh);Object.Destroy(paper);}
    }
    [Serializable] public sealed class ContactPost{public float x,y,z;}
}
