"""Pin the exact small subset of the owner's web scripts used by the rule compiler."""
import hashlib, json, shutil, os
from pathlib import Path
tools=Path(__file__).resolve().parent
web=Path(os.environ.get('CAMPUS_WEB',tools.parent.parent/'campus-afterbell/dist')).resolve()
dest=tools/'WebSources'
sources=json.loads((tools/'Rules/sources.json').read_text())
for file in ['vendor/peerjs-LICENSE.txt','foley-audio54.js']: sources[file]=None
for name,expected in sources.items():
    src=(web/name).resolve()
    if web not in src.parents or not name.endswith(('.txt','.js')): raise ValueError(name)
    p=dest/'dist'/name
    if expected and hashlib.sha256(src.read_bytes()).hexdigest()!=expected:
        raise ValueError('Rebuild from the matching revision first: '+name)
    p.parent.mkdir(parents=True,exist_ok=True)
    shutil.copyfile(src,p)
(dest/'package.json').write_text('{"private":true,"type":"module"}\n')
p=dest/'server';p.mkdir(parents=True,exist_ok=True)
for name in ('server.js','room-simulation.js'): shutil.copyfile(web.parent/'server'/name,p/name)
print('Pinned',len(sources),'rule inputs plus room server')

