# BUG-01 (2026-12-16 실기기 보고): 시각능력 1분 측정을 한 뒤 1분 형성평가에서 마지막 낱말을 고르고 "확인"을 눌러도 넘어가지 않음.
# 원인: 두 화면의 확인 버튼이 같은 id(markOk)를 썼다. 시각능력 측정 뒤에도 훈련 화면에 그 버튼이 남아 있어서,
#       형성평가 화면이 "id로 찾은 첫 버튼"(= 숨은 훈련 화면 버튼)에 동작을 붙이고 실제로 보이는 버튼에는 아무 동작이 없었다.
# Android 휴대폰 화면(터치)으로: 시각능력 측정 → 형성평가 → 마지막 쪽에서 낱말 터치 → 확인 터치
#   → 문항 화면 → 9점 이해도·객관식 → 결과(R.E.I.) → 기록 저장까지.
# 시각능력 측정 없이 바로 형성평가를 하는 경우도 함께 본다.
import os, re, json, pathlib
from playwright.sync_api import sync_playwright

URL = pathlib.Path(__file__).resolve().parent.parent.joinpath('index.html').as_uri()
ENGINE = os.environ.get('BROWSER', 'chromium')
errs = []
def check(c, m):
    if not c: errs.append(m)
def on(pg): return pg.evaluate("document.querySelector('.screen.on').id")
def tap_center(pg, js):   # js: 요소를 돌려주는 식. 그 요소의 가운데를 손가락으로 누른다
    pt = pg.evaluate("(() => { const e = " + js + "; if (!e) return null; if (!e.closest('#reader')) e.scrollIntoView({ block: 'center' }); const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; })()")
    if pt: pg.touchscreen.tap(pt[0], pt[1])
    return pt
def tick(pg, ms=300):
    pg.wait_for_timeout(60); pg.clock.run_for(ms); pg.wait_for_timeout(60)
def home(pg):
    for sel in ['#mrBack', '#backBtn']:
        if pg.is_visible(sel): tap_center(pg, f"document.querySelector('{sel}')"); tick(pg)
def test_item(pg, name):
    home(pg)
    tap_center(pg, "[...document.querySelectorAll('#tabbar button')].find(b => (b.dataset.tab || b.textContent) == 'Test')"); tick(pg)
    tap_center(pg, "[...document.querySelectorAll('#teList li button')].find(b => b.textContent.includes(" + json.dumps(name) + "))"); tick(pg)
    if pg.is_visible('#briefGo'): tap_center(pg, "document.querySelector('#briefGo')"); tick(pg)

def visual_check(pg):
    test_item(pg, '시각능력')
    pg.clock.run_for(3500); tick(pg); pg.clock.run_for(61000); tick(pg, 500)
    check(on(pg) == 'player', f'visual check not in player: {on(pg)}')
    tap_center(pg, "[...document.querySelectorAll('#stage .c')][12]"); tick(pg)
    check(pg.query_selector('#phaseLabel #markOk') is not None, 'visual check confirm not shown')
    tap_center(pg, "document.querySelector('#phaseLabel button')"); tick(pg)
    check(on(pg) == 'check', f'visual check confirm did not go to check: {on(pg)}')
    tap_center(pg, "document.querySelector('#toResult')"); tick(pg)
    check(on(pg) == 'result', f'visual check result not shown: {on(pg)}')

def measure(pg, tag):
    test_item(pg, '1분 형성평가')
    pg.clock.run_for(3500); tick(pg)
    for _ in range(40):                       # 마지막 쪽까지 (실기기 보고와 같게)
        if pg.is_disabled('#pgNext'): break
        tap_center(pg, "document.querySelector('#pgNext')"); tick(pg, 50)
    pg.clock.run_for(61000); tick(pg, 500)
    check(pg.inner_text('#rdTime').strip() == '0:00', f'{tag}: timer not at 0:00')
    # 마지막 쪽, 마지막 문장 끝 근처 낱말 (화면 안에 보이는 낱말 중 끝에서 두 번째)
    word = pg.evaluate("(() => { const ws = [...document.querySelectorAll('#reader .w')].filter(w => { const r = w.getBoundingClientRect(); return r.width > 0 && r.left >= 0 && r.right <= innerWidth; }); return ws.length > 1 ? ws[ws.length - 2].textContent : null; })()")
    tap_center(pg, "(() => { const ws = [...document.querySelectorAll('#reader .w')].filter(w => { const r = w.getBoundingClientRect(); return r.width > 0 && r.left >= 0 && r.right <= innerWidth; }); return ws[ws.length - 2]; })()"); tick(pg)
    bar = pg.inner_text('#markBar')
    check(word and word in bar, f'{tag}: word not selected ({word!r}, bar {bar!r})')
    tap_center(pg, "document.querySelector('#markBar button')"); tick(pg)
    check(on(pg) == 'mquiz', f'{tag}: confirm did not open questions (screen {on(pg)})')
    if on(pg) != 'mquiz': return None
    tap_center(pg, "[...document.querySelectorAll('#scale9 button')].find(b => b.textContent == '6')"); tick(pg, 50)
    for k in range(len(pg.query_selector_all('#mcqs fieldset'))):
        tap_center(pg, f"document.querySelectorAll('#mcqs fieldset')[{k}].querySelector('.opts button')"); tick(pg, 50)
    check(not pg.is_disabled('#qSubmit'), f'{tag}: submit still disabled after answering')
    tap_center(pg, "document.querySelector('#qSubmit')"); tick(pg)
    check(on(pg) == 'mresult', f'{tag}: result screen not shown ({on(pg)})')
    rec = pg.evaluate("JSON.parse(localStorage.getItem('sr-proto-meas-v1') || '[]').slice(-1)[0] || null")
    shown = pg.inner_text('#mrRei')
    print(tag, '| word', word, '| speed', rec and rec['speed'], 'self9', rec and rec['self9'], 'rei', rec and rec['rei'], 'shown', shown.replace('\n', ' ')[:40])
    check(rec and rec['self9'] == 6 and rec.get('reiV') == 2 and abs(rec['rei'] - round(rec['speed'] * 6) / 10) < 1e-9, f'{tag}: record {rec}')
    check(re.search(r'\d', shown) is not None, f'{tag}: R.E.I. not shown ({shown!r})')
    return rec

with sync_playwright() as p:
    b = getattr(p, ENGINE).launch()
    for dev in ['Pixel 7', 'Galaxy S24']:
        opts = dict(p.devices[dev]); opts.pop('default_browser_type', None)
        if ENGINE == 'webkit': opts.pop('is_mobile', None)   # WebKit은 모바일 모드를 지원하지 않음 (터치는 그대로)
        ctx = b.new_context(**opts, locale='ko-KR', color_scheme='dark')
        ctx.add_init_script("if (!sessionStorage.getItem('seeded')) { localStorage.setItem('sr-proto-calib-v1', JSON.stringify({ pxPerMm: 3.9, distance: 40 })); sessionStorage.setItem('seeded', '1'); }")
        pg = ctx.new_page(); pe = []; pg.on('pageerror', lambda e: pe.append(str(e)))
        pg.clock.install(); pg.goto(URL); tick(pg, 300)
        r1 = measure(pg, f'{dev} 형성평가만')                        # 바로 형성평가
        visual_check(pg)                                             # 시각능력 측정 뒤 (실기기 보고 순서)
        r2 = measure(pg, f'{dev} 시각능력 측정 뒤 형성평가')
        n = pg.evaluate("JSON.parse(localStorage.getItem('sr-proto-meas-v1') || '[]').length")
        check(n == 2, f'{dev}: measurement records {n} (expected 2)')
        check(not pe, f'{dev}: page errors {pe[:2]}')
        ctx.close()
    b.close()
print('ERR', errs)
