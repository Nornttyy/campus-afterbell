"""Fit all four students from v403 (main 3b9b13ad). Requires NumPy and Node.
The input meshes use the indexed face/eye/hair islands of that release.
The fit is applied once. Use a separate input directory to rebuild:
python3 tools/sculpt-students404.py INPUT_MODELS dist/assets/models
node tools/bake-cast366.mjs
"""
from pathlib import Path
import hashlib,json,struct,sys,subprocess
import numpy as np

SOURCE = {
    'boy': '1289fcc6d9144687bbe5c234e56dbe6dc4aa5808e14320477a808c7072bfbe7a',
    'girl': 'a532efb5717980ee466150192554656018d3b6bc34426d704041061d9c0f049c',
    'glasses': '3bc273b036f756b6a944f679b1029afc706f04dd2756f1cd1c208bbace532ab4',
    'ponytail': '867f72cd718c5783e1bafb441a8fa7e085c0e0911df7c175320520df6d4439dc',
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


# Common metric uniform. The neutral surface is fitted once, independently
# of head/hair bounds. The bind matrices and animation tracks are per rig.
METRE = .001691


def uniforms():
    points,patches,influences,fold,regions=[],[],[],[],[]
    triangles=[]

    def vertex(x,y,z,pattern,joints,area,delta=(0.,0.,0.)):
        points.append((x,y,z))
        patches.append(pattern)
        influences.append(joints)
        fold.append(delta)
        regions.append(area)
        return len(points)-1

    def stitch(a,b,skip=()):
        assert len(a)==len(b)
        for k in range(len(a)):
            if k in skip:
                continue
            j=(k+1)%len(a)
            u,v,w,x=a[k],a[j],b[j],b[k]
            # Choose the shorter diagonal symmetrically on both sides.
            dist=lambda i,j:sum((c-d)**2 for c,d in zip(points[i],points[j]))
            if dist(u,w)<dist(v,x):
                triangles.extend(((u,v,w),(u,w,x)))
            else:
                triangles.extend(((u,v,x),(v,w,x)))

    def cap(loop,c):
        for i,j in zip(loop,loop[1:]+loop[:1]):
            triangles.append((i,j,c))

    def power(d,n):
        return np.sign(d)*abs(d)**n

    def trunk_bones(y,x):
        thigh=np.interp(y,[312,346,368,399,418],[.61,.54,.40,.07,0.])
        right=float(ease(-25.,25.,-x))
        a=float(ease(382.,467.,y))
        b=float(ease(446.,534.,y))
        c=float(ease(478.,545.,y))
        return {'Hips':(1.-a)*(1.-thigh),'Spine':(a-b)*(1.-thigh),
                'Spine1':b*(1.-c),'Spine2':b*c,
                'LeftUpLeg':thigh*(1.-right),'RightUpLeg':thigh*right}

    # y, half width, front, rear. The armholes are boundaries of this
    # same surface, not separate intersecting cones or shoulder caps.
    chest=[
        (319,112,62,-68),(342,115,91,-90),(362,121,114,-103),
        (383,125,126,-110),(413,126,130,-112),(459,122,125,-109),
        (510,115,106,-98),(549,109,91,-87),(582,101,78,-74),
        (608,91,63,-63),(625,71,48,-47),(633,50,28,-31)]
    torso=[]
    for row,(h,w,front,back) in enumerate(chest):
        loop=[]
        for i in range(16):
            if row in (7,8) and i in (4,12):
                loop.append(-1)
                continue
            angle=i*np.pi/8
            x=w*power(np.sin(angle),.87)
            z=(front+back)*.5+(front-back)*.5*power(np.cos(angle),.84)
            y=h-(6. if row==0 else 0.)*(1.-ease(0.,61.,abs(x)))
            if row==6 and i in (4,12):
                y+=18.
                x*=.94
            if row==6 and i%8 in (3,5):
                x,y,z=np.sign(x)*104.,521.,np.sign(z)*29.
            patch=(x,y-18.*ease(275.,350.,y)*(1.-ease(377.,557.,y)),z)
            waist=ease(310.,375.,y)*(1.-ease(386.,476.,y))
            delta=(7.*x/125.*waist,19.*waist,4.*z/130.*waist)
            bones=trunk_bones(y,x)
            if row in (6,7,8,9) and abs(i%8-4)<=1:
                arm=(.12,.29,.37,.18)[row-6]
                bones={k:v*(1.-arm) for k,v in bones.items()}
                bones[('Left' if x>0 else 'Right')+'Arm']=arm
            loop.append(vertex(x,y,z,patch,bones,'torso',delta))
        if row:
            stitch(torso[-1],loop,(3,4,11,12) if 7<=row<=9 else ())
        torso.append(loop)
    cap(torso[-1],vertex(0.,635.,0.,(0.,635.,0.),{'Spine2':1.},'torso'))
    crotch=vertex(0.,304.,0.,(0.,286.,0.),trunk_bones(304.,0.),'hips')

    # y, half width, toe, heel, pattern height. A level sole, rounded toe,
    # narrow ribbing, and extra shared loops bracketing each knee.
    pants=[
        (5,49,105,-48,0),(14,51,107,-50,10),(38,50,101,-48,32),
        (56,47,80,-47,51),(69,42,48,-43,76),(78,40,40,-41,92),
        (87,38,39,-38,112),(99,43,43,-40,122),(115,45,45,-41,132),
        (152,46,49,-37,151),(193,48,55,-36,189),(219,49,57,-35,211),
        (242,49,56,-39,234),(275,49,54,-45,261),(298,51,57,-54,282)]
    # y, x, z, width, depth, slant, pattern length. The rows rotate
    # from the armhole toward a horizontal cuff around the wrist.
    arms=[
        (548,134,1,19,43,31,147),(515,144,1,23,42,23,172),
        (490,151,0,26,40,13,197),(462,154,1,28,39,8,224),
        (435,157,4,30,36,6,257),(412,158,8,31,34,4,281),
        (392,157,10,28,30,3,303)]

    for side,name in ((1,'Left'),(-1,'Right')):
        previous=None
        for row,(y,w,front,back,py) in enumerate(pants):
            thigh=float(ease(156.,285.,y))
            support=.48*ease(174.,210.,y)*(1.-ease(222.,262.,y))
            foot=1.-ease(79.,126.,y)
            hip=.17*ease(266.,302.,y)
            joints={name+'Foot':foot,name+'Leg':(1.-thigh)*(1.-foot-support),
                    name+'KneeSupport':support,name+'UpLeg':thigh*(1.-support)-hip,'Hips':hip}
            leg=[]
            for i in range(10):
                a=(i-1)*np.pi/5.
                n=.70 if row<4 else .90
                x=side*(62.+w*power(np.sin(a),n)/np.sin(.4*np.pi)**n)
                z=(front+back)*.5+(front-back)*.5*power(np.cos(a),n)
                leg.append(vertex(x,y,z,(x,py,z),joints,'shoe' if row<6 else 'leg'))
            if row==0:
                cap(leg,vertex(side*62.,y,17.,(side*62.,0.,17.),{name+'Foot':1.},'shoe'))
            else:
                stitch(previous,leg)
            previous=leg
        hip=[torso[0][(side*i)%16] for i in range(9)]+[crotch]
        stitch(previous,hip)
        link=[(9,4),(9,5),(8,5),(7,5),(6,5),(6,4),(6,3),(7,3),(8,3),(9,3)]
        previous=[torso[row][(side*i)%16] for row,i in link]
        for row,(height,cx,cz,w,depth,rise,u) in enumerate(arms):
            sleeve=[]
            for i in range(10):
                a=i*np.pi/5.
                x=side*(cx+w*np.cos(a))
                # Ease the top edge of the deltoid into the neckline.
                if row==0:
                    x-=side*5.*ease(.45,1.,np.cos(a))
                y=height+rise*np.cos(a)
                z=cz-depth*np.sin(a)/np.sin(.4*np.pi)
                fore=1.-ease(446.,532.,height)
                turn=.47*(1.-ease(422.,490.,height))
                hand=.23*(1.-ease(389.,436.,height))
                joint={name+'Arm':1.-fore,name+'ForeArm':fore-turn-hand,
                       name+'ForeArmTwist':turn,name+'Hand':hand}
                patch=(side*u,y,z)
                sleeve.append(vertex(x,y,z,patch,joint,'sleeve'))
            stitch(previous,sleeve)
            previous=sleeve
        cap(previous,vertex(side*157.,392.,10.,(side*311.,392.,11.),joint,'sleeve'))
    return (np.asarray(points),np.asarray(patches),influences,np.asarray(fold),
            np.asarray(regions),np.asarray(triangles))


def surface(p,tri):
    """Consistent winding and angle weighted normals across the armholes,
    inseam and seam splits. Each undirected edge has just two neighbours."""
    from collections import defaultdict
    edges=defaultdict(list)
    assert np.min(tri)==0 and np.max(tri)==len(p)-1
    for n,t in enumerate(tri):
        for a,b in zip(t,np.roll(t,-1)):
            edges[min(a,b),max(a,b)].append((n,a<b))
    links=[[] for _ in tri]
    for (i,a),(j,b) in edges.values():
        links[i].append((j,a==b))
        links[j].append((i,a==b))
    flip={0:False}
    pending=[0]
    while pending:
        i=pending.pop()
        for j,rev in links[i]:
            if j in flip:
                assert flip[j]==(flip[i]^rev)
                continue
            flip[j]=flip[i]^rev
            pending.append(j)
    assert len(flip)==len(tri)
    odd=[i for i,bit in flip.items() if bit]
    tri[odd]=tri[odd,::-1]
    a,b,c=p[tri].transpose(1,0,2)
    if np.sum(a*np.cross(b,c))<0:
        tri=tri[:,::-1]
    def normalize(d):
        length=np.linalg.norm(d,axis=1)
        assert length.min()>1.e-7
        return d/length[:,None]
    a,b,c=p[tri].transpose(1,0,2)
    normals=normalize(np.cross(b-a,c-a))
    n=np.zeros_like(p)
    for i in range(3):
        a,b,c=p[np.roll(tri,-i,axis=1)].transpose(1,0,2)
        alpha=np.arccos(np.clip((normalize(b-a)*normalize(c-a)).sum(1),-1.,1.))
        np.add.at(n,tri[:,i],normals*alpha[:,None])
    return tri,normalize(n)


def dress(role,attrs,faces,unit,morph,rig):
    p,pattern,groups,delta,area,tri=uniforms()
    tri,n=surface(p,tri)
    # Each existing skeleton keeps its own shoulder, wrist and knee pivots.
    # Invert its neutral linear blend once, at build time, for the common
    # target surface. No runtime skin solve, per-character scale or new bones.
    names=[b['name'] for b in rig]
    matrices=np.array([b['pose'] for b in rig]).reshape(-1,4,4).transpose(0,2,1)
    joints=np.zeros((len(p),4),'u1')
    weight=np.zeros((len(p),4))
    for i,group in enumerate(groups):
        weights=sorted(((value,names.index(k)) for k,value in group.items() if value>1.e-7),reverse=True)
        assert 0<len(weights)<=4
        for k,(v,j) in enumerate(weights):
            weight[i,k]=v
            joints[i,k]=j
    assert np.max(abs(weight.sum(1)-1.))<.00001
    B=np.einsum('ij,ijkl->ikl',weight,matrices[joints])
    inverse=np.linalg.inv(B[:,:3,:3])
    q=np.einsum('ijk,ik->ij',inverse,p*METRE-B[:,:3,3,None].squeeze(-1))
    d=np.einsum('ijk,ik->ij',inverse,delta*METRE)
    normal=np.einsum('ijk,ij->ik',B[:,:3,:3],n)
    normal/=np.linalg.norm(normal,axis=1)[:,None]
    # Shoe bottoms are on the mesh's Y=0 plane. Preserve the authored
    # foot contact for each walk cycle, including the tiny stance lift.
    sole=p[:,1]==5.
    q[sole,1]=0.
    # Pack the continuous pattern in the original _GARMENT convention.
    patch=np.clip((pattern+[320.,0.,128.])/640.,0.,1.)
    value=np.ones(len(p))
    value-=.15*ease(266.,322.,p[:,1])*(1.-ease(332.,374.,p[:,1]))
    value-=.085*ease(79.,91.,p[:,1])*(1.-ease(91.,103.,p[:,1]))
    patch=np.rint(np.column_stack((patch,value))*65535.).astype('<u2')
    # The small common allowance applied by the loader follows pattern Y
    # and fades out before the sleeve. Avoid applying the legacy double fit.
    x,y,z=patch[:,:3].astype(float).T*(640./65535)-np.array([[320.],[0.],[128.]])
    allowance=.028*(1.-ease(120.,146.,np.abs(x)))*ease(302.,362.,y)*(1.-ease(422.,535.,y))
    q[:,[0,2]]/=(1.+allowance)[:,None]
    normal[:,[0,2]]*=(1.+allowance)[:,None]
    normal/=np.linalg.norm(normal,axis=1)[:,None]
    # Preserve the original atlas's seam inventory. Assign splits to whole
    # rows, in order across the pattern. All copies share position, normals,
    # skin weights, fold delta and UVs, including the back of both arms.
    garment=attrs['_GARMENT'][:,3]>0
    old=np.unique(faces[garment[faces].all(1)])
    splits=len(old)-len(np.unique(attrs['POSITION'][old],axis=0))
    available=np.flatnonzero(garment)
    assert len(p)+splits<=len(available)
    ids=available[:len(p)]
    indices=ids[tri]
    # Split at an atlas row boundary or, on vertical joins, at the
    # meridian. A copy is only used by triangles on one side of the cut.
    seam=[]
    candidates=np.lexsort((np.abs(pattern[:,0]),-pattern[:,1],(area=='shoe').astype(int)))
    for k in candidates:
        t,v=np.nonzero(tri==k)
        c=p[tri[t]].mean(axis=1)
        halves=c[:,1]>p[k,1]+1.e-8
        if halves.all() or not halves.any():
            halves=c[:,0]>p[k,0]
        if halves.all() or not halves.any():
            continue
        indices[t[halves],v[halves]]=available[len(p)+len(seam)]
        seam.append(k)
        if len(seam)==splits:
            break
    assert len(seam)==splits
    col=np.zeros_like(p)
    is_male=role in ('boy','glasses')
    col[:]=[.003,.24,.78]
    col[y>542.]=[.92,.91,.89]
    col[y<96.]=[.64,.007,.019] if is_male else [.012,.31,.23]
    col[y<13.]=[.92,.92,.90]
    if is_male:
        col[(np.abs(x)<74.)&(z>19.)&(y>342.)]=[.87,.86,.84]
    values={'POSITION':q,'NORMAL':normal,'_GARMENT':patch,'JOINTS_0':joints,
            'WEIGHTS_0':weight,'COLOR_0':col,'TEXCOORD_0':np.zeros((len(p),2))}
    # Clear legacy, unindexed garment vertices too: bounds must not retain
    # cavities or elbows from the previous body shape.
    for key,value in values.items():
        attrs[key][available]=value[0]
        attrs[key][ids]=value
        attrs[key][available[len(p):len(p)+splits]]=value[seam]
    morph[available]=0.
    morph[ids]=d
    morph[available[len(p):len(p)+splits]]=d[seam]
    retained=faces[~garment[faces].any(1)]
    return np.vstack((retained,indices)).astype('<u2')


def rounded_face(role,attrs,faces,unit,morph):
    """A continuous oval from the underside of the cheek to the chin.
    Use the same surface for the normal at each split and for the skin.
    Keep the individual eye rims, mouth openings and ears articulate."""
    start,skin_end,end={
        'boy':(25,927,1735),'girl':(25,926,1734),
        'glasses':(24,974,1554),'ponytail':(25,929,1706)
    }[role]
    width,depth,base,curve={
        'boy':(139.,130.,633.,2.12),
        'girl':(138.,130.,637.,2.15),
        'glasses':(141.,122.,632.,2.22),
        'ponytail':(142.,141.,636.,2.15)
    }[role]
    def contour(p):
        x,y,z=p.T
        w=np.abs(x)
        jaw=ease(628.,674.,y)*(1.-ease(695.,772.,y))
        front=ease(-7.,77.,z)
        edge=ease(43.,89.,w)*(1.-ease(98.,141.,w))
        side=ease(18.,67.,z)*edge
        corner=(1.-ease(707.,766.,y))*ease(640.,680.,y)*side
        lower=ease(636.,670.,y)*(1.-ease(677.,719.,y))
        # Give the chin a radius in both the frontal and sagittal planes.
        chin=(1.-ease(20.,82.,w))*lower*front
        if role=='ponytail':
            pad=ease(639.,699.,y)*(1.-ease(716.,788.,y))
            roll=ease(669.,719.,y)*(1.-ease(730.,782.,y))
            dx=.055*jaw*ease(-45.,6.,z)
            dy=-1.8*lower*front
            dz=front*(20.3*pad+8.*roll+2.4*lower)-6.1*corner
        elif role=='glasses':
            cheek=ease(674.,748.,y)*(1.-ease(749.,792.,y))
            dx=.032*jaw*ease(-57.,8.,z)
            dy=-2.5*lower*front
            dz=front*(13.6*cheek+2.1*lower)-3.2*front*jaw+5.*corner
        elif role=='boy':
            dx=.093*jaw*ease(-44.,18.,z)
            dy=-3.1*lower*front
            dz=front*3.2*jaw+8.8*corner-6.4*chin
        else:
            dx=.095*jaw*ease(-44.,18.,z)
            dy=-2.1*lower*front
            dz=front*3.4*jaw+6.8*corner-7.3*chin
        # Turn in the earlobes where they meet the cheek. This also
        # keeps the lower ear clear of the pillow when side-lying.
        arc=ease(134.,161.,w)*(1.-ease(721.,780.,y))
        roll={'boy':0.,'girl':0.,'glasses':10.5,'ponytail':5.8}[role]
        dx_ear=np.sign(x)*arc*roll
        delta_x=x*(1.+dx)-dx_ear
        delta_y=y+dy
        delta_z=z+dz
        # Distribute curvature from the ear to the chin without shortening
        # the front plane that carries the mouth, or stretching its corners.
        drop=np.clip((765.-delta_y)/(765.-base),0.,1.)
        fw=ease(-66.,-2.,z)
        f=ease(630.,674.,y)*(1.-ease(716.,765.,y))
        side=ease(27.,71.,w)*(1.-ease(124.,147.,w))
        guard=1.-ease(82.,109.,z)*(1.-ease(39.,66.,w))*ease(681.,705.,y)
        amount=f*fw*guard
        dz=delta_z-12.
        r=(np.abs(delta_x/width)**curve+np.abs(dz/(depth-12.))**curve+
           drop**2.4)**(1./curve)
        radial=(1./np.maximum(r,.82)-1.)*amount
        pad=ease(636.,664.,y)*(1.-ease(676.,725.,y))*fw*side
        out_x=delta_x*(1.+.62*side*radial)+np.sign(x)*pad*3.1
        out_z=delta_z+dz*radial*(.28+.47*side)
        # The neck flares into the earlobe more gradually than the front
        # of the cheek. Leave the mouth plane and its lip line intact.
        if role in ('ponytail','glasses'):
            strength=.048 if role=='ponytail' else .036
            fall=ease(662.,699.,y)*(1.-ease(700.,746.,y))
            out_x*=1.-strength*fall*ease(40.,95.,w)*(1.-ease(124.,149.,w))
        if role=='glasses':
            # Continue the convex chin underneath the smile.
            crown=ease(633.,666.,y)*(1.-ease(687.,714.,y))
            out_z+=3.6*front*crown*(1.-ease(20.,78.,w))
        if role=='girl':
            # A short chin with clean clearance behind the bob. Compress the
            # outer ears at export so the game never re-sculpts this edge.
            delta_y+=6.7*ease(619.,661.,y)*(1.-ease(700.,748.,y))*ease(-7.,62.,z)
            out_x-=np.sign(out_x)*np.maximum(0.,np.abs(out_x)-134.)*.74
        if role=='boy':
            delta_y+=6.8*ease(616.,665.,y)*(1.-ease(704.,757.,y))*ease(13.,81.,z)
            ear=ease(115.,141.,w)*(1.-ease(805.,822.,y))*(1.-ease(22.,52.,np.abs(z)))
            low=1.-ease(734.,771.,y)
            out_x-=np.sign(x)*ear*(3.+2.*low)
            delta_y+=ear*(.055*(y-760.)-5.*low)
            out_z+=ear*(6.1+.155*z+9.6*low)
        return np.column_stack((out_x,delta_y,out_z))
    warp(attrs,np.arange(start,end),unit,morph,contour)
    if role=='boy':
        warp(attrs,np.arange(2197,2251),unit,morph,contour)
    ids=np.arange(start,skin_end)
    xyz=attrs['POSITION'][ids].astype(float)/unit
    x,y,z=xyz.T
    w=np.abs(x)
    face=ease(615.,655.,y)*(1.-ease(728.,777.,y))
    side=ease(-83.,-1.,z)*(1.-ease(127.,146.,w))
    blend=.98*face*side
    slope=np.column_stack((
       np.sign(x)*(w/width)**(curve-1.)/width,
       -np.maximum(0.,(765.-y)/(765.-base))**1.52*2.52/(curve*(765.-base)),
       np.sign(z-12.)*(np.abs(z-12.)/(depth-12.))**(curve-1.)/(depth-12.)))
    slope/=np.maximum(1.e-8,np.linalg.norm(slope,axis=1))[:,None]
    skin=attrs['NORMAL'][ids].astype(float)
    normal=skin+(slope-skin)*blend[:,None]
    normal/=np.maximum(1.e-8,np.linalg.norm(normal,axis=1))[:,None]
    attrs['NORMAL'][ids[blend>0]]=normal[blend>0]


def soften_jaw(role,attrs,tri,unit,morph):
    """Spend the saved triangles on the long chords around the jaw. Each
    new point is shared by both incident triangles, including its blend
    weights and normal. No subdivision of the eyes, mouth, hair or ears."""
    lo,hi={'boy':(25,927),'girl':(25,926),'glasses':(24,974),'ponytail':(25,929)}[role]
    free=np.setdiff1d(np.arange(lo,hi),tri)
    p=attrs['POSITION'].astype(float)/unit
    n=attrs['NORMAL'].astype(float)
    jaw=tri[((tri>=lo)&(tri<hi)).all(1)]
    edges=np.sort(np.vstack((jaw[:,[0,1]],jaw[:,[1,2]],jaw[:,[2,0]])),axis=1)
    edges,count=np.unique(edges,return_counts=True,axis=0)
    slots=[]
    for i,j in edges[count==2]:
        u,v=p[i],p[j]
        mid=(u+v)*.5
        x,y,z=mid
        if not (650.<y<732. and min(u[1],v[1])>631. and max(u[1],v[1])<758.):
            continue
        if min(u[2],v[2])<-57. or max(abs(u[0]),abs(v[0]))>138.:
            continue
        if z>82. and y>695. and abs(x)<64.:
            continue
        if abs(x)<46. and z<75.:
            continue
        d=v-u
        # Midpoint of a cubic arc tangent to the two endpoint planes.
        lift=(n[j].dot(d)*n[j]-n[i].dot(d)*n[i])*.125
        direction=n[i]+n[j]
        length=np.linalg.norm(direction)
        if length<1.72:
            continue
        direction/=length
        rise=min(lift.dot(direction),.081*np.linalg.norm(d),4.25)
        if rise<.35:
            continue
        # Prefer long changes in elevation and arcs visible from the
        # front or either side, leaving broad flat planes low-poly.
        side=abs(x)>78. and abs(z-10.)<41.
        front=abs(x)<38. and z>65.
        score=rise*(1.+1.4*side+2.8*front)*(.46+min(abs(d[1])/30.,1.))
        slots.append((score,i,j,mid+rise*direction,direction))
    parts=tri.tolist()
    for k,(_,i,j,q,normal) in zip(free[:22],sorted(slots,reverse=True)):
        matches=0
        for h,t in enumerate(parts):
            if i not in t or j not in t:
                continue
            start=t.index(i)
            if t[(start+1)%3]!=j:
                start=t.index(j)
            a,b,c=t[start:]+t[:start]
            parts[h]=[a,int(k),c]
            parts.append([int(k),b,c])
            matches+=1
        assert matches==2
        for key in ['COLOR_0','TEXCOORD_0','WEIGHTS_0']:
            attrs[key][k]=(attrs[key][i]+attrs[key][j])*.5
        # The neck weight, when present, always follows the head weight.
        joint=attrs['JOINTS_0']
        assert joint[i,0]==joint[j,0] and not np.any(attrs['WEIGHTS_0'][k,2:])
        joint[k]=joint[i] if joint[i,1] else joint[j]
        attrs['POSITION'][k]=q*unit
        attrs['NORMAL'][k]=normal
        attrs['_GARMENT'][k]=0
        morph[k]=(morph[i]+morph[j])*.5
    return np.asarray(parts,dtype='<u2')


def retriangulate_cheeks(role,attrs,faces):
    """Remove inward folds without moving any vertex or its rig weights.

    With this fixed source topology, each pair is an interior diagonal
    between two skin faces. Cross the cheek instead of connecting the eye
    to the chin. The most pronounced fold was 135-527 under the glasses.
    Preserve face and vertex order, winding, UV islands and seam vertices.
    """
    diagonals={
        'boy':[(149,581),(158,698),(121,803),(392,653)],
        'girl':[(149,539),(148,849),(102,873),(160,393)],
        'glasses':[(135,527),(99,129),(428,669),(348,589)],
        'ponytail':[(115,151),(426,774),(92,885),(115,547)]
    }
    for a,b in diagonals[role]:
        # The two faces are oriented (a,b,c) and (b,a,d), up to cyclic order.
        def opposite(i,j):
            row,col=np.nonzero((faces==i)&(np.roll(faces,-1,axis=1)==j))
            assert len(row)==1
            return row[0],faces[row[0],(col[0]+2)%3]
        left,c=opposite(a,b)
        right,d=opposite(b,a)
        assert not ((faces==c).any(1)&(faces==d).any(1)).any()
        assert np.all(attrs['TEXCOORD_0'][[b,c,d]]==attrs['TEXCOORD_0'][a])
        patch=np.array([[c,a,d],[c,d,b]])
        xyz=attrs['POSITION'][patch]
        outward=np.cross(xyz[:,1]-xyz[:,0],xyz[:,2]-xyz[:,0])
        assert np.all(np.sum(outward[:,None,:]*attrs['NORMAL'][patch],axis=2)>0)
        faces[[left,right]]=patch



def spectacles(attrs,unit,morph):
    """Fit two circular rims and solid lenses in the same local planes.
    A separate back ring keeps its thickness at a grazing angle. Rebuild
    all five copies of the outline together, including the UV split."""
    position,normal=attrs['POSITION'],attrs['NORMAL']
    cosine,sine=np.cos(.353),np.sin(.353)
    for start,side in ((4328,-1.),(4426,1.)):
        axis=np.array([side*sine,0.,cosine])
        across=np.array([cosine,0.,-side*sine])
        up=np.array([0.,1.,0.])
        center=np.array([67.35*side,809.4,134.3])
        for offset,face in ((0,-1.),(49,1.)):
            first=start+offset
            pivot=center+face*axis*4.6
            position[first+16]=pivot*unit
            normal[first+16]=axis*face
            for k in range(16):
                angle=k*np.pi/8.
                radius=across*np.cos(angle)+up*np.sin(angle)
                for copy,r in ((0,49.7),(17,49.7),(33,55.1)):
                    index=first+copy+k
                    position[index]=(pivot+radius*r)*unit
                    # The edge is a separate primitive from the lens.
                    v=face*axis+radius*{0:.07,17:-.3,33:.48}[copy]
                    normal[index]=v/np.linalg.norm(v)
        assert not np.any(morph[start:start+98])

    def arms(p):
        x,y,z=p.T
        hinge=ease(30.,123.,z)
        temple=ease(82.,112.,np.abs(x))
        centre=800.5
        return np.column_stack((x,809.85+(y-centre)*(1.+temple*(.935-1.048*hinge)),
            z-hinge*(6.35+8.38*temple)))
    warp(attrs,np.arange(1965,2045),unit,morph,arms)


def glasses_head(attrs,unit,morph):
    def face(p):
        x,y,z=p.T
        w=np.abs(x)
        # The small eyes stay behind the inner lens planes. Keep the lip
        # welded to the white while fitting the temples and nasal bridge.
        eye=ease(52.,97.,z)*ease(718.,781.,y)*(1.-ease(822.,903.,y))
        lid=eye*ease(18.,46.,w)*(1.-ease(87.,115.,w))
        # Open the upper half of the ear. Turn the bottom of the outer
        # ear forward into the small rounded lobe next to the jaw.
        ear=ease(117.,145.,w)*(1.-ease(18.,62.,z))*ease(-87.,-45.,z)*(1.-ease(804.,839.,y))
        base=ear*(1.-ease(730.,762.,y))
        tip=ear*ease(757.,781.,y)
        jaw=ease(610.,650.,y)*(1.-ease(687.,735.,y))*ease(-16.,72.,z)
        neck=ease(593.,642.,y)*(1.-ease(656.,709.,y))*(1.-ease(-71.,35.,z))
        forward=ease(37.,108.,z)*ease(643.,707.,y)*(1.-ease(764.,838.,y))
        # Broader exposed lobe and a rounded base to the rear of the jaw.
        shell=ease(132.,164.,w)*(1.-ease(815.,864.,y))*ease(-74.,-31.,z)*(1.-ease(10.,41.,z))
        lobe=shell*(1.-ease(732.,793.,y))
        behind=(1.-ease(-52.,14.,z))*ease(624.,710.,y)
        taper=behind*ease(53.,98.,w)*(1.-ease(127.,155.,w))
        under=(1.-ease(-75.,-24.,z))*ease(582.,655.,y)*(1.-ease(688.,748.,y))
        neckWidth=ease(588.,631.,y)*(1.-ease(672.,753.,y))*(1.-ease(2.,75.,z))*(1.-ease(82.,148.,w))
        earRoll=(1.-ease(708.,765.,y))*ease(107.,144.,w)*ease(-48.,-14.,z)*(1.-ease(13.,52.,z))
        root=ease(110.,131.,w)*(1.-ease(132.,151.,w))*ease(-54.,-16.,z)*(1.-ease(25.,59.,z))*ease(664.,722.,y)*(1.-ease(741.,777.,y))
        earBase=ease(-88.,-49.,z)*(1.-ease(22.,56.,z))*ease(133.,161.,w)*(1.-ease(748.,798.,y))
        return np.column_stack((
            x*(1.+.216*neckWidth-.115*taper+.020*under)+np.sign(x)*(4.6*shell+10.7*lobe-6.3*earBase+6.25*earRoll+4.5*root+(2.+2.2*ease(753.,801.,y)-2.2*(1.-ease(714.,751.,y)))*ear-.25*(w-66.)*lid-1.5*jaw*ease(0.,34.,w)),
            y+eye*3.04-(.239*(y-802.4)+4.14*np.tanh((y-801.5)/7.1))*lid-6.5*jaw+2.7*tip-3.5*base-1.8*forward+1.7*earBase-6.1*ear,
            z-19.5*eye-6.75*ear+4.1*tip+3.6*base-4.75*ear*ease(-8.,11.,z)*ease(738.,757.,y)*(1.-ease(776.,800.,y))-5.2*jaw-1.45*forward+2.2*neck+5.1*taper+7.7*under))
    warp(attrs,np.arange(24,1554),unit,morph,face)

    def hair(p):
        x,y,z=p.T
        w=np.abs(x)
        temple=ease(125.,143.,w)
        low=ease(724.,766.,y)*(1.-ease(813.,898.,y))
        # A short, squared sideburn with a steep cut over the ear.
        side=ease(-65.,-22.,z)*(1.-ease(35.,110.,z))*temple
        arch=ease(-99.,-48.,z)*(1.-ease(-17.,19.,z))*temple
        sweep=ease(36.,65.,z)*(1.-ease(73.,102.,z))*temple
        nape=(1.-ease(-42.,-11.,z))*(1.-ease(734.,803.,y))
        brim=ease(44.,112.,z)*(1.-ease(891.,933.,y))
        back=1.-ease(-35.,42.,z)
        cap=back*(.42+.58*ease(-113.,-74.,z))*(1.-ease(918.,996.,y))
        hem=(1.-ease(733.,802.,y))*back
        return np.column_stack((
            x*(1.+.012*temple*low+.021*brim-.025*ease(106.,135.,w)*back-.118*cap+.062*hem*ease(54.,97.,w)+.082*ease(95.,128.,w)*back*(1.-ease(734.,847.,y))+.027*ease(847.,943.,y)),
            y+6.5*brim+2.8*side*low+2.4*nape+.74*arch*low-.62*low*side*arch-3.*low*arch*ease(-61.,-41.,z)*(1.-ease(-38.,-19.,z))-1.55*side*low*ease(-10.,30.,z)+hem*(14.55-9.45*ease(82.,116.,w)-6.40*ease(81.,96.,w)*(1.-ease(116.,130.,w)))+ease(893.,943.,y)*(1.-ease(943.,978.,y))*7.4,
            z+3.12*ease(763.,870.,y)*(1.-ease(-134.,-51.,z))-(7.45*side+5.1*arch)*low-7.5*sweep*(1.-ease(877.,958.,y))
              -1.74*nape*temple-3.1*hem*(1.-ease(-92.,-45.,z))+1.6*side*low*ease(-17.,-5.,z)-1.08*hem*ease(68.,117.,w)+.04*brim))
    warp(attrs,np.arange(1554,1965),unit,morph,hair)
    spectacles(attrs,unit,morph)


def pony_head(attrs,unit,morph):
    def face(p):
        x,y,z=p.T
        w=np.abs(x)
        eye=ease(49.,94.,z)*ease(725.,774.,y)*(1.-ease(871.,911.,y))
        outer=ease(80.,115.,w)
        # Round the cheek-side turn of the rim in all three dimensions.
        bend=np.exp(-((w-107.)/17.)**2-((y-823.)/19.)**2)*eye
        lip=eye*ease(826.,849.,y)*(1.-ease(875.,903.,y))*ease(139.,161.,z)
        dome=ease(24.,87.,z)*ease(732.,775.,y)*(1.-ease(873.,945.,y))
        rim=dome*ease(64.,93.,w)*(1.-ease(105.,131.,w))*(1.-ease(797.,826.,y))
        cheek=ease(607.,663.,y)*(1.-ease(701.,771.,y))*ease(4.,74.,z)
        chin=cheek*(1.-ease(681.,731.,y))
        ear=ease(121.,153.,w)*(1.-ease(37.,71.,z))*ease(-65.,-25.,z)*(1.-ease(823.,871.,y))
        mouth=ease(42.,94.,z)*ease(653.,702.,y)*(1.-ease(735.,775.,y))
        return np.column_stack((
           x+np.sign(x)*(8.05*ear-6.1*outer*eye-3.3*bend-1.86*rim+2.60*dome*ease(0.,13.,w)+.065*w*mouth*(1.-ease(63.,101.,w))+.02*w*cheek),
           y+1.3*chin-1.2*mouth-6.65*ear-4.55*bend+1.55*lip+5.36*dome+3.48*rim,
           z+2.1*bend-6.1*lip+7.15*dome+2.51*rim+eye*.024*(z-115.)+.2*chin-6.1*mouth+18.1*ear))
    warp(attrs,np.arange(25,1706),unit,morph,face)

    def hair(p):
        x,y,z=p.T
        w=np.abs(x)
        front=ease(27.,101.,z)*(1.-ease(903.,976.,y))
        temple=ease(103.,149.,w)*(1.-ease(891.,967.,y))
        root=temple*ease(-122.,-81.,z)*(1.-ease(36.,91.,z))
        # Keep an arc across the brow; the two side locks sweep in
        # opposite directions. Lift the short group above the near ear.
        high=front*ease(83.,121.,-x)*ease(103.,131.,z)*(1.-ease(137.,168.,-x))
        low=front*ease(17.,85.,x)
        rear=(1.-ease(-62.,23.,z))*ease(885.,953.,y)
        return np.column_stack((
            x*(1.-.027*front*ease(112.,156.,x)-.061*root)+11.2*rear,
            y+4.45*root*ease(752.,838.,y)+12.9*high+4.25*front*ease(11.,40.,w)*(1.-ease(45.,92.,w))
               -3.2*low*ease(95.,132.,z)*(1.-ease(878.,898.,y))-4.3*low*(1.-ease(761.,840.,y))-6.85*temple*(1.-ease(776.,839.,y))-21.6*rear+9.5*low*ease(885.,906.,y)+4.3*front*ease(129.,161.,z)+1.3*low*ease(131.,146.,z),
            z+2.0*low+.5*root*ease(12.,66.,z)-4.8*high))
    warp(attrs,np.arange(1706,2172),unit,morph,hair)

    def tail(p):
        x,y,z=p.T
        # Bring the bundle in toward its tie. A single linear shear
        # preserves the long, thin triangles along the underside.
        t=(y-822.)/176.
        return np.column_stack((
            x*.785+26.3*t,
            y-7.1-6.2*(1.-t),
            z+11.*t))
    warp(attrs,np.arange(2172,2346),unit,morph,tail)


def fit_student(role,attrs,faces,unit,morph):
    if role=='girl':
        # The inside edge should finish in front of the cheek. Keep the
        # return under the fringe and the outside silhouette independent.
        guide={
            1792:(-116.,673.,85.),1834:(116.,675.,85.),
            1841:(-130.,676.,88.),1866:(130.,678.,88.),
            2153:(-105.,794.,103.),1771:(105.,804.,104.),
            1793:(-100.,874.,98.),1920:(101.,863.,101.),
        }
        for i,target in guide.items():
            attrs['POSITION'][i]=np.asarray(target)*unit

    elif role=='glasses':
        glasses_head(attrs,unit,morph)
    elif role=='ponytail':
        pony_head(attrs,unit,morph)
    rounded_face(role,attrs,faces,unit,morph)


def build(src, dst, role, rig):
    name = f'student-{role}300.glb'
    buf = (src/name).read_bytes()
    if hashlib.sha256(buf).hexdigest() != SOURCE[role]:
        raise ValueError(f'{name} requires the v403 mesh as input')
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
    fit_student(role,attrs,faces,unit,morph)
    fitted=dress(role,attrs,faces,unit,morph,rig)
    fitted=soften_jaw(role,attrs,fitted,unit,morph)
    retriangulate_cheeks(role,attrs,fitted)
    # Head, hair, hands, eyes, collar and lenses keep their original IDs.
    assert len(fitted)<=len(faces)
    faces[:len(fitted)]=fitted
    prim.setdefault('extras',{})['uniform404']=True
    prim['extras']['fittedFace']=True
    index=scene['accessors'][prim['indices']]
    index.update(count=fitted.size,min=[int(fitted.min())],max=[int(fitted.max())])
    faces=fitted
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
        raise ValueError('Supply separate v403 input and output directories')
    dst.mkdir(exist_ok=True,parents=True)
    root=Path(__file__).resolve().parents[1]
    args=['node','--import','./qa/required-models.mjs',
          'tools/uniform-frames404.mjs',str(src.resolve())]
    rigs=json.loads(subprocess.check_output(args,cwd=root))
    for role in SOURCE:
        build(src,dst,role,rigs[role])
