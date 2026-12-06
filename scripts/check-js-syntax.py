#!/usr/bin/env python3
"""JS/TS 语法全量体检
1) src/server/scripts 下所有 .js/.mjs → node --check（.mjs 副本保证 ESM 语义）
2) public/*.js（snapdom 等独立脚本）→ node --check
3) public/*.html 内联 <script> 块 → 抽取后 node --check（跳过 src= 外链）
4) .sh 脚本 → bash -n
输出所有语法错误。
"""
import os, re, subprocess, tempfile, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))  # 脚本位于 <项目根>/scripts/
errors = []
checked = {"js": 0, "inline": 0, "sh": 0}

def node_check_esm(source: str, label: str):
    """用 .mjs 临时文件让 node 以 ESM 语义做语法检查"""
    checked["js"] += 1
    with tempfile.NamedTemporaryFile("w", suffix=".mjs", delete=False, encoding="utf-8") as f:
        f.write(source)
        tmp = f.name
    try:
        r = subprocess.run(["node", "--check", tmp], capture_output=True, text=True, timeout=30)
        if r.returncode != 0:
            # 提取真实行号：临时文件内容与源一致，行号直接可用
            errors.append((label, r.stderr.strip()[:500]))
    finally:
        os.unlink(tmp)

def node_check_cjs_file(path: str):
    checked["js"] += 1
    r = subprocess.run(["node", "--check", path], capture_output=True, text=True, timeout=30)
    if r.returncode != 0:
        errors.append((os.path.relpath(path, ROOT), r.stderr.strip()[:500]))

def bash_check(path: str):
    checked["sh"] += 1
    r = subprocess.run(["bash", "-n", path], capture_output=True, text=True, timeout=30)
    if r.returncode != 0:
        errors.append((os.path.relpath(path, ROOT), r.stderr.strip()[:300]))

# --- 1) src/ server/ scripts/ 的 .js / .mjs ---
for d in ["src", "server", "scripts"]:
    for dirpath, dirnames, filenames in os.walk(os.path.join(ROOT, d)):
        dirnames[:] = [x for x in dirnames if x not in ("node_modules", ".next")]
        for fn in filenames:
            p = os.path.join(dirpath, fn)
            ext = os.path.splitext(fn)[1]
            rel = os.path.relpath(p, ROOT)
            if ext == ".mjs":
                node_check_esm(open(p, encoding="utf-8").read(), rel)
            elif ext == ".js":
                node_check_esm(open(p, encoding="utf-8").read(), rel)
            elif ext == ".sh":
                bash_check(p)

# --- 2) public 下独立 .js（snapdom 等） ---
for fn in os.listdir(os.path.join(ROOT, "public")):
    if fn.endswith(".js"):
        node_check_cjs_file(os.path.join(ROOT, "public", fn))

# --- 3) public/*.html 内联 <script>（无 src 的块） ---
for dirpath, dirnames, filenames in os.walk(os.path.join(ROOT, "public")):
    dirnames[:] = [x for x in dirnames if x != "audio-cache"]
    for fn in filenames:
        if not fn.endswith(".html"):
            continue
        p = os.path.join(dirpath, fn)
        rel = os.path.relpath(p, ROOT)
        html = open(p, encoding="utf-8").read()
        for i, m in enumerate(re.finditer(r"<script(\b[^>]*)>(.*?)</script>", html, re.S | re.I)):
            attrs, body = m.group(1), m.group(2)
            if re.search(r"\bsrc\s*=", attrs):
                continue  # 外链，语法由目标文件自查
            if not body.strip():
                continue
            checked["inline"] += 1
            node_check_esm(body, f"{rel} <script>#{i + 1}")

print(f"独立 JS 检查: {checked['js']} 个 | HTML 内联 script 检查: {checked['inline']} 块 | sh 检查: {checked['sh']} 个")
if errors:
    print(f"\n发现 {len(errors)} 个语法错误:")
    for label, err in errors:
        print(f"\n[{label}]\n{err}")
    sys.exit(1)
print("=== JS/sh 语法全部通过 ===")
