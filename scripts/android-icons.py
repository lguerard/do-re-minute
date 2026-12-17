#!/usr/bin/env python3
"""Génère les icônes Web/Android (mipmap-*) et écrans de démarrage depuis assets/icon.png."""
from __future__ import annotations

import glob
import math
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "assets" / "icon.png"
RES = ROOT / "android" / "app" / "src" / "main" / "res"
PUBLIC = ROOT / "public"

LEGACY = {"mdpi": 48, "hdpi": 72, "xhdpi": 96, "xxhdpi": 144, "xxxhdpi": 192}
FG = {"mdpi": 108, "hdpi": 162, "xhdpi": 216, "xxhdpi": 324, "xxxhdpi": 432}


def avg_border_hex(im: Image.Image) -> tuple[tuple[int, int, int], str]:
    rgb = im.convert("RGB")
    w, h = rgb.size
    px = rgb.load()
    pts = (
        [px[x, 0] for x in range(w)]
        + [px[x, h - 1] for x in range(w)]
        + [px[0, y] for y in range(h)]
        + [px[w - 1, y] for y in range(h)]
    )
    n = len(pts)
    r = round(sum(c[0] for c in pts) / n)
    g = round(sum(c[1] for c in pts) / n)
    b = round(sum(c[2] for c in pts) / n)
    return (r, g, b), f"#{r:02X}{g:02X}{b:02X}"


def rounded_mask(size: int, radius_ratio: float) -> Image.Image:
    ss = 4
    big = size * ss
    r = round(big * radius_ratio)
    mask = Image.new("L", (big, big), 0)
    draw = ImageDraw.Draw(mask)
    draw.rounded_rectangle((0, 0, big - 1, big - 1), radius=r, fill=255)
    return mask.resize((size, size), Image.Resampling.LANCZOS)


def circle_mask(size: int) -> Image.Image:
    ss = 4
    big = size * ss
    mask = Image.new("L", (big, big), 0)
    draw = ImageDraw.Draw(mask)
    draw.ellipse((0, 0, big - 1, big - 1), fill=255)
    return mask.resize((size, size), Image.Resampling.LANCZOS)


def apply_mask(im: Image.Image, mask: Image.Image) -> Image.Image:
    out = im.convert("RGBA")
    out.putalpha(mask)
    return out


def make_adaptive_fg(src: Image.Image, size: int) -> Image.Image:
    # 85 % de 108dp → la croche (~70 % de l'image) reste à ~59,6 % du canevas (zone sûre 61 %)
    # et le fondu (rayon 0,43 * 0,85 = 0,365) commence hors de la zone visible (rayon 0,333)
    inner = round(size * 0.85)
    tile = src.convert("RGBA").resize((inner, inner), Image.Resampling.LANCZOS)

    # Fondu radial doux aux bords pour fusionner sans couture avec le dégradé d'arrière-plan
    cx = (inner - 1) / 2.0
    cy = (inner - 1) / 2.0
    r_solid = inner * 0.43
    r_fade = inner * 0.495
    alpha = Image.new("L", (inner, inner), 0)
    apx = alpha.load()
    for y in range(inner):
        dy = y - cy
        for x in range(inner):
            d = math.hypot(x - cx, dy)
            if d <= r_solid:
                apx[x, y] = 255
            elif d < r_fade:
                t = (d - r_solid) / (r_fade - r_solid)
                s = 1.0 - t * t * (3.0 - 2.0 * t)
                apx[x, y] = round(255 * s)
    tile.putalpha(alpha)

    canvas = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    off = (size - inner) // 2
    canvas.paste(tile, (off, off), tile)
    return canvas


def sample_vertical_stops(src: Image.Image) -> tuple[str, str, str]:
    rgb = src.convert("RGB")
    w, h = rgb.size
    px = rgb.load()
    def row_hex(y: int) -> str:
        r = round(sum(px[x, y][0] for x in range(w)) / w)
        g = round(sum(px[x, y][1] for x in range(w)) / w)
        b = round(sum(px[x, y][2] for x in range(w)) / w)
        return f"#{r:02X}{g:02X}{b:02X}"
    # Bords gauche/droite au milieu pour éviter la mascotte au centre
    mr = round((sum(px[x, h // 2][0] for x in range(20)) + sum(px[w - 1 - x, h // 2][0] for x in range(20))) / 40)
    mg = round((sum(px[x, h // 2][1] for x in range(20)) + sum(px[w - 1 - x, h // 2][1] for x in range(20))) / 40)
    mb = round((sum(px[x, h // 2][2] for x in range(20)) + sum(px[w - 1 - x, h // 2][2] for x in range(20))) / 40)
    return row_hex(0), f"#{mr:02X}{mg:02X}{mb:02X}", row_hex(h - 1)


def make_splash(src: Image.Image, w: int, h: int, bg_rgb: tuple[int, int, int]) -> Image.Image:
    # Dégradé radial + vertical doux échantillonné depuis les bords de assets/icon.png
    rgb_src = src.convert("RGB")
    sw, sh = rgb_src.size
    spx = rgb_src.load()
    c_top = tuple(round(sum(spx[x, 0][i] for x in range(sw)) / sw) for i in range(3))
    c_bot = tuple(round(sum(spx[x, sh - 1][i] for x in range(sw)) / sw) for i in range(3))

    bg = Image.new("RGB", (w, h), bg_rgb)
    bpx = bg.load()
    cx, cy = w / 2.0, h / 2.0
    max_d = math.hypot(cx, cy) or 1.0
    for y in range(h):
        ty = y / max(1, h - 1)
        base_r = c_top[0] * (1 - ty) + c_bot[0] * ty
        base_g = c_top[1] * (1 - ty) + c_bot[1] * ty
        base_b = c_top[2] * (1 - ty) + c_bot[2] * ty
        dy = y - cy
        for x in range(w):
            d = min(1.0, math.hypot(x - cx, dy) / max_d)
            glow = (1.0 - d) ** 1.8 * 0.24
            r = min(255, round(base_r + (255 - base_r) * glow))
            g = min(255, round(base_g + (255 - base_g) * glow))
            b = min(255, round(base_b + (255 - base_b) * glow))
            bpx[x, y] = (r, g, b)

    canvas = bg.convert("RGBA")
    m = round(min(w, h) * 0.34)
    badge = apply_mask(src.resize((m, m), Image.Resampling.LANCZOS), rounded_mask(m, 0.23))

    # Ombre douce sous le badge + fin liseré lumineux semi-transparent
    pad = max(12, round(m * 0.25))
    sh_size = m + 2 * pad
    shadow = Image.new("RGBA", (sh_size, sh_size), (0, 0, 0, 0))
    sdraw = ImageDraw.Draw(shadow)
    sdraw.rounded_rectangle(
        (pad, pad, pad + m - 1, pad + m - 1),
        radius=round(m * 0.23),
        fill=(20, 20, 30, 56),
    )
    shadow = shadow.filter(ImageFilter.GaussianBlur(radius=max(4, m * 0.065)))

    bx = (w - m) // 2
    by = (h - m) // 2
    canvas.alpha_composite(shadow, (bx - pad, by - pad + max(3, round(m * 0.04))))

    rim = Image.new("RGBA", (m + 4, m + 4), (0, 0, 0, 0))
    rdraw = ImageDraw.Draw(rim)
    rdraw.rounded_rectangle((0, 0, m + 3, m + 3), radius=round((m + 4) * 0.235), fill=(255, 255, 255, 72))
    canvas.alpha_composite(rim, (bx - 2, by - 2))
    canvas.alpha_composite(badge, (bx, by))
    return canvas.convert("RGB")


def main() -> None:
    src = Image.open(SRC).convert("RGBA")
    bg_rgb, bg_hex = avg_border_hex(src)
    top_hex, mid_hex, bot_hex = sample_vertical_stops(src)

    # Couleur et dégradé d'arrière-plan Android Adaptive Icon assortis aux bords de l'icône
    bg_xml = RES / "values" / "ic_launcher_background.xml"
    bg_xml.write_text(
        '<?xml version="1.0" encoding="utf-8"?>\n'
        "<resources>\n"
        f"    <color name=\"ic_launcher_background\">{bg_hex}</color>\n"
        "</resources>\n",
        encoding="utf-8",
    )
    bg_drawable = RES / "drawable" / "ic_launcher_background.xml"
    bg_drawable.write_text(
        '<?xml version="1.0" encoding="utf-8"?>\n'
        '<shape xmlns:android="http://schemas.android.com/apk/res/android" android:shape="rectangle">\n'
        "    <gradient\n"
        '        android:type="linear"\n'
        '        android:angle="270"\n'
        f'        android:startColor="{top_hex}"\n'
        f'        android:centerColor="{mid_hex}"\n'
        f'        android:endColor="{bot_hex}" />\n'
        "</shape>\n",
        encoding="utf-8",
    )

    # Icônes Web / iOS
    src.convert("RGB").resize((180, 180), Image.Resampling.LANCZOS).save(
        PUBLIC / "apple-touch-icon.png", "PNG", optimize=True
    )
    apply_mask(src.resize((512, 512), Image.Resampling.LANCZOS), rounded_mask(512, 0.22)).save(
        PUBLIC / "icon-512.png", "PNG", optimize=True
    )

    # Icônes Android (legacy + round + adaptive foreground)
    for density, s in LEGACY.items():
        d_dir = RES / f"mipmap-{density}"
        resized = src.resize((s, s), Image.Resampling.LANCZOS)
        apply_mask(resized, rounded_mask(s, 0.22)).save(d_dir / "ic_launcher.png", "PNG", optimize=True)
        apply_mask(resized, circle_mask(s)).save(d_dir / "ic_launcher_round.png", "PNG", optimize=True)
        fg_s = FG[density]
        make_adaptive_fg(src, fg_s).save(d_dir / "ic_launcher_foreground.png", "PNG", optimize=True)

    # Écrans de démarrage Android
    for p in sorted(glob.glob(str(RES / "drawable*" / "splash.png"))):
        path = Path(p)
        with Image.open(path) as cur:
            w, h = cur.size
        make_splash(src, w, h, bg_rgb).save(path, "PNG", optimize=True)

    print(f"Icônes et splash générés (fond adaptatif : {top_hex} -> {mid_hex} -> {bot_hex})")


if __name__ == "__main__":
    main()
