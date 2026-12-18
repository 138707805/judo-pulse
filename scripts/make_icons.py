#!/usr/bin/env python3
"""저스트 유도 뉴스 (JUST JUDO NEWS) PWA 아이콘 생성 스크립트 (PIL).

박달 저스트유도짐(JUST JUDO)의 실제 인스타그램 엠블럼을 바탕으로 재현한
검은 바탕 + 파란 타원 링 + 흰 'J / UST' 배지를 아이콘에 그린다.
"""
import math
import os
from PIL import Image, ImageDraw, ImageFont

OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "public", "icons")
os.makedirs(OUT, exist_ok=True)

INK = (6, 7, 10, 255)
WHITE = (255, 255, 255, 255)
BLUE = (47, 111, 224, 255)
FONT_PATH = "/usr/share/fonts/truetype/liberation/LiberationSans-BoldItalic.ttf"


def load_font(size: int) -> ImageFont.FreeTypeFont:
    for candidate in (FONT_PATH, "/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf"):
        if os.path.exists(candidate):
            return ImageFont.truetype(candidate, size)
    return ImageFont.load_default()


def draw_emblem(img: Image.Image, cx: float, cy: float, scale: float) -> None:
    """scale: 아이콘 한 변 대비 엠블럼 지름 비율(0~1)."""
    d = ImageDraw.Draw(img)
    size = img.width
    rx = size * scale * 0.5
    ry = rx * 0.64
    ring_w = max(2, int(size * scale * 0.045))
    # 파란 타원 링
    d.ellipse([cx - rx, cy - ry, cx + rx, cy + ry], outline=BLUE, width=ring_w)

    # JUST — J는 꽉 찬 흰색, UST는 흰 외곽선(안쪽은 검은 바탕색으로 채워 외곽선만 남김)
    target_w = rx * 1.56
    font_size = int(size * scale * 0.3)
    font = load_font(font_size)
    j_w = d.textlength("J", font=font)
    ust_w = d.textlength("UST", font=font)
    total_w = j_w * 1.02 + ust_w
    if total_w > 0:
        font_size = max(8, int(font_size * target_w / total_w))
        font = load_font(font_size)
        j_w = d.textlength("J", font=font)
        ust_w = d.textlength("UST", font=font)
        total_w = j_w * 1.02 + ust_w
    bbox = d.textbbox((0, 0), "JUST", font=font)
    text_h = bbox[3] - bbox[1]
    x0 = cx - total_w / 2
    y0 = cy - text_h / 2 - bbox[1]
    stroke_w = max(1, int(size * scale * 0.014))
    d.text((x0, y0), "J", font=font, fill=WHITE)
    d.text(
        (x0 + j_w * 1.02, y0),
        "UST",
        font=font,
        fill=INK,
        stroke_width=stroke_w,
        stroke_fill=WHITE,
    )


def rounded_icon(size: int, path: str) -> None:
    scale = 4
    s = size * scale
    img = Image.new("RGBA", (s, s), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    d.rounded_rectangle([0, 0, s - 1, s - 1], radius=int(s * 0.22), fill=INK)
    draw_emblem(img, s / 2, s / 2, 0.94)
    img.resize((size, size), Image.LANCZOS).save(path)


def square_icon(size: int, path: str, maskable: bool = False) -> None:
    scale = 4
    s = size * scale
    img = Image.new("RGBA", (s, s), INK)
    # maskable 은 안전 영역(가운데 80%) 안에, 일반 아이콘은 큼직하게
    draw_emblem(img, s / 2, s / 2, 0.72 if maskable else 0.90)
    img.convert("RGB").resize((size, size), Image.LANCZOS).save(path)


if __name__ == "__main__":
    rounded_icon(192, os.path.join(OUT, "icon-192.png"))
    rounded_icon(512, os.path.join(OUT, "icon-512.png"))
    square_icon(512, os.path.join(OUT, "icon-maskable-512.png"), maskable=True)
    square_icon(180, os.path.join(OUT, "apple-touch-icon.png"))
    print("icons written to", OUT)
