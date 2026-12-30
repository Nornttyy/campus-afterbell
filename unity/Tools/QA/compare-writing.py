"""Compare Unity's actual hand uniform transform with 300 web frames per board.

Use TAKE=.../writing-source.js node Tools/export.mjs against the web project.
Set CLUB=1 for the second set. Pass the folder from the -writingTest QA run.
"""
import argparse, csv, json, math
from pathlib import Path
parser=argparse.ArgumentParser()
parser.add_argument('folder',type=Path)
parser.add_argument('--club',action='store_true')
args=parser.parse_args()
file=('club-' if args.club else '')+'writing.json'
source=Path(__file__).resolve().parents[2]/'BuildCache/actors'/file
if not source.exists():
    import gzip
    data=json.loads(gzip.decompress((Path(__file__).parent/(file+'.gz')).read_bytes()))
else:
    data=json.loads(source.read_bytes())
problems=[]
for room,report in data.items():
    with open(args.folder/(room+'-writing.tsv')) as f:
        rows=list(csv.DictReader(f,delimiter='\t'))
    ref=report['frames']
    assert len(rows)==len(ref)==300
    distances=[]
    for actual,expected in zip(rows,ref):
        assert abs(float(actual['t'])-expected['t'])<6e-6
        pos=[float(actual[k]) for k in 'xyz']
        distances.append(math.dist(pos,expected['pos'])*1000)
        assert expected['torch']==(room=='night')
    mean=sum(distances)/len(distances)
    mx=max(distances)
    peak=distances.index(mx)
    print(room, 'mm avg/p95/peak',*(round(i,3) for i in (mean,sorted(distances)[284],mx)),'at',peak+1)
    if mx>4 or mean>1:
        print('sample',rows[peak],ref[peak]['pos'])
        problems.append(room)
assert not problems,problems

