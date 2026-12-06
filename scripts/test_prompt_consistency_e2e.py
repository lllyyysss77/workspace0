#!/usr/bin/env python3
"""E2E：对已构建的 stage 起真服务，抓上游请求，断言提示词新规则在位 + 错误引导零残留。

覆盖：
  A) Agent B：system prompt 含 §1.4 / §8 第13条；user content 含直播板书一致性提醒；
     handoff 里的 commonMistakes / 易错点 / m 被剥离；无「反例 vs 正例」「错误写法」等残留。
  B) Check Agent：system prompt 含 §4.5；user content 含「板书与口播必须同一套内容」。
"""
import json
import os
import signal
import subprocess
import sys
import threading
import time
import urllib.request
from http.server import BaseHTTPRequestHandler, HTTPServer

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))  # 脚本位于 <项目根>/scripts/
STAGE = os.path.join(ROOT, '.zcode-site/stage')
APP_PORT = 3100
ECHO_PORT = 3998

captured = []
lock = threading.Lock()


class Echo(BaseHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def do_POST(self):
        length = int(self.headers.get('content-length', 0))
        raw = self.rfile.read(length)
        try:
            body = json.loads(raw)
        except Exception:
            body = {}
        with lock:
            captured.append({'path': self.path, 'body': body})
        # 判断是 Check 还是 B：Check 的 system 以 "# Check Agent" 开头
        sys_text = ''
        for m in body.get('messages', []):
            if m.get('role') == 'system':
                c = m.get('content')
                sys_text = c if isinstance(c, str) else json.dumps(c, ensure_ascii=False)
                break
        if '# Check Agent' in sys_text:
            # 回 1 行，与输入 currentRows 行数一致
            rows = [{'stage': '分析', 'speech': '我们看条件。', 'board': {'startDelay': 0, 'content': '总长=10米'}, 'actionSpec': []}]
            payload = {'rows': rows, 'changes': []}
        else:
            rows = [{'stage': '题目', 'speech': '我们看这道题。', 'board': {'startDelay': 0, 'content': ''}, 'actionSpec': []}]
            payload = {'rows': rows}
        out = json.dumps({
            'choices': [{'message': {'role': 'assistant', 'content': json.dumps(payload, ensure_ascii=False)}, 'finish_reason': 'stop'}],
            'usage': {'total_tokens': 10},
        }, ensure_ascii=False).encode('utf-8')
        self.send_response(200)
        self.send_header('content-type', 'application/json')
        self.send_header('content-length', str(len(out)))
        self.end_headers()
        self.wfile.write(out)


def wait_health(url, timeout=60):
    deadline = time.time() + timeout
    while time.time() < deadline:
        try:
            with urllib.request.urlopen(url, timeout=3) as resp:
                if resp.status == 200:
                    return True
        except Exception:
            time.sleep(0.5)
    return False


def post_json(url, payload):
    data = json.dumps(payload, ensure_ascii=False).encode('utf-8')
    req = urllib.request.Request(url, data=data, headers={'Content-Type': 'application/json'}, method='POST')
    with urllib.request.urlopen(req, timeout=60) as resp:
        return resp.status, json.loads(resp.read().decode('utf-8'))


def system_text(body):
    for m in body.get('messages', []):
        if m.get('role') == 'system':
            c = m.get('content')
            return c if isinstance(c, str) else json.dumps(c, ensure_ascii=False)
    return ''


def user_text(body):
    for m in body.get('messages', []):
        if m.get('role') == 'user':
            c = m.get('content')
            if isinstance(c, str):
                return c
            return json.dumps(c, ensure_ascii=False)
    return ''


def main():
    echo = HTTPServer(('127.0.0.1', ECHO_PORT), Echo)
    threading.Thread(target=echo.serve_forever, daemon=True).start()

    env = dict(os.environ)
    env['PORT'] = str(APP_PORT)
    proc = subprocess.Popen(
        ['bash', 'start.sh'],
        cwd=STAGE,
        env=env,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
        preexec_fn=os.setsid,
    )
    failures = []

    def check(name, cond, detail=''):
        print(('  PASS ' if cond else '  FAIL ') + name + ((' — ' + detail) if detail and not cond else ''))
        if not cond:
            failures.append(name)

    try:
        if not wait_health(f'http://127.0.0.1:{APP_PORT}/api/health'):
            print('!! stage 服务未就绪')
            sys.exit(1)

        handoff = {
            'handoffVersion': 1,
            'problemText': '一根钢管长10米，第一次截去它的十分之七，第二次截去余下的三分之一，还剩多少米？',
            'problemType': 'word',
            'relatedKnowledge': [{
                '知识点': '分数乘法应用题',
                '考点': '部分=整体x分率',
                '策略方法': '先定单位1',
                '讲解要点举例': '①看到大数8→②想8加几等于10→③从小数5中分出2给8',
                '易错点': '单位1搞错；直接拿百分之一去乘',
                '总结归纳': '先定单位1再列式',
            }],
            'knowledgeAnalysis': {
                'teachingFocus': '先定单位1',
                'keyFormulaList': ['部分=整体x分率'],
                'formulaHints': ['部分=整体x分率：已知整体与分率求部分时用'],
                'commonMistakes': ['单位1搞错', '直接拿百分之一去乘'],
                'coreKnowledge': [{
                    'knowledgeId': 'kp_1',
                    'knowledgePoint': '分数乘法应用题',
                    'formula': '部分=整体x分率',
                    'examinationPoint': '单位1',
                    'strategy': '先定单位1',
                    'commonMistakes': ['单位1搞错'],
                    'summary': '先定单位1',
                    'rawKnowledgeRecord': {'易错点': '单位1搞错', '讲解要点举例': '①先定单位1→②再列式'},
                }],
            },
        }
        status, data = post_json(f'http://127.0.0.1:{APP_PORT}/api/agent-b-v2/generate', {
            'endpoint': f'http://127.0.0.1:{ECHO_PORT}/v1/chat/completions',
            'apiKey': 'test-key',
            'model': 'test-model',
            'handoff': handoff,
        })
        check('B 接口 200 且 ok', status == 200 and data.get('ok') is True, str(data)[:200])
        b_req = captured[-1]['body'] if captured else {}
        b_sys = system_text(b_req)
        b_user = user_text(b_req)

        print('== Agent B 提示词断言 ==')
        check('system 含 §1.1 最高规则', '### 1.1 最高规则' in b_sys)
        check('system 含「每一行板书必须在口播里边写边念」', '每一行板书必须在对应 row 的口播稿里边写边念' in b_sys)
        check('system 含 §8 第13条自检', '13. **板书与口播同一套内容' in b_sys)
        check('system 含直播板书人设', '你是在直播板书解题讲课' in b_sys)
        check('user 含直播板书一致性提醒', '直播板书一致性：你是在直播板书解题讲课' in b_user)
        check('无「反例 vs 正例」', '反例 vs 正例' not in b_sys)
        check('无「错误写法」', '错误写法' not in b_sys)
        check('无「好多小朋友」', '好多小朋友' not in b_sys and '好多小朋友' not in b_user)
        check('无「很多小朋友」', '很多小朋友' not in b_sys and '很多小朋友' not in b_user)
        check('无「那可不行」/「为啥不行」', '那可不行' not in b_sys and '为啥不行' not in b_sys)
        check('提示词与 handoff 无 ① 式圈号', not any(c in b_sys + b_user for c in '①②③④⑤⑥⑦⑧⑨⑩'))
        check('handoff 圈号已归一为 1) 2) 3)', '1)看到大数8' in b_user and '2)想8加几等于10' in b_user and '3)从小数5中分出2' in b_user)
        check('handoff 已剥离 commonMistakes', 'commonMistakes' not in b_user)
        check('handoff 已剥离 易错点', '易错点' not in b_user)
        check('handoff 已剥离知识库 m 字段', '"m"' not in b_user and '"m":' not in b_user)

        current_rows = [{'stage': '分析', 'speech': '我们看条件。', 'board': {'startDelay': 0, 'content': '总长=10米'}, 'actionSpec': []}]
        status2, data2 = post_json(f'http://127.0.0.1:{APP_PORT}/api/check-agent/check', {
            'endpoint': f'http://127.0.0.1:{ECHO_PORT}/v1/chat/completions',
            'apiKey': 'test-key',
            'model': 'test-model',
            'currentRows': current_rows,
        })
        check('Check 接口 200 且 ok', status2 == 200 and data2.get('ok') is True, str(data2)[:200])
        c_req = captured[-1]['body'] if captured else {}
        c_sys = system_text(c_req)
        c_user = user_text(c_req)

        print('== Check Agent 提示词断言 ==')
        check('system 含 §0 最高规则', '## 0. 最高规则' in c_sys)
        check('system 含 §4.1 板书与口播同一套内容', '### 4.1 板书与口播同一套内容' in c_sys)
        check('system 含最终自检「同一套内容」', '每行 speech 与 board 是同一套内容' in c_sys)
        check('user 含「板书与口播必须同一套内容」', '板书与口播必须同一套内容' in c_user)
        check('无「很多小朋友容易错」', '很多小朋友容易错' not in c_sys and '很多小朋友容易错' not in c_user)
        check('提示词与输入无 ① 式圈号', not any(c in c_sys + c_user for c in '①②③④⑤⑥⑦⑧⑨⑩'))

        print('=' * 50)
        if failures:
            print(f'FAIL {len(failures)} 项：', '；'.join(failures))
            sys.exit(1)
        print('ALL PASS：新规则在位，指桑骂槐/错误示范零残留，handoff 错误数据已剥离')
    finally:
        try:
            os.killpg(os.getpgid(proc.pid), signal.SIGTERM)
        except Exception:
            pass
        echo.shutdown()


if __name__ == '__main__':
    main()
