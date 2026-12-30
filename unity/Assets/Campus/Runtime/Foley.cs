using System;
using System.Collections.Generic;
using UnityEngine;

namespace AfterBell
{
#if !UNITY_WEBGL || UNITY_EDITOR
    // Native mixer. A voice belongs to a single event. Only the
    // current local bite follows the button, even if the next bite has started.
    public sealed class Foley:IDisposable
    {
        [Serializable] sealed class Index { public string[] recorded,generated; }
        readonly GameObject mixer=new GameObject("Campus foley");
        readonly Dictionary<string,AudioClip> clips=new Dictionary<string,AudioClip>();
        readonly Dictionary<string,int> counts=new Dictionary<string,int>();
        readonly Dictionary<string,double> times=new Dictionary<string,double>();
        readonly HashSet<string> variations;
        readonly AudioSource[] channels=new AudioSource[21];
        struct Pending {public AudioClip clip;public float gain,expiry;}
        readonly List<Pending> waiting=new List<Pending>();
        int cursor;
        AudioSource bite;
        bool heard,muted,paused;
        float volume=.3025f;
        public int biteStarts,issued;
        public bool chewing=>bite!=null&&bite.isPlaying;
        public Foley(AudioClip[] bank){
            if(bank!=null)foreach(var sample in bank)if(sample)clips.Add(sample.name,sample);
            var index=JsonUtility.FromJson<Index>(Resources.Load<TextAsset>("Foley/index").text);
            variations=new HashSet<string>(index.generated);
            for(int i=0;i<channels.Length;i++){
                var voice=mixer.AddComponent<AudioSource>();
                voice.playOnAwake=false;voice.loop=false;voice.spatialBlend=0;
                voice.bypassEffects=voice.bypassListenerEffects=voice.bypassReverbZones=true;
                channels[i]=voice;
            }
            AudioListener.volume=volume;
            Fetch("tap");Fetch("drawer-open-0");Fetch("chair-0");Fetch("step-0");Fetch("use-crunch");
        }
        public void Settings(float percentage,bool mute){
            volume=.55f*Mathf.Clamp01(percentage/100);
            muted=mute||volume==0;
            AudioListener.volume=muted?0:volume;
            if(muted)Clear();
        }
        public void Clear(){
            foreach(var v in channels)v.Stop();
            bite=null;heard=false;paused=false;
            times.Clear();counts.Clear();waiting.Clear();
        }
        AudioClip Fetch(string id){
            clips.TryGetValue(id,out AudioClip clip);
#if UNITY_EDITOR
            if(!clip){
                clip=UnityEditor.AssetDatabase.LoadAssetAtPath<AudioClip>("Assets/Campus/Sounds/"+id+".wav");
                clips[id]=clip;
            }
#endif
            if(!clip)Debug.LogWarning("Unregistered effect "+id);
            else if(clip.loadState==AudioDataLoadState.Unloaded)clip.LoadAudioData();
            return clip;
        }
        public void Pump(){
            for(int i=waiting.Count-1;i>=0;i--){
                var a=waiting[i];
                if(!a.clip||Time.realtimeSinceStartup>a.expiry){waiting.RemoveAt(i);continue;}
                if(a.clip.loadState!=AudioDataLoadState.Loaded)continue;
                waiting.RemoveAt(i);Schedule(a.clip,a.gain);
            }
        }
        AudioSource Voice(string id,float gain){
            var clip=Fetch(id);
            if(!clip)return null;
            if(clip.loadState!=AudioDataLoadState.Loaded){
                // Bites are requested again while held, never after release.
                if(id!="use-crunch"&&waiting.Count<20)waiting.Add(new Pending{clip=clip,gain=gain,expiry=Time.realtimeSinceStartup+.28f});
                return null;
            }
            return Schedule(clip,gain);
        }
        AudioSource Schedule(AudioClip clip,float gain){
            for(int i=0;i<channels.Length;i++){
                cursor=(cursor+1)%channels.Length;
                var v=channels[cursor];
                if(v==bite||v.isPlaying)continue;
                v.clip=clip;v.volume=Mathf.Clamp01(gain);
                v.Play();issued++;
                return v;
            }
            return null;
        }
        public void Play(string id,float gain=1){
            if(muted||gain<=0||string.IsNullOrEmpty(id))return;
            if(id=="drink-complete")id="food-complete";
            var now=Time.realtimeSinceStartupAsDouble;
            if(times.TryGetValue(id,out var last)&&now-last<(id=="step"?.09:id.StartsWith("pen-",StringComparison.Ordinal)?.05:.035))return;
            times[id]=now;
            if(id=="step"||variations.Contains(id)){
                counts.TryGetValue(id,out int n);
                counts[id]=(n+1)%6;id+="-"+n;
            }
            Voice(id,gain);
        }
        public void Sync(World w){
            if(muted)return;
            if(w.finishBite){bite=null;heard=false;paused=false;}
            if(w.sounds!=null)foreach(var s in w.sounds)Play(s.kind,s.gain);
            if(!w.usingBite){
                if(bite)bite.Stop();
                bite=null;heard=false;paused=false;return;
            }
            if(w.biteTime<.1f){
                if(bite&&bite.isPlaying){bite.Pause();paused=true;}
            }else if(paused&&bite){bite.UnPause();paused=false;}
            else if(!heard){
                bite=Voice("use-crunch",.38f*1.15f);
                heard=bite!=null;
                if(heard)biteStarts++;
            }
        }
        public void Dispose(){UnityEngine.Object.Destroy(mixer);clips.Clear();}
    }
#endif
}
