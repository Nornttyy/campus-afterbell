using System;
using System.Collections.Generic;
using UnityEngine;
using UnityEngine.Experimental.Rendering;
namespace AfterBell
{
    [Serializable] public class FieldTexture { public string key,raw;public int width,height,length; public float[] uv; public bool flip; }
    [Serializable] public class TubeVolume {
        public int width,height,depth;
        public float[] hall,staff,room,step,bias,heights,state;
    }
    [Serializable] public class Contacts { public string occ,feet; }
    public sealed class Irradiance : IDisposable {
        readonly List<Texture> maps=new List<Texture>();
        static int Digit(char a)=>a>='a'?a-'a'+10:a-'0';
        public static byte[] Decode(string text,int length){
            var bytes=new byte[length];
            int at=0;int i=0;
            while(i<text.Length){
                char c=text[i++];
                if(c=='.'){
                    at=0;
                    while(text[i]!='-')at=at*16+Digit(text[i++]);
                    ++i;
                }else bytes[at++]=(byte)(Digit(c)*16+Digit(text[i++]));
            }
            return bytes;
        }
        void Bind(string name,int width,int height,TextureFormat format,byte[] data,bool mip=true){
            var texture=new Texture2D(width,height,format,mip,true){wrapMode=TextureWrapMode.Clamp,filterMode=mip?FilterMode.Trilinear:FilterMode.Bilinear,name=name};
            texture.SetPixelData(data,0);texture.Apply(mip,true);
            maps.Add(texture);Shader.SetGlobalTexture(name,texture);
        }
        static Vector4 V4(float[] x)=>new Vector4(x[0],x[1],x[2],x.Length==4?x[3]:0);
        void TubeField(TubeVolume t,Chunk asset){
            Shader.SetGlobalVector("_TubeState",Vector4.zero);
            if(t==null||t.width==0)return;
            var tex=new Texture3D(t.width,t.height,t.depth,GraphicsFormat.R8G8B8A8_UNorm,TextureCreationFlags.None){
                name="Ceiling fixtures", wrapMode=TextureWrapMode.Clamp,filterMode=FilterMode.Bilinear
            };
            maps.Add(tex);
            // The source is RGBA8, normal.xyz plus irradiance. Do not decode as sRGB.
            tex.SetPixelData(asset.data,0,asset.cursor);
            asset.cursor+=checked(t.width*t.height*t.depth*4);
            tex.Apply(false,true);
            Shader.SetGlobalTexture("_CampusTubes",tex);
            Shader.SetGlobalVector("_TubeState",V4(t.state));
            Shader.SetGlobalVector("_TubeStaff",V4(t.staff));
            Shader.SetGlobalVector("_TubeRoom",V4(t.room));
            Shader.SetGlobalVector("_TubeHall",V4(t.hall));
            Shader.SetGlobalVector("_TubeStep",V4(t.step));
            Shader.SetGlobalVector("_TubeBias",V4(t.bias));
            Shader.SetGlobalVector("_TubeHeights",V4(t.heights));
        }
        public void Configure(CampusHead h,World w,Chunk asset){
            TubeField(h.tubes,asset);
            // The plaster and tile courses use the same vertical bounds as
            // the web room shell. Leave a neutral value when changing floors.
            string key=h.map;
            float top=key=="classroom"||key=="exam"?4.72f:key=="tiered"?5.36f:
                key=="computer"?4.08f:key=="hotpot"?4.18f:key=="toilet"?4.04f:
                key=="cafeteria"?4.25f:key=="cleanup"||key=="night"?4.10f:4.51f;
            int trim=key=="computer"?2:key=="hotpot"?3:key=="cafeteria"?4:key=="toilet"?5:key=="dorm"?6:0;
            bool standard=key=="classroom"||key=="cleanup"||key=="tiered"||key=="computer";
            Shader.SetGlobalVector("_SchoolShell",new Vector4(top,standard?1:0,key=="classroom"||key=="cleanup"?1:0,trim));
            bool flat=key=="classroom"||key=="cleanup"||key=="night"||key=="exam"||key=="cafeteria";
            bool elevated=key=="exam"||key=="cafeteria"||key=="hotpot";
            Shader.SetGlobalVector("_SchoolSeats",new Vector4(flat?1:0,elevated?1:0,key=="cafeteria"?1:0,key=="exam"?1:0));
            Texture2D wall=Texture2D.whiteTexture;
            if(trim>2){
                string finish=trim==3?"wood":trim==4?"canteen":trim==5?"tile":"dorm";
                wall=Resources.Load<Texture2D>("Finishes/wall-"+finish+"190");
            }
            Shader.SetGlobalTexture("_WallPaper",wall);
            Shader.SetGlobalTexture("_CampusLower",Texture2D.whiteTexture);
            Shader.SetGlobalTexture("_CampusUpper",Texture2D.whiteTexture);
            Shader.SetGlobalTexture("_CampusGround",Texture2D.blackTexture);
            Shader.SetGlobalTexture("_CampusSeatFeet",Texture2D.blackTexture);
            Shader.SetGlobalTexture("_CampusBounce",Texture2D.whiteTexture);
            Shader.SetGlobalTexture("_CampusWindow",Texture2D.blackTexture);
            bool classroom=h.map=="classroom",windows=false;
            if(h.fields!=null)foreach(var f in h.fields){
                byte[] data=f.length>0?asset.Take(f.length):Convert.FromBase64String(f.raw);
                f.raw=null;
                if(f.key=="coach0"||f.key=="coach1"){
                    var uv=V4(f.uv);
                    if(f.flip){uv.y=-uv.y;uv.w=1-uv.w;}
                    Shader.SetGlobalVector("_CoachUV",uv);
                    Bind(f.key=="coach0"?"_CampusLower":"_CampusUpper",f.width,f.height,TextureFormat.R8,data);
                    continue;
                }
                windows|=f.key=="panes";
                Bind(f.key=="bounce"?"_CampusBounce":"_CampusWindow",f.width,f.height,TextureFormat.RGBA32,data);
                if(f.key=="panes")Shader.SetGlobalVector("_PaneResolution",new Vector4(f.width,f.height,0,0));
            }
            var scale=h.transform;
            if(scale!=null&&scale.Length==4)Shader.SetGlobalVector("_CampusUV",new Vector4(scale[0],scale[1],scale[2],scale[3]));
            bool contacts=w.contacts!=null&&!string.IsNullOrEmpty(w.contacts.occ);
            Shader.SetGlobalVector("_CampusRoom",new Vector4(windows?1:0,classroom?1:0,contacts?1:0,h.map=="tiered"?1:0));
            if(contacts){
                Bind("_CampusGround",256,320,TextureFormat.R8,Decode(w.contacts.occ,256*320));
                if(!string.IsNullOrEmpty(w.contacts.feet))
                    Bind("_CampusSeatFeet",768,960,TextureFormat.RG16,Decode(w.contacts.feet,768*960*2));
                w.contacts=null;
            }
        }
        public void Dispose(){foreach(var tex in maps)UnityEngine.Object.Destroy(tex);maps.Clear();}
    }
}
