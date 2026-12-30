"""Regress furniture in a rendered QA player, with optional web captures."""
import argparse
import json
from pathlib import Path
from PIL import Image
import numpy as np

args = argparse.ArgumentParser()
args.add_argument('shots', type=Path)
args.add_argument('--reference', type=Path)
opt = args.parse_args()
shots = json.loads(Path(__file__).with_suffix('.json').read_text())['views']

def read(folder, key):
    with Image.open(folder / key) as src:
        if src.size != (1280, 720):
            raise ValueError(f"Unexpected image size for {key}")
        return np.asarray(src.convert('L'), dtype='f')

for view in shots:
    name = 'chair-' + view['map'] + '-' + view['id'] + '.png'
    frame = read(opt.shots, name)
    if not np.isfinite(frame).all() or np.ptp(frame) < 12:
        raise ValueError('Invalid capture ' + name)
    if view['id'] != 'back':
        continue
    # At 52 degrees in layout 73 this rectangle is entirely on the tube.
    # Compare a dark band to the moving reflected window, not the floor.
    def sample(image):
        band = image[553:573, 418:430].mean()
        rim = image[553:573, 434:437].mean()
        return np.array([band, rim])
    actual = sample(frame)
    print('Tube, reflected rim', actual.round(1))
    if not (117 < actual[0] < 178 and actual[1] - actual[0] > 8):
        raise AssertionError('Clipped or flat steel')
    if opt.reference:
        reference = sample(read(opt.reference, name))
        print('Web tube, reflected rim', reference.round(1))
        if np.amax(np.abs(actual - reference)) > 12:
            raise AssertionError('Steel response differs from reference')
print(len(shots), 'camera checks')
