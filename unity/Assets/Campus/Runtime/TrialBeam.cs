#if UNITY_EDITOR || CAMPUS_TESTS
using System.Collections;
using System.IO;
using UnityEngine;
namespace AfterBell
{
    public sealed partial class CampusGame
    {
        IEnumerator BeamTest(string path,string name){
            bool dorm=state.map=="dorm";
            if(!state.player.Teacher||(!dorm&&state.map!="night"))yield break;
            // Source-space test poses that look across desks or bunks.
            Vector4[] poses=dorm?
                new[]{new Vector4(2.55f,-6.8f,-.22f,.2f),new Vector4(.05f,-2.9f,.29f,.20f),new Vector4(2.75f,3.5f,-.31f,.27f)}:
                new[]{new Vector4(2.2f,-6.7f,-.23f,.21f),new Vector4(-4.85f,-2.1f,.81f,.22f),new Vector4(-.1f,2.3f,-2.65f,.24f)};
            int index=0;
            foreach(var p in poses){
                var a=state.player;
                var c=state.cam;
                a.x=c.x=p.x;a.z=c.z=p.y;a.eye=c.y=2.07f;
                a.pitch=c.pitch=p.w;a.yaw=c.yaw=p.z;
                ApplyFrame(1f/30);
                string file=Path.Combine(path,name+"-beam-"+(index++));
                Debug.Log("QA torch "+state.map+" casters="+lighting.ShadowCasters);
                Confirm(lighting.ShadowCasters>0,"flashlight sees opaque geometry");
                SaveFrame(file+".png");
                Vector4 cached=Shader.GetGlobalVector("_CampusBeamMap");
                Shader.SetGlobalVector("_CampusBeamMap",Vector4.zero);
                SaveFrame(file+"-open.png");
                Shader.SetGlobalVector("_CampusBeamMap",cached);
                yield return null;
            }
        }
    }
}
#endif
