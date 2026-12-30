using System;
using System.IO;
using System.Runtime.InteropServices;
using UnityEngine;

namespace AfterBell
{
    // One shared hierarchy per unique shape. Move the ray into each joint,
    // then into authoring space. Its parameter is still the world distance.
    // No per-frame MeshCollider cooking or allocations are required.
    internal sealed class Selection
    {
        [StructLayout(LayoutKind.Sequential,Pack=4)]
        struct Box {
            public Vector3 min,max;
            static bool Clip(float a,float b,float origin,float dir,ref float lo,ref float hi){
                if(Mathf.Abs(dir)<1e-12f)return origin>=a-.00001f&&origin<=b+.00001f;
                float inv=1f/dir,x=(a-origin)*inv,y=(b-origin)*inv;
                if(inv<0){float t=x;x=y;y=t;}
                if(x>lo)lo=x;if(y<hi)hi=y;
                return lo<=hi+.00001f;
            }
            public bool Near(Vector3 p,Vector3 v,float end){
                float lo=.001f;
                return Clip(min.x,max.x,p.x,v.x,ref lo,ref end)&&
                       Clip(min.z,max.z,p.z,v.z,ref lo,ref end)&&
                       Clip(min.y,max.y,p.y,v.y,ref lo,ref end);
            }
        }
        [StructLayout(LayoutKind.Sequential,Pack=4)]
        struct Branch {
            public Box bounds;public int start,count,skip;
        }
        [StructLayout(LayoutKind.Sequential,Pack=4)]
        struct Shape {
            public int joint,offset,tag,flags;
            public Box bounds;
            public Vector4 x,y,z;
            public Vector3 ToLocal(Vector3 p,float w){
                Vector4 v=new Vector4(p.x,p.y,p.z,w);
                return new Vector3(Vector4.Dot(v,x),Vector4.Dot(v,y),Vector4.Dot(v,z));
            }
        }
        static T[] ReadArray<T>(LayoutStream data,int length,int stride) where T:struct {
            if(length<0||length>data.Bytes/stride)throw new InvalidDataException("Invalid pick table");
            T[] items=new T[length];
            Span<byte> bytes=MemoryMarshal.AsBytes(items.AsSpan());
            if(bytes.Length!=stride*length)throw new InvalidDataException("Pick table stride");
            data.Read(bytes,stride);
            return items;
        }
        readonly Vector3[] positions;
        readonly int[] indices;
        readonly Branch[] branches;
        readonly Shape[] shapes;
        readonly Trigger[] hits;
        readonly int[] seat;
        readonly float[] reach;
        public Selection(LayoutStream data,CampusHead head){
            byte[] b=new byte[20];data.Read(b.AsSpan(),1);int i=0;
            if(BitConverter.ToInt32(b,i)!=0x31594152)throw new InvalidDataException("Invalid selection mesh");
            positions=ReadArray<Vector3>(data,BitConverter.ToInt32(b,i+4),12);
            indices=ReadArray<int>(data,BitConverter.ToInt32(b,i+8),4);
            branches=ReadArray<Branch>(data,BitConverter.ToInt32(b,i+12),36);
            shapes=ReadArray<Shape>(data,BitConverter.ToInt32(b,i+16),88);
            hits=head.hits;
            seat=new int[hits.Length];reach=new float[hits.Length];
            for(i=0;i<hits.Length;i++)if(!int.TryParse(hits[i].id,out seat[i]))seat[i]=-1;
            foreach(var a in shapes){
                if(a.joint>=256||a.joint<0||a.offset<0||a.offset>=branches.Length||a.tag>=hits.Length)
                    throw new InvalidDataException("Invalid pick shape on "+head.map);
            }
        }
        float Triangles(in Shape shape,Vector3 p,Vector3 d,float limit){
            int i=shape.offset,end=branches[i].skip;
            bool two=(shape.flags&2)!=0,back=(shape.flags&4)!=0;
            while(i<end){
                ref var b=ref branches[i];
                if(!b.bounds.Near(p,d,limit)){i=b.skip;continue;}
                i++;
                int last=b.start+b.count;
                for(int n=b.start;n<last;n+=3){
                    // The exported render index is reversed for Unity. Restore
                    // its original winding for this authoring-space query.
                    Vector3 v=positions[indices[n]],a=positions[indices[n+2]]-v,c=positions[indices[n+1]]-v;
                    Vector3 h=Vector3.Cross(d,c);
                    float det=Vector3.Dot(a,h);
                    if(Mathf.Abs(det)<1e-11f||(!two&&(back?det>0:det<0)))continue;
                    float inv=1/det;
                    Vector3 s=p-v;
                    float u=Vector3.Dot(s,h)*inv;
                    if(u<-.00001f||u>1.00001f)continue;
                    Vector3 q=Vector3.Cross(s,a);
                    float t=Vector3.Dot(d,q)*inv;
                    if(t<-.00001f||u+t>1.00001f)continue;
                    float distance=Vector3.Dot(c,q)*inv;
                    if(distance>.008f&&distance<limit)limit=distance;
                }
            }
            return limit;
        }
        float Range(World w,int index){
            var h=hits[index];var p=w.player;int id=seat[index];
            bool lobby=w.stage=="gathering",live=w.stage=="class";
            switch(h.kind){
                case "bell":return lobby&&w.canStart?2.2f:0;
                case "lift":case "lift-confirm":return lobby&&w.onLift&&!p.sit?2.5f:0;
                case "locker":return lobby&&!p.sit?2.5f:0;
                case "book":return live&&!p.Teacher&&p.sit&&!p.office&&id==p.seat&&!w.drawer?2.2f:0;
                case "pen":return live&&!p.Teacher&&p.sit&&!p.office&&id==p.seat&&!p.pen&&!w.drawer&&!w.holding?2.2f:0;
                case "drawer":
                    if(!live||p.Teacher||p.lying||w.holding||w.drawer)return 0;
                    if(w.map=="cleanup")return 2.4f;
                    return p.sit&&!p.office&&id==p.seat?2.2f:0;
                case "chair":
                    if(live&&w.selected=="plunger"&&(w.map=="toilet"||w.map=="bus"))return 2.35f;
                    if(p.Teacher||w.map=="cleanup"||w.map=="playground"||p.sit&&!p.pen)return 0;
                    if(p.sit&&p.seat!=id)return 0;
                    return 2.5f;
                case "bed":return !p.sit&&!p.Teacher?2.5f:0;
                case "radio":return w.map=="playground"?2.46f:3.85f;
                case "toiletDoors":return lobby?0:p.sit&&p.seat==id?3.65f:2.45f;
                case "dormDoors":return lobby||p.sit?0:2.45f;
                case "toilet-bowl":return live&&w.slot>=0&&!p.Teacher&&(!p.sit||p.seat==id)?2.35f:0;
                case "hotpot":return live&&!p.Teacher&&w.selected!="hotpotPlate"?2.55f:0;
                case "pour":return live&&!p.Teacher&&w.selected=="hotpotPlate"?2.55f:0;
                case "door":case "doors":return !p.sit&&h.id!="office"?2.2f:0;
                case "officeDesk":return live?2.2f:0;
                case "officeChair":return live&&!p.sit?2.2f:0;
                case "cooler":case "vending":return !p.Teacher&&!w.holding?2.5f:0;
                case "sports-bar":return !p.Teacher&&!p.sit?2.4f:0;
                case "clean-hook":case "clean-bin":return !p.Teacher?2.55f:0;
                default:return 0;
            }
        }
        public Hit Aim(Ray ray,World w,Matrix4x4[] inverse,ref float nearest){
            for(int i=0;i<hits.Length;i++)reach[i]=Range(w,i);
            int joint=-1,chosen=-1,wallID=-1;
            Vector3 p=default,d=default;
            float wall=nearest;
            for(int i=0;i<shapes.Length;i++){
                ref var shape=ref shapes[i];
                int key=shape.tag;
                bool stop=(shape.flags&1)!=0;
                float allowed=key<0?0:reach[key];
                if(!stop&&allowed<=0)continue;
                if(joint!=shape.joint){
                    joint=shape.joint;
                    ref var inv=ref inverse[joint];
                    p=inv.MultiplyPoint3x4(ray.origin);d=inv.MultiplyVector(ray.direction);
                }
                float limit=Mathf.Min(wall+.035f,stop?nearest:Mathf.Min(nearest,allowed));
                if(!shape.bounds.Near(p,d,limit))continue;
                float t=Triangles(in shape,shape.ToLocal(p,1),shape.ToLocal(d,0),limit);
                if(t>=limit)continue;
                if(stop&&t<wall){wall=t;wallID=key;}
                if(t<allowed&&t<nearest){
                    nearest=t;chosen=key;
                }
            }
            // Original scene grants 3.5 cm for handles, inset buttons and
            // decals. Self-occlusion on an otherwise valid control is allowed.
            if(wall+.035f<nearest&&wallID!=chosen)chosen=-1;
            nearest=Mathf.Min(nearest,wall+.035f);
            return chosen<0?null:hits[chosen].hit;
        }
    }
}
