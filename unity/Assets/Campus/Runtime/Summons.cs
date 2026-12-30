using UnityEngine;
using static UnityEngine.Mathf;
namespace AfterBell
{
    sealed partial class Spells
    {
        void Contact(Vector3 at,float radius,float depth,Quaternion rot){
            Solid(plane,at,rot*Flat,new Vector3(radius*2,depth*2,1),0x231928,.392f,Paint.Shadow,0,-1);
        }
        void Creature(Effect e,Actor viewer){
            bool dog=e.kind=="hound";
            float distance=(new Vector2(viewer.x-e.x,viewer.z-e.z)).magnitude;
            float strength=!dog&&viewer.id==e.owner?Clamp01((distance-1.08f)/1.4f):1;
            float alpha=fade*strength*Min(1,t*4);
            if(alpha<=.01f)return;
            var shade=alpha>.52f?Paint.Spirit:Paint.Fade;
            float emerging=Max(0,1-t*.92f);
            var rot=Y(e.yaw);var col=dog?Jet:Shadow;
            int rim=dog?0x38fff4:0x739eff;
            Vector3 center=At(f);
            Contact(center+Vector3.up*.016f,.39f,dog?.73f:.46f,rot);
            Rune(col,0,alpha*(.25f+.63f*emerging),center,(dog?.63f:.74f)+emerging*.38f);
            Stream(col,3,dog?7:10,alpha*(.60f+.3f*emerging),center,dog?.32f:.48f,dog?.92f:2,rot);
            Glow(col,3,alpha*.86f,center+rot*XYZ(0,dog?.54f:1.13f,dog?.4f:.19f),dog?.33f:.25f);
            bool moving=!(dog&&e.pounced);
            float cycle=t*(dog?18:10),step=moving?Sin(cycle):0,bob=.019f*Abs(step);
            Solid(models[e.kind],center+Vector3.up*bob,rot*X(dog?.06f*step:.03f),Vector3.one,0xffffff,alpha,shade,rim,1);
            for(int i=0;i<(dog?4:2);i++){
                float side=i%2==1?1:-1,dir=side*(i<2?1:-1);
                float stride=dir*step*(dog?.22f:.31f),lift=moving?Max(0,Cos(cycle)*dir)*.11f:0;
                float x=side*(dog?.106f:.117f),hip=dog?(i<2?.135f:-.283f):0,foot=dog?.047f:.073f;
                float length=(dog?.39f:.69f)+bob-foot-lift;
                Vector3 a=XYZ(x,foot+lift+length*.5f,hip+stride*.5f);
                Vector3 b=XYZ(x,foot+lift,hip+stride+(dog?.025f:.046f));
                Solid(models["fur"],center+rot*a,rot*X(-Atan2(stride,length)),
                    new Vector3(dog?.054f:.094f,Sqrt(length*length+stride*stride)*.5f+.03f,dog?.067f:.106f),
                    dog?0x284974:0x2d3e65,alpha,shade,rim,1);
                Solid(models["fur"],center+rot*b,rot,new Vector3(dog?.061f:.092f,foot,dog?.092f:.143f),
                    dog?0xb1edff:0x7188bf,alpha,shade,rim,1);
            }
        }
        void Flock(Effect e){
            float emerging=Max(0,1-t*.68f);
            Rune(Pearl,0,fade*(.22f+.65f*emerging),At(f),r*Min(1,.21f+t));
            Stream(Pearl,3,14,fade*emerging,At(f),r*Min(.76f,t));
            Sparks(Pearl,32,true,.72f*fade,At(f+.47f),r,.52f);
            for(int i=0;i<30;i++){
                float a=i*2.39996f+e.id*.619f,tick=t*(7+i%4*.5f)+i;
                float d=Min(1,.08f+t*.85f)*r*(.26f+.72f*(i*17%30)/30+.06f*Sin(i+3*t));
                float yaw=a+.37f*Sin(t*1.47f+i*.73f);
                float ground=e.hops!=null&&i<e.hops.Length?e.hops[i]:f;
                var v=origin+XYZ(d*Sin(yaw),ground,d*Cos(yaw));
                float hop=Abs(Sin(tick)),size=Min(1,Min(.08f+t*6,fade*2))*(.85f+i%7*.044f);
                Contact(v+Vector3.up*.011f,size*.212f,size*.29f,Y(yaw));
                Solid(models["rabbit"],v+Vector3.up*hop*(.19f+.064f*(i%5)),
                    Y(yaw+Sin(i+t*2)*1.08f)*X(-.21f*Sin(tick*2)),Vector3.one*size);
            }
        }
        void Wheel(Effect e){
            float wind=e.windup>0?e.windup:1,u=Clamp01(t/wind);
            float slam=Pow(Max(0,(u-.73f)/.27f),2);
            float after=Clamp01((t-wind)/Max(.001f,e.duration-wind));
            float pulse=1-Pow(1-after,3);
            float size=.68f*Min(1,u*6),lift=(1-slam)*(2.1f+.12f*Sin(u*Tau));
            float power=fade*(1-after);
            var center=At(f+.094f+lift);
            Solid(models["wheel"],center,Y(e.yaw)*X(-PI*.5f*slam)*Z(Tau*(u*.61f+u*u)),
                Vector3.one*(size*(1+pulse)),0xffffff,power,Paint.Fade);
            Rune(Eclipse,2,fade*.91f,At(f),r*Min(1,.13f+u*4));
            Glow(Brass,3,power,center,size*(.59f+2.8f*slam));
            if(after>0){
                Rune(Brass,1,fade,At(f+.012f),r*pulse);
                Stream(Brass,1,16,power,At(f+.12f),r*pulse);
                Sparks(Brass,48,false,fade,At(f+.27f),r,.82f,after);
            }
        }
        void Marker(Effect e){
            if(e.kind=="locate"){
                var at=point+Vector3.up*(.052f*Sin(5*t));
                Solid(models["gem"],at,Y(t*2),new Vector3(.13f,.194f,.13f),0x3a1633,1,Paint.Marker);
                Solid(models["gem"],at,Y(t*2),new Vector3(.099f,.146f,.099f),0xffbe58,1,Paint.Core);return;
            }
            bool mark=e.kind=="mark";
            var center=At(mark?f:Max(f,e.y));
            if(e.attached)center+=XYZ(.35f*Cos(e.id*2.4f),0,.35f*Sin(e.id*2.4f));
            float y=mark?.161f+.028f*Sin(t*4):0;
            Solid(models[e.kind],center+Vector3.up*y,Z(mark?.25f:-.1f),Vector3.one);
            Glow(mark?Flint:Song,3,.93f,center+Vector3.up*(y+(mark?.12f:.21f)),mark?.18f:.22f);
            if(!mark)Rune(Song,0,.68f,center,.24f+.02f*Cos(t*4));
            Solid(models["rim"],center+Vector3.up*.022f,Flat,Vector3.one*((mark?.155f:.109f)*(1+.15f*Cos(t*4))),
                mark?0xffda52:0xff6575,.78f+.2f*Sin(t*4),Paint.Fade);
        }
        void Field(bool shadows){
            float size=shadows?r*Min(1,.17f+2.5f*t):.56f;
            var col=shadows?Shadow:Jet;
            Rune(col,shadows?2:1,fade*(shadows?1:.82f),At(f),size);
            Stream(col,3,shadows?23:11,fade*(shadows?.19f:.68f),At(f),size,shadows?1.24f:1.77f);
            Sparks(col,shadows?64:23,true,fade*.89f,At(f+.26f),size,shadows?.1f:1);
        }
        void Pull(){
            float power=Min(1,.1f+t*6)*fade;
            float size=(1.28f+.075f*Sin(t*14))*power;
            Glow(Tide,0,power,point,size);Stream(Tide,0,15,power,point,Min(r,size*2.24f));
            Sparks(Tide,58,true,power,point,r*.89f,.71f);
            Rune(Tide,1,power*.69f,At(f),Min(r*.65f,size*2.2f));
        }
        void Impact(string kind){
            var col=kind=="burst"?Flint:kind=="echo"?Song:kind=="smash"?Storm:kind=="punch"?Tide:Nova;
            float radius=Max(.5f,r)*(1-Pow(1-p,3));
            bool heavy=kind=="smash";
            Vector3 at=kind=="punch"||kind=="push"?end:point;
            at.y=Max(f+.13f,at.y);
            float energy=fade*(1-.54f*p),width=Min(2.1f,.65f+r*.87f);
            Glow(col,1,energy,at+Vector3.up*.13f,width*(.45f+.75f*Sin(PI*Sqrt(p))));
            Stream(col,1,heavy?20:13,fade,at,Max(.21f,radius));
            Sparks(col,heavy?58:29,false,fade,at,radius*1.14f,1.1f);
            at.y=f;Rune(col,kind=="echo"?0:1,fade*.86f,at,Max(.08f,radius));
        }
        void Trail(string kind){
            bool fusion=kind=="fusion",smash=kind=="smash",thrown=kind=="throw";
            var col=fusion?Orbit:kind=="push"?Nova:thrown?Jet:Storm;
            float progress=fusion?Max(0,(p-.54f)/.46f):thrown?1:Min(1,p*3.8f);
            float energy=(end-point).magnitude*progress,beam=fusion?.4f:.21f;
            float width=fusion?1.2f+.37f*Sin(PI*p):thrown?.38f:.89f;
            var axis=energy<.0001f?Quaternion.identity:Quaternion.FromToRotation(Vector3.up,(end-point).normalized);
            Stream(col,2,10,fade*.91f,point,beam,energy,axis);
            if(fusion)Stream(col,0,14,fade,point,width*1.53f);
            Glow(col,fusion?2:1,fade,Vector3.Lerp(point,end,progress),width);
            for(int i=0;i<4&&energy>.001f;i++){
                float a=i*Tau/3+t*6,w=i>0?.054f:0,lo=i>0?.24f*energy:0,scale=i>0?.016f:beam*.36f;
                var pos=point+axis*XYZ(Sin(a)*w,(lo+energy)*.5f,Cos(a)*w);
                var tint=i>0?col.middle:col.bright;tint.w=fade;
                block.Clear();block.SetVector(Body,tint);
                Emit(Paint.Fade,models["gem"],pos,axis,new Vector3(scale,(energy-lo)*.5f,scale));
            }
            if(kind=="push"&&progress>=.95f||smash)Impact(kind);
        }
    }
}
