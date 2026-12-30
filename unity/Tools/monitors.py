"""Export locally authored screen coordinates and UI surfaces."""
from pack import root,out,emit
from pathlib import Path
import os,json,shutil
cache=root/'BuildCache'/'actors'
web=Path(os.environ.get('CAMPUS_WEB',root.parent/'campus-afterbell'/'dist'))
source=web/'assets'/'computer'
pack=sorted(cache.glob('pc-*.png'))
data=[f.read_bytes() for f in pack]
emit(out/'monitors.tex',{'images':[dict(key=f.stem[3:],n=len(d)) for f,d in zip(pack,data)]},data,0)
info=json.loads((cache/'monitors.json').read_text())
assert len(info['layouts'])==3 and all(layout['panels'][-1]['id']==-1 for layout in info['layouts'])
(root/'Assets/Campus/Resources/Displays.txt').write_text(json.dumps(info,separators=(',',':'),ensure_ascii=False))
shutil.copyfile(source/'valorant-zmjjkk-2024.mp4',out/'replay.mp4')
shutil.copyfile(source/'sources56.json',root/'Tools/monitors.sources.json')
for layout in info['layouts']:print(layout['key'],len(layout['panels'])-1,layout['panels'][-1])
