#if UNITY_EDITOR_OSX || (UNITY_STANDALONE_OSX && !UNITY_WEBGL)
using System;
using System.Runtime.InteropServices;
using UnityEngine;
namespace AfterBell
{
    public sealed partial class CampusGame
    {
        // The macOS player uses WebKit for the browser peer protocol, including
        // remote audio. Gameplay stays in the same local rules VM as solo play.
        [DllImport("CampusRules")] static extern int campus_relay_fixture();
        [DllImport("CampusRules")] static extern void campus_relay_open(int testPort);
        [DllImport("CampusRules")] static extern void campus_relay_close();
        [DllImport("CampusRules")] static extern void campus_relay_send([MarshalAs(UnmanagedType.LPUTF8Str)]string command);
        [DllImport("CampusRules")] static extern IntPtr campus_relay_fetch(out int size);
        bool viaRelay;
        float deadline,ackDeadline;
        void StartPeer(string cmd){
            int port=0;
#if CAMPUS_TESTS
            if(testing){
                if(!int.TryParse(Argument("-localPeer"),out port)||port<1024||port>65535)
                    throw new InvalidOperationException("Tests require a private signal server");
            }
#endif
            if((port!=0)!=(campus_relay_fixture()!=0)){
                PeerProblem("联机测试插件与当前版本不一致，请重新编译对应插件。");
                return;
            }
            deadline=Time.realtimeSinceStartup+34;
            campus_relay_open(port);
            viaRelay=true;
            campus_relay_send(cmd);
        }
        void StopPeer(){
            if(!viaRelay)return;
            viaRelay=false;campus_relay_close();
        }
        void PeerProblem(string message){
            StopPeer();
            if(discovering){discovering=false;networkError=message;}
            else Refuse(message);
        }
        void RelayFrame(){
            float now=Time.realtimeSinceStartup;
            if((connecting||discovering)&&now>=deadline){PeerProblem("连接超时，请检查网络后重试。");return;}
            if(posting&&now>=ackDeadline){
                posting=false;reconnecting=disconnectEdge=true;campus_relay_send("S");
            }
            for(int i=0;i<60&&viaRelay;i++){
                IntPtr bytes=campus_relay_fetch(out int length);
                if(bytes==IntPtr.Zero||length<1)break;
                string packet=Marshal.PtrToStringUTF8(bytes,length);
                switch(packet[0]){
                    case 'J':
                        if(!connecting)break;
                        var data=packet.Substring(1);
                        var check=rules.Send(JsonUtility.ToJson(new InputPacket{sessionTest=true,connect=data}));
                        if(!JsonUtility.FromJson<Session>(check).valid){PeerProblem("房间数据无效。");return;}
                        Arrive(data);
                        break;
                    case 'S':case 'P':
                        if(!online)break;
                        if(dataFrames.Count>=56){dataFrames.Clear();if(packet[0]!='S'){StreamReset();break;}}
                        if(packet[0]=='S'&&dataFrames.Count>35)dataFrames.Clear();
                        dataFrames.Enqueue(packet);break;
                    case 'D':
                        posting=false;reconnecting=disconnectEdge=true;dataFrames.Clear();commandAnswer=null;break;
                    case 'A':
                        if(posting)commandAnswer=packet.Substring(1);
                        posting=false;break;
                    case 'N':
                        var n=JsonUtility.FromJson<BrowserLink>(packet.Substring(1));
                        if(!string.IsNullOrEmpty(n.note))Notify(n.note);
                        if(!string.IsNullOrEmpty(n.voice))voiceText=n.voice;
                        break;
                    case 'L':
                        listing=JsonUtility.FromJson<BrowserLink>(packet.Substring(1)).rooms??Array.Empty<Listing>();
                        StopPeer();discovering=false;break;
#if CAMPUS_TESTS
                    case 'T':Debug.Log("Test WebRTC "+packet.Substring(1));break;
#endif
                    case 'E':PeerProblem(packet.Substring(1));return;
                }
            }
        }
        void campus_browse()=>StartPeer("L");
    }
}
#endif
