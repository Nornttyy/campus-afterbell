#if UNITY_EDITOR || CAMPUS_TESTS
using System;
using System.IO;
using System.Collections;
using UnityEngine;

namespace AfterBell {
    public sealed partial class CampusGame {
        // This replay only aims the camera and presses buttons. No state edits
        // or synthetic targets. Seed 2 forces the blocked branch on slot 0.
        IEnumerator CheckBowl(string path, string name){
            int seat=state.player.seat;
            bool block=name=="toilet-2";
            void Press(int frames=1,bool e=false,bool stand=false){
                for(int i=0;i<frames;i++)Advance(new InputPacket{e=e,jump=stand,dt=1/60f,aspect=16f/9});
            }
            void Record(string key){
                var p=Path.Combine(path,name+"-"+key);
                File.WriteAllText(p+".json",rules.lastResult);
                SaveFrame(p+".png");
                string extra="";
                if(state.tools?.Length>0&&fp.hands!=null){
                    var pump=state.tools[0].Position;
                    Vector3 a=fp.hands.Point(4)-pump,b=fp.hands.Point(5)-pump;
                    var pose=new ToolPose(state.tools[0]);
                    float drift=Mathf.Max((fp.hands.Point(4)-pose.Contact(true)).magnitude,(fp.hands.Point(5)-pose.Contact(false)).magnitude);
                    Confirm(drift<.001f,"shaft drift "+drift);
                    extra=" grip "+a.ToString("F3")+" / "+b.ToString("F3");
                }
                Debug.Log("QA stall "+key+" seat "+seat+" angle "+state.cam.pitch+" mode "+fp.clip+" target "+state.targetKind+" "+state.targetId+" hint "+state.intent?.use+" held "+state.selected+" bowls "+state.bowls?.Length+extra);
            }
            Confirm(state.ground.Length==28,"initial pumps");
            yield return StorageTest(path,name);
            var mouth=PanelKey("toilet-bowl",seat.ToString()).bounds.center;
            LookAtPoint(PanelKey("drawer",seat.ToString()).bounds.center);
            Press(1,true);Press(28);
            Confirm(state.drawer&&inventory.SlotCentre(0,out _),"re-open storage");
            inventory.SlotCentre(0,out Vector3 slot);
            LookAtPoint(slot);Press(3);Press(1,true);Press(10);
            LookAtPoint(mouth);Press(3);Record("aim");yield return null;
            Confirm(state.slot==0&&state.targetKind=="toilet-bowl","bowl aim");
            Press(1,true);Press(2);Record("flush");
            Confirm(state.bowls?.Length==1&&state.slot<0,"visible item");
            float high=state.bowls[0].y;Press(26);Record("spin");
            Confirm(state.bowls[0].y<high-.06f,"bowl motion");
            Press(37);Record("flushed");
            Confirm((state.bowls?.Length==1)==block,"flush outcome");
            var tool=Array.Find(state.ground,a=>a.id==seat+1);
            var handle=tool.Position+Vector3.up*.56f;
            LookAtPoint(handle);Press(1,true);Press(5);
            Confirm(state.selected!="plunger"&&state.ground.Length==28,"seated pickup blocked");
            if(state.drawer){Advance(new InputPacket{q=true,dt=.02f,aspect=16/9f});Press(25);}
            Press(1,stand:true);Press(21);
            LookAtPoint(handle);Press(6);Record("tool");
            Confirm(state.targetKind=="ground-item","plunger target");Press(1,true);Press(7);Record("carry");
            Confirm(state.selected=="plunger"&&state.tools.Length==1&&state.ground.Length==27,"carried");
            if(!block)yield break;
            LookAtPoint(mouth);Press(7);Record("blocked");yield return null;
            Press(15,true);Record("pump-start");yield return null;
            Confirm(state.player.activity=="plunge","active");
            Press(18,true);Record("pump-down");
            Press(14,true);Record("pump-up");
            for(int i=0;i<12;i++){Press(10,true);yield return null;}
            Press(2);Record("done");
            Confirm(state.ground.Length==28&&state.slot<0&&(state.bowls?.Length??0)==0,"pump reset");
        }
    }
}
#endif

