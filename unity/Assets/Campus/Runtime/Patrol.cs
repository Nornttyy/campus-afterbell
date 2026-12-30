using UnityEngine;
using static UnityEngine.Mathf;
namespace AfterBell
{
    sealed partial class Spells
    {
        static readonly float[] BladeAngles={.98f,-.7f,.16f,-1.17f};
        void Sheet(Paint kind,Vector3 at,float w,float h,float a=0,float? yaw=null){
            if(fade<=.001f||w<=.0001f||h<=.0001f)return;
            Set(Storm,fade);
            var rot=kind==Paint.Seal?Flat:yaw.HasValue?Y(yaw.Value):view.transform.rotation*Y(PI);
            Emit(kind,plane,at,rot*Z(a),new Vector3(w*2,h*2,1));
        }
        void Embers(int n,Vector3 at,float radius,float h,bool blast=false){
            Sparks(Storm,n,blast,fade,at,radius,h,p,true);
        }
        void Patrol(Effect e){
            fade=Clamp01((1-p)*3.4f);
            if(e.kind=="fireZone"){
                bool domain=e.owner==-1;
                float k=Clamp01(t/(domain?.78f:.39f)),radius=r*(1-Pow(1-k,3));
                fade=Clamp01(e.left*2.5f)*Clamp01(t*15);
                Sheet(Paint.Seal,point+Vector3.up*.03f,radius,radius);
                if(domain){
                    float sweep=Min(1,(t*.5f%1)*1.62f),d=1.4f+r*sweep;
                    fade*=1-sweep*sweep;
                    if(fade>.01f)for(int i=0;i<8;i++){
                        float a=i*Tau/8+.35f*t;
                        var at=point+XYZ(Sin(a)*d,.65f+1.77f*sweep+.28f*Cos(3*a),Cos(a)*d);
                        Sheet(Paint.Edge,at,d*.54f,.45f,.26f*Sin(i*4),a);
                    }
                    fade=Clamp01(e.left*2);
                    Embers(120,point,Min(8,radius),3.9f);
                }else{
                    fade*=.89f;
                    for(int i=0;i<8;i++){
                        float a=i*2.4f,scale=.37f+.09f*Sin(t*5+i);
                        var at=point+XYZ(Cos(a)*radius*.69f,scale-.02f,Sin(a)*radius*.69f);
                        Sheet(Paint.Flame,at,radius*.38f,scale,0,a);
                    }
                    Embers(74,point,radius,2.25f);
                }
            }else if(e.kind=="fire"){
                if(r<1){
                    float release=Clamp01((p-.7f)/.3f),ratio=.12f+.88f*release*release;
                    var at=Vector3.Lerp(point,end,ratio)+Vector3.up*(.38f*Sin(ratio*PI));
                    float size=(.21f+Min(p,.7f)*.69f)*(1+.07f*Sin(p*49));
                    Sheet(Paint.Flare,at,size*1.5f,size*1.5f);Embers(44,at,size*1.7f,size);
                    for(int i=0;i<3;i++)Sheet(Paint.Edge,at,size*1.21f,size*.4f,Tau*i/3+p*4.5f);
                }else{
                    float radius=r*Pow(p,.43f);
                    var at=point+Vector3.up*.71f;
                    Sheet(Paint.Flare,at,radius*1.2f,radius);at.y+=.65f;
                    for(int i=0;i<4;i++)Sheet(Paint.Flame,at,radius*.77f,1.55f,0,i*.78f);
                    Embers(96,point,r,4,true);
                }
            }else if(e.kind=="slash"){
                float k=.1f+.88f*(1-Pow(1-p,2));
                var at=Vector3.Lerp(point,end,k)+Vector3.up*(.32f*Sin(p*3));
                Sheet(Paint.Edge,at,.92f+p,.61f,-.29f,Atan2(e.tx-e.x,e.tz-e.z));
                at=Vector3.Lerp(point,end,k*.84f);
                Sheet(Paint.Edge,at,.84f+p,.38f,-.32f);
                Embers(30,at,1.43f,.67f,true);
            }else{
                for(int i=0;i<4;i++){
                    if(p<i*.08f)continue;
                    Sheet(Paint.Edge,point+Vector3.up*(.11f*(i-1)),r*(1.15f+p*.33f),r*.27f,BladeAngles[i]);
                }
                Sheet(Paint.Flare,point,r*.53f,r*.53f);
                Embers(47,point,r*1.6f,r*1.15f,true);
            }
        }
    }
}
