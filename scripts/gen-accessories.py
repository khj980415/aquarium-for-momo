"""악세사리 착용 겹그림 만들기.

받은 선물 중 몸에 걸칠 수 있는 것(리본·머리핀·은 브로치·목도리)을
캐릭터 무대 그림(64x96) 위에 얹을 픽셀 조각으로 만든다.
- 조각 그림과 캐릭터·포즈별 자리는 이 파일에서 고친다.
- 목도리는 캐릭터 몸 윤곽(불투명 칸) 안쪽만 남도록 잘라 낸다.
결과: data/accessories.json (무대가 그대로 네모로 그린다)
  python3 scripts/gen-accessories.py            # json 만들기
  python3 scripts/gen-accessories.py preview.png  # + 미리보기
"""
import json, os, sys
from PIL import Image, ImageDraw

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CHARS = ['khice', 'tei', 'momo', 'thancred']
POSES = ['stand', 'walk1', 'walk2', 'sit', 'lie']

COLORS = {
    'k': '#3e3448',  # 은색 테두리
    'S': '#e6eaf2', 's': '#a4aab8', 'd': '#6e7486', 'h': '#ffffff', 'w': '#f4f0ff',
    'R': '#e8506a', 'r': '#a8284a', 'q': '#6e1834', 'p': '#ffb8c6',
    'K': '#5a1a30',  # 리본·머리핀 테두리
    'B': '#ee6a7e', 'b': '#b83c58', 'c': '#ffc0c8',
    'P': '#ffb0d0', 'Q': '#e07aa0', 'Y': '#ffe060',
    'M': '#4a1e28',  # 목도리 테두리
    'F': '#e85a5a', 'f': '#b03a44', 'e': '#fff0e0',
}

ART = {
    'ribbon': [
        ".KK.....KK.",
        "KcBKK.KKBcK",
        "KcBBbKbBBBK",
        "KBBbKBKbBBK",
        "KBbbKBKbbBK",
        ".KKKbKbKKK.",
        "...KbKbK...",
        "...KK.KK...",
    ],
    'hairpin': [
        ".KKK.KKK.",
        "KcPPKPPQK",
        "KPPKYKPQK",
        ".KKYYYKK.",
        "KPPKYKPQK",
        "KPPQKPQQK",
        ".KKK.KKK.",
    ],
    'brooch': [
        "..khk..",
        ".kSSsk.",
        "kSRpRsk",
        "kSRRrdk",
        "kSrrqdk",
        ".kssdk.",
        "..kwk..",
        "...k...",
    ],
}

# 자리: 그림 왼쪽 위 칸 (64x96 캔버스 기준). walk·lie 는 오른쪽을 보는 그림 기준.
# scarf: (y, x0, x1, 꼬리 x) — y줄부터 4줄 띠, 꼬리는 띠 아래로 늘어진다. 몸 밖은 잘림.
# flip: True 면 그림을 좌우 반전해서 얹는다.
ANCHORS = {
    'khice': {
        'stand': {'ribbon': (35, 49), 'hairpin': (15, 53), 'brooch': (29, 74), 'scarf': (73, 12, 52, 38)},
        'walk1': {'ribbon': (21, 49), 'hairpin': (23, 51), 'brooch': (35, 74), 'scarf': (73, 14, 50, 18)},
        'walk2': {'ribbon': (21, 48), 'hairpin': (23, 50), 'brooch': (35, 73), 'scarf': (72, 14, 50, 18)},
        'sit':   {'ribbon': (35, 55), 'hairpin': (13, 59), 'brooch': (29, 80), 'scarf': (76, 10, 54, 38)},
        'lie':   {'ribbon': (16, 62), 'hairpin': (11, 62)},
    },
    'tei': {
        'stand': {'ribbon': (36, 49), 'hairpin': (13, 55), 'brooch': (29, 74), 'scarf': (73, 8, 56, 38)},
        'walk1': {'ribbon': (20, 49), 'hairpin': (21, 55), 'brooch': (37, 74), 'scarf': (73, 10, 52, 18)},
        'walk2': {'ribbon': (20, 50), 'hairpin': (21, 56), 'brooch': (37, 75), 'scarf': (74, 10, 52, 18)},
        'sit':   {'ribbon': (36, 57), 'hairpin': (13, 65), 'brooch': (29, 80), 'scarf': (77, 8, 56, 38)},
        'lie':   {'ribbon': (43, 63), 'hairpin': (47, 71)},
    },
    'momo': {
        'stand': {'ribbon': (35, 44), 'hairpin': (15, 51), 'brooch': (29, 78), 'scarf': (75, 16, 48, 36)},
        'walk1': {'ribbon': (23, 42), 'hairpin': (25, 49), 'brooch': (36, 78), 'scarf': (75, 12, 52, 18)},
        'walk2': {'ribbon': (23, 44), 'hairpin': (25, 51), 'brooch': (36, 80), 'scarf': (77, 12, 52, 18)},
        'sit':   {'ribbon': (35, 49), 'hairpin': (15, 57), 'brooch': (29, 82), 'scarf': (78, 16, 48, 36)},
        'lie':   {'ribbon': (29, 61), 'hairpin': (35, 67)},
    },
    'thancred': {
        'stand': {'ribbon': (35, 43), 'hairpin': (13, 51), 'brooch': (29, 78), 'scarf': (76, 8, 56, 38)},
        'walk1': {'ribbon': (21, 42), 'hairpin': (23, 49), 'brooch': (36, 78), 'scarf': (76, 10, 54, 18)},
        'walk2': {'ribbon': (21, 44), 'hairpin': (23, 51), 'brooch': (36, 80), 'scarf': (78, 10, 54, 18)},
        'sit':   {'ribbon': (35, 49), 'hairpin': (13, 57), 'brooch': (29, 82), 'scarf': (78, 8, 56, 38)},
        'lie':   {'ribbon': (13, 60), 'hairpin': (19, 67)},
    },
}


def alpha_of(cid, pose):
    im = Image.open(os.path.join(ROOT, 'public', 'sprites', cid, f'{pose}.png')).convert('RGBA')
    return im


def paste_art(grid, art, ox, oy, flip=False):
    for y, row in enumerate(art):
        if flip:
            row = row[::-1]
        for x, ch in enumerate(row):
            if ch != '.' and 0 <= ox + x < 64 and 0 <= oy + y < 96:
                grid[oy + y][ox + x] = COLORS[ch]


def scarf(grid, im, spec):
    y, x0, x1, tail = spec
    a = im.getchannel('A')
    inside = lambda x, yy: 0 <= x < 64 and 0 <= yy < 96 and a.getpixel((x, yy)) > 0
    # 몸 윤곽 안쪽 폭을 재고, 양옆으로 1칸씩 도톰하게 삐져나오게. 가운데는 1칸 처진다.
    xs = [x for x in range(x0, x1 + 1) if inside(x, y + 2)]
    if not xs:
        return
    l, r = min(xs) - 1, max(xs) + 1
    third = (r - l) / 3
    band = ['M', 'F', 'e', 'f', 'M']  # 테두리 / 빨강 / 크림 줄무늬 / 그늘 / 테두리
    for x in range(l, r + 1):
        sag = 1 if l + third <= x <= r - third else 0
        edge = x in (l, r)
        for i, kind in enumerate(band):
            yy = y + i + sag
            if edge and i in (0, 4):
                continue  # 모서리를 둥글게
            ch = kind
            if edge:
                ch = 'M'
            elif kind == 'e':
                ch = 'e' if (x // 2) % 2 == 0 else 'F'
            grid[yy][x] = COLORS[ch]
    # 늘어진 꼬리 (폭 5) + 술
    tail_rows = ["MFFFM", "MFeFM", "MFFfM", "MFeFM", "MFFfM", "MMMMM", "M.M.M"]
    for i, row in enumerate(tail_rows):
        for j, ch in enumerate(row):
            yy, x = y + 4 + i, tail + j
            if ch != '.' and 0 <= x < 64 and yy < 96:
                grid[yy][x] = COLORS[ch]


def runs_of(grid):
    out = []
    for y in range(96):
        x = 0
        while x < 64:
            c = grid[y][x]
            e = x + 1
            while e < 64 and grid[y][e] == c:
                e += 1
            if c:
                out.append([x, y, e - x, c])
            x = e
    return out


def build():
    result = {}
    for cid in CHARS:
        result[cid] = {}
        for pose in POSES:
            im = alpha_of(cid, pose)
            spots = ANCHORS[cid][pose]
            result[cid][pose] = {}
            for item in ['ribbon', 'hairpin', 'brooch', 'scarf']:
                if item not in spots:
                    continue
                grid = [[None] * 64 for _ in range(96)]
                if item == 'scarf':
                    scarf(grid, im, spots[item])
                else:
                    ox, oy = spots[item][:2]
                    paste_art(grid, ART[item], ox, oy)
                result[cid][pose][item] = runs_of(grid)
    return result


def preview(result, path, items=('ribbon', 'hairpin', 'brooch', 'scarf'), S=4):
    cw, ch = 64 * S, 70 * S
    W = Image.new('RGBA', (cw * 5 * len(items) + 20 * (len(items) - 1), ch * 4), (70, 90, 110, 255))
    for k, item in enumerate(items):
        for r, cid in enumerate(CHARS):
            for c, pose in enumerate(POSES):
                im = alpha_of(cid, pose).copy()
                d = ImageDraw.Draw(im)
                for x, y, w, col in result[cid][pose].get(item, []):
                    d.rectangle([x, y, x + w - 1, y], fill=col)
                im = im.crop((0, 26, 64, 96)).resize((cw, ch), Image.NEAREST)
                W.alpha_composite(im, (k * (cw * 5 + 20) + c * cw, r * ch))
    W.save(path)


if __name__ == '__main__':
    res = build()
    out = {'items': ['ribbon', 'hairpin', 'brooch', 'scarf'], 'overlays': res}
    with open(os.path.join(ROOT, 'data', 'accessories.json'), 'w') as f:
        json.dump(out, f, ensure_ascii=False, separators=(',', ':'))
    if len(sys.argv) > 1:
        preview(res, sys.argv[1])
