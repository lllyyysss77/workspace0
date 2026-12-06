#!/usr/bin/env python3
"""全量编码体检：BOM / UTF-8 合法性 / 乱码特征 / 危险控制字符
扫描范围：src server scripts public(*.html/*.js/*.css) next.config.ts 等代码文件
排除：node_modules .next .git var download upload doc skills .zcode-site
"""
import os, sys, re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))  # 脚本位于 <项目根>/scripts/
SCAN_DIRS = ["src", "server", "scripts", "public"]
SCAN_FILES = [
    "next.config.ts", "tailwind.config.ts", "postcss.config.mjs",
    "eslint.config.mjs", "components.json", "tsconfig.json", "package.json",
]
CODE_EXT = {".js", ".mjs", ".cjs", ".ts", ".tsx", ".jsx", ".html", ".css", ".json", ".sh", ".md"}

# GBK→UTF8 乱码特征（锟斤拷 等）、替换字符、BOM
MOJIBAKE = re.compile(r'(锟斤拷|烫烫烫|屯屯Data|\ufffd)')
C0_BAD = re.compile(r'[\x00-\x08\x0b\x0c\x0e-\x1f]')  # 控制字符（\t \n \r 除外）

bom_files, bad_utf8, mojibake_files, ctrl_files = [], [], [], []
scanned = 0

def scan(path):
    global scanned
    try:
        raw = open(path, "rb").read()
    except OSError as e:
        print(f"[读失败] {path}: {e}")
        return
    scanned += 1
    rel = os.path.relpath(path, ROOT)
    # 1) BOM
    if raw.startswith(b"\xef\xbb\xbf"):
        bom_files.append(rel)
    # 2) UTF-8 合法性
    try:
        text = raw.decode("utf-8")
    except UnicodeDecodeError as e:
        bad_utf8.append((rel, str(e)))
        return
    # 3) 乱码特征（.md 文档里引用「锟斤拷」作示例说明的除外——本仓没有这种用法，直接报）
    m = MOJIBAKE.search(text)
    if m:
        mojibake_files.append((rel, m.group(0)))
    # 4) 危险控制字符
    m = C0_BAD.search(text)
    if m:
        line_no = text[:m.start()].count("\n") + 1
        ctrl_files.append((rel, line_no, repr(m.group(0))))

for d in SCAN_DIRS:
    for dirpath, dirnames, filenames in os.walk(os.path.join(ROOT, d)):
        dirnames[:] = [x for x in dirnames if x not in ("node_modules", ".next")]
        for fn in filenames:
            if os.path.splitext(fn)[1].lower() in CODE_EXT:
                scan(os.path.join(dirpath, fn))

for f in SCAN_FILES:
    p = os.path.join(ROOT, f)
    if os.path.exists(p):
        scan(p)

print(f"扫描文件数: {scanned}")
print(f"\n[1] UTF-8 BOM 文件 ({len(bom_files)}):")
for f in bom_files:
    print(f"  {f}")
print(f"\n[2] UTF-8 解码失败 ({len(bad_utf8)}):")
for f, e in bad_utf8:
    print(f"  {f}: {e}")
print(f"\n[3] 乱码特征 ({len(mojibake_files)}):")
for f, ch in mojibake_files:
    print(f"  {f}: {ch}")
print(f"\n[4] 危险控制字符 ({len(ctrl_files)}):")
for f, ln, ch in ctrl_files[:20]:
    print(f"  {f}:{ln} {ch}")

issues = len(bom_files) + len(bad_utf8) + len(mojibake_files) + len(ctrl_files)
print(f"\n=== 结论: {'全部干净' if issues == 0 else f'{issues} 个问题待处理'} ===")
sys.exit(1 if issues else 0)
