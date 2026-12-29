"""Refit the four v398 school meshes. Run with numpy on a separate copy:
python3 tools/sculpt-students399.py INPUT_MODELS dist/assets/models
node tools/bake-cast366.mjs
"""
from pathlib import Path
import json,struct,sys
import numpy as np

def ease(a,b,t):
    t=np.clip((t-a)/(b-a),0.,1.)
    return t*t*(3-2*t)


def cheeks399(role,attrs,unit,morph):
    # The whites, teeth and mouth have split colour vertices on the face.
    # Transform the whole region together in the unposed coordinate system.
    # Stop before the neck, which is shared with the uniform.
    stop={'boy':1735,'girl':1734,'glasses':1554,'ponytail':1706}[role]
    # The three teeth are a separate material island beyond the hair.
    ids=np.arange(24 if role=='glasses' else 25,stop)
    if role=='boy':ids=np.r_[ids,2197:2251]
    p=attrs['POSITION'][ids].astype(float)/unit
    n=attrs['NORMAL'][ids].astype(float)
    def fit(xyz):
        x,y,z=xyz.T
        a=np.abs(x)
        jaw=ease(627,676,y)*(1-ease(694,780,y))
        low=ease(625,669,y)*(1-ease(678,719,y))
        front=ease(4,79,z)
        edge=ease(26,100,a)
        ear=ease(122,153,a)*(1-ease(797,826,y))*(1-ease(25,54,np.abs(z)))
        X,Y,Z=x.copy(),y.copy(),z.copy()
        if role=='boy':
            # Lengthen the cheek between the temple and the corner
            # of the mouth, keep a short chin and a flatter profile.
            X*=1-.032*jaw*edge
            Y-=front*(6.7*jaw+2.4*low)
            Z+=front*(2.4*jaw+4.9*low)
            Y+=ear*(.035*(y-770)-.5)
            Z+=ear*(.30*z+4.+.27*(780.-y))
            X+=np.sign(x)*ear*2
            # Carry the outer eye edge with the cheek. The welded rim, lid
            # and white must be transformed by exactly the same field.
            eyeZone=ease(734,766,y)*(1.-ease(847,883,y))*ease(65.,98.,z)*ease(0,18,a)
            X+=np.sign(x)*(a-64.)*.097*eyeZone
            Y+=(y-805.)*.066*eyeZone
            Z+=4.5*ease(108.,142.,z)*eyeZone
            skull=ease(854,932,y)
            Y+=skull*8.
            X*=1-.024*skull
            Z+=skull*2.
        elif role=='girl':
            # A continuous curve from the cheek to the flat chin.
            X*=1+(-.078*edge*jaw+.012*low)*front
            Y+=front*(-2.6*low+4.*jaw*edge)
            Z+=front*(7.*low+4.5*jaw)
        elif role=='ponytail':
            X*=1+.073*edge*jaw
            Y+=front*(3.7*low-3.6*jaw*edge)
            Z+=front*(6.6*low+2.*jaw)
            Y+=ear*(.12*(y-769)-4.)
            Z+=ear*2.
        else:
            X*=1+.044*jaw*edge
            Y+=front*(5.*low-4.*jaw*edge)
            Z+=front*(9.*low+2.5*jaw)
            Y+=ear*(.06*(y-770)-3.)
        return np.stack((X,Y,Z),axis=1)
    # Carry normals through the inverse transpose and transport morphs
    # as displacements. Never recalculate across hard material boundaries.
    # Two very thin fans run from the lip corner to the left cheek.
    # They inherited the normal under the teeth, leaving a diagonal line.
    if role=='boy':
        for i in (434,654):
            n[i-25]=[-.158,-.22,.963]
    q=fit(p)
    J=np.stack([(fit(p+h)-fit(p-h))/.1 for h in np.eye(3)*.05],axis=2)
    assert np.min(np.linalg.det(J))>.23
    normals=np.einsum('nji,nj->ni',np.linalg.inv(J),n)
    normals/=np.maximum(1.e-8,np.linalg.norm(normals,axis=1))[:,None]
    change=np.any(p!=q,axis=1)
    attrs['POSITION'][ids[change]]=q[change]*unit
    attrs['NORMAL'][ids[change]]=normals[change]
    morph[ids]=(fit(p+morph[ids]/unit)-q)*unit


def quiff399(attrs,faces,unit):
    # A shallow plane on top, volume behind the ear, and an angular
    # cut in front of it. Rows run front to back around a continuous cap.
    pos=attrs['POSITION']
    start=1735
    ids=slice(start,start+326)
    points=pos[ids].astype(float)/unit
    cap=points[:324].reshape(9,36,3)
    x,y,z=cap.transpose(2,0,1)
    col=np.minimum(np.arange(36),36-np.arange(36))[None,:]
    row=np.arange(9)[:,None]
    back=ease(9,16,col)
    y+=ease(796,917,y)*7.5
    z-=back*(5.+10.*ease(832,934,y))
    y+=back*(4.+13.*ease(834,943,y))
    y+=ease(7,12,col)*(1-ease(12,16,col))*ease(860,954,y)*17.
    x*=1.-.018*ease(821,950,y)
    y-=ease(942,1000,y)*(1.-ease(6,10,col))*5.
    # Raise the sides of the hairline, leave the lower edge gently bowed.
    y+=((1.-ease(1,4,row))*ease(0,5,col)*(1.-ease(6,8,col)))*9.
    for k,heights in enumerate([
        (965,966,967,969,970,971,969),
        (970,971,972,973,975,976,975),
        (982,982,981,980,980,980,979),
        (990,989,988,987,986,985,984)],start=5):
        y[k,:7]=heights
        y[k,-6:]=heights[:0:-1]
    z[4:6]-=(1-ease(3.,7.,col))*np.array([[2.],[4.]])
    # Taper the sideburn toward a squared-off end, leaving the outer ear free.
    for s in (-1,1):
        x[3,s*7]+=s*2.2
        x[3,s*6]+=s*1.9
        z[:4,s*7]+=np.array([0,1,0,0])
        z[:4,s*8]+=np.array([1,4,3,0])
        z[:3,s*9]-=np.array([0,2,1])
        y[:3,s*9]-=np.array([15,16,8])
        y[:3,s*10]-=np.array([15,16,9])
        y[:2,s*11]-=3.
        y[:2,s*13]-=5.
    # Continue the upper arc from the rear wall into the forward blade.
    # Control the height by depth rather than by ring number near the crown.
    limit=992.-.00094*(z-12.)**2-.0013*x*x
    y[7:]=.22*y[7:]+.78*limit[7:]
    y[6,:5]=[970.,970.,970.,969.,968.]
    y[6,-4:]=y[6,1:5][::-1]
    y[:3]-=(1.-ease(4,7,col))*np.array([[9.],[9.],[5.]])
    y[3:4]-=(1.-ease(4,7,col))*2.
    # Squarer nape, still leaving the ear opening free.
    z[1:4]-=ease(12.,18.,col)*np.array([[13.],[9.],[3.]])
    # Fullness behind the ears; the brow underside rises from the temple.
    y[1:3,14:23]-=np.array([[7.],[5.]])
    y[3,:4]-=3.
    y[3,-3:]-=3.
    y[4,:4]-=5.
    y[4,-3:]-=5.
    y[6:8,:3]+=1.5
    y[6:8,-2:]+=1.5
    y[2:5,14:23]-=5.
    # Rake the front edge back at the forehead, then ease toward the ear.
    for sign in (-1,1):
        z[1:4,sign*7]-=[2.,0.,0.]
        z[1:4,sign*8]-=[1.,0.,0.]
        z[1:4,sign*9]+=[1.,1.,0.]
    # Smooth the ridge where the first sweep meets the crown.
    y[7,:4]-=[3.5,3.3,3.,2.]
    y[7,-3:]-=[2.,3.,3.3]
    y[8,:4]-=1.
    y[8,-3:]-=1.
    points[-1,1]=992.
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


def bob399(attrs,faces,unit,morph):
    """Block out the bob as a level overhanging fringe, full temples
    and short side panels turning back under the cheekbone."""
    pos,n=attrs['POSITION'],attrs['NORMAL']
    idx=np.unique(faces[(faces[:,0]>=1734)&(faces[:,0]<2185)])
    assert len(idx)==195
    p=pos.astype('f8')/unit
    def ramp(a,b,v):
        t=np.clip((v-a)/(b-a),0.,1.)
        return t*t*(3.-2.*t)
    x,y,z=p[idx].T
    # The high crown falls off into a round shoulder over each temple.
    # Keep the clip socket and the internal scalp in their bind positions.
    outer=ramp(66.,116.,np.abs(x))
    shoulder=outer*ramp(800.,879.,y)*(1.-ramp(887.,961.,y))
    width=shoulder*(.101+.041*ramp(36.,110.,z))
    tip=outer*(1.-ramp(682.,762.,y))
    p[idx,0]=x*(1.+width)+np.sign(x)*tip*(6.+5.*ramp(12.,77.,z))
    p[idx,2]=z+tip*ramp(28.,75.,z)*5.5
    p[idx,1]=y+tip*(6.+3.*(x<0))
    # A nearly straight edge over both eyebrows. The two thin folds
    # on the underside must stay just behind the fringe at grazing angles.
    for i in (1842,1855,1857,1858,1859,1873,1875,2032,2059,2060,2097,2098,2099,2136):
        a=abs(p[i,0])
        p[i,1]=879.6+.014*a
    p[1876,1]=876.
    p[1853,1]=867.
    # Narrow the centre opening without welding the tips into the brow.
    for i,v in ((1800,-10.),(1803,11.),(1842,14.),(1859,-13.),
                (1860,-8.),(1915,-8.3),(2038,11.5),(1861,1.)):
        p[i,0]=v
    # Tuck the right temple behind the leading corner of the fringe.
    p[1920]=[116.,862.,104.]
    p[1876,0]-=7.5
    p[1853,0]+=4.5
    p[2144,0]=135.
    p[2159,0]=-144.
    p[2058,0]+=1.65
    # Pull the cheek-side edge back so there is a sliver of light by the jaw.
    edge=ramp(32.,100.,p[idx,2])*(1.-ramp(746.,851.,p[idx,1]))*ramp(75.,123.,np.abs(p[idx,0]))
    p[idx,2]-=edge*13.
    pos[idx]=p[idx]*unit
    # Refit the soft normals, preserving the roll under the overhang.
    cut=faces[(faces[:,0]>=1734)&(faces[:,0]<2185)]
    a,b,c=p[cut].transpose(1,0,2)
    geom=np.cross(b-a,c-a)
    geom/=np.linalg.norm(geom,axis=1)[:,None]
    avg=np.zeros_like(p)
    for col in cut.T:np.add.at(avg,col,geom)
    avg=avg[idx]/np.linalg.norm(avg[idx],axis=1)[:,None]
    final=.68*n[idx]+.32*avg
    n[idx]=final/np.linalg.norm(final,axis=1)[:,None]
    n[1860]=[-.43,-.12,.894]
    n[1860]/=np.linalg.norm(n[1860])


def peers399(role,attrs,faces,unit,morph):
    """Fit the two school cuts in bind space. Keep the front edge, temple
    and rear as one surface, with a separate ponytail held at the elastic."""
    if role not in ('ponytail','glasses'):
        return
    pony=role=='ponytail'
    lo,end=(1706,2346) if pony else (1554,1965)
    part=np.arange(lo,end)
    tail=(part>=2172)&pony
    p,n=attrs['POSITION'],attrs['NORMAL']
    q=p[part].astype('f8')/unit
    def rise(a,b,v):
        f=np.clip((v-a)/(b-a),0.,1.)
        return f*f*(3.-2.*f)
    def shape(points):
        x,y,z=points.T
        a=np.abs(x)
        rear=rise(20.,95.,-z)
        side=rise(90.,135.,a)
        fringe=rise(26.,86.,z)*rise(834.,876.,y)
        temple=side*rise(9.,55.,z)*(1.-rise(788.,877.,y))
        if pony:
            # Fan the bang ends over the forehead. Keep their roots together.
            fan=fringe*(1.-rise(882.,960.,y))
            root=rise(861.,968.,y)
            fringe_side=rise(60.,105.,a)
            X=x*(1.113+.024*rise(690.,901.,y)-.035*rise(910.,964.,y))
            Y=y+6.*root-4.*fan+fringe_side*fan+22.*temple
            Z=z+fan*5.+8.*temple-2.*rear
            # Lift the tie above the crown and turn out the tapered free end.
            free=rise(98.,175.,-z)
            end_curl=free*(1.-rise(812.,869.,y))
            X=np.where(tail,x*(1.+.09*free)+4.*free-8.*end_curl,X)
            # Keep the peak at the original standing height.
            Y=np.where(tail,y+(13.+4.*free)*(1.-rise(868.,993.,y))+6.*end_curl,Y)
            Z=np.where(tail,z-9.*free-7.*end_curl,Z)
        else:
            # A short round school cut with a low, square shelf over the
            # spectacles. Preserve clearance at both temples and the bridge.
            dome=rise(856.,971.,y)
            fan=fringe*(1.-rise(876.,946.,y))
            width=rise(43.,104.,a)
            X=x*(1.+.059*fan+.043*side*rise(788.,888.,y)-.060*dome)
            Y=y+1.*dome+3.*fan*width+5.*rear*(1.-rise(726.,847.,y))-6.*temple
            Z=z+fan*(4.+3.*width)+4.*temple+rear*3.
        return np.column_stack((X,Y,Z))
    # Inverse transpose for each authored normal preserves the original
    # hard edges at the undercut and soft curvature across the crown.
    basis=np.eye(3)*.10
    A,B,C=[shape(q+h)-shape(q-h) for h in basis]
    N=n[part].astype('f8')
    v=np.cross(B,C)*N[:,0,None]+np.cross(C,A)*N[:,1,None]+np.cross(A,B)*N[:,2,None]
    p[part]=shape(q)*unit
    n[part]=v/np.maximum(np.linalg.norm(v,axis=1)[:,None],1e-9)
    if pony:
        # Keep the inner temple folds inside the outer lip after the
        # shared runtime fit. Leave clearance under the left fringe.
        p[[1842,1854],0]+=[2.*unit,-2.*unit]
        p[2141,1]+=2.3*unit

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
    cheeks399(role,attrs,unit,morph)
    if role=='boy':quiff399(attrs,faces,unit)
    elif role=='girl':bob399(attrs,faces,unit,morph)
    else:peers399(role,attrs,faces,unit,morph)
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
