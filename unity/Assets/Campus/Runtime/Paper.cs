using System;
using System.Collections.Generic;
using UnityEngine;

namespace AfterBell
{
    public sealed partial class CampusGame
    {
        static Color C(uint rgb,float a=1)=>new Color(((rgb>>16)&255)/255f,((rgb>>8)&255)/255f,(rgb&255)/255f,a);
        static readonly Color Ink=C(0x384645),Faded=C(0x797668),Leaf=C(0x579460),Jade=C(0x1d7571),Peach=C(0xf4ad4e),
            Coral=C(0xd95a56),Milk=C(0xfffdf2),Lemon=C(0xfff3c7),Parchment=C(0xf4efd9),Hairline=C(0xdad6be),
            Pale=C(0xe5eedc),Chocolate=C(0x604f3b),White=Color.white;
        Font notes,paper;
        Texture2D cover;
        float vw=1280,vh=720,zoom=1,topSafe,bottomSafe,leftSafe,rightSafe;
        bool narrow;
        readonly Dictionary<string,Texture2D> sprites=new Dictionary<string,Texture2D>();
        readonly Dictionary<int,GUIStyle> type=new Dictionary<int,GUIStyle>();
        GUIStyle entry,numberEntry;
        static Rect R(float x,float y,float w,float h)=>new Rect(x,y,w,h);
        static Rect In(Rect r,float pad){r.x+=pad;r.y+=pad;r.width-=2*pad;r.height-=2*pad;return r;}
        static Rect By(Rect r,float x,float y){r.x+=x;r.y+=y;return r;}
        void Measure(){
            narrow=Screen.height>Screen.width*1.10f;
            zoom=narrow?Mathf.Min(Screen.width/720f,Screen.height/1090f):Mathf.Min(Screen.width/1190f,Screen.height/720f);
            zoom=Mathf.Max(.16f,zoom);vw=Screen.width/zoom;vh=Screen.height/zoom;
            var safe=Screen.safeArea;topSafe=(Screen.height-safe.yMax)/zoom;bottomSafe=safe.yMin/zoom;
            leftSafe=safe.xMin/zoom;rightSafe=(Screen.width-safe.xMax)/zoom;
        }
        Texture2D Sprite(string id){
            if(!sprites.TryGetValue(id,out var img)){
                img=Resources.Load<Texture2D>("Paper/"+id);sprites[id]=img;
            }
            return img;
        }
        void PaperStart(){
            Measure();GUI.matrix=Matrix4x4.Scale(new Vector3(zoom,zoom,1));GUI.color=White;
            if(entry==null){
                GUI.skin.font=notes;
                entry=new GUIStyle(GUI.skin.textField){font=notes,fontSize=22,padding=new RectOffset(12,12,4,4),
                    alignment=TextAnchor.MiddleLeft,clipping=TextClipping.Clip,richText=false};
                foreach(var s in new[]{entry.normal,entry.focused,entry.hover,entry.active}){
                    s.background=null;s.textColor=Ink;
                }
                numberEntry=new GUIStyle(entry){alignment=TextAnchor.MiddleCenter,fontSize=20};
                GUI.skin.settings.cursorColor=Jade;GUI.skin.settings.selectionColor=C(0xe9c05c,.6f);
            }
        }
        static void Block(Rect r,Color color,float radius=0,float border=0){
            if(Event.current.type!=EventType.Repaint||r.width<=0||r.height<=0||color.a<=0)return;
            GUI.DrawTexture(r,Texture2D.whiteTexture,ScaleMode.StretchToFill,true,0,color,border,Mathf.Min(radius,Mathf.Min(r.height,r.width)*.5f));
        }
        static void Edge(Rect r,Color c,float curve=14,float width=1.8f)=>Block(r,c,curve,width);
        static void Circle(float cx,float cy,float size,Color c)=>Block(R(cx-size*.5f,cy-size*.5f,size,size),c,size*.5f);
        static void Line(float x,float y,float x2,float y2,float weight,Color col){
            if(Event.current.type!=EventType.Repaint)return;
            var a=new Vector2(x,y);var t=new Vector2(x2-x,y2-y);var mat=GUI.matrix;
            GUIUtility.RotateAroundPivot(Mathf.Atan2(t.y,t.x)*Mathf.Rad2Deg,a);
            Block(R(x,y-weight*.5f,t.magnitude,weight),col,weight*.5f);GUI.matrix=mat;
        }
        static void Photo(Rect r,Texture t,Color c,ScaleMode mode=ScaleMode.ScaleToFit){
            if(Event.current.type!=EventType.Repaint||!t)return;
            var tint=GUI.color;GUI.color=c;GUI.DrawTexture(r,t,mode,true);GUI.color=tint;
        }
        void Icon(Rect r,string key,Color tint)=>Photo(r,Sprite(key),tint);
        GUIStyle Type(int size,TextAnchor pos,int face=0,bool wrap=false){
            int key=(size*16+(int)pos)*16+face*2+(wrap?1:0);
            if(!type.TryGetValue(key,out var style)){
                style=new GUIStyle{font=face==1?paper:face==2?font:notes,fontSize=size,alignment=pos,richText=false,
                    wordWrap=wrap,clipping=TextClipping.Clip,stretchWidth=false,stretchHeight=false};
                style.normal.textColor=White;type.Add(key,style);
            }
            return style;
        }
        void Label(Rect r,string text,int size,Color tint,TextAnchor pos=TextAnchor.MiddleCenter,int face=0,bool wrap=false){
            if(string.IsNullOrEmpty(text)||Event.current.type!=EventType.Repaint)return;
            var color=GUI.color;GUI.color=tint;GUI.Label(r,text,Type(size,pos,face,wrap));GUI.color=color;
        }
        void L(Rect r,string text,int size,Color tint,int face=0,bool wrap=false)=>Label(r,text,size,tint,TextAnchor.MiddleLeft,face,wrap);
        void Right(Rect r,string text,int size,Color tint,int face=0)=>Label(r,text,size,tint,TextAnchor.MiddleRight,face);
        void Halo(Rect r,string text,int size,TextAnchor a=TextAnchor.MiddleLeft,float alpha=1){
            if(string.IsNullOrEmpty(text)||Event.current.type!=EventType.Repaint)return;
            float px=Mathf.Clamp(1/zoom,.5f,1.5f);
            Label(By(r,px,px*1.8f),text,size,C(0x221d14,alpha*.57f),a,1);
            Label(By(r,-px,-px*.5f),text,size,C(0x201e18,alpha*.4f),a,1);
            Label(r,text,size,C(0xffffff,alpha),a,1);
        }
        bool Hover(Rect rect)=>Cursor.lockState!=CursorLockMode.Locked&&rect.Contains(Event.current.mousePosition);
        bool Click(Rect r,bool sound=true){
            if(!GUI.Button(r,GUIContent.none,GUIStyle.none))return false;
            if(sound)foley?.Play("tap");return true;
        }
        bool Button(Rect r,string text,bool selected=false,int size=22,string icon=null,bool dim=false){
            bool over=Hover(r)&&!dim;
            Color bg=selected?(over?C(0x286560):Jade):(over?Lemon:Milk),tint=dim?Faded:selected?White:Ink;
            Block(By(r,0,3),selected?C(0x224e4b):C(0xc6c2a5),14);
            Block(r,bg,14);
            if(!selected)Edge(r,over?Peach:Hairline,14,1.6f);
            if(icon!=null){
                float s=Mathf.Min(38,r.height*.75f);
                Icon(R(r.x+10,r.center.y-s/2,s,s),icon,tint);
                Label(R(r.x+s+11,r.y,r.width-s-19,r.height),text,size,tint);
            }else Label(r,text,size,tint);
            return !dim&&Click(r);
        }
        bool Chip(Rect r,string name,bool active,int size=19){
            bool hover=Hover(r);
            Block(r,active?Jade:hover?Lemon:Parchment,r.height*.5f);
            Label(r,name,size,active?White:Ink);return Click(r);
        }
        bool Symbol(Rect r,string icon,Color bg,Color fg){
            Block(By(r,0,3),C(0x162a27,.27f),r.width*.25f);
            Block(r,Hover(r)?Color.Lerp(bg,White,.16f):bg,r.width*.25f);
            Icon(In(r,3),icon,fg);return Click(r);
        }
        static void Stamp(Rect r,Color tone,float depth=6){
            Block(By(r,3,depth+3),C(0x17241d,.14f),22);Block(By(r,0,depth),C(0xc9c4a9),21);
            Block(r,tone,21);
        }
        Rect Sheet(float width,float height,string title,string detail=null,bool closable=true){
            Block(R(0,0,vw,vh),C(0x162326,.57f));
            width=Mathf.Min(width,vw-62);height=Mathf.Min(height,vh-48-topSafe-bottomSafe);
            var panel=R((vw-width)/2,(vh-height+topSafe-bottomSafe)/2,width,height);
            Stamp(panel,Milk);
            Block(R(panel.x,panel.y,54,height),C(0xf8f0cb),18);
            Block(R(panel.x+36,panel.y,20,height),C(0xf8f0cb));
            Block(R(panel.x+56,panel.y+3,1.5f,height-6),C(0xe6debd));
            int n=Math.Max(4,Mathf.RoundToInt((height-43)/68));
            for(int j=0;j<n;j++){
                float y=panel.y+43+j*(height-86)/(n-1);
                Circle(panel.x+24,y,21,C(0x706c59));Circle(panel.x+24,y,15,C(0x4e493e));
                Block(R(panel.x-13,y-4,43,12),C(0x89897c),6);Block(R(panel.x-14,y-7,43,12),Milk,6);
            }
            var page=R(panel.x+82,panel.y+21,width-116,height-42);
            L(R(page.x,page.y,page.width-46,49),title,32,Ink);
            if(detail!=null)Right(R(page.x,page.y+6,page.width-36,40),detail,18,Faded,1);
            Block(R(page.x,page.y+57,page.width,2),Hairline);
            if(closable&&Symbol(R(panel.xMax-39,panel.y-8,49,49),"i-close",Coral,White))Back();
            return R(page.x,page.y+78,page.width,page.height-86);
        }
        static string FormatTime(float t){
            int v=Mathf.Max(0,Mathf.CeilToInt(t));return (v/60).ToString("00")+":"+(v%60).ToString("00");
        }
        static string Number(float f)=>f.ToString("0.##",System.Globalization.CultureInfo.InvariantCulture);
        string FieldText(Rect r,string value,int length=28,bool numeric=false){
            Block(r,C(0xf2efdF),11);Edge(r,Hairline,11,1);
            return GUI.TextField(r,value??"",length,numeric?numberEntry:entry);
        }
        float Slide(Rect r,float value,float min,float max){
            int id=GUIUtility.GetControlID(15546,FocusType.Passive,r);var e=Event.current;
            if(e.type==EventType.MouseDown&&r.Contains(e.mousePosition)){GUIUtility.hotControl=id;e.Use();}
            if(GUIUtility.hotControl==id){
                GUI.changed=true;
                value=Mathf.Lerp(min,max,Mathf.InverseLerp(r.x+8,r.xMax-8,e.mousePosition.x));
                if(e.type==EventType.MouseUp){GUIUtility.hotControl=0;e.Use();}
            }
            float width=r.width-16,k=Mathf.InverseLerp(min,max,value),x=r.x+8+k*width;
            Block(R(r.x+8,r.center.y-4,width,8),Hairline,4);
            Block(R(r.x+8,r.center.y-4,width*k,8),Leaf,4);
            Circle(x,r.center.y+2,25,C(0xb6af92));Circle(x,r.center.y,24,White);Circle(x,r.center.y,15,Leaf);
            return value;
        }
    }
}
