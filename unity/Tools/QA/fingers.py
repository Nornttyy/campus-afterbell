"""Validate finger lighting centres and prop-space contact matrices in the shipped rigs."""
from pathlib import Path
import struct, gzip, json
import numpy as np
def stream(p):
    b=gzip.decompress(p.read_bytes())
    magic,size=struct.unpack_from('<4sI',b)
    assert magic==b'CAP3'
    h=json.loads(b[8:8+size])
    assert h['markers']==h['fingers']+29
    count=h['h']*h['w']*4
    mat=np.frombuffer(b,dtype='<f2',offset=8+size,count=count)
    assert np.isfinite(mat).all()
    m=h['markers']
    marks=np.frombuffer(b,dtype='<f4',offset=8+size+2*count,count=h['h']*m*3).reshape(h['h'],m,3)
    assert np.isfinite(marks).all()
    return h,marks[:,h['fingers']:]
folder=Path(__file__).resolve().parents[2]/'Assets/StreamingAssets/Campus'
solids=('drink','lunch','flash','smoke','burger')
sources=sorted(folder.glob('*View.rig'))
assert len(sources)==4
total=rows=clips=0
for s in sources:
 h,track=stream(s)
 gaps={};n=0
 for c in h['clips']:
    data=track[c['first']:c['first']+c['n']]
    active=data[data[:,24,0]>0]
    if not len(active):continue
    item=c['key'].partition('-')[2]
    n+=len(active)
    tips=active[:,[2,5,8,11]]
    xyz=np.concatenate([tips,np.ones((*tips.shape[:2],1))],axis=-1)@active[:,25:]
    shape=active[:,24,None]
    gap=np.abs(xyz)-np.abs(shape)
    cylinder=shape[:,0,2]>0.
    gap[cylinder,:,0]=np.linalg.norm(xyz[cylinder][:,:,[0,2]],axis=-1)-shape[cylinder,:,0]
    gap[cylinder,:,2]=0
    gap=np.linalg.norm(np.maximum(gap,0),axis=-1)
    gaps.setdefault(item,[]).extend(gap)
 assert .825<h['handScale']<.831
 rows+=h['h']
 clips+=len(h['clips'])
 total+=n
 assert set(gaps)==(set(solids) if 'student' in s.name else set()),s.name
 for k,x in gaps.items():
    # Unsigned gaps measure bone centres in prop space, not a clearance
    # between skin surfaces. Check all four digits separately for slip.
    v=np.asarray(x)
    spread=float(np.ptp(v,axis=0).max())
    assert v.min()>.010 and v.max()<.030,(s.name,k,'contact',v.min(),v.max())
    assert spread<.0001,(s.name,k,'slip',spread)
    print(s.name,k,len(v),'samples, max change %.5f mm'%(spread*1000))
print(len(sources),'rigs,',clips,'clips,',rows,'frames,',total,'grip samples')
