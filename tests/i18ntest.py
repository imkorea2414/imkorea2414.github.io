# 한국어·영어 UI 통일 (2026-12-16 사용자 승인): 한국어 모드 화면에 영어 문구가, 영어 모드 화면에 한글 문구가 보이지 않는지.
# 화면을 실제로 거치며(대시보드·탭 5개·화면 보정·훈련 안내·훈련·반응 점검·결과·독서활동·1분 형성평가·문항·측정 결과·시각능력 측정)
# 보이는 글자를 모은다. 고유 명칭(R.E.I., A-I·C-III 같은 모형 이름, R.M.)·단위·언어 전환 버튼은 예외.
# 영어 모드의 읽기 글·문항은 영어 글이므로 한글이 없어야 하고, 한국어 모드의 읽기 글은 한국어 글이다.
import os, re, json, pathlib
from playwright.sync_api import sync_playwright

URL = pathlib.Path(__file__).resolve().parent.parent.joinpath('index.html').as_uri()
ENGINE = os.environ.get('BROWSER', 'chromium')
errs = []
def check(c, m):
    if not c: errs.append(m)

# 한국어 모드에서 허용하는 영문: 모형·훈련 이름, R.E.I., 단위, 언어 전환 버튼(EN), 쪽수 표시(p.), 원 지름 기호
KO_ALLOW = re.compile(r"\b(?:R\.E\.I\.?|R\.M\.?|[ABCD]-(?:I{1,3}|IV|CHK)(?:-\d)?|III-\d|EN|p|pp|mm|cm|px)\b\.?|(?<=\d)(?:mm|cm|px)(?![A-Za-z])")
SEEN = {}

def visible_text(pg):
    # 지금 보이는 화면 + 탭 + 겹쳐 뜨는 창의 글자 (숨은 요소 제외)
    return pg.evaluate("""() => {
      const roots = [document.querySelector('.screen.on'), document.querySelector('#tabbar')].filter(Boolean);
      document.querySelectorAll('.ovl.on, #cdOvl.on, #pauseOvl.on').forEach(o => roots.push(o));
      const out = [];
      for (const r of roots) {
        const w = document.createTreeWalker(r, NodeFilter.SHOW_TEXT);
        let n; while ((n = w.nextNode())) {
          const el = n.parentElement; if (!el || !n.textContent.trim()) continue;
          if (el.closest('#reader, #rmReader, .mcq, #mcqs, [hidden]')) continue;   // 읽기 글·문항 본문은 따로 본다
          const s = getComputedStyle(el); if (s.display === 'none' || s.visibility === 'hidden' || el.offsetParent === null && s.position !== 'fixed') continue;
          out.push(n.textContent.trim());
        }
        // 버튼 이름(aria-label)도 화면 읽기 프로그램에 읽히므로 본다
        r.querySelectorAll('[aria-label]').forEach(e => { if (e.offsetParent !== null) out.push(e.getAttribute('aria-label')); });
      }
      return out;
    }""")

def scan(pg, lang, where):
    texts = visible_text(pg)
    for t in texts:
        if lang == 'ko':
            rest = KO_ALLOW.sub('', t)
            bad = re.findall(r'[A-Za-z]{2,}', rest)
        else:
            bad = [] if t == '한국어' else re.findall(r'[가-힣]+', t)   # 언어 전환 버튼은 바꿀 언어 이름으로 보인다
        if bad:
            key = (lang, t[:80])
            if key not in SEEN: SEEN[key] = where
    return texts

def on(pg): return pg.evaluate("document.querySelector('.screen.on').id")
def click_js(pg, js):
    pg.evaluate("(() => { const e = " + js + "; if (e) e.click(); return !!e; })()"); pg.wait_for_timeout(80)
def tab(pg, i): click_js(pg, f"document.querySelectorAll('#tabbar button, .nav button')[{i}]")   # 0 대시보드 1 훈련 2 측정 3 기록 4 커리큘럼
def tick(pg, ms): pg.clock.run_for(ms); pg.wait_for_timeout(40)

def run(b, lang):
    ctx = b.new_context(viewport={'width': 1280, 'height': 900}, locale='ko-KR' if lang == 'ko' else 'en-US')
    seed = {'sr-proto-prefs-v1': {'lang': lang, 'theme': 'light'}}
    ctx.add_init_script("(s => { if (!sessionStorage.getItem('seeded')) { for (const k in s) localStorage.setItem(k, JSON.stringify(s[k])); sessionStorage.setItem('seeded', '1'); } })(" + json.dumps(seed) + ")")
    pg = ctx.new_page(); pe = []; pg.on('pageerror', lambda e: pe.append(str(e)))
    pg.clock.install(); pg.goto(URL); pg.wait_for_timeout(300)
    check(pg.evaluate("document.documentElement.lang") == lang, f'{lang}: page lang not set')
    for i, name in enumerate(['dash', 'train', 'test', 'prog', 'curr']):
        tab(pg, i); pg.evaluate("document.querySelectorAll('details').forEach(d => d.open = true)"); scan(pg, lang, name)
    # 훈련: A-I (처음이면 화면 보정을 거친다)
    tab(pg, 0); click_js(pg, "document.querySelector('#todayRows li button')")
    if on(pg) == 'calib': scan(pg, lang, 'calib'); click_js(pg, "document.querySelector('#calibSave')")
    scan(pg, lang, 'brief A-I')
    click_js(pg, "document.querySelector('#briefGo')"); tick(pg, 1000); scan(pg, lang, 'countdown'); tick(pg, 2500); scan(pg, lang, 'player intro')
    click_js(pg, "document.querySelector('#pauseBtn')"); scan(pg, lang, 'pause')
    click_js(pg, "document.querySelector('#quitBtn')"); scan(pg, lang, 'check')
    click_js(pg, "document.querySelector('#segBlink button')")   # 첫 버튼 = 0번
    click_js(pg, "document.querySelector('#toResult')"); scan(pg, lang, 'result (stopped)')
    zero = pg.evaluate("document.querySelector('#rBlink').innerText")
    rec0 = pg.evaluate("JSON.parse(localStorage.getItem('sr-proto-v1') || '[]').slice(-1)[0]")
    check(zero == ('깜박이지 않음' if lang == 'ko' else 'None') and rec0['blinks'] and rec0['blinks']['count'] == '0', f'{lang}: zero blinks not kept apart from unentered ({zero!r}, {rec0.get("blinks")})')
    click_js(pg, "document.querySelector('#backBtn')")
    # 시각능력 측정 (끝까지: 원 고르기 → 확인 → 반응 점검 → 결과)
    tab(pg, 2); click_js(pg, "[...document.querySelectorAll('#teList li button')][1]")
    if on(pg) == 'brief': scan(pg, lang, 'brief visual'); click_js(pg, "document.querySelector('#briefGo')")
    tick(pg, 3500); scan(pg, lang, 'visual train'); tick(pg, 61000); scan(pg, lang, 'visual mark')
    pt = pg.evaluate("(() => { const c = [...document.querySelectorAll('#stage .c')][12]; const r = c.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; })()")
    pg.mouse.click(pt[0], pt[1]); pg.wait_for_timeout(80); scan(pg, lang, 'visual marked')
    click_js(pg, "document.querySelector('#phaseLabel button')"); scan(pg, lang, 'visual check')
    click_js(pg, "document.querySelector('#toResult')"); vis_result = scan(pg, lang, 'visual result')
    r = pg.evaluate("({ acc: document.querySelector('#rAcc').innerText, pace: document.querySelector('#rPace').innerText, blink: document.querySelector('#rBlink').innerText, best: document.querySelector('#rBest').innerText })")
    na, nb = ('측정 대상 아님', '미입력') if lang == 'ko' else ('Not measured', 'Not entered')
    print(lang, 'visual result', r)
    check(r['acc'] == na and r['pace'] == na, f'{lang}: visual accuracy/pace not shown as not measured {r}')
    check(r['blink'] == nb, f'{lang}: unentered blink not shown as {nb}: {r}')
    check(('마지막으로 고른 원' in r['best'] and '참고 지표' in r['best'] and '1,200' in r['best']) if lang == 'ko' else ('last circle you tapped' in r['best'] and 'Reference only' in r['best']), f'{lang}: visual count explanation missing {r}')
    rec = pg.evaluate("JSON.parse(localStorage.getItem('sr-proto-v1') || '[]').slice(-1)[0]")
    check(rec['frame'] == 'D-CHK' and rec['blinks'] is None, f'{lang}: unentered blink should be saved as null {rec.get("blinks")}')
    click_js(pg, "document.querySelector('#backBtn')")
    # 1분 형성평가 → 문항 → 결과
    tab(pg, 2); click_js(pg, "[...document.querySelectorAll('#teList li button')][0]")
    if on(pg) == 'brief': scan(pg, lang, 'brief measure'); click_js(pg, "document.querySelector('#briefGo')")
    tick(pg, 1000); scan(pg, lang, 'reading countdown'); tick(pg, 2500); scan(pg, lang, 'reading'); tick(pg, 61000); tick(pg, 300); scan(pg, lang, 'reading mark')
    pt = pg.evaluate("(() => { const ws = [...document.querySelectorAll('#reader .w')].filter(w => { const r = w.getBoundingClientRect(); return r.width > 0 && r.left >= 0 && r.right <= innerWidth && document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2) === w; }); const w = ws[Math.floor(ws.length * 0.8)]; const r = w.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; })()")
    pg.mouse.click(pt[0], pt[1]); pg.wait_for_timeout(80); scan(pg, lang, 'reading marked')
    click_js(pg, "document.querySelector('#markBar button')"); scan(pg, lang, 'quiz')
    if lang == 'en':   # 영어 모드 읽기 글·문항은 영어
        body = pg.evaluate("document.querySelector('#mcqs').innerText")
        check(not re.search(r'[가-힣]', body), 'en: Korean in English quiz')
    click_js(pg, "[...document.querySelectorAll('#scale9 button')][5]")
    pg.evaluate("document.querySelectorAll('#mcqs fieldset').forEach(fs => fs.querySelector('.opts button').click())")
    click_js(pg, "document.querySelector('#qSubmit')"); scan(pg, lang, 'measure result')
    click_js(pg, "document.querySelector('#mrBack')")
    # 독서활동 R.M.
    tab(pg, 1); click_js(pg, "[...document.querySelectorAll('#trList button')].find(b => /R\\.M\\./.test(b.textContent))")
    if on(pg) == 'brief': scan(pg, lang, 'brief RM'); click_js(pg, "document.querySelector('#briefGo')")
    tick(pg, 3500); scan(pg, lang, 'RM')
    tab(pg, 3); scan(pg, lang, 'progress (with records)')
    check(not pe, f'{lang}: page errors {pe[:2]}')
    ctx.close()
    return vis_result

with sync_playwright() as p:
    b = getattr(p, ENGINE).launch()
    for lang in ['ko', 'en']: run(b, lang)
    b.close()
for (lang, t), where in sorted(SEEN.items()):
    print(f'{lang} [{where}] {t}')
check(not SEEN, f'{len(SEEN)} mixed-language texts')
print('ERR', errs)
