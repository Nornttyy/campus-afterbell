using System;
using UnityEngine;
using UnityEngine.Rendering;
using System.Collections.Generic;

namespace AfterBell
{
    // One short-range light is carried by the teacher. Draw the same
    // deformed geometry used in the game, including off-screen occluders.
    sealed class BeamShadow : IDisposable
    {
        const float Near=.5f,Far=17;
        const int Side=512;
        readonly CommandBuffer draw=new CommandBuffer{name="Flashlight depth"};
        readonly Plane[] planes=new Plane[6];
        readonly List<Renderer> props=new List<Renderer>(40);
        readonly int depth=Shader.PropertyToID("_CampusTorchDepth");
        readonly int vp=Shader.PropertyToID("_CampusBeamVP");
        readonly int settings=Shader.PropertyToID("_CampusBeamMap");
        RenderTexture target;
        int count;
        static readonly int section=Shader.PropertyToID("_CampusBeamPlane");
        bool cached,daytime;
        uint revision;
        Vector3 focus;
        float stamp;
        public int Casters=>count;
        void Add(Renderer r){
            if(!r||!r.enabled||!r.gameObject.activeInHierarchy||
               r.shadowCastingMode==ShadowCastingMode.Off||
               !GeometryUtility.TestPlanesAABB(planes,r.bounds))return;
            var mat=r.sharedMaterial;
            if(!mat)return;
            int pass=mat.FindPass("TORCH");
            if(pass<0)return;
            draw.DrawRenderer(r,mat,0,pass);count++;
        }
        public void Reset(){
            draw.Clear();props.Clear();count=0;cached=false;daytime=false;
            Shader.SetGlobalVector(section,Vector4.zero);
            Shader.SetGlobalVector(settings,Vector4.zero);
            Shader.SetGlobalTexture(depth,Texture2D.whiteTexture);
            if(target){target.Release();UnityEngine.Object.Destroy(target);target=null;}
        }
        public void Cast(Vector3 origin,Vector3 direction,bool dorm,float strength,Stage stage,Company cast,Inventory items){
            if(strength<.001f){
                if(target)Reset();
                return;
            }
            Render(origin,direction,dorm,strength,stage,cast,items,false);
        }
        public void Suspend(){
            if(!daytime)return;
            Shader.SetGlobalVector(settings,Vector4.zero);
            daytime=false;
        }
        // The foreground camera clears depth. Keep one directional tile of
        // the actual classroom geometry for both the hand and the object.
        // A 6 m border leaves the entire arm in the cached region as the
        // camera turns. Rigid world movement invalidates independently.
        const float Half=6f;
        public void Day(Vector3 eye,Vector3 direction,float strength,Stage stage){
            if(strength<.001f){Suspend();return;}
            bool reuse=cached&&target&&target.IsCreated()&&(eye-focus).sqrMagnitude<9f;
            if(reuse&&(stage.OccluderRevision==revision||Time.unscaledTime-stamp<.060f)){
                if(!daytime)Shader.SetGlobalVector(settings,new Vector4(1f/Side,1f,0,-1f));
                daytime=true;
                return;
            }
            stamp=Time.unscaledTime;revision=stage.OccluderRevision;
            // Snap the moving tile in light space for stable texel centres.
            var look=Quaternion.LookRotation(direction,Vector3.up);
            var cell=Quaternion.Inverse(look)*eye;
            const float quantum=Half*2/Side;
            cell.x=Mathf.Round(cell.x/quantum)*quantum;
            cell.y=Mathf.Round(cell.y/quantum)*quantum;
            focus=look*cell;
            Render(focus-direction*19f,direction,false,1f,stage,null,null,true);
        }
        void Render(Vector3 origin,Vector3 direction,bool dorm,float strength,Stage stage,Company cast,Inventory items,bool day){
            if(!target){
                target=new RenderTexture(Side,Side,24,RenderTextureFormat.ARGB32,RenderTextureReadWrite.Linear){
                    name=day?"Window and furniture depth":"Patrol occluders",filterMode=FilterMode.Point,wrapMode=TextureWrapMode.Clamp,
                    useMipMap=false,autoGenerateMips=false,antiAliasing=1
                };
            }
            if(!target.IsCreated()&&!target.Create()){Reset();return;}
            Quaternion look=Quaternion.LookRotation(direction,Vector3.up);
            var view=Matrix4x4.TRS(origin,look,new Vector3(1,1,-1)).inverse;
            var lens=day?Matrix4x4.Ortho(-Half,Half,-Half,Half,Near,23.9f):Matrix4x4.Perspective(2*Mathf.Rad2Deg*(dorm?.426f:.43f),1,Near,Far);
            GeometryUtility.CalculateFrustumPlanes(lens*view,planes);
            var projection=GL.GetGPUProjectionMatrix(lens,true)*view;
            draw.Clear();count=0;
            draw.SetGlobalMatrix(vp,projection);
            draw.SetGlobalVector(section,day?new Vector4(direction.x,direction.y,direction.z,-Vector3.Dot(direction,origin)):Vector4.zero);
            draw.SetRenderTarget(target);
            draw.ClearRenderTarget(true,true,Color.white);
            foreach(var piece in stage.batches)Add(piece);
            if(!day){
                foreach(var p in cast.people.Values){
                    if(p.current==null||!p.root.activeInHierarchy)continue;
                    foreach(int group in p.rig.groupsByMotion[p.current.id])Add(p.VisibleGroups[group]);
                }
                props.Clear();items.root.GetComponentsInChildren(false,props);
                foreach(var r in props)Add(r);
            }
            draw.SetGlobalTexture(depth,target);
            draw.SetGlobalVector(settings,new Vector4(1f/Side,Mathf.Clamp01(strength),dorm?.008f:0,day?-1f:Near));
            Graphics.ExecuteCommandBuffer(draw);
            cached=daytime=day;
        }
        public void Dispose(){Reset();draw.Release();}
    }
}
