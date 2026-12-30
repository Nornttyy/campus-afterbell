using System;
using System.Collections.Generic;
using UnityEngine;
using TouchPhase=UnityEngine.TouchPhase;
namespace AfterBell
{
    public sealed partial class CampusGame
    {
        [Serializable] sealed class PadQuery{public PadArea pad;}
        [Serializable] sealed class PadArea {
            public float width,height,x,y,w,h,size,spacing,edge,bottom;
            public bool workshop,leftHanded;
            public int profile;
            public PadPoint[] layout;
        }
        [Serializable] sealed class PadResult{public PadPoint[] items;}
        PadArea metrics;
        PadPoint[] pads;
        PadPoint[] originalPad;
        float pixel=1;
        int lastW,lastH;
        readonly Dictionary<int,int> assigned=new Dictionary<int,int>();
        int focusPad=1,lookFinger=-1;
        bool crawling;
        Vector2 stickShift;
        static readonly string[] padNames={"摇杆","使用","交互","跳跃","返回","姿势","技能","暂停","技能一","技能二","技能三","大招"};
        bool PadWorkshop=>inMenu||page==Page.Pad?prefs.workshop:state?.workshop!=null&&!string.IsNullOrEmpty(state.workshop.kit);
        void LayoutPad(bool force=false){
            if(!force&&pads!=null&&lastW==Screen.width&&lastH==Screen.height&&metrics.workshop==PadWorkshop)return;
            lastW=Screen.width;lastH=Screen.height;
            pixel=Mathf.Max(.65f,Mathf.Min(Screen.width,Screen.height)/455f);
            pixel=Mathf.Min(pixel,Mathf.Max(1,Screen.dpi/135));
            if(!Mobile&&page==Page.Pad)pixel=Mathf.Max(1,Mathf.Min(Screen.width,Screen.height)/540f);
            Rect rect=Screen.safeArea;
            if(rect.width<20||rect.height<20)rect=R(0,0,lastW,lastH);
            metrics=new PadArea{
                width=lastW/pixel,height=lastH/pixel,x=rect.x/pixel,y=(lastH-rect.yMax)/pixel,
                w=rect.width/pixel,h=rect.height/pixel,size=prefs.diameter,spacing=prefs.gap,
                edge=prefs.margin,bottom=prefs.bottom,workshop=PadWorkshop,leftHanded=prefs.left,
                profile=(lastW>lastH?0:1)+(PadWorkshop?2:0),layout=prefs.layout};
            var response=rules.Send(JsonUtility.ToJson(new PadQuery{pad=metrics}));
            pads=JsonUtility.FromJson<PadResult>(response).items;
        }
        void EditPad(){
            Set(Page.Pad);focusPad=1;originalPad=prefs.layout;
            LayoutPad(true);
        }
        void StorePad(int k,float ax,float ay,float size){
            float x=Mathf.Clamp01((ax-metrics.x)/metrics.w),y=Mathf.Clamp01((ay-metrics.y)/metrics.h);
            if(prefs.left&&k!=7)x=1-x;
            var pts=new List<PadPoint>(prefs.layout);
            pts.RemoveAll(p=>p.button==k&&p.set==metrics.profile);
            pts.Add(new PadPoint{button=k,set=metrics.profile,x=x,y=y,size=size});
            prefs.layout=pts.ToArray();LayoutPad(true);
        }
        Rect PadRect(int i){
            var p=pads[i];var k=pixel/zoom;return R((p.x-p.size/2)*k,(p.y-p.size/2)*k,p.size*k,p.size*k);
        }
        void PadPage(){
            LayoutPad();
            if(inMenu)Photo(R(0,0,vw,vh),cover,White,ScaleMode.ScaleAndCrop);
            Block(R(0,0,vw,vh),C(0x152627,.61f));
            RenderPad(true);
            int i=focusPad;
            if(i>=pads.Length)i=focusPad=1;
            var pt=pads[i];
            float pw=Mathf.Min(vw-152,narrow?504:584),py=topSafe+20;
            float x=(vw-pw)/2;
            Stamp(R(x,py,pw,145),Milk,4);
            L(R(x+17,py+8,pw-45,31),"拖动按钮调整位置　·　"+padNames[i],20,Ink);
            float size=Mathf.Round(Slide(R(x+20,py+45,pw-130,38),pt.size,i==0?78:i>=8?50:44,i==0?200:i==7?84:i>=8?114:126));
            if(Mathf.Abs(size-pt.size)>.5f)StorePad(i,pt.x,pt.y,size);
            Right(R(x+pw-120,py+45,99,38),Number(size)+" px",18,Jade);
            float w=(pw-52)/3;
            if(Chip(R(x+16,py+91,w,39),"取消",false)){prefs.layout=originalPad;LayoutPad(true);Set(Page.Settings);}
            if(Chip(R(x+26+w,py+91,w,39),"重置",false)){
                prefs.layout=Array.FindAll(prefs.layout,p=>p.set!=metrics.profile);
                LayoutPad(true);
            }
            if(Chip(R(x+36+w*2,py+91,w,39),"完成",true)){SavePrefs();Set(Page.Settings);}
        }
        string Glyph(int i,bool editor){
            var p=editor?null:state?.player;
            if(i==1)return editor?"use":state.useIcon??"use";
            if(i==2)return editor?"hand":state.interactIcon??"hand";
            if(i==3)return p?.sit==true?"lift":"jump";
            if(i==4)return "back";
            if(i==5)return p?.onBed==true?(p.lying?"sit":"bed"):p?.Teacher==true?"run":crawling?"lift":"crawl";
            return "eraser";
        }
        void RenderPad(bool editor){
            LayoutPad();
            Event e=Event.current;
            for(int i=0;i<pads.Length;i++){
                if(!editor&&i==6&&state.role!="teacher")continue;
                var r=PadRect(i);int id=GUIUtility.GetControlID(i+2726,FocusType.Passive,r);
                bool selected=editor&&i==focusPad;
                if(editor){
                    if(e.type==EventType.MouseDown&&r.Contains(e.mousePosition)){
                        GUIUtility.hotControl=id;focusPad=i;e.Use();
                    }
                    if(GUIUtility.hotControl==id){
                        if(e.type==EventType.MouseDrag||e.type==EventType.MouseUp){
                            StorePad(i,e.mousePosition.x*zoom/pixel,e.mousePosition.y*zoom/pixel,pads[i].size);
                            if(e.type==EventType.MouseUp)GUIUtility.hotControl=0;
                            e.Use();
                        }
                    }
                }
                if(e.type!=EventType.Repaint)continue;
                bool down=assigned.ContainsValue(i)||(i==5&&crawling);
                float rr=r.width/2;
                if(i==0){
                    Block(r,C(0x233c3a,.24f),rr);Edge(r,C(0xfffce6,.75f),rr,2.2f);
                    var shift=stickShift*rr*.58f;
                    Circle(r.center.x+shift.x,r.center.y+shift.y,rr*.90f,C(0xfffbe7,.88f));
                }else{
                    var tone=i>=8?(i==11?C(0x693d91,.93f):C(0x1b5758,.91f)):down||selected?Jade:C(0xfff9df,.86f);
                    var ink=down||selected||i>=8?White:Ink;
                    Block(By(r,0,4),C(0x181d25,.32f),rr);Block(r,tone,rr);
                    Edge(In(r,3),C(0xffffff,.6f),rr,1.6f);
                    if(i==7){
                        float x=r.center.x,y=r.center.y;
                        Block(R(x-.27f*rr,y-.42f*rr,.18f*rr,.84f*rr),ink,2);
                        Block(R(x+.09f*rr,y-.42f*rr,.18f*rr,.84f*rr),ink,2);
                    }else if(i>=8){
                        string name=editor?padNames[i]:KitFor(state.workshop.kit).skills[i-8].name;
                        Label(In(r,4),name,Mathf.Clamp(Mathf.RoundToInt(r.width*.205f),12,20),ink,TextAnchor.MiddleCenter,0,true);
                    }else Icon(In(r,rr*.25f),Glyph(i,editor),ink);
                }
                if(selected)Edge(In(r,-4),Peach,rr+6,4);
            }
        }
        int FindButton(Vector2 p){
            for(int i=pads.Length-1;i>=0;i--){
                if(i==6&&state.role!="teacher")continue;
                var k=pads[i];var dx=p.x-k.x;var dy=p.y-k.y;
                if(dx*dx+dy*dy<k.size*k.size*.30f)return i;
            }
            return -1;
        }
        int panelFinger=-1;
        Hit pressedFloor;
        Hit FloorAt(Vector2 pos){
            if(!state.onLift||state.stage!="gathering"||state.lift?.phase!="idle"||stage==null)return null;
            float limit=2.5f;
            var hit=stage.Aim(view.ScreenPointToRay(pos),state,ref limit);
            return hit?.kind=="lift"||hit?.kind=="lift-confirm"?hit:null;
        }
        void Finger(int id,Vector2 pos,Vector2 delta,TouchPhase phase,InputPacket q){
            var p=new Vector2(pos.x,Screen.height-pos.y)/pixel;
            int key;
            if(phase==TouchPhase.Began){
                key=FindButton(p);
                if(key<0&&panelFinger==-1){
                    var target=FloorAt(pos);
                    if(target!=null){panelFinger=id;pressedFloor=target;return;}
                }
                if(key<0&&lookFinger<0)lookFinger=id;
                if(key==5){if(!state.player.onBed)crawling=!crawling;else q.crouch=true;}
                if(key==7){PauseGame();return;}
                assigned[id]=key;
            }else if(id==panelFinger){
                if(phase==TouchPhase.Ended||phase==TouchPhase.Canceled){
                    var hit=phase==TouchPhase.Ended?FloorAt(pos):null;
                    if(hit!=null&&hit.kind==pressedFloor.kind&&hit.id==pressedFloor.id){
                        q.command="floor";q.map=hit.id;q.confirm=hit.kind=="lift-confirm";
                    }
                    panelFinger=-1;pressedFloor=null;
                }
                return;
            }else if(!assigned.TryGetValue(id,out key))return;
            if(phase==TouchPhase.Ended||phase==TouchPhase.Canceled){
                assigned.Remove(id);if(id==lookFinger)lookFinger=-1;
                return;
            }
            if(key==0){
                var k=pads[0];q.stick=new Stick{x=p.x-k.x,y=p.y-k.y,radius=k.size*.39f};
                stickShift=Vector2.ClampMagnitude(new Vector2(q.stick.x,q.stick.y)/q.stick.radius,1);
            }
            if((id==lookFinger||lookFinger<0&&(key==1||key==2||key==6))&&phase==TouchPhase.Moved){
                float gain=1.5f*prefs.touch/pixel;q.dx+=delta.x*gain;q.dy-=delta.y*gain;
            }
            if(key==1)q.primary=true;
            if(key==2)q.e=true;
            if(key==3)q.jump=true;
            if(key==4)q.q=true;
            if(key==6)q.secondary=true;
            if(key>=8)q.skill=key-7;
        }
        Vector2 lastMouse;
        void TouchInput(InputPacket q){
            LayoutPad();stickShift=Vector2.zero;
            int contacts=Input.touchCount;
            for(int i=0;i<contacts;i++){
                var t=Input.GetTouch(i);Finger(t.fingerId,t.position,t.deltaPosition,t.phase,q);
            }
            if(contacts==0){
                var pos=(Vector2)Input.mousePosition;
                if(Input.GetMouseButtonDown(0))Finger(-2,pos,Vector2.zero,TouchPhase.Began,q);
                else if(Input.GetMouseButton(0))Finger(-2,pos,pos-lastMouse,TouchPhase.Moved,q);
                else if(Input.GetMouseButtonUp(0))Finger(-2,pos,pos-lastMouse,TouchPhase.Ended,q);
                else if(assigned.Count>0||panelFinger!=-1){assigned.Clear();lookFinger=panelFinger=-1;pressedFloor=null;}
                lastMouse=pos;
            }
            if(state.player.sit||state.still)crawling=false;
            q.crouch|=crawling;
        }
    }
}
