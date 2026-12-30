using System;
using System.Globalization;
using UnityEngine;

namespace AfterBell
{
    public sealed partial class CampusGame
    {
        [Serializable] public sealed class PadPoint {public int set,button;public float x,y,size;}
        [Serializable] public sealed class Setup
        {
            public int floor=1,teammates,face,capacity=8,quality=1,input,aimSize=5,volume=55,brightness=100,saturation=100,shadow=100;
            public float minutes=10,goal=120,sensitivity=1,touch=1,diameter=74,gap=14,margin=22,bottom=24;
            public bool mute,motion=true,workshop,chalkCost,left,privateRoom=true,hostBell;
            public float[] rules;
            public KeyCode[] keys;
            public PadPoint[] layout=Array.Empty<PadPoint>();
            public string host="",nickname="同学",roomTitle="";
        }
        const string Store="afterbell.controls.1";
        static readonly KeyCode[] defaults={KeyCode.W,KeyCode.S,KeyCode.A,KeyCode.D,KeyCode.E,KeyCode.Q,KeyCode.LeftShift,KeyCode.Space,KeyCode.Mouse1,KeyCode.Mouse0,KeyCode.M,KeyCode.Escape};
        Setup prefs;
        int editKey=-1,settingsPage,rulePage;
        bool Mobile=>prefs!=null&&(prefs.input==2||(prefs.input==0&&touchDevice));
        float[] Baseline()=>Array.ConvertAll(rules.catalog.tuning,t=>t.initial);
        void LoadPrefs(){
            prefs=new Setup();
            if(PlayerPrefs.HasKey(Store)){
                try{JsonUtility.FromJsonOverwrite(PlayerPrefs.GetString(Store),prefs);}
                catch(ArgumentException){prefs=new Setup();}
            }
            if(prefs.keys==null||prefs.keys.Length!=defaults.Length)prefs.keys=(KeyCode[])defaults.Clone();
            if(prefs.rules==null||prefs.rules.Length!=rules.catalog.tuning.Length)prefs.rules=Baseline();
            if(prefs.layout==null)prefs.layout=Array.Empty<PadPoint>();
            prefs.floor=Mathf.Clamp(prefs.floor,0,rules.catalog.maps.Length-1);
            prefs.capacity=Mathf.Clamp(prefs.capacity,2,8);
            prefs.face=Mathf.Clamp(prefs.face,0,3);
            prefs.quality=Mathf.Clamp(prefs.quality,0,2);
            if(prefs.goal<=0)prefs.goal=120;
            if(prefs.minutes<=0)prefs.minutes=10;
            ApplyPrefs();
        }
        void ApplyPrefs(){
            foley.Settings(prefs.volume,prefs.mute);
            lighting.exposure=prefs.brightness*.01f;lighting.saturation=prefs.saturation*.01f;
            lighting.strength=.78f*prefs.shadow*.01f;lighting.Detail(prefs.quality);lighting.Apply();
            QualitySettings.antiAliasing=prefs.quality==0?2:4;
            QualitySettings.anisotropicFiltering=prefs.quality>1?AnisotropicFiltering.ForceEnable:AnisotropicFiltering.Enable;
        }
        void SavePrefs(){
            if(prefs==null||testing)return;
            PlayerPrefs.SetString(Store,JsonUtility.ToJson(prefs));PlayerPrefs.Save();
        }
        void OnApplicationQuit(){SavePrefs();}
        void Defaults(){
            prefs.quality=1;prefs.input=0;prefs.aimSize=5;prefs.volume=55;prefs.brightness=prefs.saturation=prefs.shadow=100;
            prefs.sensitivity=prefs.touch=1;prefs.diameter=74;prefs.gap=14;prefs.margin=22;prefs.bottom=24;
            prefs.mute=prefs.left=false;prefs.motion=true;
            prefs.keys=(KeyCode[])defaults.Clone();prefs.layout=Array.Empty<PadPoint>();editKey=-1;ApplyPrefs();
        }
        string Key(int i){
            switch(prefs.keys[i]){
                case KeyCode.Mouse0:return "鼠标左键";
                case KeyCode.Mouse1:return "鼠标右键";
                case KeyCode.Mouse2:return "鼠标中键";
                case KeyCode.LeftShift:case KeyCode.RightShift:return "SHIFT";
                case KeyCode.LeftControl:case KeyCode.RightControl:return "CTRL";
                case KeyCode.Space:return "SPACE";
                case KeyCode.Escape:return "ESC";
                case KeyCode.Return:return "ENTER";
                case KeyCode.LeftAlt:case KeyCode.RightAlt:return "ALT";
                default:return prefs.keys[i].ToString().Replace("Alpha","");
            }
        }
        void Remap(KeyCode key){
            if(key==KeyCode.None||editKey<0)return;
            if(key==KeyCode.Escape&&editKey!=11){editKey=-1;return;}
            if((key==KeyCode.G||key>=KeyCode.Alpha1&&key<=KeyCode.Alpha4)&&prefs.workshop){Notify("这个键用于咒力技能");return;}
            int occupied=Array.IndexOf(prefs.keys,key);
            if(occupied>=0)prefs.keys[occupied]=prefs.keys[editKey];
            prefs.keys[editKey]=key;editKey=-1;SavePrefs();
        }
        bool Switch(Rect r,string label,bool value){
            L(r,label,21,Ink);var pill=R(r.xMax-76,r.center.y-17,76,34);
            Block(pill,value?Leaf:Hairline,17);Circle(pill.x+(value?58:18),pill.center.y,26,Milk);
            if(Click(r))value=!value;
            return value;
        }
        float Adjust(Rect r,string caption,float current,float min,float max,string suffix,bool whole=true){
            float offset=narrow?155:193;
            L(R(r.x,r.y,offset-8,r.height),caption,20,Ink);
            float value=Slide(R(r.x+offset,r.y,r.width-offset-114,r.height),current,min,max);
            value=whole?Mathf.Round(value):Mathf.Round(value*100)*.01f;
            Right(R(r.xMax-104,r.y,102,r.height),Number(value)+suffix,20,Jade,1);return value;
        }
        int Select(Rect r,string label,int choice,string[] options){
            float left=narrow?145:186;
            L(R(r.x,r.y,left,r.height),label,20,Ink);
            float w=(r.width-left)/options.Length;
            for(int i=0;i<options.Length;i++){
                if(Chip(R(r.x+left+i*w,r.y+4,w-6,r.height-8),options[i],i==choice,narrow?16:19))choice=i;
            }
            return choice;
        }
        void Preferences(){
            Event evt=Event.current;
            if(editKey>=0){
                if(evt.type==EventType.KeyDown){Remap(evt.keyCode);evt.Use();}
                else if(evt.type==EventType.MouseDown&&evt.button<3){Remap((KeyCode)((int)KeyCode.Mouse0+evt.button));evt.Use();}
            }
            var p=Sheet(881,664,"设置");
            float x=p.x,y=p.y,w=p.width,slot=(w+8)/4;
            for(int i=0;i<4;i++)if(Chip(R(x+i*slot,y,slot-8,43),tabNames[i],settingsTab==i,21)){settingsTab=i;settingsPage=0;editKey=-1;}
            y+=67;bool before=GUI.changed;GUI.changed=false;
            Rect row(int n,float space=65)=>R(x,y+n*space,w,49);
            if(settingsTab==0){
                prefs.input=Select(row(0),"操作模式",prefs.input,new[]{"自动识别","电脑端","手机端"});
                prefs.aimSize=(int)Adjust(row(1),"准星大小",prefs.aimSize,2,20," px");
                Block(R(x,y+138,w,144),Parchment,16);
                Circle(x+w*.5f,y+210,prefs.aimSize*2.4f+6,Faded);Circle(x+w*.5f,y+210,prefs.aimSize*2.4f,White);
                Label(row(5),"对准可以操作的物品时，准星旁会显示按键。",18,Faded,TextAnchor.MiddleCenter,1);
            }else if(settingsTab==1){
                prefs.quality=Select(row(0),"画面质量",prefs.quality,new[]{"流畅","精致","超清"});
                prefs.brightness=(int)Adjust(row(1),"亮度",prefs.brightness,50,150,"%");
                prefs.saturation=(int)Adjust(row(2),"饱和度",prefs.saturation,0,180,"%");
                prefs.shadow=(int)Adjust(row(3),"阴影强度",prefs.shadow,0,150,"%");
                prefs.motion=Switch(row(4),"场景动态",prefs.motion);
                L(row(5),"暗处看不清时可以提高亮度。阴影调到 0 可以关闭实时投影。",narrow?15:18,Faded,1);
            }else if(settingsTab==2){
                prefs.mute=!Switch(row(0),"开启声音",!prefs.mute);
                prefs.volume=(int)Adjust(row(1),"音效",prefs.volume,0,100,"%");
                if(Button(R(x,y+170,w,52),"试听上课铃",false,21,"i-bell"))foley.Play("school-bell-in");
                L(R(x,y+244,w,37),"校园广播    本机可用 "+radio.Count+" / "+rules.catalog.tracks.Length+" 段",21,Ink);
                Label(R(x,y+281,w,61),radio.Guide,17,Faded,TextAnchor.MiddleLeft,1,true);
                if(Button(R(x,y+357,w*.60f,48),"从本机选择音频",false,19))radio.Select();
                if(Button(R(x+w*.64f,y+357,w*.36f,48),"断开曲库",false,19))radio.Forget();
            }else{
                if(Chip(R(x,y,w*.49f,41),"键盘和鼠标",settingsPage==0))settingsPage=0;
                if(Chip(R(x+w*.51f,y,w*.49f,41),"触屏按钮",settingsPage==1))settingsPage=1;
                y+=51;
                if(settingsPage==0){
                    prefs.sensitivity=Adjust(row(0),"转向灵敏度",prefs.sensitivity,.35f,3f," 倍",false);
                    for(int i=0;i<keyLabels.Length;i++){
                        float step=(w+28)*.5f,px=x+(i/6)*step,py=y+53+(i%6)*44;
                        L(R(px,py,step*.52f,38),keyLabels[i],narrow?16:19,Ink);
                        var r=R(px+step*.48f,py,step*.52f-28,36);
                        if(Chip(r,editKey==i?"按下新键":Key(i),editKey==i,17))editKey=i;
                    }
                }else{
                    prefs.touch=Adjust(row(0,47),"转向灵敏度",prefs.touch,.5f,2," 倍",false);
                    prefs.diameter=Adjust(row(1,47),"按钮大小",prefs.diameter,56,96," px");
                    prefs.gap=Adjust(row(2,47),"间距",prefs.gap,8,28," px");
                    prefs.margin=Adjust(row(3,47),"侧边距离",prefs.margin,8,80," px");
                    prefs.bottom=Adjust(row(4,47),"底部距离",prefs.bottom,12,100," px");
                    prefs.left=Switch(row(5,47),"左手操作",prefs.left);
                    if(Button(R(x,y+295,w,42),"拖动调整位置和大小",true,20,"hand"))EditPad();
                }
            }
            if(GUI.changed||evt.type==EventType.Used)ApplyPrefs();
            GUI.changed=before||GUI.changed;
            if(Button(R(x,p.yMax-55,w*.38f,51),"恢复默认",false,20))Defaults();
            if(Button(R(x+w*.59f,p.yMax-55,w*.41f,51),"完成",true,22,"i-check")){ApplyPrefs();Back();}
        }
        string[] ruleText;
        void ShowRules(Page caller){
            afterRules=caller;rulePage=0;PrepareRules();Set(Page.Rules);
        }
        void PrepareRules(){
            ruleText=new string[3+prefs.rules.Length];
            ruleText[0]=Number(prefs.minutes);ruleText[1]=Number(prefs.goal);ruleText[2]=Number(prefs.capacity);
            for(int i=0;i<prefs.rules.Length;i++)ruleText[i+3]=prefs.rules[i].ToString("G8",CultureInfo.InvariantCulture);
        }
        void CommitRules(){
            for(int i=0;i<ruleText.Length;i++){
                if(!float.TryParse(ruleText[i],NumberStyles.Float,CultureInfo.InvariantCulture,out float v)||float.IsNaN(v)||float.IsInfinity(v)||v<0)continue;
                if(i==0){if(v>0&&v<float.MaxValue/60)prefs.minutes=v;}
                else if(i==1){if(v>0)prefs.goal=v;}
                else if(i==2)prefs.capacity=Mathf.Clamp(Mathf.RoundToInt(v),2,8);
                else prefs.rules[i-3]=rules.catalog.tuning[i-3].key=="trapsEnabled"?(v>=.5f?1:0):v;
            }
            SavePrefs();
        }
        void RulesPage(){
            const int count=10;
            int pages=(ruleText.Length+count-1)/count;
            var p=Sheet(919,651,"规则设置","自定义规则");
            float x=p.x,y=p.y,w=p.width,col=(w+28)*.5f;
            prefs.chalkCost=Switch(R(x,y,w,43),"投掷粉笔消耗体力",prefs.chalkCost);
            for(int i=0;i<count;i++){
                int n=rulePage*count+i;if(n>=ruleText.Length)break;
                float px=x+i%2*col,py=y+64+i/2*60;
                var f=n<3?null:rules.catalog.tuning[n-3];
                string name=n==0?"上课时长":n==1?"目标分数":n==2?"玩家上限":f.label;
                string unit=n==0?"分钟":n==1?"分":n==2?"人":f.unit;
                L(R(px,py,col-140,46),name,narrow?15:19,Ink,0,true);
                ruleText[n]=FieldText(R(px+col-150,py,70,46),ruleText[n],14,true);
                L(R(px+col-72,py,55,46),unit,16,Faded,1);
            }
            if(Chip(R(x,y+375,120,41),"上一页",false))rulePage=(rulePage+pages-1)%pages;
            Label(R(x+125,y+375,w-250,41),(rulePage+1)+" / "+pages,20,Ink);
            if(Chip(R(x+w-120,y+375,120,41),"下一页",false))rulePage=(rulePage+1)%pages;
            if(Button(R(x,p.yMax-54,w*.42f,50),"恢复默认")){
                prefs.rules=Baseline();prefs.minutes=10;prefs.goal=120;prefs.capacity=8;prefs.chalkCost=false;PrepareRules();
            }
            if(Button(R(x+w*.56f,p.yMax-54,w*.44f,50),"完成",true))Back();
        }
    }
}
