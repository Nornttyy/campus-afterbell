using System;
using System.IO;
using UnityEngine;

namespace AfterBell
{
    // Each stream contains whole byte planes. Decode only the surface about
    // to be uploaded, and write the picker arrays directly to their final home.
    // The original flat format is accepted to simplify incremental captures.
    internal sealed class LayoutStream
    {
        readonly Chunk local,shared;
        readonly int[] slots;
        readonly Chunk work;
        int entry;
        public int Bytes => local.data.Length+(shared==null?0:shared.data.Length);

        public LayoutStream(CampusHead header,Chunk asset,Chunk bank){
            local=asset;
            shared=bank;
            if(header.planes==null||header.planes.Length==0)return;
            slots=header.planes;
            if(slots.Length!=2*header.meshes.Length+(header.selector?5:0))
                throw new InvalidDataException("Invalid layout table");
            int max=0;
            foreach(var m in header.meshes){
                int size=checked(32*m.count+(m.count<65536?2:4)*m.indices);
                if(m.count<=0||m.indices<0||size>Bytes)throw new InvalidDataException("Invalid surface span");
                max=Math.Max(max,size);
            }
            work=new Chunk{data=new byte[max]};
        }
        public Chunk SurfaceData(Surface m){
            if(slots==null)return local;
            int start=32*m.count,element=m.count<65536?2:4;
            Read(work.data.AsSpan(0,start),32);
            Read(work.data.AsSpan(start,element*m.indices),element);
            work.cursor=0;
            return work;
        }
        public void Read(Span<byte> output,int stride){
            int size=output.Length;
            int slot=slots==null?0:slots[entry++];
            var src=slot==0?local:shared;
            if(src==null||slot<0||stride<1||size%stride!=0)
                throw new InvalidDataException("Invalid layout buffer");
            int from=checked(src.cursor+(slot==0?0:slot-1));
            if(from<0||from>src.data.Length-size)throw new InvalidDataException("Truncated layout data");
            if(slot==0)src.cursor+=size;
            var bytes=src.data;
            if(slots==null||stride==1){
                bytes.AsSpan(from,size).CopyTo(output);
                return;
            }
            // A small tile keeps both sides of the transpose in cache.
            int count=size/stride;
            for(int first=0;first<count;first+=512){
                int last=Math.Min(count,first+512);
                for(int column=0;column<stride;column++){
                    int si=from+column*count+first;
                    int stop=si+last-first;
                    int di=first*stride+column;
                    while(si<stop){output[di]=bytes[si++];di+=stride;}
                }
            }
        }
        public void Complete(){
            if(slots!=null&&entry!=slots.Length)throw new InvalidDataException("Incomplete layout");
            if(shared!=null){shared.data=null;shared.json=null;}
            if(work!=null)work.data=null;
            local.Complete();
        }
    }
}
