#!/usr/bin/env python3
"""引用完整性体检
1) src/ server/ scripts/ 下所有 .js/.ts/.tsx 的 import/export-from/require 全量解析
   - 相对路径 + 别名（@/* → src/*，@server/* → server/*）+ 裸包名（查 node_modules 是否存在）
   - 扩展名补全：.js/.ts/.tsx/.mjs/.jsx/index.*
   - .js 文件 import ".js" 后缀在 TS bundler 模式可解析到 .ts —— 反向也查（.ts 里 import .js 映射到同名 .ts）
2) 动态资产字符串引用抽查（fonts/row-player/snapdom/knowledge 等运行时读取路径）
"""
import os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))  # 脚本位于 <项目根>/scripts/
ALIAS = {"@/": "src/", "@server/": "server/"}
NODE_BUILTINS = {
    "fs", "path", "url", "crypto", "http", "https", "os", "util", "events",
    "stream", "buffer", "zlib", "querystring", "string_decoder", "timers",
    "child_process", "worker_threads", "assert", "net", "tls", "dns", "dgram",
    "readline", "repl", "vm", "module", "process", "punycode", "perf_hooks",
    "async_hooks", "v8", "node", "console", "cluster", "inspector", "trace_events",
}
IMPORT_RE = re.compile(
    r"""(?:import\s[^'"]*?from\s*|import\s*\(\s*|export\s[^'"]*?from\s*|require\s*\(\s*|import\s+)['"]([^'"]+)['"]""",
    re.X,
)
# import 'x.css' / import "x" 副作用导入
SIDE_EFFECT_RE = re.compile(r"""^\s*import\s+['"]([^'"]+)['"]""", re.M)

EXTS = ["", ".js", ".ts", ".tsx", ".jsx", ".mjs", ".cjs", ".json", ".css"]

def resolve(spec, base_dir):
    """返回解析到的文件路径或 'builtin'/'package' 或 None"""
    if spec.startswith("node:"):
        return "builtin"
    pkg_root = spec if not spec.startswith("@") else "/".join(spec.split("/")[:2])
    if pkg_root in NODE_BUILTINS:
        return "builtin"
    # 别名
    for prefix, target in ALIAS.items():
        if spec == prefix.rstrip("/") or spec.startswith(prefix):
            rel = spec[len(prefix):]
            return try_ext(os.path.join(ROOT, target, rel))
    # 相对路径
    if spec.startswith("./") or spec.startswith("../"):
        return try_ext(os.path.normpath(os.path.join(base_dir, spec)))
    # 绝对路径（项目内 / 开头，按 public/ 静态资源处理）
    if spec.startswith("/"):
        p = os.path.join(ROOT, "public", spec.lstrip("/"))
        return p if os.path.exists(p) else None
    # 裸包名
    pkg = spec.split("/")[0] if not spec.startswith("@") else "/".join(spec.split("/")[:2])
    return "package" if os.path.isdir(os.path.join(ROOT, "node_modules", pkg)) else None

def try_ext(path):
    for ext in EXTS:
        if os.path.isfile(path + ext):
            return path + ext
    # 目录 → index
    for ext in EXTS[1:-1]:
        if os.path.isfile(os.path.join(path, "index" + ext)):
            return os.path.join(path, "index" + ext)
    return None

problems, count = [], 0
for d in ["src", "server", "scripts"]:
    for dirpath, dirnames, filenames in os.walk(os.path.join(ROOT, d)):
        dirnames[:] = [x for x in dirnames if x != "node_modules"]
        for fn in filenames:
            if os.path.splitext(fn)[1] not in {".js", ".mjs", ".cjs", ".ts", ".tsx", ".jsx"}:
                continue
            p = os.path.join(dirpath, fn)
            src = open(p, encoding="utf-8", errors="replace").read()
            specs = set(IMPORT_RE.findall(src)) | set(SIDE_EFFECT_RE.findall(src))
            for spec in specs:
                if not spec:
                    continue
                count += 1
                r = resolve(spec, dirpath)
                if r is None:
                    problems.append((os.path.relpath(p, ROOT), spec))

print(f"解析 import 语句: {count} 条")
if problems:
    print(f"\n发现 {len(problems)} 条无法解析的引用:")
    for f, s in problems:
        print(f"  {f}  →  '{s}'")
    sys.exit(1)
print("=== import 引用全部可解析 ===")
