using System;
using System.Collections;
using System.Collections.Generic;
using System.Globalization;
using UnityEngine;
using Random=UnityEngine.Random;

namespace AfterBell
{
    public sealed partial class CampusGame
    {
        enum Page {Play,Main,Start,Choose,Settings,Pad,Rules,Rooms,Credits,Workshop,Pause,Result,Pick,Leave,Lost}
        Page page=Page.Main;
        Page afterSettings=Page.Main,afterRules=Page.Choose;
        InputPacket pending;
        bool unlocked,hasFocus=true,suppressMouse;
        string toast="";
        float toastUntil;
        int roleIndex,kitIndex,settingsTab;
        static readonly string[] studentIds={"boy","girl","glasses","ponytail"};
        static readonly string[] studentNames={"男同学","紫发同学","眼镜同学","马尾同学"};
        static readonly string[] tabNames={"通用","图像","音频","控制"};
        static readonly string[] keyLabels={"前进","后退","左移","右移","交互","放回 / 返回","爬行 / 奔跑","起身 / 跳跃","老师技能","使用","麦克风","暂停"};
        Kit KitFor(string id){
            foreach(var k in rules.catalog.kits)if(k.id==id)return k;return rules.catalog.kits[0];
        }
        string Portrait(string variant,bool workshop=false)=>workshop?"face-workshop-"+variant+(variant=="teacher"?"312":"310"):"face-"+variant;
        InputPacket NewRound(bool quick){
            var fields=rules.catalog.tuning;
            var result=new Field[fields.Length];
            for(int i=0;i<fields.Length;i++)result[i]=new Field{key=fields[i].key,value=prefs.rules[i]};
            return new InputPacket{
                boot=true,map=rules.catalog.maps[prefs.floor].id,role=roleIndex==1?"teacher":"student",quick=quick,
                character=studentIds[prefs.face],workshop=prefs.workshop,seed=Random.Range(0,1000000000),tuning=result,
                chalkStamina=prefs.chalkCost,target=prefs.goal,duration=prefs.minutes*60,soloTeammates=prefs.teammates};
        }
        void Notify(string value,float seconds=3){
            toast=value;toastUntil=Time.unscaledTime+seconds;
        }
        void Lock(bool capture){
            bool lockIt=capture&&!Mobile&&!testing&&hasFocus;
            Cursor.visible=!lockIt;
            Cursor.lockState=lockIt?CursorLockMode.Locked:CursorLockMode.None;
            unlocked=!lockIt;
            if(lockIt){suppressMouse=true;needLockAt=Time.unscaledTime;}
        }
        void Set(Page next){
            page=next;editKey=-1;
            if(Event.current!=null)GUI.FocusControl(null);
            if(next==Page.Play){Lock(true);return;}
            ClearControls();Lock(false);
        }
        void Queue(string command){
            pending=new InputPacket{command=command};
        }
        void ResumeGame(){
            pending=new InputPacket{command="resume"};
            Set(Page.Play);
        }
        void PauseGame(){
            if(page!=Page.Play||loading||state==null||inMenu)return;
            Queue("pause");Set(Page.Pause);
        }
        void Settings(Page origin){afterSettings=origin;settingsTab=0;Set(Page.Settings);}
        void Back(){
            switch(page){
                case Page.Play:PauseGame();break;
                case Page.Pause:ResumeGame();break;
                case Page.Pad:case Page.Settings:
                    if(editKey>=0){editKey=-1;return;}
                    SavePrefs();Set(page==Page.Pad?Page.Settings:afterSettings);break;
                case Page.Rules:CommitRules();Set(afterRules);break;
                case Page.Choose:Set(Page.Start);break;
                case Page.Rooms:if(online)Set(Page.Pause);else{CancelRoom();Set(Page.Start);}break;
                case Page.Workshop:SavePrefs();Set(Page.Main);break;
                case Page.Leave:case Page.Credits:case Page.Start:Set(Page.Main);break;
                case Page.Main:Set(Page.Leave);break;
                case Page.Pick:PickStudent(prefs.face);break;
                default:ReturnMenu();break;
            }
        }
        void ReturnMenu(){
            SavePrefs();CancelRoom();ClearControls();
            loading=false;pending=null;state=null;inMenu=true;
            radio?.Stop();spells?.Reset();cut?.Reset();fp?.Hide();inventory?.Clear();cast?.Reset();fragments?.Reset();effects?.Reset();foley?.Clear();
            examDesk?.Dispose();examDesk=null;
            displays?.Dispose();displays=null;
            stage?.Dispose();stage=null;
            view.backgroundColor=Ink;Set(Page.Main);
        }
        void StartSolo(bool quick){
            SavePrefs();
            pickerSession="";Set(Page.Play);StartGame(NewRound(quick));
        }
        void Menu(){
            if(!cover)cover=Sprite("cover");
            Photo(R(0,0,vw,vh),cover,White,ScaleMode.ScaleAndCrop);
            float scale=narrow?1:Mathf.Clamp(vw/1280,.92f,1.15f);
            float width=narrow?vw:422*scale,left=narrow?0:leftSafe;
            float start=narrow?vh*.42f:0;
            float h=vh-start;
            if(narrow)Photo(R(0,0,vw,vh*.5f),cover,White,ScaleMode.ScaleAndCrop);
            Block(R(0,start,width+left+10,h+20),C(0xf6c449),narrow?44:0);
            Block(R(-20,start+1,width+left+15,h+20),C(0xfff5d7),narrow?44:0);
            float x=left+width*.125f,w=width*.73f;
            float y=start+(h-644)/2;
            var mat=GUI.matrix;
            GUIUtility.RotateAroundPivot(-4,new Vector2(x+w*.5f,y+133));
            Block(R(x+2,y+6,w*.54f,32),Jade,5);Label(R(x+3,y+6,w*.54f,32),"CAMPUS AFTERBELL",16,White);
            Label(R(x-14,y+38,w+20,75),"我带过的",60,Ink,TextAnchor.MiddleLeft,2);
            Block(R(x-5,y+170,w+9,28),C(0xfbd574),6);
            Label(R(x-11,y+98,w+20,101),"最差一届",Mathf.RoundToInt(w*.242f),C(0xe89f4d),TextAnchor.MiddleCenter,2);
            Label(R(x-14,y+94,w+20,101),"最差一届",Mathf.RoundToInt(w*.242f),C(0x194e4c),TextAnchor.MiddleCenter,2);
            Icon(R(x+w-73,y+12,63,63),"i-bell",Coral);
            Line(x+w-73,y+32,x+w-90,y+21,4,Coral);
            Line(x+w-59,y+17,x+w-65,y+4,4,Coral);
            GUI.matrix=mat;
            string[] labels={"开始游戏","设置","开发人员名单","退出游戏"};
            for(int i=0;i<4;i++){
                var r=R(x,y+251+89*i,w,65);
                bool hover=Hover(r);
                if(hover)r.x+=5;
                Block(By(r,0,6),C(0xb8ae8e),17);
                Block(r,hover?White:Milk,17);
                if(hover)Edge(In(r,-3),Jade,21,4);
                Label(r,labels[i],30,Ink);
                if(hover)Icon(R(r.xMax-52,r.y+10,42,42),"i-arrow",Jade);
                if(!Click(r))continue;
                if(i==0)Set(Page.Start);else if(i==1)Settings(Page.Main);else if(i==2)Set(Page.Credits);else Set(Page.Leave);
            }
            float rx=vw-rightSafe-28,ry=topSafe+21;
            if(Symbol(R(rx-116,ry,47,47),prefs.mute?"i-muted":"i-audio",Milk,Jade)){prefs.mute=!prefs.mute;ApplyPrefs();SavePrefs();}
            if(Symbol(R(rx-55,ry,47,47),"i-expand",Milk,Jade))Screen.fullScreen=!Screen.fullScreen;
            if(Button(R(rx-197,(narrow?start-88:vh-bottomSafe-86),192,58),"创意工坊",prefs.workshop,23,"i-workshop"))Set(Page.Workshop);
            if(!narrow)L(R(x,vh-40-bottomSafe,w,32),"CAMPUS  /  UNITY",14,C(0x7c785c));
        }
        void Entry(){
            Rect p=Sheet(594,495,"开始游戏");
            float x=p.x,y=p.y,w=p.width;
            L(R(x,y,w,34),"人机队友",23,Ink);L(R(x,y+38,w,30),"单人当学生时，一起得分、互相救援",18,Faded,1);
            float b=(w-24)/5;
            for(int i=0;i<5;i++)if(Chip(R(x+i*(b+6),y+84,b,42),i==0?"独自":i+" 人",prefs.teammates==i))prefs.teammates=i;
            if(Button(R(x,y+162,w,59),"单人游戏",true,25))Set(Page.Choose);
            if(Button(R(x,y+242,w,59),"多人联机",false,25))Set(Page.Rooms);
            Label(R(x,y+319,w,33),prefs.workshop?"已启用　咒力课堂":"普通课堂",18,Faded);
        }
        void Choose(){
            var p=Sheet(938,660,"单人游戏",prefs.workshop?"创意工坊 · 咒力课堂":"普通课堂");
            float x=p.x,y=p.y,w=p.width;
            float col=(w-10)/2;
            if(Chip(R(x,y,col,43),"学生",roleIndex==0,21))roleIndex=0;
            if(Chip(R(x+col+10,y,col,43),"老师",roleIndex==1,21))roleIndex=1;
            if(roleIndex==0){
                float span=(w+6)/4;
                for(int i=0;i<4;i++){
                    var r=R(x+span*i,y+59,span-6,65);bool selected=prefs.face==i;
                    Block(r,selected?Pale:Hover(r)?Lemon:Parchment,12);if(selected)Edge(r,Leaf,12,2);
                    Icon(R(r.x+7,r.y+7,50,50),Portrait(studentIds[i],prefs.workshop),White);
                    Label(R(r.x+54,r.y,r.width-55,65),prefs.workshop?KitFor(studentIds[i]).reference:studentNames[i],narrow?15:20,Ink);
                    if(Click(r))prefs.face=i;
                }
            }else{
                Block(R(x,y+59,w,65),Pale,13);Icon(R(x+8,y+65,54,54),Portrait("teacher",prefs.workshop),White);
                L(R(x+74,y+59,w-85,65),prefs.workshop?"两面宿傩　使用咒力阻止捣蛋。":"巡堂老师　观察同学，抓住捣蛋的学生。",21,Ink);
            }
            L(R(x,y+139,w*.6f,36),"起始楼层",22,Ink);
            if(Chip(R(x+w-138,y+137,138,38),"规则设置",false,18))ShowRules(Page.Choose);
            var floors=rules.catalog.maps;
            const int cols=3;
            float width=(w-20)/cols;
            for(int i=0;i<floors.Length;i++){
                var m=floors[i];var r=R(x+i%cols*(width+10),y+190+i/cols*52,width,44);
                bool selected=prefs.floor==i;Block(r,selected?Jade:Hover(r)?Lemon:Parchment,11);
                var tag=R(r.x+5,r.y+5,40,34);
                Block(tag,selected?Milk:Hairline,8);Label(tag,m.floor,20,selected?Jade:Ink,TextAnchor.MiddleCenter,1);
                L(R(r.x+54,r.y,r.width-56,r.height),m.title,narrow?16:20,selected?White:Ink);
                if(Click(r))prefs.floor=i;
            }
            if(Button(R(x,y+414,col,57),"先去走廊",true,23,"i-arrow"))StartSolo(false);
            if(Button(R(x+col+10,y+414,col,57),"直接上课",false,23,"i-bell"))StartSolo(true);
            Label(R(x,y+484,w,32),Number(prefs.minutes)+" 分钟　·　目标 "+Number(prefs.goal)+" 分　·　走廊里可以换楼层和身份",narrow?15:18,Faded);
        }
        void Workshop(){
            var r=Sheet(980,657,"创意工坊","咒力课堂");
            float x=r.x,y=r.y,w=r.width,slot=(w+8)/5;var kits=rules.catalog.kits;
            for(int i=0;i<kits.Length;i++){
                var p=R(x+i*slot,y,slot-8,104);var k=kits[i];
                Block(p,kitIndex==i?Pale:Parchment,13);if(kitIndex==i)Edge(p,Jade,13,2);
                Icon(R(p.center.x-31,y+4,62,62),Portrait(k.id,true),White);
                Label(R(p.x,y+65,p.width,36),k.reference,narrow?15:19,Ink);
                if(Click(p))kitIndex=i;
            }
            var kit=kits[kitIndex];
            L(R(x,y+115,w,51),kitIndex==0?"老师会自动恢复咒力，技能没有冷却时间。":"翻抽屉找咒力，拿在手里长按吸收。技能没有冷却时间。",narrow?16:19,Jade,1);
            for(int i=0;i<kit.skills.Length;i++){
                float sy=y+167+i*68;var skill=kit.skills[i];
                Block(R(x,sy,w,1.5f),Hairline);
                L(R(x+6,sy+2,165,34),skill.name,narrow?17:20,i==3?Coral:Ink);
                L(R(x+6,sy+35,132,23),Number(skill.cost)+" 咒力",16,Faded);
                L(R(x+168,sy+1,w-171,64),skill.description,narrow?15:18,Ink,1,true);
            }
            if(Button(R(x,y+452,w*.54f,57),prefs.workshop?"已启用咒力课堂":"启用咒力课堂",prefs.workshop,21)){
                prefs.workshop=!prefs.workshop;SavePrefs();
            }
            if(Button(R(x+w*.56f,y+452,w*.44f,57),"开始游戏",true,21))Set(Page.Start);
        }
        void About(){
            var p=Sheet(660,424,"开发人员名单");
            float x=p.x,y=p.y,w=p.width;
            string[] items={"网页版项目","作品参考","界面字体","引擎和规则"};
            string[] authors={"Nornttyy / campus-afterbell","顽核社 Funcore Games","Campus Notes / Paper · 站酷快乐体","Unity · QuickJS"};
            for(int i=0;i<4;i++){
                L(R(x,y+i*52,137,48),items[i],19,Jade);L(R(x+145,y+i*52,w-145,48),authors[i],19,Ink,1);
            }
            if(Button(R(x,y+225,w,48),"返回主菜单",true))Back();
        }
        void ConfirmExit(){
            var p=Sheet(556,297,"退出游戏");
#if UNITY_WEBGL && !UNITY_EDITOR
            Label(R(p.x,p.y,p.width,55),"浏览器版可以直接关闭这个标签页。",21,Ink);
            if(Button(R(p.x,p.y+86,p.width,52),"返回主菜单",true))Back();
#else
            Label(R(p.x,p.y,p.width,55),"要退出游戏吗？",24,Ink);
            if(Button(R(p.x,p.y+86,p.width*.48f,52),"返回"))Back();
            if(Button(R(p.x+p.width*.52f,p.y+86,p.width*.48f,52),"退出",true)){SavePrefs();Application.Quit();}
#endif
        }
    }
}
