using System;
using UnityEngine;
using Object=UnityEngine.Object;
namespace AfterBell
{
    // One source of dimensions, axes and contact points for the world prop,
    // the first-person rig and the other players watching the action.
    internal readonly struct ToolPose {
        public readonly Vector3 origin,axis,side;
        public readonly Quaternion turn,facing;
        public readonly bool sweeping,broom;
        public ToolPose(Item a){
            facing=Space3.Y(a.yaw);
            side=facing*Vector3.right;
            Vector3 front=facing*Vector3.back;
            broom=a.action=="broom";sweeping=broom&&a.sweeping;
            if(!broom){
                origin=a.Position;turn=facing;axis=Vector3.up;return;
            }
            Vector3 x;
            if(sweeping){
                var basePoint=Space3.P(a.tx,.025f,a.tz)+side*(.06f+.10f*Mathf.Sin(5.6f*a.age));
                axis=(a.Position+front*.41f-side*.35f+Vector3.up*1.04f-basePoint).normalized;
                basePoint.y=.062f*Mathf.Sqrt(axis.x*axis.x+axis.z*axis.z);
                origin=basePoint;
                x=new Vector3(-axis.z,0,axis.x);
                if(x.sqrMagnitude<1e-9f)x=side;
            }else{
                origin=a.Position+front*.52f+side*.20f+Vector3.up*1.45f;
                axis=(-Vector3.up-side*.24f-front*.20f).normalized;
                x=side;
            }
            x=Vector3.ProjectOnPlane(x,axis).normalized;
            turn=Quaternion.LookRotation(Vector3.Cross(x,axis),axis);
        }
        public Vector3 Contact(bool left){
            if(broom)return origin+axis*(sweeping?(left?.51f:.93f):.62f);
            return origin+side*(left?-.035f:.035f)+Vector3.up*(left?.64f:.535f);
        }
        public static Item Find(World w,int id,string clip){
            if(w.tools==null||clip!="plunge"&&clip!="plunger"&&clip!="broom"&&clip!="sweep")return null;
            foreach(var t in w.tools)if(t.id==id&&(t.action=="broom")== (clip=="broom"||clip=="sweep"))return t;
            return null;
        }
    }

    // Retain only the small source region used for reach adjustments. All
    // ordinary poses still go through the shared read-only GPU palette.
    internal sealed class ReachSamples {
        readonly int[] indices;
        readonly ushort[] data;
        readonly int width;
        public ReachSamples(ActorStream rig,byte[] input,int offset,bool firstPerson){
            width=rig.w;
            indices=new int[rig.h];Array.Fill(indices,-1);
            int rows=0;
            foreach(var clip in rig.clips){
                switch(clip.key){
                    case "plunger":case "plunge":case "broom":case "sweep":break;
                    case "walk":case "slow":case "run":case "toilet":
                        if(firstPerson)continue;break;
                    default:continue;
                }
                for(int i=clip.first;i<clip.first+clip.n;i++)indices[i]=rows++;
            }
            data=new ushort[rows*width*4];
            for(int i=0;i<indices.Length;i++)if(indices[i]>=0)
                Buffer.BlockCopy(input,offset+i*width*8,data,indices[i]*width*8,width*8);
        }
        public bool Has(float row)=>row>=0&&row<indices.Length&&indices[(int)row]>=0;
        Vector4 At(int n)=>new Vector4(Mathf.HalfToFloat(data[n]),Mathf.HalfToFloat(data[n+1]),
            Mathf.HalfToFloat(data[n+2]),Mathf.HalfToFloat(data[n+3]));
        public void Sample(float row,Vector4[] target,int offset){
            int i=(int)row,a=indices[i]*width*4;
            float f=row-i;
            if(f<=.00001f||i+1>=indices.Length||indices[i+1]<0){
                for(int k=0;k<width;k++)target[offset+k]=At(a+k*4);
                return;
            }
            int b=indices[i+1]*width*4;
            for(int k=0;k<width;k++)target[offset+k]=Vector4.LerpUnclamped(At(a+k*4),At(b+k*4),f);
        }
    }

    // While a tool is equipped, update the affected joints only. The same
    // matrices drive the silhouette, main pass, focus mask and cast shadow.
    internal sealed class ToolReach : IDisposable {
        readonly Character rig;
        readonly bool fp;
        readonly Vector4[] buffer;
        readonly Matrix4x4[] correction=new Matrix4x4[7];
        public readonly Texture2D palette;
        public ToolReach(Character model,bool view){
            rig=model;fp=view;
            int w=model.stream.w;
            palette=new Texture2D(w,2,TextureFormat.RGBAFloat,false,true){
                name="Grip matrices",filterMode=FilterMode.Point,wrapMode=TextureWrapMode.Clamp
            };
            buffer=new Vector4[w*2];
        }
        static Matrix4x4 Between(Vector3 a,Vector3 b,Vector3 c,Vector3 d){
            // Extend only along the segment. Never scale the palm or fingers.
            var old=b-a;var next=d-c;
            if(old.sqrMagnitude<1e-10f||next.sqrMagnitude<1e-10f)return Matrix4x4.Translate(c-a);
            var unit=old.normalized;
            var extend=unit*(next.magnitude/old.magnitude-1);
            Matrix4x4 stretch=Matrix4x4.identity;
            for(int i=0;i<3;i++)for(int j=0;j<3;j++)stretch[i,j]+=extend[i]*unit[j];
            return Matrix4x4.TRS(c,Quaternion.FromToRotation(old,next),Vector3.one)*stretch*Matrix4x4.Translate(-a);
        }
        static Quaternion Palm(Vector3 axis,Vector3 side){
            var back=Vector3.ProjectOnPlane(side+Vector3.up*.12f,axis);
            return Quaternion.LookRotation(back.normalized,axis);
        }
        void Arm(Transform root,ToolPose pose,float row,Vector3 follow,bool left){
            int dir=left?1:-1,hand=3+dir*3,lower=3+dir*2,upper=3+dir;
            if(!left&&pose.broom&&!pose.sweeping){
                correction[hand]=correction[lower]=correction[upper]=Matrix4x4.identity;
                return;
            }
            Vector3 point=rig.Mark(row,pose.broom?(left?17:18):(left?4:5))+follow;
            var dest=root.InverseTransformPoint(pose.Contact(left));
            var rotate=Quaternion.Inverse(root.rotation)*pose.facing;
            if(fp)rotate*=Quaternion.Euler(0,180,0);
            if(pose.sweeping){
                Vector3 sampled=(rig.Mark(row,18)-rig.Mark(row,17)).normalized;
                var side=root.InverseTransformDirection(pose.side);
                var axis=root.InverseTransformDirection(pose.axis);
                if(sampled.sqrMagnitude>.5f)
                    rotate=Palm(axis,side*dir)*Quaternion.Inverse(Palm(sampled,Vector3.right*((fp?-1:1)*dir)));
            }
            Matrix4x4 grasp=Matrix4x4.TRS(dest,rotate,Vector3.one)*Matrix4x4.Translate(-point);
            correction[hand]=grasp;
            if(fp){
                correction[lower]=correction[upper]=grasp;return;
            }
            var a=rig.Mark(row,left?15:16)+follow;
            var b=rig.Mark(row,left?12:14)+follow;
            var c=rig.Mark(row,left?4:5)+follow;
            var target=grasp.MultiplyPoint3x4(c);
            var delta=target-a;
            float u=(b-a).magnitude,l=(c-b).magnitude,d=Mathf.Max(.001f,delta.magnitude);
            float scale=Mathf.Clamp(d/Mathf.Max(.01f,u+l)+.025f,1f,2.3f);
            u*=scale;l*=scale;
            var axisToHand=delta/d;
            var pole=Vector3.ProjectOnPlane(new Vector3(-.60f*dir,0,1),axisToHand).normalized;
            float span=Mathf.Clamp(d,Mathf.Abs(u-l)+.001f,u+l-.001f);
            float along=(u*u+span*span-l*l)/(2*span);
            var mid=a+axisToHand*along+pole*Mathf.Sqrt(Mathf.Max(0,u*u-along*along));
            correction[upper]=Between(a,b,a,mid);
            correction[lower]=Between(b,c,mid,target);
        }
        public Vector3 SolveMark(Vector3 p,int id){
            switch(id){
                case 4:case 11:case 17:return correction[6].MultiplyPoint3x4(p);
                case 5:case 13:case 18:return correction[0].MultiplyPoint3x4(p);
                case 12:return correction[5].MultiplyPoint3x4(p);
                case 14:return correction[1].MultiplyPoint3x4(p);
                default:return p;
            }
        }
        public void Apply(Transform root,Item tool,float row,Vector3 follow,float lower){
            var frame=new ToolPose(tool);
            Arm(root,frame,row,follow,true);Arm(root,frame,row,follow,false);
            rig.reach.Sample(row,buffer,0);
            if(lower>=0)rig.reach.Sample(lower,buffer,rig.stream.w);
            var limbs=rig.stream.limbs;
            for(int j=0;j<limbs.Length;j++){
                int group=limbs[j];if(group==0)continue;
                int start=3*j;
                Matrix4x4 m=correction[group+3];
                var a=buffer[start];var b=buffer[start+1];var c=buffer[start+2];
                // The GPU adds the upper-body gait offset after skinning.
                Vector3 shift=m.MultiplyPoint3x4(follow)-follow;
                for(int k=0;k<3;k++){
                    var r=m[k,0]*a+m[k,1]*b+m[k,2]*c;r.w+=shift[k];
                    buffer[start+k]=r;
                }
            }
            palette.SetPixelData(buffer,0);palette.Apply(false,false);
        }
        public void Dispose(){Object.Destroy(palette);}
    }
}

