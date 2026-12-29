"""Refit the four v397 school meshes. Run with numpy on a separate copy:
python3 tools/sculpt-students398.py INPUT_MODELS dist/assets/models
node tools/bake-cast366.mjs
"""
from pathlib import Path
import json,struct,sys
import numpy as np

def swept_hair(attrs,unit,faces):
    start=1735
    pos=attrs['POSITION']
    ids=slice(start,start+326)
    points=pos[ids].astype(float)/unit
    cap=points[:324].reshape(9,36,3)
    # Bring the point below the crown. Flatten the underside more than
    # the root to avoid a hooked overhang. Keep the ear cutout intact.
    x,y,z=cap.transpose(2,0,1)
    front=ease(91.,186.,z)
    tip=ease(905.,954.,y)
    y-=front*(23.+8.*tip)*ease(879.,912.,y)
    z+=front*(6.+3.*ease(954.,989.,y))
    y[6]-=ease(104.,161.,z[6])*4.
    # Keep each upper ray monotone. A point without support behind it
    # leaves an inverted-looking dimple when seen from a desk above.
    for row,line in enumerate([
        [902,902,903,905,906],
        [908,908,909,910,911],
        [913,913,914,914,916],
        [925,925,927,932,937],
        [945,945,946,949,953],
        [963,963,962,961,960],
        [966,966,966,967,966]]):
        y[row,:5]=line
        y[row,-4:]=line[:0:-1]
    # Spread the three ink tips over the swept surface rather than
    # hiding them behind its leading edge in downward views.
    chart=attrs['_GARMENT'][start:start+324].reshape(9,36,4)
    chart[5,:,1]-=1600
    chart[6,:,1]-=1250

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

def ease(a,b,t):
    t=np.clip((t-a)/(b-a),0.,1.)
    return t*t*(3-2*t)


def edge398(attrs,body,unit):
    """Retile the outer skin around the two 53 x 50 eyelid openings."""
    # Four old fan centres were inside the new openings. Move the upper
    # three to the brow and the fourth to the cheek, on the same paraboloid
    # as the outside roll. They remain part of the original face island.
    p,n,c=(attrs[k] for k in ('POSITION','NORMAL','COLOR_0'))
    for i,y in ((357,863.),(802,863.),(607,863.),(606,746.)):
        x=p[i,0]/unit
        z=129.2-.0025*x*x-.00075*(y-804.)**2
        p[i]=np.array([x,y,z])*unit
        normal=np.array([.005*x,.002*(y-804.),1.])
        n[i]=normal/np.linalg.norm(normal)
        c[i]=[.80,.448,.251]
    # Remap concave fan triangles by the original ordered triples; no
    # dependence on where the new eyelid vertices land in vacant slots.
    patch={tuple(a):b for a,b in [
        ([526, 222, 218],[218, 526, 827]),
        ([230, 325, 331],[31, 230, 734]),
        ([234, 493, 337],[234, 493, 494]),
        ([337, 803, 774],[774, 337, 713]),
        ([325, 31, 331],[230, 31, 709]),
        ([802, 335, 493],[802, 335, 492]),
        ([493, 335, 492],[492, 493, 802]),
        ([493, 494, 336],[494, 336, 234]),
        ([493, 336, 591],[336, 591, 234]),
        ([493, 591, 592],[591, 592, 234]),
        ([493, 592, 337],[234, 592, 593]),
        ([337, 592, 593],[593, 337, 234]),
        ([337, 713, 714],[713, 714, 774]),
        ([337, 714, 715],[714, 715, 774]),
        ([337, 715, 338],[715, 338, 774]),
        ([337, 338, 803],[338, 803, 774]),
        ([325, 230, 734],[734, 325, 31]),
        ([223, 827, 522],[223, 827, 607]),
        ([222, 526, 827],[827, 222, 218]),
        ([522, 827, 607],[607, 522, 223]),
        ([519, 375, 616],[357, 616, 615]),
        ([519, 616, 615],[615, 519, 357]),
        ([519, 357, 735],[357, 735, 375]),
        ([519, 735, 375],[357, 375, 616]),
        ([357, 522, 377],[357, 522, 521]),
        ([522, 378, 523],[523, 522, 607]),
        ([522, 521, 377],[521, 377, 357]),
        ([522, 607, 618],[607, 618, 617]),
        ([522, 618, 617],[607, 617, 378]),
        ([522, 617, 378],[607, 378, 523]),
        ([607, 526, 380],[607, 526, 837]),
        ([526, 837, 380],[837, 380, 607]),
        ([31, 709, 331],[709, 331, 230]),
    ]}
    assert len(set(map(tuple,body)) & patch.keys())==len(patch)
    return [patch.get(tuple(t),t) for t in body.tolist()]

def lid_borders(at,faces,unit):
    p,uv,c=(at[k] for k in ('POSITION','TEXCOORD_0','COLOR_0'))
    # Remove the old asymmetrically sampled rolled lid and dome. Preserve
    # the outer boundary connected to the forehead and temples.
    old=np.min([np.linalg.norm(c-c[i],axis=1) for i in [46,47,48]],axis=0)<.0001
    old[926:]=False
    old[:25]=False
    change=np.any(old[faces],axis=1)|(uv[faces[:,0],1]>.5)
    band=faces[change]
    skin={tuple(p[i]):int(i) for i in np.unique(faces) if 25<=i<926}
    edges=set()
    for a,b,d in band.tolist():
        for i,j in ((a,b),(b,d),(d,a)):
            i=skin.get(tuple(p[i]),i)
            j=skin.get(tuple(p[j]),j)
            if (j,i) in edges:edges.remove((j,i))
            else:edges.add((i,j))
    assert len(dict(edges))==len(edges)
    loops=[]
    while edges:
        e=dict(edges)
        first=min(e)
        ring=[first]
        while True:
            i=ring[-1]
            j=e[i]
            edges.remove((i,j))
            if j==first:break
            ring.append(j)
        loops.append(ring)
    # Ignore duplicated pigment splits at the old pupil.
    return faces[~change],loops

def orbital(attrs,unit,faces,morph):
    # Rebuild each dome with matching samples around the entire rim.
    # The old pupil was an independent set of co-located vertices.
    # Pupil ink is evaluated by the game, so one dome is sufficient.
    p,n,c,uv=(attrs[k] for k in ('POSITION','NORMAL','COLOR_0','TEXCOORD_0'))
    body,borders=lid_borders(attrs,faces,unit)
    borders=[ring for ring in borders if max(ring)<926]
    assert sorted(map(len,borders))==[36,37]
    skin=iter(sorted(set(range(25,926))-set(body.flatten())))
    sclera=iter(range(926,1651))
    tris=edge398(attrs,body,unit)
    head=attrs['JOINTS_0'][1000].copy()
    # Preserve rigid attachment and unmodified expression targets.
    def place(i,q,N,tint,white=False):
        p[i]=np.array(q)*unit
        n[i]=N/np.linalg.norm(N)
        c[i]=tint
        uv[i]=[1,int(white)]
        attrs['JOINTS_0'][i]=head
        attrs['WEIGHTS_0'][i]=[1,0,0,0]
        attrs['_GARMENT'][i]=0
        morph[i]=0
        return i
    tau=2.*np.pi
    for outer in borders:
        side=np.sign(p[outer[0],0])
        def theta(i):
            x,y,z=p[i]/unit
            return np.arctan2((y-804.)/41.,(x-side*62.)/47.)%tau
        outer=sorted(outer,key=theta)
        def xyz(a,rx,ry,d):
            dx,dy=np.cos(a),np.sin(a)
            x,y=side*62.+rx*dx,804.+ry*dy
            z=129.2-.0025*x*x-.00075*(y-804.)**2
            return np.array([x,y,z+d])
        # Cheek boundary. Keep a little space for the lower lid as it
        # rolls out of the cheek, and the bridge between the two eyes.
        arc=[theta(i) for i in outer]
        if arc[0]>tau-arc[-1]:
            arc=[arc[-1]-tau]+arc[:-1]
            outer=outer[-1:]+outer[:-1]
        for i,a in zip(outer,arc):
            q=xyz(a,53.,50.,0.)
            place(i,q,[q[0]*.005,.10*np.sin(a),1.],[.80,.448,.251])
        count=32
        angles=np.arange(count)*tau/count
        shell=[[] for j in range(4)]
        lid=[[] for j in range(4)]
        for a in angles:
            u,v=np.cos(a),np.sin(a)
            w=ease(-.23,.96,v)
            # A sloping root and a spherical front surface that keeps the
            # white projecting beyond the skin even in direct profile.
            for ring,r in enumerate([1.,.855,.61,.32]):
                tall=1.-r*r
                q=xyz(a,46.5*r,41.*r,3.+27.*tall+w*1.6*r*r)
                shell[ring].append(place(next(sclera),q,[q[0]*.005+1.16*r*u,1.30*r*v,1.],[.92,.87,.842],True))
            # Underside, rolled edge, crest and return to the skin.
            rows=[
              (0.,0.,0.,-2.5,[.71,.386,.206]),
              (-.45*w,.3-4.2*w,.60+10.*w,-.25,[.786,.434,.242]),
              (1.25,1.1+.35*w,1.25+8.25*w,.41,[.858,.502,.287]),
              (3.2,4.8,.8+2.5*w,.34,[.792,.435,.235])]
            for j,(dx,dy,offset,k,tint) in enumerate(rows):
                q=xyz(a,46.5+dx,41.+dy,3.+1.6*w+offset)
                tilt=k if j<2 else k*(.12+.88*w)
                idx=place(next(skin),q,[q[0]*.005+u*tilt,v*tilt,1.],tint)
                lid[j].append(idx)
        def strip(outside,inside):
            for j in range(count):
                k=(j+1)%count
                a,b,d,e=outside[j],outside[k],inside[j],inside[k]
                tris.extend([[a,b,e],[a,e,d]])
        for k in range(3):
            strip(shell[k],shell[k+1])
            strip(lid[k+1],lid[k])
        pole=place(next(sclera),xyz(0,0,0,30.),[side*.31,0,1.],[.92,.87,.842],True)
        for i in range(count):tris.append([shell[-1][i-1],shell[-1][i],pole])
        # Stitch the low-density cheek and denser forehead to the regular
        # outside roll by advancing the nearest angular midpoint.
        stitch(tris,outer,arc,lid[-1])
    return np.asarray(tris,dtype=faces.dtype)


def stitch(tris,outer,arc,inner):
    count=len(inner)
    tau=2.*np.pi
    i=j=0
    while i<len(outer) or j<count:
        a=outer[i%len(outer)]
        b=inner[j%count]
        next_a=((arc[i]+(arc[i+1] if i+1<len(outer) else arc[0]+tau))*.5 if i<len(outer) else 1e8)
        if j==count or next_a<(j+.5)*tau/count:
            i+=1
            tris.append([a,outer[i%len(outer)],b])
        else:
            j+=1
            tris.append([a,inner[j%count],b])


def soften(role,attrs,unit,result):
    # Flatten short-wave shading variations on the same piece of fabric.
    # Work on welded points and transfer only normals and the baked value.
    # The cutting pattern, positions, articulation and cuffs remain intact.
    p,n,w=(attrs[k] for k in ('POSITION','NORMAL','_GARMENT'))
    p=p.astype(float)/unit
    fabric=(w[:,3]>0)&(p[:,1]>140.)
    ids=np.unique(result)
    ids=ids[fabric[ids]]
    keys,rep,link=np.unique(p[ids],axis=0,return_index=True,return_inverse=True)
    weld=np.full(len(p),-1,dtype=int)
    weld[ids]=link
    faces=weld[result[fabric[result].all(axis=1)]]
    edges=np.vstack([faces[:,[0,1]],faces[:,[1,2]],faces[:,[2,0]]])
    a,b=np.unique(np.vstack([edges,edges[:,::-1]]),axis=0).T
    v=ids[rep]
    light=w[v,3].astype(float)/65535.
    norm=n[v].astype(float)
    affinity=ease(.05,.81,(norm[a]*norm[b]).sum(1))
    weight=affinity/(1+((keys[a]-keys[b])**2).sum(1)/1225.)
    def average(values,amount):
        total=np.zeros_like(values)
        np.add.at(total,a,values[b]*weight[:,None])
        sum_w=np.bincount(a,weight,minlength=len(v))[:,None]
        return (1.-amount)*values+amount*(total+.12*values)/(sum_w+.12)
    for _ in range(3):
        norm=average(norm,.53)
        norm/=np.linalg.norm(norm,axis=1)[:,None]
        light=average(light[:,None],.64).ravel()
    n[ids]=norm[link]
    w[ids,3]=np.rint((.44+.56*light[link])*65535.)
def collar(role,attrs,unit,faces):
    if role not in ('boy','glasses'):
        return faces
    # A rolled, lined collar. The root tucks into the shoulder, the turned
    # outer lip hangs over it. Both ends return to the inside of the roll.
    start,end=(4750,4836) if role=='boy' else (4247,4328)
    slots=np.arange(start,end)
    assert not attrs['_GARMENT'][slots].any()
    assert (attrs['JOINTS_0'][slots]==attrs['JOINTS_0'][start]).all()
    section=[(56,41,611,-.56,-.83,.60),(91,59,615,.12,-.99,.77),
             (104,74,619,.95,-.31,1.),(87,65,639,.82,.57,.98),
             (56,42,645.5,-.34,.94,.81)]
    count=16
    base=np.array([.00083,.056,.305]) if role=='boy' else np.array([.0013,.064,.362])
    tri=[]
    for j,phi in enumerate(np.radians(np.linspace(37,323,count))):
        for k,(r,z,h,rad,up,value) in enumerate(section):
            i=start+j*5+k
            s,c=np.sin(phi),np.cos(phi)
            h+=max(0.,abs(s)-.65)**2*(57 if k==2 else 36 if k==1 else 17 if k==3 else 0)
            attrs["POSITION"][i]=np.array([r*s/1.05,h-3,z*c/1.05])*unit
            n=np.array([rad*s,up,rad*c*r/z])
            if j in (0,count-1):
                n+=np.array([-c,0,s])*(.36 if not j else -.36)
            attrs['NORMAL'][i]=n/np.linalg.norm(n)
            attrs['COLOR_0'][i]=base*value
            if j:
                b=start+j*5+(k+1)%5
                tri.extend([(i-5,i,b),(i-5,b,b-5)])
    for i in (start,start+5*(count-1)):
        for k in (1,2,3):
            face=(i,i+k,i+k+1)
            tri.append(face if i==start else face[::-1])
    mask=(faces>=start)&(faces<end)
    assert (mask.all(1)==mask.any(1)).all()
    return np.vstack((faces[~mask.any(1)],np.array(tri,dtype=faces.dtype)))


def boyedge398(attrs,faces,unit):
    """Keep every vertex and both expression seams. Turn the diagonals
    crossing the inner bridge, outer temple and lower cheek on the v397 boy."""
    patch={tuple(a):b for a,b in [
        ([701, 515, 825],[701, 515, 384]),
        ([353, 33, 515],[353, 33, 701]),
        ([515, 384, 353],[384, 353, 701]),
        ([825, 225, 399],[825, 225, 26]),
        ([409, 768, 225],[225, 409, 636]),
        ([132, 779, 859],[132, 779, 538]),
        ([768, 409, 636],[636, 768, 225]),
        ([859, 779, 538],[538, 859, 132]),
        ([26, 399, 225],[26, 399, 825]),
        ([33, 825, 515],[33, 825, 701]),
    ]}
    assert len(set(map(tuple,faces)) & patch.keys())==len(patch)
    return np.array([patch.get(tuple(t),t) for t in faces.tolist()],dtype=faces.dtype)


def boyNormal398(attrs,faces,unit):
    # The inside of the lid returns towards the eye. In the old model the
    # outer corner kept the temple normal and the bridge faced the nose.
    # Constrain only the rolled lid shading, without moving the welded rim.
    p,n=attrs['POSITION'].astype('f8')/unit,attrs['NORMAL']
    weights=np.zeros(len(n))
    weights[[35,39,44,48,52,56,59,62,66,69,75,80,86,95,98,108]]=1.
    weights[[36,40,45,49,53,57,60,64,67,71,77,81,89,96,100,110]]=.6
    weights[[37,42,46,50,54,58,61,65,68,74,78,83,90,97,101,116]]=.4
    f=faces[np.any(weights[faces]>0,axis=1)]
    a,b,c=p[f].transpose(1,0,2)
    geom=np.cross(b-a,c-a)
    geom/=np.linalg.norm(geom,axis=1)[:,None]
    # Move each authored normal along the sphere tangent only as far as
    # needed for the mean corner normal to face out of its own triangle.
    for _ in range(64):
        mean=n[f].sum(1)
        dot=(geom*mean).sum(1)/np.linalg.norm(mean,axis=1)
        if dot.min()>.03:return
        for k in np.argsort(dot):
            if dot[k]>.03:break
            rows=f[k]
            v=n[rows]
            tangent=geom[k]-(v@geom[k])[:,None]*v
            v+=(.06-dot[k])*tangent*weights[rows,None]
            n[rows]=v/np.linalg.norm(v,axis=1)[:,None]
    raise ValueError('Inspect upper eyelid orientation')



def small_eyes(attrs,faces,unit,morph):
    # Retain the full cheek boundary under the spectacles. Sample the
    # smaller dome separately so the rolled rim fits behind both lenses.
    p,n,uv,c=(attrs[k] for k in ('POSITION','NORMAL','TEXCOORD_0','COLOR_0'))
    white=uv[:,1]>.5
    keep=faces[~white[faces[:,0]]]
    skin=iter(sorted(set(range(24,974))-set(keep.flatten())))
    iris=iter(range(974,1461))
    joint=attrs['JOINTS_0'][974].copy()
    boundary={tuple(p[i]) for i in np.unique(faces) if white[i]}
    rim=[i for i in np.unique(keep) if 24<=i<974 and tuple(p[i]) in boundary]
    assert len(rim)==254
    tris=keep.tolist()
    def vertex(q,N,tint,eye):
        idx=next(iris if eye else skin)
        p[idx]=q*unit
        n[idx]=N/np.linalg.norm(N)
        c[idx]=tint
        uv[idx]=[1,int(eye)]
        attrs['JOINTS_0'][idx]=joint
        attrs['WEIGHTS_0'][idx]=[1,0,0,0]
        attrs['_GARMENT'][idx]=0
        morph[idx]=0
        return idx
    for side in (-1,1):
        cx=65.8*side
        def theta(i):
            x,y,_=p[i]/unit
            return np.arctan2((y-805.)/18.9,(x-cx)/17.8)%(np.pi*2.)
        outer=sorted((i for i in rim if p[i,0]*side>0),key=theta)
        arc=[theta(i) for i in outer]
        if arc[0]>2.*np.pi-arc[-1]:
            arc=[arc[-1]-2.*np.pi]+arc[:-1]
            outer=outer[-1:]+outer[:-1]
        count=18
        lid=[[],[],[]]
        shell=[[],[],[]]
        pupil=[]
        ink=[.005,.003,.004]
        for a in np.arange(count)*np.pi*2./count:
            u,v=np.cos(a),np.sin(a)
            def point(rx,ry,rise):
                x,y=rx*u,ry*v
                z=119.65-.388*side*x-.005*x*x-.002*y*y
                return np.array([cx+x,805.+y,z+rise])
            w=ease(-.05,.96,v)
            for j,r in enumerate([1.,.67,.247]):
                N=np.array([.36*side+1.4*u*r,1.45*v*r,1.])
                q=point(15.45*r,16.35*r,.91+12.2*(1.-r*r))
                shell[j].append(vertex(q,N,[.92,.88,.86],True))
                if j==2:pupil.append(vertex(q,N,ink,True))
            # Thinner near the tear duct, fuller over the top of the eye.
            for j,(rx,ry,rise,s,tint) in enumerate([
                    (15.45,16.35,.91,-2.6,[.57,.26,.16]),
                    (15.6-.30*w,16.6-1.85*w,1.47+4.85*w,-.16,[.76,.41,.26]),
                    (16.57,17.56,1.52+3.36*w,.48,[.83,.46,.28])]):
                q=point(rx,ry,rise)
                lid[j].append(vertex(q,[.36*side+u*s,v*s,1.],tint,False))
        for row in range(2):
            for a,b in ((shell[row],shell[row+1]),(lid[row+1],lid[row])):
                for j in range(count):
                    tris.extend([[a[j-1],a[j],b[j]],[a[j-1],b[j],b[j-1]]])
        center=vertex(point(0.,0.,13.11),[.36*side,0.,1.],ink,True)
        for j in range(count):tris.append([pupil[j-1],pupil[j],center])
        stitch(tris,outer,arc,lid[-1])
    return np.asarray(tris,dtype=faces.dtype)


def pony398(attrs,faces,unit,morph):
    """Continue the ponytail's 80 original shared eye seams into rolled upper lids."""
    p,n,c,uv=(attrs[k] for k in ('POSITION','NORMAL','COLOR_0','TEXCOORD_0'))
    used=np.unique(faces)
    free=iter(sorted(set(range(25,929))-set(used)))
    skin={tuple(p[i]):i for i in used if 25<=i<929}
    rim={i:skin[tuple(p[i])] for i in used if uv[i,1]>.5 and tuple(p[i]) in skin}
    edges=set()
    for a,b,d in faces[uv[faces[:,0],1]>.5].tolist():
        for i,j in ((a,b),(b,d),(d,a)):
            if (j,i) in edges: edges.remove((j,i))
            else: edges.add((i,j))
    border=sorted((i,j) for i,j in edges if i in rim and j in rim)
    assert len(border)==len(rim)==80
    orig=p.astype('f8')/unit
    def norm(v):return v/np.linalg.norm(v)
    def ease(a,b,x):
        t=np.clip((x-a)/(b-a),0.,1.)
        return t*t*(3-2*t)
    # Spread the skin of the brow back into the forehead, leaving the
    # shell, eyelid seam, face shape and the workshop pupil samples intact.
    for i in skin.values():
        x,y,z=orig[i]
        t=ease(807,849,y)*(1.-ease(860,900,y))*ease(65,95,z)
        p[i,1]+=7.6*t*unit
    rails={}
    for i,j in sorted(rim.items()):
        x,y,z=orig[i]
        w=ease(821.,845.,y)
        if w<.01:
            p[j]=p[i]
            rails[i]=(j,)*4
            continue
        u=(x-63.*np.sign(x))/44.
        v=(y-807.)/44.
        ids=[]
        for dx,dy,dz,tilt,tone in [
           (0.,0.,0.,-2.5,[.52,.21,.102]),
           (-.25,-3.1,14.6,-.43,[.738,.354,.190]),
           (1.45,2.55,13.2,.515,[.828,.436,.241])]:
            k=next(free)
            for a in attrs.values():a[k]=a[j]
            morph[k]=morph[j]
            p[k]=np.array([x+w*dx*u,y+w*dy,z+w*dz])*unit
            n[k]=norm(np.array([x*.005+tilt*u,v*tilt,1.]))
            c[k]=(1.-w)*c[j]+w*np.array(tone)
            ids.append(k)
        p[i,2]+=2.3*w*unit
        p[ids[0]]=p[i]
        n[j]=norm(n[j]*(1.-w)+w*np.array([x*.005,.19,1.]))
        c[j]=(1.-w)*c[j]+w*np.array([.749,.367,.189])
        rails[i]=(*ids,j)
    ids=[1185,1192,1193,1202,1266,1267,1268,1364,1441,1440]
    p[ids,:2]-=3.*unit*n[ids,:2]
    p[ids,2]+=2.*unit
    strip=[]
    for i,j in border:
        a,b=rails[i],rails[j]
        for k in range(3):
            if a[k]!=a[k+1]:strip.append([b[k],a[k],a[k+1]])
            if b[k]!=b[k+1]:strip.append([b[k],a[k+1],b[k+1]])
    # Replace folded diagonals between the old eye corners, brow and
    # lower cheek. Lift the brow anchor clear of the adjoining outer arc.
    p[341,1]+=3.*unit
    for i in (718,743):
        x=p[i,0]/unit
        n[i]=norm(np.array([.004*x,.08,1.]))
    patch={tuple(a):b for a,b in [
        ([523,390,632],[390,632,928]), ([523,632,928],[928,523,390]),
        ([386, 494, 517],[386, 494, 385]),
        ([133, 839, 704],[133, 839, 600]),
        ([494, 727, 309],[494, 727, 491]),
        ([821, 580, 323],[821, 580, 322]),
        ([466, 580, 821],[821, 466, 478]),
        ([839, 600, 704],[600, 704, 133]),
        ([305, 589, 317],[589, 317, 820]),
        ([305, 317, 712],[317, 712, 820]),
        ([305, 712, 713],[712, 713, 820]),
        ([305, 713, 820],[820, 305, 589]),
        ([820, 829, 466],[820, 829, 830]),
        ([466, 829, 830],[830, 466, 820]),
        ([466, 478, 320],[478, 320, 821]),
        ([466, 320, 590],[320, 590, 821]),
        ([466, 590, 580],[590, 580, 821]),
        ([580, 322, 831],[322, 831, 821]),
        ([580, 831, 323],[821, 831, 832]),
        ([323, 831, 832],[832, 323, 821]),
        ([727, 491, 309],[491, 309, 494]),
        ([341, 606, 495],[341, 606, 617]),
        ([517, 494, 385],[385, 517, 386]),
        ([605, 370, 606],[605, 370, 853]),
        ([860, 143, 517],[143, 517, 861]),
        ([352, 364, 616],[616, 352, 341]),
        ([352, 341, 737],[341, 737, 736]),
        ([352, 737, 736],[341, 736, 364]),
        ([352, 736, 364],[341, 364, 616]),
        ([495, 851, 850],[851, 850, 341]),
        ([341, 495, 850],[341, 495, 851]),
        ([495, 367, 506],[506, 495, 341]),
        ([495, 606, 617],[341, 617, 367]),
        ([495, 617, 367],[341, 367, 506]),
        ([370, 853, 852],[853, 852, 605]),
        ([606, 370, 852],[605, 852, 369]),
        ([606, 852, 369],[369, 606, 605]),
        ([860, 517, 861],[861, 860, 143]),
    ]}
    assert len(set(map(tuple,faces)) & patch.keys())==len(patch)
    out=[patch.get(tuple(t),t) for t in faces.tolist()]
    return np.asarray(out+strip,dtype=faces.dtype)



def refit_face_fans(attrs, faces, unit):
    """Turn bad diagonals on the cheek side of the rim and above the lip.
    Keep the boundary, positions, normals, expression and colour splits."""
    p=attrs['POSITION'].astype('f8')/unit
    n=attrs['NORMAL'].astype('f8')
    uv=attrs['TEXCOORD_0']
    # Only use exposed skin. Do not cross the shared eye seam or hairline.
    centre=p[faces].mean(axis=1)
    cut=(faces[:,0]>=25)&(faces[:,0]<974)&(centre[:,1]>705)&(centre[:,2]>60)&(uv[faces[:,0],1]<.5)
    out=faces.copy()
    patch=faces[cut].astype(int)
    def grade(face):
        a,b,c=p[face]
        v=np.cross(b-a,c-a)
        normal=n[face].sum(axis=0)
        area=np.linalg.norm(v)
        if area<1e-8:return -2.
        cosine=np.dot(v,normal)/(area*np.linalg.norm(normal))
        shape=2.*np.sqrt(3.)*area/np.sum((p[face]-p[np.roll(face,1)])**2)
        return .86*min(cosine,.99)+.14*shape
    for _ in range(90):
        v=p[patch]
        normal=np.cross(v[:,1]-v[:,0],v[:,2]-v[:,0])
        bad=np.flatnonzero(((normal*n[patch].sum(1)).sum(1)<=0)&(v[:,:,1].mean(1)>718))
        if not len(bad):
            out[cut]=patch
            return out
        edges={}
        for i,(a,b,c) in enumerate(patch):
            for u,v,w in ((a,b,c),(b,c,a),(c,a,b)):
                edges[u,v]=(w,i)
        moves=[]
        for i in bad:
            a,b,c=patch[i]
            for u,v,w in ((a,b,c),(b,c,a),(c,a,b)):
                if (v,u) not in edges:continue
                d,k=edges[v,u]
                if (w,d) in edges or (d,w) in edges:continue
                f,h=[w,u,d],[d,v,w]
                old=min(grade(patch[i]),grade(patch[k]))
                new=min(grade(f),grade(h))
                if new>old+1e-5:moves.append((new-old,new,i,k,f,h))
        if not moves:break
        _,_,i,k,patch_i,patch_k=max(moves)
        patch[i],patch[k]=patch_i,patch_k
    raise ValueError('Remaining folded face fan: '+str(patch[bad]))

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
    assert len(faces)=={'boy':3848,'girl':4076,'glasses':3778,'ponytail':3856}[role]
    result=faces
    if role=='boy':
        swept_hair(attrs,unit,faces)
        result=boyedge398(attrs,faces,unit)
        boyNormal398(attrs,result,unit)
    if role=='glasses':result=small_eyes(attrs,faces,unit,morph)
    if role=='ponytail':result=pony398(attrs,faces,unit,morph)
    if role=='girl':result=orbital(attrs,unit,faces,morph)
    result=refit_face_fans(attrs,result,unit)
    soften(role,attrs,unit,result)
    result=collar(role,attrs,unit,result)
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
