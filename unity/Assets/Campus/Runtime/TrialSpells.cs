#if UNITY_EDITOR || CAMPUS_TESTS
using System;
using System.Collections;
using System.IO;
using UnityEngine;

namespace AfterBell
{
    public sealed partial class CampusGame
    {
        IEnumerator TestSpells(string output,string name){
            var kinds=new[]{"haste","throw","shield","pull","push","fusion","rush","punch","smash","hound","flock","wheel","shadows","clone","nail","burst","echo","mark","locate","fireZone","fire","slash","cleave","domain","ignite","land"};
            var group=state.workshop;var previous=group.fx;
            fp.Hide();
            view.fieldOfView=54;
            foreach(var kind in kinds){
                var q=new Effect{
                    id=14,duration=1,left=.65f,x=1,y=1.13f,z=-4.9f,tx=-.7f,ty=1.06f,tz=-4.82f,
                    yaw=Mathf.PI-.43f,windup=1,r=1.32f,owner=188,kind=kind};
                var focus=Space3.P(1,1.1f,-4.83f);
                view.transform.position=Space3.P(1,1.52f,-8.1f);
                switch(kind){
                    case "flock":case "shadows":case "domain":case "fireZone":case "land":
                        view.transform.position=Space3.P(1,2.56f,-8.1f);
                        q.z=-4f;q.y=0;focus=Space3.P(1,.5f,-4f);
                        q.r=2.42f;q.duration=7;q.left=6;
                        if(kind=="domain"){q.kind="fireZone";q.owner=-1;q.left=6.4f;}
                        if(kind=="land"){q.kind="wheel";q.duration=1.55f;q.left=.39f;}
                        break;
                    case "wheel":focus.y=1.88f;q.duration=1.55f;q.left=1;break;
                    case "hound":focus.y=.4f;view.transform.position+=Vector3.forward*-1f;break;
                    case "mark":case "nail":q.y=0;focus.y=.15f;view.transform.position=Space3.P(1,.63f,-5.65f);break;
                    case "fusion":q.left=.11f;break;
                    case "ignite":q.r=.45f;q.kind="fire";q.left=.26f;break;
                    case "throw":case "push":case "punch":case "rush":case "slash":focus.x=.1f;break;
                }
                view.transform.LookAt(focus);
                group.fx=new[]{q};
                spells.Apply(state);
                if(spells.Batches<1)throw new InvalidDataException("No geometry for "+kind);
                yield return null;
                SaveFrame(Path.Combine(output,name+"-skill-"+kind+".png"),768,432);
                Debug.Log("QA technique "+kind+" "+spells.Batches);
            }
            group.fx=previous;spells.Reset();ApplyFrame(0);
        }
    }
}

#endif
