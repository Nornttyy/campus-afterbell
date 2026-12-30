#if UNITY_EDITOR || CAMPUS_TESTS
using UnityEngine;
using System.IO;
using System.Globalization;
using System.Text;
namespace AfterBell
{
    public sealed partial class CampusGame
    {
        [System.Serializable] class ChairViews {public ChairShot[] views = null;}
        [System.Serializable] class ChairShot {
            public string id = "",map = "";
            public float[] eye = null,aim = null;
            public Vector3 Position(float[] v)=>new Vector3(v[0],v[1],-v[2]);
        }
        void RecordFurniture(string path,string map,string file){
            var plan=JsonUtility.FromJson<ChairViews>(File.ReadAllText(file));
            var origin=view.transform.position;
            var rotation=view.transform.rotation;
            float field=view.fieldOfView;
            var hands=fp;
            try{
                fp=null;
                view.fieldOfView=52;
                foreach(var shot in plan.views){
                    if(shot.map!=map)continue;
                    view.transform.position=shot.Position(shot.eye);
                    view.transform.LookAt(shot.Position(shot.aim));
                    SaveFrame(Path.Combine(path,"chair-"+map+"-"+shot.id+".png"));
                }
            }finally{
                view.transform.SetPositionAndRotation(origin,rotation);
                view.fieldOfView=field;fp=hands;
            }
        }
        void RouteTest(string path){
            float position=state.busDistance,station=state.stationDistance;
            var eye=view.transform.position;var look=view.transform.rotation;
            view.transform.position=new Vector3(1.228f,2.2f,14.562f);
            view.transform.rotation=Quaternion.Euler(5,0,0);
            int revisions=stage.street.GenerationCount;
            foreach(var m in new[]{0f,47.997f,48f,48.003f,96f,144f,192f,240f,288f,335.997f,336f,336.003f,467f,55f,0f}){
                if(m==48f||m==336f){
                    Shader.SetGlobalFloat("_RouteMeters",m);
                    SaveFrame(Path.Combine(path,"before-"+(int)m+".png"));
                }
                state.busDistance=m;stage.Sync(state,1f/60f);
                string id=m.ToString("000.000",CultureInfo.InvariantCulture);
                SaveFrame(Path.Combine(path,"route-"+id+".png"));
                Debug.Log("QA route "+id+" loaded "+stage.street.GenerationCount);
            }
            int fresh=stage.street.GenerationCount;
            if(fresh-revisions!=17) Debug.LogError("Route pool replay unexpected number of segments "+(fresh-revisions));
            view.transform.position=new Vector3(9.85f,1.55f,-4.2f);
            view.transform.rotation=Quaternion.Euler(0,180,0);
            SaveFrame(Path.Combine(path,"platform-start.png"));
            var refs=stage.head.rigs;
            var capture=new Matrix4x4[refs.Length];
            for(int i=0;i<refs.Length;i++)capture[i]=stage.InspectRig(i);
            foreach(float delta in new[]{37f,365.5f,0f}){
                state.stationDistance=365.5f;
                state.busDistance=365.5f-delta;
                stage.Sync(state,.016f);
                int count=0;
                for(int i=0;i<refs.Length;i++){
                    int parent=refs[i].parentRig;
                    if(parent<0||refs[parent].k!="station")continue;
                    Vector3 change=stage.InspectRig(i).MultiplyPoint3x4(refs[i].origin)-capture[i].MultiplyPoint3x4(refs[i].origin);
                    if((change-Vector3.right*delta).magnitude>.0001f)throw new System.Exception("Station door left behind");
                    ++count;
                }
                if(count!=7)throw new System.Exception("Expected six moving lift panels and one station door");
                Debug.Log("QA attached panels "+count+" delta "+delta);
            }
            SaveFrame(Path.Combine(path,"platform-return.png"));
            state.busDistance=position;state.stationDistance=station;stage.Sync(state,0);
            view.transform.SetPositionAndRotation(eye,look);
        }
        void TestGlazing(string path,string name){
            var panes=new System.Collections.Generic.List<MeshRenderer>();
            foreach(var m in stage.root.GetComponentsInChildren<MeshRenderer>()){
                Material surface=m.sharedMaterial;
                if(!m.enabled||surface==null||!surface.HasProperty("_Finish"))continue;
                int mode=(int)surface.GetFloat("_Finish");
                if(name=="bus"?mode==8:name=="computer"?mode==7:name=="hotpot"?surface.IsKeywordEnabled("POT_MALA"):mode==20||mode==21)panes.Add(m);
            }
            Debug.Log("QA glass "+name+" panes="+panes.Count+" camera="+view.transform.position+" exp="+Shader.GetGlobalFloat("_CampusExposure"));
            try{
                foreach(var m in panes)m.enabled=false;
                SaveFrame(Path.Combine(path,name+"-open.png"));
            }finally{foreach(var m in panes)m.enabled=true;}
            if(name=="exam"){
                Debug.Log("QA exam pose "+fp.clip+" layer "+fp.layer);
                bool shown=fp.root.activeSelf;
                fp.root.SetActive(false);
                SaveFrame(Path.Combine(path,name+"-nohands.png"));
                fp.root.SetActive(shown);
                stage.root.SetActive(false);
                SaveFrame(Path.Combine(path,name+"-nostage.png"));
                stage.root.SetActive(true);
                Quaternion old=view.transform.rotation;
                view.transform.Rotate(31,0,0);
                SaveFrame(Path.Combine(path,name+"-watch.png"));
                view.transform.rotation=old;
            }
        }
        void MeasurePose(string path,string name){
            var text=new StringBuilder("id\tmodel\tanimation\tanchor\tx\ty\tz\n");
            string[] labels={"LeftFoot","RightFoot","LeftToeBase","RightToeBase","LeftHand","RightHand","Head","Neck","Bite","Spine"};
            foreach(var pair in cast.people){
                var person=pair.Value;
                if(!person.root.activeInHierarchy||person.current==null)continue;
                for(int j=-1;j<labels.Length;j++){
                    var p=j<0?person.root.transform.position:person.Point(j);
                    text.AppendFormat(CultureInfo.InvariantCulture,"{0}\t{1}\t{2}\t{3}\t{4:F6}\t{5:F6}\t{6:F6}\n",
                        pair.Key,person.rig.stream.name,person.current.key,j<0?"origin":labels[j],p.x,p.y,-p.z);
                }
            }
            File.WriteAllText(Path.Combine(path,name+"-pose.tsv"),text.ToString());
        }
    }
}
#endif
