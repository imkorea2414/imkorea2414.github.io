#!/usr/bin/env python3
"""tools/ipg/<대학명>.txt (전형|모집단위|모집|지원|경쟁률|충원|평균|50%컷|70%컷[|최저]) 를 js/ipgyeol.js 의 MORE 에 넣는다.
전형 코드 K/J 의 이름은 tools/ipg/_meta.json. 자료 주소는 기본으로 univ_info2026 모음 파일, 다르면 _meta 의 src."""
import json, re, pathlib
root = pathlib.Path(__file__).resolve().parent.parent
meta = json.loads((root / "tools/ipg/_meta.json").read_text())
CDN = "https://cdn013.negagea.net/dgsmidc/omr/seoul/web/univ_info2026/"
more = {}
for f in sorted((root / "tools/ipg").glob("*.txt")):
    un = f.stem; m = dict(meta.get(un, {}))
    m.setdefault("src", f"{CDN}{un}/{un}_2026학년도_수시입시결과.pdf")
    m["data"] = f.read_text().strip()
    more[un] = m
js = (root / "js/ipgyeol.js").read_text()
js, n = re.subn(r"const MORE = \{.*?\};\n", lambda _: "const MORE = " + json.dumps(more, ensure_ascii=False) + ";\n", js, flags=re.S)
assert n == 1
(root / "js/ipgyeol.js").write_text(js)
print(len(more), "대학,", sum(len(m["data"].splitlines()) for m in more.values()), "줄")
