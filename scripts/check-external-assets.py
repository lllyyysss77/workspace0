#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
外链资产清零闸门（R9 · 2026-12-06 · 用户明令硬规则，写死进项目）

背景：row-player.html 画布底图曾引用 i.ibb.co 外链图床——用户早已把图片放进
public/canvas.png，App 侧 RealBoardPreview/BoardContentLayer 也早已全部本地化，
唯独 row-player.html 漏改，线上页面仍请求外部图床。用户明令：此类低级错误不得再犯，
全局清零并写进项目流程强制拦截。

硬规则：页面素材一律用项目内 public/ 本地文件，禁止引用任何外部图床/CDN 资源。

扫描范围 = 随站点发布的可见代码面：src/ public/ server/（doc/scripts 为文档与工具，
不在发布面；其中历史记录出现旧外链文字属档案，不拦截）。

三查：
  1) 外部资产 URL 清零：http(s):// 且以图片/字体/音视频/样式/脚本扩展名结尾的引用。
     data: URI 不算外链；本机 localhost/127.0.0.1 与 w3.org XML 命名空间为良性白名单。
  2) 图床黑名单：任何 http(s) URL 命中 ibb.co（含子域）即拦截，不论扩展名——
     直接钉死本次事故元凶，防止换个文件名再犯。
  3) 本地引用存在性：源码里 "/xxx.png" 形态的根路径素材引用必须在 public/ 下真实
     存在——防「改成 /canvas.png 但文件没放」的对称低级错误。
     运行期由 API 动态服务的目录（/pic/ /audio-cache/ /board-result/ /api/ /var/）
     不是 public/ 静态文件，列为白名单前缀。

白名单（逐条有理由，新增须同样注明）：
  - localhost / 127.0.0.1 / 0.0.0.0：本机测试端点；
  - www.w3.org：XML 命名空间标识（xmlns），浏览器不会发起资源请求；
  - fonts.gstatic.com/s/materialicons*：public/snapdom.js 内置的图标字体目录
    （休眠代码路径——仅当被截图页面声明 Material Icons 等字体家族才会用到；
    本项目页面用 antd SVG 图标 + public/fonts/ 本地字体，永不触发）。

退出码：0 = 全绿；1 = 发现违规。
接线：package.json `npm run check:assets`；scripts/build-zcode-stage.sh 组包第 0 步
强制调用（违规 = 部署中止，站点永不带外链资源上线）。
"""
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SCAN_DIRS = ('src', 'public', 'server')
TEXT_EXTS = {'.js', '.mjs', '.cjs', '.ts', '.tsx', '.jsx', '.html', '.htm', '.css', '.json', '.svg', '.txt'}

ASSET_EXTS = {
    'png', 'jpg', 'jpeg', 'gif', 'webp', 'avif', 'bmp', 'svg', 'ico',
    'woff', 'woff2', 'ttf', 'otf', 'eot',
    'css', 'js', 'mjs',
    'mp3', 'wav', 'ogg', 'm4a', 'mp4', 'webm',
}

URL_RE = re.compile(r"""https?://[^\s"'`<>()\[\]{}\\]+""")
LOCAL_REF_RE = re.compile(
    r"""["'](/[A-Za-z0-9_][A-Za-z0-9_./-]*\.(?:png|jpe?g|gif|webp|avif|svg|ico|css|js|mp3|wav|ogg|m4a))["']"""
)

# 运行期 API 动态服务目录（非 public/ 静态文件），本地存在性检查豁免
RUNTIME_PREFIXES = ('/pic/', '/audio-cache/', '/board-result/', '/api/', '/var/')


def host_of(url: str) -> str:
    rest = url.split('://', 1)[1]
    return rest.split('/', 1)[0].split('@')[-1].split(':')[0].lower()


def path_of(url: str) -> str:
    rest = url.split('://', 1)[1]
    return '/' + rest.split('/', 1)[1] if '/' in rest else '/'


def ext_of(path: str) -> str:
    path = path.split('?', 1)[0].split('#', 1)[0]
    return path.rsplit('.', 1)[-1].lower() if '.' in path.rsplit('/', 1)[-1] else ''


def is_local_host(host: str) -> bool:
    return host in ('localhost', '127.0.0.1', '0.0.0.0', '[::1]')


def is_w3_ns(host: str) -> bool:
    return host == 'www.w3.org'


def is_snapdom_font_catalog(url: str) -> bool:
    # snapdom.js 内置 Material Icons 字体目录（休眠路径，见文件头注释说明）
    return host_of(url) == 'fonts.gstatic.com' and path_of(url).startswith('/s/materialicons')


def is_banned_image_host(host: str) -> bool:
    return host == 'ibb.co' or host.endswith('.ibb.co')


def scan_file(path: str, violations: list, local_refs: list, scanned: list):
    ext = os.path.splitext(path)[1].lower()
    if ext not in TEXT_EXTS:
        return
    scanned.append(path)
    try:
        with open(path, encoding='utf-8', errors='replace') as fh:
            text = fh.read()
    except OSError as exc:
        violations.append((path, 0, f'文件读取失败：{exc}'))
        return
    for lineno, line in enumerate(text.splitlines(), 1):
        for m in URL_RE.finditer(line):
            url = m.group(0)
            host = host_of(url)
            if is_local_host(host) or is_w3_ns(host):
                continue
            if is_banned_image_host(host):
                violations.append((path, lineno, f'[黑名单图床] {url}  ← 硬规则：素材一律本地 public/，禁止 ibb.co 外链'))
                continue
            if is_snapdom_font_catalog(url):
                continue
            if ext_of(path_of(url)) in ASSET_EXTS:
                violations.append((path, lineno, f'[外部资产] {url}  ← 硬规则：素材一律本地 public/，禁止外部图床/CDN'))
        for m in LOCAL_REF_RE.finditer(line):
            ref = m.group(1)
            local_refs.append((path, lineno, ref))


def main() -> int:
    violations, local_refs, scanned = [], [], []
    for sub in SCAN_DIRS:
        base = os.path.join(ROOT, sub)
        if not os.path.isdir(base):
            continue
        for dirpath, _dirnames, filenames in os.walk(base):
            for name in filenames:
                scan_file(os.path.join(dirpath, name), violations, local_refs, scanned)

    # 第 3 查：根路径本地引用必须在 public/ 下真实存在
    missing = []
    seen_refs = set()
    for path, lineno, ref in local_refs:
        if ref in seen_refs:
            continue
        seen_refs.add(ref)
        if ref.startswith(RUNTIME_PREFIXES):
            continue
        if not os.path.isfile(os.path.join(ROOT, 'public', ref.lstrip('/'))):
            missing.append((path, lineno, ref))

    print(f'[check-external-assets] 扫描文件 {len(scanned)} 个（src/ public/ server/ 文本面）')
    print(f'[check-external-assets] 根路径本地素材引用 {len(seen_refs)} 个：{", ".join(sorted(seen_refs)) or "无"}')
    if violations:
        print(f'\n✗ 违规 {len(violations)} 处（硬规则：页面素材一律本地 public/，禁止外部图床/CDN）：')
        for path, lineno, msg in violations:
            print(f'  {os.path.relpath(path, ROOT)}:{lineno}  {msg}')
    if missing:
        print(f'\n✗ 本地引用缺失 {len(missing)} 处（根路径引用的文件不在 public/ 下）：')
        for path, lineno, ref in missing:
            print(f'  {os.path.relpath(path, ROOT)}:{lineno}  {ref} → public{ref} 不存在')
    if violations or missing:
        print('\n结论：✗ 外链资产未清零。请把素材放进 public/ 并改用根路径本地引用；'
              '本闸门已接入 build-zcode-stage.sh，违规即中止部署。')
        return 1
    print('结论：✓ 外链资产清零（外部资产 URL 0 · ibb.co 0 · 本地引用全部存在）')
    return 0


if __name__ == '__main__':
    sys.exit(main())
