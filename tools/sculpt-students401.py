"""Refit two v400 school meshes. Run with numpy on a separate copy:
python3 tools/sculpt-students401.py INPUT_MODELS dist/assets/models
node tools/bake-cast366.mjs
"""
from pathlib import Path
import json,struct,sys
import numpy as np

def ease(a,b,t):
    t=np.clip((t-a)/(b-a),0.,1.)
    return t*t*(3-2*t)


def pony401(attrs,faces,unit,morph):
    """Continuous swept fringe with a tucked underside. Keep the head
    transform and weights while adjusting the free hair at the tie. Coordinates in head units."""
    shell=(faces[:,0]>=1706)&(faces[:,0]<2172)
    ids=np.unique(faces[shell])
    assert len(ids)==310 and not np.any(morph[ids])
    assert np.all(attrs['JOINTS_0'][ids,0]==32)
    # Forehead centre to nape, through the forward-sloping temple and ear.
    hem=np.array([
        [0,873,174],[47,873,167],[93,877,149],[122,882,128],
        [142,885,118],[153,893,106],[151,896,98],[132,883,86],
        [137,734,34],[144,789,22],[146,815,5],[139,805,-41],
        [127,741,-76],[84,729,-125],[0,726,-146]],float)
    shoulder=np.array([
        [0,913,174],[44,914,169],[87,916,152],[117,919,135],
        [140,922,112],[149,928,82],[153,930,69],[156,930,55],
        [156,925,29],[153,918,12],[152,912,-10],[148,906,-47],
        [129,901,-90],[82,897,-132],[0,896,-148]],float)
    def band(f):
        r=(1.-f)*hem+f*shoulder
        r[:,0]+=np.array([0,0,0,0,0,0,0,0,2,3,4,6,9,5,0])*np.sin(np.pi*f)
        r[:,2]-=np.array([0]*11+[2,6,12,14])*np.sin(np.pi*f)
        return r
    def tuck(f,up):
        r=hem.copy()
        r[:,0::2]*=f
        r[:,1]+=up
        return r
    def crown(f):
        r=shoulder.copy()
        r[:,0::2]*=np.cos(f)**1.14
        r[:,1]+=(978.-r[:,1])*np.sin(f)
        return r
    bands=[tuck(.65,10.),tuck(.955,-.45),hem,band(.13),band(.40),band(.73),
           shoulder,crown(.245),crown(.52),crown(.839),crown(1.2)]
    pts=np.vstack([np.vstack((r,r[-2:0:-1]*[-1,1,1])) for r in bands]+[[0,850,0],[0,978,0]])
    # The fringe sweeps into the longer, lower leading lock.
    # Blend out the slope at the crown.
    x,y,z=pts.T
    y-=4.3*np.clip(x/120.,-1.,1.)*ease(62.,105.,z)*(1.-ease(885.,963.,y))
    triangles=[]
    for c in range(28):
        d=(c+1)%28
        triangles.extend([(308,d,c),(309,280+c,280+d)])
        for r in range(10):
            a,b=c+r*28,d+r*28
            if c>=14:
                triangles.extend([(a,b,b+28),(a,b+28,a+28)])
            else:
                triangles.extend([(a,b,a+28),(b,b+28,a+28)])
    tri=np.array(triangles)
    a,b,c=pts[tri].transpose((1,0,2))
    def normalized(v):
        return v/np.linalg.norm(v,axis=1)[:,None]
    flat=normalized(np.cross(b-a,c-a))
    n=np.zeros_like(pts)
    # Angle weighting preserves the turn under the brow without dark
    # diagonal streaks from the long triangles behind the ear.
    for i in range(3):
        p,q,s=pts[np.roll(tri,-i,axis=1)].transpose((1,0,2))
        w=np.arccos(np.clip((normalized(q-p)*normalized(s-p)).sum(1),-1.,1.))
        np.add.at(n,tri[:,i],flat*w[:,None])
    n=normalized(n)
    for _ in range(10):
        delta=.36-(n[tri].sum(axis=1)*flat).sum(axis=1)
        mask=delta>0
        if not mask.any():break
        np.add.at(n,tri[mask],flat[mask,None]*delta[mask,None,None]*.45)
        n=normalized(n)
    intensity=np.repeat([.10,.24,.79,.88,.95,1.,1.,1.,1.,1.,1.],28)
    intensity=np.r_[intensity,.1,1.]
    intensity*=.4+.6*ease(758.,887.,pts[:,1])
    faces[shell]=ids[tri]
    attrs['POSITION'][ids]=pts*unit
    attrs['NORMAL'][ids]=n
    attrs['COLOR_0'][ids]=intensity[:,None]*[.106,.053,.029]
    # Lean the free hair across the tie, keeping the height fixed.
    # This shear preserves the winding even at the curled tip.
    tail=np.arange(2172,2346)
    basis=np.array([[1.04,.14,0.],[0.,1.,0.],[0.,-.08,1.]])
    pivot=np.array([0.,899.,0.])*unit
    attrs['POSITION'][tail]=(attrs['POSITION'][tail]-pivot)@basis.T+pivot
    attrs['NORMAL'][tail]=normalized(attrs['NORMAL'][tail]@np.linalg.inv(basis))
    morph[tail]=morph[tail]@basis.T
    # Round off the visible ear and lift the lobe toward the pointed lock.
    face=np.arange(25,929)
    p=attrs['POSITION'][face].astype(float)/unit
    def ear(q):
        x,y,z=q.T
        w=ease(119.,151.,np.abs(x))*(1.-ease(28.,64.,np.abs(z)))*(1.-ease(800.,829.,y))
        return np.column_stack([x,y+w*(6.-.145*(y-757.)),z+w*(5.+.077*z+.13*(y-763.))])
    q=ear(p)
    u,v,w=[(ear(p+d)-ear(p-d))/.1 for d in np.eye(3)*.05]
    n=attrs['NORMAL'][face].astype(float)
    attrs['NORMAL'][face]=normalized(np.cross(v,w)*n[:,0,None]+np.cross(w,u)*n[:,1,None]+np.cross(u,v)*n[:,2,None])
    attrs['POSITION'][face]=q*unit
    morph[face]=(ear(p+morph[face]/unit)-q)*unit


def specs401(attrs,faces,unit,morph):
    """Pull the bowl fringe behind the hinge; keep the flat tip and ear
    opening on a single surface. Keep the eye islands and lens hinges fixed."""
    pos,normal=attrs['POSITION'],attrs['NORMAL']
    ids=np.arange(24,1965)
    hair=ids>=1554
    def fit(points):
        x,y,z=points.T
        a=np.abs(x)
        front=ease(0.,97.,z)
        jaw=ease(615.,666.,y)*(1.-ease(712.,784.,y))
        lip=ease(666.,695.,y)*(1.-ease(744.,782.,y))
        ear=ease(113.,147.,a)*(1.-ease(787.,834.,y))*(1.-ease(34.,75.,np.abs(z)))
        # Flatten the side of the cheek toward the throat and draw the
        # lower lip in. Keep the upper rim of the ear under the notch.
        X=x*(1.-.03*front*jaw-.015*ear*ease(752.,787.,y))
        Y=y+front*jaw*(8.+1.5*ease(42.,88.,a))+ear*(9.-.17*(y-755.)+5.*ease(739.,774.,y))
        Z=z-front*(9.*jaw+4.*lip)+ear*(-2.-.07*z+.11*(y-770.))
        # Carry both the inner and the outer skin of the sideburn together.
        # The cut stops at a short level shelf, ahead of the rounded ear.
        side=ease(72.,113.,a)
        edge=(.86+.14*ease(26.,115.,a))*ease(-108.,-30.,z)*(1.-ease(84.,142.,z))
        low=1.-ease(791.,896.,y)
        lock=edge*ease(9.,45.,z)*(1.-ease(777.,799.,y))
        tuck=ease(28.,86.,-z)*(1.-ease(725.,822.,y))
        shelf=ease(834.,872.,y)*(1.-ease(889.,940.,y))
        U=x*(1.+.039*edge*low-.042*tuck-.03*shelf*ease(36.,130.,z))
        V=y+lock+tuck-14.*shelf*ease(70.,140.,a)
        W=z-edge*(26.*low+35.*shelf)-lock*.29*(z-55.)-tuck*4.+ease(85.,115.,a)*ease(55.,85.,-z)*(1.-ease(743.,827.,y))*7.
        # A flatter top with softer temples and a nearly vertical nape.
        W+=side*ease(-99.,-48.,z)*(1.-ease(-38.,0.,z))*(1.-ease(740.,791.,y))*9.
        U*=1.+.048*ease(889.,927.,y)*(1.-ease(936.,974.,y))
        W+=ease(54.,123.,z)*shelf*3.5
        V-=shelf*ease(65.,141.,z)*5.6
        # Leave the short nape almost vertical behind the ear, with a
        # straight lower cut. The locks above the temple carry a second
        # bend before meeting the hinge of the frame.
        nape=ease(71.,123.,a)*ease(5.,66.,-W)*(1.-ease(75.,122.,-W))*(1.-ease(795.,842.,y))
        W+=nape*(20.+8.*(1.-ease(736.,786.,y)))+lock*8.8
        V+=5.*ease(104.,133.,a)*(1.-ease(13.,28.,np.abs(W-16.)))*ease(781.,793.,V)*(1.-ease(795.,832.,V))
        V-=nape*(9.-5.*(1.-ease(735.,785.,y)))
        V-=ease(72.,114.,-W)*(1.-ease(724.,759.,y))*7.
        W-=8.*ease(89.,132.,-z)*ease(738.,803.,y)*(1.-ease(837.,934.,y))
        return np.where(hair[:,None],np.column_stack((U,V,W)),np.column_stack((X,Y,Z)))
    p=pos[ids].astype(float)/unit
    q=fit(p)
    A,B,C=[(fit(p+h)-fit(p-h))/.1 for h in np.eye(3)*.05]
    assert np.min(np.einsum('ij,ij->i',A,np.cross(B,C)))>.1
    n=normal[ids].astype(float)
    v=np.cross(B,C)*n[:,0,None]+np.cross(C,A)*n[:,1,None]+np.cross(A,B)*n[:,2,None]
    v/=np.maximum(np.linalg.norm(v,axis=1),1.e-8)[:,None]
    changed=np.any(p!=q,axis=1)
    normal[ids[changed]]=v[changed]
    morph[ids]=(fit(p+morph[ids]/unit)-q)*unit
    # A few long, thin triangles under the brim span both the shifted
    # temples and the unmoved forehead. Keep their projected signed area
    # positive by adjusting the least amount along its gradient.
    fringe=faces[(faces[:,0]>=1554)&(faces[:,0]<1965)].astype(int)-ids[0]
    ref=v[fringe].sum(axis=1)
    ref/=np.maximum(np.linalg.norm(ref,axis=1),1.e-8)[:,None]
    for _ in range(24):
        a,b,c=q[fringe].transpose((1,0,2))
        cross=np.cross(b-a,c-a)
        gap=np.maximum(1.,.30*np.linalg.norm(cross,axis=1))-np.einsum('ij,ij->i',ref,cross)
        bad=gap>1e-3
        if not bad.any():break
        grad=np.cross(np.stack([b-c,c-a,a-b],axis=1)[bad],ref[bad,None])
        step=1.2*gap[bad]/np.maximum((grad*grad).sum(axis=(1,2)),1.e-8)
        np.add.at(q,fringe[bad],step[:,None,None]*grad)
    pos[ids]=q*unit
    # Turn the ends of the temple pieces in under the hair, avoiding
    # the tiny black spike otherwise visible above the ear in profile.
    arm=np.arange(1965,2017)
    x,y,z=pos[arm].astype(float).T/unit
    fold=1.-ease(0.,39.,z)
    pos[arm,0]=(x-np.sign(x)*fold*4.)*unit
    pos[arm,1]=(y+fold*7.)*unit
    pos[arm,2]=(z+fold*13.)*unit
    rate=-(ease(0.,39.,z+.05)-ease(0.,39.,z-.05))/.1
    nx,ny,nz=normal[arm].astype(float).T
    nz=(nz+rate*(4.*np.sign(x)*nx-7.*ny))/(1.+13.*rate)
    b=np.column_stack((nx,ny,nz))
    normal[arm]=b/np.linalg.norm(b,axis=1)[:,None]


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
    assert len(faces)=={'boy':3846,'girl':4056,'glasses':3866,'ponytail':4228}[role]
    if role=='ponytail':pony401(attrs,faces,unit,morph)
    if role=='glasses':specs401(attrs,faces,unit,morph)
    result=faces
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
    print(role,len(faces))


if __name__ == '__main__':
    src,dst=map(Path,sys.argv[1:])
    assert src.resolve()!=dst.resolve()
    dst.mkdir(exist_ok=True,parents=True)
    for role in ('glasses','ponytail'):
        build(src,dst,role)
