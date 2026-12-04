"""对页面截图做像素级体检：内容是否铺满页面、是否有大片空白、配色是否多样。

用法: python screenshot_stats.py <截图路径> [列数] [行数]
在无法直接看图的情况下，用网格"非白像素占比"判断版面内容分布。
"""
import sys
from collections import Counter

from PIL import Image

path = sys.argv[1]
cols = int(sys.argv[2]) if len(sys.argv) > 2 else 8
rows = int(sys.argv[3]) if len(sys.argv) > 3 else 6

im = Image.open(path).convert("RGB")
w, h = im.size
small = im.resize((cols * 40, rows * 40))
px = list(small.getdata())


def is_ink(p, thr=236):
    # 近白（含极浅底色）视为空白，其余算"有内容"
    return not (p[0] >= thr and p[1] >= thr and p[2] >= thr)


print(f"size={w}x{h}")
grid = [[0] * cols for _ in range(rows)]
for y in range(rows * 40):
    for x in range(cols * 40):
        if is_ink(px[y * cols * 40 + x]):
            grid[y // 40][x // 40] += 1

print(f"--- 非白像素占比网格（{rows} 行 x {cols} 列，每格 40x40 采样，单位 %）---")
for r in range(rows):
    print(" ".join(f"{100 * grid[r][c] / 1600:3.0f}" for c in range(cols)))

ink_total = sum(sum(r) for r in grid)
print(f"整体非白占比: {100 * ink_total / (rows * cols * 1600):.1f}%")

# 主色分布（量化到 16 级，避免把渐变/抗锯齿算成很多色）
quant = Counter((p[0] // 16, p[1] // 16, p[2] // 16) for p in px)
total = len(px)
print("--- 面积前 8 的主色（量化后的 RGB 近似值，占比 %）---")
for (r, g, b), n in quant.most_common(8):
    print(f"rgb({r * 16:3d},{g * 16:3d},{b * 16:3d})  {100 * n / total:5.1f}%")
print(f"不同主色数（占比>0.5%）: {sum(1 for n in quant.values() if n / total > 0.005)}")
