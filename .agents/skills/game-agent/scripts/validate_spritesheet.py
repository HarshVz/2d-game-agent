#!/usr/bin/env python3
"""Validate a sprite sheet PNG against its metadata JSON (see assets/templates/sprite-sheet.meta.json).

    python3 scripts/validate_spritesheet.py sheet.png sheet.meta.json [--contact out.png]

Errors (exit 1): wrong image size, missing alpha, frame-count/metadata mismatch, empty frame, content
touching the cell edge (clipped), pivot outside the cell, invalid durations.
Warnings: feet baseline drift in grounded clips, non-transparent unused cells.
--contact writes an upscaled contact sheet (nearest-neighbour) with cell grid + pivot marks for eyeballing.
"""
import argparse, json, statistics, sys
from PIL import Image, ImageDraw


def main():
    ap = argparse.ArgumentParser(); ap.add_argument("png"); ap.add_argument("meta")
    ap.add_argument("--contact"); ap.add_argument("--scale", type=int, default=4)
    a = ap.parse_args()
    m = json.load(open(a.meta)); img = Image.open(a.png)
    errors, warnings = [], []
    fw, fh, cols, rows = m["frameWidth"], m["frameHeight"], m["columns"], m["rows"]
    margin, spacing, n = m.get("margin", 0), m.get("spacing", 0), m["frameCount"]

    if "A" not in img.getbands(): errors.append(f"image has no alpha channel (mode {img.mode})"); img = img.convert("RGBA")
    else: img = img.convert("RGBA")
    ew, eh = margin * 2 + cols * fw + (cols - 1) * spacing, margin * 2 + rows * fh + (rows - 1) * spacing
    if img.size != (ew, eh): errors.append(f"image is {img.size[0]}x{img.size[1]} but metadata implies {ew}x{eh}")
    if n > cols * rows: errors.append(f"frameCount {n} exceeds grid capacity {cols * rows}")
    frames = m.get("frames", [])
    if len(frames) != n: errors.append(f"metadata lists {len(frames)} frames but frameCount is {n}")
    for f in frames:
        if not (isinstance(f.get("durationMs"), (int, float)) and f["durationMs"] > 0): errors.append(f"frame {f.get('index')}: invalid durationMs")
    px, py = m.get("pivot", {}).get("x"), m.get("pivot", {}).get("y")
    if px is None or not (0 <= px <= fw and 0 <= py <= fh): errors.append(f"pivot {m.get('pivot')} missing or outside the {fw}x{fh} cell")

    def cell(i):
        c, r = i % cols, i // cols  # row-major
        x0, y0 = margin + c * (fw + spacing), margin + r * (fh + spacing)
        return x0, y0, img.crop((x0, y0, x0 + fw, y0 + fh))

    bottoms = []
    for i in range(min(n, cols * rows)):
        _, _, c = cell(i); bb = c.getchannel("A").point(lambda v: 255 if v > 0 else 0).getbbox()
        if bb is None: errors.append(f"frame {i}: fully transparent"); bottoms.append(None); continue
        l, t, r, b = bb
        edges = [name for name, hit in (("left", l == 0), ("top", t == 0), ("right", r == fw), ("bottom", b == fh)) if hit]
        if edges: errors.append(f"frame {i}: content touches the {'/'.join(edges)} cell edge (clipped or no cutting margin)")
        bottoms.append(b)
    for i in range(n, cols * rows):
        _, _, c = cell(i)
        if c.getchannel("A").getbbox(): warnings.append(f"unused cell {i} is not transparent")
    if m.get("grounded"):
        vals = [b for b in bottoms if b is not None]
        if vals:
            med, tol = statistics.median(vals), m.get("footTolerancePx", 1)
            for i, b in enumerate(bottoms):
                tag = frames[i].get("tag") if i < len(frames) else None
                if b is not None and abs(b - med) > tol and tag != "air":
                    warnings.append(f"frame {i}: lowest opaque row {b} vs median {med:g} (foot drift {abs(b - med):g}px > {tol}px; tag 'air' to exempt)")

    if a.contact:
        s = a.scale; sheet = img.resize((img.width * s, img.height * s), Image.NEAREST)
        bg = Image.new("RGBA", sheet.size, (40, 40, 40, 255)); bg.alpha_composite(sheet); d = ImageDraw.Draw(bg)
        for i in range(min(n, cols * rows)):
            x0, y0, _ = cell(i); d.rectangle([x0 * s, y0 * s, (x0 + fw) * s - 1, (y0 + fh) * s - 1], outline=(90, 160, 255, 255))
            if px is not None: d.ellipse([(x0 + px) * s - 3, (y0 + py) * s - 3, (x0 + px) * s + 3, (y0 + py) * s + 3], outline=(255, 80, 80, 255))
        bg.save(a.contact); print(f"contact sheet -> {a.contact}")

    for e in errors: print("ERROR  ", e)
    for w in warnings: print("WARNING", w)
    print(f"{n} frames, {len(errors)} error(s), {len(warnings)} warning(s)")
    sys.exit(1 if errors else 0)


if __name__ == "__main__":
    main()
