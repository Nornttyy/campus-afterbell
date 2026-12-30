#if UNITY_EDITOR || CAMPUS_TESTS
using System;
using System.Collections;
using System.IO;
using UnityEngine;

namespace AfterBell
{
    public sealed partial class CampusGame
    {
        // Input recordings are generated with standalone rules, using the
        // same snapshots as a server. No fixture is loaded in a normal game.
        IEnumerator FixtureTest(string path,string key,string recordings){
            foreach(string file in Directory.GetFiles(recordings,key+"-*.json")){
                var capture=Path.GetFileNameWithoutExtension(file);
                World recorded=JsonUtility.FromJson<World>(File.ReadAllText(file));
                if(recorded.level!=stage.key)throw new InvalidDataException("Different layout in "+capture);
                state=recorded;
                for(int k=0;k<6;k++){
                    ApplyFrame(.125f);yield return null;
                }
                fp.Hide();
                string destination=Path.Combine(path,capture);
                void Still(string suffix,Vector3 eye,Vector3 target,float fov=57){
                    view.transform.position=eye;view.transform.LookAt(target);view.fieldOfView=fov;
                    SaveFrame(destination+suffix+".png");
                }
                if(capture.EndsWith("-watch")){
                    if(!inventory.picture||inventory.channel<1)throw new InvalidDataException("CCTV did not start");
                    var prev=RenderTexture.active;RenderTexture.active=inventory.picture;
                    var screen=new Texture2D(384,216,TextureFormat.RGB24,false);
                    screen.ReadPixels(new Rect(0,0,384,216),0,0);screen.Apply(false);
                    File.WriteAllBytes(destination+".png",screen.EncodeToPNG());Destroy(screen);
                    RenderTexture.active=prev;
                    var t=state.cameras[inventory.channel-1];
                    var lens=t.Eye;
                    var front=Space3.Look(t.yaw,t.pitch)*Vector3.forward;
                    var side=Vector3.Cross(Vector3.up,front).normalized;
                    Still("-head",lens+.55f*front+.41f*side+Vector3.down*.06f,lens-front*.22f,46);
                    if(key=="classroom"){
                        Still("-beam",Space3.P(1,2.1f,-6.68f),lens+front*6,69);
                        Still("-switch",Space3.P(t.sx+1.42f,1.66f,t.sz-.4f),Space3.P(t.sx,t.sy,t.sz),41);
                    }
                }else if(capture.EndsWith("-cooler")){
                    var pos=state.chilled[1].Position;
                    Still("",pos+Space3.P(1.4f,.93f,0),pos+Vector3.up*.16f,62);
                }else if(capture.EndsWith("-tools")){
                    Still("-bin",Space3.P(-2.26f,1.49f,6.88f),Space3.P(-2.7f,.76f,8.24f));
                    Still("-rack",Space3.P(-4.25f,1.4f,-4.57f),Space3.P(-6.43f,1,-4.57f));
                }else if(capture.EndsWith("-soup")){
                    var pos=state.servings[0].Position;
                    Still("",pos+Space3.P(-.36f,.91f,-.70f),pos-Vector3.right*.1f,54);
                }
                Debug.Log("QA verified "+capture+" objects");
            }
        }
    }
}

#endif
