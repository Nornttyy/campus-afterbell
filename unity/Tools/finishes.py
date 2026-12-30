"""Preserve asset-space UVs and pack normal XY, roughness and metalness in one linear lookup."""
import hashlib, json
from functools import lru_cache
import numpy as np
from PIL import Image
from pack import maps

def finish_params(material):
    # The horizontal seam of a cylindrical label may legitimately pass through U=0.
    # Do not remap vertices to [0,1] before rasterization.
    wrap = int(bool(material.get('repeatU'))) | (2 if material.get('repeatV') else 0)
    layers = material.get('channels')
    if not layers:
        return wrap, ''
    encoded = json.dumps((layers, material.get('normalScale') or [1,1], material['flip']))
    return wrap, _channels(encoded)

@lru_cache(maxsize=None)
def _channels(encoded):
    layers,scale,flip = json.loads(encoded)
    dest = maps / 'images'
    file = 'linear-'+hashlib.sha256(encoded.encode()).hexdigest()[:24]+'.png'
    channels = []
    dims = None
    for layer in layers:
        if not layer:
            channels.append(None)
            continue
        with Image.open(dest/layer['image']) as original:
            im = original.convert('RGB')
            if dims is None:
                ratio = min(1.,512/max(im.size))
                dims = tuple(max(1,round(v*ratio)) for v in im.size)
            if layer['flip'] != flip:
                im = im.transpose(Image.Transpose.FLIP_TOP_BOTTOM)
            if im.size != dims:
                im = im.resize(dims,Image.Resampling.BOX)
            channels.append(np.asarray(im))
    normal,rough,metal = channels
    data = np.empty((dims[1],dims[0],4), np.uint8)
    data[:,:,:2] = 128
    if normal is not None:
        # UV inversion also inverts the bitangent. Account for the glTF normal scale.
        if not flip:
            scale[1] *= -1
        xy = (normal[:,:,:2].astype(np.float32)-127.5)*np.array(scale,dtype=np.float32)
        data[:,:,:2] = np.clip(np.rint(127.5+xy),0,255)
    data[:,:,2] = rough[:,:,1] if rough is not None else 255
    # An opaque half-range survives image loaders that premultiply alpha at decode.
    data[:,:,3] = 128+metal[:,:,2]//2 if metal is not None else 255
    Image.fromarray(data).save(dest/file, compress_level=5)
    return file

def factors(part):
    return max(.052,min(1.,part.get('roughness',.84))), max(0,min(1.,part.get('metal',0.)))

