#if UNITY_WEBGL && !UNITY_EDITOR
using System;
using System.Runtime.InteropServices;
using UnityEngine;

namespace AfterBell
{
    // Browser keeps its own Web Audio buffers on the same clock as the
    // Unity mixer. Time spent looking up must not advance a bite.
    public sealed class Foley:IDisposable
    {
        [DllImport("__Internal")]static extern void campus_sound_begin();
        [DllImport("__Internal")]static extern void campus_sound_level(float v);
        [DllImport("__Internal")]static extern void campus_sound_event(string id,float gain);
        [DllImport("__Internal")]static extern int campus_sound_bite(int hold,float t,int complete);
        [DllImport("__Internal")]static extern void campus_sound_clear();
        public int biteStarts,issued;
        public bool chewing{get;private set;}
        bool muted,usingFood;
        public Foley(AudioClip[] unused){campus_sound_begin();}
        public void Settings(float percentage,bool mute){
            muted=mute||percentage<=0;
            campus_sound_level(muted?0:.55f*Mathf.Clamp01(percentage/100f));
            if(muted)Clear();
        }
        public void Pump(){}
        public void Play(string id,float gain=1){
            if(muted||gain<=0||string.IsNullOrEmpty(id))return;
            campus_sound_event(id,Mathf.Clamp01(gain));issued++;
        }
        public void Sync(World w){
            if(muted)return;
            if(w.sounds!=null)foreach(var s in w.sounds)Play(s.kind,s.gain);
            if(!usingFood&&!w.usingBite&&!w.finishBite)return;
            int voice=campus_sound_bite(w.usingBite?1:0,w.biteTime,w.finishBite?1:0);
            chewing=voice>0;usingFood=w.usingBite;
            if(voice>1)biteStarts++;
        }
        public void Clear(){usingFood=chewing=false;campus_sound_clear();}
        public void Dispose()=>Clear();
    }
}
#endif
