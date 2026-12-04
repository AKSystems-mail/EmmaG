#!/usr/bin/env python3
"""Recolour the growth rings of the bought log to metallic gold.

The GLB already ships the rings as their own primitive (material "log rings"),
so this only rewrites that material's pbr block -- no geometry, no textures.
Run: python3 gold_rings.py <src.glb> <out.glb>
"""
import json
import struct
import sys

GOLD = (0.949, 0.757, 0.306)      # #f2c14e, the set's gold
METAL, ROUGH = 0.55, 0.34          # metalness 1.0 needs an env map the game lacks


def lin(c):
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def read(path):
    raw = open(path, "rb").read()
    magic, ver, total = struct.unpack("<4sII", raw[:12])
    assert magic == b"glTF" and ver == 2 and total == len(raw), "not a GLB2"
    off, js, bins = 12, None, []
    while off < len(raw):
        ln, ty = struct.unpack("<I4s", raw[off:off + 8])
        body = raw[off + 8:off + 8 + ln]
        if ty == b"JSON":
            js = json.loads(body)
        else:
            bins.append(body)
        off += 8 + ln
    return js, b"".join(bins)


def write(path, js, binchunk):
    jb = json.dumps(js, separators=(",", ":")).encode()
    jb += b" " * (-len(jb) % 4)
    binchunk += b"\0" * (-len(binchunk) % 4)
    total = 12 + 8 + len(jb) + (8 + len(binchunk) if binchunk else 0)
    out = struct.pack("<4sII", b"glTF", 2, total)
    out += struct.pack("<I4s", len(jb), b"JSON") + jb
    if binchunk:
        out += struct.pack("<I4s", len(binchunk), b"BIN\x00") + binchunk
    open(path, "wb").write(out)


def main(src, dst):
    js, binchunk = read(src)
    hit = [m for m in js["materials"] if "ring" in m.get("name", "").lower()]
    assert len(hit) == 1, [m.get("name") for m in js["materials"]]
    # the game loader gives any material named *gold* the set recipe, so the
    # rings ride the same path as the leaf's veins instead of a second special case
    hit[0]["name"] = "gold rings.002"
    pbr = hit[0].setdefault("pbrMetallicRoughness", {})
    pbr["baseColorFactor"] = [*(round(lin(c), 4) for c in GOLD), 1.0]
    pbr["metallicFactor"] = METAL
    pbr["roughnessFactor"] = ROUGH
    write(dst, js, binchunk)

    js2, _ = read(dst)
    m2 = [m for m in js2["materials"] if "ring" in m.get("name", "").lower()][0]
    p = m2["pbrMetallicRoughness"]
    assert p["metallicFactor"] == METAL and p["roughnessFactor"] == ROUGH, p
    assert abs(p["baseColorFactor"][0] - 0.8787) < 0.02, p["baseColorFactor"]
    print("rings gold:", p, "| materials:", [m.get("name") for m in js2["materials"]])


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
