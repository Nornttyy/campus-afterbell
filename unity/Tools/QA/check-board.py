"""Compare the shipped Unity character streams to in-scene web writing.

Reference generation (against the original game checkout)
TAKE="$PWD/Tools/QA/contact-source.js" node Tools/export.mjs
"""
from pathlib import Path
import gzip, struct, json
import numpy as np

base=Path(__file__).resolve().parents[2]
reference=base/'BuildCache/actors/contacts.json'
if not reference.is_file():
    reference=Path(__file__).with_name('contacts.json')
samples=json.loads(reference.read_bytes())
for rig in ('teacher','club-teacher'):
    data=gzip.decompress((base/'Assets/StreamingAssets/Campus'/(rig+'.rig')).read_bytes())
    assert data[:4]==b'CAP3'
    p=8+struct.unpack_from('<I',data,4)[0]
    h=json.loads(data[8:p])
    rows=np.frombuffer(data,dtype='<f2',offset=p,count=h['w']*h['h']*4).reshape(h['h'],-1,3,4)
    p+=rows.nbytes
    markers=np.frombuffer(data,dtype='<f4',offset=p,count=h['h']*h['markers']*3).reshape(h['h'],h['markers'],3)
    p+=markers.nbytes
    ids=[c['key'] for c in h['clips']]
    # Find the rigid cylinder shared by the two clips. Use the actual vertices
    # and their joint in the packed draw, not an approximation from the wrist.
    for mesh in h['meshes']:
        n=mesh['count']
        if mesh['label'] and str(ids.index('board')) in mesh['label'].split(','):
            positions=np.ndarray((n,3),dtype='<f4',buffer=data,offset=p,strides=(60,4))
            links=np.ndarray((n,),dtype='<f2',buffer=data,offset=p+44,strides=(60,))
            assert len(set(links))==1
            link=int(links[0])
            length=positions[:,1].max()
            assert abs(length-.055)<1e-5
            break
        p+=n*60+mesh['indices']*(2 if n<65536 else 4)
    else:
        raise AssertionError('No chalk cylinder')
    for clip,room in (('board','classroom'),('bus.board','bus')):
        c=h['clips'][ids.index(clip)]
        start,end=c['first'],c['first']+c['n']
        assert c['n']==74 and c['rate']==50 and c['synchronized']
        frames=samples[room]['frames']
        assert len(frames)==147
        tip=(rows[start:end,link].astype(float) @ [0.,length,0.,1.])*[1,1,-1]
        wrist=markers[start:end,5,:]*[1,1,-1]
        def diff(name,track):
            full=np.zeros((len(frames),3))
            full[::2]=track
            full[1::2]=.5*(track[1:]+track[:-1])
            delta=full-np.asarray([f[name] for f in frames])
            err=np.linalg.norm(delta,axis=1)*1000
            print(rig,clip,name,'mean/max/key-max mm',*[round(v,3) for v in (err.mean(),err.max(),err[::2].max())])
            assert np.isfinite(err).all() and err.max()<4 and err[::2].max()<1.5
            return full
        projected=diff('tip',tip)
        diff('wrist',wrist)
        gap=(.623-projected[:,2])*1000
        print('  tip distance mm',round(gap.min(),3),round(gap.max(),3))
        assert gap.min()>0 and gap.min()<3 and gap.max()>31 and gap.max()<36

