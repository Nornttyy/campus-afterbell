"""Build optional role and POV bundles; textures already in stock are shared."""
import json
from animate import pack,roles,base
from pack import maps,out,pack_images
names=roles+['studentView','teacherView']
exported=set()
stock=set()
for name in names+['objects']:
    doc=json.loads((base/(name+'.json')).read_bytes())
    stock.update(p['tex'] for n in doc['nodes'] for p in n['parts'] if p['tex'])
for role in names:
    exported.update(pack('club-'+role))
extra=exported-stock
assert len(extra)>=5,'Missing workshop portraits'
pack_images([maps/'images'/name for name in sorted(extra)],out/'club.tex')
