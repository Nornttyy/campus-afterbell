using System;
using UnityEngine;

namespace AfterBell
{
    // Seven 48-metre sections, three rows per section. Geometry, material and
    // texture allocations are stable throughout an entire excursion.
    public sealed class Street : IDisposable
    {
        const int Slots=7,Stride=640;
        readonly int[] keys=new int[Slots];
        readonly Color[] rows=new Color[Stride*3];
        readonly Rules rules;
        public readonly Texture2D texture;
        int seed,center=int.MinValue;
        float station;
        [Serializable] sealed class Request {
            public bool route=true;
            public int segment,routeSeed;
            public float stationDistance;
        }
        [Serializable] sealed class Section {
            public int key;
            public float[] rows;
        }
        readonly Request request=new Request();
        public Street(Rules owner){
            rules=owner;
            texture=new Texture2D(Stride,Slots*3,TextureFormat.RGBAFloat,false,true){
                name="Coach road transforms",filterMode=FilterMode.Point,wrapMode=TextureWrapMode.Clamp};
        }
        public int GenerationCount {get;private set;}
        void Dress(int slot,int key){
            request.segment=key;
            var section=JsonUtility.FromJson<Section>(rules.Send(JsonUtility.ToJson(request)));
            if(section==null||section.key!=key||section.rows==null||section.rows.Length%10!=0)throw new FormatException("Road section "+key);
            Array.Clear(rows,0,rows.Length);
            float[] a=section.rows;
            for(int i=0;i<a.Length;i+=10){
                int ix=(int)a[i];
                if(ix<0||ix>=Stride)throw new FormatException("Road slot "+ix);
                float angle=a[i+7];
                rows[ix]=new Color(key*48+a[i+1],a[i+2],-a[i+3],Mathf.Cos(angle));
                rows[ix+Stride]=new Color(a[i+4],a[i+5],a[i+6],Mathf.Sin(angle));
                int dye=(int)a[i+8];
                rows[ix+Stride*2]=new Color32((byte)(dye>>16),(byte)(dye>>8),(byte)dye,255);
                Color c=rows[ix+Stride*2].linear;
                c.a=a[i+9];
                rows[ix+Stride*2]=c;
            }
            texture.SetPixels(0,slot*3,Stride,3,rows);
            keys[slot]=key;
            GenerationCount++;
        }
        public void Sync(World w){
            Shader.SetGlobalFloat("_RouteMeters",w.busDistance);
            int c=Mathf.FloorToInt(w.busDistance/48);
            bool changed=center==int.MinValue||w.routeSeed!=seed||station!=w.stationDistance;
            if(!changed&&center==c)return;
            request.routeSeed=w.routeSeed;
            request.stationDistance=w.stationDistance;
            for(int k=c-3;k<=c+3;k++){
                int slot=((k%Slots)+Slots)%Slots;
                if(changed||keys[slot]!=k)Dress(slot,k);
            }
            texture.Apply(false,false);
            center=c;seed=w.routeSeed;station=w.stationDistance;
        }
        public void Dispose(){if(texture)UnityEngine.Object.Destroy(texture);}
    }
}
