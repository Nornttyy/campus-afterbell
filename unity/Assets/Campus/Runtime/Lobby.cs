using UnityEngine;
using System;

namespace AfterBell
{
    public sealed partial class CampusGame
    {
        Listing[] listing;
        bool discovering;
        int roomPage,listPage;
        string invite="",chatTo="",chatInput="";
        void AdoptRoom(Room room){
            var settings=room.settings;if(settings==null)return;
            prefs.roomTitle=settings.title??"";prefs.hostBell=settings.bellAccess=="host";
            prefs.privateRoom=settings.visibility!="public";prefs.capacity=room.maxPlayers;
            prefs.chalkCost=settings.chalkStamina;
            if(settings.duration>0)prefs.minutes=settings.duration/60;
            if(settings.target>0)prefs.goal=settings.target;
            if(settings.fields!=null)foreach(var f in settings.fields){
                int i=Array.FindIndex(rules.catalog.tuning,x=>x.key==f.key);
                if(i>=0)prefs.rules[i]=f.value;
            }
        }
        void RoomPage(){
            if(online){MemberList();return;}
            var p=Sheet(824,646,"多人联机",prefs.workshop?"咒力课堂":"普通课堂");
            float x=p.x,y=p.y,b=p.width;
            if(connecting){
                Label(R(x,y+81,b,89),invite==""?"正在创建房间":"正在加入 "+invite,28,Jade);
                if(Button(R(x+65,y+284,b-130,59),"取消连接"))CancelRoom();
                return;
            }
            float col=(b-10)/2f;
            if(Chip(R(x,y,col,43),"创建房间",roomPage==0))roomPage=0;
            if(Chip(R(x+col+10,y,col,43),"加入房间",roomPage==1))roomPage=1;
            L(R(x,y+61,106,43),"玩家昵称",19,Ink);
            prefs.nickname=FieldText(R(x+110,y+61,col-110,43),prefs.nickname,16);
            if(Chip(R(x+col+10,y+61,col*.48f,43),"学生",roleIndex==0))roleIndex=0;
            if(Chip(R(x+col*1.52f+10,y+61,col*.48f,43),"老师",roleIndex==1))roleIndex=1;
            float d=(b+6)/4;
            for(int i=0;i<4;i++)if(Chip(R(x+d*i,y+118,d-6,38),prefs.workshop?KitFor(studentIds[i]).reference:studentNames[i],prefs.face==i,18))prefs.face=i;
            if(roomPage==0){
                L(R(x,y+175,106,44),"房间名称",19,Ink);
                prefs.roomTitle=FieldText(R(x+110,y+175,b-110,44),prefs.roomTitle,36);
                if(string.IsNullOrEmpty(prefs.roomTitle)&&GUIUtility.keyboardControl==0)L(R(x+122,y+175,b-135,44),prefs.nickname+"的房间",19,Faded);
                if(Chip(R(x,y+231,col,42),prefs.privateRoom?"仅房间号加入":"公开房间",prefs.privateRoom,18))prefs.privateRoom=!prefs.privateRoom;
                if(Chip(R(x+col+10,y+231,col,42),prefs.hostBell?"仅房主可按铃":"所有人可按铃",prefs.hostBell,18))prefs.hostBell=!prefs.hostBell;
                var maps=rules.catalog.maps;
                if(Button(R(x,y+287,59,43),"‹"))prefs.floor=(prefs.floor+maps.Length-1)%maps.Length;
                if(Button(R(x+col-59,y+287,59,43),"›"))prefs.floor=(prefs.floor+1)%maps.Length;
                Label(R(x+60,y+287,col-120,43),maps[prefs.floor].floor+"　"+maps[prefs.floor].title,narrow?16:19,Ink);
                if(Button(R(x+col+10,y+287,col,43),"规则设置　"+prefs.capacity+" 人",false,19))ShowRules(Page.Rooms);
            }else{
                L(R(x,y+174,106,44),"房间号",19,Ink);
                invite=FieldText(R(x+110,y+174,b-110,44),invite,6,true);
#if (UNITY_WEBGL && !UNITY_EDITOR) || UNITY_STANDALONE_OSX || UNITY_EDITOR_OSX
                if(prefs.host.Trim()==""&&Chip(R(x,y+232,140,39),discovering?"搜索中":"公开房间",true,17)&&!discovering){
                    discovering=true;listing=null;listPage=0;networkError="";campus_browse();
                }
                if(listing!=null){
                    if(listing.Length==0)Label(R(x+151,y+233,b-160,40),"暂时没有可见房间",19,Faded);
                    for(int i=0;i<2&&listPage*2+i<listing.Length;i++){
                        var l=listing[listPage*2+i];var r=R(x+150,y+229+i*51,b-150,44);
                        Block(r,Parchment,13);
                        L(R(r.x+12,r.y,r.width-133,44),l.title,18,Ink);
                        Right(R(r.xMax-114,r.y,95,44),l.code,19,Jade);
                        if(Click(r))invite=l.code;
                    }
                    if(listing.Length>2&&Chip(R(x,y+281,140,39),"下一页",false))listPage=(listPage+1)%((listing.Length+1)/2);
                }
#else
                Label(R(x,y+236,b,77),"和房主使用同一个服务器，再输入房间号。",20,Faded,TextAnchor.MiddleCenter,1);
#endif
            }
            L(R(x,y+349,106,44),"服务器",19,Ink);
            prefs.host=FieldText(R(x+110,y+349,b-110,44),prefs.host,164);
#if (UNITY_WEBGL && !UNITY_EDITOR) || UNITY_STANDALONE_OSX || UNITY_EDITOR_OSX
            string hint=prefs.host.Trim()==""?"留空可和网页版直接联机，也可以填写专用服务器地址。":"使用专用服务器";
#else
            string hint=prefs.host.Trim()==""?"留空连接本机房间服务器，跨设备请填写房主的局域网地址。":"局域网使用 HTTP，公网使用 HTTPS。";
#endif
            Label(R(x,y+392,b,45),networkError!=""?networkError:hint,16,networkError!=""?Coral:Faded,TextAnchor.MiddleLeft,1,true);
            if(Button(R(x,y+445,b,54),roomPage==0?"创建房间":"加入房间",true,23)){
                if(roomPage==1&&invite.Length!=6)Notify("请输入六位房间号");
                else OpenRoom(roomPage==0?"":invite);
            }
        }
        void MemberList(){
            Room room=state.room;
            if(room?.members==null){LostPage();return;}
            bool host=room.Host,lobby=room.stage=="gathering";
            var p=Sheet(964,663,RoomTag(),reconnecting?"重新连接中":room.settings?.title);
            float x=p.x,y=p.y,b=p.width,col=(b-12)/2;
            if(!string.IsNullOrEmpty(chatTo)){
                var member=Array.Find(room.members,m=>m.id==chatTo);
                if(member==null){chatTo="";return;}
                L(R(x,y,b,44),member.name,25,Jade);
                int yy=0;
                if(room.notes!=null)for(int i=room.notes.Length-1;i>=0&&yy<6;i--){
                    var msg=room.notes[i];
                    if(msg.from!=chatTo&&msg.to!=chatTo)continue;
                    float top=y+330-yy++*53;
                    Block(R(x,top,b,50),msg.from==chatTo?Parchment:Pale,12);
                    L(R(x+9,top,b-18,50),msg.name+"　"+msg.text,17,Ink,1,true);
                }
                chatInput=FieldText(R(x,y+395,b-240,51),chatInput,160);
                if(Button(R(x+b-228,y+395,108,51),"发送",true,20)&&chatInput.Trim().Length>0){
                    pending=new InputPacket{command="social",operation="message",member=member.id,message=chatInput};chatInput="";
                }
                if(Button(R(x+b-108,y+395,108,51),"返回"))chatTo="";
                return;
            }
            if(Chip(R(x,y,col,42),state.lobby=="teacher"?"老师　·　换成学生":"学生　·　换成老师",lobby,18)&&lobby)
                pending=new InputPacket{command="switch",role=state.lobby=="teacher"?"student":"teacher",select=studentIds[prefs.face]};
            if(Chip(R(x+col+12,y,col,42),host?"规则设置":"玩家 "+room.members.Length+" / "+room.maxPlayers,host&&lobby,18)&&host&&lobby)ShowRules(Page.Rooms);
            for(int i=0;i<room.members.Length;i++){
                var m=room.members[i];var r=R(x+(col+12)*(i%2),y+58+(i/2)*79,col,72);
                bool self=m.id==room.selfId,owner=m.id==room.hostId;
                Block(r,self?Pale:Parchment,11);
                string variant=m.rolePreference=="teacher"?"teacher":m.character;
                Icon(R(r.x+7,r.y+13,44,44),Portrait(variant,!string.IsNullOrEmpty(state.workshop?.kit)),White);
                L(R(r.x+58,r.y+5,r.width-65,29),m.name+(owner?"　房主":"")+(self?"　我":""),17,Ink);
                if(!m.connected){L(R(r.x+58,r.y+32,145,34),"离线",15,Coral);continue;}
                if(lobby&&!self){
                    float d=(col-63)/3;
                    if(Chip(R(r.x+57,r.y+35,d-4,29),m.friendSent?"已邀请":m.friendReceived?"回邀":"好友",m.friendSent,14))
                        pending=new InputPacket{command="social",operation="friend",member=m.id};
                    if(Chip(R(r.x+57+d,r.y+35,d-4,29),"私聊",false,14))chatTo=m.id;
                    if(host&&Chip(R(r.x+57+d*2,r.y+35,d-4,29),"移出",false,14))
                        pending=new InputPacket{command="social",operation="remove",member=m.id};
                }else L(R(r.x+58,r.y+32,171,34),variant=="teacher"?"老师":"学生",15,Jade);
            }
            if(host&&lobby){
                if(Chip(R(x,y+386,col,40),prefs.hostBell?"仅房主按铃":"所有人可按铃",prefs.hostBell,17))prefs.hostBell=!prefs.hostBell;
                if(Chip(R(x+col+12,y+386,col,40),prefs.privateRoom?"私人房间":"公开房间",prefs.privateRoom,17))prefs.privateRoom=!prefs.privateRoom;
                if(Button(R(x,y+450,col,53),"保存房间设置")){
                    var cfg=RoomOptions();cfg.makeRoom=false;cfg.command="configure";pending=cfg;
                }
            }else L(R(x,y+446,col,52),room.members.Length+" / "+room.maxPlayers+" 人",19,Ink);
            if(Button(R(x+col+12,y+450,col,53),"返回游戏",true))ResumeGame();
        }
    }
}
