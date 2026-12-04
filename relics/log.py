#!/usr/bin/env python3
"""Relic 2 of 7: the log -> relic_log.glb + turnaround-log.png

Spec: RELIC_SPECS.md in emmag-world. A short bent log lying on its side, one
branch stub on top, both cut ends ringed in gold growth rings. Bark is pulled
darker than the palette wood so the gold has something to shout against.

Two materials: BARK gets the dream colour and the glow, GOLD stays metallic so
the rings read as metal instead of blooming into the glow.

Axes: the log lies along +X, +Y up, +Z depth. Built at 120 across, the game
fits it to 1.6 u.
"""
import json
import math
import struct

BARK, GOLD = 0, 1
COLORS = {
    # the dream colour for this relic is #d8b27a, but that cut-wood tone left
    # the gold rings with nothing to contrast against -- bark is pulled to a
    # dark oak and the palette colour survives as the light on its facets
    BARK: (0.420, 0.290, 0.188),    # #6b4a30, dark oak bark
    GOLD: (0.949, 0.757, 0.306),    # #f2c14e
}
# metalness 1.0 needs an environment map to reflect and the game has none, so it
# rendered as dark bronze; 0.55 keeps a metallic falloff that the base colour can
# carry. Same numbers as the leaf, on purpose: one gold across the set.
METAL = {BARK: (0.15, 0.75), GOLD: (0.55, 0.34)}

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

# ---------------------------------------------------------------- the log
# Axis stations along +X: a gentle banana bend, fat in the middle so the log
# reads as a cut trunk and not a pipe. (x, y, z, radius)
STATIONS = [
    (-58, 0.0, 0.0, 0.0),
    (-58, 0.0, 0.0, 16.0),
    (-30, 4.0, 0.0, 17.2),
    (-2, 6.5, 0.0, 17.6),
    (26, 4.5, 0.0, 16.6),
    (54, 0.0, 0.0, 14.6),
    (54, 0.0, 0.0, 0.0),
]

def stations():
    """Two zero-radius stations at each end give the loft its cut faces, so the
    body and the gold rings share one silhouette."""
    out = []
    for s in STATIONS:
        if s[3] < 1e-6:
            continue
        out.append(((s[0], s[1], s[2]), s[3], s[3]))
    return out

def axis_at(i):
    st = stations()
    if i == 0:
        d = vsub(st[1][0], st[0][0])
    elif i == len(st) - 1:
        d = vsub(st[-1][0], st[-2][0])
    else:
        d = vsub(st[i + 1][0], st[i - 1][0])
    return vnorm(d)

def cut_face(i, color, bands, lift0=0.0, lift_step=0.7):
    """Concentric gold growth rings on a cut end. Bands are (outer, inner)
    fractions of the log radius; a band lifted a little further out than the one
    before it catches its own facet of light, which is what makes flat facets
    read as rings instead of one gold disc."""
    st = stations()
    c, r, _ = st[i]
    d = axis_at(i)
    out = -1.0 if i == 0 else 1.0          # which way the end faces
    face = vadd(c, d, out * 0.35)          # sit just proud of the bark cap
    s = vnorm(vcross(d, (0, 0, 1)))
    u = vnorm(vcross(s, d))
    ref = vadd(face, d, -out * 10.0)       # everything faces away from inside
    for j, (ro, ri) in enumerate(bands):
        base = vadd(face, d, out * lift_step * j)
        A = ring(base, s, u, ro * r, ro * r, 6, math.pi / 6)
        if ri < 1e-6:
            for k in range(6):
                emit(base, A[(k + 1) % 6], A[k], color, ref)
        else:
            B = ring(base, s, u, ri * r, ri * r, 6, math.pi / 6)
            for k in range(6):
                k2 = (k + 1) % 6
                emit(A[k], A[k2], B[k2], color, ref)
                emit(A[k], B[k2], B[k], color, ref)

def stub():
    """One branch stump on top, cut flat and ringed gold the same way -- the
    second gold detail is what stops the eye reading the ends as stickers."""
    base = (8.0, 13.0, 0.0)
    top = (11.0, 36.0, -3.0)
    st = [((base[0], base[1], base[2]), 8.6, 8.6),
          ((top[0], top[1], top[2]), 5.8, 5.8)]
    loft(st, 5, (0, 0, 1), BARK, caps=(False, False), phase=0.3)
    d = vnorm(vsub(top, base))
    s = vnorm(vcross(d, (0, 0, 1)))
    u = vnorm(vcross(s, d))
    ref = vadd(base, d, -10.0)             # face away from the stump
    A = ring(top, s, u, 5.8, 5.8, 5, 0.3)
    for k in range(5):
        emit(top, A[(k + 1) % 5], A[k], GOLD, ref)

def hoop():
    """A gold band round the middle. The cut-end rings only exist on two flat
    faces, so from most angles the log showed no gold at all in play; a band
    catches light from every side and is what a bound log would have anyway."""
    # 22 units wide, not 14: at 1.6u in the ring a narrow band vanished into
    # one facet and the log showed no gold from most angles
    st = [((12.0, 5.9, 0.0), 18.6, 18.6), ((34.0, 4.0, 0.0), 18.2, 18.2)]
    loft(st, 6, (0, 0, 1), GOLD, caps=(False, False), phase=math.pi / 6)

def build():
    st = stations()
    loft(st, 6, (0, 0, 1), BARK, caps=(True, True), phase=math.pi / 6)
    RINGS = [(1.0, 0.80), (0.66, 0.46), (0.30, 0.0)]
    cut_face(0, GOLD, RINGS)
    cut_face(len(st) - 1, GOLD, RINGS)
    stub()
    hoop()

def normalize():
    """Fit the largest dimension to 120 and stand the model on y=0, centred in
    x and z -- the game fits it to 1.6 u and floats it, so origin placement only
    has to agree with the other relics."""
    xs = [p[0] for t in TRIS for p in t[:3]]
    ys = [p[1] for t in TRIS for p in t[:3]]
    zs = [p[2] for t in TRIS for p in t[:3]]
    k = 120.0 / max(max(xs) - min(xs), max(ys) - min(ys), max(zs) - min(zs))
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
    groups = {BARK: [], GOLD: []}
    for t in TRIS:
        groups[t[3]].append(t)
    buf, views, accessors, prims = bytearray(), [], [], []
    for key in (BARK, GOLD):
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
            "doubleSided": False} for k in (BARK, GOLD)],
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
    CY = (min(p[1] for t in TRIS for p in t[:3]) + max(p[1] for t in TRIS for p in t[:3])) / 2
    tiles = []
    for name, cam, right, up in views:
        img = Image.new("RGB", (W, H), (246, 246, 243))
        px = np.array(img)
        zbuf = np.full((H, W), -1e9, dtype=np.float64)
        sc = min(W, H) / 145.0
        cx, cy = W / 2, H / 2
        for (p0, p1, p2, col) in TRIS:
            pts = []
            for p in (p0, p1, p2):
                q = (p[0], p[1] - CY, p[2])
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
  document.title = "Log " + s.x.toFixed(0) + "x" + s.z.toFixed(0) + "x" + s.y.toFixed(0);
  window.__loaded = true;
}, e => { document.title = "ERROR " + e; });

addEventListener("resize", () => {
  cam.aspect = innerWidth/innerHeight; cam.updateProjectionMatrix();
  r.setSize(innerWidth, innerHeight);
});
(function loop(){ requestAnimationFrame(loop); ctl.update(); r.render(scene, cam); })();
</script></body></html>"""

def write_preview(glb="relic_log.glb", out="preview-log.html"):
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
    assert len(TRIS) > 120, len(TRIS)
    assert abs(max(xs) - min(xs) - 120) < 0.05, (min(xs), max(xs))
    assert abs(min(ys)) < 0.02, min(ys)
    for p0, p1, p2, _ in TRIS:
        for p in (p0, p1, p2):
            assert all(math.isfinite(v) for v in p)
        n = vcross(vsub(p1, p0), vsub(p2, p0))
        assert vdot(n, n) > 0.5, ("degenerate tri", p0, p1, p2)
    # both gold ends and the gold stub cap must exist, or the rings never render
    gold = [t for t in TRIS if t[3] == GOLD]
    assert len(gold) > 60, len(gold)
    ends = [t for t in gold if all(abs(p[0]) > 55 for p in t[:3])]
    assert len(ends) >= 60, len(ends)
    write_glb("relic_log.glb")
    raw = open("relic_log.glb", "rb").read()
    magic, ver, total = struct.unpack("<4sII", raw[:12])
    assert magic == b"glTF" and ver == 2 and total == len(raw)
    print(f"tris={len(TRIS)} size={total / 1024:.1f}KB "
          f"w={max(xs) - min(xs):.0f} d={max(zs) - min(zs):.0f} "
          f"h={max(ys) - min(ys):.0f}")
    print("render", render("turnaround-log.png"))
    write_preview()
    print("preview-log.html", round(len(open("preview-log.html").read()) / 1024), "KB")
