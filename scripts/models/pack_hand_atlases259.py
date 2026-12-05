"""Keep the original hand UVs and texel density without shipping an entire body painting."""
import gzip
import json
import struct
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ASSETS = Path(__file__).resolve().parents[2] / "dist/assets"
PACK = ASSETS / "stream93"


def glb(path):
    raw = path.read_bytes()
    if raw.startswith(b"\x1f\x8b"):
        raw = gzip.decompress(raw)
    length = struct.unpack_from("<I", raw, 12)[0]
    return json.loads(raw[20:20 + length]), raw[28 + length:]


def accessor(doc, data, index):
    spec = doc["accessors"][index]
    view = doc["bufferViews"][spec["bufferView"]]
    dtype = {5123: "<u2", 5125: "<u4", 5126: "<f4"}[spec["componentType"]]
    dims = {"VEC2": 2, "SCALAR": 1}[spec["type"]]
    step = np.dtype(dtype).itemsize
    return np.ndarray((spec["count"], dims), dtype=dtype, buffer=data,
                      offset=view.get("byteOffset", 0) + spec.get("byteOffset", 0),
                      strides=(view.get("byteStride", dims * step), step))


def bake(role, paths):
    grid = 128
    mask = Image.new("L", (grid, grid))
    draw = ImageDraw.Draw(mask)
    image_path = None
    for path in paths:
        doc, data = glb(path)
        source = (path.parent / doc["images"][0]["uri"]).resolve()
        assert image_path in (None, source)
        image_path = source
        for mesh in doc["meshes"]:
            for primitive in mesh["primitives"]:
                uv = accessor(doc, data, primitive["attributes"]["TEXCOORD_0"])
                indices = accessor(doc, data, primitive["indices"]).reshape(-1, 3)
                assert np.min(uv) >= -0.001 and np.max(uv) <= 1.001
                xy = (uv * grid).astype(int)
                for triangle in xy[indices]:
                    draw.polygon(triangle.flatten().tolist(), fill=255)
    original = Image.open(image_path).convert("RGB")
    # Two full tiles of unchanged pixels around every triangle cover borders and
    # anisotropic sampling. Unused tiles preserve their local average for far mips.
    coverage = mask.filter(ImageFilter.MaxFilter(5)).resize(original.size, Image.Resampling.NEAREST)
    mean = original.resize((grid, grid), Image.Resampling.BOX).resize(original.size, Image.Resampling.NEAREST)
    atlas = Image.composite(original, mean, coverage)
    dst = ASSETS / "materials" / (role + "-hands259.webp")
    atlas.save(dst, lossless=True, method=6)
    decoded = np.asarray(Image.open(dst))
    kept = np.asarray(coverage) > 0
    assert np.array_equal(decoded[kept], np.asarray(original)[kept])
    print(role, f"{kept.mean():.1%} of original atlas sampled and padded", dst.stat().st_size)


if __name__ == "__main__":
    manifest = json.loads((PACK / "models.json").read_text())
    bake("teacher", [PACK / manifest[f"teacher-hand-{s}-v1"] for s in ("left", "right")])
