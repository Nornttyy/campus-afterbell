"""Refit the four v399 school meshes. Run with numpy on a separate copy:
python3 tools/sculpt-students400.py INPUT_MODELS dist/assets/models
node tools/bake-cast366.mjs
"""
from pathlib import Path
import json,struct,sys
import numpy as np

def ease(a,b,t):
    t=np.clip((t-a)/(b-a),0.,1.)
    return t*t*(3-2*t)


def boy400(attrs,faces,unit,morph):
    """Shape the occiput, jaw and ear without changing the swept fringe."""
    pos,n=attrs['POSITION'],attrs['NORMAL']
    ids=np.r_[25:1735,2197:2251]
    p=pos[ids].astype('f8')/unit
    def fit(q):
        x,y,z=q.T
        a=np.abs(x)
        ear=ease(123,153,a)*(1.-ease(799,829,y))*(1.-ease(34,67,np.abs(z)))
        # Keep the lobe under the helix instead of extending it towards the jaw.
        X=x+np.sign(x)*ear*(.205*(y-771)-1.)
        Y=y+ear*(9.+.054*(y-767))
        Z=z+ear*(.57*(y-773)+.041*z)
        jaw=ease(631,680,y)*(1.-ease(696,731,y))
        lower=ease(627,665,y)*(1.-ease(683,724,y))
        brow=ease(761,787,y)*(1-ease(836,884,y))*ease(68,98,z)
        front=ease(-32,72,z)
        X-=x*(.054*jaw*ease(32,102,a)+.03*lower)*front
        Y+=front*(6.*jaw+1.7*lower)+brow*(2.2-4.4*ease(21,104,a))
        Z+=front*(2.5*jaw-4.8*lower)
        # Follow the back of the neck under the hairline.
        Z+=ease(43,103,-z)*(1.-ease(715,764,y))*4.5
        return np.stack([X,Y,Z],axis=1)
    J=np.stack([(fit(p+h)-fit(p-h))/.1 for h in np.eye(3)*.05],axis=2)
    assert np.min(np.linalg.det(J))>.22
    v=np.einsum('nji,nj->ni',np.linalg.inv(J),n[ids])
    v/=np.maximum(1.e-9,np.linalg.norm(v,axis=1))[:,None]
    q=fit(p)
    changed=np.any(p!=q,axis=1)
    pos[ids[changed]]=q[changed]*unit
    n[ids[changed]]=v[changed]
    morph[ids]=(fit(p+morph[ids]/unit)-q)*unit

    # Nine latitude rings, from the hidden inner hem to the cap. Drop
    # the top corner and roll the lower rear inwards, behind the earlobe.
    start=1735
    ids=slice(start,start+326)
    points=pos[ids].astype('f8')/unit
    cap=points[:324].reshape(9,36,3)
    x,y,z=cap.transpose(2,0,1)
    col=np.minimum(np.arange(36),36-np.arange(36))[None,:]
    depth=np.array([98.,128.,147.6,162.5,163.5,154.,135.,105.,67.])[:,None]
    width=np.array([.928,.887,.944,1.002,1.006,.986,.94,.89,.85])[:,None]
    rear=ease(12.,17.,col)
    band=ease(12.,15.,col)
    z+=rear*(np.abs(z[:,18:19])-depth)
    x*=1.+band*(width-1.)
    y+=band*np.array([2.,5.,11.,6.,1.,-2.,-3.,-3.5,-.5])[:,None]
    # Make each side join the crown in an arc visible from behind.
    x*=1.-ease(5,11,col)*(1.-ease(12,16,col))*np.array([0,.018,.008,0.,0.,.027,.084,.128,.158])[:,None]
    y-=ease(5,11,col)*(1.-ease(12,17,col))*np.array([0,0,0,0,0,5.,8.,6.,2.])[:,None]
    # Leave a small straight ledge behind the ear.
    for sign in (-1,1):
        y[:3,sign*14]+=np.array([0.,4.,3.])
        y[:2,sign*9]+=9.
        y[:2,sign*10]+=9.
        z[1:3,sign*14]+=np.array([7.,4.])
        x[1:3,sign*14]-=sign*np.array([8.,4.])
    pos[ids]=points*unit
    tri=faces[(faces[:,0]>=start)&(faces[:,0]<2197)].astype(int)-start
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

    attrs['NORMAL'][ids]=normals



def girl400(attrs,faces,unit,morph):
    """Round the lower face and give the bob a narrow shelf over the cheeks."""
    def warp(ids,shape):
        ids=np.asarray(ids)
        pos=attrs['POSITION']
        normals=attrs['NORMAL']
        old=pos[ids].astype(float)/unit
        target=shape(old)
        # Carry the high/low mouth poses and their split vertices together.
        # Use the local Jacobian to preserve the smooth shading at the jaw.
        J=np.stack([(shape(old+h)-shape(old-h))/.1 for h in np.eye(3)*.05],axis=2)
        assert np.min(np.linalg.det(J))>.22
        N=np.einsum('nji,nj->ni',np.linalg.inv(J),normals[ids])
        N/=np.maximum(np.linalg.norm(N,axis=1),1e-9)[:,None]
        change=np.any(old!=target,axis=1)
        pos[ids[change]]=target[change]*unit
        normals[ids[change]]=N[change]
        morph[ids]=(shape(old+morph[ids]/unit)-target)*unit
    def lower_face(xyz):
        x,y,z=xyz.T
        a=np.abs(x)
        front=ease(8.,67.,z)
        jaw=ease(629.,663.,y)*(1.-ease(679.,763.,y))*front
        chin=ease(626.,651.,y)*(1.-ease(669.,720.,y))*front
        corner=ease(24.,89.,a)
        # Blend the central pad gently into the wider jaw. Keep a rounded
        # corner below the outside of each eye, no V below the mouth.
        X=x*(1.+jaw*(.108-.155*corner)+.034*chin)
        Y=y+chin*(8.1+2.3*corner)+5.2*jaw*corner
        Z=z+chin*(1.7+4.6*corner)+2.5*jaw*corner
        return np.column_stack((X,Y,Z))
    def bob(xyz):
        x,y,z=xyz.T
        a=np.abs(x)
        panel=ease(79.,130.,a)
        tip=ease(67.,104.,a)*(1.-ease(698.,786.,y))
        arc=panel*ease(675.,774.,y)*(1.-ease(792.,882.,y))
        brim=ease(45.,119.,z)*ease(832.,878.,y)*(1.-ease(885.,955.,y))
        temple=panel*ease(822.,869.,y)*(1.-ease(880.,932.,y))
        # Straight fringe over two panels that widen near the ears and
        # turn back at the ends, opening a small gap beside the lower jaw.
        X=x+np.sign(x)*(arc*5.1+tip*6.8-temple*1.5)-x*.003*brim
        X+=np.sign(x)*brim*1.05*(1.-ease(14.,42.,a))
        lip=ease(18.,76.,z)*(1.-ease(108.,137.,a))
        Y=y-tip*(1.+7.*ease(15.,74.,z)+20.*lip)+2.1*brim
        Z=z-tip*9.-brim*1.0
        return np.column_stack((X,Y,Z))
    warp(np.arange(25,1734),lower_face)
    warp(np.unique(faces[(faces[:,0]>=1734)&(faces[:,0]<2185)]),bob)


def peers400(role,attrs,faces,unit,morph):
    """Refit the undercut and the lower face in head space. The fringe
    and the sides use a single field across all split normal vertices."""
    if role not in ('ponytail','glasses'):
        return
    pony=role=='ponytail'
    lo,end=(1706,2346) if pony else (1554,1965)
    ids=np.arange(25 if pony else 24,end)
    hair=ids>=lo
    tied=(ids>=2172)&pony
    def fit(points):
        x,y,z=points.T
        a=np.abs(x)
        side=ease(83.,136.,a)
        front=ease(0.,86.,z)
        jaw=ease(627.,668.,y)*(1.-ease(691.,756.,y))
        chin=ease(626.,658.,y)*(1.-ease(675.,715.,y))
        ear=ease(126.,157.,a)*(1.-ease(797.,824.,y))*(1.-ease(25.,57.,np.abs(z)))
        corner=ease(27.,100.,a)
        if pony:
            # Keep volume through the cheekbone, then turn in below the
            # corners of the mouth. The ear is visible behind a thin lock.
            X=x*(1.+.047*jaw*corner-.096*chin*corner+.034*ear)
            Y=y+(5.*jaw-3.5*chin+6.*corner*jaw)*front+ear*(.05*(y-767.)+5.)
            Z=z+(3.*jaw-7.*chin)*front+ear*(.24*z-1.+.19*(760.-y))
            # Broaden the eye opening with the eyelid, without shifting its centre.
            eye=ease(727.,761.,y)*(1.-ease(855.,893.,y))*ease(50.,91.,z)*ease(0.,17.,a)
            X+=np.sign(x)*.118*(a-63.)*eye
            Y-=.006*(y-807.)*eye
            Z+=eye*ease(114.,140.,z)*3.5
        else:
            # The side of the jaw falls away from the lower edge of
            # the spectacles. Shorten the chin without moving the lenses.
            X=x*(1.-.046*jaw*corner-.037*chin*corner+.025*ear)
            Y=y+front*(4.*jaw*corner-4.*chin)+ear*(.22*(y-765.)-5.)
            Z=z-front*(4.4*jaw+13.*chin)+ear*(.19*z+7.+.27*(770.-y))
        # Roll the lower lobe inward on both sides. Preserve width at the
        # upper ear, and leave clearance for the pillow in the sleeping pose.
        X-=x*.049*ear*(1.-ease(737.,779.,y))
        flank=side*ease(2.,56.,z)*(1.-ease(794.,863.,y))
        rear=ease(33.,119.,-z)
        shelf=ease(30.,92.,z)*ease(813.,869.,y)*(1.-ease(886.,956.,y))
        if pony:
            # Lift the fan clear of the upper lids, leaving its outer
            # corners a little lower. Spread the crown into the fringe.
            shoulder=ease(856.,923.,y)*(1.-ease(935.,982.,y))
            wing=ease(88.,127.,z)
            U=x*(1.+.068*shelf*(.53+.47*wing)+.047*shoulder-.013*flank)
            V=y+shelf*(12.-5.4*side+7.*side*(1.-wing))+shoulder*5.-2.*flank
            W=z+shelf*wing*(9.-11.*side)+7.*shoulder*front+flank*6.
            # Round off the bent tail tip. Keep the top of the tie fixed.
            free=ease(115.,183.,-z)
            curl=free*(1.-ease(835.,946.,y))
            U=np.where(tied,x*(1.+.12*free)-4.*curl,U)
            V=np.where(tied,y+8.*curl,V)
            W=np.where(tied,z+8.*curl-5.*free,W)
        else:
            # Convex nape above the collar and a short rounded temple
            # between ear and frame. Curl the lower rear in toward the neck.
            tuck=rear*(1.-ease(709.,815.,y))
            arch=rear*ease(729.,810.,y)*(1.-ease(837.,935.,y))
            U=x*(1.-.046*tuck+.045*shelf+.024*arch)
            V=y-4.*tuck+2.*shelf-1.*flank
            W=z+14.*tuck-4.*arch-1.*flank+3.*shelf
        return np.where(hair[:,None],np.column_stack((U,V,W)),np.column_stack((X,Y,Z)))
    pos,norm=attrs['POSITION'],attrs['NORMAL']
    p=pos[ids].astype(float)/unit
    q=fit(p)
    A,B,C=[(fit(p+h)-fit(p-h))/.1 for h in np.eye(3)*.05]
    assert np.min(np.einsum('ij,ij->i',A,np.cross(B,C)))>.12
    n=norm[ids].astype(float)
    v=np.cross(B,C)*n[:,0,None]+np.cross(C,A)*n[:,1,None]+np.cross(A,B)*n[:,2,None]
    v/=np.maximum(np.linalg.norm(v,axis=1),1.e-8)[:,None]
    changed=np.any(p!=q,axis=1)
    norm[ids[changed]]=v[changed]
    pos[ids[changed]]=q[changed]*unit
    morph[ids]=(fit(p+morph[ids]/unit)-q)*unit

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
    if role=="boy":boy400(attrs,faces,unit,morph)
    if role=="girl":girl400(attrs,faces,unit,morph)
    if role in ("glasses","ponytail"):peers400(role,attrs,faces,unit,morph)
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
    for role in ('boy','girl','glasses','ponytail'):
        build(src,dst,role)
