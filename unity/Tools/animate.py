"""Pack the game's final display skeletons, including the hand IK pass.

Each mesh is stored only once. Each used joint takes three RGBA texels per
sample. A half-texel-inset row handles looping without crossing clip boundaries.
Runtime GPU instancing shares the palette for all actors of the same model.
"""
import json, sys, collections, math
from pathlib import Path
import numpy as np
from finishes import finish_params, factors
from pack import root, maps, out, emit, q8, pack_images
base=root/'BuildCache/actors'
roles=['boy','girl','glasses','ponytail','teacher']
hair=[(1735,2197),(1734,2185),(1554,1965),(1706,2346),(1253,1609)]
def read(name):
    m=json.loads((base/(name+'.json')).read_bytes())
    data=(base/(name+'.raw')).read_bytes()
    a=np.frombuffer(data,dtype='<f4',offset=m['anim']).reshape(m['frames'],m['count'],3,4)
    if not np.all(np.isfinite(a)):raise ValueError('Nonfinite '+name)
    return m,data,a
def clip_indices(c,a,mask):
    t=np.arange(c['first'],c['first']+c['n'])
    if c.get('study') or c.get('gait') or c.get('synchronized'):return np.r_[t,t[0]]
    if c['n']==1:return t
    z=a[t][:,mask].reshape(len(t),-1)
    if c.get('fixed') or np.abs(z-z[0]).max()<.00055:return t[:1]
    if not c['loop']:return t
    if c['speed']>0 and len(t)>19:
        # Fit one or two full cycles. Exclude the first few frames of launch
        # and avoid a half gait where the left and right feet swap.
        scores=[]
        for j in range(1,min(len(t)-12,11)):
            for k in range(j+11,len(t)-1):
                d=z[j-1:j+2]-z[k-1:k+2]
                scores.append((np.mean(np.square(d))*(1+.004*(k-j)),j,k))
        _,lo,hi=min(scores)
        t=t[lo:hi]
    elif len(t)>16:
        # Quiet breathing and writing use their original phase and duration.
        lim=max(8,len(t)//2)
        d=np.mean((z[lim:]-z[:1])**2,axis=1)
        if d.min()<.12*max(1e-8,np.mean((z-z[:1])**2)):
            t=t[:lim+int(d.argmin())]
        elif 'ease' not in c:
            # A subtle non-cyclic idle can turn back along its own path.
            if np.max(np.ptp(z,0))<.065:t=np.r_[t,t[-2:0:-1]]
    return np.r_[t,t[0]]
def view_contacts(m,raw,matrices,seq,remap):
    """Fit twelve skin centres per hand with the original rest weights.
    Multiplying a centre by the palette cancels the bind and its inverse.
    Both the skin and the pads then share the same linear interpolation."""
    result=np.zeros((len(seq),29,3),'<f4')
    for side,side_name in enumerate(('Left','Right')):
        obj=next(o for o in m['nodes']if o['name']==side_name+'PalmAndForearm')
        verts=np.frombuffer(raw,dtype='<f4',count=obj['n']*26,offset=obj['buffer']).reshape(-1,26)
        for digit,label in enumerate(('Index','Middle','Pinky','Thumb')):
            for part in range(3):
                bone=next(b for b in obj['bones']if b['name']==side_name+'Hand'+label+str(part+1))
                assert bone['index']==(2,5,8,14)[digit]+part
                weight=verts[:,22:26]
                w=np.where((verts[:,18:22]==bone['index'])&(weight>.30),weight,0).sum(1)
                center=np.average(verts[:,:3],axis=0,weights=w)
                local=np.array([*center,1.],np.float32)*[1.,1.,-1.,1.]
                result[:,12*side+3*digit+part]=matrices[:,remap[bone['id']]]@local
    scales=[]
    for k,s in enumerate(seq):
        tips=m['anchors'][s]['tips']
        for name in ('LeftBasis','RightBasis'):
            if name in tips:
                axes=np.reshape(tips[name],(4,4))[:3,:3]
                scales.extend(np.linalg.norm(axes,axis=1))
        if 'Grip'in tips:
            # A negative Z marks a box, positive Z a cylinder.
            x,y,z,cylinder=tips['Grip']
            result[k,24]=(x,y,z if cylinder else -z)
            inv=np.reshape(tips['ToGrip'],(4,4))[:,:3].copy()
            inv[2]*=-1
            result[k,25:29]=inv
    if not scales or np.ptp(scales)>.00001:raise ValueError('Uncalibrated palm scale')
    assert np.isfinite(result).all()
    return result,float(np.median(scales))

def pack(name):
    m,raw,a=read(name)
    clips=m['clips']
    skeleton=np.zeros(m['count'],bool)
    for o in m['nodes']:
        if o['slot']:skeleton[[b['id']for b in o['bones']]]=True
    active=np.any(a!=0,axis=(2,3))
    # Mirror the palette on both sides. Position, normal and winding are
    # then transformed exactly once, regardless of the number of influences.
    masks=[]; seq=[]; clip_info=[];anchor_tracks=[]
    nextrow=0
    for c in clips:
        ids=clip_indices(c,a,skeleton if skeleton.any() else active[c['first']])
        seq.extend(ids)
        masks.append(active[ids].any(axis=0))
        clip_info.append({**c,'first':nextrow,'n':len(ids)})
        nextrow+=len(ids)
    a=a[seq].copy()
    # Bones re-used by separate meshes, such as lenses, share the same table.
    cols=[];remap={};seen={}
    for j in range(m['count']):
        data=a[:,j].astype('<f2').tobytes()
        if data not in seen:seen[data]=len(cols);cols.append(j)
        remap[j]=seen[data]
    a=a[:,cols]
    a[:,:,2,:]*=-1
    a[:,:,:,2]*=-1
    assert np.max(np.abs(a))<65500
    if m["view"]:pads,view_scale=view_contacts(m,raw,a,seq,remap)
    data=a.astype('<f2')
    assert data.shape[1]*3<=4096 and data.shape[0]<=4096
    # The optional markers are accessed only for held objects and local
    # shadow receivers. Unity never reads the skinning texture back.
    anchors=['LeftFoot','RightFoot','LeftToeBase','RightToeBase','LeftHand','RightHand','Head','Neck','Bite','Spine','SpineAxis','LeftHandMiddle2','LeftForeArm','RightHandMiddle2','RightForeArm']
    if m['view']:anchors=[k.replace('Middle2','Middle3') for k in anchors]
    tool_keys={'plunger','plunge','broom','sweep'}
    tools=any(c['key'] in tool_keys for c in clips)
    if name.endswith('teacherView'):anchors+=['Nib','ChalkTarget']
    if tools:anchors+=['LeftArm','RightArm','LeftContact','RightContact']
    track=np.zeros((len(seq),len(anchors),3),'<f4')
    for frame,s in enumerate(seq):
        pose={**m['anchors'][s]['anchors'],**m['anchors'][s].get('tips',{})}
        # Grip is defined by the middle phalanx and the opposed thumb.
        # The wrist itself is off the handle by several centimetres.
        for side in ('Left','Right'):
            if side+'HandThumb3' in pose:
                a,b,c=[np.array(pose[side+'Hand'+part]) for part in ['Middle1','Middle3','Thumb3']]
                pose[side+'Contact']=(a*.52+b*.48)*.68+c*.32
        for i,k in enumerate(anchors):track[frame,i]=pose.get(k,[0,0,0])
    track[:,:,2]*=-1
    groups=collections.defaultdict(list)
    textures=set()
    reach=np.zeros(len(cols),np.int32)
    if tools:
        for c in clip_info:
            if c['key'] in ('broom','sweep'):
                assert np.linalg.norm(track[c['first'],17])>.02, 'Missing left shaft reference'
                if c['key']=='sweep':assert np.linalg.norm(track[c['first'],18])>.02
            if c['key'] in tool_keys and not m['view']:
                assert np.linalg.norm(track[c['first'],15])>.2 and np.linalg.norm(track[c['first'],16])>.2
    unit=.001;chest=hip=head=-1;used=np.array(masks)
    # Stream order is fixed by the vertex descriptors in Character.cs.
    dtype=np.dtype([('pos','<3f4'),('nr','4i1'),('color','4u1'),('uv','<2f4'),('garment','<4f2'),('weights','<4f2'),('joints','<4f2'),('props','4u1'),('torso','<2f2')])
    assert dtype.itemsize==60
    for o in m['nodes']:
        bones=o['bones']
        link=np.zeros(1+max(b['index'] for b in bones),np.uint16)
        for b in bones:
            link[b['index']]=remap[b['id']]
            if tools and o['slot'] in (1,2) and o['name']!='Workshop lower arms':
                k=b['name']
                for side,sign in (('Left',1),('Right',-1)):
                    if not k.startswith(side):continue
                    tail=k[len(side):]
                    limb=3 if tail.startswith('Hand') else 2 if tail.startswith('ForeArm') else 1 if tail=='Arm' else 0
                    if limb:
                        i=remap[b['id']]
                        assert reach[i] in (0,sign*limb)
                        reach[i]=sign*limb
            # A second pair of arms is a separate mesh with its own scale.
            # Only the body containing the head sets the atlas eye coordinates.
            if o['slot']==1 and any(j['name']=='Head' for j in bones):
                unit=o['unit']
                if b['name']=='Spine2':chest=remap[b['id']]
                if b['name']=='Hips':hip=remap[b['id']]
                if b['name']=='Head':head=remap[b['id']]
        raw0=np.frombuffer(raw,'<f4',count=o['n']*26,offset=o['buffer']).reshape(o['n'],26)
        enabled=np.where(np.any(used[:,[b['id'] for b in bones]],1))[0]
        if len(enabled)==0:continue
        key=','.join(str(i)for i in enabled) if len(enabled)<len(clips) else ''
        for part in o['parts']:
            ix=np.frombuffer(raw,'<u4',count=part['n'],offset=part['offset']).reshape(-1,3)
            if part['side']!=1:ix=ix[:,[0,2,1]]
            idx,tri=np.unique(ix.reshape(-1),return_inverse=True)
            v=raw0[idx]
            outv=np.zeros(len(idx),dtype)
            outv['pos']=v[:,:3]*[1,1,-1]
            outv['nr'][:,:3]=np.rint(np.clip(v[:,3:6],-1,1)*[127,127,-127])
            color=np.broadcast_to(np.array([*part['color'],part['alpha']],dtype=np.float32),(len(idx),4)).copy()
            if part['vertex']:color*=v[:,6:10]
            color[:,:3]=np.sqrt(np.maximum(0,color[:,:3]))
            outv['color']=q8(color)
            tex=part['tex']
            uv=v[:,10:12].copy()
            if tex:
                textures.add(tex)
                if part.get('uv'):
                    tx=np.reshape(part['uv'],(3,3));uv=uv@tx[:2,:2]+tx[2,:2]
                if not part['flip']:uv[:,1]=1-uv[:,1]
            outv['uv']=uv
            outv['garment']=v[:,12:16]
            w=v[:,22:26].copy()
            w[w.sum(1)<.0001,0]=1
            outv['weights']=w/w.sum(1,keepdims=True)
            outv['joints']=link[v[:,18:22].astype(int)]
            outv['props'][:,0]=2 if o['name']=='Workshop lower arms' else o['slot']
            outv['props'][:,1:3]=q8(v[:,16:18])
            if o['slot']==4:outv['torso'][:,0]=1
            elif o['slot'] in (1,3):
                follows=np.zeros_like(link,dtype=np.float32)
                for b in bones:
                    follows[b['index']]=float(b['name'] in ('Spine','Spine1','Spine2','Neck','Head'))
                outv['torso'][:,0]=(follows[v[:,18:22].astype(int)]*w).sum(axis=1)
            if m['view'] and o['slot']==2:
                # This channel is unused by the foreground skin. Suppress
                # shading from a finger's own links before interpolation.
                for digit,j in enumerate((3,6,9,15)):
                    outv['garment'][:,digit]=(w*(np.abs(v[:,18:22]-j)<1.5)).sum(1)
                outv['props'][:,3]=255 if o['name'].startswith('Right') else 0
            if o.get('chalkGrip'):outv['props'][:,2]=254
            if name.endswith('studentView') and o['name'] in ('RightPalmAndForearm','pen-surface'):outv['props'][:,2]=254
            if name.endswith('studentView') and o['name'] in ('LeftPalmAndForearm','answer-card-in-hand'):outv['props'][:,2]=253
            if name.removeprefix('club-') in roles and o['slot']==1:
                x,y=hair[roles.index(name.removeprefix('club-'))]
                outv['props'][:,3]=np.logical_and(idx>=x,idx<y)*255
            if not o['slot'] and part.get('unlit'):outv['props'][:,3]=255
            flags=32|(2 if part['side']==2 else 0)|(4 if part['transparent'] and part['alpha']<.99 else 0)
            wrap,detail=0,''
            if not o['slot']:
                wrap,detail=finish_params(part)
                if detail:textures.add(detail)
                # Rigid accessories have no garment coordinates.
                outv['garment'][:,:2]=factors(part)
            groups[Path(tex).stem,flags,part['cut'],key,wrap,detail].append((outv,tri.astype('<u4')))
    info=dict(name=name,unit=unit,w=data.shape[1]*3,h=data.shape[0],markers=len(anchors),chest=chest,hips=hip,head=head,clips=clip_info,meshes=[])
    if tools:info['limbs']=reach.tolist()
    if m['view']:
        info.update(fingers=len(anchors),handScale=view_scale,markers=len(anchors)+pads.shape[1])
        track=np.concatenate((track,pads),axis=1)
    blocks=[data.tobytes(),track.tobytes()]
    bounds=[-2.6,-1.9,-2.8,2.6,3.55,2.8] if not m['view'] else [-3,-3,-3,3,3,3]
    for (tex,flags,cut,enabled,wrap,detail),items in groups.items():
        count=0;packed=[];indices=[]
        for v,t in items:
            packed.append(v.tobytes());indices.append(t+count);count+=len(v)
        tri=np.concatenate(indices).astype('<u2' if count<65536 else '<u4')
        info['meshes'].append(dict(key=tex,wrap=wrap,detail=Path(detail).stem,flags=flags,cut=cut,em=[0,0,0],poly=0,bounds=bounds,count=count,indices=tri.size,label=enabled))
        blocks.extend(packed);blocks.append(tri.tobytes())
    dest=out/(name+'.rig')
    emit(dest,info,blocks,6)
    print(name,len(info['clips']),'motion tracks',info['w'],'x',info['h'],'texture',len(groups),'draw groups',dest.stat().st_size,'bytes',flush=True)
    return textures
if __name__=='__main__':
    args=sys.argv[1:] or roles
    textures=set()
    for name in args:textures.update(pack(name))
    # items.py packs a single deduplicated atlas after all poses are sampled.
