#!/usr/bin/env python3
"""학생 로드맵 주간 백업 파일 만들기.

학생 자료(JSON, sr_students 한 행)를 앱의 리포트 화면과 똑같이 그려서
  - 이름.pdf  : 보기·인쇄용 (앱의 '인쇄·PDF 저장'과 같은 모양, 선생님용 '확인이 필요한 부분' 포함)
  - 이름.html : 구글 문서로 올리면 수정할 수 있는 단순한 문서 (그림 로드맵 대신 과목별 학습 로드맵 표)
를 만든다. 학생 자료 자체는 저장소에 넣지 않는다.

사용: python3 backup_render.py <학생 JSON 폴더> <출력 폴더>
필요: pip install playwright && playwright install chromium
"""
import json, sys, pathlib, html

ROOT = pathlib.Path(__file__).resolve().parent.parent  # student-roadmap/

PAGE = """<!DOCTYPE html><html lang="ko"><head><meta charset="utf-8">
<link rel="stylesheet" href="{root}/css/app.css"><link rel="stylesheet" href="{root}/css/report.css">
<style>body{{font-family:Pretendard,"Noto Sans CJK KR","Noto Sans KR","Apple SD Gothic Neo","Malgun Gothic",sans-serif}}</style>
</head><body><main class="main"><div class="wrap" id="rp"></div></main>
<script src="{root}/js/report.js"></script><script src="{root}/js/majors.js"></script><script src="{root}/js/ipgyeol.js"></script><script src="{root}/js/depts.js"></script><script src="{root}/js/univs.js"></script><script src="{root}/js/tracks.js"></script></body></html>"""

# 구글 문서로 바꿀 때 남길 부분만 고르는 스크립트 (그림·버튼·차트는 빼고 표와 글만)
DOC_JS = r"""
() => {
  const rp = document.getElementById('rp').cloneNode(true);
  rp.querySelectorAll('.rm, .rm-hint, .noprint, .fig, svg, canvas, button, script').forEach(e => e.remove());
  rp.querySelectorAll('table').forEach(t => { t.setAttribute('border', '1'); t.setAttribute('cellpadding', '4'); t.style.borderCollapse = 'collapse'; });
  rp.querySelectorAll('[style]').forEach(e => { if (e.tagName !== 'TABLE') e.removeAttribute('style'); });
  rp.querySelectorAll('[class]').forEach(e => e.removeAttribute('class'));
  return rp.innerHTML;
}
"""


def main():
    src, out = pathlib.Path(sys.argv[1]).resolve(), pathlib.Path(sys.argv[2]).resolve()
    out.mkdir(parents=True, exist_ok=True)
    page_file = out / "_page.html"
    page_file.write_text(PAGE.format(root=ROOT.as_uri()), encoding="utf-8")
    from playwright.sync_api import sync_playwright
    done = []
    with sync_playwright() as p:
        b = p.chromium.launch()
        for f in sorted(src.glob("*.json")):
            d = json.loads(f.read_text(encoding="utf-8"))
            if not d.get("report"):
                continue
            pg = b.new_page(viewport={"width": 1100, "height": 1400})
            errs = []
            pg.on("pageerror", lambda e: errs.append(str(e)))
            pg.goto(page_file.as_uri())
            pg.evaluate("d => window.SR.render(document.getElementById('rp'), d, { internal: true })", d)
            pg.wait_for_timeout(400)
            if errs:
                print("ERROR", f.name, errs)
            name = f.stem
            pg.emulate_media(media="print")
            pg.pdf(path=str(out / f"{name}.pdf"), format="A4", print_background=True, prefer_css_page_size=True)
            body = pg.evaluate(DOC_JS)
            title = html.escape(f"{d.get('name', name)} 진로·학습 자료 (백업)")
            (out / f"{name}.html").write_text(
                f'<!DOCTYPE html><html lang="ko"><head><meta charset="utf-8"><title>{title}</title></head><body>{body}</body></html>',
                encoding="utf-8")
            pg.close()
            done.append(name)
        b.close()
    page_file.unlink()
    print("OK", len(done), done)


if __name__ == "__main__":
    main()
