"""Lossless CAP3 layout bundles. No model changes, float conversion or new indices.

A single level keeps the header, lighting and instances local. Geometry, UVs,
indices and ray queries which occur identically in every layout of this level
can live in its .geom bank. Each table uses a byte-plane transpose before
deflate. Keep the build-time bitwise roundtrip test independent of Unity.
"""
from pathlib import Path
from collections import defaultdict
from hashlib import sha256
import argparse, gzip, io, json, os, struct

ROOT=Path(__file__).resolve().parents[1]/'Assets/StreamingAssets/Campus'
RAY=(12,4,36,88)
def require(test,message):
    if not test:raise ValueError(message)
def cap(header,body):
    j=json.dumps(header,ensure_ascii=False,separators=(',',':'),allow_nan=False).encode()
    return struct.pack('<4sI',b'CAP3',len(j))+j+body
def read(file):
    raw=gzip.decompress(file.read_bytes())
    tag,n=struct.unpack_from('<4sI',raw)
    require(tag==b'CAP3' and 0<n<=len(raw)-8,str(file))
    return json.loads(raw[8:8+n]),raw[8+n:]
def compress(raw):
    buf=io.BytesIO()
    with gzip.GzipFile(fileobj=buf,mode='wb',compresslevel=6,mtime=0) as f:f.write(raw)
    return buf.getvalue()
def stamp(data):
    return sha256(data).hexdigest()
def light(h):
    t=h.get('tubes')
    return sum(i['length']for i in h.get('fields',[]))+(t['width']*t['height']*t['depth']*4 if t else 0)
def streams(h):
    for m in h['meshes']:
        yield m['count'],32
        yield m['indices'],2 if m['count']<65536 else 4
def plane(data,w):
    return b''.join(data[i::w]for i in range(w))
def unplane(data,w):
    n=len(data)//w
    out=bytearray(len(data))
    for i in range(w):out[i::w]=data[n*i:n*(i+1)]
    return bytes(out)
def decode(h,data,bank=b''):
    """Also accepts original flat CAP3 files for incremental rebuilds."""
    h=h.copy()
    slots=h.pop('planes',None)
    expect=h.pop('sourceHash',None)
    h.pop('bank',None)
    n=light(h)
    prefix=data[:n]
    tables=[]
    def table(rows,width):
        nonlocal n
        size=rows*width
        offset=slots[len(tables)] if slots is not None else 0
        if offset:
            chunk=bank[offset-1:offset-1+size]
        else:
            chunk=data[n:n+size]
            n+=size
        require(len(chunk)==size,'Table span')
        if slots is not None:chunk=unplane(chunk,width)
        tables.append((width,chunk))
        return chunk
    for count,w in streams(h):table(count,w)
    if h.get('selector'):
        ray=table(20,1)
        require(ray[:4]==b'RAY1','Picker marker')
        for count,w in zip(struct.unpack_from('<4i',ray,4),RAY):table(count,w)
    require(n==len(data)and(slots is None or len(slots)==len(tables)),'Layout cursor')
    flat=cap(h,prefix+b''.join(t for w,t in tables))
    digest=stamp(flat)
    require((slots is None and not expect)or digest==expect,'Roundtrip hash '+h['map'])
    return h,prefix,tables,digest
def key(w,t):return (w,sha256(t).digest())
def make(folder,files):
    group=[];intersect=None
    for f in sorted(files):
        h,data=read(f)
        bank=read(f.parent/h['bank'])[1] if h.get('bank')else b''
        entry=decode(h,data,bank)
        group.append((f,entry))
        keys={key(w,t)for w,t in entry[2]if len(t)>=128}
        intersect=keys if intersect is None else intersect & keys
    name=group[0][1][0]['map']
    require(all(item[0]['map']==name for _,item in group),'Unexpected level alias')
    locations={};parts=[];cursor=0
    if len(group)>1:
        for w,t in group[0][1][2]:
            token=key(w,t)
            if token in intersect and token not in locations:
                locations[token]=cursor+1
                cursor+=len(t);parts.append(plane(t,w))
    buf=b''.join(parts)
    tag=name+'-'+stamp(buf)[:16]+'.geom'
    bank=compress(cap({'map':name},buf)) if buf else b''
    pending={}
    if buf:pending[tag]=bank
    for f,(h,prefix,blocks,digest) in group:
        head=h.copy()
        if buf:head['bank']=tag
        slots=[];parts=[prefix]
        for w,t in blocks:
            off=locations.get(key(w,t),0)
            slots.append(off)
            if not off:parts.append(plane(t,w))
        head['planes']=slots
        head['sourceHash']=digest
        body=b''.join(parts)
        require(decode(head,body,buf)[3]==digest,'Mismatch '+f.name)
        pending[f.name]=compress(cap(head,body))
    for leaf,blob in pending.items():
        dest=folder/leaf
        if dest.exists()and dest.read_bytes()==blob:continue
        tmp=dest.with_suffix(dest.suffix+'.part')
        tmp.write_bytes(blob)
        os.replace(tmp,dest)
    print(name,len(group),'layouts',sum(len(v)for v in pending.values()),'bytes, bank',len(bank),flush=True)
def check(folder):
    total=0;reused=0;original=0;counts=defaultdict(int);banks={}
    for f in sorted(folder.glob('*.camp')):
        if f.stem=='items':continue
        h,data=read(f)
        leaf=h.get('bank')
        bank=b''
        if leaf:
            if leaf not in banks:
                require(Path(leaf).name==leaf and leaf.endswith('.geom'),'Bank name')
                meta,bank=read(folder/leaf)
                require(meta['map']==h['map'] and leaf==h['map']+'-'+stamp(bank)[:16]+'.geom','Bank hash')
                banks[leaf]=bank
                total+=(folder/leaf).stat().st_size
            else:
                bank=banks[leaf];reused+=(folder/leaf).stat().st_size
        require(h.get('sourceHash'),'Not packed '+f.name)
        _,prefix,tables,digest=decode(h,data,bank)
        counts[h['map']]+=1
        original+=len(prefix)+sum(len(d)for _,d in tables)
        total+=f.stat().st_size
    require(len(counts)==12 and sum(counts.values())==33,'Map catalogue')
    require(set(banks)=={f.name for f in folder.glob('*.geom')},'Unused .geom file')
    print(sum(counts.values()),'exact layout roundtrips,',len(banks),'banks,',total,'bytes,',reused,'shared bytes saved,',original,'raw bytes')
def build(source,target):
    target.mkdir(parents=True,exist_ok=True)
    groups=defaultdict(list)
    for f in sorted(source.glob('*.camp')):
        if f.stem!='items':groups[f.stem.split('-')[0]].append(f)
    require(sum(map(len,groups.values()))==33,'Build all layouts together')
    previous={read(f)[0].get('bank')for f in target.glob('*.camp') if f.stem!='items'}
    for files in groups.values():make(target,files)
    current={read(f)[0].get('bank')for f in target.glob('*.camp') if f.stem!='items'}
    for name in previous-current:
        if name and Path(name).name==name and name.endswith('.geom')and(target/name).is_file():
            (target/name).unlink()
    check(target)
if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--source',type=Path,default=ROOT)
    parser.add_argument('--out',type=Path,default=ROOT)
    parser.add_argument('--pack',action='store_true')
    opt=parser.parse_args()
    if opt.pack:build(opt.source,opt.out)
    else:check(opt.out)
