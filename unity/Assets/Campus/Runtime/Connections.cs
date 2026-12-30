using System;
using System.Collections;
using System.Collections.Generic;
using System.Runtime.InteropServices;
using System.Text;
using UnityEngine;
using UnityEngine.Networking;

namespace AfterBell
{
    public sealed partial class CampusGame
    {
        [Serializable] sealed class Session {public Room room;public string token,error,message;public bool valid,ok;public int protocol;}
        [Serializable] sealed class BrowserLink {public string status,error,note,voice;public bool live,muted;public Listing[] rooms;}
        [Serializable] sealed class Listing {public string code,title,map;public int players,capacity;}
        bool online,connecting,reconnecting,posting,disconnectEdge;
        string networkError="",server="",auth="",roomCode="",commandAnswer,voiceText="";
        int revision;
        bool terminal;
        float nextPost;
        UnityWebRequest stream;
        readonly Queue<string> dataFrames=new Queue<string>();
        string RoomTag()=>"房间 "+roomCode;
        InputPacket RoomOptions(string code=""){
            var p=NewRound(false);
            p.boot=false;p.makeRoom=true;p.nickname=prefs.nickname.Trim();
            p.roomTitle=prefs.roomTitle;p.hostBell=prefs.hostBell;p.privateRoom=prefs.privateRoom;
            p.capacity=Mathf.Clamp(prefs.capacity,2,8);p.code=code;return p;
        }
        void OpenRoom(string code){
            if(connecting||online)return;
            code=code.Trim();
            if(code.Length!=0&&(code.Length!=6||Array.Exists(code.ToCharArray(),c=>c<'0'||c>'9'))){Notify("请输入六位房间号");return;}
            server=prefs.host.Trim().TrimEnd('/');
            if(server!=""&&!ValidEndpoint(server)){Notify("请填入完整的 HTTPS 或局域网服务器地址");return;}
            string json=rules.Send(JsonUtility.ToJson(RoomOptions(code)));
            revision++;if(!testing)SavePrefs();networkError="";connecting=true;terminal=false;roomCode=code;voiceText="";
#if UNITY_WEBGL && !UNITY_EDITOR
            campus_join(json,server);
#else
#if UNITY_STANDALONE_OSX || UNITY_EDITOR_OSX
            if(server==""){discovering=false;StartPeer("J"+json);return;}
            if(viaRelay){discovering=false;StopPeer();}
#else
            if(server=="")server="http://127.0.0.1:8931";
#endif
            StartCoroutine(Join(revision,code,json));
#endif
        }
        static bool ValidEndpoint(string endpoint){
            if(!Uri.TryCreate(endpoint,UriKind.Absolute,out var uri)||uri.UserInfo!=""||uri.Fragment!=""||uri.Query!="")return false;
            if(uri.Scheme==Uri.UriSchemeHttps)return true;
            if(uri.Scheme!=Uri.UriSchemeHttp)return false;
            if(uri.IsLoopback||uri.Host.EndsWith(".local",StringComparison.OrdinalIgnoreCase))return true;
            string[] a=uri.Host.Split('.');
            if(a.Length!=4||!int.TryParse(a[0],out int c)||!int.TryParse(a[1],out int b))return false;
            return c==10||c==192&&b==168||c==172&&b>=16&&b<=31;
        }
        void Refuse(string message){
            connecting=false;networkError=message;
            if(online){terminal=true;ClearControls();Set(Page.Lost);}
        }
        void Arrive(string session){
            online=true;connecting=reconnecting=posting=disconnectEdge=false;nextPost=0;
            networkError="";commandAnswer=null;dataFrames.Clear();pickerSession="";
            roomPage=0;Set(Page.Play);
            var cfg=NewRound(false);cfg.connect=session;cfg.endpoint=server;
            StartGame(cfg);
            if(state?.room!=null){roomCode=state.room.code;AdoptRoom(state.room);}
        }
        void CancelRoom(){
            revision++;
#if UNITY_WEBGL && !UNITY_EDITOR
            if(connecting||online||discovering)campus_leave();
#else
#if UNITY_STANDALONE_OSX || UNITY_EDITOR_OSX
            StopPeer();
#endif
            if(online&&auth!=""&&isActiveAndEnabled)StartCoroutine(ExitRoom(server,roomCode,auth));
#endif
            online=connecting=posting=disconnectEdge=reconnecting=discovering=terminal=false;
            if(stream!=null){stream.Abort();stream=null;}
            listing=null;auth=roomCode=networkError=voiceText="";dataFrames.Clear();commandAnswer=null;localNote=0;roomPage=0;
        }
        void ReadNetwork(InputPacket p){
            if(terminal)return;
#if UNITY_WEBGL && !UNITY_EDITOR
            return;
#else
#if UNITY_STANDALONE_OSX || UNITY_EDITOR_OSX
            if(p.command=="mic"&&viaRelay)campus_relay_send("M");
#endif
            if(dataFrames.Count>0){p.packets=dataFrames.ToArray();dataFrames.Clear();}
            p.disconnect=disconnectEdge;disconnectEdge=false;
            p.send=!posting&&!reconnecting&&Time.realtimeSinceStartup>=nextPost;
            p.reply=commandAnswer;commandAnswer=null;
#endif
        }
        long localNote;
        void SendNetwork(){
            if(terminal||state==null)return;
            reconnecting=!state.linked;
            if(state.room?.notes!=null)foreach(var note in state.room.notes){
                if(note.seq<=localNote)continue;localNote=note.seq;
                if(note.from!=state.room.selfId)Notify(note.name+"　"+note.text,4);
            }
#if !UNITY_WEBGL || UNITY_EDITOR
            if(state.resync)StreamReset();
            if(!posting&&!string.IsNullOrEmpty(state.outbox)){
                posting=true;nextPost=Time.realtimeSinceStartup+.04f;
#if UNITY_STANDALONE_OSX || UNITY_EDITOR_OSX
                if(viaRelay){ackDeadline=Time.realtimeSinceStartup+9;campus_relay_send("C"+state.outbox);return;}
#endif
                StartCoroutine(Command(revision,state.outbox));
            }
#endif
        }
        void TickLobby(){
#if UNITY_WEBGL && !UNITY_EDITOR
            if(!terminal&&(connecting||online||discovering)){
                string str=Marshal.PtrToStringUTF8(campus_room());
                if(string.IsNullOrEmpty(str))return;
                var m=JsonUtility.FromJson<BrowserLink>(str);
                if(m.status=="error"){discovering=false;Refuse(m.error);return;}
                if(m.rooms!=null&&discovering&&m.status=="found"){listing=m.rooms;discovering=false;}
                if(m.status=="ready"&&connecting)Arrive("");
                if(!string.IsNullOrEmpty(m.note))Notify(m.note);
                if(m.voice!=null)voiceText=m.voice;
            }
#elif UNITY_STANDALONE_OSX || UNITY_EDITOR_OSX
            if(viaRelay)RelayFrame();
#endif
        }

#if UNITY_WEBGL && !UNITY_EDITOR
        [DllImport("__Internal")] static extern void campus_join(string payload,string endpoint);
        [DllImport("__Internal")] static extern IntPtr campus_room();
        [DllImport("__Internal")] static extern void campus_leave();
        [DllImport("__Internal")] static extern void campus_browse();
#else
        static UnityWebRequest Post(string url,string data,string token=""){
            var req=new UnityWebRequest(url,"POST",new DownloadHandlerBuffer(),new UploadHandlerRaw(Encoding.UTF8.GetBytes(data)));
            req.SetRequestHeader("Content-Type","application/json");
            if(!string.IsNullOrEmpty(token))req.SetRequestHeader("Authorization","Bearer "+token);
            req.timeout=8;req.redirectLimit=0;return req;
        }
        static bool Terminated(long code)=>code==401||code==404||code==410;
        static Session ReadBody(UnityWebRequest req){
            if(req.downloadedBytes==0||req.downloadedBytes>8*1024*1024||!(req.GetResponseHeader("Content-Type")??"").StartsWith("application/json"))return null;
            try{return JsonUtility.FromJson<Session>(req.downloadHandler.text);}catch(ArgumentException){return null;}
        }
        IEnumerator Join(int id,string code,string json){
            using(var req=UnityWebRequest.Get(server+"/api/health")){
                req.timeout=7;req.redirectLimit=0;
                yield return req.SendWebRequest();
                if(id!=revision)yield break;
                var h=ReadBody(req);
                if(h==null||!h.ok||h.protocol!=1){Refuse("连不上房间服务器，请检查地址和服务是否启动。");yield break;}
            }
            using(var req=Post(server+"/api/rooms"+(code==""?"":"/"+code+"/join"),json)){
                yield return req.SendWebRequest();
                if(id!=revision)yield break;
                var s=ReadBody(req);
                if(req.responseCode<200||req.responseCode>=300||s?.room==null){
                    Refuse(s?.error??"无法加入房间");yield break;
                }
                var text=req.downloadHandler.text;
                var check=rules.Send(JsonUtility.ToJson(new InputPacket{sessionTest=true,connect=text}));
                if(!JsonUtility.FromJson<Session>(check).valid){Refuse("房间信息不完整");yield break;}
                auth=s.token;roomCode=s.room.code;
                Arrive(text);
                if(state!=null)StartCoroutine(Receive(id));
            }
        }
        IEnumerator ExitRoom(string host,string code,string token){
            using(var req=Post(host+"/api/leave?room="+code,"{}",token)){yield return req.SendWebRequest();}
        }
        IEnumerator Command(int id,string json){
            using(var req=Post(server+"/api/command?room="+roomCode,json,auth)){
                yield return req.SendWebRequest();
                if(id!=revision)yield break;
                posting=false;
                if(Terminated(req.responseCode)){Refuse(ReadBody(req)?.error??"房间已结束");yield break;}
                if(req.responseCode==0||req.responseCode>=500){StreamReset();yield break;}
                if(ReadBody(req)!=null)commandAnswer=req.downloadHandler.text;
            }
        }
        // Server sends UTF-8 SSE. Decode only complete records. A network read may
        // end in the middle of a Chinese name, a JSON value or a CRLF pair.
        internal sealed class Events : DownloadHandlerScript
        {
            readonly List<byte> line=new List<byte>();
            readonly StringBuilder body=new StringBuilder();
            readonly Action<string,string> receive;
            string mode;
            public float last;
            internal Events(Action<string,string> action):base(new byte[65536]){
                receive=action;last=Time.realtimeSinceStartup;
            }
            protected override bool ReceiveData(byte[] data,int count){
                for(int i=0;i<count;i++){
                    byte c=data[i];if(c==13)continue;
                    if(c!=10){line.Add(c);if(line.Count>8*1024*1024)return false;continue;}
                    string text=line.Count==0?"":Encoding.UTF8.GetString(line.ToArray());line.Clear();
                    if(text.StartsWith("event:"))mode=text.Substring(6).Trim();
                    else if(text.StartsWith("data:")){
                        if(body.Length>0)body.Append('\n');body.Append(text.Substring(5).TrimStart());
                        if(body.Length>8*1024*1024)return false;
                    }else if(text==""&&body.Length>0){
                        if(mode=="state"||mode=="patch")last=Time.realtimeSinceStartup;
                        receive(mode,body.ToString());body.Clear();mode="";
                    }
                }
                return true;
            }
        }
        bool overflow;
        void StreamReset(){
            reconnecting=disconnectEdge=true;dataFrames.Clear();stream?.Abort();
#if UNITY_STANDALONE_OSX || UNITY_EDITOR_OSX
            if(viaRelay){posting=false;commandAnswer=null;campus_relay_send("S");}
#endif
        }
        IEnumerator Receive(int id){
            while(online&&revision==id&&!terminal){
                overflow=false;
                string path=server+"/api/events?room="+roomCode+"&since="+state.sequence+"&delta=1";
                using(var req=new UnityWebRequest(path,"GET")){
                    stream=req;req.redirectLimit=0;
                    var handler=new Events((kind,text)=>{
                        if(id!=revision||terminal||overflow)return;
                        if(kind=="error"){Refuse("房间已结束或已退出");return;}
                        if(kind!="state"&&kind!="patch")return;
                        if(dataFrames.Count>=56){overflow=true;return;}
                        if(kind=="state"&&dataFrames.Count>35)dataFrames.Clear();
                        dataFrames.Enqueue((kind=="patch"?"P":"S")+text);
                    });
                    req.downloadHandler=handler;
                    req.SetRequestHeader("Authorization","Bearer "+auth);
                    req.SetRequestHeader("Accept","text/event-stream");
                    var task=req.SendWebRequest();
                    while(!task.isDone&&id==revision&&!terminal&&!overflow&&Time.realtimeSinceStartup-handler.last<10)yield return null;
                    if(id!=revision)yield break;
                    stream=null;
                    if(!task.isDone)req.Abort();
                    if(Terminated(req.responseCode)){Refuse("房间已结束");yield break;}
                }
                if(id!=revision||terminal)yield break;
                StreamReset();
                yield return new WaitForSecondsRealtime(overflow?.12f:1.5f);
            }
        }
#endif
    }
}
