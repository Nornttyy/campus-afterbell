"""Refit two student meshes from v401 (main 78d2fbd7). Run with NumPy.
The input meshes use the indexed face/eye/hair islands of that release.
The fit is applied once. Use a separate input directory to rebuild:
python3 tools/sculpt-students402.py INPUT_MODELS dist/assets/models
node tools/bake-cast366.mjs
"""
from pathlib import Path
import hashlib,json,struct,sys
import numpy as np

SOURCE = {
    'glasses': 'dce07158ecd68acf49ee43cde704633a95b7cafc162f246872e43e951429b54e',
    'ponytail': 'f40b5d8aae169a08efeda45418fa20de07798c6bf9b498cd4c804b461dd2f78f',
}


def ease(a,b,t):
    t=np.clip((t-a)/(b-a),0.,1.)
    return t*t*(3-2*t)


def round_eye_contours(attrs,faces,unit,morph):
    """Reallocate some of the dense inner sclera fan to the eye corners.
    Split skin and white along the same boundary in both jacket poses.
    Each new edge is paid for by dropping an inner fan edge."""
    pos=attrs['POSITION']
    normal=attrs['NORMAL']
    p=pos.astype(float)/unit
    live=set(np.unique(faces))
    spare_skin=iter(sorted(set(range(25,929))-live))
    spare_eye=iter(sorted(set(range(929,1612))-live))
    skin={tuple(p[k]):k for k in live if 25<=k<929}
    rim={k:skin[tuple(p[k])] for k in live if 929<=k<1612 and tuple(p[k]) in skin}
    white=(faces[:,0]>=929)&(faces[:,0]<1612)
    extra=[]
    drop=set()
    for side in (-1,1):
        where=np.flatnonzero(white & (side*p[faces[:,0],0]>0))
        edges={}
        for index in where:
            tri=faces[index]
            for i,j in zip(tri,np.roll(tri,-1)):
                if i in rim and j in rim and (p[i,1]+p[j,1])<1618.:
                    edges[(i,j)]=np.linalg.norm(p[i]-p[j])
        cuts=sorted(edges,key=edges.get,reverse=True)[:5]
        # The lateral edge at the end of the rolled lid is especially
        # visible in profile. Carry the bend through the cheek-side join.
        outer=(1107,945) if side>0 else (977,1132)
        cuts.append(outer)
        # The middle of the white has redundant points around the old
        # painted pupil. Collapse short interior edges, respecting splits
        # in the source normals. Never alter an edge touching the rim.
        coords,link,count=np.unique(p[faces[where].ravel()],axis=0,return_inverse=True,return_counts=True)
        link=link.reshape(-1,3)
        splits=np.array([len(np.unique(faces[where][link==i])) for i in range(len(coords))])
        options=[]
        for i,j in np.unique(np.stack([link.ravel(),np.roll(link,-1,axis=1).ravel()],axis=1),axis=0):
            if count[i]<4 or count[j]<3 or splits[i]>1: continue
            if min(coords[i,2],coords[j,2])<132.: continue
            options.append((np.linalg.norm(coords[i]-coords[j]),i,j))
        used=set()
        remaining=len(cuts)
        for _,i,j in sorted(options):
            if i in used or j in used:continue
            lo=np.any(link==i,axis=1)
            hi=np.any(link==j,axis=1)
            if np.sum(lo&hi)!=2:continue
            ring=set(link[lo].ravel())&set(link[hi].ravel())
            if len(ring)!=4:continue
            keep=where[lo&~hi]
            candidate=faces[keep].copy()
            target=faces[where][link==j][0]
            candidate[link[lo&~hi]==i]=target
            a,b,c=p[candidate].transpose(1,0,2)
            d=np.cross(b-a,c-a)
            area=np.linalg.norm(d,axis=1)
            dot=np.einsum('ij,ij->i',d,normal[candidate].sum(1))
            if np.any(dot<area*.75+.01):continue
            used.update(link[lo].ravel())
            faces[keep]=candidate
            drop.update(where[lo&hi])
            remaining-=1
            if not remaining:break
        assert remaining==0,(side,remaining)
        for i,j in cuts:
            a,b=rim[i],rim[j]
            q=(p[i]+p[j])*.5
            v=q[:2]-[side*63.,807.]
            d=np.linalg.norm(v)
            # Approximate the sagitta of the missing elliptical arc.
            step=np.dot(p[i,:2]-p[j,:2],p[i,:2]-p[j,:2])/(8.*d)
            step*=.85 if abs(q[0])>65. else .63
            if (i,j)==outer:
                # The continuous temple fit below bends this edge.
                step=0.
            q[:2]+=step*v/d
            q[2]+=step*(.31-.37*side*v[0]/d)
            for l,r,new in ((i,j,next(spare_eye)),(b,a,next(spare_skin))):
                ids=np.where(np.any(faces==l,axis=1)&np.any(faces==r,axis=1))[0]
                assert len(ids)==1
                row=ids[0]
                tri=faces[row]
                third=next(k for k in tri if k!=l and k!=r)
                assert list(np.roll(tri,-np.where(tri==l)[0][0]))==[l,r,third]
                for attr in attrs.values():attr[new]=attr[l]
                pos[new]=q*unit
                n=normal[l]+normal[r]
                normal[new]=n/np.linalg.norm(n)
                attrs['COLOR_0'][new]=.5*(attrs['COLOR_0'][l]+attrs['COLOR_0'][r])
                morph[new]=.5*(morph[l]+morph[r])
                faces[row]=[l,new,third]
                extra.append([new,r,third])
    assert len(drop)==len(extra)
    faces[sorted(drop)]=extra


def settle_brows(attrs,faces,unit):
    """Maintain a positive projected area above the rolled eyelid.
    Only move brow skin. The welded white border stays anchored."""
    pos=attrs['POSITION']
    p=pos.astype(float)/unit
    tri=faces[(faces[:,0]>=25)&(faces[:,0]<929)]
    tri=tri[(np.min(p[tri,1],axis=1)>823.)&(np.min(p[tri,2],axis=1)>63.)]
    ref=attrs['NORMAL'][tri].sum(1)
    ref/=np.linalg.norm(ref,axis=1)[:,None]
    rim=set(map(tuple,p[929:1612]))
    free=np.array([tuple(q) not in rim for q in p[:929]])
    for _ in range(12):
        a,b,c=p[tri].transpose(1,0,2)
        area=np.cross(b-a,c-a)
        gap=.016+.09*np.linalg.norm(area,axis=1)-np.einsum('ij,ij->i',area,ref)
        bad=gap>1.e-4
        if not bad.any():break
        grad=np.cross(np.stack((b-c,c-a,a-b),axis=1)[bad],ref[bad,None])
        grad*=free[tri[bad],None]
        delta=gap[bad]*1.18/np.maximum((grad*grad).sum((1,2)),1.e-8)
        np.add.at(p,tri[bad],delta[:,None,None]*grad)
    assert not bad.any()
    assert abs(p-pos/unit).max()<.35
    pos[:929]=p[:929]*unit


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


def pony402(attrs,faces,unit,morph):
    # Tint only the forward roll on the upper eyelid. The pigment follows
    # the actual skin edge, including when the pupil is not visible.
    x,y,z=attrs['POSITION'][25:929].astype(float).T/unit
    ny=attrs['NORMAL'][25:929,1]
    roll=ease(817.,837.,y)*(1.-ease(851.,863.,y))*ease(75.,108.,z)
    underside=roll*ease(-.10,-.31,ny)*ease(.565,.705,attrs["COLOR_0"][25:929,0])
    pigment=attrs['COLOR_0'][25:929,:3]
    pigment*=1.-underside[:,None]*[.35,.58,.55]
    pigment+=roll[:,None]*ease(.22,.41,ny)[:,None]*[.07,.043,.028]
    round_eye_contours(attrs,faces,unit,morph)
    def face(points):
        x,y,z=points.T
        a=np.abs(x)
        # Carry the lower lip and the front of the chin together. The
        # slope falls to zero before the collar and at the back of the jaw.
        front=ease(-5.,98.,z)
        chin=ease(607.,669.,y)*(1.-ease(725.,764.,y))
        lip=ease(666.,711.,y)*(1.-ease(733.,762.,y))
        cheek=ease(52.,98.,a)*ease(614.,688.,y)*(1.-ease(718.,763.,y))
        eye=ease(710.,762.,y)*(1.-ease(872.,945.,y))*ease(31.,92.,z)
        ear=ease(121.,152.,a)*(1.-ease(806.,856.,y))*(1.-ease(30.,82.,abs(z)))
        # A broad chin turns under the cheeks gradually, with the outer
        # cheek width unchanged at eye level and at the neck seam.
        jaw=ease(617.,668.,y)*(1.-ease(683.,727.,y))*ease(5.,75.,z)
        X=x*(1.+.218*jaw+.039*ear+.095*cheek+.036*lip*front*(1.-ease(45.,104.,a))-.008*eye)
        Y=y+front*(5.5*chin+1.7*lip)+11.3*eye+ear*(15.8+.143*(y-776.))
        Z=z+front*(-10.*chin-6.7*lip)+eye*(z-100.)*.196+6.3*ear
        # Keep the jaw line turning below the ear when viewed head on.
        corner=ease(655.,692.,Y)*(1.-ease(710.,752.,Y))*ease(61.,109.,abs(X))
        X*=1.-.068*corner
        Y+=2.5*corner
        # Ease the outside corners of the ear but retain its width at mid-height.
        lobe=ease(135.,178.,abs(X))*(1.-ease(33.,68.,abs(Z)))
        X*=1.-.055*lobe*ease(12.,42.,abs(Y-784.))
        Y+=lobe*(.065*(783.-Y)-1.)
        # Tuck the front edge of the ear into the gap behind the pointed lock.
        roll=ease(135.,171.,abs(X))*(1.-ease(40.,75.,abs(Z)))*ease(718.,761.,Y)*(1.-ease(810.,847.,Y))
        Z+=roll*(2.6-3.8*ease(753.,805.,Y))
        # Lift the centre of the lid. Turn the outer corner back down
        # around the ball, carrying the adjacent temple and sclera with it.
        arch=ease(775.,831.,y)*(1.-ease(860.,915.,y))*ease(52.,96.,z)
        turn=(a/112.)**5.6
        X-=np.sign(x)*arch*turn*2.15
        Y+=arch*(6.35-1.35*ease(63.,98.,a)-16.*ease(95.,116.,a))
        # Carry lid, eye and temple through one rounded corner.
        lateral=ease(75.,97.,a)*(1.-ease(110.,132.,a))*ease(61.,91.,z)
        X+=np.sign(x)*1.1*lateral*ease(787.,825.,y)*(1.-ease(827.,843.,y))
        Z+=arch*(1.8-2.*ease(77.,101.,a))
        return np.column_stack((X,Y,Z))
    def cap(points):
        x,y,z=points.T
        front=ease(44.,135.,z)
        skirt=1.-ease(890.,951.,y)
        temple=ease(-6.,54.,z)*(1.-ease(89.,153.,z))
        lock=temple*(1.-ease(783.,889.,y))
        # Raise the crown toward the tie, leaving the front lip just
        # above the brows and sweeping the lock inward over the temple.
        X=x*(1.-.027*front*skirt+.008*temple+.012*ease(912.,966.,y))
        Y=y+14.1*ease(870.,968.,y)+6.4*ease(123.,169.,z)*skirt+12.*lock
        Z=z+11.75*temple*skirt-4.1*front*skirt-3.*ease(902.,960.,y)
        lead=ease(42.,110.,z)*ease(759.,873.,y)*(1.-ease(890.,965.,y))*ease(29.,138.,-x)
        Y+=3.5*lead+7.9*skirt*ease(46.,110.,-x)*ease(110.,145.,z)
        Z+=7.*lead+6.*lock
        # A continuous slope across the outer and middle bangs.
        arch=ease(115.,142.,z)*(1.-ease(146.,167.,z))*ease(860.,886.,y)*(1.-ease(900.,960.,y))
        Y+=4.*arch
        # Ease the outer fringe into the side plane above the ear.
        X*=1.-.018*ease(880.,927.,y)*(1.-ease(938.,976.,y))*ease(45.,116.,z)
        # A soft dome behind the swept edge, visible even at eye level.
        Y+=9.7*ease(902.,976.,y)
        # Trim the short lip behind the ear.
        behind=ease(76.,126.,abs(x))*(1.-ease(760.,819.,y))*ease(35.,66.,-z)
        Z+=15.*behind
        Y-=2.4*behind
        X*=1.-.068*behind
        # Ease the nape inward behind the upper ear, keeping the bottom
        # edge closer to level when viewed from the back.
        nape=ease(60.,117.,abs(x))*ease(32.,82.,-z)*(1.-ease(747.,841.,y))
        Z-=8.1*nape
        Y-=2.*nape
        # Ease the edge behind the forehead into the crown.
        top=ease(877.,943.,y)*(1.-ease(952.,985.,y))
        X*=1.-.048*top
        Z-=7.*top*ease(65.,141.,z)
        return np.column_stack((X,Y,Z))
    def tail(points):
        x,y,z=points.T
        # Pull the free end down behind the head, curving back toward
        # the nape. Leave the tied base inside the crown on both sides.
        end=ease(962.,848.,y)*ease(124.,181.,-z)
        tip=ease(858.,845.,y)*ease(198.,222.,-z)
        X=x*(.85-.442*end)+2.+.041*(y-899.)+5.*end
        Y=y+4.-41.*end+5.*tip
        lift=ease(100.,173.,-z)
        Z=z-1.-.102*(y-885.)-16.*lift+3.5*end-11.*tip
        curl=ease(898.,840.,Y)*ease(180.,223.,-z)
        Z-=8.4*curl
        # Lift the outer arc, then return the tip to a small flick.
        outer=ease(158.,226.,-z)
        Y+=outer*(4.5*ease(887.,956.,y)+3.*curl)
        Z+=outer*(5.*ease(941.,884.,y)-6.*ease(885.,849.,y))
        return np.column_stack((X,Y,Z))
    warp(attrs,np.arange(25,1706),unit,morph,face)
    settle_brows(attrs,faces,unit)
    warp(attrs,np.arange(1706,2172),unit,morph,cap)
    warp(attrs,np.arange(2172,2346),unit,morph,tail)


def specs402(attrs,faces,unit,morph):
    def face(points):
        x,y,z=points.T
        a=np.abs(x)
        ear=ease(111.,147.,a)*(1.-ease(791.,835.,y))*(1.-ease(31.,76.,abs(z)))
        chin=ease(600.,665.,y)*(1.-ease(681.,747.,y))
        back=(1.-ease(-36.,63.,z))*ease(607.,669.,y)*(1.-ease(686.,758.,y))
        cheek=ease(587.,659.,y)*(1.-ease(684.,756.,y))
        lip=ease(667.,712.,y)*(1.-ease(747.,774.,y))*ease(73.,101.,z)
        X=x*(1.+.085*cheek-.04*back+.063*ear)
        Y=y-4.8*chin-1.5*back+ear*(.008*(y-779.)-1.2)-6.*lip
        Z=z-4.*back+5.*ease(25.,81.,z)*chin+1.65*lip
        Z+=ear*(.17*z-4.85+5.*(1.-ease(724.,779.,y)))
        socket=ease(721.,775.,y)*(1.-ease(830.,886.,y))*ease(38.,98.,z)
        Z-=7.5*socket
        Y-=2.6*socket+2.5*lip
        # Ease the back of the jaw down to the collar. Preserve the
        # base of the neck and avoid pushing it through the nape.
        neck=ease(638.,663.,y)*(1.-ease(661.,701.,y))*(1.-ease(-48.,-9.,z))
        Z-=26.*neck
        # Keep the upper lip in front of the chin. Round the transition
        # under the cheek and into the neck.
        jaw=ease(622.,663.,y)*(1.-ease(680.,725.,y))*ease(36.,83.,z)
        Z-=7.2*jaw
        Y+=2.6*jaw
        Z+=2.55*lip
        # Flatten the outer rim slightly and broaden the join to the jaw.
        lobule=ear*ease(142.,163.,a)*ease(797.,749.,y)
        Z+=5.*lobule
        Y+=4.4*lobule
        # Round the angled lobe under the temple. The lower half turns
        # toward the nape, with a slight return at its tip.
        lobe=ease(132.,158.,abs(X))*(1.-ease(32.,60.,abs(Z)))*(1.-ease(767.,802.,Y))
        Z+=lobe*(-9.1+4.5*ease(743.,725.,Y))
        Y+=lobe*(3.2*ease(765.,722.,Y)+.05*(Z+6.))
        Y-=3.45*ease(42.,86.,z)*ease(628.,680.,y)*(1.-ease(685.,735.,y))
        Z+=3.*ease(45.,95.,z)*ease(615.,677.,y)*(1.-ease(697.,749.,y))
        return np.column_stack((X,Y,Z))
    def cap(points):
        x,y,z=points.T
        a=abs(x)
        # Keep the fringe over the temple in profile. Leave a recess
        # for the frame arm above the flat bottom edge of the side lock.
        brim=ease(96.,168.,z)*ease(821.,851.,y)*(1.-ease(891.,966.,y))
        lock=ease(2.,32.,z)*(1.-ease(55.,114.,z))*(1.-ease(774.,860.,y))
        nape=ease(63.,125.,a)*ease(7.,33.,-z)*(1.-ease(52.,83.,-z))*(1.-ease(724.,799.,y))
        X=x*(1.-.018*ease(857.,933.,y)+.018*lock+.055*nape)
        Y=y-2.2*ease(908.,973.,y)+10.4*brim+2.*lock-.4*nape
        Y+=6.*ease(833.,857.,y)*(1.-ease(859.,915.,y))*(1.-ease(95.,125.,z))*ease(2.,58.,z)
        Z=z-19.*brim-10.*lock-4.*nape-1.*ease(62.,149.,-z)*ease(773.,818.,y)*(1.-ease(848.,925.,y))
        # Ease the angular high point of the rear crown.
        Z-=ease(49.,117.,-z)*ease(842.,909.,y)*(1.-ease(917.,968.,y))*7.
        Z-=11.*ease(868.,934.,y)*(1.-ease(935.,976.,y))*ease(33.,107.,z)
        Z+=6.*ease(844.,889.,y)*(1.-ease(895.,940.,y))*ease(75.,132.,-z)
        arch=ease(-69.,-39.,z)*(1.-ease(1.,28.,z))*ease(733.,776.,y)*(1.-ease(790.,835.,y))
        Z-=6.7*arch
        Z+=.121*lock*(z-41.)
        # Across the facing and the corner of the cut keep one continuous
        # lower edge. This leaves the hairline above the arm of the frame.
        roll=ease(69.,102.,z)*(1.-ease(122.,148.,z))*ease(815.,853.,y)*(1.-ease(871.,927.,y))
        Y+=11.7*roll
        Z+=3.*brim
        Y+=1.4*lock*(1.-ease(771.,821.,y))
        Z+=1.5*lock
        # Make the side fringe flow toward the hairline behind the ear.
        Z+=3.5*ease(48.,108.,-z)*ease(754.,816.,y)*(1.-ease(834.,908.,y))
        # Short elevated shelf above the hinge, ending before the outer rim.
        Y+=12.*ease(-71.,-19.,z)*(1.-ease(27.,110.,z))*ease(839.,856.,y)*(1.-ease(872.,916.,y))
        return np.column_stack((X,Y,Z))
    def rims(points):
        x,y,z=points.T
        # Wrap the outer ends of the two frames toward the temples.
        Z=z+(8.7-15.7*ease(14.,119.,abs(x)))*ease(21.,137.,z)
        arm=ease(100.,127.,abs(x))*ease(-6.,45.,z)*(1.-ease(110.,140.,z))
        hinge=ease(111.,122.,abs(x))*ease(58.,115.,z)
        return np.column_stack((x,y+arm*(1.5+.08*(y-804.))+hinge*(1.75+.70*(y-805.)),Z))
    warp(attrs,np.arange(24,1554),unit,morph,face)
    warp(attrs,np.arange(1554,1965),unit,morph,cap)
    warp(attrs,np.r_[1965:2045,4328:4524],unit,morph,rims)


def build(src, dst, role):
    name = f'student-{role}300.glb'
    buf = (src/name).read_bytes()
    if hashlib.sha256(buf).hexdigest() != SOURCE[role]:
        raise ValueError(f'{name} requires the v401 mesh as input')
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
    if role=='ponytail':pony402(attrs,faces,unit,morph)
    if role=='glasses':specs402(attrs,faces,unit,morph)
    # The eye fan reuses the existing vertex and triangle budget. Preserve
    # byte offsets, skeleton, other mesh primitives and animation clips.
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
        raise ValueError('Supply separate v401 input and output directories')
    dst.mkdir(exist_ok=True,parents=True)
    for role in ('glasses','ponytail'):
        build(src,dst,role)
