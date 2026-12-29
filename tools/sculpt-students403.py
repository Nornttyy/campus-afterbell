"""Refit two student meshes from v402 (main e62fe34e). Run with NumPy.
The input meshes use the indexed face/eye/hair islands of that release.
The fit is applied once. Use a separate input directory to rebuild:
python3 tools/sculpt-students403.py INPUT_MODELS dist/assets/models
node tools/bake-cast366.mjs
"""
from pathlib import Path
import hashlib,json,struct,sys
import numpy as np

SOURCE = {
    'glasses': '57df0dbc62860d3d1981100247fbe66f393f89d3e9dbe71d7f392acb8ac5d3fe',
    'ponytail': 'f3f7105fc1bc81629fc43050f0318e4fb3522d2c3ed9f1b9a3e3b79df851ae55',
}


def ease(a,b,t):
    t=np.clip((t-a)/(b-a),0.,1.)
    return t*t*(3-2*t)


def warp(attrs,ids,unit,morph,fit):
    """Transfer each fit to the seated morph and to the surface normals."""
    pos,normal=attrs['POSITION'],attrs['NORMAL']
    p=pos[ids].astype(float)/unit
    q=fit(p)
    A,B,C=[(fit(p+h)-fit(p-h))/.1 for h in np.eye(3)*.05]
    assert np.min(np.einsum('ij,ij->i',A,np.cross(B,C)))>.08
    n=normal[ids].astype(float)
    v=np.cross(B,C)*n[:,0,None]+np.cross(C,A)*n[:,1,None]+np.cross(A,B)*n[:,2,None]
    v/=np.maximum(np.linalg.norm(v,axis=1),1.e-8)[:,None]
    changed=np.any(p!=q,axis=1)
    normal[ids[changed]]=v[changed]
    morph[ids]=(fit(p+morph[ids]/unit)-q)*unit
    pos[ids]=q*unit


def round_nape(attrs,faces,unit):
    """Exchange infill triangles under the hair for an arc across the
    long chords over the nape. Keep the same index count and head joint."""
    # (hidden corner, retained neighbour, edge to halve, outward offset)
    redirects=[
        (1589,1956,1649,1813,(-2.,0.,-7.6)),
        (1961,1960,1649,1684,(-1.,0.,-8.1)),
        (1962,1557,1810,1684,(1.,0.,-8.1)),
        (1572,1573,1810,1698,(2.,0.,-7.6)),
        (1798,1584,1810,1942,(5.,0.,-7.1)),
        (1914,1566,1683,1942,(6.,0.,-5.1)),
        (1878,1804,1650,1818,(-6.,0.,-5.2)),
        (1603,1875,1649,1926,(-5.,0.,-7.4)),
        (1610,1611,1650,1926,(-5.,0.,-6.3)),
    ]
    pos=attrs['POSITION']
    for i,j,a,b,offset in redirects:
        drop=np.flatnonzero((faces==i).any(1)&(faces==j).any(1))
        split=np.flatnonzero((faces==a).any(1)&(faces==b).any(1))
        assert len(drop)==len(split)==2
        faces[faces==i]=j
        for e,f in zip(drop,split):
            side=faces[f].copy()
            faces[f,side==a]=i
            faces[e]=np.where(side==b,i,side)
        for key,data in attrs.items():
            if key=='_GARMENT':assert data[a,3]==data[b,3]==0
            data[i]=data[a] if data.dtype.kind!='f' else (data[a]+data[b])*.5
        # Place the support ring above the turn of the cut.
        pos[i]+=(pos[b]-pos[a])*.102+unit*np.array(offset)
        n=attrs['NORMAL'][i]
        n[:]=n/np.linalg.norm(n)
    # Ease the cut back into the rounded, upper half of the head.
    pos[[1649,1810],2]+=unit*4.
    pos[[1684,1698,1813],2]-=unit*2.2


def jacket(role,attrs,unit,morph):
    """Refit in the unfolded cutting pattern. Keep cuffs and palms fixed."""
    pattern=attrs['_GARMENT'].astype(float)/65535.
    ids=np.flatnonzero(pattern[:,3]>0)
    across=np.abs(pattern[ids,0]*640.-320.)
    trunk=1.-ease(127.,148.,across)
    pony=role=='ponytail'

    def fit(p):
        x,y,z=p.T
        # Drop the trouser hem over the ankle. Do not move the foot pivot
        # or the contact plane, even at the most forward point of the shoe.
        foot=1.-ease(117.,227.,y)
        ankle=np.clip(y-12.,0.,99.)*(1.-ease(111.,162.,y))
        leg=ease(80.,129.,y)*(1.-ease(213.,286.,y))
        jacket=trunk*ease(289.,365.,y)*(1.-ease(440.,578.,y))
        bib=trunk*ease(445.,521.,y)*(1.-ease(533.,599.,y))
        # Leave the rear seat patch close to the bind surface and let
        # the outer back follow the chest above the hips.
        seat=ease(328.,432.,y)
        side=ease(-100.,3.,z)
        jacket*=1.-(1.-ease(315.,393.,y))*(1.-ease(-57.,2.,z))
        fullness=(.265 if pony else .204)*jacket*(.50+.5*side+.38*seat*(1.-side))
        shin=x-np.sign(x)*65.
        return np.column_stack((
            x*(1.+(.039*jacket+.018*bib)*(1.-ease(71.,114.,np.abs(x))))+shin*(.102*leg-.048*foot),
            y-(.338 if pony else .361)*ankle-7.*jacket,
            z*(1.+fullness+.139*bib+.096*leg-.068*foot*ease(8.,45.,y))))
    warp(attrs,ids,unit,morph,fit)


def cheek(role,attrs,unit,morph):
    """One continuous map on the mouth and its surrounding skin."""
    pony=role=='ponytail'
    def fit(p):
        x,y,z=p.T
        q=np.abs(x)
        # Fill in the transition from the lower lip to either jaw corner.
        # Stop before the lid, rim, and luminous white share an edge.
        front=ease(-48.,53.,z)
        side=ease(18.,75.,q)*(1.-ease(105.,147.,q))
        chin=ease(611.,658.,y)*(1.-ease(680.,747.,y))*front
        cheek=ease(634.,687.,y)*(1.-ease(702.,756.,y))
        wing=cheek*side*(.55+.45*front)
        return np.column_stack((
            x*(1.+(.039 if pony else .063)*wing
               -(.028 if pony else .096)*ease(132.,185.,q)*(1.-ease(801.,858.,y))),
            y+chin*(2.9 if pony else 4.2)
              -(1.3 if pony else 8.1)*ease(128.,162.,q)*(1.-ease(766.,811.,y)),
            z+wing*(3.7 if pony else 4.6)+(2.3 if pony else 7.2)*chin
              -(1.0 if pony else 6.3)*ease(621.,652.,y)*(1.-ease(665.,712.,y))*(1.-ease(-74.,-21.,z))))
    warp(attrs,np.arange(25 if pony else 24,1706 if pony else 1554),unit,morph,fit)


def crown(role,attrs,unit,morph):
    """Define the crown by its arc, retaining the side locks and parting."""
    pony=role=='ponytail'
    def fit(p):
        x,y,z=p.T
        q=np.abs(x)
        rear=ease(12.,116.,-z)
        temple=ease(72.,140.,q)
        dome=ease(839.,907.,y)*(1.-ease(925.,986.,y))
        lobe=ease(752.,816.,y)*(1.-ease(842.,933.,y))
        if pony:
            bang=ease(64.,120.,z)*ease(842.,875.,y)*(1.-ease(896.,962.,y))
            return np.column_stack((
                x*(1.+.006*temple*bang-.109*ease(894.,973.,y)+.024*lobe),
                y+.33*bang-9.5*ease(912.,966.,y)*temple-3.2*rear*lobe,
                z+1.5*bang-6.0*lobe*rear+2.*rear*dome+6.4*temple*(1.-ease(748.,809.,y))*ease(27.,47.,z)
                +6.5*temple*ease(3.,28.,z)*(1.-ease(32.,46.,z))*(1.-ease(811.,863.,y))))
        fringe=ease(54.,120.,z)*ease(824.,873.,y)*(1.-ease(886.,929.,y))
        nape=rear*ease(739.,786.,y)*(1.-ease(797.,881.,y))
        return np.column_stack((
            x*(1.+.004*temple*fringe+.018*lobe-.032*dome),
            y-6.6*fringe+1.8*dome-2.8*nape-2.9*temple*ease(905.,951.,y),
            z-.5*fringe-1.1*lobe*rear+2.2*rear*dome+2.2*nape))
    warp(attrs,np.arange(1706,2172) if pony else np.arange(1554,1965),unit,morph,fit)
    if not pony:
        # The lenses and rims share a position accessor. Lower the
        # bridge together with both temples, without moving the eyes.
        def hinges(p):
            x,y,z=p.T
            arm=ease(103.,119.,np.abs(x))*(1.-ease(115.,131.,z))
            return np.column_stack((
                x,806.+(y-806.)*(.956-.385*arm)-5.45,z))
        warp(attrs,np.r_[1965:2045,4328:4524],unit,morph,hinges)
        return

    def tail(p):
        x,y,z=p.T
        free=ease(98.,176.,-z)
        down=(1.-ease(812.,933.,y))*free
        end=(1.-ease(815.,852.,y))*free
        arc=ease(833.,901.,y)*(1.-ease(922.,981.,y))*free
        fringe=ease(210.,254.,-z)*end
        # Connect the crown to a round upper bundle, narrow the shaft,
        # then turn out just the tips. Keep the clip seated on the scalp.
        return np.column_stack((
            x+(x-12.)*free*(.057-.173*down)-7.*free,
            y-down*16.-1.5*end+3.*fringe-2.7*arc,
            z+(z+222.)*free*(.047-.275*down)+14.*down-13.*arc-6.*fringe+6.*free))
    warp(attrs,np.arange(2172,2346),unit,morph,tail)


def soften(attrs,faces,unit,mask,strength,limit):
    """Bound changes of shading across a shared edge, without changing
    silhouette, UVs or bind weights. Weld only within a material island.
    Coincident garment corners are duplicated for the old vertex colours.
    Work on each position once so every copy gets the same normal."""
    tri=faces[mask[faces].all(1)]
    ids=np.unique(tri)
    vertex=attrs['POSITION'][ids].astype(float)/unit
    xyz,ix=np.unique(vertex.round(4),axis=0,return_inverse=True)
    ix=ix.ravel()
    lookup=np.zeros(len(mask),np.int32)
    lookup[ids]=ix
    corners=lookup[tri]
    pairs=np.vstack((corners[:,[0,1]],corners[:,[1,2]],corners[:,[2,0]]))
    a,b=np.unique(np.vstack((pairs,pairs[:,::-1])),axis=0).T
    length=np.linalg.norm(xyz[a]-xyz[b],axis=1)
    def norm(n):
        return n/np.maximum(np.linalg.norm(n,axis=1),1.e-9)[:,None]
    normals=np.zeros_like(xyz)
    np.add.at(normals,ix,attrs['NORMAL'][ids])
    n=norm(normals)
    # Prefer the smooth authored field. Correct only the large opposing
    # normal swings across narrow triangles at a fold or at the hairline.
    for _ in range(3):
        cosine=(n[a]*n[b]).sum(1)
        weight=(.16+.84*ease(.07,limit,1.-cosine))/(1.+(length/57.)**2)
        delta=np.zeros_like(n)
        np.add.at(delta,a,(n[b]-n[a])*weight[:,None])
        n=norm(n+strength*delta/np.maximum(1.,np.bincount(a,weights=weight,minlength=len(n)))[:,None])
    attrs['NORMAL'][ids]=n[ix]


def fit_student(role,attrs,faces,unit,morph):
    if role=='glasses':round_nape(attrs,faces,unit)
    jacket(role,attrs,unit,morph)
    cheek(role,attrs,unit,morph)
    crown(role,attrs,unit,morph)
    i=np.arange(len(attrs['POSITION']))
    pony=role=='ponytail'
    hair=(i>=1706)&(i<2172) if pony else (i>=1554)&(i<1965)
    soften(attrs,faces,unit,hair,.245,.94)
    if pony:soften(attrs,faces,unit,(i>=2172)&(i<2346),.158,1.05)
    cloth=attrs['_GARMENT'][:,3]>0
    soften(attrs,faces,unit,cloth&(attrs['POSITION'][:,1]>unit*24),.175,.94)


def build(src, dst, role):
    name = f'student-{role}300.glb'
    buf = (src/name).read_bytes()
    if hashlib.sha256(buf).hexdigest() != SOURCE[role]:
        raise ValueError(f'{name} requires the v402 mesh as input')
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
    assert len(faces)=={'glasses':3866,'ponytail':4228}[role]
    fit_student(role,attrs,faces,unit,morph)
    # Preserve indices, skinning and the independent lens primitive.
    for i,points in [(prim['attributes']['POSITION'],attrs['POSITION']),
                     (prim['targets'][0]['POSITION'],morph)]:
        assert np.isfinite(points).all()
        box=scene['accessors'][i]
        box['min']=points.min(0).tolist()
        box['max']=points.max(0).tolist()
    text=json.dumps(scene,separators=(',',':')).encode()
    text+=b' '*(-len(text)%4)
    head=struct.pack('<4sIII4s',b'glTF',2,28+len(text)+len(binary),len(text),b'JSON')
    (dst/name).write_bytes(head+text+struct.pack('<I4s',len(binary),b'BIN\0')+binary)
    print(role,len(faces))


if __name__ == '__main__':
    src,dst=map(Path,sys.argv[1:])
    if src.resolve()==dst.resolve():
        raise ValueError('Supply separate v402 input and output directories')
    dst.mkdir(exist_ok=True,parents=True)
    for role in ('glasses','ponytail'):
        build(src,dst,role)
