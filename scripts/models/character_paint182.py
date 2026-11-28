"""Colour and seam artwork for the five classroom atlases, in bind-pose metres."""
import numpy as np
from PIL import Image, ImageFilter


def ramp(lo, hi, x):
    t = np.clip((x-lo)/(hi-lo), 0, 1)
    return t*t*(3-2*t)


def mark(distance, half_width):
    return 1-ramp(half_width*.55, half_width, np.abs(distance))


def ink(rgb, color, coverage):
    return rgb + (np.asarray(color)-rgb)*coverage[:,None]


def contour_pass(image):
    # Narrow the transition between two existing paints, limited to the
    # neighbouring colours. A flat cheek or a soft lighting gradient stays soft.
    base = Image.fromarray(image)
    low = base.filter(ImageFilter.GaussianBlur(2.8))
    lo = base.filter(ImageFilter.MinFilter(3))
    hi = base.filter(ImageFilter.MaxFilter(3))
    result = image.copy()
    for y in range(0, base.height, 128):
        box = (0, y, base.width, min(y+128, base.height))
        src = image[y:box[3]].astype(np.float32)
        diff = src-np.asarray(low.crop(box))
        gain = ramp(3, 15, np.max(np.abs(diff), axis=2))[:,:,None]
        result[y:box[3]] = np.clip(src+1.1*diff*gain, np.asarray(lo.crop(box)), np.asarray(hi.crop(box))).round()
    return result


BADGES = {
    "student-boy-v4": (.136, 1.038),
    "student-girl-v4": (.099, 1.063),
    "student-glasses-v2": (.143, 1.018),
    "student-ponytail-v1": (.089, 1.030),
}


def school_crest(rgb, x, y, front):
    # Paint over the old embroidered patch including the gray baked halo.
    area = (1-ramp(.030,.045,abs(x)))*(1-ramp(.031,.044,abs(y)))
    white = np.clip(rgb.max(axis=1), 241, 249)
    rgb = ink(rgb, np.column_stack((white,white,white+1)), front*area)
    # A small gold shield bearing an open blue book. The sides taper to a point.
    edge = np.maximum.reduce((abs(x)-(.019-.012*(1-ramp(-.020,-.009,y))),
                              y-.021+.18*abs(x), -.024+.42*abs(x)-y))
    shield = 1-ramp(-.0008,.0008,edge)
    rgb = ink(rgb, [245,197,71], front*shield)
    book_y = y-.005-.35*abs(x)
    leaf = np.maximum.reduce((abs(x)-.0115, .0013-abs(x), book_y-.002, -.012-book_y))
    return ink(rgb,[49,110,160],front*shield*(1-ramp(-.0006,.0006,leaf)))


def student_ink(name, points, rgb, blue):
    x,y,z,weight = points.T
    ax = np.abs(x)
    dye = rgb[:,2]-rgb[:,0]
    # Separate white cotton from blue dye at their painted boundary. Reuse
    # local luminance for folds on both sides and keep warm skin/crest pigments.
    coverage = ramp(.72,.97,weight)*ramp(.16,.21,y)*(1-ramp(1.17,1.21,y))
    dyed = ramp(61,116,dye)
    white_shade = np.clip(rgb.max(axis=1)/249, .83, 1.02)
    blue_shade = np.clip(rgb[:,2]/249, .80, 1.025)
    painted = (np.array([247,247,246])*white_shade[:,None]*(1-dyed[:,None])
               +np.asarray(blue)*blue_shade[:,None]*dyed[:,None])
    boundary = ramp(7,41,dye)*(1-ramp(134,190,dye))
    rgb = ink(rgb, painted, coverage*boundary*.96)

    # The lower jacket has two slanted welt pockets. Use the same front
    # surface on either side of the zipper, including across split UV islands.
    front = coverage*ramp(.052,.10,z)*ramp(.108,.119,ax)*(1-ramp(.166,.177,ax))
    welt = y-(.744+.91*(ax-.116))
    rgb = ink(rgb, [29,98,180], front*mark(welt,.0039)*dyed*.82)
    rgb = ink(rgb, [127,189,247], front*mark(welt-.0052,.0024)*dyed*.70)
    # A narrow sewn line at the top of the ribbed waistband.
    hem = y-(.697+.011*ramp(.075,.21,ax))
    rgb = ink(rgb,[24,96,184], coverage*dyed*mark(hem,.0034)*(1-ramp(.20,.23,ax))*.63)
    cx,cy = BADGES[name]
    return school_crest(rgb,x-cx,y-cy,coverage*ramp(.005,.035,z))


def teacher_ink(points,rgb):
    x,y,z,weight = points.T
    front = ramp(-.002,.034,z)*ramp(.75,.98,weight)
    sage = ramp(135,199,rgb.min(axis=1))*(1-ramp(34,72,rgb[:,0]-rgb[:,2]))
    # Outline the existing pen pocket, with the bottom corners turning inward.
    # Erase the scanned pocket and pen together so their old soft silhouette
    # does not show through the new, metre-aligned design.
    centre = .101
    patch = (1-ramp(.061,.079,abs(x-centre)))*ramp(1.143,1.162,y)*(1-ramp(1.329,1.346,y))
    fabric_y = ramp(1.15,1.34,y)
    fabric = np.column_stack((216+4*fabric_y,224+4*fabric_y,207+3*fabric_y))
    rgb = ink(rgb,fabric,front*patch)
    side = abs(x-centre)
    width = .054-.009*(1-ramp(1.176,1.196,y))
    bottom = 1.173+.008*ramp(.023,.047,side)
    pocket = np.maximum(mark(side-width,.0032)*ramp(bottom-.002,bottom+.004,y)*(1-ramp(1.29,1.294,y)),
                        mark(y-bottom,.0033)*(1-ramp(width-.003,width,side)))
    lip = mark(y-(1.290+.028*(x-centre)),.0041)*(1-ramp(.046,.051,side))
    rgb = ink(rgb,[125,143,117],front*np.maximum(pocket*.63,lip*.74))
    pen_x = x-(centre+.007+.065*(y-1.29))
    barrel = mark(pen_x,.0055)*ramp(1.281,1.285,y)*(1-ramp(1.319,1.322,y))
    clip = mark(pen_x+.0053,.0019)*ramp(1.265,1.270,y)*(1-ramp(1.304,1.308,y))
    rgb = ink(rgb,[52,55,50],front*np.maximum(barrel,clip))
    rgb = ink(rgb,[162,165,152],front*barrel*mark(pen_x-.0021,.0013))
    hem = .875+.013*ramp(.10,.22,abs(x))-.004*ramp(0,.15,z)
    return ink(rgb,[151,164,139],sage*ramp(.75,.98,weight)*mark(y-hem,.0032)*.64)
