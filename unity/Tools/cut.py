"""Composite art exported by the existing title renderer, without screen scaling."""
from animate import base, pack_images, out
images=sorted(base.glob('cut-*.webp'))
if len(images)!=10: raise ValueError('Expected five sets of plate and title textures')
pack_images(images,out/'cut.tex')
