"""Report, in cm, renderer-space anchor differences at a common simulation tick.
Separate sources for game positions and visual animation are intentional.
"""
from pathlib import Path
from statistics import mean
from collections import defaultdict
import json,math,csv,sys
root=Path(__file__).resolve().parents[2]
folder=Path(sys.argv[1])
instrumented='--continuous' in sys.argv
record="continuous.json" if instrumented else "seen51.json"
source=json.loads((root/'BuildCache/actors'/record).read_text())
records=[]
for key,snap in source.items():
    name=folder/(key+'-pose.tsv')
    if not name.exists():continue
    with name.open() as stream:
        for r in csv.DictReader(stream,delimiter='\t'):
            a=snap.get(r['id'])
            if not a:continue
            anchor=r['anchor']
            pos=a['origin'] if anchor=='origin' else a['marks'].get(anchor)
            if not pos:continue
            dst=[float(r[k]) for k in 'xyz']
            d=[100*(dst[i]-pos[i])for i in range(3)]
            records.append(dict(scene=key,id=r['id'],variant=a['variant'],model=r['model'],source=a['mood'],motion=r['animation'],
                marker=anchor,dx=round(d[0],2),dy=round(d[1],2),dz=round(d[2],2),distance=round(math.hypot(*d),2)))
with (folder/('joint-continuous.csv' if instrumented else 'joint-errors.csv')).open('w') as f:
    writer=csv.DictWriter(f,list(records[0]));writer.writeheader();writer.writerows(records)
for k in source:
    parts=[r for r in records if r['scene']==k]
    if not parts:continue
    print(k,len(parts),', '.join(label+' '+str(round(mean(err),2))for label,category in [('head',['Head']),('wrists',['LeftHand','RightHand']),('heels',['LeftFoot','RightFoot'])]if(err:=[r['distance']for r in parts if r['marker']in category])))
print('largest head offsets (centimeters)')
for r in sorted([v for v in records if v['marker']=='Head'],key=lambda v:-v['distance'])[:12]:
    print(*r.values())
