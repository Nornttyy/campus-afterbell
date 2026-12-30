"""Combine the user's web font ranges into standalone Unity faces.
Install fonttools and brotli to regenerate. The builds carry the merged TTFs."""
import os,shutil
from pathlib import Path
from fontTools.ttLib import TTFont
root=Path(__file__).resolve().parent.parent
base=Path(os.environ.get('CAMPUS_WEB',root.parent/'campus-afterbell'/'dist'))/'assets'/'fonts'
dest=root/'Assets/Campus/Resources'
licenses=root/'ThirdParty'
licenses.mkdir(exist_ok=True)
for lic in base.glob('OFL*.txt'):shutil.copyfile(lic,licenses/lic.name)
for label,part in [('Notes','notes'),('Paper','paper')]:
    out=TTFont(base/'ZCOOLKuaiLe-Regular.ttf')
    faces=[TTFont(base/f'campus-{part}357.woff2'),TTFont(base/'campus-score356.woff2')]
    for face in faces:
        assert face['head'].unitsPerEm==out['head'].unitsPerEm
        for cp,s in face.getBestCmap().items():
            if face==faces[0] and cp<0x3400:continue
            if face==faces[1] and (cp!=32 and not 45<=cp<=58):continue
            name=out.getBestCmap().get(cp,'uni%04X'%cp)
            glyph=face['glyf'][s]
            assert not glyph.isComposite()
            out['glyf'][name]=glyph
            out['hmtx'][name]=face['hmtx'][s]
            for cmap in out['cmap'].tables:
                if cmap.isUnicode() and cp<65536:cmap.cmap[cp]=name
    for row in out['name'].names:
        if row.nameID in (1,3,4,6,16):
            row.string=('Afterbell'+label+(' Regular' if row.nameID in (3,4) else '')).encode(row.getEncoding())
    out.flavor=None
    out.save(dest/f'Campus{label}.ttf')
    print(label,len(out.getBestCmap()),len(faces[0].getBestCmap()),'custom glyphs')

