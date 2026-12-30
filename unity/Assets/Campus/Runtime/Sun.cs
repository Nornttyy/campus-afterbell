using UnityEngine;
using System.Linq;

namespace AfterBell
{
    public sealed class Sun
    {
        readonly Light light;
        readonly Camera camera;
        readonly Resolve resolve;
        readonly BeamShadow beamShadow=new BeamShadow();
        Vector3 position,axis;
        public int ShadowCasters=>beamShadow.Casters;
        public void Dispose()=>beamShadow.Dispose();
        Vector3 skyPower,groundPower,sunPower;
        static float Exposure(string map){
            switch(map){
                case "classroom":return 1.51f;
                case "cleanup":case "toilet":return 1.25f;
                case "computer":case "exam":return 1.37f;
                case "tiered":return 1.40f;
                case "hotpot":return 1.33f;
                case "cafeteria":return 1.39f;
                case "bus":return 1.41f;
                case "playground":return 1.27f;
                default:return 1.04f;
            }
        }
        SourceLight torch;
        Vector3 torchRgb;
        bool dorm;
        public bool Night {get;private set;}
        public float exposure=1,saturation=1,strength=.78f;
        static Vector3 ToLight(SourceLight l)=>(Space3.V(l.pos)-Space3.V(l.target)).normalized;
        static Vector3 Energy(SourceLight l)=>Space3.XYZ(l.color)*(l.power/Mathf.PI);
        public Sun(Camera c){
            camera=c;
            resolve=c.gameObject.AddComponent<Resolve>();
            Shader.SetGlobalFloat("_CampusExposure",1.04f);
            light=new GameObject("Daylight").AddComponent<Light>();
            light.type=LightType.Directional;
            light.shadows=LightShadows.Soft;
            light.shadowBias=.025f;light.shadowNormalBias=.21f;light.shadowNearPlane=.08f;
            light.shadowCustomResolution=2048;
            light.renderMode=LightRenderMode.ForcePixel;
            RenderSettings.sun=light;
            QualitySettings.shadows=ShadowQuality.All;
            QualitySettings.shadowCascades=2;
            QualitySettings.shadowCascade2Split=.34f;
            QualitySettings.shadowProjection=ShadowProjection.StableFit;
            QualitySettings.pixelLightCount=1;
            QualitySettings.anisotropicFiltering=AnisotropicFiltering.Enable;
            RenderSettings.fog=false;
        }
        public void Setup(CampusHead state){
            beamShadow.Reset();
            dorm=state.map=="dorm";Night=state.map=="night"||dorm;
            bool outdoor=state.map=="playground";
            camera.backgroundColor=Night?new Color(.031f,.08f,.15f):new Color(.58f,.9f,.99f);
            QualitySettings.shadowDistance=outdoor?50:25;
            var sky=state.lights.First(a=>a.type=="HemisphereLight");
            var dir=state.lights.Where(a=>a.type=="DirectionalLight").OrderByDescending(l=>l.casts).ThenByDescending(l=>l.power).ToArray();
            var sun=dir[0];
            light.transform.rotation=Quaternion.LookRotation(-ToLight(sun),Vector3.up);
            skyPower=Energy(sky);
            var skyHue=Vector3.Lerp(Vector3.one, Space3.XYZ(sky.color), .52f);
            float proportion=Mathf.Clamp(sky.power/Mathf.Max(.0001f,sky.power+sun.power),.30f,.71f);
            Shader.SetGlobalVector("_CastSky",new Vector4(skyHue.x,skyHue.y,skyHue.z,proportion));
            Shader.SetGlobalVector("_CastSun",Vector3.Lerp(Vector3.one,Space3.XYZ(sun.color),.68f));
            groundPower=Space3.XYZ(sky.ground)*(sky.power/Mathf.PI);
            Shader.SetGlobalFloat("_CampusExposure",Exposure(state.map));
            Shader.SetGlobalVector("_CampusToSun",ToLight(sun));
            sunPower=Energy(sun);
            for(int i=1;i<=2;i++){
                SourceLight f=dir.Length>i?dir[i]:null;
                Shader.SetGlobalVector("_CampusToFill"+(i-1),f==null?Vector3.zero:ToLight(f));
                Shader.SetGlobalVector("_CampusFill"+(i-1),f==null?Vector3.zero:Energy(f));
            }
            var office=state.lights.FirstOrDefault(l=>l.type=="PointLight");
            Vector4 point=office==null?Vector3.zero:Space3.V(office.pos);
            point.w=office!=null?1f/Mathf.Max(.25f,office.d*office.d):1;
            Shader.SetGlobalVector("_CampusOffice",point);
            Shader.SetGlobalVector("_CampusBulb",office==null?Vector3.zero:Energy(office));
            var fog=state.mist;
            bool hasFog=fog!=null&&fog.Length>=5&&fog[1]>fog[0];
            Shader.SetGlobalVector("_CampusWeather",hasFog?new Vector4(fog[0],fog[1],0,0):new Vector4(500,501,0,0));
            Shader.SetGlobalVector("_CampusMist",hasFog?new Vector4(fog[2],fog[3],fog[4],1):Vector4.zero);
            Shader.SetGlobalVector("_CampusPlace",new Vector4(state.map=="bus"?1:0,outdoor?1:0,dorm?1:0,state.map=="cleanup"?1:0));
            torch=state.lights.FirstOrDefault(l=>l.type=="SpotLight"&&l.power>20);
            torchRgb=torch==null?Vector3.zero:Energy(torch);
            Apply();
        }
        public void Detail(int quality){
            resolve.detail=quality;
            int px=quality==0?1024:quality==2?4096:2048;
            if(light.shadowCustomResolution!=px)light.shadowCustomResolution=px;
        }
        public void Apply(){
            float ratio=strength/.78f;
            float power=1-.36f*Mathf.Max(0,ratio-1);
            Shader.SetGlobalVector("_CampusAbove",skyPower*power);
            Shader.SetGlobalVector("_CampusBelow",groundPower*power);
            Shader.SetGlobalVector("_CampusSun",sunPower*(.35f+.65f*Mathf.Clamp01(ratio)+.38f*Mathf.Max(0,ratio-1)));
            light.shadowStrength=(Night?.96f:1)*Mathf.Clamp01(ratio);
            resolve.shadow=ratio;
            light.shadows=strength>.001f?LightShadows.Soft:LightShadows.None;
            Shader.SetGlobalVector("_CampusGrade",new Vector4(exposure,saturation,strength,Night?1:0));
        }
        public void Shadows(Stage stage,Company cast,Inventory items,FirstPerson view){
            if(axis!=Vector3.zero)beamShadow.Cast(position,axis,dorm,strength/.78f,stage,cast,items);
            else if(!Night&&view!=null&&view.overlay.enabled&&view.root.activeInHierarchy)
                beamShadow.Day(camera.transform.position,light.transform.forward,strength/.78f,stage);
            else beamShadow.Suspend();
        }
        public void Sync(World w) {
            axis=Vector3.zero;
            Shader.SetGlobalFloat("_CampusPatrol",w.player.Teacher?1:0);
            if(torch==null){Shader.SetGlobalVector("_CampusBeam",Vector4.zero);return;}
            Actor t=w.player.Teacher?w.player:null;
            if(t==null)foreach(var a in w.actors)if(a.Teacher){t=a;break;}
            if(t==null){Shader.SetGlobalVector("_CampusBeam",Vector4.zero);return;}
            var q=Space3.Look(t.yaw,t.pitch);
            Vector3 eye=Space3.P(t.x,t.eye,t.z);
            Vector3 target=eye+q*new Vector3(0,0,3);
            Vector3 origin=dorm?eye+q*new Vector3(-.12f,-.14f,.2f):eye;
            Vector4 beam=(target-origin).normalized;
            position=origin;axis=beam;
            beam.w=torchRgb.x;
            Shader.SetGlobalVector("_CampusTorch",new Vector4(origin.x,origin.y,origin.z,dorm?1:0));
            Shader.SetGlobalVector("_CampusLens",new Vector4(torchRgb.y/beam.w,torchRgb.z/beam.w,1f/Mathf.Max(1,torch.d*torch.d),torch.decay));
            Shader.SetGlobalVector("_CampusBeam",beam);
        }
    }
}
