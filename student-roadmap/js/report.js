// 리포트 렌더러: 선생님 화면(app.js)과 공유 화면(share.js)이 같이 씁니다.
(function () {
  const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const arr = (v) => (Array.isArray(v) ? v : []);
  const COLORS = ["#2f6fbf", "#d0483f", "#0b6e69", "#8a5cc7", "#e0a030", "#3a9a5b", "#c2549b"];
  const LV = { focus: "검정고시 집중", base: "기초 과정", ma: "중A", mb: "중B", a: "고A", b: "고B", c: "고C·수능", toeic: "토익·어학원", self: "개별학습", act: "활동·서류", gap: "계획 없음" };
  // 범례에 늘 보이는 색 (토익·개별학습은 로드맵에 쓴 경우에만 범례에 나온다)
  const LV_BASE = ["focus", "base", "ma", "mb", "a", "b", "c", "gap"];
  // 따로 하는 학습 줄 (예: 개별학습 — 기탄수학). '전 과목 묶음' 막대가 덮지 않는다.
  const extrasOf = (p) => { const subs = arr(p.subjects); return arr(p.extras).map((x) => String(x || "").trim()).filter((x) => x && !subs.includes(x)); };

  function fmtDate(d) {
    if (!d) return "-";
    const x = new Date(d);
    return `${x.getFullYear()}.${String(x.getMonth() + 1).padStart(2, "0")}.${String(x.getDate()).padStart(2, "0")}`;
  }
  function ym(s) {
    const m = /^(\d{4})-(\d{1,2})/.exec(String(s || ""));
    return m ? { y: +m[1], m: +m[2] } : null;
  }

  // ── 진학 로드맵 (슬라이드 스타일) ──
  function roadmap(p, name, age) {
    const sy = +p.startYear || new Date().getFullYear();
    const ey = Math.max(+p.endYear || sy + 1, sy);
    // 타임라인 시작 달 (예: 11월 입소면 11). 따로 정하지 않았으면 첫 구간이 시작하는 달부터 그려서
    // 칸 너비가 실제 기간(달 수)과 맞게 한다.
    const firstFrom = arr(p.segments).map((g) => ym(g.from)).filter(Boolean).sort((u, v) => u.y - v.y || u.m - v.m)[0];
    const autoSm = firstFrom && firstFrom.y === sy ? firstFrom.m : 1;
    const sm = Math.min(12, Math.max(1, +p.startMonth || autoSm));
    const M = (ey - sy + 1) * 12 - (sm - 1);
    const idx = (s) => { const v = ym(s); return v ? (v.y - sy) * 12 + (v.m - 1) - (sm - 1) : null; };
    const pos = (i) => Math.max(0, Math.min(100, (i / M) * 100));
    const ageStart = +p.ageStart || +age || null;
    const segs = arr(p.segments);
    const subs = arr(p.subjects).length ? arr(p.subjects) : ["국어", "수학", "영어", "과학", "사회"];
    const extras = extrasOf(p);
    const ROW = 46, GAP = 8, XGAP = extras.length ? 14 : 0;
    let tl = "";
    const yearX = [];
    for (let i = 0; i <= ey - sy + 1; i++) {
      const at = i === 0 ? 0 : i * 12 - (sm - 1); // 0번은 시작 지점, 나머지는 각 해 1월
      const x = pos(at);
      yearX.push(x);
      tl += `<div class="rm-tick" style="left:${x}%;top:36px;height:104px"></div>`;
      // 12월 입소처럼 시작 지점이 다음 해 1월과 너무 가까우면 시작 지점의 연도·나이 글자는 빼서 겹치지 않게 한다
      if (i === 0 && pos(12 - (sm - 1)) < 9 && ey > sy) continue;
      if (ageStart) tl += `<div class="rm-age" style="left:${x}%">${esc(ageStart + i)}</div>`;
      tl += `<div class="rm-year" style="left:${x}%;top:146px">${esc(sy + i)}</div>`;
    }
    // 구간 이름: 칸이 좁으면 글자를 줄이고, 그래도 옆 이름과 겹치면 아랫줄로 내린다
    // (타임라인 폭은 가장 좁을 때 약 730px로 어림)
    const TLW = 730;
    const textW = (t, fs) => [...String(t || "")].reduce((w, ch) => w + (/[가-힣]/.test(ch) ? fs * 0.98 : /[\s·.]/.test(ch) ? fs * 0.32 : fs * 0.6), 0);
    const lastEnd = [-1e9, -1e9];
    segs.forEach((s) => {
      const a = idx(s.from), b = idx(s.to);
      if (a == null || b == null) return;
      if (a > 0 && (a + sm - 1) % 12) tl += `<div class="rm-tick" style="left:${pos(a)}%;top:70px;height:62px"></div>`;
      const wPx = ((pos(b + 1) - pos(a)) / 100) * TLW;
      let fs = 20;
      const need = textW(s.label, fs);
      if (need > wPx - 8) fs = Math.max(14, Math.floor((20 * (wPx - 8)) / need));
      const tw = textW(s.label, fs), cx = ((pos(a) + pos(b + 1)) / 200) * TLW;
      const L = cx - tw / 2, R = cx + tw / 2;
      let row = 0;
      if (L < lastEnd[0] + 8) row = L >= lastEnd[1] + 8 ? 1 : 0;
      lastEnd[row] = Math.max(lastEnd[row], R);
      const st = `${fs !== 20 ? `font-size:${fs}px;` : ""}${row ? "top:68px;" : ""}`;
      tl += `<div class="rm-seg" style="left:${pos(a)}%;width:${pos(b + 1) - pos(a)}%;${st}">${esc(s.label)}</div>`;
    });
    tl = `<div class="rm-axis"></div>` + tl;
    const c = p.current && idx(p.current.from) != null ? p.current : null;
    if (c) {
      const a = idx(c.from), b = idx(c.to) ?? a;
      tl = tl.replace('<div class="rm-axis"></div>', `<div class="rm-axis"></div><div class="rm-cur" style="left:${pos(a)}%;width:${pos(b + 1) - pos(a)}%"></div>`);
    }
    // 시험 박스: 겹치면 아랫줄로 내린다 (첫 줄은 연도 글자와도 겹치지 않게)
    const evs = arr(p.events).map((e) => {
      const a = idx(e.at);
      if (a == null) return null;
      const ex = segs.some((g) => g.to === e.at) ? a + 1 : segs.some((g) => g.from === e.at) ? a : a + 0.5;
      return { e, x: pos(ex) };
    }).filter(Boolean).sort((u, v) => u.x - v.x);
    // 각 박스의 높이(설명 줄 수 포함)를 어림해서, 가로로 가까운 박스와 세로로 겹치지 않게 쌓는다
    const placed = [];
    let bottom = 0;
    const TOP = 132;
    evs.forEach((it) => {
      const e = it.e;
      const lines = e.detail ? Math.ceil(String(e.detail).length / 7) : 0;
      const h = 46 + (lines ? 8 + lines * 21 : 0) + 8;
      let top = TOP;
      const hit = (t) => placed.some((q) => Math.abs(q.x - it.x) < 13 && t < q.top + q.h && q.top < t + h) || (t < TOP + 64 && yearX.some((y) => Math.abs(y - it.x) < 10.5));
      while (hit(top)) top += 8;
      placed.push({ x: it.x, top, h });
      bottom = Math.max(bottom, top + h);
      tl += `<div class="rm-ev" style="left:${it.x}%;top:${top}px"><span class="bx">${esc(e.label).replace(" ", "<br>")}</span>${e.detail ? `<div class="dt">${esc(e.detail)}</div>` : ""}</div>`;
    });
    const tlH = Math.max(250, bottom + 16);

    let blocks = "";
    const HS = subs.length * ROW - GAP; // 과목 줄 높이 (전 과목 묶음 막대)
    const H = (subs.length + extras.length) * ROW - GAP + XGAP;
    const rowTop = (name) => { const r = subs.indexOf(name); if (r >= 0) return r * ROW; const k = extras.indexOf(name); return k >= 0 ? (subs.length + k) * ROW + XGAP : null; };
    const used = new Set();
    arr(p.blocks).forEach((b) => {
      const s = segs[+b.seg], s2 = segs[b.segTo != null ? +b.segTo : +b.seg] || s;
      if (!s) return;
      const a = idx(s.from), z = idx(s2.to);
      if (a == null || z == null) return;
      const left = pos(a) + 0.35, w = pos(z + 1) - pos(a) - 0.7;
      const lv = LV[b.level] ? b.level : "a";
      let top, h;
      if (b.subject === "*" || !b.subject) { top = 0; h = HS; }
      else { top = rowTop(b.subject); if (top == null) return; h = ROW - GAP; }
      used.add(lv);
      blocks += `<div class="rm-b lv-${lv}" style="left:${left}%;width:${w}%;top:${top}px;height:${h}px" title="${esc(b.subject === "*" ? "전 과목" : b.subject)}">${esc(b.text)}</div>`;
    });
    const subLab = subs.map((s) => `<span style="height:${ROW}px">${esc(s)}</span>`).join("") + extras.map((s, k) => `<span class="x" style="height:${ROW}px;${k === 0 ? `margin-top:${XGAP}px` : ""}">${esc(s)}</span>`).join("");
    const sep = extras.length ? `<div class="rm-xsep" style="top:${subs.length * ROW - GAP / 2 + XGAP / 2 - 1}px"></div>` : "";
    const tags = arr(p.tags).map((t) => `<div><span class="tag">${esc(t.tag)}</span>${esc(t.text)}</div>`).join("");
    const legend = Object.entries(LV).filter(([k]) => LV_BASE.includes(k) || used.has(k)).map(([k, v]) => `<span><i class="lv-${k}"></i>${v}</span>`).join("");

    return `<div class="rm"><div class="rm-in">
      <div class="rm-head"><div class="rm-name">${esc(name)}${age ? `(${esc(age)})` : ""}</div><div class="rm-tags">${tags}</div>${p.note ? `<div class="rm-note">${esc(p.note)}</div>` : ""}</div>
      <div class="rm-body">
        <div class="rm-tl" style="height:${tlH}px">${tl}</div>
        <div class="rm-lab"><span>학습</span></div><div></div>
        <div class="rm-sub">${subLab}</div><div class="rm-grid" style="height:${H}px">${sep}${blocks}</div>
      </div>
      <div class="rm-legend">${legend}${c ? `<span><i style="background:var(--red)"></i>현재 시기</span>` : ""}</div>
    </div></div>
    <p class="rm-hint noprint">화면이 좁으면 로드맵을 옆으로 밀어서 보세요.</p>`;
  }

  function planTable(p) {
    const segs = arr(p.segments), subs = arr(p.subjects).length ? arr(p.subjects) : ["국어", "수학", "영어", "과학", "사회"];
    const extras = extrasOf(p);
    const inSeg = (b, i) => { const a = +b.seg, z = b.segTo != null ? +b.segTo : a; return i >= a && i <= z; };
    const bl = arr(p.blocks).map((b) => ({ ...b, has: (i) => inSeg(b, i) }));
    const head = `<tr><th>과목</th>${segs.map((s, i) => `<th>${"①②③④⑤⑥⑦⑧⑨⑩"[i] || i + 1} ${esc(s.label)}</th>`).join("")}</tr>`;
    const body = subs.map((sub, r) => {
      let tds = "";
      segs.forEach((s, i) => {
        const star = bl.find((b) => b.has(i) && (b.subject === "*" || !b.subject));
        if (star) { if (r === 0) tds += `<td rowspan="${subs.length}" style="${star.level === "toeic" ? "background:#fff1d2;color:#5a3b00" : "background:#e5f5ef;color:var(--teal)"};font-weight:700;white-space:normal">${esc(star.text)}</td>`; return; }
        const b = bl.find((x) => x.has(i) && x.subject === sub);
        tds += b ? `<td class="${b.level === "gap" ? "gap" : ""}">${esc(b.text)}</td>` : `<td>-</td>`;
      });
      return `<tr><th>${esc(sub)}</th>${tds}</tr>`;
    }).join("") + extras.map((sub) => `<tr class="xrow"><th>${esc(sub)}</th>${segs.map((s, i) => { const b = bl.find((x) => x.has(i) && x.subject === sub); return b ? `<td class="${b.level === "gap" ? "gap" : ""}">${esc(b.text)}</td>` : `<td>-</td>`; }).join("")}</tr>`).join("");
    return `<div class="tw"><table><thead>${head}</thead><tbody>${body}</tbody></table></div>`;
  }

  function table(t) {
    const hl = arr(t.hl).map(Number);
    const cols = arr(t.columns);
    return `<h3>${esc(t.title)}</h3><div class="tw"><table><thead><tr>${cols.map((c) => `<th>${esc(c)}</th>`).join("")}</tr></thead><tbody>${arr(t.rows).map((row, i) => `<tr class="${hl.includes(i) ? "hl" : ""}">${arr(row).map((c, j) => (j === 0 ? `<th>${esc(c)}</th>` : `<td>${esc(c)}</td>`)).join("")}</tr>`).join("")}</tbody></table></div>${t.note ? `<p class="tnote">${esc(t.note)}</p>` : ""}`;
  }

  const LVL = { risk: "집중 보완", watch: "주의", good: "안정" };
  function subjCard(x) {
    const li = (a) => `<ul>${arr(a).map((y) => `<li>${esc(y)}</li>`).join("")}</ul>`;
    const lv = LVL[x.level] ? x.level : "watch";
    const pr = +x.priority > 0 ? `<span class="sjp">${+x.priority}순위</span>` : "";
    const st = x.stage ? `<span class="sjs">${esc(x.stage)}</span>` : "";
    return `<div class="sj sj-${lv}"><div class="sjh"><b>${pr}${esc(x.name)}</b><span>${st}<span class="sjl">${LVL[lv]}</span></span></div>
      ${x.now ? `<p class="sjn">${esc(x.now)}</p>` : ""}
      ${x.why ? `<div class="sjk">진단</div><p>${esc(x.why)}</p>` : ""}
      ${arr(x.steps).length ? `<div class="sjk">보완 방법</div>${li(x.steps)}` : ""}
      ${x.goal ? `<div class="sjk">목표</div><p class="sjg">${esc(x.goal)}</p>` : ""}
      ${x.exam ? `<div class="sjk">시험 정보</div><p class="note">${esc(x.exam)}</p>` : ""}</div>`;
  }
  // ── 모의고사 문항 진단 (전국연합 학력평가 등): report.diag = { summary:[], exams:[{title, subject, score, summary, items:[{no, unit, points, rate, chosen, answer, error, why, fix}], units?, steps:[]}] }
  // 문제 원문은 싣지 않는다 (단원·배점·틀린 이유만).
  const ERR = { concept: ["개념 부족", "#d63a2a"], read: ["문제 잘못 읽음", "#e07b1f"], calc: ["계산 실수", "#e2a400"], stuck: ["풀이 막힘", "#8a5cc7"], time: ["시간 부족·미응답", "#2f6fbf"], guess: ["찍어서 맞힘·틀림", "#7a8987"], unknown: ["확인 필요", "#b9c6c3"] };
  const errOf = (it) => (ERR[it.error] ? it.error : "unknown");
  const pts = (v) => { const m = /\d+(?:\.\d+)?/.exec(String(v ?? "")); return m ? +m[0] : 0; };
  function examCard(x) {
    const ox = (v) => (x.subject !== "수학" && /^[1-5]$/.test(String(v)) ? "①②③④⑤"[+v - 1] : String(v)); // 객관식 번호는 ①~⑤로
    const items = arr(x.items).slice().sort((a, b) => pts(a.no) - pts(b.no));
    const cnt = {};
    items.forEach((it) => { const k = errOf(it); cnt[k] = (cnt[k] || 0) + 1; });
    const tot = items.length;
    const bar = tot ? `<div class="exbar">${Object.keys(ERR).filter((k) => cnt[k]).map((k) => `<i style="width:${(cnt[k] / tot) * 100}%;background:${ERR[k][1]}" title="${ERR[k][0]} ${cnt[k]}"></i>`).join("")}</div>
      <div class="exleg">${Object.keys(ERR).filter((k) => cnt[k]).map((k) => `<span><i style="background:${ERR[k][1]}"></i>${ERR[k][0]} <b>${cnt[k]}</b></span>`).join("")}</div>` : "";
    // 단원별로 잃은 점수 (따로 준 표가 없으면 틀린 문항에서 계산)
    let units = arr(x.units);
    if (!units.length) {
      const m = new Map();
      items.forEach((it) => { const u = it.unit || "단원 확인 필요"; const o = m.get(u) || { unit: u, nos: [], lost: 0 }; o.nos.push(it.no); o.lost += pts(it.points); m.set(u, o); });
      units = [...m.values()].sort((a, b) => b.lost - a.lost || b.nos.length - a.nos.length).map((o) => ({ unit: o.unit, wrong: o.nos.join(", "), lost: o.lost || "" }));
    }
    const ut = units.length ? `<h4>단원별로 잃은 점수</h4><div class="tw"><table><thead><tr><th>단원</th><th>틀린 문항</th><th>잃은 점수</th></tr></thead><tbody>${units.map((u) => `<tr><th>${esc(u.unit)}</th><td>${esc(u.wrong)}</td><td>${esc(u.lost)}</td></tr>`).join("")}</tbody></table></div>` : "";
    const it = items.length ? `<h4>틀린 문항</h4><div class="tw"><table class="exit"><thead><tr><th>번호</th><th>단원</th><th>배점</th><th>정답률</th><th>고른 답 → 정답</th><th>틀린 이유</th><th>진단과 보완</th></tr></thead><tbody>${items.map((q) => { const k = errOf(q); return `<tr><th>${esc(q.no)}</th><td>${esc(q.unit || "-")}</td><td>${esc(q.points || "-")}</td><td>${esc(q.rate || "-")}</td><td>${q.chosen || q.answer ? `${esc(q.chosen ? ox(q.chosen) : "미응답")} → ${esc(q.answer ? ox(q.answer) : "?")}` : "-"}</td><td><span class="erc" style="--c:${ERR[k][1]}">${ERR[k][0]}</span></td><td class="exw">${esc(q.why || "")}${q.fix ? `<div class="exf">${esc(q.fix)}</div>` : ""}</td></tr>`; }).join("")}</tbody></table></div>` : "";
    return `<div class="ex"><div class="exh"><b>${esc(x.title)}</b>${x.subject ? `<span class="exsub">${esc(x.subject)}</span>` : ""}${x.taken ? `<span class="exdt">${esc(String(x.taken).replace(/-/g, "."))} 풀이</span>` : ""}${x.score ? `<span class="exsc">${esc(x.score)}</span>` : ""}</div>
      ${x.summary ? `<p class="exsum">${esc(x.summary)}</p>` : ""}${x.pending ? `<p class="tnote">정답·단원·배점과 보완 방법은 자동 분석 뒤에 채워집니다.</p>` : ""}${bar}${ut}${it}
      ${arr(x.steps).length ? `<h4>보완 방법</h4><ul>${arr(x.steps).map((y) => `<li>${esc(y)}</li>`).join("")}</ul>` : ""}</div>`;
  }
  function diagSec(dg) {
    const ex = arr(dg && dg.exams);
    if (!ex.length) return "";
    return `${arr(dg.summary).length ? `<div class="box"><div class="lb">여러 시험에서 되풀이되는 점</div><ul>${arr(dg.summary).map((y) => `<li>${esc(y)}</li>`).join("")}</ul></div>` : ""}${ex.map(examCard).join("")}`;
  }

  function render(el, d, opts = {}) {
    const r = d.report || {};
    const name = r.name || d.name || "";
    const age = r.age || d.age || "";
    const sec = (t, body, extra = "", cls = "") => (body ? `<section class="sec ${cls}"><h2>${esc(t)}${extra}</h2>${body}</section>` : "");
    const li = (a) => `<ul>${arr(a).map((x) => `<li>${esc(x)}</li>`).join("")}</ul>`;
    const ap = r.aptitude;
    let h = `<div class="hero"><div><p class="k">학생 진로·학습 종합 자료</p><h1>${esc(name)} ${age ? `(${esc(age)})` : ""}</h1>${r.headline ? `<p class="hl">${esc(r.headline)}</p>` : ""}</div><div class="meta">입소 ${esc(r.entered || d.entered || "-")}<br>작성일 ${esc(fmtDate(d.analyzed_at))}</div></div>`;
    if (arr(r.tracks).length) h += `<div class="grid2">${arr(r.tracks).map((t) => `<div class="tr"><span class="tag">${esc(t.tag)}</span><b>${esc(t.title)}</b><small>${esc(t.sub)}</small></div>`).join("")}</div>`;
    if (ap && (ap.interest || ap.ability || ap.summary)) {
      h += sec("진로 적성", `${ap.summary ? `<p>${esc(ap.summary)}</p>` : ""}<div class="grid2">
        <div class="box"><div class="lb">진로흥미</div>${esc(ap.interest || "-")}</div>
        <div class="box"><div class="lb">진로적성</div>${esc(ap.ability || "-")}</div>
        <div class="box"><div class="lb">진로가치관</div>${esc(ap.values || "-")}</div>
        <div class="box"><div class="lb">관심 직업</div><div class="chips">${arr(ap.jobs).filter(Boolean).map((j) => `<span>${esc(j)}</span>`).join("") || "-"}</div></div></div>`);
    }
    if (arr(r.strengths).length || arr(r.needs).length) h += sec("현재 학습 상태 요약", `<div class="grid2"><div class="box"><div class="lb">강점</div>${li(r.strengths)}</div><div class="box red"><div class="lb">보완 필요</div>${li(r.needs)}</div></div>`);
    if (arr(r.analysis).length) h += sec("분석", `<ul class="ana">${arr(r.analysis).map((a) => `<li><b>${esc(a.head)}</b> ${esc(a.body)}</li>`).join("")}</ul>`);
    arr(r.plans).forEach((p, i) => {
      h += sec(p.title || `진학 계획 ${i + 1}`, `${p.desc ? `<p>${esc(p.desc)}</p>` : ""}${roadmap(p, name, age)}<h3>과목별 학습 로드맵</h3>${planTable(p)}`, "", "sec-plan");
    });
    if (arr(r.tables).length) h += sec("학습 기록", arr(r.tables).map(table).join(""));
    const tr = r.trend;
    if (tr && arr(tr.labels).length && arr(tr.series).length) {
      h += sec(tr.title || "성적 추이", `<div class="fig" data-trend="1"><svg></svg></div><div class="legend">${arr(tr.series).map((s, i) => `<span><i style="background:${COLORS[i % COLORS.length]}"></i>${esc(s.name)}</span>`).join("")}</div>`);
    }
    if (arr(r.subjects).length) h += sec("과목별 진단과 보완 방법", `<div class="subj">${arr(r.subjects).slice().sort((p, q) => (+p.priority || 99) - (+q.priority || 99)).map(subjCard).join("")}</div>`);
    { const dg = diagSec(r.diag); if (dg) h += sec("모의고사 문항 진단", dg); }
    if (arr(r.context).length) h += sec("입시 변화와 이 학생에게 주는 의미", `<ul class="ana">${arr(r.context).map((a) => `<li><b>${esc(a.head)}</b> ${esc(a.body)}</li>`).join("")}</ul>`);
    if (arr(r.actions).length) h += sec("보완 실행 계획", `<div class="acts">${arr(r.actions).map((a) => `<div class="act"><div class="w">${esc(a.when)}</div><b>${esc(a.title)}</b>${li(a.items)}</div>`).join("")}</div>`);
    if (opts.internal && arr(r.checks).length) h += sec("확인이 필요한 부분", `<ol class="checks">${arr(r.checks).map((c) => `<li><b>${esc(c.title)}</b>: ${esc(c.body)}</li>`).join("")}</ol>`, `<span class="int">선생님만 보임</span>`);
    // 진로·진학 맞춤 학습 (계열·경로를 고른 경우)
    { const tr = window.SRT ? window.SRT.section(r) : ""; if (tr) h += sec("진로·진학 맞춤 학습", tr, "", "sec-track"); }
    // 대학 편입 준비 안내 (로드맵에 편입 계획이 있으면)
    { const tf = window.SRTF ? window.SRTF.section(r) : ""; if (tf) h += sec("대학 편입 준비 안내", tf, "", "sec-track"); }
    const srcs = arr(r.sources).slice();
    if (window.SRTF) window.SRTF.sources(r).forEach((x) => { if (!srcs.some((y) => y.title === x.title)) srcs.push(x); });
    if (window.SRT) window.SRT.sources(r).forEach((x) => { if (!srcs.some((y) => y.title === x.title)) srcs.splice(Math.max(0, srcs.length - (srcs.length && !srcs[srcs.length - 1].url ? 1 : 0)), 0, x); });
    if (srcs.length) h += sec("참고 자료", `<ol class="srcs">${srcs.map((x) => `<li>${/^https?:\/\//.test(x.url || "") ? `<a href="${esc(x.url)}" target="_blank" rel="noopener">${esc(x.title)}</a>` : esc(x.title)}${x.note ? ` <span class="note">${esc(x.note)}</span>` : ""}</li>`).join("")}</ol>`);
    h += `<p class="foot">리뉴젠 로드맵 · 입력 자료를 바탕으로 담임이 정리한 자료입니다.</p>`;
    el.innerHTML = `<div class="rp">${h}</div>`;
    if (tr) drawTrend(el.querySelector("[data-trend]"), tr);
  }

  let ro = null;
  function drawTrend(fig, tr) {
    if (!fig) return;
    const svg = fig.querySelector("svg");
    const labels = arr(tr.labels), series = arr(tr.series);
    const draw = () => {
      const W = fig.clientWidth, H = fig.clientHeight;
      if (!W) return;
      const L = 40, R = 16, T = 24, B = 34, n = labels.length, P = 24;
      const x = (i) => L + P + (n === 1 ? (W - L - R - 2 * P) / 2 : (i * (W - L - R - 2 * P)) / (n - 1));
      const y = (v) => T + (1 - v / 100) * (H - T - B);
      const narrow = W < 520;
      let s = "";
      [0, 25, 50, 75, 100].forEach((v) => { s += `<line x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}" stroke="#e3eae8"/><text x="${L - 8}" y="${y(v) + 4}" text-anchor="end" font-size="12" fill="#7a8987">${v}</text>`; });
      labels.forEach((l, i) => { s += `<text x="${x(i)}" y="${H - 10}" text-anchor="middle" font-size="13" fill="#3b4846">${esc(l)}</text>`; });
      series.forEach((se, k) => {
        const c = COLORS[k % COLORS.length];
        const v = arr(se.values).map((a) => (a == null || a === "" || isNaN(+a) ? null : +a));
        let d = "", pen = false;
        v.forEach((a, i) => { if (a == null) { pen = false; return; } d += `${pen ? "L" : "M"}${x(i)},${y(a)}`; pen = true; });
        s += `<path d="${d}" fill="none" stroke="${c}" stroke-width="3" stroke-linejoin="round"/>`;
        v.forEach((a, i) => { if (a == null) return; s += `<circle cx="${x(i)}" cy="${y(a)}" r="5" fill="#fff" stroke="${c}" stroke-width="2.5"/>${narrow ? "" : `<text x="${x(i)}" y="${y(a) - 10}" text-anchor="middle" font-size="12" font-weight="700" fill="${c}">${esc(a)}</text>`}`; });
      });
      svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
      svg.innerHTML = s;
    };
    if (ro) ro.disconnect();
    ro = new ResizeObserver(draw);
    ro.observe(fig);
    draw();
  }

  function toText(d) {
    const r = d.report || {};
    const out = [`[${r.name || d.name} 학생 진로·학습 종합 자료]`, r.headline || ""];
    if (arr(r.strengths).length) out.push("", "■ 강점", ...arr(r.strengths).map((x) => "- " + x));
    if (arr(r.needs).length) out.push("", "■ 보완 필요", ...arr(r.needs).map((x) => "- " + x));
    if (arr(r.analysis).length) out.push("", "■ 분석", ...arr(r.analysis).map((a) => `- ${a.head} ${a.body}`));
    arr(r.plans).forEach((p) => out.push("", "■ " + (p.title || "진학 계획"), p.desc || "", ...arr(p.events).map((e) => `- ${e.at} ${e.label}${e.detail ? " (" + e.detail + ")" : ""}`)));
    if (arr(r.subjects).length) out.push("", "■ 과목별 보완", ...arr(r.subjects).map((x) => `- ${x.name}: ${x.now || ""} → ${arr(x.steps).join(" / ")}${x.goal ? " (목표: " + x.goal + ")" : ""}`));
    arr(r.diag && r.diag.exams).forEach((x) => out.push("", `■ ${x.title}${x.subject ? " " + x.subject : ""}${x.score ? " (" + x.score + ")" : ""}`, x.summary || "", ...arr(x.items).map((q) => `- ${q.no}번 ${q.unit || ""} [${(ERR[q.error] || ERR.unknown)[0]}] ${q.why || ""}${q.fix ? " → " + q.fix : ""}`)));
    if (arr(r.actions).length) out.push("", "■ 보완 실행 계획", ...arr(r.actions).map((a) => `- [${a.when}] ${a.title}: ${arr(a.items).join(" / ")}`));
    return out.join("\n").trim();
  }

  window.SR = { render, toText, esc, fmtDate, roadmap, planTable, ERR };
})();
