using UnityEngine;
using System;

namespace AfterBell
{
    public sealed partial class CampusGame
    {
        void Keycap(Rect r,int index){
            var s=Key(index);
            Block(By(r,0,1.9f),C(0x352f23,.27f),7);
            Block(r,C(0xfffeea,.96f),7);
            if(s.StartsWith("鼠标")){
                var box=In(r,4);
                float x=r.center.x,y=r.y+3;
                float h=box.height*.48f;
                var body=R(x-h*.76f,y,h*1.52f,h*2);
                Edge(body,Ink,h*.75f,1.6f);
                Block(R(x-1,y+1,2,h),Ink);
                Block(R(body.x,y+h,body.width,1.4f),Ink);
                Block(R(s.EndsWith("左键")?x-h*.65f:x+1,y+2.6f,h*.55f,h-3),Ink,2);
            }else Label(In(r,1),s,s.Length<2?21:s.Length<=3?14:11,Ink,TextAnchor.MiddleCenter,1);
        }
        void Tip(ref float y,int key,string text,bool held=false){
            if(string.IsNullOrEmpty(text))return;
            float x=vw-rightSafe-131;
            y-=held?65:49;
            Keycap(R(x,y+3,41,29),key);
            Halo(R(x+49,y,130,35),text,19);
            if(held)Halo(R(x,y+31,42,18),"长按",12,TextAnchor.MiddleCenter);
        }
        void FillBar(Rect r,float t,Color tint){
            float radius=r.height*.5f;
            Block(r,C(0x2a343a,.25f),radius);
            var b=In(r,4);b.width*=Mathf.Clamp01(t);Block(b,tint,radius-3);
            Edge(r,C(0xffffff,.78f),radius,2.3f);
        }
        void ScorePanel(World w){
            float x=leftSafe+Mathf.Min(32,vw*.023f),right=vw-rightSafe-25,y=topSafe+16;
            float width=Mathf.Min((right-x)*.34f,465);
            if(Mobile&&pads!=null&&pads.Length>7){var pause=PadRect(7);if(pause.y<y+52&&pause.x>vw*.71f)right=Mathf.Min(right,pause.x-15);}
            bool course=w.stage=="class";
            if(course||w.stage=="dismissal"){
                FillBar(R(x,y,width,26),w.score/Mathf.Max(1,w.goal),C(0xf88933));
                Halo(R(x,y+31,width,35),Mathf.RoundToInt(w.score)+"/"+Number(w.goal),18);
                Halo(R(vw*.32f,y-4,vw*.36f,49),"已抓捕 "+w.caught+" / "+w.team,narrow?23:31,TextAnchor.MiddleCenter);
                Halo(R(right-width,y-4,width,49),course?"距离下课 "+FormatTime(w.time):"下课啦",narrow?22:27,TextAnchor.MiddleRight);
                Halo(R(x,y+76,width,31),"实时排名",22);
                int rows=Math.Min(3,w.leaderboard?.Length??0);
                for(int i=0;i<rows;i++){
                    var a=w.leaderboard[i];
                    float top=y+108+i*34;
                    Halo(R(x,top,Math.Min(164,width*.73f),33),(i+1)+". "+a.name,19);
                    Halo(R(x+Math.Min(164,width*.73f),top,51,33),Mathf.RoundToInt(a.points).ToString(),19,TextAnchor.MiddleRight);
                }
            }else{
                string location=w.onLift?w.floor:w.guide.location;
                Halo(R(x,y,width+16,43),location,23);
                Halo(R(x,y+42,width+50,39),w.guide.role+(online?"　"+RoomTag():""),18);
                string timer=w.stage=="seating"?"距离上课 "+FormatTime(w.countdown):"课间";
                Halo(R(vw*.31f,y-2,vw*.38f,48),timer,27,TextAnchor.MiddleCenter);
            }
            float infoY=y+61;
            if(!string.IsNullOrEmpty(w.notice)&&w.noticeAlpha>0){
                float a=w.noticeAlpha;
                float span=Mathf.Min(vw*.62f,820);
                var r=R((vw-span)/2,infoY,span,49);
                Block(r,C(0x242824,.23f*a),3);
                Halo(In(r,4),w.notice,w.notice.Length>22?18:23,TextAnchor.MiddleCenter,a);
                infoY+=52;
            }
            if(!w.onLift&&!w.holding&&!w.cam.remote&&w.pc?.active!=true&&w.exam?.mode!="card"){
                string task=w.guide.task;
                if(string.IsNullOrEmpty(task)&&w.stage=="class"&&w.elapsed<6&&!w.drawer&&w.slot<0)task=w.guide.intro;
                Halo(R(vw*.23f,infoY,vw*.54f,38),task,narrow?15:18,TextAnchor.MiddleCenter);
            }
        }
        void Stamina(World w){
            if(w.stage!="class"||w.lobby!="teacher"||!string.IsNullOrEmpty(w.workshop?.kit))return;
            float x=leftSafe+13,y=vh-bottomSafe-17;
            if(Mobile){x=vw-rightSafe-27;y=vh*.55f;}
            float h=Mobile?145:219;
            var r=R(x,y-h,16,h);Block(r,C(0x292b29,.33f),8);Edge(r,White,8,2);
            var b=In(r,3);
            b.yMin=b.yMax-b.height*Mathf.Clamp01(w.stamina/100);
            Block(b,w.stamina>20?C(0x49e874):Coral,4);
            Halo(R(Mobile?x-95:x+25,y-62,87,36),Mathf.CeilToInt(w.stamina)+"%",24,Mobile?TextAnchor.MiddleRight:TextAnchor.MiddleLeft);
            Halo(R(Mobile?x-95:x+25,y-31,87,32),"体力",20,Mobile?TextAnchor.MiddleRight:TextAnchor.MiddleLeft);
        }
        void Reticle(World w){
            float x=vw*.5f,y=vh*.5f;
            if(w.progress>0&&w.progress<1){
                float r=30;
                Edge(R(x-r,y-r,r*2,r*2),C(0x1a1c20,.48f),r,5);
                int n=Mathf.CeilToInt(w.progress*48);
                for(int i=0;i<n;i++){
                    float a=2*Mathf.PI*i/48,b=2*Mathf.PI*(i+1)/48;
                    Line(x+27.6f*Mathf.Sin(a),y-27.6f*Mathf.Cos(a),x+27.6f*Mathf.Sin(b),y-27.6f*Mathf.Cos(b),4.5f,White);
                }
            }
            Circle(x,y,prefs.aimSize,White);
            if(w.cues!=null)foreach(var cue in w.cues){
                float alpha=Mathf.Clamp01(cue.age/.1f)*Mathf.Clamp01((1.2f-cue.age)/.55f);
                float radius=Mathf.Min(vw,vh)*(.32f+cue.age*.012f);
                for(int i=-15;i<=15;i++){
                    float a=cue.bearing+.34f*i/15,b=a+.024f;
                    float k=1-i*i/256f,length=radius-11*k;
                    float x0=x+length*Mathf.Sin(a),y0=y-length*Mathf.Cos(a),x1=x+length*Mathf.Sin(b),y1=y-length*Mathf.Cos(b);
                    Line(x0,y0,x1,y1,10*k+2,C(0x313e42,alpha));Line(x0,y0,x1,y1,10*k,C(0xfffef0,alpha));
                }
            }
            var hint=w.intent;
            if(!string.IsNullOrEmpty(hint?.use)){
                float h=x+(w.progress>0?52:33);
                if(!Mobile)Keycap(R(h,y-16,36,37),hint.key=="LMB"?9:4);
                if(hint.held&&!Mobile)Halo(R(h-4,y+22,44,22),"长按",13,TextAnchor.MiddleCenter);
                Halo(R(h+(Mobile?0:49),y-23,x-89,48),hint.use,23);
            }else if(!string.IsNullOrEmpty(hint?.info)){
                Halo(R(vw*.2f,y+47,vw*.6f,42),hint.info,20,TextAnchor.MiddleCenter);
            }
        }
        void KeyHelp(World w){
            if(w.status!="playing"||w.still)return;
            var p=w.player;
            bool teacher=w.lobby=="teacher";
            float y=vh-bottomSafe-14;
            if(!p.sit)Tip(ref y,6,teacher?"奔跑":p.crouch?"爬行":"趴下",true);
            else if(p.onBed)Tip(ref y,6,p.lying?"坐起":"躺下");
            if(!p.crouch)Tip(ref y,7,p.sit?"起身":"跳跃");
            if(teacher&&w.stage=="class")Tip(ref y,8,"黑板擦");
            if(w.stage=="class"||p.carrying)Tip(ref y,9,w.verb,w.eating||w.holding);
            if(!string.IsNullOrEmpty(w.intent?.back))Tip(ref y,5,w.intent.back);
        }
        void PowerTray(Workshop ws){
            if(string.IsNullOrEmpty(ws?.kit))return;
            var kit=KitFor(ws.kit);
            float width=Mobile?342:Mathf.Min(680,vw*.58f),x=(vw-width)/2,y=vh-bottomSafe-(Mobile?77:126);
            var r=R(x,y,width,34);Block(r,C(0x142730,.7f),16);
            var b=In(r,3);b.width*=Mathf.Clamp01(ws.energy/100);
            Block(b,C(0x1c94ab,.74f),15);
            Halo(R(x+16,y,width-32,33),kit.reference+"    "+Number(ws.energy)+" 咒力",17);
            Halo(R(x+12,y,width-26,33),ws.note,16,TextAnchor.MiddleRight);
            if(Mobile)return;
            float size=(width+6)/kit.skills.Length;
            for(int i=0;i<kit.skills.Length;i++){
                var s=kit.skills[i];bool available=s.cost<=ws.energy;
                var box=R(x+i*size,y+42,size-6,64);
                Block(box,available?(i==3?C(0x453071,.93f):C(0x153043,.84f)):C(0x111b25,.53f),12);
                if(available)Edge(box,i==3?C(0xe7b3fa):C(0x95ece7),12);
                Label(R(box.x+4,box.y+5,box.width-8,28),s.name,narrow?14:18,White);
                Label(R(box.x+4,box.y+31,box.width-8,26),(i==3?"G":(i+1).ToString())+"   ·   "+Number(s.cost),16,available?C(0x93efef):Milk);
            }
        }
        void HUD(){
            var w=state;
            if(Mobile)LayoutPad();
            if(Event.current.type==EventType.Repaint){
                ScorePanel(w);Stamina(w);PowerTray(w.workshop);
                Reticle(w);
                if(!Mobile)KeyHelp(w);
                CameraHUD(w);
                if(online&&reconnecting)Halo(R(vw*.25f,148,vw*.5f,36),"正在重新连接房间",18,TextAnchor.MiddleCenter);
                if(!Mobile&&unlocked){
                    var panel=R((vw-382)/2,vh*.70f,382,54);
                    Block(panel,C(0x193533,.84f),18);
                    Label(panel,"点击画面继续，按 ESC 暂停",20,White);
                }
            }
            if(online&&!string.IsNullOrEmpty(voiceText))Halo(R(28,249,230,32),voiceText,16);
            if(Mobile)RenderPad(false);
        }
    }
}
