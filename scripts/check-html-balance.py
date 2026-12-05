#!/usr/bin/env python3
"""HTML 标签闭合体检
- void 元素（br/img/meta/link/hr/input/...）按 HTML5 规范豁免
- script/style 为 raw text 元素，内容不解析
- 自闭合 <x/> 直接弹栈
- 结束时栈必须为空；错配/多余闭合标签报行号
"""
import sys
from html.parser import HTMLParser

VOID = {"area", "base", "br", "col", "embed", "hr", "img", "input",
        "link", "meta", "param", "source", "track", "wbr",
        # SVG 里常见自闭合习惯
        "path", "rect", "circle", "line", "polyline", "polygon", "use", "stop"}

class BalanceChecker(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=False)
        self.stack = []
        self.errors = []

    def handle_starttag(self, tag, attrs):
        if tag in VOID:
            return
        # 检测自闭合写法 <x/>：get_starttag_text 以 '/>' 结尾
        raw = self.get_starttag_text() or ""
        if raw.rstrip().endswith("/>"):
            return
        self.stack.append((tag, self.getpos()[0]))

    def handle_startendtag(self, tag, attrs):
        pass  # <x/> 完整闭合

    def handle_endtag(self, tag):
        if tag in VOID:
            return
        if not self.stack:
            self.errors.append(f"行{self.getpos()[0]}: 多余的 </{tag}>（无对应开标签）")
            return
        # 栈顶不匹配 → 向下找（容忍 <p> 类隐式闭合的宽松策略前先精确报告）
        top_tag, top_line = self.stack[-1]
        if top_tag == tag:
            self.stack.pop()
            return
        # 在栈里找同名标签
        names = [t for t, _ in self.stack]
        if tag in names:
            # 中间有未闭合标签：把到该标签之间的都报出来，再弹到该处
            idx = len(names) - 1 - names[::-1].index(tag)
            for t, ln in self.stack[idx + 1:]:
                self.errors.append(f"行{self.getpos()[0]}: </{tag}> 前发现未闭合 <{t}>（开于行{ln}）")
            del self.stack[idx:]
        else:
            self.errors.append(f"行{self.getpos()[0]}: </{tag}> 无匹配开标签（栈顶是 <{top_tag}>，行{top_line}）")

def check(path):
    src = open(path, encoding="utf-8").read()
    c = BalanceChecker()
    c.feed(src)
    c.close()
    for tag, ln in c.stack:
        c.errors.append(f"文件尾: <{tag}>（行{ln}）未闭合")
    return c.errors

files = sys.argv[1:]
bad = 0
for f in files:
    errs = check(f)
    if errs:
        bad += 1
        print(f"\n[{f}] {len(errs)} 个闭合问题:")
        for e in errs[:15]:
            print(f"  {e}")
    else:
        print(f"[OK] {f}")
print(f"\n=== {'全部闭合正常' if bad == 0 else f'{bad} 个文件有闭合问题'} ===")
sys.exit(1 if bad else 0)
