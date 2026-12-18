#!/usr/bin/env python3
"""유도 펄스 PWA 아이콘 생성 스크립트 (PIL)."""
import math
import os
from PIL import Image, ImageDraw

OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "public", "icons")
os.makedirs(OUT, exist_ok=True)

INDIGO = (31, 58, 138, 255)
WHITE = (255, 255, 255, 255)
CRIMSON = (216, 30, 63, 255)


def draw_mark(img: Image.Image, cx: float, cy: float, ring_r: float, ring_w: float, sun_r: float) -> None:
    d = ImageDraw.Draw(img)
    # 엔소(원) 호: 3시 방향이 0도, 시계 방향. 위쪽에 열린 틈을 둔다.
    start, end = -150, 200
    bbox = [cx - ring_r, cy - ring_r, cx + ring_r, cy + ring_r]
    d.arc(bbox, start=start, end=end, fill=WHITE, width=int(ring_w))
    # 둥근 끝 캡
    for ang in (start, end):
        rad = math.radians(ang)
        px = cx + (ring_r - ring_w / 2) * math.cos(rad)
        py = cy + (ring_r - ring_w / 2) * math.sin(rad)
        r = ring_w / 2
        d.ellipse([px - r, py - r, px + r, py + r], fill=WHITE)
    # 가운데 붉은 원
    d.ellipse([cx - sun_r, cy - sun_r, cx + sun_r, cy + sun_r], fill=CRIMSON)


def rounded_icon(size: int, path: str) -> None:
    scale = 4
    s = size * scale
    img = Image.new("RGBA", (s, s), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    radius = int(s * 0.22)
    d.rounded_rectangle([0, 0, s - 1, s - 1], radius=radius, fill=INDIGO)
    draw_mark(img, s / 2, s / 2, s * 0.295, s * 0.068, s * 0.168)
    img = img.resize((size, size), Image.LANCZOS)
    img.save(path)


def square_icon(size: int, path: str, maskable: bool = False) -> None:
    scale = 4
    s = size * scale
    img = Image.new("RGBA", (s, s), INDIGO)
    if maskable:
        # 안전 영역(가운데 80%) 안에 마크 배치
        draw_mark(img, s / 2, s / 2, s * 0.25, s * 0.058, s * 0.14)
    else:
        draw_mark(img, s / 2, s / 2, s * 0.295, s * 0.068, s * 0.168)
    img = img.convert("RGB").resize((size, size), Image.LANCZOS)
    img.save(path)


if __name__ == "__main__":
    rounded_icon(192, os.path.join(OUT, "icon-192.png"))
    rounded_icon(512, os.path.join(OUT, "icon-512.png"))
    square_icon(512, os.path.join(OUT, "icon-maskable-512.png"), maskable=True)
    square_icon(180, os.path.join(OUT, "apple-touch-icon.png"))
    print("icons written to", OUT)
