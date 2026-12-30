using UnityEngine;
using System;

namespace AfterBell
{
    public sealed partial class CampusGame
    {
        int inspectSkill;
        float loadMark;
        void DrawUI(){
            if(fault!=null){
                GUI.skin.font=notes?notes:font;
                var panel=R(26,32,Screen.width-52,Mathf.Min(320,Screen.height-64));
                GUI.Box(panel,"加载遇到问题\n"+fault);
                if(GUI.Button(R(panel.center.x-65,panel.yMax-52,130,37),"回到首页")){
                    fault=null;
                    if(rules==null){UnityEngine.SceneManagement.SceneManager.LoadScene(0);return;}
                    ReturnMenu();
                }
                return;
            }
            var previous=GUI.matrix;
            if(!inMenu&&!loading)Veil(state?.vision);
            PaperStart();
            if(inMenu||loading){
                if(!cover)cover=Sprite("cover");
                if(page!=Page.Main||loading)Photo(R(0,0,vw,vh),cover,White,ScaleMode.ScaleAndCrop);
            }
            if(loading){
                Block(R(0,0,vw,vh),C(0x12201c,.48f));
                var r=R((vw-572)/2,vh*.67f,572,122);
                Stamp(r,Milk,4);
                float t=Mathf.Clamp01((stage?.progress??0)*.64f+loadMark);
                string place=state.onLift?state.floor:state.title;
                L(R(r.x+28,r.y+15,370,52),place,26,Ink);
                Right(R(r.x+357,r.y+15,188,52),t<.64f?"准备场景":t<.86f?"准备角色":"准备道具",18,Faded);
                Block(R(r.x+29,r.y+80,r.width-58,15),Hairline,8);
                Block(R(r.x+29,r.y+80,(r.width-58)*t,15),Jade,8);
                GUI.matrix=previous;
                return;
            }
            switch(page){
                case Page.Main:Menu();break;
                case Page.Start:Entry();break;
                case Page.Choose:Choose();break;
                case Page.Rules:RulesPage();break;
                case Page.Settings:Preferences();break;
                case Page.Pad:PadPage();break;
                case Page.Leave:ConfirmExit();break;
                case Page.Credits:About();break;
                case Page.Workshop:Workshop();break;
                case Page.Rooms:RoomPage();break;
                case Page.Pause:PausePage();break;
                case Page.Result:ResultPage();break;
                case Page.Pick:PickPage();break;
                case Page.Play:if(state!=null)HUD();break;
                case Page.Lost:LostPage();break;
            }
            if(toastUntil>Time.unscaledTime){
                float fade=Mathf.Clamp01((toastUntil-Time.unscaledTime)*3);
                var box=R(vw*.5f-280,topSafe+12,560,51);
                Block(box,C(0x223531,.94f*fade),15);
                Label(box,toast,19,C(0xffffff,fade));
            }
            GUI.matrix=previous;
        }
        void PausePage(){
            var w=state;
            bool pick=!string.IsNullOrEmpty(w?.workshop?.kit)&&w.lobby=="student"&&(w.stage=="seating"||w.stage=="gathering");
            var p=Sheet(720,628,"暂停",online?"联机对局仍在继续":null);
            float x=p.x,y=p.y,b=p.width;
            Block(R(x,y,b,105),Parchment,14);
            L(R(x+18,y+8,b-30,38),(w.onLift?w.floor:w.guide.location)+"　"+w.guide.role,21,Jade);
            L(R(x+18,y+44,b-30,57),w.onLift?"选择楼层，再按红色按钮确认。":w.guide.intro,18,Ink,1,true);
            float slot=(b+8)/3;
            int[] controls={4,9,5,6,7,w.lobby=="teacher"?8:11};
            for(int i=0;i<controls.Length;i++){
                int j=controls[i];var r=R(x+(i%3)*slot,y+114+(i/3)*48,slot-8,40);
                Block(r,C(0xf8f5e6),8);
                Label(R(r.x,r.y,r.width*.52f,r.height),Key(j),16,Jade);
                Label(R(r.x+r.width*.5f,r.y,r.width*.5f,r.height),keyLabels[j],15,Ink);
            }
            if(Button(R(x,y+225,b,57),"继续游戏",true,24))ResumeGame();
            if(Button(R(x,y+298,(b-12)/2,53),"设置",false,21,"i-settings"))Settings(Page.Pause);
            if(Button(R(x+(b+12)/2,y+298,(b-12)/2,53),pick?"改选角色":Mobile?"调整按键":"操作设置")){
                if(pick)Set(Page.Pick);
                else if(Mobile){afterSettings=Page.Pause;settingsTab=3;EditPad();}
                else{Settings(Page.Pause);settingsTab=3;}
            }
            if(online){
                if(Button(R(x,y+367,(b-12)/2,53),"房间设置"))Set(Page.Rooms);
                if(Button(R(x+(b+12)/2,y+367,(b-12)/2,53),"离开房间"))ReturnMenu();
            }else{
                if(Button(R(x,y+367,b,53),"返回主菜单"))ReturnMenu();
            }
            Label(R(x,y+439,b,37),online?RoomTag():"菜单关闭后继续",17,Faded,TextAnchor.MiddleCenter,1);
        }
        void ResultPage(){
            bool won=state.status=="won";
            var p=Sheet(685,631,won?"学生获胜":"老师获胜","下课啦",false);
            float x=p.x,y=p.y,b=p.width;
            Block(R(x,y,b,99),Pale,14);
            Label(R(x,y,b*.55f,41),"捣乱值",19,Jade);
            Label(R(x,y+32,b*.55f,61),Mathf.RoundToInt(state.score)+" / "+Number(state.goal),37,Ink);
            Block(R(x+b*.55f,y+17,1.5f,65),Hairline);
            Label(R(x+b*.55f,y,b*.45f,41),"已抓捕",19,Jade);
            Label(R(x+b*.55f,y+32,b*.45f,61),state.caught+" / "+state.team,37,Ink);
            L(R(x,y+110,b,40),"课堂排名",22,Ink);
            var list=state.leaderboard;
            for(int i=0;i<Math.Min(5,list?.Length??0);i++){
                var row=list[i];float yy=y+161+i*45;
                Block(R(x,yy,b,40),row.isSelf?Lemon:Parchment,10);
                L(R(x+12,yy,48,40),(i+1).ToString("00"),20,Jade,1);
                L(R(x+62,yy,b-230,40),row.name,20,Ink);
                if(row.caught)Right(R(x+b-155,yy,70,40),"已抓捕",16,Coral);
                Right(R(x+b-89,yy,74,40),Number(row.points),20,Ink,1);
            }
            if(Button(R(x,y+411,b*.43f,55),"返回主菜单")){ReturnMenu();return;}
            if(Button(R(x+b*.46f,y+411,b*.54f,55),"继续",true))ContinueClass();
        }
        void PickPage(){
            var p=Sheet(906,605,"选择本局角色",state.stage=="seating"?FormatTime(state.countdown):"咒力课堂",false);
            float x=p.x,y=p.y,b=p.width,step=(b+8)/4;
            for(int i=0;i<4;i++){
                var k=KitFor(studentIds[i]);bool selected=i==prefs.face;
                var r=R(x+step*i,y,step-8,165);
                Block(r,selected?Pale:Parchment,14);
                if(selected)Edge(r,Jade,14,2.5f);
                Icon(R(r.center.x-48,y+9,96,96),Portrait(k.id,true),White);
                Label(R(r.x,y+111,r.width,44),k.reference,narrow?20:24,Ink);
                if(Click(r)){prefs.face=i;inspectSkill=0;}
            }
            var kit=KitFor(studentIds[prefs.face]);
            int n=kit.skills.Length;inspectSkill=Mathf.Clamp(inspectSkill,0,n-1);step=(b+8)/n;
            for(int i=0;i<n;i++){
                if(Chip(R(x+i*step,y+185,step-8,48),kit.skills[i].name,i==inspectSkill,narrow?14:18))inspectSkill=i;
            }
            var skill=kit.skills[inspectSkill];
            Block(R(x,y+248,b,97),Parchment,14);
            Label(R(x+8,y+248,118,97),Number(skill.cost)+" 咒力",20,Jade);
            L(R(x+139,y+250,b-157,93),skill.description,narrow?16:19,Ink,1,true);
            L(R(x,y+372,b*.48f,60),"上课前可在暂停菜单改选",18,Faded,1);
            if(Button(R(x+b*.48f,y+372,b*.52f,60),"确认选择",true,23))PickStudent(prefs.face);
        }
        void LostPage(){
            var p=Sheet(635,352,"联机中断",null,false);
            Label(R(p.x,p.y,p.width,88),networkError,20,Ink,TextAnchor.MiddleLeft,0,true);
            if(Button(R(p.x,p.y+129,p.width,55),"返回主菜单",true))ReturnMenu();
        }
    }
}
