using UnityEngine;
using UnityEngine.Rendering;
using System;
using System.Collections.Generic;

namespace AfterBell
{
    // Targets are supplied by the same interaction query that handles E/Q.
    // Only selected batches redraw. Pose, alpha cutout, door and drawer
    // matrices come from the original renderers so the rim stays attached.
    sealed class Focus : IDisposable
    {
        readonly Camera camera;
        readonly CommandBuffer draw=new CommandBuffer{name="Interactable silhouette"};
        readonly List<Renderer> pieces=new List<Renderer>(16);
        readonly Material edge;
        readonly int tag=Shader.PropertyToID("_CampusFocus"),mask=Shader.PropertyToID("_CampusMaskRT");
        const CameraEvent Timing=CameraEvent.AfterForwardAlpha;
        bool attached;
        public Focus(Camera camera){
            this.camera=camera;
            edge=new Material(Resources.Load<Shader>("Focus"));
        }
        public void Clear(){
            draw.Clear();
            if(attached&&camera)camera.RemoveCommandBuffer(Timing,draw);
            attached=false;pieces.Clear();
        }
        public void Dispose(){
            Clear();draw.Release();
            if(edge)UnityEngine.Object.Destroy(edge);
        }
        void Describe(int token,bool cover=false){
            draw.SetGlobalVector(tag,new Vector4(token,cover?1:0,0,0));
        }
        void Add(Renderer r){
            if(!r||!r.enabled||!r.gameObject.activeInHierarchy)return;
            var m=r.sharedMaterial;
            if(!m)return;
            int index=m.FindPass("FOCUS");
            if(index>=0)draw.DrawRenderer(r,m,0,index);
            else draw.DrawRenderer(r,edge,0,1);
        }
        void Add(Performer p){
            if(p?.current==null||!p.root.activeInHierarchy)return;
            foreach(int k in p.rig.groupsByMotion[p.current.id])Add(p.VisibleGroups[k]);
        }
        static int Select(Stage stage,World w,string kind,string id){
            switch(kind){
                case "bell":case "lift-confirm":case "radio":id="0";break;
                case "rear-door":kind="door";break;
                case "dorm-door":kind="dormDoors";break;
                case "toilet-door":kind="toiletDoors";break;
                case "office-desk":kind="officeDesk";break;
                case "office-chair":kind="officeChair";break;
                case "cooler-lid":kind="cooler";break;
                case "clean-drawer":kind="drawer";id=id.Substring(id.LastIndexOf('-')+1);break;
                case "desk":kind="drawer";goto case "book";
                case "pen":case "book":
                    if(string.IsNullOrEmpty(id))id=w.player.seat.ToString();
                    break;
                case "cooked-piece":kind="hotpot";break;
            }
            foreach(var h in stage.head.hits){
                if(h.id!=id)continue;
                if(h.kind==kind||kind=="door"&&h.kind=="doors")return h.token;
            }
            return 0;
        }
        public void Update(World w,Stage stage,Inventory stock,Company cast,FirstPerson fp,Displays screens){
            if(w.paused||string.IsNullOrEmpty(w.targetKind)||w.cam.remote||w.status!="playing"){
                if(attached)Clear();
                return;
            }
            string kind=w.targetKind,id=w.targetId;
            int token=0;
            Performer pupil=null;
            pieces.Clear();
            if(kind=="student"||kind=="rescue"||kind=="release"||kind=="exam-copy"){
                if(kind!="student"||w.grabReady){
                    if(int.TryParse(id,out int n))cast.people.TryGetValue(n,out pupil);
                }
            }else if(kind=="computer"&&screens!=null){
                if(int.TryParse(id,out int n))screens.Mask(n,pieces);
            }else{
                var item=stock.Target(kind,id);
                if(item)item.GetComponentsInChildren(false,pieces);
                else {
                    token=Select(stage,w,kind,id);
                    if(token!=0)for(int i=0;i<stage.head.meshes.Length;i++){
                        var ids=stage.head.meshes[i].mask;
                        if(ids!=null&&Array.IndexOf(ids,token)>=0)pieces.Add(stage.batches[i]);
                    }
                }
            }
            if(pupil==null&&pieces.Count==0){if(attached)Clear();return;}
            draw.Clear();
            // At native view resolution, no blur and no duplicate scene pass.
            draw.GetTemporaryRT(mask,-1,-1,16,FilterMode.Bilinear,RenderTextureFormat.ARGB32,RenderTextureReadWrite.Linear);
            draw.SetRenderTarget(mask);
            draw.ClearRenderTarget(true,true,Color.clear);
            Describe(token);
            if(pupil!=null)Add(pupil);
            foreach(var r in pieces)Add(r);
            if(fp.layer==0&&fp.hands!=null){Describe(0,true);Add(fp.hands);}
            Describe(0);
            draw.Blit(mask,BuiltinRenderTextureType.CameraTarget,edge,0);
            draw.ReleaseTemporaryRT(mask);
            if(!attached){camera.AddCommandBuffer(Timing,draw);attached=true;}
        }
    }
}
