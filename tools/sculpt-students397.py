"""Shape the students from the v396 source meshes. Requires numpy.
Run on a separate copy of the base directory, then bake-cast366.mjs.
"""
from pathlib import Path
import json,struct,sys
import numpy as np

def swept_hair(attrs,faces,unit,morph):
    # Half contours from forehead via the temple, ear notch and nape.
    # The tip rolls over onto the crown. No independent cards at the hairline.
    outline = np.array([
        [[0,907,130],[37,907,129],[73,908,118],[98,910,103],[114,911,88],[122,911,78],[125,907,76],[126,884,72],[130,835,66],[132,781,60],[138,781,41],[143,800,23],[146,805,1],[143,797,-22],[137,730,-49],[119,724,-79],[88,723,-109],[47,723,-127],[0,723,-133]],
        [[0,915,139],[37,915,137],[73,916,129],[98,917,115],[115,917,97],[124,917,84],[128,913,79],[130,893,73],[134,852,68],[136,804,66],[141,804,45],[146,815,24],[148,818,1],[146,812,-24],[140,752,-54],[122,747,-86],[89,747,-116],[47,747,-135],[0,747,-142]],
        [[0,942,163],[37,942,161],[73,943,153],[98,944,140],[116,943,123],[125,941,99],[128,935,86],[131,922,78],[134,894,71],[136,858,70],[142,856,49],[147,858,25],[149,860,2],[147,857,-26],[141,806,-58],[122,801,-90],[90,801,-122],[48,801,-141],[0,801,-148]],
        [[0,972,184],[37,972,181],[72,972,173],[96,971,160],[114,968,142],[120,961,117],[122,954,102],[125,944,91],[130,927,78],[134,909,67],[141,901,49],[145,895,27],[146,890,2],[144,887,-27],[140,860,-58],[121,859,-90],[90,859,-121],[47,859,-141],[0,859,-147]],
        [[0,986,191],[37,985,188],[72,984,180],[96,983,168],[111,978,150],[115,969,123],[118,961,106],[122,952,94],[126,941,81],[130,931,68],[136,923,49],[139,916,26],[140,913,1],[138,911,-27],[133,896,-57],[115,894,-87],[86,894,-117],[44,894,-136],[0,894,-141]],
        [[0,985,163],[34,984,161],[68,982,155],[90,980,143],[103,976,131],[108,969,115],[111,964,102],[114,960,92],[119,953,78],[122,948,67],[126,943,48],[129,939,26],[130,936,1],[128,933,-25],[121,925,-53],[106,923,-82],[79,923,-107],[42,923,-123],[0,923,-129]],
        [[0,985,111],[28,984,110],[53,982,107],[71,978,101],[86,974,94],[94,971,86],[99,969,77],[104,966,69],[108,963,59],[111,961,48],[112,959,34],[113,957,16],[113,955,-2],[111,953,-24],[103,949,-47],[89,947,-69],[67,947,-89],[34,947,-102],[0,947,-106]],
        [[0,988,59],[19,987,58],[36,986,56],[47,985,52],[58,983,48],[64,982,44],[69,980,39],[73,979,33],[76,978,27],[78,977,20],[79,976,13],[79,976,5],[78,975,-6],[76,974,-19],[71,972,-33],[61,971,-47],[46,970,-61],[25,970,-71],[0,970,-74]]
    ],dtype=float)
    # The brow lifts above the ear. The upper rim sweeps back into a
    # shallow round dome, with a single upward point in profile.
    x,y,z=outline.transpose(2,0,1)
    brim=np.clip((z-92.)/84.,0.,1.)
    z-=brim*9
    y-=brim*6
    y[4,0:5]+=np.array([3,3,2,2,1])
    y[5,0:5]-=np.array([4,4,4,3,2])
    y[4,4:8]-=np.array([1,4,4,3])
    y[5:,0:8]+=np.linspace(0,6,4)[:,None][:3]*np.linspace(1,0,8)
    y[6,:6]+=np.array([7,6,6,4,2,0])
    y[7,:8]+=np.linspace(5,0,8)
    # Pinch the projecting tip in plan view to avoid a square corner.
    for row,amount in [(2,.52),(3,.82),(4,1.),(5,.70)]:
        z[row,1:6]-=np.array([1,4,13,13,4])*amount
    z[4,:3]+=np.array([4,4,3])
    y[4,:4]+=np.array([9,8,5,1])
    y[3,:4]+=np.array([6,5,4,1])
    y[6:]-=np.clip((y[6:]-960.)*.19,0,6)
    # Give the outer edge a little rake before it meets the brow.
    y[3,2:5] += [4,3,1]
    y[4,2:5] += [5,3,1]
    z[4,2:5] += [3,5,3]
    lower = outline[0]*[.75,1,.74]
    lower[:,1]=outline[0,:,1]*.95+41
    profile = np.concatenate([lower[None],outline])
    rings=np.concatenate([profile,profile[:,-2:0:-1]*[-1,1,1]],axis=1)
    m,n=rings.shape[:2]
    points=np.vstack([rings.reshape(-1,3),[0,836,0],[0,988,-1]])
    pos=attrs['POSITION']
    triangles=[]
    for i in range(n):
        j=(i+1)%n
        triangles += [(m*n,j,i),(m*n+1,i+(m-1)*n,j+(m-1)*n)]
        for row in range(m-1):
            a,b=i+row*n,j+row*n
            split=np.linalg.norm(points[a]-points[b+n]) < np.linalg.norm(points[b]-points[a+n])
            triangles.extend([(a,b,b+n),(a,b+n,a+n)] if split else [(a,b,a+n),(b,b+n,a+n)])
    tri=np.array(triangles)
    # The tip has a hard colour transition; within the crown, shade across
    # rings using corner angles, independent of each quad's diagonal.
    normals=np.zeros_like(points)
    for r in range(3):
        idx=np.roll(tri,r,axis=1)
        a,b,c=points[idx].transpose(1,0,2)
        u,v=b-a,c-a
        cross=np.cross(u,v)
        area=np.linalg.norm(cross,axis=1)
        assert area.min()>.001
        w=np.arctan2(area,np.sum(u*v,axis=1))
        np.add.at(normals,idx[:,0],cross*(w/area)[:,None])
    normals/=np.linalg.norm(normals,axis=1)[:,None]
    assert normals[-1,1]>.9
    start,end=1735,2197
    sel=(faces>=start)&(faces<end)
    assert np.all(sel.any(1)==sel.all(1)) and len(points)<=end-start
    ids=slice(start,start+len(points))
    pos[ids]=points*unit
    attrs['NORMAL'][ids]=normals
    attrs['COLOR_0'][ids]=[.014,.012,.010]
    attrs['JOINTS_0'][ids]=[33,0,0,0]
    attrs['WEIGHTS_0'][ids]=[1,0,0,0]
    attrs['TEXCOORD_0'][ids]=attrs['_GARMENT'][ids]=morph[ids]=0
    # The hair island has no garment or eye masks. Use the spare
    # pattern coordinates as a continuous chart over the curled peak.
    # W stays zero, so this is never classified as clothing.
    along=np.array([0,35,69,93,115,126,133,140,147,154,161,168,175,182,189,196,203,210,217])
    band=np.array([-44,-33,-28,-11,14,34,55,75,95])
    x=np.tile(np.r_[along,-along[-2:0:-1]],m)
    h=np.repeat(band,n)
    outer=np.tile(np.r_[np.arange(19),np.arange(17,0,-1)],m)
    h=np.interp(outer,[0,3,4,5,6,7,8,9,10,18],[0,2,6,15,26,30,43,68,95,95])+h
    uv=attrs['_GARMENT'][start:start+m*n]
    uv[:,0]=np.rint((x+256)/512*65535)
    uv[:,1]=np.rint((h+64)/256*65535)
    uv[:,2]=np.rint(outer/18*65535)
    attrs['_GARMENT'][start+m*n:start+m*n+2,:3]=[32768,63000,65535]
    return np.vstack([faces[~sel.any(1)],(tri+start).astype(faces.dtype)])

def ease(a,b,t):
    t=np.clip((t-a)/(b-a),0.,1.)
    return t*t*(3-2*t)


def curl(x,y,z):
    z_band=ease(54.,96.,z)
    y_band=ease(726.,762.,y)*(1.-ease(850.,887.,y))
    return y-.070*(y-804.)*y_band*z_band


def orbital(attrs,unit,morph):
    q,n=attrs['POSITION'][25:1651],attrs['NORMAL'][25:1651]
    x,y,z=q.astype(float).T/unit
    Y=curl(x,y,z)
    idx=Y!=y
    dy=(curl(x,y+.01,z)-curl(x,y-.01,z))/.02
    dz=(curl(x,y,z+.01)-curl(x,y,z-.01))/.02
    assert np.min(dy)>.9
    n[idx,1]/=dy[idx]
    n[idx,2]-=n[idx,1]*dz[idx]
    n[idx]/=np.linalg.norm(n[idx],axis=1,keepdims=True)
    q[idx,1]=Y[idx]*unit
    d=morph[25:1651]
    d[idx,1]=(curl(x,y+d[:,1]/unit,z+d[:,2]/unit)-Y)[idx]*unit

# Internal samples incident to inverted faces and folded corner edges.
# Samples on the skin seam are intentionally excluded.
FAN = {
    'boy': [1184,1185,1189,1196,1249,1251,1255,1256,1258,1265,1266,1319,1342,1362,1402,1403,1421,1443,1444,1460,1461],
    'girl': [1182,1183,1184,1189,1190,1191,1192,1197,1200,1256,1257,1258,1262,1263,1264,1265,1266,1267,1272,1453,1455,1458,1459,1462]
}

def repair(role, p, n, f, unit):
    def replace(a,b):
        ids=np.flatnonzero((f==a).all(axis=1))
        assert len(ids)==1, (role,a)
        f[ids[0]]=b
    if role in FAN:
        ids=FAN[role]
        for i in ids:
            assert np.sum((p==p[i]).all(axis=1))==1
        # Pull slightly towards the eye axis and forwards. This leaves
        # clearance under the rolled upper eyelid without widening the eye.
        p[ids,:2]-=3.*unit*n[ids,:2]
        p[ids,2]+=2.*unit
    if role=='boy':
        p[68,0]+=.4*unit
        p[525,0]+=.8*unit
        # Rotate the cheek diagonal to escape the upper lip.
        replace([701,431,148],[701,431,515])
        replace([148,515,701],[515,431,148])
    if role=='girl':
        # Keep the underside of the bob facing down on the left tip.
        replace([2058,1816,2134],[2134,2058,1840])
        replace([1816,1840,2134],[2058,1816,1840])
        p[104,0]-=1.45*unit
        p[105,0]-=1.8*unit
        p[539,1]+=.95*unit
        p[397,1]+=1.2*unit
        # Reconnect the bridge between the eyes across the other diagonal.
        replace([513,325,734],[513,325,830])
        replace([513,734,830],[830,325,734])
        # Shade the two inside surfaces of the V part independently of
        # the broad front locks. Avoid pulling the normals through the shell.
        for i,v in ((1761,[-.08,-.8,.45]),(1915,[-.68,.2,.6])):
            n[i]=np.array(v)/np.linalg.norm(v)
    if role=='glasses':
        # Preserve overlap with the glasses while clearing the sideburn.
        p[1892]+=[3.*unit,0.,4.*unit]

    if role=='ponytail':
        # Lay the inside of both bangs flat before repairing the eye seam.
        replace([1726,2053,2141],[1726,2053,1724])
        replace([1724,1726,2141],[2053,2141,1724])
        replace([1777,1802,1832],[1777,1802,2102])
        replace([2102,1777,1832],[1802,1832,2102])
        # Retriangulate the narrow bridge to ensure both inner corner
        # vertices have a clear sight line to the opposite side.
        for a,b in [
           ([494,309,313],[494,309,824]),
           ([309,824,313],[494,824,732]),
           ([494,313,732],[824,313,360]),
           ([313,360,732],[824,360,501]),
           ([732,360,501],[824,501,732])
        ]:
            ids=np.flatnonzero((f==a).all(axis=1))
            assert len(ids)==1
            f[ids[0]]=b

def build(src, dst, role):
    name = f'student-{role}300.glb'
    buf = (src/name).read_bytes()
    n = struct.unpack_from('<I',buf,12)[0]
    scene = json.loads(buf[20:20+n])
    binary = bytearray(buf[28+n:])
    prim = scene['meshes'][0]['primitives'][0]
    params = next(n['extras'] for n in scene['nodes'] if n.get('extras',{}).get('cast300')==role)
    unit = params['unitScale']*.00145
    def array(i):
        a=scene['accessors'][i]
        view=scene['bufferViews'][a['bufferView']]
        dt={5121:'u1',5123:'<u2',5125:'<u4',5126:'<f4'}[a['componentType']]
        dim={'SCALAR':1,'VEC4':4,'VEC3':3,'VEC2':2}[a['type']]
        assert not view.get('byteStride')
        return np.frombuffer(binary,dt,a['count']*dim,offset=view.get('byteOffset',0)+a.get('byteOffset',0)).reshape(-1,dim)
    attrs = {k:array(i) for k,i in prim['attributes'].items()}
    morph = array(prim['targets'][0]['POSITION'])
    faces = array(prim['indices']).reshape(-1,3)
    assert len(faces)=={"boy":3596,"girl":4076,"glasses":3778,"ponytail":3856}[role]
    repair(role,attrs["POSITION"],attrs["NORMAL"],faces,unit)
    if role=="girl":orbital(attrs,unit,morph)
    result=swept_hair(attrs,faces,unit,morph) if role=="boy" else faces
    box = scene['accessors'][prim['attributes']['POSITION']]
    for key,fn in [('min',np.min),('max',np.max)]:
        box[key]=fn(attrs['POSITION'],axis=0).tolist()
    index = scene['accessors'][prim['indices']]
    index['count'] = result.size
    out = bytearray()
    for i,view in enumerate(scene['bufferViews']):
        start=view.get('byteOffset',0)
        data=result.tobytes() if i==index['bufferView'] else binary[start:start+view['byteLength']]
        out.extend(bytes(-len(out)%4))
        view.update(byteOffset=len(out),byteLength=len(data))
        out.extend(data)
    scene['buffers'][0]['byteLength']=len(out)
    out.extend(bytes(-len(out)%4))
    text=json.dumps(scene,separators=(',',':')).encode()
    text+=b' '*(-len(text)%4)
    head=struct.pack('<4sIII4s',b'glTF',2,28+len(text)+len(out),len(text),b'JSON')
    (dst/name).write_bytes(head+text+struct.pack('<I4s',len(out),b'BIN\0')+out)
    print(role,len(faces),'->',len(result))


if __name__ == '__main__':
    src,dst=map(Path,sys.argv[1:])
    assert src.resolve()!=dst.resolve()
    dst.mkdir(exist_ok=True,parents=True)
    for role in ('boy','girl','glasses','ponytail'):
        build(src,dst,role)
