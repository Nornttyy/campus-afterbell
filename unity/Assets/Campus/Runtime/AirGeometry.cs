using System.Collections.Generic;
using UnityEngine;
namespace AfterBell
{
    // All curved effects reuse one set of vertices across frames.
    static class AirGeometry
    {
        static Mesh Shape(string name,Vector3[] positions,Vector2[] uv,int[] tris,Vector3[] normals=null,Color32[] colors=null){
            var m=new Mesh{name=name,vertices=positions,uv=uv,triangles=tris};
            if(normals==null)m.RecalculateNormals();else m.normals=normals;
            if(colors!=null)m.colors32=colors;
            m.RecalculateBounds();m.UploadMeshData(true);return m;
        }
        public static Mesh Quad(){
            return Shape("Air billboard",new[]{new Vector3(-.5f,-.5f),new Vector3(-.5f,.5f),new Vector3(.5f,.5f),new Vector3(.5f,-.5f)},
              new[]{Vector2.zero,Vector2.up,Vector2.one,Vector2.right},new[]{0,1,2,0,2,3});
        }
        public static Mesh Cube(){
            var v=new Vector3[8];
            for(int i=0;i<8;i++)v[i]=new Vector3((i&1)==0?-1:1,(i&2)==0?-1:1,(i&4)==0?-1:1);
            return Shape("Smoke bounds",v,null,new[]{0,2,3,0,3,1,4,5,7,4,7,6,0,4,6,0,6,2,1,3,7,1,7,5,0,1,5,0,5,4,2,6,7,2,7,3});
        }
        public static Mesh Sphere(){
            const int cols=36,rows=24;
            var v=new Vector3[(cols+1)*(rows+1)];
            var tris=new List<int>();
            for(int y=0;y<=rows;y++)for(int x=0;x<=cols;x++){
                int i=y*(cols+1)+x;
                float theta=y*Mathf.PI/rows,phi=x*2*Mathf.PI/cols;
                v[i]=new Vector3(Mathf.Cos(phi)*Mathf.Sin(theta),Mathf.Cos(theta),Mathf.Sin(phi)*Mathf.Sin(theta));
                if(x>0&&y>0){int j=i-cols-1;tris.AddRange(new[]{j-1,j,i-1,j,i,i-1});}
            }
            return Shape("Gum surface",v,null,tris.ToArray(),v);
        }
        public static Mesh Wave(bool vertical){
            float[] trail={0,.075f,.22f,.52f,1,.42f,.09f,0},z={0,.066f,.052f,.018f,0,-.025f,-.055f,0};
            var v=new Vector3[41*8];var uv=new Vector2[v.Length];var tris=new List<int>();
            for(int i=0;i<=40;i++){
                float x=i/20f-1,b=1-x*x,w=1-Mathf.Abs(x),taper=Mathf.Pow(Mathf.Max(0,b),.72f);
                for(int j=0;j<8;j++){
                    int k=i*8+j;float a=trail[j];uv[k]=new Vector2(a,x);
                    v[k]=vertical?new Vector3(z[j]*w,x,(a*.37f-.06f)*w):new Vector3(x,(.26f-.18f*a)*b+z[j]*taper,.46f*a*taper-.59f*b);
                    if(i>0&&j>0)tris.AddRange(new[]{k-9,k-8,k,k-9,k,k-1});
                }
            }
            return Shape("Chalk wave",v,uv,tris.ToArray());
        }
        public static Mesh Peel(){
            var v=new List<Vector3>();var tris=new List<int>();var colors=new List<Color32>();
            for(int j=0;j<3;j++){
                var turn=Space3.Y(j*Mathf.PI*2/3+.25f);
                for(int i=0;i<=14;i++){
                    float t=i/14f,w=.055f*Mathf.Sin(Mathf.PI*(.06f+.91f*t)),x=.035f+.24f*t,y=.12f*(1-t)*(1-t)+.014f;
                    int k=v.Count;
                    v.Add(turn*new Vector3(x,y,w));v.Add(turn*new Vector3(x,y,-w));
                    colors.Add(Fragments.RGB(0xfff2b6));colors.Add(Fragments.RGB(0xfff2b6));
                    if(i>0)tris.AddRange(new[]{k-2,k,k-1,k-1,k,k+1});
                }
            }
            for(int i=0;i<=7;i++){
                int k=v.Count;float a=i*Mathf.PI*2/7;
                Vector3 r=new Vector3(Mathf.Sin(a),0,Mathf.Cos(a));
                v.Add(r*.014f+Vector3.up*.1575f);v.Add(r*.022f+Vector3.up*.1025f);
                colors.Add(Fragments.RGB(0x76542b,255));colors.Add(Fragments.RGB(0x76542b,255));
                if(i>0)tris.AddRange(new[]{k-2,k-1,k,k-1,k+1,k});
            }
            return Shape("Peel",v.ToArray(),null,tris.ToArray(),null,colors.ToArray());
        }
    }
}
