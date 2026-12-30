"""Convert the offline web capture to compact, draw-ready Unity streams.
The mesh is mirrored across Z once. The UI, logic and values keep the
original game's world units. Dynamic batches carry a rig lookup per vertex.
"""
from pathlib import Path
import base64, json, struct, gzip, io, sys, math, collections, hashlib
from PIL import Image
from picking import Selection
import numpy as np
root=Path(__file__).resolve().parents[1]
maps=root/'BuildCache/maps'
out=root/'Assets/StreamingAssets/Campus'
out.mkdir(parents=True,exist_ok=True)
def emit(p,head,blocks=(),level=4):
    j=json.dumps(head,ensure_ascii=False,separators=(',',':'),allow_nan=False).encode()
    def write(f):
        f.write(struct.pack('<4sI',b'CAP3',len(j)));f.write(j)
        for b in blocks:f.write(b)
    if level:
        with open(p,'wb') as raw,gzip.GzipFile(fileobj=raw,mode='wb',compresslevel=level,mtime=0) as f:write(f)
    else:
        with open(p,'wb') as f:write(f)
def pack_images(images,dest):
    entries=[];data=[]
    for f in images:
        im=Image.open(f)
        # Source map colour is sRGB, opacity cutouts retain the original alpha.
        buf=io.BytesIO()
        if 'A' in im.getbands() or max(im.size)<=192:
            im.save(buf,'PNG',compress_level=3)
        else:
            im.convert('RGB').save(buf,'JPEG',quality=95,subsampling=0,optimize=True)
        b=buf.getvalue()
        entries.append(dict(key=f.stem,n=len(b),linear=True) if f.stem.startswith('linear-') else dict(key=f.stem,n=len(b)))
        data.append(b)
    emit(dest,{'images':entries},data,0)
    print(dest.name,len(entries),dest.stat().st_size,flush=True)
def images():
    use=collections.defaultdict(set)
    for p in sorted(maps.glob('*.json')):
        m=json.load(open(p))
        for material in m['materials']:
            if material['tex']:use[material['tex']].add(m['map'])
    packs=collections.defaultdict(list)
    for key,users in use.items():
        partition='shared' if len(users)>1 else next(iter(users))
        packs[partition].append(maps/'images'/key)
    # The browser binds linear RG response textures through onBeforeCompile.
    # They are separate from painted sRGB albedo. All desks share this pair.
    for kind in ('steel','enamel'):
        packs['shared'].append(root/'BuildCache'/'actors'/('linear-school-'+kind+'.png'))
    for name,paths in packs.items():pack_images(paths,out/(name+'.tex'))
def xf(x):
    a=np.eye(4);a[:3]=np.array(x).reshape((4,3)).T
    return a
def q8(a):return np.rint(np.clip(a,0,1)*255).astype(np.uint8)
def load(p):
    doc=json.load(open(p))
    raw=gzip.decompress(p.with_suffix('.gz').read_bytes())
    assert len(raw)==doc['size']
    return doc, raw
def aabb(p):return [round(float(t),5) for t in np.r_[p.min(0),p.max(0)]]
NIGHT={'dorm','night'}
def finish(m):
    # Re-create finishes that the JS renderer injected after loading the meshes.
    # Values are consumed in Architecture.cginc. Keep default opaque batches intact.
    p=m.get('program','')
    if 'float clearSky=' in p:return 44
    if 'dining-slab-contact290' in p:return 45
    if 'woven-field-wire' in p:return 1
    if 'field-bays-haze' in p:return 2
    if 'campus-window-bays' in p:return 3
    if 'field-sun-paint' in p:return 4
    if 'field-sun-rubber' in p:return 5
    if 'field-sun-grass' in p:return 6
    if 'lab-etched' in p:return 7
    if 'lab-top' in p:return 40
    if 'coach-glazing' in p:return 8
    if 'coach-sky-haze' in p:return 9
    if 'occlusion' in m:return 10+int(m['occlusion'][-1])
    if 'coach-window-transmission327-' in p:
        return {'cloth':12,'liner':13,'base':14,'wall':15,'case':16,'step':17,'door':18}.get(p.split('327-')[1].split('-')[0],0)
    if 'coach-laminate' in p:return 19
    if 'window-light381-glass-' in p:return 20
    if 'courtyard-window383' in p:return 21
    if 'window-light381-frame-' in p:return 41
    if 'wall-print190-dorm-hall-wall' in p:return 42
    if 'window-light381-wall-' in p:return 43 if 'foyer377' in p else 22
    if 'window-light381-floor-' in p:return 23
    if 'window-light381-ceiling-' in p:return 24
    if 'School-maple' in m['name']:return 25
    if m['name']=='School-tubular-steel':return 26
    if m['name']=='School-drawer-enamel':return 54
    if 'office-wall' in p:return 27
    if 'office-floor' in p:return 28
    if 'dorm-window-on-floor' in p:return 29
    if 'dorm-ceiling' in p:return 30
    if 'dorm-rail' in p:return 31
    if 'dorm-plaid' in p:return 32
    if 'dorm-cupboard' in p:return 33
    if 'dorm-table' in p:return 34
    if 'dorm-window-bounce' in p:return 35
    if 'dorm-painted' in p:return 36
    if 'road-leaf-clusters' in p:return 37
    if 'field-sun-paving' in p:return 38
    if not m.get('fog',True):return 39
    return 0
def process(p):
    m,raw=load(p);key=m['map']
    def read(attr,n,k,dtype='<f4'):return np.frombuffer(raw,dtype=dtype,offset=attr,count=n*k).reshape(n,k)
    layout=m['seats']
    groups=collections.defaultdict(list)
    picker=Selection();hits={}
    triggers={};combined={};steam=[]
    rigs=m['rigs']
    for i,r in enumerate(rigs):
        r['id']=str(r['id']);r['pivot']=list(r['x'][9:]);r['yaw']=math.atan2(-r['x'][2],r['x'][0]) if r['k']=='bin' else math.atan2(r['x'][6],r['x'][8])
        if 'local' in r:r['delta']=(xf(r['x'])[:3,:3]@r['local']).tolist()
        r['offset']=r.pop('base',0)
        r['parentRig']=r.pop('parent',-1)
        if r['k']=='lift' and r['x'][0]<0:r['delta'][0]*=-1
        del r['x']
    assert len(rigs)<254
    # One transform per roadside object, addressed by two UNorm8 channels.
    # The geometry is immutable. Only the colour/transform rows scroll.
    road={'ground':(48,0,108),'asphalt':(49,108,2),'shell':(48,110,256),
          'lamps':(48,366,6),'windows':(50,372,72),'foliage':(51,444,144),'contact':(52,588,40)}
    street=set()
    for i,n in enumerate(m['nodes']):
        mat=m['materials'][n['mat']]
        geo=m['geometry'][n['geo']]
        count=geo['n']
        tri=read(geo['ix'],geo['i']//3,3,'<i4')
        if not len(tri):continue
        # Retain only vertices referenced by this primitive. The capture holds
        # the entire parent buffer once per section of a multi-material mesh.
        idx,remap=np.unique(tri.reshape(-1),return_inverse=True)
        indexed=remap.reshape(-1,3)
        pos=read(geo['p'],count,3)[idx]
        norm=read(geo['norm'],count,3)[idx] if geo['norm']>=0 else np.broadcast_to([0,1,0],pos.shape)
        uv=read(geo['uv'],count,2)[idx] if geo['uv']>=0 else np.zeros((len(pos),2))
        if mat.get('uv'):
            tx=np.reshape(mat['uv'],(3,3))
            uv=uv@tx[:2,:2]+tx[2,:2]
        else:uv=uv.copy()
        mode=finish(mat)
        if key=='hotpot' and 'window-light381-fixture' in mat.get('program','') and mat['metal']>.6 and 'surface330' not in mat['program']:
            mode=46
        if key=='hotpot' and 'window-light381-fixture' in mat.get('program','') and mat['metal']>.6 and 'surface330' in mat['program']:
            mode=47
        template=None
        if key=='bus' and n.get('label','').startswith('road-') and n.get('colours'):
            kind=n['label'][5:]
            if kind in street:continue
            street.add(kind)
            mode,first,capacity=road[kind]
            template=np.arange(first,first+capacity,dtype=np.uint16)[None,:]+640*np.arange(7,dtype=np.uint16)[:,None]
            template=template.flatten()
        if not mat['flip'] and mode not in (1,2,3,20):uv[:,1]=1-uv[:,1]
        # The striped dividers have no texture. Keep their untransformed
        # source coordinates for the screen/corner bounce calculation.
        if mode==7:uv=pos[:,[0,2]]
        rgba=np.broadcast_to([*mat['color'],mat['alpha']],(len(pos),4)).copy()
        if geo['c']>=0:rgba=rgba*read(geo['c'],count,4)[idx]
        rgba[:,:3]=np.sqrt(np.maximum(0,rgba[:,:3]))
        tint=q8(rgba)
        texture=Path(mat['tex']).stem
        if mode in (26,54):
            assert not texture and not mat['cut']
            texture='linear-school-'+('steel' if mode==26 else 'enamel')
            assert abs(mat['rough']-(.52 if mode==26 else .62))<1.e-5
            assert abs(mat['metal']-(.165 if mode==26 else .081))<1.e-5
        flags=(1 if mat['unlit'] else 0)|(2 if mat['double'] else 0)|(4 if mat.get('transparent') else 0)|(8 if mat.get('blend') else 0)|(16 if mat.get('repeat') else 0)|(32 if mat['depth'] else 0)|(64 if n['shadow'] else 0)
        flags|=(128 if mat.get('lum') else 0)|(256 if mat.get('onlyLum') else 0)|(512 if mat.get('panel') else 0)
        flags|=mode<<10
        emissive=tuple(round(max(0,v),4)for v in mat['em'])
        name=n.get('label','')
        tag=n.get('tag',{}) or {}
        kind=tag.get('type','')
        obj=str(tag.get('id',''))
        rid=n['rig'];offset=float(mat['poly'])
        # A stop panel follows the coach station. Only sliding leaves carry
        # integer IDs. Buttons have a map ID even on a moving parent.
        if kind=='lift' and rid>=0 and rigs[rid]['k']=='lift':kind=''
        if kind in ('station','route','knuckle','cab','desk') and not obj.isdigit():kind=''
        if name.startswith('lift-key-') and kind=='lift': 
            # Give the floor key its own instance for the local selection glow.
            label='lift#'+obj
        elif name.startswith('select-floor:'):label='face#'+name.split(':')[-1]
        elif name=='lift-confirm-face':label='confirmFace'
        elif name=='lift-confirm':label='confirm'
        elif 'lift-landing-indicator' in name:label='floor'
        elif kind=='radio':label='radio'
        elif 'screen' in name and key=='computer':label='display'
        elif key=='hotpot' and (mat.get('broth') or 'hotpot-broth' in mat.get('program','')):
            label='broth'
            for t in n['transforms']:steam.extend((t[9],1.70,t[11]))
        else:label=''
        subkey=(texture,flags,round(mat['cut'],3),emissive,offset,label)
        info=np.array([rid+1,int(min(max(mat['rough'],0),1)*255),int(min(max(mat['metal'],0),1)*255),255 if n['receive'] else 0],np.uint8)
        if template is not None:
            # Coordinates are converted once at import. Instancing (including
            # the matching normal transform) then happens in the vertex shader.
            arr=np.zeros((len(pos),32),np.uint8)
            arr[:,:12]=np.ascontiguousarray(pos*[1,1,-1],dtype='<f4').view('u1').reshape(-1,12)
            arr[:,12:15]=np.rint(np.clip(norm*[1,1,-1],-1,1)*127).astype('i1').view('u1')
            arr[:,16:20]=tint
            arr[:,20:28]=np.ascontiguousarray(uv,dtype='<f4').view('u1').reshape(-1,8)
            arr[:,28:32]=info
            arr=np.broadcast_to(arr,(len(template),len(pos),32)).copy()
            arr[:,:,28]=(template&255)[:,None];arr[:,:,29]=(template>>8)[:,None]
            tri=indexed[None,:,:]+np.arange(len(template))[:,None,None]*len(pos)
            groups[subkey[:-1]+('street',)].append((arr.reshape(-1,32),tri.reshape(-1,3),0))
            continue
        for instance,tr in enumerate(n['transforms']):
            mat4=xf(tr);rot=mat4[:3,:3]
            det=np.linalg.det(rot)
            if abs(det)<1.e-17:continue
            wp=pos@rot.T+mat4[:3,3]
            wn=norm@np.linalg.inv(rot)
            wn/=np.maximum(1.e-8,np.linalg.norm(wn,axis=1))[:,None]
            if kind:
                hit=(kind,obj,rid)
                a,b=wp.min(0),wp.max(0)
                if hit in triggers:
                    c,d=triggers[hit];a=np.minimum(c,a);b=np.maximum(d,b)
                triggers[hit]=(a,b)
                # One signed byte in the normal padding identifies each selectable
                # object, even when it shares a single draw with a hundred desks.
                serial=combined.setdefault((kind,obj),len(combined)+1)
                assert serial<=254
                token=serial if serial<=127 else 127-serial
            else:token=0
            if 'block' in n:
                picker.add(n,pos,indexed,mat4,wp,hits.setdefault(hit,len(hits)) if kind else -1,mat)
                if n.get('pickOnly'):continue
            wp[:,2]*=-1;wn[:,2]*=-1
            if mat['back']:wn*=-1
            rev=(det<0)!=bool(mat['back'])
            indices=indexed[:,[0,2,1]] if rev else indexed
            arr=np.empty((len(pos),32),dtype=np.uint8)
            arr[:,:12]=np.ascontiguousarray(wp,dtype='<f4').view('u1').reshape(-1,12)
            arr[:,12:15]=np.rint(np.clip(wn,-1,1)*127).astype('i1').view('u1')
            arr[:,15]=token&255
            arr[:,16:20]=tint
            if n.get('colours'):
                arr[:,16:19]=q8(rgba[:,:3]*np.sqrt(n['colours'][instance]))
            arr[:,20:28]=np.ascontiguousarray(uv,dtype='<f4').view('u1').reshape(-1,8)
            arr[:,28:32]=info
            # Top material has fixed roughness and metalness. Borrow both
            # channels for desk-local positions, retaining the laminate UV.
            if mode in (26,54):
                # Keep screw, runner and foot contact in furniture space,
                # including the upside-down stack on the cleanup map.
                # Use the two constant material channels for local depth
                # and triplanar blend. No extra attribute or draw is needed.
                span=np.linalg.norm(rot,axis=0)
                local=pos*span
                axis=norm/span
                axis/=np.maximum(1.e-8,np.linalg.norm(axis,axis=1))[:,None]
                assert np.max(np.abs(local[:,2]))<.5
                arr[:,20:28]=np.ascontiguousarray(local[:,:2],dtype='<f4').view('u1').reshape(-1,8)
                arr[:,29]=q8(.5+local[:,2])
                arr[:,30]=q8(np.abs(axis[:,0]))
            if mode==40:
                assert mat['rough']==.6 and not mat['metal']
                arr[:,29:31]=q8(.5+pos[:,[0,2]]/[1.25,.82])
            groups[subkey].append((arr,indices,token))
    if key=='bus':assert set(road)==street,street
    if key=='hotpot':assert len(steam) in (12,21),len(steam)
    head={'pots':steam,'transform':m.get('transform'),'fields':m.get('fields',[]),'map':key,'seed':m['seed'],'lights':m['lights'],'rigs':rigs,'seats':layout,'hits':[],'meshes':[]}
    for (kind,obj,rig),(a,b) in triggers.items():
        serial=combined[kind,obj]
        head['hits'].append(dict(kind=kind,id=obj,rig=rig,token=serial if serial<=127 else 127-serial,box=[round(float(t),5) for t in np.r_[a,b]]))
    # Binary volume and masks precede the draw streams. No multi-megabyte
    # Base64 strings pass through Unity's JSON parser at scene entry.
    batches=[]
    head['mist']=m.get('mist')
    lamp=m.get('tubes')
    if lamp:
        raw=base64.b64decode(lamp.pop('raw'))
        assert len(raw)==lamp['width']*lamp['height']*lamp['depth']*4
        head['tubes']=lamp
        batches.append(raw)
    for field in head['fields']:
        raw=base64.b64decode(field.pop('raw'))
        field['length']=len(raw)
        assert len(raw)==field['width']*field['height']*(1 if field['key'].startswith('coach') else 4)
        batches.append(raw)
    for (tex,flags,cut,em,poly,label),pieces in groups.items():
        v=[];ix=[];n=0
        mask=sorted({t for _,_,t in pieces if t})
        for verts,ind,_ in pieces:
            v.append(verts);ix.append(ind+n);n+=len(verts)
        indices=np.concatenate(ix,0).reshape(-1)
        data=np.concatenate(v,0)
        assert indices.max()<n and n>0
        if n>16000:
            # Weld only identical position + UV + normal + material tuples.
            # Never weld across a moving seam.
            a=data.view('V32')[:,0]
            _,j,k=np.unique(a,return_index=True,return_inverse=True)
            if len(j)<n*.94:
                order=np.argsort(j)
                data=data[j[order]]
                indices=np.argsort(order)[k[indices]]
                n=len(data)
        coords=data[:,:12].copy().view('<f4')
        if not np.isfinite(coords).all():raise ValueError(p)
        bounds=[-241,-4,-125,241,145,155] if label=='street' else aabb(coords)
        head['meshes'].append(dict(key=tex,mask=mask,flags=flags,count=n,indices=len(indices),bounds=bounds,label=label,cut=cut,em=em,poly=poly))
        batches.extend([data.tobytes(),indices.astype('<u2' if n<65536 else '<u4').tobytes()])
    if picker.instances:
        assert list(hits)==list(triggers)
        head['selector']=True
        batches.extend(picker.write())
    dest=out/(p.stem+'.camp')
    emit(dest,head,batches)
    print(p.stem,len(groups),'draws',sum(x['count']for x in head['meshes']),'verts',len(head['hits']),'targets',dest.stat().st_size,flush=True)
if __name__=='__main__':
    args=sys.argv[1:]
    if not args or 'images' in args:images()
    if args:
        for m in args:
            if m!='images':process(maps/(m+'.json'))
    else:
        # Keep previous bank references available until all maps are rebuilt.
        from floors import build
        import tempfile
        target=out
        with tempfile.TemporaryDirectory() as staging:
            out=Path(staging)
            for m in sorted(maps.glob('*.json')):process(m)
            out=target
            build(Path(staging),target)

