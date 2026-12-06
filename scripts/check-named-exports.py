#!/usr/bin/env python3
"""具名导入 vs 实际导出 校验
- 解析 src/server 下所有 .ts/.tsx/.js 文件的 `import { A, B as C } from './x'`
- 在目标文件里找 export（export function/class/const/let/var、export { ... }、export default）
- 跨 .ts ↔ .js 引用：.js 文件 import './foo.js' 可能解析到 foo.ts，导出侧同理对查
"""
import os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))  # 脚本位于 <项目根>/scripts/
ALIAS = {"@/": "src/", "@server/": "server/"}
NAMED_IMPORT_RE = re.compile(
    r"""import\s*\{([^}]+)\}\s*from\s*['"]([^'"]+)['"]"""
)
EXPORT_RES = [
    re.compile(r"""export\s+(?:async\s+)?function\s+(\w+)"""),
    re.compile(r"""export\s+(?:const|let|var)\s+(\w+)"""),
    re.compile(r"""export\s+class\s+(\w+)"""),
    re.compile(r"""export\s+default\s+(?:function\s+)?(\w+)?"""),
    re.compile(r"""export\s*\{([^}]+)\}"""),
]

def exports_of(path):
    """返回文件导出名单（含 default）。跨扩展：同目录同名 .js/.ts/.tsx 都查。"""
    base, _ = os.path.splitext(path)
    candidates = [base + ext for ext in (".js", ".ts", ".tsx", ".mjs") if os.path.isfile(base + ext)]
    if not candidates and os.path.isfile(path):
        candidates = [path]
    names = set()
    for c in candidates:
        src = open(c, encoding="utf-8", errors="replace").read()
        for rex in EXPORT_RES[:4]:
            for m in rex.finditer(src):
                if m.group(1):
                    names.add(m.group(1))
                else:
                    names.add("default")
        for m in EXPORT_RES[4].finditer(src):
            for piece in m.group(1).split(","):
                piece = piece.strip()
                if not piece:
                    continue
                # "a as b" → 对外名是 b
                parts = piece.split()
                names.add(parts[-1] if len(parts) > 1 else parts[0])
    return names

def resolve_file(spec, base_dir):
    for prefix, target in ALIAS.items():
        if spec.startswith(prefix):
            p = os.path.join(ROOT, target, spec[len(prefix):])
            base, ext = os.path.splitext(p)
            for e in (".js", ".ts", ".tsx", ".mjs"):
                if os.path.isfile(base + e):
                    return base + e
            return None
    if spec.startswith("./") or spec.startswith("../"):
        p = os.path.normpath(os.path.join(base_dir, spec))
        base, ext = os.path.splitext(p)
        for e in (".js", ".ts", ".tsx", ".mjs"):
            if os.path.isfile(base + e):
                return base + e
    return None

problems, total = [], 0
for d in ["src", "server"]:
    for dirpath, dirnames, filenames in os.walk(os.path.join(ROOT, d)):
        dirnames[:] = [x for x in dirnames if x != "node_modules"]
        for fn in filenames:
            if os.path.splitext(fn)[1] not in {".js", ".mjs", ".ts", ".tsx"}:
                continue
            p = os.path.join(dirpath, fn)
            src = open(p, encoding="utf-8", errors="replace").read()
            for m in NAMED_IMPORT_RE.finditer(src):
                names_raw, spec = m.group(1), m.group(2)
                target = resolve_file(spec, dirpath)
                if not target:
                    continue  # 包导入，上一脚本已查
                exp = exports_of(target)
                for piece in names_raw.split(","):
                    piece = piece.strip()
                    if not piece:
                        continue
                    # "B as C" → 本文件用 C，需要目标导出 B
                    parts = piece.split()
                    imported = parts[0] if len(parts) >= 3 and parts[1] == "as" else piece.split(" as ")[0]
                    imported = imported.strip()
                    total += 1
                    if imported and imported not in exp:
                        problems.append((os.path.relpath(p, ROOT), imported, os.path.relpath(target, ROOT)))

print(f"校验具名导入: {total} 个")
if problems:
    print(f"\n发现 {len(problems)} 个不存在的导出引用:")
    for f, name, target in problems:
        print(f"  {f}: import {{ {name} }} ← {target}（该名不存在）")
    sys.exit(1)
print("=== 具名导入全部命中实际导出 ===")
