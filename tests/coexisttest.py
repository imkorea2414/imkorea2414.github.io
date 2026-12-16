# 2026-12-16: 학생 로드맵(/student-roadmap/, 서비스 워커 없음, sr- 로 시작하는 이름 사용)도 함께 본다.
# 같은 사이트(imkorea2414.github.io)의 두 앱이 오프라인 캐시를 서로 지우지 않는지 (2026-12-07).
# 속독 앱 서비스 워커(scope /, 캐시 sr-…)와 숙제 알림장(scope /homework-app/, 캐시 hw-…)은 Cache Storage를 함께 쓴다.
# 예전에는 둘 다 새 버전이 활성화될 때 "자기 이름이 아닌 캐시를 전부" 지워서, 한쪽이 업데이트되면 다른 쪽 오프라인이 깨졌다.
#  1. 속독 앱 설치 → 숙제 앱 설치: 두 캐시 모두 있음
#  2. 숙제 앱 업데이트(hw 캐시 이름 변경): 속독 캐시(글꼴 포함) 그대로
#  3. 속독 앱 업데이트(sr 캐시 이름 변경): 숙제 캐시 그대로, 옛 속독 캐시만 지워짐
#  4. (Chromium) 오프라인: 속독 앱이 열리고 글꼴 오류 없음, /homework-app/은 숙제 앱 화면(속독 앱으로 바뀌지 않음)
# 외부 요청(글꼴 CDN, 숙제 앱 서버)은 막는다. WebKit은 오프라인 단계만 SKIP (통과 아님).
import os, re, time, shutil, tempfile, threading, functools, pathlib
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
ENGINE = os.environ.get('BROWSER', 'chromium')
errs, skips = [], []
def check(c, m):
    if not c: errs.append(m)

class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
def serve(folder):
    srv = ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=str(folder)))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv, f'http://localhost:{srv.server_address[1]}/'
def backdate(d):   # 테스트 서버는 수정 시각(초)으로 304를 답하므로 바꾸기 전 파일을 5초 전으로 (fontofflinetest.py 참고)
    past = time.time() - 5
    for f in d.rglob('*'): os.utime(f, (past, past))
def wait_eval(pg, expr, ms=20000):
    for _ in range(ms // 250):
        try:
            if pg.evaluate(expr): return True
        except Exception: pass
        pg.wait_for_timeout(250)
    return False

d = pathlib.Path(tempfile.mkdtemp(prefix='coexist-'))
for f in ['index.html', 'privacy.html', 'manifest.webmanifest', 'sw.js']: shutil.copy(ROOT / f, d / f)
for sub in ['icons', 'fonts', 'homework-app', 'student-roadmap']: shutil.copytree(ROOT / sub, d / sub)
# 숙제 앱은 https에서만 서비스 워커를 등록한다. 이 테스트 사본에서만 localhost도 허용한다 (저장소 파일은 그대로)
hwi = d / 'homework-app/index.html'; HW_REG = 'location.protocol==="https:"'
assert HW_REG in hwi.read_text(), 'homework-app registration condition changed: update this test'
hwi.write_text(hwi.read_text().replace(HW_REG, '(location.protocol==="https:"||location.hostname==="localhost")'))
SRV = re.search(r"VERSION = '([^']+)'", (d / 'sw.js').read_text()).group(1)
HWV = re.search(r'CACHE = "([^"]+)"', (d / 'homework-app/sw.js').read_text()).group(1)
srv, base = serve(d)
KEYS = "caches.keys().then(k => k.sort())"
FONTS = "n => caches.open(n).then(c => c.keys()).then(k => k.filter(r => r.url.endsWith('.woff2')).length)"

with sync_playwright() as p:
    b = getattr(p, ENGINE).launch()
    ctx = b.new_context(locale='ko-KR')
    ctx.route(re.compile(r'^https?://(?!localhost)'), lambda r: r.abort())
    pg = ctx.new_page(); pe = []; pg.on('pageerror', lambda e: pe.append(str(e)))

    # 1. 두 앱 설치
    pg.goto(base); check(wait_eval(pg, f"caches.keys().then(k => k.includes('{SRV}'))"), f'1 speed cache {SRV} not created')
    wait_eval(pg, "navigator.serviceWorker.ready.then(r => r.active && r.active.state === 'activated')")
    n_font = pg.evaluate(FONTS, SRV)
    pg.goto(base + 'homework-app/'); check(wait_eval(pg, f"caches.keys().then(k => k.includes('{HWV}'))"), f'1 homework cache {HWV} not created')
    pg.wait_for_timeout(500)
    k1 = pg.evaluate(KEYS); print('1 both installed:', k1, '| speed fonts cached:', n_font)
    check(SRV in k1 and HWV in k1 and n_font > 0, f'1 caches {k1}, fonts {n_font}')
    # 1b. 학생 로드맵: 속독 서비스 워커가 손대지 않아야 함 (캐시에 담지 않음). 이름이 sr- 로 시작하는 다른 앱 캐시도 지우면 안 됨
    pg.evaluate("caches.open('sr-score-draft-test').then(c => c.put('/student-roadmap/x', new Response('x')))")
    try: pg.goto(base + 'student-roadmap/'); pg.wait_for_timeout(500)
    except Exception as e: print('1b roadmap online navigation:', str(e).splitlines()[0][:80])
    rm_cached = pg.evaluate("caches.open('%s').then(c => c.keys()).then(k => k.filter(r => new URL(r.url).pathname.startsWith('/student-roadmap')).length)" % SRV)
    rm_ok = pg.evaluate("!document.querySelector('#dash')")
    print('1b roadmap page (not speed app)', rm_ok, '| speed cache entries for roadmap', rm_cached)
    check(rm_ok and rm_cached == 0, f'1b roadmap handled by speed app or cached ({rm_ok}, {rm_cached})')
    pe.clear()   # 로드맵 페이지는 외부 요청을 막아 둔 상태라 그 페이지의 오류는 이 테스트 대상이 아님

    # 2. 숙제 앱 업데이트 → 속독 캐시가 남아야 함
    backdate(d)
    hw = d / 'homework-app/sw.js'; HWV2 = HWV + '-next'
    hw.write_text(hw.read_text().replace(f'"{HWV}"', f'"{HWV2}"'))
    pg.goto(base + 'homework-app/')
    check(wait_eval(pg, f"caches.keys().then(k => k.includes('{HWV2}') && !k.includes('{HWV}'))"), 'homework update did not activate')
    k2 = pg.evaluate(KEYS); print('2 after homework update:', k2)
    check(SRV in k2 and pg.evaluate(FONTS, SRV) == n_font, f'2 speed cache removed by homework update {k2}')

    # 3. 속독 앱 업데이트 → 숙제 캐시가 남아야 함, 옛 속독 캐시는 지워짐
    backdate(d)
    sw = d / 'sw.js'; SRV2 = 'sr-v' + str(int(SRV.split('v')[-1]) + 1)
    sw.write_text(sw.read_text().replace(f"VERSION = '{SRV}'", f"VERSION = '{SRV2}'"))
    pg.goto(base)
    check(wait_eval(pg, f"caches.keys().then(k => k.includes('{SRV2}') && !k.includes('{SRV}'))"), 'speed update did not activate / old sr cache not removed')
    k3 = pg.evaluate(KEYS); print('3 after speed update:', k3)
    check(HWV2 in k3, f'3 homework cache removed by speed update {k3}')
    check('sr-score-draft-test' in k3, f'3 other app cache with sr- name removed by speed update {k3}')

    # 4. 오프라인
    if ENGINE == 'webkit':
        skips.append('4 offline (WebKit)'); print('SKIP 4 offline (WebKit)')
    else:
        pg.reload(); pg.wait_for_timeout(300)
        cdp = ctx.new_cdp_session(pg); cdp.send('Network.clearBrowserCache')
        ctx.set_offline(True)
        try: pg.goto(base + '?source=app'); pg.wait_for_timeout(400)
        except Exception as e: print('4 speed offline navigation failed:', str(e).splitlines()[0][:90])
        app = pg.evaluate("!!document.querySelector('#dash')")
        ferr = pg.evaluate("document.fonts.ready.then(() => [...document.fonts].filter(f => f.status === 'error').length)")
        try: pg.goto(base + 'homework-app/'); pg.wait_for_timeout(400)
        except Exception as e: print('4 homework offline navigation failed:', str(e).splitlines()[0][:90])
        try: hw_ok = pg.evaluate("!document.querySelector('#dash') && location.pathname.startsWith('/homework-app/') && document.body.innerText.length > 0")
        except Exception: hw_ok = False
        # 슬래시 없는 주소: 오프라인에서 속독 앱으로 바뀌면 안 된다 (브라우저 오프라인 화면은 괜찮음)
        try:
            pg.goto(base + 'homework-app'); pg.wait_for_timeout(300)
            noslash_ok = not pg.evaluate("!!document.querySelector('#dash')")
        except Exception: noslash_ok = True
        check(noslash_ok, '4 /homework-app (no slash) offline opened the speed app')
        print('4 offline: speed app', app, '| font errors', ferr, '| homework page (not speed app)', hw_ok, '| no-slash not speed app', noslash_ok)
        check(app and ferr == 0, f'4 speed offline app {app} font errors {ferr}')
        check(hw_ok, '4 homework offline page replaced by speed app or empty')
        for path in ['student-roadmap/', 'student-roadmap']:
            try:
                pg.goto(base + path); pg.wait_for_timeout(300)
                ok = not pg.evaluate("!!document.querySelector('#dash')")
            except Exception: ok = True   # 서비스 워커가 없는 앱이므로 브라우저 오프라인 화면은 정상
            print('4 offline /' + path, 'not speed app', ok)
            check(ok, f'4 /{path} offline opened the speed app')
        ctx.set_offline(False)
    check(not pe, f'page errors {pe[:2]}')
    b.close()
srv.shutdown(); shutil.rmtree(d, ignore_errors=True)
print('SKIPPED', skips)
print('ERR', errs)
