"""Check visible route continuity when the 7-segment road pool is reindexed.
Run on the -roadTest 1 replay directory. Requires Pillow.
"""
from PIL import Image,ImageChops,ImageStat
from pathlib import Path
import sys
root=Path(sys.argv[1])
def frame(key):
    with Image.open(root/(key+'.png')) as im:
        return im.convert('RGB')
def identical(first,second):
    a,b=frame(first),frame(second)
    assert a.size==b.size
    delta=ImageChops.difference(a,b)
    assert delta.getbbox() is None,(first,second,delta.getbbox(),delta.getextrema())
    print(first,second,'identical pixels',a.width*a.height)
for d in (48,336):
    identical('before-'+str(d),'route-%03d.000'%d)
identical('platform-start','platform-return')
def scenery(d):
    im=frame('route-%03d.000'%d)
    return im.crop((0,0,im.width,int(im.height*5/12)))
variation=sum(ImageStat.Stat(ImageChops.difference(scenery(0),scenery(336))).mean)/3
assert variation>4.5,'visible city was recycled verbatim'
print('skyline variation per channel at 336 m',round(variation,4))

