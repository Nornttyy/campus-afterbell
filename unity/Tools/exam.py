"""Extract printable material layers independently from the held card pose."""
import json
from pack import root,out,emit
base=root/'BuildCache/actors'
files=sorted(base.glob('exam-slip*.png'))+[base/'exam-page00.png',base/'exam-page10.png']
assert len(files)==14
data=[p.read_bytes() for p in files]
meta=json.loads((base/'studentView.json').read_text())
card=next(p for p in meta['nodes'] if p['name']=='answer-card-in-hand')
tex=card['parts'][0]['tex'].split('.')[0]
emit(out/'sheets.tex',{'images':[{'key':p.stem[5:],'n':len(buf)}for p,buf in zip(files,data)]},data,0)
(root/'Assets/Campus/Resources/CardSurface.txt').write_text(tex)
print('Exam print atlas',sum(map(len,data)),tex)
