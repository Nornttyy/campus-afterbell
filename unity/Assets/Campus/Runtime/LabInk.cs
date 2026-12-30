using UnityEngine;
using System;
using System.Collections.Generic;

namespace AfterBell
{
    // XY units and colours follow the existing 768 x 432 desk screen.
    // Vertex and index lists are kept across frames. All sprites share the
    // glyph texture, including solids, which read a white patch in its margin.
    sealed class LabInk : IDisposable
    {
        public readonly Mesh mesh=new Mesh{name="Live classroom computer"};
        readonly List<Vector3> v=new List<Vector3>(1800);
        readonly List<Vector2> uv=new List<Vector2>(1800);
        readonly List<Color32> colors=new List<Color32>(1800);
        readonly List<int> tri=new List<int>(2700);
        readonly Dictionary<char,int> charIndex=new Dictionary<char,int>();
        readonly Letter[] glyph;
        static readonly Vector2 white=new Vector2(1016/1024f,13/512f);
        static readonly int[] palette={0,0xf5c649,0x58ced7,0xbc8ed9,0x578de1,0xeba466,0x77c38d,0xe27876};
        static readonly int[] rainbow={0xff7594,0xffa76c,0xffe37e,0xbce97b,0x68dfc8,0x78bcff,0xc499f3};
        public LabInk(Letter[] chars){
            mesh.MarkDynamic();glyph=chars;
            for(int k=0;k<chars.Length;k++)charIndex[chars[k].ch[0]]=k;
        }
        static Color32 ColorOf(int rgb,int alpha=255)=>new Color32((byte)(rgb>>16),(byte)(rgb>>8),(byte)rgb,(byte)alpha);
        void Point(float x,float y,Color32 color,Vector2 tc){
            v.Add(new Vector3(x/768,1-y/432,0));uv.Add(tc);colors.Add(color);
        }
        void Triangle(int i,int j,int k){tri.Add(i);tri.Add(j);tri.Add(k);}
        void Face(int i){Triangle(i,i+1,i+2);Triangle(i,i+2,i+3);}
        void Strip(float x,float y,float w,float h,Color32 top,Color32 bottom){
            int i=v.Count;
            Point(x,y,top,white);Point(x+w,y,top,white);
            Point(x+w,y+h,bottom,white);Point(x,y+h,bottom,white);Face(i);
        }
        void Box(float x,float y,float w,float h,int rgb,int a=255){
            var c=ColorOf(rgb,a);Strip(x,y,w,h,c,c);
        }
        void Rim(float x,float y,float w,float h,float t,int rgb){
            Box(x-t*.5f,y-t*.5f,w+t,t,rgb);Box(x-t*.5f,y+h-t*.5f,w+t,t,rgb);
            Box(x-t*.5f,y,t,h,rgb);Box(x+w-t*.5f,y,t,h,rgb);
        }
        void Line(float x,float y,float x2,float y2,float width,int rgb){
            int i=v.Count;var c=ColorOf(rgb);var d=new Vector2(y-y2,x2-x).normalized*(width*.5f);
            Point(x+d.x,y+d.y,c,white);Point(x2+d.x,y2+d.y,c,white);
            Point(x2-d.x,y2-d.y,c,white);Point(x-d.x,y-d.y,c,white);Face(i);
        }
        void Disk(float x,float y,float r,int rgb){
            var c=ColorOf(rgb);int start=v.Count;
            for(int i=0;i<18;i++){
                float t=i*2*Mathf.PI/18;
                Point(x+Mathf.Cos(t)*r,y+Mathf.Sin(t)*r,c,white);
                if(i>1)Triangle(start,start+i-1,start+i);
            }
        }
        void Poly(float x,float y,float r,int rgb,float[] xy){
            int start=v.Count;var c=ColorOf(rgb);
            for(int i=0;i<xy.Length;i+=2){
                Point(x+xy[i]*r,y+xy[i+1]*r,c,white);
                if(i>2)Triangle(start,v.Count-2,v.Count-1);
            }
        }
        void Text(string s,float x,float y,float size,int rgb,float align=0){
            float scale=size/52;
            if(align>0)foreach(char ch in s)if(charIndex.TryGetValue(ch,out int n))x-=glyph[n].w*scale*align;
            var c=ColorOf(rgb);
            foreach(char ch in s){
                if(!charIndex.TryGetValue(ch,out int cell))continue;
                float advance=glyph[cell].w*scale;
                float cx=x+advance*.5f,rx=31.5f*scale,cy=y-18*scale;
                float u=(cell%16)*64+32,t=(cell/16)*64+32;
                int i=v.Count;
                Point(cx-rx,cy-rx,c,new Vector2((u-31.5f)/1024,1-(t-31.5f)/512));
                Point(cx+rx,cy-rx,c,new Vector2((u+31.5f)/1024,1-(t-31.5f)/512));
                Point(cx+rx,cy+rx,c,new Vector2((u+31.5f)/1024,1-(t+31.5f)/512));
                Point(cx-rx,cy+rx,c,new Vector2((u-31.5f)/1024,1-(t+31.5f)/512));
                Face(i);x+=advance;
            }
        }
        void Result(string text){
            Box(184,139,400,113,0x142737,221);
            Text(text,384,185,31,0xfff0c2,.5f);Text("确认键再来一局",384,225,21,0xffffff,.5f);
        }
        void Faculty(int count){
            Box(0,0,768,432,0xe8efe8);Box(0,0,768,52,0x527b73);
            Text("课堂电脑",25,35,23,0xffffff);
            Text("正在玩游戏",384,164,31,0x385451,.5f);
            Text(count.ToString(),384,285,104,count>0?0xbd6351:0x487768,.5f);
        }
        void Snake(ArcadeGrid g){
            Box(0,0,768,432,0);
            if(g==null||g.width==0||g.height==0)return;
            int cell=Math.Min(736/g.width,388/g.height);
            float l=(768-g.width*cell)/2f,t=38+(390-g.height*cell)/2f;
            Rim(l-1,t-1,g.width*cell+2,g.height*cell+2,2,0x484848);
            Text("得分 "+g.score,l+g.width*cell,28,24,0xff0000,1);
            if(g.body!=null)foreach(var a in g.body)Box(l+a.x*cell+1,t+a.y*cell+1,cell-2,cell-2,0x00ff00);
            if(g.food!=null)Box(l+g.food.x*cell+4,t+g.food.y*cell+4,cell-8,cell-8,0xff0000);
            if(!g.alive)Text("点击重玩",l,28,19,0xffffff);
        }
        void Bricks(ArcadeGrid g){
            Box(0,0,768,432,0x0a0d15);
            if(g?.bits==null)return;
            Text("剩余生命  "+g.lives+"       剩余砖块  "+g.remaining,384,28,22,0xf8fbff,.5f);
            Box(55,38,2,353,0xa1b8d2);Box(56,38,656,2,0xa1b8d2);Box(711,38,2,353,0xa1b8d2);
            for(int j=0;j<g.bits.Length&&j<rainbow.Length;j++)for(int i=0;i<10;i++)if((g.bits[j]&(1<<i))!=0){
                int x=67+i*64,y=77+j*21;
                Box(x,y,58,15,rainbow[j]);Box(x,y,58,3,0xffffff,102);Box(x,y+12,58,3,0x070c25,51);
            }
            Box(g.paddle-58,360,116,9,0xf7fcff);
            if(g.alive)Disk(g.x,g.y,6,0xf7fcff);
            else Text(g.phase=="won"?"全部击破！":"挑战结束",384,296,32,0xffffff,.5f);
            Text((g.phase=="ready"?"E 发射      ":g.alive?"":"E 重玩      ")+"A/D 移动      Q 返回桌面",384,418,21,0xe6efff,.5f);
        }
        void Shape(string[] rows,float left,float top,int type=0,bool shadow=false,float sz=18){
            if(rows==null)return;
            for(int j=0;j<rows.Length;j++)for(int i=0;i<rows[j].Length;i++){
                if(rows[j][i]=='0')continue;
                int k=type>0?type:rows[j][i]-'0';float x=left+i*sz,y=top+j*sz;
                if(shadow){Rim(x+1.5f,y+1.5f,sz-3,sz-3,1.3f,0x669397);continue;}
                Box(x+.7f,y+.7f,sz-1.4f,sz-1.4f,palette[Mathf.Clamp(k,0,7)]);
                Box(x+1.5f,y+1.5f,sz-3,2,0xffffff,85);Box(x+2,y+sz-3.4f,sz-4,1.7f,0x0d213a,82);
            }
        }
        void Blocks(ArcadeGrid g){
            Box(0,0,768,432,0x1a293c);if(g==null)return;
            Box(276,25,192,372,0x263b50);Box(282,31,180,360,0x0e1f30);
            for(int i=1;i<10;i++)Box(281.5f+i*18,31,1,360,0x1b3242);
            for(int i=1;i<20;i++)Box(282,30.5f+i*18,180,1,0x1b3242);
            Shape(g.rows,282,31);
            if(g.alive)Shape(g.shape,282+18*g.x,31+18*g.ghost,g.type,true);
            Shape(g.shape,282+18*g.x,31+18*g.y,g.type);
            Text("俄罗斯方块",32,78,31,0xf4d996);Text("得分",37,144,18,0xaabac8);Text(g.score.ToString(),36,185,37,0xfff3d5);
            Text("已消行",37,241,18,0xaabac8);Text(g.lines.ToString(),36,278,31,0x91d8ca);
            Text("下一块",507,83,21,0xc8d6df);Shape(g.next,510,110,g.nextType,false,20);
            Text("左右移动　向上旋转",498,263,18,0xb9cbd5);Text("向下加速　确认到底",498,296,18,0xb9cbd5);
            if(!g.alive)Result("方块堆满了");
        }
        static readonly float[] edge={-1,.12f,-.84f,-.54f,-.32f,-.9f,.45f,-.95f,.95f,-.26f,.8f,.48f,.21f,.89f,-.65f,.72f};
        static readonly float[] core={-.89f,.02f,-.66f,-.53f,-.29f,-.77f,.44f,-.79f,.78f,-.28f,.59f,.22f,.02f,.57f,-.59f,.50f};
        static readonly float[] shine={-.73f,-.12f,-.25f,-.70f,.4f,-.71f,.07f,-.25f};
        static readonly float[] hills={0,22,35,9,66,19,90,12,123,21,167,12,203,19,252,6,297,19,320,15};
        void Rock(float x,float y,float r,string k){
            x*=2.4f;y*=2.4f;r*=2.4f;
            bool gold=k=="gold",gem=k=="gem";
            Poly(x,y,r,gold?0x8e5421:gem?0x337594:0x514542,edge);
            Poly(x,y,r,gold?0xedb939:gem?0x73dfdf:0x84776d,core);
            Poly(x,y,r,gold?0xffeb8a:gem?0xc7fff2:0xaea293,shine);
        }
        void Miner(ArcadeGrid g){
            const float k=2.4f;
            Strip(0,48,768,211.2f,ColorOf(0xc48f56),ColorOf(0x9a633f));
            Strip(0,259.2f,768,172.8f,ColorOf(0x9a633f),ColorOf(0x664238));
            if(g==null)return;
            void Fill(float x,float y,float w,float h,int rgb,int a=255)=>Box(k*x,k*y,k*w,k*h,rgb,a);
            for(int j=0;j<74;j++)Fill((j*79+17)%316,38+(j*43)%137,2+j%7,1+j%2,j%3!=0?0xb08051:0x674638,j%3!=0?77:85);
            Fill(0,0,320,23,0xa8d9db);
            for(int i=2;i<hills.Length;i+=2){
                var c=ColorOf(0x79a486);int n=v.Count;
                Point(k*hills[i-2],k*hills[i-1],c,white);Point(k*hills[i],k*hills[i+1],c,white);
                Point(k*hills[i],27*k,c,white);Point(k*hills[i-2],27*k,c,white);Face(n);
            }
            Fill(0,24,320,3,0x667846);Fill(0,27,320,3,0x785031);Fill(144,17,12,8,0x34464b);
            Fill(148,11,8,8,0xd8a075);Fill(146,8,10,5,0xdda736);Fill(144,12,15,2,0xdda736);
            Fill(141,21,25,5,0x775439);Fill(142,25,3,6,0x775439);Fill(163,25,3,6,0x775439);
            Disk(160*k,24*k,4*k,0x41494a);
            if(g.ore!=null)foreach(var ore in g.ore)Rock(ore.x,ore.y,ore.r,ore.kind);
            float s=Mathf.Sin(g.angle),c0=Mathf.Cos(g.angle);
            float x=160+s*(g.length+3),y=27+c0*(g.length+3);
            Line(160*k,26*k,x*k,y*k,1.15f*k,0x3e3931);
            bool full=!string.IsNullOrEmpty(g.cargo);
            if(full)Rock(x,y+5,7.8f,g.cargo);
            for(int sign=-1;sign<=1;sign+=2){
                float x1=x,y1=y;
                void Grip(float dx,float dy){
                    float x2=x+sign*dx*c0+dy*s,y2=y-sign*dx*s+dy*c0;
                    Line(x1*k,y1*k,x2*k,y2*k,1.9f*k,0x34434a);x1=x2;y1=y2;
                }
                Grip(4,3);Grip(full?4:6.5f,6);Grip(3,8);
            }
            Text("黄金矿工",15,34,24,0x203a44);Text("金币 "+g.score,15,70,18,0xfff3ce);
            Text(g.time+" 秒",749,33,23,0x203a44,1);Text("第 "+g.wave+" 矿区",749,68,17,0xfff3ce,1);
            Box(0,400,768,32,0x4a312b,220);Text("确认键或向下放钩",384,423,17,0xfff0d2,.5f);
            if(!g.alive)Result("本轮采矿结束");
        }
        public void Paint(string app,ConsoleState pc,int count){
            v.Clear();uv.Clear();colors.Clear();tri.Clear();
            switch(app){
                case "teacher":Faculty(count);break;
                case "miner":Miner(pc.arcade);break;
                case "bricks":Bricks(pc.arcade);break;
                case "tetris":Blocks(pc.arcade);break;
                default:Snake(pc.snake);break;
            }
            mesh.Clear();mesh.SetVertices(v);mesh.SetColors(colors);mesh.SetUVs(0,uv);
            mesh.SetTriangles(tri,0,true);
        }
        public void Dispose()=>UnityEngine.Object.Destroy(mesh);
    }
}
