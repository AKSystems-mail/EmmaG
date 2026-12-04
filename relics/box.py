#!/usr/bin/env python3
"""Relic 7 of 7: the little box -> relic_box.glb

Quaternius' Wood Chest is one primitive wearing a 32x32 palette atlas, and the
whole chest only samples three texels of it: a tan panel and a dark brown
frame. So there is no "lock" part to recolour -- the frame *is* the metal-
looking part, and it is the only place gold makes sense.

At ring distance the atlas would also mip down to the white it is mostly made
of, so this bakes the two colours into two materials and throws the texture
away, which is what every other relic already does.

Run: python3 box.py
"""
import json
import struct

import numpy as np

from gold_part import GOLD, METAL, ROUGH, lin, read, write

SRC = "box_src.glb"
DST = "relic_box.glb"
WOOD = (157, 131, 89)     # the atlas cell the tan panels sample


def accessor(js, raw, i):
    a = js["accessors"][i]
    bv = js["bufferViews"][a["bufferView"]]
    off = bv.get("byteOffset", 0) + a.get("byteOffset", 0)
    n = {"VEC2": 2, "VEC3": 3, "SCALAR": 1}[a["type"]]
    dt = {5126: "<f4", 5123: "<u2", 5125: "<u4"}.get(a["componentType"])
    assert dt, f"unsupported componentType {a['componentType']}"
    size = np.dtype(dt).itemsize * n
    return np.frombuffer(raw[off:off + a["count"] * size], dtype=dt).reshape(-1, n)


def main():
    js, raw = read(SRC)
    mesh = js["meshes"][0]
    assert len(mesh["primitives"]) == 1, "expected one primitive"
    pr = mesh["primitives"][0]
    assert "baseColorTexture" in js["materials"][pr["material"]]["pbrMetallicRoughness"]

    uv = accessor(js, raw, pr["attributes"]["TEXCOORD_0"])
    idx = accessor(js, raw, pr["indices"]).astype(np.int64).ravel()
    tris = idx.reshape(-1, 3)

    # the uv islands straddle atlas cells, so classify per vertex by the texel
    # it actually samples and take the triangle's majority colour
    import io

    from PIL import Image

    ibv = js["bufferViews"][js["images"][0]["bufferView"]]
    o = ibv.get("byteOffset", 0)
    atlas = np.array(Image.open(io.BytesIO(raw[o:o + ibv["byteLength"]])).convert("RGB"))
    h, w, _ = atlas.shape
    vt = atlas[np.clip(((1 - uv[:, 1]) * h).astype(int), 0, h - 1),
               np.clip((uv[:, 0] * w).astype(int), 0, w - 1)]
    is_wood = (vt == np.array(WOOD)).all(1)
    others = {tuple(int(v) for v in c) for c in vt[~is_wood]}
    assert len(others) == 1, f"expected one trim colour, got {others}"
    assert 0 < (~is_wood).sum() < len(uv), "trim class empty or everything"
    gold_tri = (~is_wood)[tris].mean(1) > 0.5
    assert 0 < gold_tri.sum() < len(tris), (gold_tri.sum(), len(tris))

    # add two index accessors pointing at the same vertex buffers, one per colour
    binchunk = raw
    for tset in (tris[~gold_tri], tris[gold_tri]):
        arr = tset.astype("<u2").tobytes() if len(uv) < 65535 else tset.astype("<u4").tobytes()
        arr += b"\0" * (-len(arr) % 4)
        js["bufferViews"].append({"buffer": 0, "byteOffset": len(binchunk),
                                  "byteLength": len(arr), "target": 34963})
        binchunk += arr
        js["accessors"].append({"bufferView": len(js["bufferViews"]) - 1,
                                "componentType": 5123 if len(uv) < 65535 else 5125,
                                "count": int(tset.size), "type": "SCALAR"})
    wood_i, gold_i = len(js["accessors"]) - 2, len(js["accessors"]) - 1

    js["materials"] = [
        {"name": "wood", "pbrMetallicRoughness": {
            "baseColorFactor": [round(lin(c / 255), 4) for c in WOOD] + [1.0],
            "metallicFactor": 0.0, "roughnessFactor": 0.9}},
        {"name": "gold trim.002", "pbrMetallicRoughness": {
            "baseColorFactor": [round(lin(c), 4) for c in GOLD] + [1.0],
            "metallicFactor": METAL, "roughnessFactor": ROUGH}},
    ]
    mesh["primitives"] = [dict(pr, indices=wood_i, material=0),
                          dict(pr, indices=gold_i, material=1)]
    for k in ("textures", "images", "samplers"):
        js.pop(k, None)

    write(DST, js, binchunk)

    js2, raw2 = read(DST)
    m = js2["meshes"][0]["primitives"]
    assert len(m) == 2 and [p["material"] for p in m] == [0, 1], m
    assert "baseColorTexture" not in json.dumps(js2["materials"]), "texture survived"
    assert js2["materials"][1]["pbrMetallicRoughness"]["metallicFactor"] == METAL
    total = sum(js2["accessors"][p["indices"]]["count"] for p in m)
    assert total == 8742, total
    print(f"wood tris={js2['accessors'][m[0]['indices']]['count'] // 3} "
          f"gold tris={js2['accessors'][m[1]['indices']]['count'] // 3} "
          f"materials={[x['name'] for x in js2['materials']]} size={len(open(DST, 'rb').read()) // 1024}KB")


if __name__ == "__main__":
    main()
