#!/usr/bin/env python3
"""Relic 5 of 7: the flat stone -> relic_flatstone.glb

Kintsugi: a pale ice-blue slab, chipped at the rim, with the cracks filled in
gold. Cracks are real geometry, not a texture -- the reference the user sent
has chunky faceted inlays, and at ring distance a painted line would vanish
while a solid rod still catches the light.

Two materials, because the game keeps them apart: STONE takes the dream colour
and the glow, GOLD stays metallic. Header/helpers lifted from leaf.py.
"""
import json
import math
import struct

STONE, GOLD = 0, 1
COLORS = {
    STONE: (0.294, 0.353, 0.431),   # #4b5a6e, the reference slate pulled well down:
    #                                 the game adds the dream colour as emissive at 0.3,
    #                                 which lifts a pale stone back to near-white
    GOLD: (0.949, 0.757, 0.306),    # #f2c14e, the set's gold
}
# metalness 1.0 needs an env map the game does not have; 0.55 is the locked recipe
METAL = {STONE: (0.05, 0.85), GOLD: (0.55, 0.34)}

# ---------------------------------------------------------------- vector math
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
def centroid(p0, p1, p2):
    return ((p0[0] + p1[0] + p2[0]) / 3,
            (p0[1] + p1[1] + p2[1]) / 3,
            (p0[2] + p1[2] + p2[2]) / 3)

TRIS = []

def emit(p0, p1, p2, color, ref=None):
    n = face_n(p0, p1, p2)
    if ref is not None and vdot(n, vsub(centroid(p0, p1, p2), ref)) < 0:
        p1, p2 = p2, p1
    TRIS.append((p0, p1, p2, color))

# ---------------------------------------------------------------- the slab
N = 11                                  # an odd count keeps it from reading as a disc
JIT = [1.0, 0.92, 1.06, 0.88, 1.02, 0.95, 1.08, 0.90, 1.0, 0.94, 1.05]
BASE, WAIST, TOP = 0.0, 6.5, 17.0

def loop_at(y, r, phase=0.0):
    """Outline at height y; r scales the whole loop, jitter breaks the circle."""
    pts = []
    for k in range(N):
        a = phase + 2 * math.pi * k / N
        rr = r * JIT[k]
        pts.append((rr * math.cos(a) * 1.16, y, rr * math.sin(a)))
    return pts

def stitch(A, B, ref):
    for k in range(N):
        k2 = (k + 1) % N
        emit(A[k], A[k2], B[k2], STONE, ref)
        emit(A[k], B[k2], B[k], STONE, ref)

def build_stone():
    b = loop_at(BASE, 30.0)         # flat bottom, narrower than the waist
    w = loop_at(WAIST, 42.0, 0.09)  # widest at the bevelled rim, and rotated:
    t = loop_at(TOP, 34.0, 0.05)    # a phase shift puts a facet edge where the
    #                                 bevel would otherwise show a long seam
    mid = (0.0, 14.0, 0.0)
    stitch(b, w, mid)
    stitch(w, t, mid)
    # bottom cap and a gently domed top cap, each fanned from its centre
    low = (0.0, BASE, 0.0)
    for k in range(N):
        emit(low, b[(k + 1) % N], b[k], STONE, (0, BASE + 1, 0))
    crown = (0.0, TOP, 0.0)
    for k in range(N):
        emit(crown, t[k], t[(k + 1) % N], STONE, (0, TOP - 1, 0))  # ref BELOW the
    #   cap: a ref above it flips every triangle to face down and the top vanishes

def top_at(fx, fz):
    """Point on the top face: fractions of the top loop. The cap is a flat fan --
    a domed cap left the rods hovering over facets they never touched."""
    return (fx * 34.0 * 1.16, TOP, fz * 34.0)

def rim_at(fx, fz):
    """Same bearing, but on the waist loop -- where a crack spills over the edge."""
    k = math.hypot(fx, fz) or 1.0
    return (fx / k * 42.0 * 1.16, WAIST + 1.0, fz / k * 42.0)

def rod(a, b, w, up=0.3, down=2.2):
    """A gold vein between two surface points.

    Trapezoid, not a box: a flat plate flush with the stone is only edge-on
    from the game's low camera, so the vein stands 2 u proud with chamfered
    sides -- that reads as a raised gold seam from above and from the side.
    """
    d = vnorm(vsub(b, a))
    side = vcross(d, (0, 1, 0))
    if math.sqrt(vdot(side, side)) < 0.15:      # near-vertical: use z as the reference
        side = vcross(d, (0, 0, 1))
    side = vnorm(side)
    upv = vnorm(vcross(side, d))
    if upv[1] < 0:                  # side x d can point down; flip so "up" is up
        upv = (-upv[0], -upv[1], -upv[2])
    c = []
    for p in (a, b):
        for su, du, k in ((-1, -1, 1.15), (1, -1, 1.15), (1, 1, 0.7), (-1, 1, 0.7)):
            c.append(vadd(vadd(p, side, su * w * k), upv, du * (up if du > 0 else down)))
    for f in ((0, 1, 2, 3), (4, 7, 6, 5), (0, 4, 5, 1),
              (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)):
        p0, p1, p2, p3 = (c[i] for i in f)
        mid = ((p0[0] + p2[0]) / 2, (p0[1] + p2[1]) / 2, (p0[2] + p2[2]) / 2)
        emit(p0, p1, p2, GOLD, mid)
        emit(p0, p2, p3, GOLD, mid)

# crack routes as (fx, fz) on the top face; `spill` runs the last leg over the rim
CRACKS = [
    (dict(pts=[(-0.86, 0.10), (-0.46, 0.16), (-0.18, -0.14), (0.16, -0.22),
               (0.52, -0.10), (0.80, -0.30)], w=4.2, spill=False),),
    (dict(pts=[(-0.46, 0.16), (-0.42, 0.50), (-0.28, 0.78)], w=3.0, spill=False),),
    (dict(pts=[(0.16, -0.22), (0.34, 0.14), (0.30, 0.46), (0.42, 0.74)], w=2.4, spill=False),),
]

def cracks():
    for (c,) in CRACKS:
        pts = [top_at(fx, fz) for fx, fz in c["pts"]]
        if c["spill"]:
            fx, fz = c["pts"][-1]
            pts.append(rim_at(fx, fz))
        last = len(pts) - 2
        for j, (a, b) in enumerate(zip(pts, pts[1:])):
            d = vnorm(vsub(b, a))
            if j > 0:
                a = vadd(a, d, -c["w"] * 0.8)     # overlap the joints, so a bend is
            if j < last:                          # one seam -- but never the two
                b = vadd(b, d, c["w"] * 0.8)      # ends, or they poke out of the stone
            rod(a, b, c["w"])
    # one chunky patch where two cracks meet: the reference's widest gold is a
    # wedge, not a hairline, and a uniform stripe reads as a painted line
    wedge = [top_at(-0.46, 0.16), top_at(-0.30, 0.02), top_at(-0.52, 0.00)]
    rod(wedge[0], wedge[1], 6.0, up=0.35, down=2.4)
    rod(wedge[1], wedge[2], 6.0, up=0.35, down=2.4)

def build():
    build_stone()
    cracks()

def normalize():
    xs = [p[0] for t in TRIS for p in t[:3]]
    ys = [p[1] for t in TRIS for p in t[:3]]
    zs = [p[2] for t in TRIS for p in t[:3]]
    k = 120.0 / max(max(xs) - min(xs), max(zs) - min(zs))
    cx, cz = (min(xs) + max(xs)) / 2, (min(zs) + max(zs)) / 2
    TRIS[:] = [tuple((( (p[0] - cx) * k, (p[1] - min(ys)) * k, (p[2] - cz) * k)
                      for p in t[:3])) + (t[3],) for t in TRIS]

# ---------------------------------------------------------------- glb
def lin(c):
    return round(c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4, 4)

def write_glb(path):
    groups = {STONE: [], GOLD: []}
    for t in TRIS:
        groups[t[3]].append(t)
    buf, views, accessors, prims = bytearray(), [], [], []
    for key in (STONE, GOLD):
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
    names = ("Body", "Gold")
    gltf = {
        "asset": {"version": "2.0", "generator": "relics/flatstone.py"},
        "scene": 0, "scenes": [{"nodes": [0]}],
        "nodes": [{"mesh": 0, "name": "FlatStone"}],
        "meshes": [{"name": "FlatStone", "primitives": prims}],
        "materials": [{"name": names[k], "pbrMetallicRoughness": {
            "baseColorFactor": [*map(lin, COLORS[k]), 1.0],
            "metallicFactor": METAL[k][0], "roughnessFactor": METAL[k][1]},
            "doubleSided": False} for k in (STONE, GOLD)],
        "bufferViews": views, "accessors": accessors,
        "buffers": [{"byteLength": len(buf)}],
    }
    js = json.dumps(gltf, separators=(",", ":")).encode()
    js += b" " * ((4 - len(js) % 4) % 4)
    glb = struct.pack("<4sII", b"glTF", 2, 12 + 8 + len(js) + 8 + len(buf))
    glb += struct.pack("<I4s", len(js), b"JSON") + js
    glb += struct.pack("<I4s", len(buf), b"BIN\x00") + bytes(buf)
    open(path, "wb").write(glb)

# ---------------------------------------------------------------- self-check
if __name__ == "__main__":
    build()
    normalize()
    xs = [p[0] for t in TRIS for p in t[:3]]
    ys = [p[1] for t in TRIS for p in t[:3]]
    zs = [p[2] for t in TRIS for p in t[:3]]
    assert len(TRIS) > 120, len(TRIS)
    assert abs(min(ys)) < 0.02, min(ys)
    # a flat stone has to be wider than it is tall, or the ring reads as a boulder
    assert max(xs) - min(xs) > 2.2 * (max(ys) - min(ys)), (max(xs) - min(xs), max(ys) - min(ys))
    assert sum(1 for t in TRIS if t[3] == GOLD) > 60, "no gold inlays"
    for p0, p1, p2, _ in TRIS:
        for p in (p0, p1, p2):
            assert all(math.isfinite(v) for v in p)
        assert vdot(face_n(p0, p1, p2), face_n(p0, p1, p2)) > 0.5, ("degenerate", p0, p1, p2)
    write_glb("relic_flatstone.glb")
    raw = open("relic_flatstone.glb", "rb").read()
    magic, ver, total = struct.unpack("<4sII", raw[:12])
    assert magic == b"glTF" and ver == 2 and total == len(raw)
    print(f"tris={len(TRIS)} gold={sum(1 for t in TRIS if t[3] == GOLD)} "
          f"size={total / 1024:.1f}KB w={max(xs) - min(xs):.0f} "
          f"d={max(zs) - min(zs):.0f} h={max(ys) - min(ys):.0f}")
