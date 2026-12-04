#!/usr/bin/env python3
"""Relic 6 of 7: the knot -> relic_knot.glb

A dark brown rope tied in a trefoil, with one gold cord spiralling the whole
length. The user's reference was an overhand knot, but a loose overhand reads
as a squiggle at ring distance, so this is the compact closed form.

The gold is a real tube sitting proud of the rope, not a stripe: the same
lesson as the flat stone -- a flush inlay on a curved surface disappears from
the game's low camera.

Two materials, STONE-free: ROPE takes the dream colour and the glow, GOLD
rides the shared recipe. Header/helpers lifted from flatstone.py.
"""
import json
import math
import struct

ROPE, GOLD = 0, 1
COLORS = {
    ROPE: (0.141, 0.090, 0.031),   # #241708, near-black hemp: the game adds the
    #                                 dream colour as emissive at 0.3, and a warm
    #                                 amber lift turns anything lighter into tan
    GOLD: (0.949, 0.757, 0.306),   # #f2c14e, the set's gold
}
METAL = {ROPE: (0.0, 0.9), GOLD: (0.55, 0.34)}

R_MAIN, R_TWINE = 0.80, 0.16       # twine is ->23% of the rope: 15% vanished, 30% blobbed
NSEG = 110                         # samples along the curve
SIDES = 8                          # 6 read as a flat ribbon, 8 still faceted
WRAPS = 10                         # integer, or the spiral does not close at the seam


def vsub(a, b): return (a[0] - b[0], a[1] - b[1], a[2] - b[2])
def vadd(a, b, s=1.0): return (a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s)
def vdot(a, b): return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
def vcross(a, b): return (a[1] * b[2] - a[2] * b[1],
                          a[2] * b[0] - a[0] * b[2],
                          a[0] * b[1] - a[1] * b[0])
def vnorm(a):
    l = math.sqrt(vdot(a, a)) or 1.0
    return (a[0] / l, a[1] / l, a[2] / l)
def face_n(p0, p1, p2): return vnorm(vcross(vsub(p1, p0), vsub(p2, p0)))

TRIS = []


def emit(p0, p1, p2, color, inside):
    """Keep the winding facing away from `inside`, a point on the tube's core.

    Emitting from a parametric frame means half the quads come out inverted;
    the core point is the one reference that is right for every quad."""
    if vdot(face_n(p0, p1, p2), vsub(p0, inside)) < 0:
        p1, p2 = p2, p1
    TRIS.append((p0, p1, p2, color))


# ---------------------------------------------------------------- the curve
def curve(t):
    """Trefoil, unit-ish. cloverleaf as an overhand knot closed on itself."""
    s, c = math.sin(t), math.cos(t)
    # the lobes are pulled in (1.8, not 2) so the coils sit against each other:
    # at 2 the knot read as a loose pretzel with air through the middle
    return (s + 1.8 * math.sin(2 * t),
            c - 1.8 * math.cos(2 * t),
            -math.sin(3 * t) * 1.2)


def frame(t, eps=1e-3):
    p = curve(t)
    d = vnorm(vsub(curve(t + eps), curve(t - eps)))
    up = (0.0, 1.0, 0.0) if abs(d[1]) < 0.9 else (0.0, 0.0, 1.0)
    n = vnorm(vcross(d, up))
    return p, d, n, vnorm(vcross(d, n))


def tube(rad, sides, color, ang=None, lift=0.0, phase=0.0):
    """Sweep a polygon along the curve; `ang` tilts the ring for the twine."""
    rings, cores = [], []
    for i in range(NSEG + 1):
        t = 2 * math.pi * i / NSEG
        p, d, n, b = frame(t)
        if ang is not None:                       # spiral: rotate the frame
            a = ang(i / NSEG) + phase
            ca, sa = math.cos(a), math.sin(a)
            n, b = (vnorm((n[0] * ca - b[0] * sa, n[1] * ca - b[1] * sa,
                           n[2] * ca - b[2] * sa)),
                    vnorm((n[0] * sa + b[0] * ca, n[1] * sa + b[1] * ca,
                           n[2] * sa + b[2] * ca)))
        centre = vadd(p, n, lift)
        rings.append([vadd(vadd(centre, n, math.cos(2 * math.pi * k / sides) * rad),
                           b, math.sin(2 * math.pi * k / sides) * rad)
                      for k in range(sides)])
        cores.append(p)
    for i in range(NSEG):
        A, B = rings[i], rings[i + 1]
        core = ((cores[i][0] + cores[i + 1][0]) / 2,
                (cores[i][1] + cores[i + 1][1]) / 2,
                (cores[i][2] + cores[i + 1][2]) / 2)
        for k in range(sides):
            k2 = (k + 1) % sides
            emit(A[k], A[k2], B[k2], color, core)
            emit(A[k], B[k2], B[k], color, core)


def build():
    tube(R_MAIN, SIDES, ROPE)
    # the cord rides in the rope's surface: lifted a hair past the radius so the
    # bead of it stands proud of the facets instead of sinking between them
    # half-embedded read as edge trim: the bead's centre has to sit outside the
    # rope's radius or only a sliver of gold shows on each facet
    tube(R_TWINE, 5, GOLD, ang=lambda f: 2 * math.pi * WRAPS * f,
         lift=R_MAIN + R_TWINE * 0.45)


def normalize():
    xs = [p[0] for t in TRIS for p in t[:3]]
    ys = [p[1] for t in TRIS for p in t[:3]]
    zs = [p[2] for t in TRIS for p in t[:3]]
    k = 120.0 / max(max(xs) - min(xs), max(zs) - min(zs))
    cx = (min(xs) + max(xs)) / 2
    cz = (min(zs) + max(zs)) / 2
    cy = (min(ys) + max(ys)) / 2
    TRIS[:] = [tuple(((p[0] - cx) * k, (p[1] - cy) * k, (p[2] - cz) * k)
                     for p in t[:3]) + (t[3],) for t in TRIS]


def lin(c):
    return round(c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4, 4)


def write_glb(path):
    groups = {ROPE: [], GOLD: []}
    for t in TRIS:
        groups[t[3]].append(t)
    buf, views, accessors, prims = bytearray(), [], [], []
    for key in (ROPE, GOLD):
        pos, nrm = [], []
        for (p0, p1, p2, _) in groups[key]:
            n = face_n(p0, p1, p2)
            for p in (p0, p1, p2):
                pos += list(p)
                nrm += list(n)
        at = []
        for data in (pos, nrm):
            while len(buf) % 4:
                buf.append(0)
            off = len(buf)
            buf += struct.pack("<%df" % len(data), *data)
            views.append({"buffer": 0, "byteOffset": off,
                          "byteLength": len(data) * 4, "target": 34962})
            acc = {"bufferView": len(views) - 1, "componentType": 5126,
                   "count": len(data) // 3, "type": "VEC3"}
            if not at:
                acc["min"] = [min(data[i::3]) for i in range(3)]
                acc["max"] = [max(data[i::3]) for i in range(3)]
            accessors.append(acc)
            at.append(len(accessors) - 1)
        prims.append({"attributes": {"POSITION": at[0], "NORMAL": at[1]},
                      "material": key, "mode": 4})
    while len(buf) % 4:
        buf.append(0)
    names = ("Rope", "Gold")
    gltf = {
        "asset": {"version": "2.0", "generator": "relics/knot.py"},
        "scene": 0, "scenes": [{"nodes": [0]}],
        "nodes": [{"mesh": 0, "name": "Knot"}],
        "meshes": [{"name": "Knot", "primitives": prims}],
        "materials": [{"name": names[k], "pbrMetallicRoughness": {
            "baseColorFactor": [*map(lin, COLORS[k]), 1.0],
            "metallicFactor": METAL[k][0], "roughnessFactor": METAL[k][1]},
            "doubleSided": False} for k in (ROPE, GOLD)],
        "bufferViews": views, "accessors": accessors,
        "buffers": [{"byteLength": len(buf)}],
    }
    js = json.dumps(gltf, separators=(",", ":")).encode()
    js += b" " * ((4 - len(js) % 4) % 4)
    glb = struct.pack("<4sII", b"glTF", 2, 12 + 8 + len(js) + 8 + len(buf))
    glb += struct.pack("<I4s", len(js), b"JSON") + js
    glb += struct.pack("<I4s", len(buf), b"BIN\x00") + bytes(buf)
    open(path, "wb").write(glb)


if __name__ == "__main__":
    build()
    normalize()
    xs = [p[0] for t in TRIS for p in t[:3]]
    ys = [p[1] for t in TRIS for p in t[:3]]
    zs = [p[2] for t in TRIS for p in t[:3]]
    gold = sum(1 for t in TRIS if t[3] == GOLD)
    assert len(TRIS) > 400, len(TRIS)
    assert gold > 300, "no gold cord"
    # a knot has to be roughly as tall as it is wide, or it reads as a disc
    assert 0.6 < (max(ys) - min(ys)) / (max(xs) - min(xs)) < 1.6
    for p0, p1, p2, _ in TRIS:
        for p in (p0, p1, p2):
            assert all(math.isfinite(v) for v in p)
        assert vdot(face_n(p0, p1, p2), face_n(p0, p1, p2)) > 0.5
    write_glb("relic_knot.glb")
    raw = open("relic_knot.glb", "rb").read()
    magic, ver, total = struct.unpack("<4sII", raw[:12])
    assert magic == b"glTF" and ver == 2 and total == len(raw)
    print(f"tris={len(TRIS)} gold={gold} size={total / 1024:.1f}KB "
          f"w={max(xs) - min(xs):.0f} h={max(ys) - min(ys):.0f} d={max(zs) - min(zs):.0f}")
