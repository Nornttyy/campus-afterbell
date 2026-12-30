using UnityEngine;
namespace AfterBell
{
    public sealed partial class CampusGame
    {
        Texture2D ink,pink,orange,flash;
        static void Splash(Texture2D sprite,float opacity){
            float scale=Mathf.Min(Screen.width*.90f/sprite.width,Screen.height*.89f/sprite.height);
            float width=sprite.width*scale,height=sprite.height*scale;
            GUI.color=new Color(1,1,1,Mathf.Clamp01(opacity));
            GUI.DrawTexture(new Rect((Screen.width-width)/2,(Screen.height-height)/2,width,height),sprite);
        }
        void Veil(Vision v){
            if(v==null||Event.current.type!=EventType.Repaint)return;
            var previous=GUI.color;
            if(v.inkAlpha>0)Splash(ink?ink:(ink=Resources.Load<Texture2D>("Effects/ink")),v.inkAlpha);
            if(v.gumAlpha>0){
                if(v.gumKind=="orange")Splash(orange?orange:(orange=Resources.Load<Texture2D>("Effects/gum")),v.gumAlpha);
                else Splash(pink?pink:(pink=Resources.Load<Texture2D>("Effects/pink")),v.gumAlpha);
            }
            if(v.flashAlpha>0){
                GUI.color=new Color(1,1,1,v.flashAlpha);
                if(!v.flashBack)GUI.DrawTexture(new Rect(0,0,Screen.width,Screen.height),Texture2D.whiteTexture);
                else{
                    if(!flash){
                        flash=new Texture2D(256,256,TextureFormat.RGBA32,false){wrapMode=TextureWrapMode.Clamp};
                        for(int j=0;j<256;j++)for(int i=0;i<256;i++){
                            float r=Mathf.Sqrt((i-127.5f)*(i-127.5f)+(j-127.5f)*(j-127.5f))/128;
                            float alpha=r<.56f?Mathf.Lerp(.05f,.12f,r/.56f):Mathf.Lerp(.12f,.62f,(r-.56f)/.44f);
                            flash.SetPixel(i,j,new Color(1,.98f,.895f,alpha));
                        }
                        flash.Apply(false,true);
                    }
                    float d=Mathf.Sqrt((float)Screen.width*Screen.width+(float)Screen.height*Screen.height)*1.06f;
                    GUI.DrawTexture(new Rect((Screen.width-d)/2,(Screen.height-d)/2,d,d),flash);
                }
            }
            GUI.color=previous;
        }
    }
}
