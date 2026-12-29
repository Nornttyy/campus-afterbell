"""Build raised lids from the open eye/skin loops of the v395 GLBs.

Usage: python3 sculpt-eyelids396.py INPUT_MODELS OUTPUT_MODELS
Requires NumPy. Keep the v395 base separate. Bake lights with
node tools/bake-cast366.mjs after installing the four output files.
"""
from pathlib import Path
import struct, json, sys
import numpy as np


def smooth(lo, hi, x):
    t = max(0., min(1., (x-lo)/(hi-lo)))
    return t*t*(3-2*t)


def normalized(v):
    return v/np.linalg.norm(v)


def cheek_shading(role, attrs, unit):
    # An eye and a cheek meet at the same edge, but their normals are
    # independent. The original normals on the bottom of the cheek fan
    # leaned down with the white, casting triangular streaks on the face.
    # Blend them towards the broad cheek, leaving the mouth and ears alone.
    tint=np.array({
        'boy':[.86,.466,.339], 'girl':[.823,.463,.256],
        'glasses':[.71,.391,.285], 'ponytail':[.748,.363,.191]
    }[role])
    start,stop={'boy':(25,927), 'girl':(25,926),
                'glasses':(24,974), 'ponytail':(25,929)}[role]
    pos, normals, colors=(attrs[key] for key in ('POSITION','NORMAL','COLOR_0'))
    for i in range(start,stop):
        x,y,z=pos[i]/unit
        front=smooth(51,103,z)*(1-smooth(109,138,abs(x)))
        amount=front*smooth(705,752,y)*(1-smooth(880,917,y))
        if not amount:
            continue
        outward=x/142.
        broad=normalized(np.array([outward, (y-806.)/185., max(.26,1-outward*outward)]))
        t=amount*.91
        normals[i]=normalized(normals[i]*(1-t)+broad*t)
        colors[i]=colors[i]*(1-.72*amount)+tint*(.72*amount)


def lids(role, attrs, faces, unit, morph):
    pos, normals, colors = (attrs[k] for k in ('POSITION', 'NORMAL', 'COLOR_0'))
    used = set(map(int, faces.flat))
    # Use vacant face IDs in the authored skin range. Unrelated hair and
    # costume IDs, pupil masks, skeletal weights and morphs stay stable.
    free = iter(sorted(set(range(25, 926))-used))
    skin = {tuple(pos[i]): i for i in used if 25 <= i < 926}
    rim = {i:skin[tuple(pos[i])] for i in used
           if attrs['TEXCOORD_0'][i,1] > .5 and tuple(pos[i]) in skin}
    # Only take true boundary edges. The white has split UVs at its pole.
    directed = set()
    for a,b,c in faces.tolist():
        if attrs['TEXCOORD_0'][a,1] < .5:
            continue
        for x,y in [(a,b),(b,c),(c,a)]:
            if (y,x) in directed:
                directed.remove((y,x))
            else:
                directed.add((x,y))
    border = sorted((i,j) for i,j in directed if i in rim and j in rim)
    assert len(border) == len(rim) and len(set(i for i,j in border)) == len(rim)
    # Keep the low-poly cut. Balance the longest chords around the two
    # lower cheeks, welding the matching skin and sclera samples.
    if role == 'girl':
        for i,j in rim.items():
            x,y,z = pos[i] / unit
            if y < 804:
                # Round out the two slopes below the white.
                angle = np.arctan2((y-804)/43., (abs(x)-62)/46.)
                dx = 62.+46.4*np.cos(angle) - abs(x)
                dy = 804.+43.2*np.sin(angle) - y
                pos[i,0] += .75*np.sign(x)*dx*unit
                pos[i,1] += .75*dy*unit*smooth(761.5,770.,y)
                pos[j] = pos[i]
    # A few long chords left sharp corners on the white after decimation.
    # Split both incident faces at once, using a pair of coincident
    # vertices for the skin and eye (different paint and normals).
    spare=iter(sorted(set(range(946,1630))-used))
    tris=faces.tolist()
    def split(a,b,k):
        for r,t in enumerate(tris):
            if a not in t or b not in t:
                continue
            c=t[(t.index(a)+2)%3]
            assert c!=b
            tris[r]=[a,k,c]
            tris.append([k,b,c])
            return
        raise ValueError('Incomplete eye seam')
    outline=[]
    for a,b in border:
        pa,pb=pos[a]/unit,pos[b]/unit
        chord=np.linalg.norm(pa[:2]-pb[:2])
        if chord<26.:
            outline.append((a,b))
            continue
        m,j=next(spare),next(free)
        for i,v,w in ((m,a,b),(j,rim[a],rim[b])):
            for data in attrs.values():
                data[i]=data[v]
            morph[i]=morph[v]
            normals[i]=normalized(normals[v]+normals[w])
            colors[i]=(colors[v]+colors[w])*.5
        mid=(pa+pb)*.5
        radius=np.array([mid[0]-np.sign(mid[0])*(64 if role=='boy' else 62),mid[1]-(805 if role=='boy' else 804)])
        # Sagitta on the local arc. A modest fraction keeps the faceted cut.
        mid[:2]+=normalized(radius)*(.72*chord*chord/(8*45))
        pos[m]=pos[j]=mid*unit
        split(a,b,m)
        split(rim[b],rim[a],j)
        rim[m]=j
        outline.extend(((a,m),(m,b)))
    border=outline
    faces=np.array(tris,dtype=faces.dtype)
    original = pos.astype('f8') / unit
    boy = role == 'boy'
    cx,cy = (64,805) if boy else (62,804)
    height = 8.0 if boy else 5.7
    depth = 12.3 if boy else 10.7
    # Shift the forehead just above the white to make room for the new
    # lid. Both endpoints lie flat in the temple and bridge at eye level.
    for i in skin.values():
        x,y,z = original[i]
        if y <= cy or y >= 900 or z < 70:
            continue
        up = smooth(cy,cy+39,y) * (1-smooth(853,900,y))
        pos[i,1] += unit*height*up*smooth(70,95,z)
    rails = {}
    for white,face in sorted(rim.items()):
        x,y,z = original[white]
        w = smooth(cy,cy+39,y)
        if w < .01:
            pos[face] = pos[white]
            rails[white] = (face,)*4
            continue
        # In cross-section the rim curls under, then turns out to catch
        # the window light before falling gently back into the brow.
        sign = np.sign(x)
        dx = (abs(x)-cx)/44.
        tilt = .46*sign*dx
        out = .31*sign + tilt*.43
        top = height*w
        push = depth*w
        # Roll the crest forward over the upper white. The upper brow
        # turns back into the forehead, narrowing towards both canthi.
        pos[face] = np.array([x,y+top,z])*unit
        pos[white] = np.array([x,y,z+.37*push])*unit
        skin_tone = np.array([.643,.327,.221] if boy else [.67,.367,.219])
        ids = []
        for lift,reach,ny,shade in [
                (0.,.37,-.85,[.72,.51,.46]),
                (-.26 if boy else -.45,1.,-.44,[.84,.68,.64] if boy else [.98,.91,.87]),
                (.42,.95,.68,[1.13,1.07,1.04])]:
            k = next(free)
            ids.append(k)
            for data in attrs.values():
                data[k] = data[face]
            morph[k] = morph[face]
            lateral = sign*dx*w*(2.9 if lift>0 else -.6 if lift<0 else 0.)
            pos[k] = np.array([x+lateral,y+lift*top,z+reach*push])*unit
            colors[k] = skin_tone*shade
            n = normalized(np.array([out-tilt*ny,ny,1.-abs(ny)*.51]))
            normals[k] = normalized(normals[face]*(1.-w)+n*w)
        pos[ids[0]] = pos[white]
        normals[face] = normalized(normals[face]*(1.-.66*w)+np.array([out,.25,1.])*.66*w)
        colors[face] = colors[face]*(1-w)+skin_tone*[1.02,1.02,.99]*w
        rails[white] = (*ids,face)
    strip = []
    for i,j in border:
        a,b = rails[i],rails[j]
        for k in range(3):
            if a[k] != a[k+1]:
                strip.append((b[k],a[k],a[k+1]))
            if b[k] != b[k+1]:
                strip.append((b[k],a[k+1],b[k+1]))
    return np.vstack([faces,np.array(strip,dtype=faces.dtype)])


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
    assert len(faces) == {'boy':3486, 'girl':3724, 'glasses':3778, 'ponytail':3856}[role], 'Expected v395 base'
    cheek_shading(role,attrs,unit)
    result = lids(role,attrs,faces,unit,morph) if role in ("boy","girl") else faces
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
