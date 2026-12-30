using UnityEngine;
using UnityEngine.Experimental.Rendering;

namespace AfterBell
{
    /// <summary>
    /// Resolve the world before the hand camera and the paper HUD. All three
    /// use the same exposure; UI colours and transparent edges are not graded
    /// a second time. Depth is also consumed by smoke and camera traps.
    /// </summary>
    [RequireComponent(typeof(Camera))]
    [DisallowMultipleComponent]
    public sealed class Resolve : MonoBehaviour
    {
        Camera lens;
        Material composite;
        static readonly int Pending=Shader.PropertyToID("_CampusLinearScene");
        public int detail=1;
        public float shadow=1;
        void Awake(){
            lens=GetComponent<Camera>();
            var shader=Resources.Load<Shader>("CampusResolve");
            if(!shader||!shader.isSupported){enabled=false;return;}
            composite=new Material(shader){hideFlags=HideFlags.DontSave};
            lens.allowHDR=SystemInfo.SupportsRenderTextureFormat(RenderTextureFormat.ARGBHalf);
            lens.depthTextureMode|=DepthTextureMode.Depth;
        }
        void OnPreRender(){Shader.SetGlobalFloat(Pending,1f);}
        void OnPostRender(){Shader.SetGlobalFloat(Pending,0f);}
        void OnDisable(){Shader.SetGlobalFloat(Pending,0f);}
        void OnDestroy(){if(composite)Destroy(composite);}
        void OnRenderImage(RenderTexture source,RenderTexture target){
            if(!composite){Graphics.Blit(source,target);return;}
            float half=Mathf.Tan(lens.fieldOfView*.5f*Mathf.Deg2Rad);
            composite.SetVector("_CameraSpan",new Vector4(half*lens.aspect,half,1f/source.width,1f/source.height));
            bool alpha=GraphicsFormatUtility.HasAlphaChannel(source.graphicsFormat);
            composite.SetVector("_FrameSettings",new Vector4(detail,alpha?1:0,shadow,QualitySettings.antiAliasing>=2?.11f:.26f));
#if CAMPUS_TESTS
            if(!logged){
                Debug.Log("QA resolve "+source.graphicsFormat+" "+source.width+"x"+source.height+" alpha="+alpha+" depth="+lens.depthTextureMode);
                logged=true;
            }
#endif
            Graphics.Blit(source,target,composite,0);
        }
#if CAMPUS_TESTS
        bool logged;
#endif
    }
}
