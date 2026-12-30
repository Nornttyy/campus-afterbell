"""Pair QA screen captures with actual packed sample ids. Run after PALM_QA=1."""
from pathlib import Path
import json,sys
import numpy as np
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from animate import read, base, clip_indices

def build(role):
    name='palm-'+role
    m,_,a=read(role+'View')
    skeleton=np.zeros(m['count'],bool)
    for obj in m['nodes']:
        if obj['slot']:skeleton[[b['id'] for b in obj['bones']]]=True
    active=np.any(a!=0,axis=(2,3))
    targets=json.loads((base/(name+'.json')).read_text())
    clips={c['key']:c for c in m['clips']}
    for f in targets['checks']:
        c=clips[f['clip']]
        t=clip_indices(c,a,skeleton if skeleton.any() else active[c['first']])-c['first']
        if f['j'] not in t and len(t)>1:raise ValueError((c['key'],f['j'],t))
        f['sample']=int(np.argmin(abs(t-f['j'])))
    if not targets['checks']:raise ValueError('Empty shot list')
    print(name,len(targets['checks']),'views')
    Path(__file__).with_name(name+'.json').write_text(json.dumps(targets,separators=(',',':'))+'\n')
if __name__=='__main__':
    for role in sys.argv[1:] or ['student']:build(role)

