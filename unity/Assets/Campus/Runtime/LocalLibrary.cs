using System;
using System.Collections.Generic;
using System.Runtime.InteropServices;
using System.IO;
using System.Text;
using UnityEngine;

namespace AfterBell
{
    // Audio stays in the user's own library. A network packet can select a
    // catalog id but can never contain a file name or a URL to play.
    sealed class LocalLibrary:IDisposable
    {
        const string Pref="afterbell.radio-folder.1";
        readonly string[] catalog;
        readonly Dictionary<string,string> paths=new Dictionary<string,string>();
        string track;
        int activation;
        float next;
        bool wasRunning;
#if UNITY_WEBGL && !UNITY_EDITOR
        const string API="__Internal";
        [DllImport(API)]static extern void campus_library_open(string known);
        [DllImport(API)]static extern int campus_library_count();
        [DllImport(API)]static extern void campus_library_reset();
        public int Count=>campus_library_count();
        public string Guide=>"选择本机曲目文件，文件名沿用网页版的 track-… 或 field-march。本次打开期间有效。";
        public void Select(){campus_library_open(string.Join("|",catalog));next=0;}
        public void Forget(){Stop();campus_library_reset();}
#else
        const string API="CampusRules";
        public int Count=>paths.Count;
#if UNITY_STANDALONE_OSX || UNITY_EDITOR_OSX
        [DllImport(API)]static extern int campus_library_folder(byte[] folder,int count);
        public string Guide=>"选择网页版的 assets/audio 文件夹，或把自己的广播文件放入游戏同级 Radio 文件夹。";
        public void Select(){
            byte[] utf8=new byte[8192];
            int length=campus_library_folder(utf8,utf8.Length);
            if(length<1)return;
            string folder=Encoding.UTF8.GetString(utf8,0,length);
            Stop();Index(folder);PlayerPrefs.SetString(Pref,folder);PlayerPrefs.Save();
        }
#else
        public string Guide=>"把本机音频放入游戏旁边的 Radio 文件夹，再重新扫描。";
        public void Select(){Stop();Index(DefaultFolder());}
#endif
        public void Forget(){Stop();paths.Clear();PlayerPrefs.SetString(Pref,"");PlayerPrefs.Save();}
        static string DefaultFolder(){
            string data=Application.dataPath;
#if UNITY_STANDALONE_OSX && !UNITY_EDITOR
            string root=Path.GetFullPath(Path.Combine(data,"../.."));
#else
            string root=Path.GetFullPath(Path.Combine(data,".."));
#endif
            var external=Path.Combine(root,"Radio");
            if(Directory.Exists(external))return external;
            // In a checkout and in the side-by-side macOS distribution only.
            var web=Path.GetFullPath(Path.Combine(root,"../campus-afterbell/dist/assets/audio"));
            return Directory.Exists(web)?web:external;
        }
        void Index(string folder){
            paths.Clear();
            if(string.IsNullOrEmpty(folder)||!Directory.Exists(folder))return;
            string[] formats={".m4a",".mp3",".wav",".aac",".flac"};
            foreach(string id in catalog)foreach(var ext in formats){
                var path=Path.Combine(folder,id+ext);
                if(File.Exists(path)){paths[id]=path;break;}
            }
        }
#endif
#if (UNITY_WEBGL && !UNITY_EDITOR) || UNITY_STANDALONE_OSX || UNITY_EDITOR_OSX
        [DllImport(API)]static extern double campus_audio(string path,double age,float volume,int run,int reset);
        [DllImport(API)]static extern void campus_audio_clear();
#endif
        public LocalLibrary(string[] known){
            catalog=known??Array.Empty<string>();
#if !UNITY_WEBGL || UNITY_EDITOR
            Index(PlayerPrefs.GetString(Pref,DefaultFolder()));
#endif
        }
        public void Update(Address pa,bool live,int volume,bool muted){
            if(!live||pa==null||string.IsNullOrEmpty(pa.track)){Stop();return;}
            bool change=track!=pa.track||activation!=pa.activation;
            bool run=pa.run&&!muted&&volume>0;
            if(!change&&wasRunning==run&&Time.unscaledTime<next)return;
            next=Time.unscaledTime+.20f;
            if(change){Stop();track=pa.track;activation=pa.activation;}
            wasRunning=run;
            float gain=.38f*pa.gain*volume/55f;
#if UNITY_WEBGL && !UNITY_EDITOR
            campus_audio(track,pa.age,gain,run?1:0,change?1:0);
#elif UNITY_STANDALONE_OSX || UNITY_EDITOR_OSX
            if(paths.TryGetValue(track,out var path))campus_audio(path,pa.age,gain,run?1:0,change?1:0);
#elif UNITY_STANDALONE_WIN
            if(paths.TryGetValue(track,out var path))DesktopTrack.Play(path,pa.age,gain,run,change);
#endif
        }
        public void Stop(){
            if(string.IsNullOrEmpty(track))return;
#if (UNITY_WEBGL && !UNITY_EDITOR) || UNITY_STANDALONE_OSX || UNITY_EDITOR_OSX
            campus_audio_clear();
#elif UNITY_STANDALONE_WIN
            DesktopTrack.Stop();
#endif
            track="";wasRunning=false;
        }
        public void Dispose()=>Stop();
    }
#if UNITY_STANDALONE_WIN && !UNITY_EDITOR_OSX
    // Uses the local codec of Windows. WebView2 builds instead use the
    // standard browser file picker and never need a native music plug-in.
    static class DesktopTrack
    {
        [DllImport("winmm.dll",CharSet=CharSet.Unicode)]
        static extern uint mciSendStringW(string request,StringBuilder answer,int cap,IntPtr callback);
        const string Slot="campusPrivateRadio";
        static bool opened,running;
        static int length;
        static bool Send(string s)=>mciSendStringW(s,null,0,IntPtr.Zero)==0;
        static int Value(string key){
            var result=new StringBuilder(40);
            return mciSendStringW("status "+Slot+" "+key,result,40,IntPtr.Zero)==0&&int.TryParse(result.ToString(),out var v)?v:0;
        }
        public static void Play(string path,float age,float gain,bool run,bool restart){
            if(restart){
                Stop();
                if(path.IndexOf('"')>=0)return;
                opened=Send("open \""+path+"\" type mpegvideo alias "+Slot);
                if(!opened)return;
                Send("set "+Slot+" time format milliseconds");length=Value("length");
            }
            if(!opened)return;
            if(!run){if(running)Send("pause "+Slot);running=false;return;}
            int position=length>0?(int)(age*1000%length):0;
            Send("setaudio "+Slot+" volume to "+Mathf.RoundToInt(1000*Mathf.Clamp01(gain)));
            if(!running||Math.Abs(position-Value("position"))>750){
                Send("seek "+Slot+" to "+position);running=Send("play "+Slot+" repeat");
            }
        }
        public static void Stop(){if(opened)Send("close "+Slot);opened=running=false;length=0;}
    }
#endif
}
