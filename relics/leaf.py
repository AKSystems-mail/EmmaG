#!/usr/bin/env python3
"""Relic 1 of 7: the leaf -> relic_leaf.glb + turnaround.png

Spec: RELIC_SPECS.md in emmag-world. 1.2 u long, one broad leaf curled
lengthwise, raised midrib, gold stem and eight gold lateral veins.

Two materials, because the game keeps them apart: GREEN gets the dream colour
and the glow, GOLD stays metallic so the veins catch light instead of blooming.

Axes: +Y up (the leaf stands), +X across, +Z depth. Units: 1 u = 1 world step,
built at 120 for the arithmetic, the game fits it back to 1.2 u.
"""
import json
import math
import struct

GREEN, GOLD = 0, 1
COLORS = {
    GREEN: (0.627, 0.847, 0.459),   # #a0d875: the dream green #b9ee8a sat one step darker,
                                    # where the gold still reads against it
    GOLD: (0.949, 0.757, 0.306),    # #f2c14e: brighter than #d9a83c, which read as bronze
}
# metalness 1.0 needs an environment map to reflect; the game has none, so it
# rendered as dark bronze. 0.55 keeps a metallic falloff but lets the base colour
# carry the gold — verified 7/10 by eye against a 3/10 at 1.0.
METAL = {GREEN: (0.2, 0.60), GOLD: (0.55, 0.34)}
# (metallic, roughness)

# ---------------------------------------------------------------- vector math
def vsub(a, b): return (a[0] - b[0], a[1] - b[1], a[2] - b[2])
def vadd(a, b, s=1.0): return (a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s)
def vdot(a, b): return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
def vcross(a, b): return (a[1] * b[2] - a[2] * b[1],
                          a[2] * b[0] - a[0] * b[2],
                          a[0] * b[1] - a[1] * b[0])
def vmid(a, b): return ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2)
def vnorm(a):
    l = math.sqrt(vdot(a, a)) or 1.0
    return (a[0] / l, a[1] / l, a[2] / l)
def face_n(p0, p1, p2): return vnorm(vcross(vsub(p1, p0), vsub(p2, p0)))
def centroid(p0, p1, p2):
    return ((p0[0] + p1[0] + p2[0]) / 3,
            (p0[1] + p1[1] + p2[1]) / 3,
            (p0[2] + p1[2] + p2[2]) / 3)

TRIS = []  # (p0, p1, p2, material)

def emit(p0, p1, p2, color, ref=None):
    """Append a triangle, flipped to face away from ref if given."""
    n = face_n(p0, p1, p2)
    if ref is not None and vdot(n, vsub(centroid(p0, p1, p2), ref)) < 0:
        p1, p2 = p2, p1
    TRIS.append((p0, p1, p2, color))

def ring(center, s, u, rs, ru, n, phase):
    return [vadd(vadd(center, s, rs * math.cos(phase + 2 * math.pi * k / n)),
                 u, ru * math.sin(phase + 2 * math.pi * k / n)) for k in range(n)]

def loft(stations, n, ref, color, caps=(True, True), phase=0.0):
    """stations: [(center, rs, ru)] along a path; rs across, ru deep."""
    rings, dirs = [], []
    for i, (c, rs, ru) in enumerate(stations):
        if i == 0:
            d = vsub(stations[1][0], c)
        elif i == len(stations) - 1:
            d = vsub(c, stations[i - 1][0])
        else:
            d = vsub(stations[i + 1][0], stations[i - 1][0])
        d = vnorm(d)
        s = vnorm(vcross(d, ref))
        u = vnorm(vcross(s, d))
        rings.append(ring(c, s, u, rs, ru, n, phase))
        dirs.append(c)
    for i in range(len(rings) - 1):
        A, B = rings[i], rings[i + 1]
        m = vmid(dirs[i], dirs[i + 1])
        for k in range(n):
            k2 = (k + 1) % n
            emit(A[k], A[k2], B[k2], color, m)
            emit(A[k], B[k2], B[k], color, m)
    for idx, use, other in ((0, caps[0], 1), (-1, caps[1], -2)):
        if not use:
            continue
        # the cap triangle fans from the ring centre; the reference point sits
        # outside the end so every cap faces out of the part
        out_ref = vadd(dirs[idx], vsub(dirs[idx], dirs[other]))
        for k in range(n):
            emit(dirs[idx], rings[idx][k], rings[idx][(k + 1) % n], color, out_ref)

# ---------------------------------------------------------------- the leaf
# Station table, hand-tuned against the sheet: blunt base, widest at ~40%,
# long taper to a sharp tip, and the whole blade leaning and drooping.
# (y, x, z, half width, half depth) -- depth gives the cupped V and the midrib.
BLADE = [
    (26, 6.0, -1.0, 9.0, 3.6),
    (38, 9.0, -1.4, 20.0, 5.6),
    (52, 11.0, -1.9, 26.0, 6.5),
    (66, 12.0, -2.6, 27.0, 6.5),
    (80, 12.0, -3.6, 24.5, 6.0),
    (94, 11.0, -5.0, 20.0, 5.4),
    (106, 9.0, -6.6, 13.0, 4.6),
    (114, 7.0, -8.2, 6.0, 3.2),
    (120, 5.0, -9.6, 1.2, 1.6),
]
STEM = [
    ((0.0, 0.0, 2.4), 4.6, 4.6),
    ((1.2, 10.0, 1.6), 4.0, 4.0),
    ((3.6, 20.0, 0.4), 3.7, 3.7),
    ((6.0, 30.0, -1.0), 3.2, 3.2),
]

def build():
    loft(STEM, 4, (0, 0, 1), GOLD, phase=math.pi / 4)
    loft([((x, y, z), w, d) for (y, x, z, w, d) in BLADE], 4, (0, 0, 1), GREEN)
    veins()

def _lerp(a, b, t): return a + (b - a) * t

def surf(t, f, side):
    """Point on the TOP surface of the blade. t along 0..1, f 0 at the midrib
    1 at the edge, side -1/+1 for left/right of that same midrib. Continuous,
    because snapping to station rows is what made the veins float."""
    i = max(0.0, min(len(BLADE) - 1.0001, t * (len(BLADE) - 1)))
    i0 = int(i)
    y0, x0, z0, w0, d0 = BLADE[i0]
    y1, x1, z1, w1, d1 = BLADE[min(i0 + 1, len(BLADE) - 1)]
    fr = i - i0
    y, x, z = _lerp(y0, y1, fr), _lerp(x0, x1, fr), _lerp(z0, z1, fr)
    w, d = _lerp(w0, w1, fr), _lerp(d0, d1, fr)
    return (x + side * f * w, y, z + d * (1 - f))

def veins():
    # eight lateral ribs, four a side, swept toward the tip the way the sheet
    # has them. Each rod is dropped 0.4 below the surface so half of it is
    # buried: a rib that only touches reads as a floating bar from the side.
    for side in (-1, 1):
        for j in range(4):
            t0 = 0.14 + j * 0.20
            t1 = min(0.96, t0 + 0.18)
            tm = (t0 + t1) / 2
            st = []
            for t, f, r in ((t0, 0.02, 2.6), (tm, 0.45, 2.4), (t1, 0.88, 1.9)):
                px, py, pz = surf(t, f, side)
                st.append(((px, py, pz - 0.9), r * 0.62, r))
            loft(st, 4, (0, 1, 0), GOLD, phase=math.pi / 4)

def normalize():
    ys = [p[1] for t in TRIS for p in t[:3]]
    xs = [p[0] for t in TRIS for p in t[:3]]
    zs = [p[2] for t in TRIS for p in t[:3]]
    k = 120.0 / (max(ys) - min(ys))
    cx, cz = (min(xs) + max(xs)) / 2, (min(zs) + max(zs)) / 2
    out = []
    for p0, p1, p2, c in TRIS:
        out.append((((p0[0] - cx) * k, (p0[1] - min(ys)) * k, (p0[2] - cz) * k),
                    ((p1[0] - cx) * k, (p1[1] - min(ys)) * k, (p1[2] - cz) * k),
                    ((p2[0] - cx) * k, (p2[1] - min(ys)) * k, (p2[2] - cz) * k), c))
    TRIS[:] = out

# ---------------------------------------------------------------- glb
def lin(c):
    # glTF baseColorFactor is LINEAR; our colour constants are sRGB hex. Writing
    # sRGB straight in made the blade display near-white (0.72 linear ~ 0.87 sRGB).
    return round(c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4, 4)

def write_glb(path):
    groups = {GREEN: [], GOLD: []}
    for t in TRIS:
        groups[t[3]].append(t)
    buf, views, accessors, prims = bytearray(), [], [], []
    for key in (GREEN, GOLD):
        ts = groups[key]
        pos, nrm = [], []
        for (p0, p1, p2, _) in ts:
            n = face_n(p0, p1, p2)
            for p in (p0, p1, p2):
                pos += list(p)
                nrm += list(n)
        at = []
        for data, kind in ((pos, "POSITION"), (nrm, "NORMAL")):
            while len(buf) % 4:
                buf.append(0)
            off = len(buf)
            buf += struct.pack("<%df" % len(data), *data)
            views.append({"buffer": 0, "byteOffset": off,
                          "byteLength": len(data) * 4, "target": 34962})
            acc = {"bufferView": len(views) - 1, "componentType": 5126,
                   "count": len(data) // 3, "type": "VEC3"}
            if kind == "POSITION":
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
        "asset": {"version": "2.0", "generator": "relics/leaf.py"},
        "scene": 0, "scenes": [{"nodes": [0]}],
        "nodes": [{"mesh": 0, "name": "Leaf"}],
        "meshes": [{"name": "Leaf", "primitives": prims}],
        "materials": [{"name": names[k], "pbrMetallicRoughness": {
            "baseColorFactor": [*map(lin, COLORS[k]), 1.0],
            "metallicFactor": METAL[k][0], "roughnessFactor": METAL[k][1]},
            "doubleSided": False} for k in (GREEN, GOLD)],
        "bufferViews": views, "accessors": accessors,
        "buffers": [{"byteLength": len(buf)}],
    }
    js = json.dumps(gltf, separators=(",", ":")).encode()
    js += b" " * ((4 - len(js) % 4) % 4)
    glb = struct.pack("<4sII", b"glTF", 2, 12 + 8 + len(js) + 8 + len(buf))
    glb += struct.pack("<I4s", len(js), b"JSON") + js
    glb += struct.pack("<I4s", len(buf), b"BIN\x00") + bytes(buf)
    open(path, "wb").write(glb)

# ---------------------------------------------------------------- render
def render(path, W=560, H=620):
    import numpy as np
    from PIL import Image, ImageDraw

    views = [("FRONT", (1, 0, 0), (0, 0, 1), (0, 1, 0)),
             ("SIDE", (0, 0, 1), (-1, 0, 0), (0, 1, 0)),
             ("BACK", (-1, 0, 0), (0, 0, -1), (0, 1, 0)),
             ("TOP", (0, 1, 0), (-1, 0, 0), (0, 0, -1))]
    L = vnorm((0.45, 0.8, 0.4))
    tiles = []
    for name, cam, right, up in views:
        img = Image.new("RGB", (W, H), (246, 246, 243))
        px = np.array(img)
        zbuf = np.full((H, W), -1e9, dtype=np.float64)
        sc = min(W, H) / 150.0
        cx, cy = W / 2, H / 2
        for (p0, p1, p2, col) in TRIS:
            pts = []
            for p in (p0, p1, p2):
                q = (p[0], p[1] - 60.0, p[2])
                pts.append((cx + vdot(q, right) * sc, cy - vdot(q, up) * sc,
                            vdot(q, cam)))
            (x0, y0, z0), (x1, y1, z1), (x2, y2, z2) = pts
            minx, maxx = max(0, int(min(x0, x1, x2))), min(W - 1, int(max(x0, x1, x2)) + 1)
            miny, maxy = max(0, int(min(y0, y1, y2))), min(H - 1, int(max(y0, y1, y2)) + 1)
            if maxx < minx or maxy < miny:
                continue
            den = (y1 - y2) * (x0 - x2) + (x2 - x1) * (y0 - y2)
            if abs(den) < 1e-9:
                continue
            X, Y = np.meshgrid(np.arange(minx, maxx + 1) + 0.5,
                               np.arange(miny, maxy + 1) + 0.5)
            w0 = ((y1 - y2) * (X - x2) + (x2 - x1) * (Y - y2)) / den
            w1 = ((y2 - y0) * (X - x2) + (x0 - x2) * (Y - y2)) / den
            w2 = 1 - w0 - w1
            mask = (w0 >= -1e-6) & (w1 >= -1e-6) & (w2 >= -1e-6)
            if not mask.any():
                continue
            Z = w0 * z0 + w1 * z1 + w2 * z2
            sub = zbuf[miny:maxy + 1, minx:maxx + 1]
            take = mask & (Z > sub)
            if not take.any():
                continue
            sub[take] = Z[take]
            n = face_n(p0, p1, p2)
            shade = 0.42 + 0.72 * max(0.0, vdot(n, L))
            rgb = np.clip(np.array(COLORS[col]) * 255 * shade, 0, 255).astype(np.uint8)
            px[miny:maxy + 1, minx:maxx + 1][take] = rgb
        img = Image.fromarray(px)
        ImageDraw.Draw(img).text((16, 14), name, fill=(70, 70, 70))
        tiles.append(img)
    out = Image.new("RGB", (W * 2, H * 2), (255, 255, 255))
    for i, t in enumerate(tiles):
        out.paste(t, ((i % 2) * W, (i // 2) * H))
    out.save(path)
    return out.size

PREVIEW = """<!doctype html>
<html><head><meta charset="utf-8"><title>materials: Body, Gold</title>
<style>html,body{margin:0;height:100%;background:#f2f2ef;overflow:hidden}
canvas{display:block}</style>
<script type="importmap">{"imports":{"three":"https://unpkg.com/three@0.160.0/build/three.module.js",
"three/addons/":"https://unpkg.com/three@0.160.0/examples/jsm/"}}</script></head>
<body><script type="module">
import * as THREE from "three";
import {GLTFLoader} from "three/addons/loaders/GLTFLoader.js";
import {OrbitControls} from "three/addons/controls/OrbitControls.js";
import {RoomEnvironment} from "three/addons/environments/RoomEnvironment.js";

const r = new THREE.WebGLRenderer({antialias:true});
r.setPixelRatio(devicePixelRatio); r.setSize(innerWidth, innerHeight);
document.body.appendChild(r.domElement);
const scene = new THREE.Scene(); scene.background = new THREE.Color(0xf2f2ef);
const cam = new THREE.PerspectiveCamera(35, innerWidth/innerHeight, 1, 5000);
cam.position.set(200, 130, 220);
const ctl = new OrbitControls(cam, r.domElement); ctl.target.set(0, 60, 0);
ctl.enableDamping = true; ctl.autoRotate = true; ctl.autoRotateSpeed = 1.2;

scene.add(new THREE.HemisphereLight(0xffffff, 0x8a7f70, 0.45));
// 2.2 clipped a #b9ee8a blade to pale mint and left nothing for the gold to
// contrast against: the env map is the main light here, these only shape it
const d = new THREE.DirectionalLight(0xfff2e0, 1.3); d.position.set(180, 300, 200); scene.add(d);
// a second key from the camera side: one light leaves half the gold facets with
// nothing to reflect, and the metal then reads as flat bronze
const d2 = new THREE.DirectionalLight(0xfff0d0, 2.2); d2.position.set(-200, 120, 260); scene.add(d2);
// an env map is what makes gold read as gold: without one, metalness 1 is black,
// and a plain grey one is black-ish too — RoomEnvironment gives real highlights
const pm = new THREE.PMREMGenerator(r);
scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
window.__s = scene; window.__r = r;
r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.05;

const b64 = "__B64__";
const buf = Uint8Array.from(atob(b64), c => c.charCodeAt(0)).buffer;
new GLTFLoader().parse(buf, "", g => {
  g.scene.traverse(o => { if (o.isMesh) {
    // metal drinks the env map, matte plastic only sips it — one number for both
    // washed the blade out and left the gold dull
    o.material.envMapIntensity = o.material.name === "Gold" ? 3.0 : 0.45;
    o.geometry.computeVertexNormals(); o.material.flatShading = true; o.material.needsUpdate = true; }});
  scene.add(g.scene);
  const box = new THREE.Box3().setFromObject(g.scene);
  const s = box.getSize(new THREE.Vector3());
  document.title = "Leaf " + s.x.toFixed(0) + "x" + s.z.toFixed(0) + "x" + s.y.toFixed(0);
  window.__loaded = true;
}, e => { document.title = "ERROR " + e; });

addEventListener("resize", () => {
  cam.aspect = innerWidth/innerHeight; cam.updateProjectionMatrix();
  r.setSize(innerWidth, innerHeight);
});
(function loop(){ requestAnimationFrame(loop); ctl.update(); r.render(scene, cam); })();
</script></body></html>"""

def write_preview(glb="relic_leaf.glb", out="preview-leaf.html"):
    import base64
    open(out, "w").write(PREVIEW.replace(
        "__B64__", base64.b64encode(open(glb, "rb").read()).decode()))

# ---------------------------------------------------------------- self-check
if __name__ == "__main__":
    build()
    normalize()
    ys = [p[1] for t in TRIS for p in t[:3]]
    xs = [p[0] for t in TRIS for p in t[:3]]
    zs = [p[2] for t in TRIS for p in t[:3]]
    assert len(TRIS) > 150, len(TRIS)
    assert abs(max(ys) - 120) < 0.05 and abs(min(ys)) < 0.02, (min(ys), max(ys))
    for p0, p1, p2, _ in TRIS:
        for p in (p0, p1, p2):
            assert all(math.isfinite(v) for v in p)
        area = vnorm(vcross(vsub(p1, p0), vsub(p2, p0)))
        assert vdot(area, area) > 0.5, ("degenerate tri", p0, p1, p2)
    write_glb("relic_leaf.glb")
    raw = open("relic_leaf.glb", "rb").read()
    magic, ver, total = struct.unpack("<4sII", raw[:12])
    assert magic == b"glTF" and ver == 2 and total == len(raw)
    print(f"tris={len(TRIS)} size={total / 1024:.1f}KB "
          f"w={max(xs) - min(xs):.0f} d={max(zs) - min(zs):.0f} "
          f"h={max(ys) - min(ys):.0f}")
    print("render", render("turnaround-leaf.png"))
    write_preview()
    print("preview-leaf.html", round(len(open("preview-leaf.html").read()) / 1024), "KB")
