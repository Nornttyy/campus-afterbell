using UnityEngine;
using System;
using System.Runtime.InteropServices;
namespace AfterBell
{
    public sealed partial class CampusGame
    {
#if UNITY_WEBGL && !UNITY_EDITOR
        [DllImport("__Internal")] static extern void campus_mouse_init();
        [DllImport("__Internal")] static extern float campus_motion(int index);
        [DllImport("__Internal")] static extern int campus_touch();
        [DllImport("__Internal")] static extern int campus_captured();
        [DllImport("__Internal")] static extern int campus_edge(int index);
#endif
        bool touchDevice,acquired;
        float needLockAt;
        bool suppressNextTap;
        string pickerSession="";

        void BootControls(){
            touchDevice=Application.isMobilePlatform||Input.touchSupported&&Input.touchCount>0;
#if UNITY_WEBGL && !UNITY_EDITOR
            campus_mouse_init();
            touchDevice|=campus_touch()!=0;
#endif
            Input.simulateMouseWithTouches=true;
            Input.multiTouchEnabled=true;
        }
        void ClearControls(){
            assigned.Clear();lookFinger=panelFinger=-1;pressedFloor=null;stickShift=Vector2.zero;crawling=false;
            suppressNextTap=acquired=false;
#if UNITY_WEBGL && !UNITY_EDITOR
            campus_motion(0);campus_motion(1);campus_edge(-1);
#endif
        }
        void OnApplicationFocus(bool active){
            hasFocus=active;
            if(testing||prefs==null||inMenu||state==null||loading)return;
            if(!active&&page==Page.Play)PauseGame();
        }
        void OnApplicationPause(bool paused){
            if(paused&&!testing&&!inMenu&&state!=null&&page==Page.Play)PauseGame();
            if(paused)SavePrefs();
        }
        bool Held(int index){
            KeyCode code=prefs.keys[index];
            bool hit=Input.GetKey(code)||Input.GetKeyDown(code);
#if UNITY_WEBGL && !UNITY_EDITOR
            hit|=campus_edge((int)code)>0;
#endif
            return hit;
        }
        bool Tap(KeyCode code){
            bool edge=Input.GetKeyDown(code);
#if UNITY_WEBGL && !UNITY_EDITOR
            edge|=campus_edge((int)code)>0;
#endif
            return edge;
        }
        static bool Captured(){
#if UNITY_WEBGL && !UNITY_EDITOR
            return campus_captured()!=0;
#else
            return Cursor.lockState==CursorLockMode.Locked;
#endif
        }
        void PlayerInput(InputPacket q){
            CursorCapture();
            if(!hasFocus&&!Mobile)return;
            if(!Mobile){
                // Lock requests can precede DOM pointer lock by several frames.
                // Never turn a user gesture granting lock into a shot.
                if(!Captured()){acquired=false;suppressMouse=true;return;}
                if(!acquired){acquired=true;suppressMouse=true;}
            }
            q.x=(Held(3)?1:0)-(Held(2)?1:0);q.z=(Held(0)?1:0)-(Held(1)?1:0);
            q.e=Held(4);q.q=Held(5);q.jump=Held(7);q.crouch=Held(6);
            if(!Mobile){
                float dx,dy;
#if UNITY_WEBGL && !UNITY_EDITOR
                dx=campus_motion(0);dy=campus_motion(1);
#else
                dx=Input.GetAxisRaw("Mouse X")*10;
                dy=-Input.GetAxisRaw("Mouse Y")*10;
#endif
                bool primary=Held(9),secondary=Held(8);
                if(!suppressMouse){
                    q.dx=dx*prefs.sensitivity;q.dy=dy*prefs.sensitivity;
                    q.primary=primary;q.secondary=secondary;
                }else if(!primary&&!secondary&&!Input.GetMouseButton(0))suppressMouse=false;
            }else if(!suppressNextTap||Input.touchCount==0&&!Input.GetMouseButton(0)){
                suppressNextTap=false;TouchInput(q);
            }
            if(Tap(prefs.keys[10]))q.command="mic";
            if(!string.IsNullOrEmpty(state.workshop?.kit)){
                if(Tap(KeyCode.Alpha1))q.skill=1;
                if(Tap(KeyCode.Alpha2))q.skill=2;
                if(Tap(KeyCode.Alpha3))q.skill=3;
                if(Tap(KeyCode.G)|Tap(KeyCode.Alpha4))q.skill=4;
            }
            if(state.pc?.active==true){
                if(Input.GetKeyDown(KeyCode.UpArrow))q.direction="up";
                if(Input.GetKeyDown(KeyCode.DownArrow))q.direction="down";
                if(Input.GetKeyDown(KeyCode.LeftArrow))q.direction="left";
                if(Input.GetKeyDown(KeyCode.RightArrow))q.direction="right";
            }
            if(Mobile&&page==Page.Pause)q.command="pause";
        }
        void CursorCapture(){
            if(Mobile){if(!unlocked)Lock(false);return;}
            if(Captured()){unlocked=false;return;}
            if(Input.GetMouseButtonDown(0)){
                Lock(true);needLockAt=Time.unscaledTime;
            }else if(Time.unscaledTime>needLockAt+.35f){
                unlocked=true;Cursor.visible=true;
            }
        }
        void PickStudent(int i){
            prefs.face=i;SavePrefs();
            var q=new InputPacket{select=studentIds[i],command="resume"};
            if(inMenu)return;
            pending=q;Set(Page.Play);suppressNextTap=Mobile;
        }
        void CheckRound(){
            if(loading||inMenu||state==null||page==Page.Lost)return;
            if(state.status!="playing"){
                if(state.continued){if(page==Page.Result)Set(Page.Play);}else if(page!=Page.Result)Set(Page.Result);
                return;
            }
            if(page==Page.Result){Set(Page.Play);pickerSession="";}
            if(state.workshop!=null&&!string.IsNullOrEmpty(state.workshop.kit)&&state.lobby=="student"&&(state.stage=="gathering"||state.stage=="seating"||!online&&state.elapsed<2)){
                string code=state.seed.ToString()+"-"+state.map;
                if(pickerSession!=code&&page==Page.Play){
                    pickerSession=code;
                    Queue("pause");Set(Page.Pick);
                }
            }else if(state.lobby=="teacher")pickerSession="";
            else if(page==Page.Pick)ResumeGame();
        }
        void Tick(){
            if(fault!=null||testing||prefs==null)return;
            foley.Pump();TickLobby();
            if(loading||terminal)return;
            if(page==Page.Pick){for(int i=0;i<4;i++)if(Input.GetKeyDown((KeyCode)((int)KeyCode.Alpha1+i)))prefs.face=i;}
            if(editKey<0&&(Input.GetKeyDown(KeyCode.Escape)||Input.GetKeyDown(prefs.keys[11]))){
                Back();return;
            }
            if(editKey<0&&Input.GetKeyDown(KeyCode.Return)){
                if(page==Page.Main)Set(Page.Start);
                else if(page==Page.Start)Set(Page.Choose);
                else if(page==Page.Choose)StartSolo(false);
                else if(page==Page.Pause)ResumeGame();
                else if(page==Page.Result)ContinueClass();
                else if(page==Page.Pick)PickStudent(prefs.face);
                return;
            }
            if(inMenu||state==null)return;
            bool running=page==Page.Play;
            if(!running&&pending==null&&!online&&page!=Page.Result)return;
            var q=pending??new InputPacket();pending=null;
            q.reducedMotion=!prefs.motion;
            q.dt=Mathf.Min(Time.unscaledDeltaTime,.25f);q.aspect=Aspect;
            if(running&&string.IsNullOrEmpty(q.command))PlayerInput(q);
            if(online)ReadNetwork(q);
            Advance(q);
            if(online)SendNetwork();
            CheckRound();
        }
        void ContinueClass(){
            if(online||state.status!="playing"){
                pending=new InputPacket{command="continue"};
                Set(Page.Play);pickerSession="";
            }
        }
    }
}
