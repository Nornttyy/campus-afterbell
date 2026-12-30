#if UNITY_EDITOR || CAMPUS_TESTS
using System.Collections;
using System.IO;
using UnityEngine;
namespace AfterBell
{
    public sealed partial class CampusGame
    {
#pragma warning disable 0649
        [System.Serializable] sealed class PalmFrames { public PalmFrame[] checks; }
        [System.Serializable] sealed class PalmFrame {
            public float[] eye,front,up,books;
            public string clip,held;
            public int j,sample;
            public float body,fov,speed;
            public bool @using,eating;
        }
#pragma warning restore 0649
        // Use the recorded eye (including any head movement), then address the
        // already-packed animation sample. No baked transforms are injected.
        IEnumerator PalmTest(string path,string json){
            var frames=JsonUtility.FromJson<PalmFrames>(File.ReadAllText(json)).checks;
            var p=state.player;var c=state.cam;
            var prefix=Path.GetFileNameWithoutExtension(json);
            state.actors=System.Array.Empty<Actor>();
            p.sit=p.crouch=p.writing=p.raisedBook=state.twirling=state.drawer=false;
            p.throwAge=p.attackAge=999;
            foreach(var f in frames){
                p.held=state.selected=f.held;
                state.slot=string.IsNullOrEmpty(f.held)?-1:0;
                p.walk=f.speed>0;p.speed=f.speed;
                state.holding=p.usingItem=f.@using;
                p.x=c.x=f.eye[0];p.z=c.z=f.eye[2];c.y=f.eye[1];
                c.body=p.bodyYaw=p.yaw=f.body;
                c.pitch=p.pitch=-Mathf.Asin(f.front[1]);
                c.yaw=Mathf.Atan2(f.front[0],f.front[2]);
                c.fov=f.fov;
                if(f.books!=null)foreach(var b in state.books)
                    if(int.TryParse(b.id,out var seat)&&seat>=0&&seat<f.books.Length)b.amount=f.books[seat];
                if(p.eating!=f.eating)fragments.Reset();
                p.eating=state.eating=f.eating;
                ApplyFrame(0);
                view.transform.SetPositionAndRotation(c.Position,Quaternion.LookRotation(Space3.V(f.front),Space3.V(f.up)));
                var hand=fp.hands;
                var motion=hand.rig.Find(f.clip);
                Confirm(motion!=null&&fp.clip==f.clip&&motion.n>f.sample,"sample "+f.clip+" / "+fp.clip);
                hand.Pose(motion,f.sample/motion.rate);
                if(f.eating){
                    // A snapshot drawn after the original .5 s pre-roll
                    // should include a stable stream, not a single crumb.
                    fragments.Reset();
                    for(int frame=0;frame<=10;frame++){
                        state.sceneElapsed=1f+frame/30f;
                        fragments.Sync(state);
                    }
                    fragments.Finish();
                    Confirm(fragments.count>1,"continuous food effect "+f.clip);
                }
                SaveFrame(Path.Combine(path,prefix+"-"+f.clip+"-"+f.j+".png"));
                yield return null;
            }
            Debug.Log("QA held-item comparisons "+frames.Length);
        }
    }
}
#endif
