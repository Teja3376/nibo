"""Turns the rounded artwork on black (icon-art.png) into a full square, because phones round icons themselves.
Run: python3 icon_square.py  ->  icon-square.png  (prints the background colour)"""
import os, struct, subprocess, tempfile, zlib
from collections import deque

bmp = os.path.join(tempfile.mkdtemp(), "a.bmp")
subprocess.run(["sips", "-s", "format", "bmp", "icon-art.png", "--out", bmp], check=True, capture_output=True)
d = open(bmp, "rb").read()
start, = struct.unpack_from("<I", d, 10)
w, h = struct.unpack_from("<ii", d, 18)
bytes_pp = struct.unpack_from("<H", d, 28)[0] // 8
stride = (w * bytes_pp + 3) & ~3

def pixel(x, y):  # top-down
    row = y if h < 0 else h - 1 - y
    b, g, r = d[start + row * stride + x * bytes_pp:][:3]
    return r, g, b

# the tile inside the black border
X0, Y0, X1, Y1 = 77, 84, 1171, 1165
W, H = X1 - X0, Y1 - Y0
rows = [[pixel(X0 + x, Y0 + y) for x in range(W)] for y in range(H)]

# black connected to the edge is outside the tile; grow it a little to take the soft rim with it
outside = [[False] * W for _ in range(H)]
queue = deque((x, y) for y in range(H) for x in (0, W - 1) if max(rows[y][x]) < 24)
queue.extend((x, 0) for x in range(W) if max(rows[0][x]) < 24)
for x, y in queue: outside[y][x] = True
while queue:
    x, y = queue.popleft()
    for a, b in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
        if 0 <= a < W and 0 <= b < H and not outside[b][a] and max(rows[b][a]) < 24:
            outside[b][a] = True; queue.append((a, b))
for _ in range(9):
    edge = [(x, y) for y in range(H) for x in range(W) if not outside[y][x]
            and ((x and outside[y][x - 1]) or (x < W - 1 and outside[y][x + 1]) or (y and outside[y - 1][x]) or (y < H - 1 and outside[y + 1][x]) or y < 9)]
    for x, y in edge:
        r, g, b = rows[y][x]
        if r < 110 and b < 130: outside[y][x] = True  # only background-like pixels, never fur

top, bottom = pixel(300, 180), pixel(130, 1000)  # the artwork's own purple, high and low
def fill(y):
    t = y / (H - 1)
    return tuple(round(a + (b - a) * t) for a, b in zip(top, bottom))

SIDE = max(W, H)
raw = bytearray()
for y in range(SIDE):
    raw.append(0)
    ty = y - (SIDE - H)  # bottom aligned: the body is cut off at the bottom edge
    for x in range(SIDE):
        raw.extend(fill(max(ty, 0)) if ty < 0 or x >= W or outside[ty][x] else rows[ty][x])

def chunk(kind, data):
    return struct.pack(">I", len(data)) + kind + data + struct.pack(">I", zlib.crc32(kind + data))
open("icon-square.png", "wb").write(b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", struct.pack(">IIBBBBB", SIDE, SIDE, 8, 2, 0, 0, 0))
                                    + chunk(b"IDAT", zlib.compress(bytes(raw), 9)) + chunk(b"IEND", b""))
print("#%02X%02X%02X" % fill(H // 2))
