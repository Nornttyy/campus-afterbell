"""Bake the daylight terrazzo and the field sky used by the game."""
import math
import random

from PIL import Image, ImageChops, ImageDraw, ImageFilter

from materials_school91 import DEST, base, periodic_noise, polygon


def terrazzo():
    # 2.22 metres per repeat. At a pupil's eye height the larger inclusions
    # are distinguishable even in the 640-wide gameplay recording at 03:09.
    rng = random.Random(24903)
    size = 896
    concrete = base((size, size), (186, 186), '#a9a59b', '#b7b5a9')
    draw = ImageDraw.Draw(concrete)
    palette = [(216, 214, 199), (198, 196, 184), (161, 160, 147),
               (136, 139, 128), (115, 119, 108), (191, 180, 148)]
    for count, low, high in [(5500, .65, 2.0), (1250, 2.3, 5.8), (590, 5.5, 12.5), (36, 12, 17)]:
        for _ in range(count):
            x, y = rng.uniform(0, size), rng.uniform(0, size)
            radius, ratio = rng.uniform(low, high), rng.uniform(.49, .96)
            angle, sides = rng.random() * math.tau, rng.choice((4, 5, 5, 6, 7))
            cosine, sine = math.cos(angle), math.sin(angle)
            corners = []
            for j in range(sides):
                a = (j + rng.uniform(-.12, .12)) * math.tau / sides
                length = radius * rng.uniform(.72, 1)
                u, v = length * math.cos(a), length * ratio * math.sin(a)
                corners.append((x + u*cosine - v*sine, y + u*sine + v*cosine))
            color = rng.choices(palette, (20, 22, 21, 19, 12, 6))[0]
            polygon(draw, corners, color, size, size)
    concrete.save(DEST / 'classroom-terrazzo249.webp', quality=89, method=6)


def smooth(lo, hi, value):
    x = min(1, max(0, (value-lo)/(hi-lo)))
    return x*x*(3-2*x)


def field_sky():
    # A horizontal bank of cumulus clouds. Looking towards the horizon
    # compresses their apparent spacing and height without a painted seam.
    size = 768
    rng = random.Random(24908)
    cloud = Image.new('L', (size, size))
    for _ in range(46):
        cx, cy = rng.randrange(size), rng.randrange(size)
        direction = rng.random() * math.tau
        extent = rng.uniform(23, 49)
        for _ in range(rng.randrange(7, 13)):
            along, across = rng.uniform(-extent, extent), rng.uniform(-extent, extent)*.38
            x = cx + math.cos(direction)*along - math.sin(direction)*across
            y = cy + math.sin(direction)*along + math.cos(direction)*across
            radius = rng.uniform(.28, .68)*extent
            reach = math.ceil(radius)
            lobe = Image.new('L', (2*reach+1, 2*reach+1))
            lobe.putdata([round(234*max(0, 1-((i-reach)**2+(j-reach)**2)/radius**2)**.62)
                          for j in range(lobe.height) for i in range(lobe.width)])
            for dx in (-size, 0, size):
                for dy in (-size, 0, size):
                    at = (round(x)+dx-reach, round(y)+dy-reach)
                    box = (at[0], at[1], at[0]+lobe.width, at[1]+lobe.height)
                    if box[2] > 0 and box[3] > 0 and box[0] < size and box[1] < size:
                        cloud.paste(ImageChops.lighter(cloud.crop(box), lobe), at)
    detail = periodic_noise((size, size), 98, 98)
    heights = Image.blend(cloud, detail, .12).filter(ImageFilter.GaussianBlur(.46))
    raw = heights.load()
    warp_x = periodic_noise((size, size), 31, 31).load()
    warp_y = periodic_noise((size, size), 27, 27).load()
    relief = Image.new('L', (size, size))
    relief.putdata([raw[(x+round((warp_x[x,y]-128)*.046)) % size,
                        (y+round((warp_y[x,y]-128)*.046)) % size]
                    for y in range(size) for x in range(size)])
    # The field below stores each cloud's local height. Integrate through
    # the whole volume so its silhouette stays continuous at grazing angles.
    height_map = relief.tobytes()
    normals = ImageChops.subtract(relief, ImageChops.offset(relief, -7, 4), scale=1, offset=128).tobytes()
    slices = 40
    thickness = 15
    levels = []
    for i in range(slices):
        fraction = (i+.5)/slices
        levels.append((93+fraction*thickness, round(24+177*fraction**1.15), .23+.52*fraction))
    w, rows = 2048, 1024
    angles = [(math.cos(i*math.tau/w), math.sin(i*math.tau/w)) for i in range(w)]
    sky = Image.new('RGB', (w, rows))
    pixels = sky.load()
    cloud_base = (193,218,209)
    cloud_sun = (62,37,40)
    for y in range(rows):
        alt = (.5-(y+.5)/rows)*math.pi
        rise = max(0, math.sin(alt))
        grad = min(1, rise/.65)**.65
        clear = tuple(a+(b-a)*grad for a,b in zip((179, 232, 211), (62, 222, 217)))
        fade = smooth(.05, .16, rise)
        if not fade:
            sky.paste(tuple(map(round,clear)), (0,y,w,y+1))
            continue
        path = [(height/math.tan(alt), cutoff, light) for height,cutoff,light in levels]
        opacity = [1-math.exp(-.43*(thickness/slices)/rise*smooth(0,70,density)) for density in range(256)]
        for x, (c,s) in enumerate(angles):
            transmission, lit = 1.0, 0.0
            for distance,cutoff,light in path:
                u,v = int(308+distance*c) % size, int(405+distance*s) % size
                index = v*size+u
                density = height_map[index]-cutoff
                if density <= 0:
                    continue
                weight = transmission*opacity[density]
                # The sun grazes the top and one side of each cloud.
                lit += weight*(light+.57*normals[index]/255)
                transmission -= weight
                if transmission < .008:
                    break
            covered = 1-transmission
            pixels[x,y] = tuple(round(a+(covered*(b-a)+lit*d)*fade) for a,b,d in zip(clear,cloud_base,cloud_sun))
    sky.save(DEST / 'playground-sky249.webp', quality=92, method=6)


if __name__ == '__main__':
    terrazzo()
    field_sky()
